import { useTranslation } from 'react-i18next';
import { Database } from 'lucide-react';

export function MissingConfig() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center h-full px-8 text-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
        <Database size={26} />
      </div>
      <h1 className="font-bold text-lg" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
        {t('setup.title')}
      </h1>
      <p className="text-sm text-muted-foreground max-w-xs">{t('setup.body')}</p>
      <p className="text-xs text-muted-foreground/70 max-w-xs">{t('setup.hint')}</p>
      <code className="text-[11px] bg-muted rounded-lg px-3 py-2 text-muted-foreground">
        cp .env.example .env.local
      </code>
    </div>
  );
}
