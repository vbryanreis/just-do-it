import { useEffect, useRef, useState } from 'react';
import { BellOff, Check, Pause, Play, Plus, X } from 'lucide-react';
import { notify } from '../lib/persist';
import { chime, startAlarm } from '../lib/sound';
import { setStatus, useAppData } from '../lib/store';
import type { FocusSession } from './AppContext';
import { Button } from './ui';

type Phase = 'running' | 'finished' | 'overtime';

function fmt(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const clock = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/**
 * Sessão de foco com dois modos:
 *  - "Apenas começar": tempo curto para vencer a resistência; ao fim, um toque suave.
 *  - "Tarefa completa": tempo maior escolhido; ao fim, despertador que repete até
 *    ser silenciado, notificação do Windows e o ícone piscando na barra de tarefas.
 * Em ambos é possível pausar, continuar além do tempo ou encerrar.
 */
export function FocusTimer({ session, onClose }: { session: FocusSession; onClose: () => void }) {
  const { tasks } = useAppData();
  const live = tasks.find((t) => t.id === session.task.id) ?? session.task;
  const full = session.mode === 'full';

  const [duration, setDuration] = useState(session.minutes * 60_000);
  const [phase, setPhase] = useState<Phase>('running');
  const [ringing, setRinging] = useState(false);
  // Tempo acumulado + instante em que voltou a contar (null = pausado).
  const acc = useRef(0);
  const since = useRef<number | null>(Date.now());
  const stopAlarm = useRef<(() => void) | null>(null);
  const [, force] = useState(0);

  const elapsed = () => acc.current + (since.current ? Date.now() - since.current : 0);
  const paused = since.current === null;

  const silence = () => {
    stopAlarm.current?.();
    stopAlarm.current = null;
    setRinging(false);
  };

  // Garante que o alarme pare ao sair.
  useEffect(() => () => stopAlarm.current?.(), []);

  useEffect(() => {
    const id = setInterval(() => {
      force((n) => n + 1);
      if (phase === 'running' && elapsed() >= duration) {
        setPhase('finished');
        const mins = Math.round(duration / 60_000);
        if (full) {
          stopAlarm.current = startAlarm();
          setRinging(true);
          notify('Tempo concluído · JUST DO IT', `${mins} min de “${live.title}”. Hora de uma pausa.`);
        } else {
          chime();
          notify('Você começou · JUST DO IT', `${mins} min de “${live.title}”. Quer seguir mais um pouco?`);
        }
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, duration, full, live.title]);

  const pause = () => {
    acc.current = elapsed();
    since.current = null;
    force((n) => n + 1);
  };
  const resume = () => {
    since.current = Date.now();
    force((n) => n + 1);
  };

  /** Mais tempo: volta a contar regressivamente a partir de agora. */
  const extend = (min: number) => {
    silence();
    if (phase === 'running') {
      setDuration((d) => d + min * 60_000);
    } else {
      acc.current = elapsed();
      since.current = Date.now(); // recomeça a contar a partir de agora
      setDuration(acc.current + min * 60_000);
      setPhase('running');
      return;
    }
    if (paused) resume();
  };

  const keepGoing = () => {
    silence();
    setPhase('overtime');
    if (paused) resume();
  };

  const close = () => {
    silence();
    onClose();
  };

  const finishTask = () => {
    setStatus(live.id, 'done');
    close();
  };

  const remaining = duration - elapsed();
  const display = phase === 'overtime' ? fmt(elapsed()) : fmt(remaining);
  const endsAt = !paused && phase === 'running' ? clock(new Date(Date.now() + remaining)) : null;

  // Tempo no título da janela (útil com o app minimizado).
  useEffect(() => {
    const original = document.title;
    return () => {
      document.title = original;
    };
  }, []);
  useEffect(() => {
    document.title = phase === 'finished' ? '⏰ Tempo concluído · JUST DO IT' : `${display} · ${live.title}`;
  });

  // Espaço pausa/continua; Esc encerra (ou primeiro silencia o alarme).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (ringing) silence();
        else close();
      } else if (e.code === 'Space' && phase !== 'finished') {
        e.preventDefault();
        if (paused) resume();
        else pause();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const progress = phase === 'running' ? Math.min(1, elapsed() / duration) : 1;
  const mins = Math.round(duration / 60_000);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-6">
      <button
        type="button"
        onClick={close}
        className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-faint hover:bg-surface-2 hover:text-text cursor-pointer"
      >
        <X size={15} /> Encerrar
      </button>

      <div className="animate-in w-full max-w-xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-faint">
          {phase === 'overtime' ? 'Seguindo no fluxo' : full ? `Tarefa completa · ${mins} min` : 'Apenas começar'}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-text">{live.title}</h1>
        {live.firstStep && (
          <p className="mx-auto mt-4 w-fit rounded-xl bg-accent-soft px-4 py-2 text-lg text-text">
            <span className="text-accent">▸</span> {live.firstStep}
          </p>
        )}
        {full && live.goal && <p className="mt-3 text-sm text-muted">Meta: {live.goal}</p>}

        {phase === 'finished' ? (
          <div className="mt-12">
            <p className="font-display text-2xl text-text">
              {full ? `Tempo concluído: ${mins} minutos de foco.` : 'Você começou. Isso era o mais difícil.'}
            </p>
            <p className="mt-2 text-muted">
              {full ? 'Faça uma pausa, siga mais um pouco ou marque como concluída.' : 'Quer seguir mais um pouco ou parar por aqui?'}
            </p>
            {ringing && (
              <Button variant="outline" className="mt-5" onClick={silence} data-autofocus>
                <BellOff size={14} /> Silenciar alarme <span className="text-xs text-faint">Esc</span>
              </Button>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button variant="primary" onClick={keepGoing}>
                <Play size={14} className="fill-current" /> Continuar
              </Button>
              {full && (
                <>
                  <Button variant="outline" onClick={() => extend(10)}>
                    <Plus size={14} /> 10 min
                  </Button>
                  <Button variant="outline" onClick={() => extend(25)}>
                    <Plus size={14} /> 25 min
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={finishTask}>
                <Check size={14} /> Concluí a tarefa
              </Button>
              <Button variant="ghost" onClick={close}>
                Encerrar sessão
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div
              className="mt-12 font-display text-[88px] font-light leading-none tabular-nums text-text"
              style={{ opacity: paused ? 0.45 : 1 }}
            >
              {display}
            </div>
            <div className="mx-auto mt-6 h-1 w-64 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="mt-3 h-4 text-xs text-faint">
              {paused ? 'Pausado' : endsAt ? `Termina às ${endsAt}${full ? ' · o alarme vai tocar' : ''}` : ''}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {paused ? (
                <Button variant="primary" onClick={resume}>
                  <Play size={14} className="fill-current" /> Continuar
                </Button>
              ) : (
                <Button variant="outline" onClick={pause}>
                  <Pause size={14} /> Pausar
                </Button>
              )}
              {full && phase === 'running' && (
                <Button variant="ghost" onClick={() => extend(10)} title="Adicionar 10 minutos">
                  <Plus size={14} /> 10 min
                </Button>
              )}
              <Button variant="ghost" onClick={finishTask}>
                <Check size={14} /> Concluí a tarefa
              </Button>
            </div>
            <p className="mt-6 text-xs text-faint">Espaço pausa · Esc encerra</p>
          </>
        )}
      </div>
    </div>
  );
}
