export const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local YYYY-MM-DD (never toISOString, which shifts dates across UTC). */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseYmd(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(s: string, n: number): string { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
export function daysBetween(a: string, b: string): number { return Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 86400000); }
export function today(): string { return ymd(new Date()); }
export function fmtDate(s: string): string { const d = parseYmd(s); return `${MON[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}`; }
export function fmtDateLong(s: string): string {
  const d = parseYmd(s); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
}
export function fmtMonth(ym: string): string { const [y, m] = ym.split('-').map(Number); return `${MON[m - 1]} ${y}`; }

/** Month index → next YYYY-MM occurrence that isn't in the past. */
export function nextMonth(mi: number): string {
  const now = new Date();
  const y = mi < now.getMonth() ? now.getFullYear() + 1 : now.getFullYear();
  return `${y}-${String(mi + 1).padStart(2, '0')}`;
}
/** Month/day → next future date. */
export function nextDate(mi: number, day: number, year?: number): string {
  const now = new Date();
  let y = year ?? now.getFullYear();
  let d = new Date(y, mi, day, 12);
  if (!year && d.getTime() < now.getTime() - 86400000) { y++; d = new Date(y, mi, day, 12); }
  return ymd(d);
}
export function monthDays(ym: string): string[] {
  const [y, m] = ym.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const out: string[] = [];
  const t = today();
  for (let i = 1; i <= n; i++) { const s = `${ym}-${String(i).padStart(2, '0')}`; if (s > addDays(t, 3)) out.push(s); }
  return out;
}

export function fmtDuration(min: number): string {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}
