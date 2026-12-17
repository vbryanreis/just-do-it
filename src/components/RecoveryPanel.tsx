import { useState } from 'react';
import { CalendarClock, Inbox, Sun, Trash2, Bookmark } from 'lucide-react';
import { relativeLabel } from '../lib/date';
import { firstFreeSlot, needsRecovery } from '../lib/logic';
import { deleteTask, getState, keepTask, moveTask, useAppData } from '../lib/store';
import type { Task } from '../lib/types';
import { Button, cx } from './ui';

/**
 * Regra da recuperação: o que ficou de dias anteriores não vira dívida.
 * Aparece como um cartão calmo, e cada item pede uma única decisão.
 */
export function RecoveryPanel({ today }: { today: string }) {
  const { tasks } = useAppData();
  const items = needsRecovery(tasks, today);
  if (items.length === 0) return null;

  const allToList = () => items.filter((t) => !t.time).forEach((t) => moveTask(t.id, null));

  return (
    <section className="animate-in rounded-2xl border border-line bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h2 className="text-sm font-semibold text-text">Ficaram algumas coisas para trás</h2>
          <p className="text-[13px] text-muted">Tudo bem. Decida rapidinho o destino de cada uma.</p>
        </div>
        {items.some((t) => !t.time) && (
          <Button variant="ghost" size="sm" onClick={allToList}>
            <Inbox size={14} /> Tudo para a Lista
          </Button>
        )}
      </div>
      <ul className="space-y-1">
        {items.map((t) => (
          <RecoveryItem key={t.id} task={t} today={today} />
        ))}
      </ul>
    </section>
  );
}

function RecoveryItem({ task, today }: { task: Task; today: string }) {
  const [picking, setPicking] = useState(false);
  const isAppointment = !!task.time;

  const toToday = () => {
    const others = getState().tasks.filter((x) => x.id !== task.id);
    moveTask(task.id, today, task.slot === 'main' || task.slot === 'side' ? task.slot : firstFreeSlot(others, today));
  };

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg px-2 py-1.5 hover:bg-surface-2/60">
      <span className="min-w-0 flex-1 truncate text-sm text-text">
        {task.title}
        <span className="ml-2 text-xs text-faint">
          {relativeLabel(task.date!, today)}
          {task.time && ` · ${task.time}`}
          {task.status === 'started' && ' · iniciada'}
        </span>
      </span>
      {picking ? (
        <input
          type="date"
          autoFocus
          min={today}
          aria-label="Nova data"
          className="h-8 rounded-md border border-line bg-surface-2 px-2 text-[13px] text-text"
          onChange={(e) => e.target.value >= today && moveTask(task.id, e.target.value)}
          onBlur={() => setPicking(false)}
          onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setPicking(false))}
        />
      ) : (
        <div className={cx('flex items-center gap-0.5')}>
          <Button size="sm" variant="soft" onClick={toToday}>
            <Sun size={14} /> Hoje
          </Button>
          {isAppointment ? (
            <Button size="sm" onClick={() => keepTask(task.id)} title="Manter registrado no dia original">
              <Bookmark size={14} /> Manter
            </Button>
          ) : (
            <Button size="sm" onClick={() => moveTask(task.id, null)}>
              <Inbox size={14} /> Lista
            </Button>
          )}
          <Button size="sm" onClick={() => setPicking(true)}>
            <CalendarClock size={14} /> Reagendar
          </Button>
          <Button size="sm" onClick={() => deleteTask(task.id, 'Tarefa descartada')}>
            <Trash2 size={14} /> Descartar
          </Button>
        </div>
      )}
    </li>
  );
}
