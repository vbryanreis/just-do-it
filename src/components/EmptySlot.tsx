import { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { addTask, getState } from '../lib/store';
import type { Slot } from '../lib/types';
import { Button, cx } from './ui';

const COPY: Record<Exclude<Slot, 'other'>, { label: string; hint: string; placeholder: string }> = {
  main: { label: 'Missão principal', hint: 'A coisa mais importante de hoje.', placeholder: 'O que mais importa hoje?' },
  side: { label: 'Missão complementar', hint: 'Saúde, treino ou algo da casa.', placeholder: 'Ex.: treinar, mercado, consulta…' },
  fun: { label: 'Lazer opcional', hint: 'Só se der vontade.', placeholder: 'Ex.: café, piano, miniaturas…' },
};

/** Espaço vazio de uma missão: um clique para escrever, Enter para salvar. */
export function EmptySlot({ date, slot }: { date: string; slot: Exclude<Slot, 'other'> }) {
  const [writing, setWriting] = useState(false);
  const [value, setValue] = useState('');
  const copy = COPY[slot];
  const isMain = slot === 'main';
  const suggestion = getState().settings.suggestedMain;

  const save = () => {
    if (addTask({ title: value, date, slot })) setValue('');
    setWriting(false);
  };

  return (
    <div
      className={cx(
        'flex flex-col justify-center rounded-2xl border border-dashed border-line',
        isMain ? 'min-h-48 p-6' : 'min-h-[118px] p-4',
      )}
    >
      <span className={cx('text-[11px] font-semibold uppercase tracking-[0.14em]', isMain ? 'text-accent/80' : 'text-faint')}>
        {copy.label}
      </span>
      {writing ? (
        <input
          autoFocus
          value={value}
          placeholder={copy.placeholder}
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') {
              e.stopPropagation();
              setValue('');
              setWriting(false);
            }
          }}
          className={cx(
            'mt-2 w-full border-b border-line bg-transparent pb-1.5 text-text placeholder:text-faint focus:border-accent/60',
            isMain ? 'text-xl' : 'text-[15px]',
          )}
        />
      ) : (
        <>
          <p className="mt-1 text-sm text-faint">{copy.hint}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isMain && suggestion.title && (
              <Button
                variant="soft"
                onClick={() => addTask({ ...suggestion, date, slot: 'main' })}
                title={suggestion.firstStep ? `Primeiro passo: ${suggestion.firstStep}` : undefined}
              >
                <Sparkles size={14} /> {suggestion.title}
              </Button>
            )}
            <Button variant="ghost" size={isMain ? 'md' : 'sm'} onClick={() => setWriting(true)}>
              <Plus size={14} /> {isMain ? 'Outra coisa' : 'Adicionar'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
