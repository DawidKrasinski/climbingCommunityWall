export function CreateStepBar({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="mb-1">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
        <span>{label}</span>
        <span>
          {step}/{total}
        </span>
      </div>
      <div className="h-1 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${(step / total) * 100}%`,
            background: 'linear-gradient(135deg,#f07030,#d95e20)',
          }}
        />
      </div>
    </div>
  );
}

export function CreateHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground rounded-xl border border-border bg-muted/40 px-3 py-2 leading-relaxed">
      {children}
    </p>
  );
}

export function CreateSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider pt-1">
      {children}
    </div>
  );
}
