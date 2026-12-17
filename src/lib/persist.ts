/**
 * Persistência. No app desktop usa a ponte do Electron (arquivo JSON local);
 * no navegador (desenvolvimento) cai para o localStorage.
 */
import type { AppData } from './types';
import type { BackupFile } from './validate';

interface Bridge {
  load(): Promise<{ data: unknown; warning: string | null }>;
  save(data: AppData): Promise<{ ok: boolean; error?: string }>;
  saveSync(data: AppData): { ok: boolean; error?: string };
  exportBackup(payload: BackupFile): Promise<{ ok?: boolean; canceled?: boolean; path?: string; error?: string }>;
  importBackup(): Promise<{ ok?: boolean; canceled?: boolean; raw?: unknown; error?: string }>;
  openDataFolder(): Promise<string>;
  alarm(title: string, body: string): Promise<void>;
}

declare global {
  interface Window { jdi?: Bridge }
}

const LS_KEY = 'just-do-it:data';
export const bridge: Bridge | undefined = typeof window !== 'undefined' ? window.jdi : undefined;
export const isDesktop = !!bridge;

export async function loadRaw(): Promise<{ data: unknown; warning: string | null }> {
  if (bridge) return bridge.load();
  try {
    const s = localStorage.getItem(LS_KEY);
    return { data: s ? JSON.parse(s) : null, warning: null };
  } catch {
    return { data: null, warning: 'Não consegui ler os dados salvos no navegador.' };
  }
}

async function write(data: AppData): Promise<{ ok: boolean; error?: string }> {
  if (bridge) return bridge.save(data);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

let pending: AppData | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let onError: (msg: string | null) => void = () => {};

export function setSaveErrorHandler(fn: (msg: string | null) => void) {
  onError = fn;
}

/** Salva automaticamente, agrupando alterações rápidas. */
export function scheduleSave(data: AppData, delay = 250) {
  pending = data;
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

async function flush() {
  timer = null;
  const data = pending;
  if (!data) return;
  pending = null;
  const res = await write(data);
  if (res.ok) onError(null);
  else {
    onError('Não consegui salvar agora. Vou tentar de novo em instantes.');
    if (!pending) pending = data;
    timer = setTimeout(flush, 3000);
  }
}

/** Gravação imediata e síncrona — usada quando a janela está fechando. */
export function flushSync() {
  if (!pending) return;
  const data = pending;
  pending = null;
  if (timer) clearTimeout(timer);
  timer = null;
  if (bridge) bridge.saveSync(data);
  else localStorage.setItem(LS_KEY, JSON.stringify(data));
}

/** Lembrete do Windows quando o tempo acaba (no navegador, usa a notificação web). */
export function notify(title: string, body: string) {
  if (bridge) {
    bridge.alarm(title, body).catch(() => {});
    return;
  }
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'granted') new Notification(title, { body, silent: true });
  else if (Notification.permission === 'default') Notification.requestPermission();
}
