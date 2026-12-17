/**
 * Armazenamento local do JUST DO IT.
 *
 * Os dados ficam em um único arquivo JSON dentro da pasta de dados do usuário
 * (%APPDATA%\JUST DO IT\data.json). Para não corromper nada:
 *  - toda gravação escreve primeiro em data.json.tmp e depois renomeia (atômico);
 *  - a versão anterior é preservada em data.json.bak;
 *  - uma cópia automática diária é guardada em backups\ (últimos 14 dias).
 * Se o arquivo principal estiver ilegível, tentamos o .bak antes de desistir.
 */
const fs = require('node:fs');
const path = require('node:path');

const KEEP_DAILY = 14;

function createStorage(dir) {
  const file = path.join(dir, 'data.json');
  const tmp = file + '.tmp';
  const bak = file + '.bak';
  const backupsDir = path.join(dir, 'backups');

  fs.mkdirSync(dir, { recursive: true });

  function readJson(p) {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  }

  function stamp() {
    return new Date().toISOString().replace(/[:.]/g, '-');
  }

  /** Lê os dados. Retorna { data, warning } — data é null num primeiro uso. */
  function load() {
    if (!fs.existsSync(file) && !fs.existsSync(bak)) return { data: null, warning: null };
    try {
      return { data: readJson(file), warning: null };
    } catch (err) {
      // Guarda o arquivo problemático para análise e tenta o backup anterior.
      if (fs.existsSync(file)) {
        try { fs.renameSync(file, path.join(dir, `data.corrompido-${stamp()}.json`)); } catch { /* ignora */ }
      }
      try {
        const data = readJson(bak);
        return { data, warning: 'O arquivo de dados estava danificado. Restaurei a última versão salva.' };
      } catch {
        return { data: null, warning: 'Não consegui ler os dados salvos. Comecei do zero; o arquivo antigo foi preservado na pasta de dados.' };
      }
    }
  }

  /** Grava de forma atômica. */
  function save(data) {
    const json = JSON.stringify(data, null, 1);
    const fd = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(fd, json);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    if (fs.existsSync(file)) fs.copyFileSync(file, bak);
    fs.renameSync(tmp, file);
  }

  /** Uma cópia por dia em backups\auto-AAAA-MM-DD.json, mantendo as mais recentes. */
  function dailyBackup(dateKey) {
    if (!fs.existsSync(file)) return;
    fs.mkdirSync(backupsDir, { recursive: true });
    const target = path.join(backupsDir, `auto-${dateKey}.json`);
    if (!fs.existsSync(target)) fs.copyFileSync(file, target);
    const autos = fs.readdirSync(backupsDir).filter((f) => f.startsWith('auto-')).sort();
    for (const old of autos.slice(0, Math.max(0, autos.length - KEEP_DAILY))) {
      try { fs.unlinkSync(path.join(backupsDir, old)); } catch { /* ignora */ }
    }
  }

  /** Cópia de segurança antes de uma importação substituir tudo. */
  function snapshot(label) {
    if (!fs.existsSync(file)) return null;
    fs.mkdirSync(backupsDir, { recursive: true });
    const target = path.join(backupsDir, `${label}-${stamp()}.json`);
    fs.copyFileSync(file, target);
    return target;
  }

  return { dir, file, load, save, dailyBackup, snapshot };
}

module.exports = { createStorage };
