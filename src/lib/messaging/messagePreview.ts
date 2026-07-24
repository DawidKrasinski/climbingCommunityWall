/** Messenger-style single-line preview: beginning of text + "..." when too long. */
export function truncateMessagePreview(text: string, maxChars: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars).trimEnd()}...`;
}
