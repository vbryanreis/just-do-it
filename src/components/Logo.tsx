/** Marca própria: um círculo aberto (o dia) e uma seta curta (o primeiro passo). */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M26 9.5A12 12 0 1 0 28 16" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <path d="M13 11l6 5-6 5" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2 select-none">
      <LogoMark />
      <span className="font-display text-[13px] font-bold tracking-[0.18em] text-text">JUST DO IT</span>
    </div>
  );
}
