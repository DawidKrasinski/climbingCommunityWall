// Date validation helpers. All comparisons are done on calendar days in UTC to
// avoid timezone-dependent off-by-one bugs in logs and scheduling.

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(input: unknown): input is string {
  if (typeof input !== 'string') return false;
  if (!ISO_DATE_RE.test(input)) return false;
  const d = new Date(input + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return false;
  // Guard against rollovers like 2024-02-31 -> 2024-03-02
  return input === d.toISOString().slice(0, 10);
}

/** Calendar day (UTC) for "now" or a given clock, as YYYY-MM-DD. */
export function today(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isPastDate(input: string, now: Date = new Date()): boolean {
  if (!isValidIsoDate(input)) return false;
  return input < today(now);
}

export function isFutureOrToday(input: string, now: Date = new Date()): boolean {
  return isValidIsoDate(input) && input >= today(now);
}

/**
 * Partner requests / events must not be scheduled in the past. A null/empty
 * date is allowed (open-ended request).
 */
export function isValidScheduleDate(
  input: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (input == null || input === '') return true;
  return isFutureOrToday(input, now);
}

/** A logged climb/activity must not be in the future. */
export function isValidLogDate(
  input: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (input == null || input === '') return false; // climbs require a date
  if (!isValidIsoDate(input)) return false;
  return input <= today(now);
}
