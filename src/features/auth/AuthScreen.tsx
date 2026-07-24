import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Mountain } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatAuthError, loginSchema } from '@/lib/authErrors';

const schema = loginSchema;

export function AuthScreen({ mode }: { mode: 'login' | 'signup' }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isSignup = mode === 'signup';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = schema.safeParse({ email, password, name: isSignup ? name : undefined });
    if (!parsed.success) {
      setError(formatAuthError(parsed.error.issues[0]?.message, t('auth.errorGeneric')));
      return;
    }

    setBusy(true);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (error) throw error;

        // When "Confirm email" is disabled, signUp returns a live session and
        // the user is logged in immediately. Otherwise try to sign in directly.
        if (!data.session) {
          const { data: signIn } = await supabase.auth.signInWithPassword({ email, password });
          if (!signIn.session) {
            setError(t('auth.confirmEmail'));
            return;
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate('/feed');
    } catch (err) {
      setError(formatAuthError(err, t('auth.errorGeneric')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-2 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-muted-foreground p-0.5">
          <ArrowLeft size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-6">
        <div className="flex items-center gap-2 mb-8">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            <Mountain size={18} className="text-white" />
          </div>
          <span
            className="font-bold text-xl"
            style={{ fontFamily: 'Barlow Condensed, sans-serif' }}
          >
            {t('brand')}
          </span>
        </div>

        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {isSignup ? t('auth.createAccount') : t('auth.signIn')}
        </h1>

        <form onSubmit={submit} className="space-y-3">
          {isSignup && (
            <Field
              label={t('auth.name')}
              value={name}
              onChange={setName}
              autoComplete="name"
            />
          )}
          <Field
            label={t('auth.email')}
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
          />
          <Field
            label={t('auth.password')}
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
          />

          {error && <p className="text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            {busy
              ? isSignup
                ? t('auth.creatingAccount')
                : t('auth.signingIn')
              : isSignup
                ? t('auth.signUp')
                : t('auth.signIn')}
          </button>
        </form>

        <p className="text-sm text-muted-foreground text-center mt-6">
          {isSignup ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
          <Link to={isSignup ? '/login' : '/signup'} className="text-primary font-semibold">
            {isSignup ? t('auth.signIn') : t('auth.signUp')}
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-4 py-2.5 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:border-primary/50"
      />
    </label>
  );
}
