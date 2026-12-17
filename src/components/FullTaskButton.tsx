import { useState } from 'react';
import { Timer } from 'lucide-react';
import { markStarted, updateSettings, useAppData } from '../lib/store';
import type { Task } from '../lib/types';
import { useUi } from './AppContext';
import { Button, cx, Popover } from './ui';

const PRESETS = [25, 50, 60, 90, 120];

/** "Tarefa completa": escolher a duração (lembra a última) e começar. */
export function FullTaskButton({ task, size }: { task: Task; size: 'sm' | 'md' }) {
  const { startFocus } = useUi();
  const { settings } = useAppData();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');

  const start = (minutes: number) => {
    const m = Math.min(480, Math.max(5, Math.round(minutes)));
    updateSettings({ fullTaskMinutes: m });
    setOpen(false);
    markStarted(task.id);
    startFocus(task, 'full', m);
  };

  return (
    <div className="relative">
      <Button variant="ghost" size={size} onClick={() => setOpen((v) => !v)} title="Temporizador maior, com alarme no fim">
        <Timer size={14} /> Tarefa completa
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} align="left" className="w-64">
        <p className="px-1.5 pb-2 pt-1 text-[11px] uppercase tracking-wider text-faint">Quanto tempo?</p>
        <div className="grid grid-cols-3 gap-1">
          {PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => start(m)}
              className={cx(
                'h-8 rounded-lg border text-[13px] cursor-pointer hover:border-accent/60 hover:bg-accent-soft',
                m === settings.fullTaskMinutes ? 'border-accent/50 text-accent' : 'border-line text-text',
              )}
            >
              {m < 60 || m % 60 ? `${m} min` : `${m / 60} h`}
            </button>
          ))}
          <input
            type="number"
            min={5}
            max={480}
            value={custom}
            placeholder="min"
            aria-label="Minutos personalizados"
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && Number(custom) >= 5 && start(Number(custom))}
            className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-center text-[13px] text-text placeholder:text-faint"
          />
        </div>
        <p className="px-1.5 pt-2 text-[11px] text-faint">Ao terminar, toca um alarme e o Windows avisa.</p>
      </Popover>
    </div>
  );
}
