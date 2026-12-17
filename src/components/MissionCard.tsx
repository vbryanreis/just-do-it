import { Check, CircleDot, Play, Plus } from 'lucide-react';
import { markStarted, setStatus } from '../lib/store';
import type { Slot, Task } from '../lib/types';
import { useUi } from './AppContext';
import { TaskActions } from './TaskActions';
import { FullTaskButton } from './FullTaskButton';
import { Button, cx } from './ui';

const LABEL: Record<Exclude<Slot, 'other'>, string> = {
  main: 'Missão principal',
  side: 'Missão complementar',
  fun: 'Lazer opcional',
};

export function StatusPill({ task }: { task: Task }) {
  if (task.status === 'todo') return null;
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        task.status === 'done' ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-muted',
      )}
    >
      {task.status === 'done' ? <Check size={11} strokeWidth={3} /> : <CircleDot size={11} />}
      {task.status === 'done' ? 'Concluída' : 'Iniciada'}
    </span>
  );
}

/**
 * Cartão de uma missão do dia. A principal ganha mais espaço e o primeiro passo
 * em destaque; as outras são mais compactas.
 */
export function MissionCard({ task, slot, canFocus }: { task: Task; slot: Exclude<Slot, 'other'>; canFocus: boolean }) {
  const { edit, startFocus } = useUi();
  const isMain = slot === 'main';
  const done = task.status === 'done';

  return (
    <article
      className={cx(
        'group animate-in relative flex flex-col rounded-2xl border bg-surface transition-colors',
        isMain ? 'border-line p-6' : 'border-line/80 p-4',
        done && 'opacity-75',
      )}
    >
      <header className="flex min-h-8 items-center gap-2">
        <span className={cx('text-[11px] font-semibold uppercase tracking-[0.14em]', isMain ? 'text-accent' : 'text-faint')}>
          {LABEL[slot]}
        </span>
        <StatusPill task={task} />
        <TaskActions task={task} className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100" />
      </header>

      <button
        type="button"
        onClick={() => edit({ task })}
        className={cx(
          'mt-1 text-left font-display font-semibold leading-snug text-text cursor-pointer hover:text-accent transition-colors',
          isMain ? 'text-[26px]' : 'text-[17px]',
          done && 'line-through decoration-faint decoration-1',
        )}
      >
        {task.title}
      </button>

      {task.firstStep ? (
        <div
          className={cx(
            'mt-3 flex items-start gap-2 rounded-xl',
            isMain ? 'bg-accent-soft px-4 py-3' : 'px-0 py-0',
          )}
        >
          <Play size={isMain ? 15 : 12} className={cx('mt-[3px] shrink-0 text-accent', isMain && 'fill-current')} />
          <div>
            {isMain && <div className="text-[11px] uppercase tracking-wider text-accent/80">Primeiro passo</div>}
            <div className={cx(isMain ? 'text-[16px] text-text' : 'text-[13px] text-muted')}>{task.firstStep}</div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => edit({ task })}
          className={cx(
            'mt-2 inline-flex w-fit items-center gap-1 text-[13px] text-faint hover:text-accent cursor-pointer',
            isMain && 'mt-3',
          )}
        >
          <Plus size={13} /> Definir o primeiro passo
        </button>
      )}

      {task.goal && <p className={cx('mt-2 text-muted', isMain ? 'text-sm' : 'text-[13px]')}>Meta: {task.goal}</p>}

      <footer className={cx('flex flex-wrap items-center gap-1.5', isMain ? 'mt-5' : 'mt-3')}>
        {canFocus && !done && (
          <Button
            variant={isMain ? 'primary' : 'soft'}
            size={isMain ? 'md' : 'sm'}
            onClick={() => {
              markStarted(task.id);
              startFocus(task);
            }}
          >
            <Play size={14} className="fill-current" /> Apenas começar
          </Button>
        )}
        {canFocus && !done && <FullTaskButton task={task} size={isMain ? 'md' : 'sm'} />}
        {!done && (
          <Button
            variant="ghost"
            size={isMain ? 'md' : 'sm'}
            onClick={() => setStatus(task.id, task.status === 'started' ? 'todo' : 'started')}
            className={task.status === 'started' ? '!text-accent' : ''}
            title="Marcar como iniciada"
          >
            <CircleDot size={14} /> {task.status === 'started' ? 'Iniciada' : 'Iniciei'}
          </Button>
        )}
        <Button
          variant={done ? 'soft' : 'ghost'}
          size={isMain ? 'md' : 'sm'}
          onClick={() => setStatus(task.id, done ? 'started' : 'done')}
          title={done ? 'Desmarcar conclusão' : isMain ? 'Meta cumprida' : 'Concluir'}
        >
          <Check size={14} strokeWidth={2.5} /> {done ? 'Concluída' : 'Concluí'}
        </Button>
      </footer>
    </article>
  );
}
