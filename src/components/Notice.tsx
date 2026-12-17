import { useEffect } from 'react';
import { clearNotice, useNotice } from '../lib/store';

/** Aviso discreto no rodapé, com "Desfazer" quando faz sentido. Some sozinho. */
export function NoticeBar() {
  const notice = useNotice();
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => clearNotice(notice.id), 7000);
    return () => clearTimeout(id);
  }, [notice]);
  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div className="animate-in pointer-events-auto flex items-center gap-4 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm text-text shadow-xl shadow-black/25">
        <span>{notice.text}</span>
        {notice.undo && (
          <button
            type="button"
            className="font-medium text-accent hover:underline cursor-pointer"
            onClick={() => {
              notice.undo?.();
              clearNotice(notice.id);
            }}
          >
            Desfazer <span className="text-xs text-faint">Ctrl+Z</span>
          </button>
        )}
      </div>
    </div>
  );
}
