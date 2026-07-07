import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';

export function FormScreen({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
        <button type="button" onClick={() => navigate(-1)} className="text-muted-foreground p-0.5">
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="font-bold text-base truncate" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
            {title}
          </h1>
          {subtitle && <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="px-4 py-3 lg:px-8 lg:py-6 space-y-4 max-w-lg lg:max-w-2xl mx-auto w-full">
          {children}
        </div>
      </div>
      <div className="px-4 lg:px-8 pb-6 pt-2 flex-shrink-0 border-t border-border">
        <div className="max-w-lg lg:max-w-2xl mx-auto">{footer}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function SubmitButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-50"
      style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
    >
      {label}
    </button>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  render,
}: {
  options: readonly T[];
  value: T | '';
  onChange: (v: T | '') => void;
  render: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(value === opt ? '' : opt)}
          className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
          style={
            value === opt
              ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
              : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
          }
        >
          {render(opt)}
        </button>
      ))}
    </div>
  );
}
