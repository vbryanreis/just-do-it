import { CalendarDays, Inbox, Settings, Sun } from 'lucide-react';
import { Wordmark } from './Logo';
import { cx, IconButton } from './ui';

export type Tab = 'today' | 'week' | 'list';

const TABS: { id: Tab; label: string; Icon: typeof Sun; key: string }[] = [
  { id: 'today', label: 'Hoje', Icon: Sun, key: '1' },
  { id: 'week', label: 'Semana', Icon: CalendarDays, key: '2' },
  { id: 'list', label: 'Lista', Icon: Inbox, key: '3' },
];

export function Nav({ tab, onTab, onSettings, listCount }: { tab: Tab; onTab: (t: Tab) => void; onSettings: () => void; listCount: number }) {
  return (
    <nav className="sticky top-0 z-20 border-b border-line/60 bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1680px] items-center gap-3 px-4">
        <div className="hidden w-40 sm:block">
          <Wordmark />
        </div>
        <div className="mx-auto flex rounded-xl border border-line bg-surface p-1" role="tablist">
          {TABS.map(({ id, label, Icon, key }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              title={`${label} (Ctrl+${key})`}
              onClick={() => onTab(id)}
              className={cx(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-sm transition-colors cursor-pointer',
                tab === id ? 'bg-surface-2 text-text font-medium' : 'text-muted hover:text-text',
              )}
            >
              <Icon size={15} className={tab === id ? 'text-accent' : ''} />
              {label}
              {id === 'list' && listCount > 0 && <span className="text-xs tabular-nums text-faint">{listCount}</span>}
            </button>
          ))}
        </div>
        <div className="flex w-40 justify-end">
          <IconButton label="Configurações (Ctrl+,)" onClick={onSettings}>
            <Settings size={17} />
          </IconButton>
        </div>
      </div>
    </nav>
  );
}
