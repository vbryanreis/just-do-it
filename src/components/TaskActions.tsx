import { useState } from 'react';
import { CalendarArrowUp, Pencil, Trash2 } from 'lucide-react';
import { deleteTask } from '../lib/store';
import type { Task } from '../lib/types';
import { useUi } from './AppContext';
import { MoveMenu } from './MoveMenu';
import { cx, IconButton, Popover } from './ui';

/** Ícones discretos de editar / mover / excluir, visíveis ao passar o mouse. */
export function TaskActions({ task, className }: { task: Task; className?: string }) {
  const { edit, today } = useUi();
  const [moving, setMoving] = useState(false);
  return (
    <div className={cx('relative flex items-center', className, moving && '!opacity-100')}>
      <IconButton label="Editar" onClick={() => edit({ task })}>
        <Pencil size={14} />
      </IconButton>
      <IconButton label="Mover para outro dia" onClick={() => setMoving((v) => !v)}>
        <CalendarArrowUp size={15} />
      </IconButton>
      <IconButton label="Excluir" onClick={() => deleteTask(task.id)}>
        <Trash2 size={14} />
      </IconButton>
      <Popover open={moving} onClose={() => setMoving(false)}>
        <MoveMenu task={task} today={today} onDone={() => setMoving(false)} />
      </Popover>
    </div>
  );
}
