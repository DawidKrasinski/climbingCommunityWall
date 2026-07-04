/** Small numeric badge for nav icons (messages, alerts, …). */
export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span className="absolute -top-1.5 -right-2 min-w-[1rem] h-4 px-1 rounded-full bg-primary text-white text-[9px] flex items-center justify-center font-bold leading-none">
      {count > 9 ? '9+' : count}
    </span>
  );
}
