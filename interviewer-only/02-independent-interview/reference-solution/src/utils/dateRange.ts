import type { DateRange } from '../types';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isValidRange(range: DateRange): boolean {
  return isIsoDate(range.start) && isIsoDate(range.end) && range.start <= range.end;
}

/** True when two inclusive calendar-day ranges share at least one day. */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  // FIX: ranges are inclusive, so a range ending on the day another starts overlaps it.
  // `<` is correct only for half-open ranges [start, end).
  return a.start <= b.end && b.start <= a.end;
}

/** Number of calendar days covered by an inclusive range. */
export function daysInRange(range: DateRange): number {
  const start = Date.parse(`${range.start}T00:00:00Z`);
  const end = Date.parse(`${range.end}T00:00:00Z`);
  return Math.round((end - start) / MS_PER_DAY) + 1;
}
