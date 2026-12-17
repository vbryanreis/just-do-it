/** Regras do dia, da recuperação e da agenda. Funções puras e testáveis. */
import type { Slot, Task } from './types';

export const PRIORITY_SLOTS: Slot[] = ['main', 'side', 'fun'];

export function tasksOn(tasks: Task[], date: string): Task[] {
  return tasks.filter((t) => t.date === date);
}

export function taskInSlot(tasks: Task[], date: string, slot: Slot): Task | undefined {
  return tasks.find((t) => t.date === date && t.slot === slot);
}

/** Itens "outros" do dia: compromissos com horário primeiro, em ordem. */
export function othersOn(tasks: Task[], date: string): Task[] {
  return tasks
    .filter((t) => t.date === date && t.slot === 'other')
    .sort((a, b) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

export function backlog(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.date === null && t.status !== 'done')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type DayLevel = 'minimo' | 'satisfatorio' | 'excelente' | null;

/**
 * Mínimo: a missão principal foi iniciada.
 * Satisfatório: a missão principal foi concluída (meta cumprida).
 * Excelente: a principal e as demais prioridades planejadas foram concluídas.
 * Lazer e compromissos com horário nunca contam contra o dia.
 */
export function dayLevel(tasks: Task[], date: string): DayLevel {
  const main = taskInSlot(tasks, date, 'main');
  if (!main || main.status === 'todo') return null;
  if (main.status === 'started') return 'minimo';
  const rest = tasksOn(tasks, date).filter(
    (t) => t.id !== main.id && t.slot !== 'fun' && !(t.slot === 'other' && t.time),
  );
  return rest.every((t) => t.status === 'done') ? 'excelente' : 'satisfatorio';
}

/**
 * Tarefas de dias passados que ficaram sem conclusão e ainda pedem uma decisão.
 * Lazer não gera dívida: fica quietinho no seu dia.
 */
export function needsRecovery(tasks: Task[], today: string): Task[] {
  return tasks
    .filter((t) => t.date !== null && t.date < today && t.status !== 'done' && t.slot !== 'fun' && !t.kept)
    .sort((a, b) => (a.date! + (a.time ?? '')).localeCompare(b.date! + (b.time ?? '')));
}

/**
 * Coloca uma tarefa num dia. Se o lugar desejado (principal/complementar/lazer)
 * já estiver ocupado, ela entra como "outro" — nunca substitui nada.
 */
export function placeOnDate(tasks: Task[], task: Task, date: string, wanted: Slot | null): Task {
  let slot: Slot = wanted ?? task.slot ?? 'other';
  if (slot !== 'other') {
    const occupant = taskInSlot(tasks, date, slot);
    if (occupant && occupant.id !== task.id) slot = 'other';
  }
  return { ...task, date, slot, kept: false };
}

/** Primeiro lugar livre do dia, na ordem principal → complementar → outro. */
export function firstFreeSlot(tasks: Task[], date: string): Slot {
  if (!taskInSlot(tasks, date, 'main')) return 'main';
  if (!taskInSlot(tasks, date, 'side')) return 'side';
  return 'other';
}

export function workoutsInWeek(workouts: string[], days: string[]): number {
  const set = new Set(workouts);
  return days.filter((d) => set.has(d)).length;
}
