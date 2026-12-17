// Teste ponta a ponta no executável real: cria tarefa, fecha na hora (<250 ms),
// reabre e confere se ela continua lá. Uso: node tests/e2e/restart.mjs "<exe>"
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const exe = process.argv[2];
const dataDir = mkdtempSync(join(tmpdir(), 'jdi-e2e-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const proc = spawn(exe, ['--remote-debugging-port=9333'], { env: { ...process.env, JDI_DATA_DIR: dataDir } });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json')).json();
      target = list.find((t) => t.type === 'page');
    } catch {}
  }
  if (!target) throw new Error('janela não abriu');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (pending.has(msg.id)) pending.get(msg.id)(msg.result);
  };
  const evalJs = (expression) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, (res) => r(res?.result?.value));
      ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });
  for (let i = 0; i < 40; i++) {
    if (await evalJs("!!document.querySelector('nav')")) break;
    await sleep(250);
  }
  return { proc, evalJs, ws };
}

const addViaUi = `(async () => {
  document.querySelectorAll('[role=tab]')[2].click();
  await new Promise(r => setTimeout(r, 100));
  const input = document.querySelector('main input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'Tarefa do teste E2E');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await new Promise(r => setTimeout(r, 30));
  return document.body.innerText.includes('Tarefa do teste E2E');
})()`;

const a = await launch();
const opensOnToday = await a.evalJs("document.querySelector('[role=tab][aria-selected=true]').textContent");
const added = await a.evalJs(addViaUi);
a.evalJs('window.close()'); // fecha imediatamente, antes do salvamento agendado
await new Promise((r) => a.proc.on('exit', r));
const onDisk = existsSync(join(dataDir, 'data.json')) && readFileSync(join(dataDir, 'data.json'), 'utf8').includes('Tarefa do teste E2E');

const b = await launch();
await sleep(300);
const afterRestart = await b.evalJs("(document.querySelectorAll('[role=tab]')[2].click(), new Promise(r => setTimeout(() => r(document.body.innerText.includes('Tarefa do teste E2E')), 150)))");
b.proc.kill();

const result = { opensOnToday, added, onDisk, afterRestart, dataDir };
console.log(JSON.stringify(result, null, 1));
process.exit(opensOnToday.includes('Hoje') && added && onDisk && afterRestart ? 0 : 1);
