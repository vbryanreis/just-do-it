import { Dumbbell } from 'lucide-react';
import { workoutsInWeek } from '../lib/logic';
import { toggleWorkout, useAppData } from '../lib/store';
import { cx } from './ui';

/** "Treinos: 2/3" com pontinhos — sem cobrança. */
export function WorkoutCounter({ days }: { days: string[] }) {
  const { workouts, settings } = useAppData();
  const done = workoutsInWeek(workouts, days);
  const goal = settings.workoutGoal;
  if (goal === 0) return null;
  return (
    <div className="inline-flex items-center gap-2 text-sm text-muted" title="Treinos realizados nesta semana">
      <Dumbbell size={15} className={done >= goal ? 'text-accent' : 'text-faint'} />
      <span>
        Treinos: <span className={cx('tabular-nums', done >= goal ? 'text-accent' : 'text-text')}>{done}/{goal}</span>
      </span>
      <span className="flex gap-1">
        {Array.from({ length: Math.max(goal, done) }, (_, i) => (
          <span key={i} className={cx('h-1.5 w-1.5 rounded-full', i < done ? 'bg-accent' : 'bg-line')} />
        ))}
      </span>
    </div>
  );
}

export function WorkoutToggle({ date, label }: { date: string; label?: string }) {
  const { workouts } = useAppData();
  const on = workouts.includes(date);
  return (
    <button
      type="button"
      onClick={() => toggleWorkout(date)}
      aria-pressed={on}
      title={on ? 'Treino registrado — clique para desfazer' : 'Registrar treino neste dia'}
      className={cx(
        'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[13px] transition-colors cursor-pointer',
        on ? 'bg-accent-soft text-accent' : 'text-faint hover:bg-surface-2 hover:text-text',
      )}
    >
      <Dumbbell size={14} />
      {label && <span>{on ? 'Treinei' : label}</span>}
    </button>
  );
}
