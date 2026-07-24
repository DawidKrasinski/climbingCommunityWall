import { formatReviewScore, hasReviewScore, trustColor } from '@/lib/trust';

export function TrustScore({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  if (!hasReviewScore(score)) return null;

  const color = trustColor(score);
  const px = size === 'sm' ? 36 : size === 'md' ? 46 : size === 'lg' ? 62 : 84;
  const r = px / 2 - 4;
  const circ = 2 * Math.PI * r;
  const dash = (score / 50) * circ;
  const textSize =
    size === 'sm' ? 'text-[9px]' : size === 'md' ? 'text-[10px]' : size === 'lg' ? 'text-xs' : 'text-sm';

  return (
    <div
      className="relative flex items-center justify-center flex-shrink-0"
      style={{ width: px, height: px }}
      aria-label={formatReviewScore(score)}
    >
      <svg width={px} height={px} className="absolute -rotate-90">
        <circle cx={px / 2} cy={px / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3" />
        <circle
          cx={px / 2}
          cy={px / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-mono font-bold tabular-nums leading-none ${textSize}`} style={{ color }}>
        {formatReviewScore(score)}
      </span>
    </div>
  );
}
