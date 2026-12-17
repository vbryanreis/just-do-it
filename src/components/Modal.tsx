import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx, IconButton } from './ui';

/** Diálogo leve: Esc fecha, clique fora fecha, foco vai para o primeiro campo. */
export function Modal({
  title,
  onClose,
  children,
  width = 'max-w-lg',
}: {
  title?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    const first = panel.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea');
    first?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/45 px-4 py-[8vh] backdrop-blur-[2px]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        className={cx('animate-in w-full rounded-2xl border border-line bg-surface p-5 shadow-2xl shadow-black/30', width)}
      >
        {title !== undefined && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-text">{title}</h2>
            <IconButton label="Fechar (Esc)" onClick={onClose}>
              <X size={16} />
            </IconButton>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
