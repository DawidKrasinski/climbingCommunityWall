import { describe, it, expect } from 'vitest';
import {
  isValidIsoDate,
  isPastDate,
  isFutureOrToday,
  isValidScheduleDate,
  isValidLogDate,
} from './dates';

const NOW = new Date('2026-06-25T12:00:00Z');

describe('isValidIsoDate', () => {
  it('accepts well-formed ISO dates', () => {
    expect(isValidIsoDate('2026-06-25')).toBe(true);
    expect(isValidIsoDate('2000-01-01')).toBe(true);
  });

  it('rejects malformed dates', () => {
    ['2026/06/25', '25-06-2026', '2026-6-5', 'today', '', '2026-13-01', '2026-02-31'].forEach(
      (d) => expect(isValidIsoDate(d)).toBe(false),
    );
  });

  it('rejects non-strings', () => {
    expect(isValidIsoDate(null)).toBe(false);
    expect(isValidIsoDate(20260625)).toBe(false);
  });
});

describe('past / future helpers', () => {
  it('detects past dates', () => {
    expect(isPastDate('2026-06-24', NOW)).toBe(true);
    expect(isPastDate('2026-06-25', NOW)).toBe(false);
    expect(isPastDate('2026-06-26', NOW)).toBe(false);
  });

  it('detects future-or-today', () => {
    expect(isFutureOrToday('2026-06-25', NOW)).toBe(true);
    expect(isFutureOrToday('2026-06-26', NOW)).toBe(true);
    expect(isFutureOrToday('2026-06-24', NOW)).toBe(false);
  });
});

describe('schedule vs log date rules', () => {
  it('schedule allows empty and future, rejects past', () => {
    expect(isValidScheduleDate(null, NOW)).toBe(true);
    expect(isValidScheduleDate('', NOW)).toBe(true);
    expect(isValidScheduleDate('2026-06-26', NOW)).toBe(true);
    expect(isValidScheduleDate('2026-06-24', NOW)).toBe(false);
    expect(isValidScheduleDate('garbage', NOW)).toBe(false);
  });

  it('log requires a date and rejects the future', () => {
    expect(isValidLogDate(null, NOW)).toBe(false);
    expect(isValidLogDate('', NOW)).toBe(false);
    expect(isValidLogDate('2026-06-25', NOW)).toBe(true);
    expect(isValidLogDate('2026-06-24', NOW)).toBe(true);
    expect(isValidLogDate('2026-06-26', NOW)).toBe(false);
    expect(isValidLogDate('not-a-date', NOW)).toBe(false);
  });
});
