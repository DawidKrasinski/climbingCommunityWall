import { describe, it, expect } from 'vitest';
import {
  isValidGrade,
  gradeToIndex,
  isValidGradeRange,
  detectGradeSystem,
} from './grades';

describe('grade validation', () => {
  it('accepts valid french sport grades', () => {
    ['1', '5a', '6a+', '7b', '7b+', '8c', '9a'].forEach((g) =>
      expect(isValidGrade(g)).toBe(true),
    );
  });

  it('accepts valid v-scale boulder grades', () => {
    ['V0', 'v5', 'V10', 'V17', 'VB', 'v8+', 'V6-'].forEach((g) =>
      expect(isValidGrade(g)).toBe(true),
    );
  });

  it('rejects malformed and out-of-range grades', () => {
    ['', '   ', 'abc', '10a', '0', 'V18', 'V99', '6z', '7++', '😀', 'DROP TABLE'].forEach((g) =>
      expect(isValidGrade(g)).toBe(false),
    );
  });

  it('rejects non-string input', () => {
    expect(isValidGrade(null)).toBe(false);
    expect(isValidGrade(undefined)).toBe(false);
    expect(isValidGrade(7)).toBe(false);
    expect(isValidGrade({})).toBe(false);
  });

  it('detects the grade system', () => {
    expect(detectGradeSystem('7a')).toBe('french');
    expect(detectGradeSystem('V5')).toBe('vscale');
    expect(detectGradeSystem('nope')).toBeNull();
  });

  it('orders grades monotonically within a system', () => {
    expect(gradeToIndex('6a')!).toBeLessThan(gradeToIndex('6a+')!);
    expect(gradeToIndex('6a+')!).toBeLessThan(gradeToIndex('6b')!);
    expect(gradeToIndex('7c')!).toBeLessThan(gradeToIndex('8a')!);
    expect(gradeToIndex('V4')!).toBeLessThan(gradeToIndex('V5')!);
    expect(gradeToIndex('VB')!).toBeLessThan(gradeToIndex('V0')!);
  });

  it('keeps french and v-scale in separate numeric bands', () => {
    expect(gradeToIndex('9a')!).toBeLessThan(gradeToIndex('V0')!);
  });
});

describe('grade range validation', () => {
  it('allows empty ranges', () => {
    expect(isValidGradeRange(null, null)).toBe(true);
    expect(isValidGradeRange('', '')).toBe(true);
    expect(isValidGradeRange('6a', null)).toBe(true);
  });

  it('rejects inverted ranges', () => {
    expect(isValidGradeRange('7b', '6a')).toBe(false);
    expect(isValidGradeRange('V8', 'V3')).toBe(false);
  });

  it('accepts well-ordered ranges', () => {
    expect(isValidGradeRange('6a', '7b')).toBe(true);
    expect(isValidGradeRange('V3', 'V8')).toBe(true);
    expect(isValidGradeRange('6a', '6a')).toBe(true);
  });

  it('rejects cross-system ranges', () => {
    expect(isValidGradeRange('6a', 'V5')).toBe(false);
  });

  it('rejects ranges with malformed endpoints', () => {
    expect(isValidGradeRange('6a', 'xyz')).toBe(false);
    expect(isValidGradeRange('zzz', '7a')).toBe(false);
  });
});
