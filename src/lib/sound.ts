/** Sons gerados na hora (sem arquivos): um aviso suave e um alarme que repete. */

function tone(ctx: AudioContext, freq: number, start: number, dur: number, vol: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

/** Dois toques suaves — fim do "Apenas começar". */
export function chime() {
  try {
    const ctx = new AudioContext();
    tone(ctx, 523.25, ctx.currentTime, 1.2, 0.08);
    tone(ctx, 783.99, ctx.currentTime + 0.18, 1.2, 0.08);
    setTimeout(() => ctx.close(), 2000);
  } catch {
    /* sem áudio, sem problema */
  }
}

/**
 * Despertador da "Tarefa completa": um arpejo audível que se repete a cada
 * 3 s até ser silenciado (ou por no máximo 1 minuto). Retorna a função para parar.
 */
export function startAlarm(maxMs = 60_000): () => void {
  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioContext();
  } catch {
    return () => {};
  }
  const ring = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    [659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx!, f, t + i * 0.16, 0.7, 0.16));
    tone(ctx, 1046.5, t + 0.7, 0.9, 0.12);
  };
  ring();
  const id = setInterval(ring, 3000);
  const stop = () => {
    clearInterval(id);
    clearTimeout(limit);
    const c = ctx;
    ctx = null;
    c?.close().catch(() => {});
  };
  const limit = setTimeout(stop, maxMs);
  return stop;
}
