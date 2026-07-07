// Grade parsing & validation for the supported systems.
// Kept pure and dependency-free so it is exhaustively unit-testable.
//
//  - French sport: 1..9, optional sub a/b/c, optional + (e.g. 6a, 7b+, 9a)
//  - V-scale boulder: V0..V17 (optionally with + / -), VB
//  - UIAA (roman-ish): not parsed numerically here, accepted as freeform trad
//
// Returns a normalized numeric "difficulty index" so ranges can be compared.

export type GradeSystem = 'french' | 'vscale';

const FRENCH_RE = /^([1-9])([abc])?(\+)?$/i;
const VSCALE_RE = /^v(b|\d{1,2})([+-])?$/i;

export function detectGradeSystem(input: string): GradeSystem | null {
  const g = input.trim().toLowerCase();
  if (VSCALE_RE.test(g)) return 'vscale';
  if (FRENCH_RE.test(g)) return 'french';
  return null;
}

export function isValidGrade(input: unknown): input is string {
  if (typeof input !== 'string') return false;
  const g = input.trim();
  if (g.length === 0 || g.length > 5) return false;
  // gradeToIndex also enforces numeric bounds (e.g. rejects V18, V99).
  return detectGradeSystem(g) !== null && gradeToIndex(g) !== null;
}

/**
 * Maps a grade to a comparable number. French and V-scale live on different
 * scales; we keep them in separate numeric bands so cross-system comparison is
 * never accidentally meaningful (french < 1000, vscale >= 1000).
 */
export function gradeToIndex(input: string): number | null {
  const g = input.trim().toLowerCase();

  const vs = VSCALE_RE.exec(g);
  if (vs) {
    const base = vs[1] === 'b' ? -1 : parseInt(vs[1], 10);
    if (Number.isNaN(base) || base > 17) return null;
    const mod = vs[2] === '+' ? 0.5 : vs[2] === '-' ? -0.5 : 0;
    return 1000 + (base + mod);
  }

  const fr = FRENCH_RE.exec(g);
  if (fr) {
    const num = parseInt(fr[1], 10);
    const sub = fr[2] ? { a: 0, b: 0.33, c: 0.66 }[fr[2] as 'a' | 'b' | 'c'] : 0;
    const plus = fr[3] ? 0.16 : 0;
    return num + sub + plus;
  }

  return null;
}

/** Validates that a grade range is well-formed and not inverted. */
export function isValidGradeRange(
  min: string | null | undefined,
  max: string | null | undefined,
): boolean {
  const hasMin = !!min && min.trim() !== '';
  const hasMax = !!max && max.trim() !== '';
  if (!hasMin && !hasMax) return true; // both optional/empty is fine
  if (hasMin && !isValidGrade(min!)) return false;
  if (hasMax && !isValidGrade(max!)) return false;
  if (hasMin && hasMax) {
    const a = gradeToIndex(min!);
    const b = gradeToIndex(max!);
    if (a == null || b == null) return false;
    // Disallow comparing across systems (e.g. min "6a" max "V5").
    const sameBand = a >= 1000 === b >= 1000;
    if (!sameBand) return false;
    if (a > b) return false; // inverted range
  }
  return true;
}
