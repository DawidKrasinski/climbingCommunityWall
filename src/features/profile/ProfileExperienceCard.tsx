import { useTranslation } from 'react-i18next';
import {
  Award,
  BadgeCheck,
  CheckCircle,
  Clock,
  GraduationCap,
  HeartPulse,
  Shield,
  Trophy,
} from 'lucide-react';
import type { Credential, CredentialKind } from '@/lib/supabase/database.types';
import { visibleCredentialMediaUrls } from '@/lib/profile/credentialMedia';

const KIND_STYLE: Record<
  CredentialKind,
  { Icon: typeof Award; color: string; bg: string; border: string }
> = {
  course: {
    Icon: GraduationCap,
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.12)',
    border: 'rgba(59,130,246,0.25)',
  },
  achievement: {
    Icon: Trophy,
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.12)',
    border: 'rgba(245,158,11,0.25)',
  },
  safety_training: {
    Icon: Shield,
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.12)',
    border: 'rgba(34,197,94,0.25)',
  },
  first_aid: {
    Icon: HeartPulse,
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.12)',
    border: 'rgba(239,68,68,0.25)',
  },
  external: {
    Icon: BadgeCheck,
    color: '#a855f7',
    bg: 'rgba(168,85,247,0.12)',
    border: 'rgba(168,85,247,0.25)',
  },
};

interface ProfileExperienceCardProps {
  credential: Credential;
  locale: string;
}

export function ProfileExperienceCard({ credential, locale }: ProfileExperienceCardProps) {
  const { t } = useTranslation();
  const style = KIND_STYLE[credential.kind] ?? KIND_STYLE.course;
  const { Icon } = style;

  const issuedLabel = credential.issued_on
    ? new Date(credential.issued_on).toLocaleDateString(locale, {
        month: 'short',
        year: 'numeric',
        day: credential.issued_on.length > 7 ? 'numeric' : undefined,
      })
    : null;
  const mediaUrls = visibleCredentialMediaUrls(credential.verification, credential.media_urls);

  return (
    <article className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border"
            style={{ background: style.bg, borderColor: style.border }}
          >
            <Icon size={20} style={{ color: style.color }} />
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-sm leading-snug">{credential.title}</h3>
              <VerificationBadge status={credential.verification} />
            </div>

            <span
              className="inline-flex text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border"
              style={{ color: style.color, background: style.bg, borderColor: style.border }}
            >
              {t(`profile.experience.kind.${credential.kind}`)}
            </span>

            {(credential.issuer || issuedLabel) && (
              <div className="text-xs text-muted-foreground space-y-0.5 pt-0.5">
                {credential.issuer && (
                  <p>
                    <span className="text-foreground/70">{t('profile.experience.issuer')}: </span>
                    {credential.issuer}
                  </p>
                )}
                {issuedLabel && (
                  <p>
                    <span className="text-foreground/70">{t('profile.experience.issued')}: </span>
                    {issuedLabel}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {mediaUrls.length > 0 && (
        <div className="px-4 pb-4 flex gap-2 overflow-x-auto">
          {mediaUrls.map((url) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border border-border bg-muted"
            >
              <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

function VerificationBadge({ status }: { status: Credential['verification'] }) {
  const { t } = useTranslation();

  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full border border-green-400/20 flex-shrink-0">
        <CheckCircle size={11} />
        {t('profile.experience.verified')}
      </span>
    );
  }

  if (status === 'community') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20 flex-shrink-0">
        <Clock size={11} />
        {t('profile.experience.community')}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border flex-shrink-0">
      {t('profile.experience.unverified')}
    </span>
  );
}
