import { useRef, useState } from 'react';
import { CalendarArrowUp, Check, Pencil, Trash2 } from 'lucide-react';
import { useUi } from '../components/AppContext';
import { MoveMenu } from '../components/MoveMenu';
import { IconButton, Popover } from '../components/ui';
import { backlog } from '../lib/logic';
import { addTask, deleteTask, setStatus, showNotice, useAppData } from '../lib/store';
import type { Task } from '../lib/types';

/** A Lista: esvaziar a cabeça. Nome + Enter, nada mais é exigido. */
export function BacklogView() {
  const { tasks } = useAppData();
  const items = backlog(tasks);
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const add = () => {
    if (addTask({ title: value })) setValue('');
  };

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pb-10 pt-6">
      <header className="mb-4">
        <h1 className="font-display text-[28px] font-semibold text-text">Lista</h1>
        <p className="mt-0.5 text-sm italic text-faint">Anote agora. Decida depois.</p>
      </header>

      <input
        ref={input}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
        placeholder="Tarefa, ideia, compromisso, preocupação… e Enter"
        className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] text-text placeholder:text-faint focus:border-accent/60"
      />

      {items.length === 0 ? (
        <p className="mt-10 text-center text-sm text-faint">Nada por aqui. Cabeça leve.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line/70 rounded-xl border border-line bg-surface">
          {items.map((t) => (
            <BacklogItem key={t.id} task={t} />
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <p className="mt-3 text-center text-xs text-faint">
          {items.length} {items.length === 1 ? 'item' : 'itens'} · nada disso precisa ser feito agora
        </p>
      )}
    </div>
  );
}

function BacklogItem({ task }: { task: Task }) {
  const { edit, today } = useUi();
  const [moving, setMoving] = useState(false);
  return (
    <li className="group flex items-center gap-3 px-3 py-2">
      <button
        type="button"
        aria-label="Concluir"
        title="Já resolvi"
        onClick={() => {
          setStatus(task.id, 'done');
          showNotice('Feito. Saiu da lista.', () => setStatus(task.id, 'todo'));
        }}
        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-faint text-transparent hover:border-accent hover:text-accent cursor-pointer"
      >
        <Check size={11} strokeWidth={3} />
      </button>
      <button type="button" onClick={() => edit({ task })} className="min-w-0 flex-1 text-left cursor-pointer">
        <div className="truncate text-[15px] text-text">{task.title}</div>
        {task.firstStep && <div className="truncate text-xs text-muted">▸ {task.firstStep}</div>}
      </button>
      <div className="relative flex items-center">
        <button
          type="button"
          onClick={() => setMoving((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-muted hover:bg-accent-soft hover:text-accent cursor-pointer"
          title="Enviar para Hoje ou outro dia"
        >
          <CalendarArrowUp size={15} /> Agendar
        </button>
        <span className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <IconButton label="Editar" onClick={() => edit({ task })}>
            <Pencil size={14} />
          </IconButton>
          <IconButton label="Excluir" onClick={() => deleteTask(task.id)}>
            <Trash2 size={14} />
          </IconButton>
        </span>
        <Popover open={moving} onClose={() => setMoving(false)}>
          <MoveMenu task={task} today={today} onDone={() => setMoving(false)} />
        </Popover>
      </div>
    </li>
  );
}
