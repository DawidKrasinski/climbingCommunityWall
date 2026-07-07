export function Stars({ count, max = 5 }: { count: number; max?: number }) {
  const filled = Math.max(0, Math.min(max, count));
  return (
    <span className="text-yellow-400 text-sm tracking-tight" aria-label={`${filled}/${max}`}>
      {'★'.repeat(filled)}
      {'☆'.repeat(max - filled)}
    </span>
  );
}
