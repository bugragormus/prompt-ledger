import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import { ModelBadge, RiskPill, ThinkingBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';
import { calculateModelCost, evaluateCardGuardrails, formatUsd, getModelById } from '../lib/rules';

export function DashboardPage() {
  const { data, allModels, createProject, isCloudMode, importDemoToCloud } = useWorkspace();
  const { t, locale } = usePreferences();

  const [createOpen, setCreateOpen] = useState(false);
  const [importingDemo, setImportingDemo] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');

  const metrics = useMemo(() => {
    let monthlyTotal = 0;
    const criticalRisks: Array<{
      projectSlug: string;
      projectName: string;
      cardSlug: string;
      cardName: string;
      modelId: string;
      thinkingLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH' | 'MINIMAL';
      message: string;
      code: string;
    }> = [];

    for (const card of data.cards) {
      const model = getModelById(card.modelId, allModels);
      if (model) {
        monthlyTotal += calculateModelCost(model, card).monthlyTotalUsd;
      }
      const project = data.projects.find((p) => p.id === card.projectId);
      const issues = evaluateCardGuardrails(card, allModels).filter((i) => i.severity === 'critical');
      for (const issue of issues) {
        if (!project) continue;
        criticalRisks.push({
          projectSlug: project.slug,
          projectName: project.name,
          cardSlug: card.slug,
          cardName: card.name,
          modelId: card.modelId,
          thinkingLevel: card.thinkingLevel,
          code: issue.code,
          message: locale === 'tr' ? issue.messageTr : issue.messageEn,
        });
      }
    }

    return {
      totalCards: data.cards.length,
      prodCards: data.cards.filter((c) => c.status === 'production').length,
      monthlyTotal,
      criticalRisks,
    };
  }, [data, allModels, locale]);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    createProject({ name, description, tags });
    setName('');
    setDescription('');
    setTagsText('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.dashboard.title}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.dashboard.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" />
          {t.nav.newProject}
        </button>
      </div>

      {/* Empty Cloud Workspace CTA */}
      {isCloudMode && data.projects.length === 0 && (
        <section
          className="flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-center"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">{t.dashboard.emptyCloudTitle}</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.dashboard.emptyCloudDesc}
            </p>
          </div>
          <button
            type="button"
            disabled={importingDemo}
            onClick={async () => {
              setImportingDemo(true);
              try {
                await importDemoToCloud();
              } finally {
                setImportingDemo(false);
              }
            }}
            className="inline-flex shrink-0 items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            {importingDemo ? t.dashboard.importingDemo : t.dashboard.importDemoBtn}
          </button>
        </section>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t.dashboard.kpiCards, value: String(metrics.totalCards), danger: false },
          { label: t.dashboard.kpiProd, value: String(metrics.prodCards), danger: false },
          { label: t.dashboard.kpiMonthly, value: formatUsd(metrics.monthlyTotal), danger: false },
          {
            label: t.dashboard.kpiRisks,
            value: String(metrics.criticalRisks.length),
            danger: metrics.criticalRisks.length > 0,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border p-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: kpi.danger ? 'var(--status-risk-border)' : 'var(--border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </div>
            <div
              className="font-mono-tech mt-2 text-2xl font-semibold tracking-tight"
              style={{ color: kpi.danger ? 'var(--status-risk-fg)' : 'var(--text-primary)' }}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Active Risks */}
      <section
        className="rounded-lg border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            {metrics.criticalRisks.length > 0 ? (
              <AlertTriangle className="h-4 w-4" style={{ color: 'var(--status-risk-fg)' }} />
            ) : (
              <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--status-prod-fg)' }} />
            )}
            <h2 className="text-sm font-semibold">{t.dashboard.risksTitle}</h2>
          </div>
        </div>
        {metrics.criticalRisks.length === 0 ? (
          <div className="px-5 py-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.dashboard.risksEmpty}
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {metrics.criticalRisks.map((risk, idx) => (
              <Link
                key={`${risk.cardSlug}-${idx}`}
                to={`/projects/${risk.projectSlug}/cards/${risk.cardSlug}`}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-subtle)] sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-mono-tech rounded border px-1.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--status-risk-bg)',
                        color: 'var(--status-risk-fg)',
                        borderColor: 'var(--status-risk-border)',
                      }}
                    >
                      {risk.code}
                    </span>
                    <span className="text-sm font-medium">{risk.cardName}</span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {risk.projectName}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {risk.message}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <ModelBadge modelId={risk.modelId} />
                  <ThinkingBadge level={risk.thinkingLevel} invalid />
                  <ArrowRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Projects Grid */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">{t.dashboard.projectsTitle}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.projects.map((project) => {
            const cards = data.cards.filter((c) => c.projectId === project.id);
            const projectCost = cards.reduce((sum, c) => {
              const model = getModelById(c.modelId, allModels);
              return sum + (model ? calculateModelCost(model, c).monthlyTotalUsd : 0);
            }, 0);
            const riskCount = cards.reduce(
              (sum, c) => sum + evaluateCardGuardrails(c, allModels).filter((i) => i.severity === 'critical').length,
              0,
            );
            const distinctModels = Array.from(new Set(cards.map((c) => c.modelId)));

            return (
              <Link
                key={project.id}
                to={`/projects/${project.slug}`}
                className="group flex flex-col justify-between rounded-lg border p-5 transition-colors hover:border-[var(--border-strong)]"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold group-hover:underline">{project.name}</h3>
                    <RiskPill count={riskCount} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {project.description}
                  </p>
                  {distinctModels.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {distinctModels.map((modelId) => (
                        <ModelBadge key={modelId} modelId={modelId} />
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className="mt-5 flex items-center justify-between border-t pt-3 text-xs"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <span className="font-mono-tech">
                    {cards.length} {t.dashboard.cardsCount} · {formatUsd(projectCost)}/mo
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {t.dashboard.openProject}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Create Project Modal */}
      <Modal open={createOpen} title={t.dashboard.createProjectTitle} onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.dashboard.projectName}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. Docs Assistant"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.dashboard.projectDesc}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.dashboard.projectTags}
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              placeholder="gemini-4, internal"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-md border px-3.5 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="rounded-md px-3.5 py-2 text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              {t.common.create}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
