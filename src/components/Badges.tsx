import { AlertTriangle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import { usePreferences } from '../i18n/context';
import type { FeatureStatus, GuardrailStatus, ThinkingLevel } from '../types/domain';

export function StatusBadge({ status }: { status: FeatureStatus }) {
  const { t } = usePreferences();
  const styles: Record<FeatureStatus, React.CSSProperties> = {
    production: {
      backgroundColor: 'var(--status-prod-bg)',
      color: 'var(--status-prod-fg)',
      borderColor: 'var(--status-prod-border)',
    },
    testing: {
      backgroundColor: 'var(--status-test-bg)',
      color: 'var(--status-test-fg)',
      borderColor: 'var(--status-test-border)',
    },
    draft: {
      backgroundColor: 'var(--status-draft-bg)',
      color: 'var(--status-draft-fg)',
      borderColor: 'var(--status-draft-border)',
    },
    deprecated: {
      backgroundColor: 'var(--status-draft-bg)',
      color: 'var(--text-muted)',
      borderColor: 'var(--border)',
    },
  };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={styles[status]}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {t.status[status]}
    </span>
  );
}

export function ModelBadge({ modelId }: { modelId: string }) {
  return (
    <span
      className="font-mono-tech inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border)',
        color: 'var(--text-primary)',
      }}
    >
      {modelId}
    </span>
  );
}

export function ThinkingBadge({ level, invalid }: { level: ThinkingLevel; invalid?: boolean }) {
  return (
    <span
      className="font-mono-tech inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={
        invalid
          ? {
              backgroundColor: 'var(--status-risk-bg)',
              color: 'var(--status-risk-fg)',
              borderColor: 'var(--status-risk-border)',
            }
          : {
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
              borderColor: 'var(--border-strong)',
            }
      }
    >
      {invalid && <AlertTriangle className="h-3 w-3" />}
      {level}
    </span>
  );
}

export function GuardrailStatusIcon({ status }: { status: GuardrailStatus }) {
  if (status === 'pass') return <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--status-prod-fg)' }} />;
  if (status === 'fail') return <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--status-risk-fg)' }} />;
  if (status === 'skip') return <MinusCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />;
  return <Clock className="h-4 w-4 shrink-0" style={{ color: 'var(--status-test-fg)' }} />;
}

export function RiskPill({ count }: { count: number }) {
  const { t } = usePreferences();
  if (count === 0) return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{
        backgroundColor: 'var(--status-risk-bg)',
        color: 'var(--status-risk-fg)',
        borderColor: 'var(--status-risk-border)',
      }}
    >
      <AlertTriangle className="h-3 w-3" />
      {count} {count === 1 ? t.dashboard.riskCount : t.dashboard.riskCountPlural}
    </span>
  );
}
