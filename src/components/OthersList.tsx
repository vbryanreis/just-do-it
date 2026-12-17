import { useState } from 'react';
import { Check, Clock, Plus } from 'lucide-react';
import { othersOn } from '../lib/logic';
import { addTask, setStatus, useAppData } from '../lib/store';
import { useUi } from './AppContext';
import { TaskActions } from './TaskActions';
import { cx } from './ui';

/** Compromissos com horário e extras do dia — fora da regra 1 + 1 + 1. */
export function OthersList({ date, compact }: { date: string; compact?: boolean }) {
  const { tasks } = useAppData();
  const { edit } = useUi();
  const items = othersOn(tasks, date);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');

  const add = () => {
    if (addTask({ title, date, slot: 'other', time: time || null })) {
      setTitle('');
      setTime('');
    }
  };

  return (
    <section>
      {items.length > 0 && (
        <ul className="mb-2 space-y-0.5">
          {items.map((t) => (
            <li key={t.id} className="group flex items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-surface-2/60">
              <button
                type="button"
                aria-label={t.status === 'done' ? 'Desmarcar' : 'Concluir'}
                onClick={() => setStatus(t.id, t.status === 'done' ? 'todo' : 'done')}
                className={cx(
                  'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border cursor-pointer',
                  t.status === 'done' ? 'border-accent bg-accent text-accent-ink' : 'border-faint hover:border-accent',
                )}
              >
                {t.status === 'done' && <Check size={11} strokeWidth={3} />}
              </button>
              {t.time && (
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-xs tabular-nums text-warm">
                  <Clock size={11} /> {t.time}
                </span>
              )}
              <button
                type="button"
                onClick={() => edit({ task: t })}
                className={cx(
                  'min-w-0 flex-1 truncate text-left text-sm cursor-pointer',
                  t.status === 'done' ? 'text-faint line-through' : 'text-text',
                )}
              >
                {t.title}
              </button>
              <TaskActions task={t} className="opacity-0 group-hover:opacity-100 focus-within:opacity-100" />
            </li>
          ))}
        </ul>
      )}
      <div className={cx('flex items-center gap-2 rounded-lg px-1', compact ? '' : 'py-0.5')}>
        <Plus size={15} className="shrink-0 text-faint" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Compromisso ou extra do dia"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-text placeholder:text-faint"
        />
        <input
          type="time"
          aria-label="Horário (opcional)"
          title="Horário (opcional)"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          className="w-[92px] rounded-md bg-transparent px-1 py-1 text-xs text-muted"
        />
      </div>
    </section>
  );
}
