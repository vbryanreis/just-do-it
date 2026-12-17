import { useState } from 'react';
import { Download, FolderOpen, Moon, Sun, Upload } from 'lucide-react';
import { bridge, isDesktop } from '../lib/persist';
import { getState, replaceAll, showNotice, updateSettings, useAppData } from '../lib/store';
import { makeBackup, parseBackup } from '../lib/validate';
import { Modal } from './Modal';
import { Button, cx, inputClass } from './ui';

/** Só o essencial: tema, nome, temporizador, treinos, sugestão principal e backup. */
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { settings } = useAppData();
  const [error, setError] = useState<string | null>(null);

  const doExport = async () => {
    setError(null);
    const payload = makeBackup(getState());
    if (bridge) {
      const res = await bridge.exportBackup(payload);
      if (res.ok) showNotice('Backup exportado.');
      else if (!res.canceled) setError(res.error ?? 'Não foi possível exportar.');
    } else {
      const blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `just-do-it-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    }
  };

  const applyImport = (raw: unknown) => {
    const before = getState();
    const data = parseBackup(raw);
    replaceAll(data);
    showNotice(`Backup restaurado: ${data.tasks.length} tarefas.`, () => replaceAll(before));
    onClose();
  };

  const doImport = async () => {
    setError(null);
    try {
      if (bridge) {
        const res = await bridge.importBackup();
        if (res.canceled) return;
        if (!res.ok) throw new Error(res.error);
        applyImport(res.raw);
      } else {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            applyImport(JSON.parse(await file.text()));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Arquivo inválido.');
          }
        };
        input.click();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Arquivo inválido.');
    }
  };

  const row = 'grid grid-cols-[1fr_auto] items-center gap-4 py-2.5';
  const label = 'text-sm text-text';

  return (
    <Modal title="Configurações" onClose={onClose}>
      <div className="divide-y divide-line">
        <div className={row}>
          <span className={label}>Tema</span>
          <div className="flex rounded-lg border border-line p-0.5">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => updateSettings({ theme: t })}
                className={cx(
                  'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] cursor-pointer',
                  settings.theme === t ? 'bg-accent-soft text-accent' : 'text-muted hover:text-text',
                )}
              >
                {t === 'dark' ? <Moon size={13} /> : <Sun size={13} />}
                {t === 'dark' ? 'Escuro' : 'Claro'}
              </button>
            ))}
          </div>
        </div>
        <label className={row}>
          <span className={label}>Seu nome</span>
          <input className={cx(inputClass, 'w-44')} value={settings.name} onChange={(e) => updateSettings({ name: e.target.value })} />
        </label>
        <label className={row}>
          <span className={label}>Temporizador “Apenas começar” (min)</span>
          <input
            type="number"
            min={1}
            max={120}
            className={cx(inputClass, 'w-20 text-center')}
            value={settings.timerMinutes}
            onChange={(e) => updateSettings({ timerMinutes: Math.min(120, Math.max(1, Number(e.target.value) || 10)) })}
          />
        </label>
        <label className={row}>
          <span className={label}>“Tarefa completa” padrão (min)</span>
          <input
            type="number"
            min={5}
            max={480}
            className={cx(inputClass, 'w-20 text-center')}
            value={settings.fullTaskMinutes}
            onChange={(e) => updateSettings({ fullTaskMinutes: Math.min(480, Math.max(5, Number(e.target.value) || 50)) })}
          />
        </label>
        <label className={row}>
          <span className={label}>Meta semanal de treinos</span>
          <input
            type="number"
            min={0}
            max={7}
            className={cx(inputClass, 'w-20 text-center')}
            value={settings.workoutGoal}
            onChange={(e) => updateSettings({ workoutGoal: Math.min(7, Math.max(0, Number(e.target.value) || 0)) })}
          />
        </label>
        <div className="py-3">
          <span className={label}>Missão principal sugerida</span>
          <div className="mt-2 grid gap-2">
            {(
              [
                ['title', 'Tarefa'],
                ['firstStep', 'Primeiro passo'],
                ['goal', 'Meta'],
              ] as const
            ).map(([key, ph]) => (
              <input
                key={key}
                className={inputClass}
                placeholder={ph}
                value={settings.suggestedMain[key]}
                onChange={(e) => updateSettings({ suggestedMain: { ...settings.suggestedMain, [key]: e.target.value } })}
              />
            ))}
          </div>
        </div>
        <div className="py-3">
          <span className={label}>Backup</span>
          <p className="mt-0.5 text-xs text-muted">
            Tudo é salvo automaticamente neste computador. Exporte de vez em quando para guardar em outro lugar.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={doExport}>
              <Download size={14} /> Exportar backup
            </Button>
            <Button variant="outline" size="sm" onClick={doImport}>
              <Upload size={14} /> Restaurar backup
            </Button>
            {isDesktop && (
              <Button variant="ghost" size="sm" onClick={() => bridge?.openDataFolder()}>
                <FolderOpen size={14} /> Pasta de dados
              </Button>
            )}
          </div>
          {error && <p className="mt-2 text-xs text-warm">{error}</p>}
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] text-faint">JUST DO IT · v{__APP_VERSION__} · Menos pensamento, mais ação.</p>
    </Modal>
  );
}
