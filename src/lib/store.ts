/**
 * Estado global simples (sem bibliotecas): um objeto imutável, ações que o
 * substituem e salvamento automático a cada mudança.
 */
import { useSyncExternalStore } from 'react';
import { firstFreeSlot, placeOnDate } from './logic';
import { scheduleSave } from './persist';
import type { AppData, Settings, Slot, Task, TaskStatus } from './types';
import { emptyData } from './validate';

let state: AppData = emptyData();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function commit(next: AppData) {
  state = next;
  scheduleSave(state);
  emit();
}

export function getState() {
  return state;
}

/** Define o estado sem salvar (carga inicial). */
export function hydrate(data: AppData) {
  state = data;
  emit();
}

export function useAppData(): AppData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

// ---------- avisos discretos (desfazer, erros) ----------
export interface Notice {
  id: number;
  text: string;
  undo?: () => void;
}
let notice: Notice | null = null;
const noticeListeners = new Set<() => void>();
let noticeSeq = 0;

export function showNotice(text: string, undo?: () => void) {
  notice = { id: ++noticeSeq, text, undo };
  noticeListeners.forEach((l) => l());
}
export function getNotice() {
  return notice;
}
export function clearNotice(id?: number) {
  if (id !== undefined && notice?.id !== id) return;
  notice = null;
  noticeListeners.forEach((l) => l());
}
export function useNotice(): Notice | null {
  return useSyncExternalStore(
    (l) => {
      noticeListeners.add(l);
      return () => noticeListeners.delete(l);
    },
    () => notice,
  );
}

// ---------- ações ----------
const nowIso = () => new Date().toISOString();

function mapTask(id: string, fn: (t: Task) => Task) {
  commit({ ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...fn(t), updatedAt: nowIso() } : t)) });
}

export interface NewTask {
  title: string;
  firstStep?: string;
  goal?: string;
  date?: string | null;
  slot?: Slot | null;
  time?: string | null;
}

export function addTask(input: NewTask): string | null {
  const title = input.title.trim();
  if (!title) return null;
  const now = nowIso();
  let task: Task = {
    id: crypto.randomUUID(),
    title,
    firstStep: (input.firstStep ?? '').trim(),
    goal: (input.goal ?? '').trim(),
    date: null,
    slot: null,
    time: null,
    status: 'todo',
    createdAt: now,
    updatedAt: now,
  };
  if (input.date) {
    task = placeOnDate(state.tasks, task, input.date, input.slot ?? firstFreeSlot(state.tasks, input.date));
    task.time = input.time || null;
  }
  commit({ ...state, tasks: [...state.tasks, task] });
  return task.id;
}

export function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'firstStep' | 'goal' | 'time'>>) {
  mapTask(id, (t) => {
    const next = { ...t, ...patch };
    if (!next.title.trim()) next.title = t.title;
    if (!next.date) next.time = null;
    return next;
  });
}

export function setStatus(id: string, status: TaskStatus) {
  mapTask(id, (t) => ({ ...t, status }));
}

/** Marca como iniciada (sem rebaixar uma tarefa já concluída). */
export function markStarted(id: string) {
  const t = state.tasks.find((x) => x.id === id);
  if (t && t.status === 'todo') setStatus(id, 'started');
}

/**
 * Move para um dia (com o lugar desejado) ou de volta para a Lista (date = null).
 */
export function moveTask(id: string, date: string | null, slot?: Slot | null) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  let next: Task;
  if (date === null) {
    next = { ...t, date: null, slot: null, time: null, kept: false };
  } else {
    const others = state.tasks.filter((x) => x.id !== id);
    const wanted = slot === undefined ? (t.date === date ? t.slot : t.slot ?? firstFreeSlot(others, date)) : slot;
    next = placeOnDate(others, t, date, wanted);
  }
  commit({ ...state, tasks: state.tasks.map((x) => (x.id === id ? { ...next, updatedAt: nowIso() } : x)) });
}

/** Troca uma tarefa de lugar dentro do mesmo dia (ex.: virar a missão principal). */
export function setSlot(id: string, slot: Slot) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t || !t.date) return;
  const date = t.date;
  commit({
    ...state,
    tasks: state.tasks.map((x) => {
      if (x.id === id) return { ...x, slot, updatedAt: nowIso() };
      // Quem ocupava o lugar passa para o lugar antigo (ou "outros").
      if (slot !== 'other' && x.date === date && x.slot === slot) return { ...x, slot: t.slot ?? 'other', updatedAt: nowIso() };
      return x;
    }),
  });
}

/** Compromisso passado: manter registrado sem pedir mais decisões. */
export function keepTask(id: string) {
  mapTask(id, (t) => ({ ...t, kept: true }));
}

export function deleteTask(id: string, label = 'Tarefa excluída') {
  const index = state.tasks.findIndex((t) => t.id === id);
  if (index < 0) return;
  const removed = state.tasks[index];
  commit({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });
  showNotice(label, () => {
    if (state.tasks.some((t) => t.id === removed.id)) return;
    const tasks = [...state.tasks];
    tasks.splice(Math.min(index, tasks.length), 0, removed);
    commit({ ...state, tasks });
  });
}

export function toggleWorkout(date: string) {
  const has = state.workouts.includes(date);
  const workouts = has ? state.workouts.filter((d) => d !== date) : [...state.workouts, date].sort();
  commit({ ...state, workouts });
}

export function updateSettings(patch: Partial<Settings>) {
  commit({ ...state, settings: { ...state.settings, ...patch } });
}

export function replaceAll(data: AppData) {
  commit(data);
}
