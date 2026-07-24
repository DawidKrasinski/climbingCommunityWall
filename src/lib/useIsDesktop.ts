import { useEffect, useState } from 'react';

/** Tailwind `lg` breakpoint. Keep in sync with desktop layout classes. */
export const DESKTOP_BREAKPOINT = 1024;

/**
 * Returns true when the viewport is at/above the desktop breakpoint.
 * Use only when layout must branch structurally (sidebar vs bottom nav);
 * prefer CSS breakpoints for purely visual changes (Mobile First).
 */
export function useIsDesktop(breakpoint: number = DESKTOP_BREAKPOINT): boolean {
  const query = `(min-width: ${breakpoint}px)`;

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const onChange = (e: { matches: boolean }) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return isDesktop;
}
