export const MS_PER_MINUTE = 60 * 1000;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
export const MS_PER_WEEK = 7 * MS_PER_DAY;

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  return `${y}-${m}-${day}`;
}

export function toDateTimeString(d: Date): string {
  const date = toDateString(d);
  const h = pad2(d.getHours());
  const min = pad2(d.getMinutes());
  return `${date}T${h}:${min}`;
}

export function parseDate(s: string): Date {
  if (s.includes('T')) {
    const [datePart, timePart] = s.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    const [h, min] = (timePart || '00:00').split(':').map(Number);
    return new Date(y, m - 1, d, h || 0, min || 0, 0, 0);
  }
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function addMinutes(d: Date, n: number): Date {
  return new Date(d.getTime() + n * MS_PER_MINUTE);
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  const targetMonth = r.getMonth() + n;
  const origDay = r.getDate();
  r.setDate(1);
  r.setMonth(targetMonth);
  const lastDay = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(origDay, lastDay));
  return r;
}

export function addYears(d: Date, n: number): Date {
  const r = new Date(d);
  const origMonth = r.getMonth();
  const origDay = r.getDate();
  r.setFullYear(r.getFullYear() + n);
  if (r.getMonth() !== origMonth) {
    r.setDate(0);
  }
  if (r.getDate() > origDay) {
    r.setDate(origDay);
  }
  return r;
}

export function diffMinutes(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / MS_PER_MINUTE);
}

export function diffDays(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / MS_PER_DAY);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function startOfWeek(d: Date, weekStartsOn: 0 | 1 = 1): Date {
  const r = startOfDay(d);
  const currentDay = r.getDay();
  const diff = (currentDay - weekStartsOn + 7) % 7;
  r.setDate(r.getDate() - diff);
  return r;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getNthWeekdayOfMonth(
  year: number,
  month: number,
  weekday: number,
  ordinal: number
): number {
  if (ordinal === -1) {
    const last = new Date(year, month + 1, 0);
    const diff = (last.getDay() - weekday + 7) % 7;
    return last.getDate() - diff;
  }
  const first = new Date(year, month, 1);
  const diff = (weekday - first.getDay() + 7) % 7;
  return 1 + diff + (ordinal - 1) * 7;
}

export function clampDate(d: Date, min: Date, max: Date): Date {
  if (d < min) return new Date(min);
  if (d > max) return new Date(max);
  return new Date(d);
}

export function formatTime(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateShort(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatDateTimeRange(startStr: string, endStr: string): string {
  const s = parseDate(startStr);
  const e = parseDate(endStr);
  if (isSameDay(s, e)) {
    return `${formatDateShort(s)} ${formatTime(s)}-${formatTime(e)}`;
  }
  return `${formatDateShort(s)} ${formatTime(s)} - ${formatDateShort(e)} ${formatTime(e)}`;
}
