// Pure helpers for the desktop Facebook-style chat popup manager.
// The list is ordered most-recent-first.

export const MAX_POPUPS = 3;

export function openPopup(list: string[], id: string, max: number = MAX_POPUPS): string[] {
  const without = list.filter((x) => x !== id);
  return [id, ...without].slice(0, max);
}

export function closePopup(list: string[], id: string): string[] {
  return list.filter((x) => x !== id);
}
