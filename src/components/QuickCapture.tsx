import { useState } from 'react';
import { Inbox, Sun } from 'lucide-react';
import { addTask } from '../lib/store';
import { Modal } from './Modal';
import { cx } from './ui';

/** Ctrl+N: escrever, Enter, pronto. Vai para a Lista por padrão. */
export function QuickCapture({ today, onClose }: { today: string; onClose: () => void }) {
  const [value, setValue] = useState('');
  const [where, setWhere] = useState<'list' | 'today'>('list');

  const save = () => {
    if (!value.trim()) return onClose();
    addTask({ title: value, date: where === 'today' ? today : null, slot: where === 'today' ? 'other' : null });
    onClose();
  };

  const opt = (key: 'list' | 'today', label: string, Icon: typeof Inbox) => (
    <button
      type="button"
      onClick={() => setWhere(key)}
      className={cx(
        'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[13px] cursor-pointer',
        where === key ? 'bg-accent-soft text-accent' : 'text-faint hover:text-text',
      )}
    >
      <Icon size={13} /> {label}
    </button>
  );

  return (
    <Modal onClose={onClose} width="max-w-xl">
      <input
        data-autofocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Tab') {
            e.preventDefault();
            setWhere((w) => (w === 'list' ? 'today' : 'list'));
          }
        }}
        placeholder="Anote agora. Decida depois."
        className="w-full bg-transparent font-display text-xl text-text placeholder:text-faint"
      />
      <div className="mt-4 flex items-center gap-1 border-t border-line pt-3">
        {opt('list', 'Lista', Inbox)}
        {opt('today', 'Hoje', Sun)}
        <span className="ml-auto text-xs text-faint">Enter salva · Tab alterna · Esc fecha</span>
      </div>
    </Modal>
  );
}
