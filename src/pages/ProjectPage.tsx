import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, LayoutGrid, List, Plus, Search, Trash2 } from 'lucide-react';
import { ModelBadge, RiskPill, StatusBadge, ThinkingBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';
import { calculateModelCost, evaluateCardGuardrails, formatUsd, getModelById } from '../lib/rules';
import type { FeatureStatus, RoleType, ThinkingLevel } from '../types/domain';

export function ProjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data, allModels, createCard, deleteProject } = useWorkspace();
  const { t } = usePreferences();

  const project = data.projects.find((p) => p.slug === slug);
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [query, setQuery] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | FeatureStatus>('all');
  const [riskOnly, setRiskOnly] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [cardName, setCardName] = useState('');
  const [modelId, setModelId] = useState('gemini-4-neon');
  const [roleType, setRoleType] = useState<RoleType>('worker');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>('HIGH');
  const [avgInput, setAvgInput] = useState(6000);
  const [avgOutput, setAvgOutput] = useState(1200);
  const [monthlyReqs, setMonthlyReqs] = useState(10000);
  const [ownerName, setOwnerName] = useState('Solo Dev');

  const cards = useMemo(() => {
    if (!project) return [];
    return data.cards
      .filter((c) => c.projectId === project.id)
      .filter((c) => (modelFilter === 'all' ? true : c.modelId === modelFilter))
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!riskOnly) return true;
        return evaluateCardGuardrails(c, allModels).some((i) => i.severity === 'critical');
      })
      .filter((c) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.modelId.toLowerCase().includes(q) ||
          c.roleType.toLowerCase().includes(q)
        );
      });
  }, [data.cards, project, modelFilter, statusFilter, riskOnly, query]);

  if (!project) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm hover:underline" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
        <div className="rounded-lg border p-8 text-center text-sm" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          {t.common.noResults}
        </div>
      </div>
    );
  }

  const handleCreateCard = (e: FormEvent) => {
    e.preventDefault();
    if (!cardName.trim()) return;
    const created = createCard({
      projectId: project.id,
      name: cardName,
      modelId,
      roleType,
      thinkingLevel,
      avgInputTokens: avgInput,
      avgOutputTokens: avgOutput,
      monthlyRequests: monthlyReqs,
      ownerName,
    });
    setCardName('');
    setCreateOpen(false);
    navigate(`/projects/${project.slug}/cards/${created.slug}`);
  };

  const handleDeleteProject = () => {
    if (!window.confirm(`${t.common.confirmDelete}: ${project.name}?`)) return;
    deleteProject(project.id);
    navigate('/');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.nav.overview}
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
            <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              {project.description}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!project.isDemo && (
              <button
                type="button"
                onClick={handleDeleteProject}
                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--status-risk-fg)' }}
              >
                <Trash2 className="h-4 w-4" />
                {t.common.delete}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Plus className="h-4 w-4" />
              {t.project.newCard}
            </button>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-56 rounded-md border py-1.5 pr-3 pl-8 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="rounded-md border px-2.5 py-1.5 text-sm outline-none"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            <option value="all">{t.project.filterModel}</option>
            {allModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | FeatureStatus)}
            className="rounded-md border px-2.5 py-1.5 text-sm outline-none"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            <option value="all">{t.project.filterStatus}</option>
            <option value="production">{t.status.production}</option>
            <option value="testing">{t.status.testing}</option>
            <option value="draft">{t.status.draft}</option>
            <option value="deprecated">{t.status.deprecated}</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <input type="checkbox" checked={riskOnly} onChange={(e) => setRiskOnly(e.target.checked)} />
            {t.project.riskOnly}
          </label>
        </div>

        <div
          className="inline-flex rounded-md border p-0.5 text-xs font-medium"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <button
            type="button"
            onClick={() => setView('table')}
            className="inline-flex items-center gap-1 rounded px-2.5 py-1"
            style={{
              backgroundColor: view === 'table' ? 'var(--bg-surface)' : 'transparent',
              color: view === 'table' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <List className="h-3.5 w-3.5" />
            {t.project.tableView}
          </button>
          <button
            type="button"
            onClick={() => setView('cards')}
            className="inline-flex items-center gap-1 rounded px-2.5 py-1"
            style={{
              backgroundColor: view === 'cards' ? 'var(--bg-surface)' : 'transparent',
              color: view === 'cards' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {t.project.cardView}
          </button>
        </div>
      </div>

      {cards.length === 0 ? (
        <div
          className="rounded-lg border px-5 py-12 text-center text-sm"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          {t.project.noCards}
        </div>
      ) : view === 'table' ? (
        <div
          className="overflow-x-auto rounded-lg border"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs font-medium uppercase"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <th className="px-4 py-3">{t.project.cardName}</th>
                <th className="px-4 py-3">{t.common.model}</th>
                <th className="px-4 py-3">{t.common.thinking}</th>
                <th className="px-4 py-3">{t.project.activePrompt}</th>
                <th className="px-4 py-3">{t.common.status}</th>
                <th className="px-4 py-3">{t.common.guardrails}</th>
                <th className="px-4 py-3 text-right">{t.common.monthlyCost}</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {cards.map((card) => {
                const model = getModelById(card.modelId, allModels);
                const cost = model ? calculateModelCost(model, card).monthlyTotalUsd : 0;
                const activePrompt = data.prompts.find((p) => p.featureCardId === card.id && p.isActive);
                const liveIssues = evaluateCardGuardrails(card, allModels);
                const criticalCount = liveIssues.filter((i) => i.severity === 'critical').length;
                const invalidThinking = liveIssues.some(
                  (i) => i.id === 'rule-unsupported-thinking' || i.id === 'rule-minimal-level',
                );
                const cardGuardrails = data.guardrails.filter((g) => g.featureCardId === card.id);
                const passed = cardGuardrails.filter((g) => g.status === 'pass').length;

                return (
                  <tr
                    key={card.id}
                    className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                    onClick={() => navigate(`/projects/${project.slug}/cards/${card.slug}`)}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium">{card.name}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {t.roles[card.roleType]}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <ModelBadge modelId={card.modelId} />
                    </td>
                    <td className="px-4 py-3.5">
                      <ThinkingBadge level={card.thinkingLevel} invalid={invalidThinking} />
                    </td>
                    <td className="font-mono-tech px-4 py-3.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {activePrompt ? `v${activePrompt.versionNumber}` : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={card.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {passed}/{cardGuardrails.length}
                        </span>
                        <RiskPill count={criticalCount} />
                      </div>
                    </td>
                    <td className="font-mono-tech px-4 py-3.5 text-right text-sm font-medium">
                      {formatUsd(cost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const model = getModelById(card.modelId, allModels);
            const cost = model ? calculateModelCost(model, card).monthlyTotalUsd : 0;
            const liveIssues = evaluateCardGuardrails(card, allModels);
            const criticalCount = liveIssues.filter((i) => i.severity === 'critical').length;
            const invalidThinking = liveIssues.some(
              (i) => i.id === 'rule-unsupported-thinking' || i.id === 'rule-minimal-level',
            );
            const activePrompt = data.prompts.find((p) => p.featureCardId === card.id && p.isActive);

            return (
              <Link
                key={card.id}
                to={`/projects/${project.slug}/cards/${card.slug}`}
                className="flex flex-col justify-between rounded-lg border p-4 transition-colors hover:border-[var(--border-strong)]"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{card.name}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {t.roles[card.roleType]}
                      </div>
                    </div>
                    <StatusBadge status={card.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <ModelBadge modelId={card.modelId} />
                    <ThinkingBadge level={card.thinkingLevel} invalid={invalidThinking} />
                    <RiskPill count={criticalCount} />
                  </div>
                </div>
                <div
                  className="font-mono-tech mt-4 flex items-center justify-between border-t pt-3 text-xs"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                >
                  <span>{activePrompt ? `v${activePrompt.versionNumber}` : '—'}</span>
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatUsd(cost)}/mo
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Card Modal */}
      <Modal open={createOpen} title={t.project.createCardTitle} onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateCard} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.project.cardName}
            </label>
            <input
              type="text"
              required
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. PR Summary Agent"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.model}
              </label>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                {allModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.thinking}
              </label>
              <select
                value={thinkingLevel}
                onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
                className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="XHIGH">XHIGH</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.role}
              </label>
              <select
                value={roleType}
                onChange={(e) => setRoleType(e.target.value as RoleType)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                {(['planner', 'worker', 'deep_job', 'router', 'classifier', 'custom'] as RoleType[]).map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.owner}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.project.avgInput}
              </label>
              <input
                type="number"
                min={0}
                value={avgInput}
                onChange={(e) => setAvgInput(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.project.avgOutput}
              </label>
              <input
                type="number"
                min={0}
                value={avgOutput}
                onChange={(e) => setAvgOutput(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.project.monthlyRequests}
              </label>
              <input
                type="number"
                min={0}
                value={monthlyReqs}
                onChange={(e) => setMonthlyReqs(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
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
