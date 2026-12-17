/** Modelo de dados do JUST DO IT. Propositalmente pequeno. */

/** Posição de uma tarefa num dia: regra 1 + 1 + 1, mais "outros" (compromissos e extras). */
export type Slot = 'main' | 'side' | 'fun' | 'other';

export type TaskStatus = 'todo' | 'started' | 'done';

export interface Task {
  id: string;
  /** Único campo obrigatório. */
  title: string;
  /** A menor ação possível para começar. */
  firstStep: string;
  /** Meta ou resultado desejado (opcional). */
  goal: string;
  /** Dia (AAAA-MM-DD). null = está na Lista. */
  date: string | null;
  /** Lugar no dia. null quando está na Lista. */
  slot: Slot | null;
  /** Horário (HH:MM) — transforma a tarefa num compromisso. */
  time: string | null;
  status: TaskStatus;
  /** Compromisso passado que o usuário escolheu manter registrado. */
  kept?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Theme = 'dark' | 'light';

export interface Settings {
  theme: Theme;
  name: string;
  timerMinutes: number;
  /** Duração padrão da "Tarefa completa". */
  fullTaskMinutes: number;
  workoutGoal: number;
  suggestedMain: { title: string; firstStep: string; goal: string };
}

export interface AppData {
  version: 1;
  tasks: Task[];
  /** Dias (AAAA-MM-DD) em que houve treino. */
  workouts: string[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  name: 'Bryan',
  timerMinutes: 10,
  fullTaskMinutes: 50,
  workoutGoal: 3,
  suggestedMain: {
    title: 'Estudar para o concurso',
    firstStep: 'Abrir o material e ler uma página',
    goal: 'Estudar quatro horas líquidas',
  },
};

export const SLOT_LABEL: Record<Slot, string> = {
  main: 'Missão principal',
  side: 'Missão complementar',
  fun: 'Lazer opcional',
  other: 'Também no dia',
};
