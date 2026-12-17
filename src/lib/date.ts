/** Datas sempre no horário local do computador, como chaves AAAA-MM-DD. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(now: Date = new Date()): string {
  return toKey(now);
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // meio-dia evita surpresas com horário de verão
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Segunda-feira da semana que contém a data. */
export function weekStart(key: string): string {
  const d = fromKey(key);
  const dow = (d.getDay() + 6) % 7; // 0 = segunda
  return addDays(key, -dow);
}

export function weekDays(key: string): string[] {
  const start = weekStart(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function isValidKey(key: unknown): key is string {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && toKey(fromKey(key)) === key;
}

const longFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const weekdayShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const weekdayLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });

/** "terça-feira, 15 de dezembro" */
export function formatLong(key: string): string {
  return longFmt.format(fromKey(key));
}

/** "15/12" */
export function formatShort(key: string): string {
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
}

/** "15/12/2026" */
export function formatBR(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

/** "seg" */
export function formatWeekdayShort(key: string): string {
  return weekdayShort.format(fromKey(key)).replace('.', '');
}

export function formatWeekday(key: string): string {
  return weekdayLong.format(fromKey(key));
}

/** "hoje", "amanhã", "ontem" ou "qua, 16/12". */
export function relativeLabel(key: string, today: string): string {
  if (key === today) return 'hoje';
  if (key === addDays(today, 1)) return 'amanhã';
  if (key === addDays(today, -1)) return 'ontem';
  return `${formatWeekdayShort(key)}, ${formatShort(key)}`;
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'Boa noite';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function dayOfYear(key: string): number {
  const d = fromKey(key);
  const start = new Date(d.getFullYear(), 0, 1, 12);
  return Math.round((d.getTime() - start.getTime()) / 86400000);
}

/** Só a primeira letra maiúscula: "Terça-feira, 15 de dezembro". */
export function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
