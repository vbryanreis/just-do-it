import { useEffect, useMemo, useState } from 'react';
import { UiContext, type FocusSession, type UiActions } from './components/AppContext';
import { FocusTimer } from './components/FocusTimer';
import { Nav, type Tab } from './components/Nav';
import { NoticeBar } from './components/Notice';
import { QuickCapture } from './components/QuickCapture';
import { SettingsDialog } from './components/SettingsDialog';
import { TaskEditor, type EditorTarget } from './components/TaskEditor';
import { backlog } from './lib/logic';
import { setSaveErrorHandler } from './lib/persist';
import { showNotice, useAppData, useNotice } from './lib/store';
import { useToday } from './lib/useToday';
import { BacklogView } from './views/Backlog';
import { TodayView } from './views/Today';
import { WeekView } from './views/Week';

export default function App({ startupWarning }: { startupWarning: string | null }) {
  const data = useAppData();
  const today = useToday();
  const notice = useNotice();
  const [tab, setTab] = useState<Tab>('today');
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [focus, setFocus] = useState<FocusSession | null>(null);
  const [capture, setCapture] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Tema
  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
  }, [data.settings.theme]);

  useEffect(() => {
    setSaveErrorHandler(setSaveError);
    if (startupWarning) showNotice(startupWarning);
  }, [startupWarning]);

  // Atalhos de teclado (somente com a janela em foco — nada global).
  const anyDialog = !!editor || !!focus || capture || settingsOpen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (focus) return;
      const typing = (e.target as HTMLElement)?.matches?.('input, textarea, [contenteditable]');
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'n') {
          e.preventDefault();
          if (!anyDialog) setCapture(true);
        } else if (!anyDialog && (k === '1' || k === '2' || k === '3')) {
          e.preventDefault();
          setTab(({ '1': 'today', '2': 'week', '3': 'list' } as const)[k]);
        } else if (k === ',') {
          e.preventDefault();
          setSettingsOpen(true);
        } else if (k === 'z' && !typing && notice?.undo) {
          e.preventDefault();
          notice.undo();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anyDialog, focus, notice]);

  const ui = useMemo<UiActions>(
    () => ({
      today,
      edit: setEditor,
      startFocus: (task, mode = 'start', minutes) =>
        setFocus({ task, mode, minutes: minutes ?? (mode === 'full' ? data.settings.fullTaskMinutes : data.settings.timerMinutes) }),
    }),
    [today, data.settings.fullTaskMinutes, data.settings.timerMinutes],
  );

  return (
    <UiContext.Provider value={ui}>
      <div className="min-h-full">
        <Nav tab={tab} onTab={setTab} onSettings={() => setSettingsOpen(true)} listCount={backlog(data.tasks).length} />
        {saveError && (
          <div className="mx-auto mt-3 w-fit rounded-lg border border-warm/40 px-3 py-1.5 text-xs text-warm">{saveError}</div>
        )}
        <main>
          {tab === 'today' && <TodayView onCapture={() => setCapture(true)} />}
          {tab === 'week' && <WeekView />}
          {tab === 'list' && <BacklogView />}
        </main>
      </div>

      {editor && <TaskEditor target={editor} onClose={() => setEditor(null)} />}
      {capture && <QuickCapture today={today} onClose={() => setCapture(false)} />}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
      {focus && <FocusTimer session={focus} onClose={() => setFocus(null)} />}
      <NoticeBar />
    </UiContext.Provider>
  );
}
