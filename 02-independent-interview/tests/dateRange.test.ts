import { describe, expect, it } from 'vitest';
import { daysInRange, isValidRange, rangesOverlap } from '../src/utils/dateRange';

describe('isValidRange', () => {
  it('accepts a single-day range and rejects reversed or malformed ranges', () => {
    expect(isValidRange({ start: '2026-03-10', end: '2026-03-10' })).toBe(true);
    expect(isValidRange({ start: '2026-03-12', end: '2026-03-10' })).toBe(false);
    expect(isValidRange({ start: '2026-02-30', end: '2026-03-02' })).toBe(false);
  });
});

describe('daysInRange', () => {
  it('counts both the start and end day', () => {
    expect(daysInRange({ start: '2026-03-10', end: '2026-03-10' })).toBe(1);
    expect(daysInRange({ start: '2026-03-30', end: '2026-04-02' })).toBe(4);
  });
});

describe('rangesOverlap', () => {
  it('detects partial overlap and containment', () => {
    expect(rangesOverlap({ start: '2026-03-02', end: '2026-03-10' }, { start: '2026-03-08', end: '2026-03-20' })).toBe(true);
    expect(rangesOverlap({ start: '2026-03-01', end: '2026-03-31' }, { start: '2026-03-10', end: '2026-03-12' })).toBe(true);
  });

  it('returns false for ranges that do not touch', () => {
    expect(rangesOverlap({ start: '2026-03-02', end: '2026-03-06' }, { start: '2026-03-09', end: '2026-03-13' })).toBe(false);
  });

  it('returns false for back-to-back ranges', () => {
    expect(rangesOverlap({ start: '2026-03-02', end: '2026-03-06' }, { start: '2026-03-07', end: '2026-03-13' })).toBe(false);
  });

  it('treats ranges that share a single day as overlapping', () => {
    expect(rangesOverlap({ start: '2026-03-02', end: '2026-03-06' }, { start: '2026-03-06', end: '2026-03-13' })).toBe(true);
    expect(rangesOverlap({ start: '2026-03-10', end: '2026-03-10' }, { start: '2026-03-10', end: '2026-03-10' })).toBe(true);
  });
});
