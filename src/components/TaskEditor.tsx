import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { addTask, deleteTask, moveTask, setSlot, updateTask } from '../lib/store';
import type { Slot, Task } from '../lib/types';
import { Modal } from './Modal';
import { Button, cx, inputClass } from './ui';

const SLOTS: { slot: Slot; label: string }[] = [
  { slot: 'main', label: 'Principal' },
  { slot: 'side', label: 'Complementar' },
  { slot: 'fun', label: 'Lazer' },
  { slot: 'other', label: 'Outros' },
];

export interface EditorTarget {
  task?: Task;
  /** Valores iniciais para uma tarefa nova. */
  date?: string | null;
  slot?: Slot | null;
  time?: string | null;
}

/**
 * Editor único de tarefas. Só o nome é obrigatório; Enter salva em qualquer campo.
 */
export function TaskEditor({ target, onClose }: { target: EditorTarget; onClose: () => void }) {
  const t = target.task;
  const [title, setTitle] = useState(t?.title ?? '');
  const [firstStep, setFirstStep] = useState(t?.firstStep ?? '');
  const [goal, setGoal] = useState(t?.goal ?? '');
  const [date, setDate] = useState<string>(t?.date ?? target.date ?? '');
  const [time, setTime] = useState<string>(t?.time ?? target.time ?? '');
  const [slot, setSlotState] = useState<Slot>(t?.slot ?? target.slot ?? 'other');

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) return;
    const d = date || null;
    if (!t) {
      addTask({ title, firstStep, goal, date: d, slot: d ? slot : null, time: d ? time || null : null });
    } else {
      updateTask(t.id, { title: title.trim(), firstStep: firstStep.trim(), goal: goal.trim() });
      if (d !== t.date) moveTask(t.id, d, d ? slot : null);
      else if (d && slot !== t.slot) setSlot(t.id, slot);
      if (d) updateTask(t.id, { time: time || null });
    }
    onClose();
  };

  return (
    <Modal title={t ? 'Editar tarefa' : 'Nova tarefa'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input
          data-autofocus
          className={cx(inputClass, 'text-base')}
          placeholder="Nome da tarefa"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="block">
          <span className="mb-1 block text-xs text-muted">Primeiro passo — a menor ação possível</span>
          <input
            className={inputClass}
            placeholder="Ex.: abrir o material e ler uma página"
            value={firstStep}
            onChange={(e) => setFirstStep(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">Meta (opcional)</span>
          <input
            className={inputClass}
            placeholder="Ex.: estudar quatro horas líquidas"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </label>

        <div className="flex flex-wrap items-end gap-3 pt-1">
          <label className="block">
            <span className="mb-1 block text-xs text-muted">Dia</span>
            <input type="date" className={cx(inputClass, 'w-40')} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {date && (
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Horário (opcional)</span>
              <input type="time" className={cx(inputClass, 'w-32')} value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          )}
          {!date && <p className="pb-2 text-xs text-faint">Sem dia: fica na Lista.</p>}
        </div>

        {date && (
          <div className="flex flex-wrap gap-1">
            {SLOTS.map((s) => (
              <button
                key={s.slot}
                type="button"
                onClick={() => setSlotState(s.slot)}
                className={cx(
                  'h-8 rounded-lg px-3 text-[13px] cursor-pointer border',
                  slot === s.slot ? 'border-accent/50 bg-accent-soft text-accent' : 'border-line text-muted hover:text-text',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-3">
          {t ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                deleteTask(t.id);
                onClose();
              }}
            >
              <Trash2 size={14} /> Excluir
            </Button>
          ) : (
            <span className="text-xs text-faint">Enter salva · Esc fecha</span>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={!title.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
