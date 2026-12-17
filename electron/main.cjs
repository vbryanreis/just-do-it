/**
 * Processo principal do Electron: janela, armazenamento e diálogos de backup.
 * Não há processos em segundo plano nem atalhos globais.
 */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu, Notification } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { createStorage } = require('./storage.cjs');

const DEV_URL = process.env.JDI_DEV_URL;

// Permite rodar testes isolados apontando para outra pasta de dados.
if (process.env.JDI_DATA_DIR) app.setPath('userData', process.env.JDI_DATA_DIR);

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win = null;
let storage = null;

function localDateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ---- posição/tamanho da janela ----
function boundsFile() { return path.join(app.getPath('userData'), 'window.json'); }
function readBounds() {
  try { return JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); } catch { return null; }
}
function writeBounds() {
  if (!win || win.isDestroyed()) return;
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(boundsFile(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch { /* não é crítico */ }
}

function createWindow() {
  const saved = readBounds();
  win = new BrowserWindow({
    width: saved?.width ?? 1180,
    height: saved?.height ?? 820,
    x: saved?.x,
    y: saved?.y,
    minWidth: 420,
    minHeight: 560,
    title: 'JUST DO IT',
    backgroundColor: '#0e1318',
    icon: path.join(__dirname, '..', 'dist', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      // O temporizador precisa seguir preciso com a janela minimizada.
      backgroundThrottling: false,
    },
  });
  if (saved?.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', writeBounds);
  win.on('focus', () => win.flashFrame(false));

  // Nada de abrir sites dentro do app.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (DEV_URL && url.startsWith(DEV_URL)) return;
    if (!url.startsWith('file://')) e.preventDefault();
  });

  if (DEV_URL) win.loadURL(DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

// ---- IPC ----
function registerIpc() {
  ipcMain.handle('jdi:load', () => {
    const result = storage.load();
    try { storage.dailyBackup(localDateKey()); } catch { /* não é crítico */ }
    return result;
  });

  ipcMain.handle('jdi:save', (_e, data) => {
    try { storage.save(data); return { ok: true }; }
    catch (err) { return { ok: false, error: String(err?.message ?? err) }; }
  });

  // Gravação síncrona usada ao fechar a janela, para não perder a última alteração.
  ipcMain.on('jdi:saveSync', (e, data) => {
    try { storage.save(data); e.returnValue = { ok: true }; }
    catch (err) { e.returnValue = { ok: false, error: String(err?.message ?? err) }; }
  });

  ipcMain.handle('jdi:export', async (_e, payload) => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Exportar backup',
      defaultPath: path.join(app.getPath('documents'), `just-do-it-backup-${localDateKey()}.json`),
      filters: [{ name: 'Backup JUST DO IT', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    try {
      fs.writeFileSync(filePath, JSON.stringify(payload, null, 1), 'utf8');
      return { ok: true, path: filePath };
    } catch (err) {
      return { ok: false, error: String(err?.message ?? err) };
    }
  });

  ipcMain.handle('jdi:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Restaurar backup',
      properties: ['openFile'],
      filters: [{ name: 'Backup JUST DO IT', extensions: ['json'] }],
    });
    if (canceled || !filePaths?.[0]) return { canceled: true };
    try {
      const raw = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
      // Antes de substituir, guarda uma cópia do estado atual.
      const safety = storage.snapshot('antes-de-importar');
      return { ok: true, raw, safety };
    } catch (err) {
      return { ok: false, error: 'O arquivo escolhido não é um backup válido.' };
    }
  });

  ipcMain.handle('jdi:openDataFolder', () => shell.openPath(storage.dir));

  // Alarme do temporizador: notificação do Windows + ícone piscando na barra de tarefas.
  ipcMain.handle('jdi:alarm', (_e, { title, body }) => {
    if (win && !win.isDestroyed() && !win.isFocused()) win.flashFrame(true);
    if (Notification.isSupported()) {
      const n = new Notification({ title, body, silent: true, icon: path.join(__dirname, '..', 'dist', 'icon.png') });
      n.on('click', () => {
        if (!win || win.isDestroyed()) return;
        if (win.isMinimized()) win.restore();
        win.show();
        win.focus();
      });
      n.show();
    }
  });
}

if (app.hasSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.setAppUserModelId('com.bryan.justdoit');
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    storage = createStorage(app.getPath('userData'));
    registerIpc();
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
