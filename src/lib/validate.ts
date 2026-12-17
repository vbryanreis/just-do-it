/** Normaliza dados vindos do disco ou de um backup, preenchendo o que faltar. */
import { isValidKey } from './date';
import { DEFAULT_SETTINGS, type AppData, type Settings, type Slot, type Task, type TaskStatus } from './types';

const SLOTS: Slot[] = ['main', 'side', 'fun', 'other'];
const STATUSES: TaskStatus[] = ['todo', 'started', 'done'];

export function emptyData(): AppData {
  return { version: 1, tasks: [], workouts: [], settings: structuredClone(DEFAULT_SETTINGS) };
}

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function normalizeTask(raw: unknown): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const title = str(r.title).trim();
  if (!title) return null;
  const date = isValidKey(r.date) ? r.date : null;
  let slot = SLOTS.includes(r.slot as Slot) ? (r.slot as Slot) : null;
  if (date && !slot) slot = 'other';
  if (!date) slot = null;
  const time = typeof r.time === 'string' && /^\d{2}:\d{2}$/.test(r.time) && date ? r.time : null;
  const now = new Date().toISOString();
  return {
    id: str(r.id) || crypto.randomUUID(),
    title,
    firstStep: str(r.firstStep),
    goal: str(r.goal),
    date,
    slot,
    time,
    status: STATUSES.includes(r.status as TaskStatus) ? (r.status as TaskStatus) : 'todo',
    kept: r.kept === true,
    createdAt: str(r.createdAt, now),
    updatedAt: str(r.updatedAt, now),
  };
}

function normalizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const sm = (r.suggestedMain && typeof r.suggestedMain === 'object' ? r.suggestedMain : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    theme: r.theme === 'light' ? 'light' : 'dark',
    name: typeof r.name === 'string' ? r.name.slice(0, 40) : d.name,
    timerMinutes: clampInt(r.timerMinutes, 1, 120, d.timerMinutes),
    fullTaskMinutes: clampInt(r.fullTaskMinutes, 5, 480, d.fullTaskMinutes),
    workoutGoal: clampInt(r.workoutGoal, 0, 7, d.workoutGoal),
    suggestedMain: {
      title: typeof sm.title === 'string' ? sm.title : d.suggestedMain.title,
      firstStep: typeof sm.firstStep === 'string' ? sm.firstStep : d.suggestedMain.firstStep,
      goal: typeof sm.goal === 'string' ? sm.goal : d.suggestedMain.goal,
    },
  };
}

export function normalizeData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') return emptyData();
  const r = raw as Record<string, unknown>;
  const tasks = Array.isArray(r.tasks) ? r.tasks.map(normalizeTask).filter((t): t is Task => !!t) : [];

  // Garante no máximo uma tarefa por lugar prioritário em cada dia.
  const seen = new Set<string>();
  for (const t of tasks) {
    if (t.date && t.slot && t.slot !== 'other') {
      const k = `${t.date}|${t.slot}`;
      if (seen.has(k)) t.slot = 'other';
      else seen.add(k);
    }
  }
  // IDs únicos.
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) t.id = crypto.randomUUID();
    ids.add(t.id);
  }

  const workouts = Array.isArray(r.workouts)
    ? [...new Set(r.workouts.filter(isValidKey))].sort()
    : [];
  return { version: 1, tasks, workouts, settings: normalizeSettings(r.settings) };
}

/** Formato do arquivo de backup exportado. */
export interface BackupFile {
  app: 'just-do-it';
  exportedAt: string;
  data: AppData;
}

export function makeBackup(data: AppData): BackupFile {
  return { app: 'just-do-it', exportedAt: new Date().toISOString(), data };
}

/** Aceita um BackupFile ou os dados crus; recusa qualquer outra coisa. */
export function parseBackup(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Arquivo vazio ou inválido.');
  const r = raw as Record<string, unknown>;
  const payload = r.app === 'just-do-it' ? r.data : raw;
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as Record<string, unknown>).tasks)) {
    throw new Error('Este arquivo não parece um backup do JUST DO IT.');
  }
  return normalizeData(payload);
}
