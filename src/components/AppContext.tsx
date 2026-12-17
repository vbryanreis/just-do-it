import { createContext, useContext } from 'react';
import type { Task } from '../lib/types';
import type { EditorTarget } from './TaskEditor';

/** Ações de interface usadas em vários lugares (abrir editor, iniciar foco). */
export type FocusMode = 'start' | 'full';

export interface FocusSession {
  task: Task;
  mode: FocusMode;
  minutes: number;
}

export interface UiActions {
  today: string;
  edit: (target: EditorTarget) => void;
  /** 'start' = Apenas começar (tempo curto); 'full' = Tarefa completa (tempo escolhido). */
  startFocus: (task: Task, mode?: FocusMode, minutes?: number) => void;
}

export const UiContext = createContext<UiActions | null>(null);

export function useUi(): UiActions {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('UiContext ausente');
  return ctx;
}
