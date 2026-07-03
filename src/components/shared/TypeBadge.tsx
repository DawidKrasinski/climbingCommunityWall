import { useTranslation } from 'react-i18next';
import type { ClimbingType } from '@/lib/supabase/database.types';

const styles: Record<string, string> = {
  sport: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  boulder: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  trad: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  indoor: 'bg-green-500/20 text-green-300 border-green-500/30',
  multipitch: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  alpine: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  ice: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
};

export function TypeBadge({ type }: { type: ClimbingType | string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
        styles[type] ?? 'bg-muted text-muted-foreground border-border'
      }`}
    >
      {t(`climbingType.${type}`, { defaultValue: type })}
    </span>
  );
}
