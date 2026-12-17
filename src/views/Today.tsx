import { Plus } from 'lucide-react';
import { useUi } from '../components/AppContext';
import { DayPlan } from '../components/DayPlan';
import { RecoveryPanel } from '../components/RecoveryPanel';
import { WorkoutCounter, WorkoutToggle } from '../components/Workouts';
import { Button, cx } from '../components/ui';
import { capFirst, formatLong, greeting, weekDays } from '../lib/date';
import { dayLevel, type DayLevel } from '../lib/logic';
import { phraseOfDay } from '../lib/phrases';
import { useAppData } from '../lib/store';

const LEVEL: Record<Exclude<DayLevel, null>, { label: string; hint: string }> = {
  minimo: { label: 'Dia mínimo garantido', hint: 'Você começou a missão principal.' },
  satisfatorio: { label: 'Dia satisfatório', hint: 'A meta principal foi cumprida.' },
  excelente: { label: 'Dia excelente', hint: 'Principal e prioridades concluídas.' },
};

/** Tela inicial: o que fazer agora, sem rolagem e sem ruído. */
export function TodayView({ onCapture }: { onCapture: () => void }) {
  const { tasks, settings } = useAppData();
  const { today } = useUi();
  const level = dayLevel(tasks, today);
  const name = settings.name.trim();

  return (
    <div className="mx-auto w-full max-w-[780px] px-5 pb-10 pt-6">
      <header className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="mr-auto">
          <p className="text-[13px] text-muted">{capFirst(formatLong(today))}</p>
          <h1 className="mt-0.5 font-display text-[28px] font-semibold text-text">
            {greeting()}
            {name ? `, ${name}` : ''}.
          </h1>
          <p className="mt-1 text-sm italic text-faint">{phraseOfDay(today)}</p>
        </div>
        {level && (
          <div
            className={cx('animate-in rounded-xl border px-3 py-1.5 text-right', 'border-accent/30 bg-accent-soft')}
            title={LEVEL[level].hint}
          >
            <div className="text-[13px] font-medium text-accent">{LEVEL[level].label}</div>
            <div className="text-[11px] text-muted">{LEVEL[level].hint}</div>
          </div>
        )}
      </header>

      <div className="space-y-3">
        <RecoveryPanel today={today} />
        <DayPlan date={today} canFocus />
      </div>

      <footer className="mt-5 flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={onCapture} title="Captura rápida (Ctrl+N)">
          <Plus size={15} /> Anotar algo <kbd className="ml-1 text-[11px] text-faint">Ctrl+N</kbd>
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <WorkoutToggle date={today} label="Treino hoje" />
          <WorkoutCounter days={weekDays(today)} />
        </div>
      </footer>
    </div>
  );
}
