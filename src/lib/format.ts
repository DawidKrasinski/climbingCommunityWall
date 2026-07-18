/**
 * Display and locale helpers for profiles, feed, and messaging.
 * Pure functions — safe to use anywhere without side effects.
 */

/** Two-letter (or one-word prefix) initials for avatar fallbacks. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Deterministic gradient from a string, used when a profile has no avatar. */
export function colorFromString(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  const palette = [
    'linear-gradient(135deg,#f07030,#e05020)',
    'linear-gradient(135deg,#3b82f6,#1d4ed8)',
    'linear-gradient(135deg,#22c55e,#16a34a)',
    'linear-gradient(135deg,#a855f7,#7e22ce)',
    'linear-gradient(135deg,#06b6d4,#0e7490)',
    'linear-gradient(135deg,#f59e0b,#b45309)',
  ];
  return palette[Math.abs(hash) % palette.length];
}

/** Compact relative time, e.g. "5 minutes ago" / "wczoraj". */
export function relativeTime(iso: string, locale = 'en'): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (mins < 1) return rtf.format(0, 'minute');
  if (mins < 60) return rtf.format(-mins, 'minute');
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return rtf.format(-hrs, 'hour');
  const days = Math.round(hrs / 24);
  if (days < 30) return rtf.format(-days, 'day');
  const months = Math.round(days / 30);
  return rtf.format(-months, 'month');
}

/** Partner request grade span, e.g. "6a–7b", or single bound if only one set. */
export function gradeRange(min: string | null, max: string | null): string | null {
  if (min && max) return `${min}–${max}`;
  return min || max || null;
}

/** Localized hour:minute for chat timestamps. */
export function timeOfDay(iso: string, locale = 'en'): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** Profile stat: month + year, e.g. "cze 2026" / "Jun 2026". */
export function formatMemberSince(iso: string, locale = 'en'): string {
  return new Date(iso).toLocaleDateString(locale, {
    month: 'short',
    year: 'numeric',
  });
}
