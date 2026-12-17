import { useState } from 'react';
import { Inbox } from 'lucide-react';
import { addDays, formatBR } from '../lib/date';
import { taskInSlot } from '../lib/logic';
import { moveTask, useAppData } from '../lib/store';
import type { Slot, Task } from '../lib/types';
import { cx } from './ui';

const SLOT_CHIPS: { slot: Slot; label: string }[] = [
  { slot: 'main', label: 'Principal' },
  { slot: 'side', label: 'Complementar' },
  { slot: 'fun', label: 'Lazer' },
  { slot: 'other', label: 'Outros' },
];

/**
 * Enviar uma tarefa para um dia (escolhendo o lugar) ou de volta à Lista.
 * Dois cliques: escolher o dia (hoje por padrão) e o lugar.
 */
export function MoveMenu({ task, today, onDone }: { task: Task; today: string; onDone: () => void }) {
  const { tasks } = useAppData();
  const [date, setDate] = useState(task.date && task.date >= today ? task.date : today);

  const place = (slot: Slot) => {
    moveTask(task.id, date, slot);
    onDone();
  };

  const quick = (label: string, key: string) => (
    <button
      type="button"
      onClick={() => setDate(key)}
      className={cx(
        'h-7 rounded-md px-2 text-[13px] cursor-pointer',
        date === key ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-text',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="w-72 p-1" onKeyDown={(e) => e.stopPropagation()}>
      <div className="mb-2 flex items-center gap-1">
        {quick('Hoje', today)}
        {quick('Amanhã', addDays(today, 1))}
        <input
          type="date"
          aria-label="Escolher data"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="ml-auto h-7 rounded-md border border-line bg-surface-2 px-1.5 text-[13px] text-text"
        />
      </div>
      <p className="mb-1.5 px-1 text-[11px] uppercase tracking-wider text-faint">
        Colocar em {date === today ? 'hoje' : formatBR(date)} como
      </p>
      <div className="grid grid-cols-2 gap-1">
        {SLOT_CHIPS.map(({ slot, label }) => {
          const occupant = slot !== 'other' ? taskInSlot(tasks, date, slot) : undefined;
          const taken = !!occupant && occupant.id !== task.id;
          return (
            <button
              key={slot}
              type="button"
              disabled={taken}
              title={taken ? `Ocupado: ${occupant!.title}` : undefined}
              onClick={() => place(slot)}
              className="h-8 rounded-lg border border-line text-[13px] text-text hover:border-accent/60 hover:bg-accent-soft cursor-pointer disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:border-line"
            >
              {label}
            </button>
          );
        })}
      </div>
      {task.date && (
        <button
          type="button"
          onClick={() => {
            moveTask(task.id, null);
            onDone();
          }}
          className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-surface-2 hover:text-text cursor-pointer"
        >
          <Inbox size={15} /> Devolver à Lista
        </button>
      )}
    </div>
  );
}
