import { describe, expect, it } from 'vitest';
import { addDays, isIsoDate, startOfWeek } from '../src/utils/dates';

describe('date utilities', () => {
  it('recognises valid and invalid ISO dates', () => {
    expect(isIsoDate('2026-03-09')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('09/03/2026')).toBe(false);
  });

  it('adds days across a month boundary', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('returns the Monday for a mid-week date', () => {
    expect(startOfWeek('2026-03-11')).toBe('2026-03-09');
  });

  it('returns the same date for a Monday', () => {
    expect(startOfWeek('2026-03-09')).toBe('2026-03-09');
  });

  it('returns the preceding Monday for a Sunday', () => {
    expect(startOfWeek('2026-03-15')).toBe('2026-03-09');
  });
});
