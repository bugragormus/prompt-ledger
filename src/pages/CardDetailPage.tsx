import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Copy, Download, Info, Plus, Trash2 } from 'lucide-react';
import { GuardrailStatusIcon, ModelBadge, StatusBadge, ThinkingBadge } from '../components/Badges';
import { DiffViewer } from '../components/DiffViewer';
import { Modal } from '../components/Modal';
import { useWorkspace } from '../context/WorkspaceContext';
import { GUARDRAIL_TEMPLATES } from '../data/seed';
import { usePreferences } from '../i18n/context';
import { buildBailoCardExport } from '../lib/bailoExport';
import { calculateModelCost, evaluateCardGuardrails, formatUsd, getModelById } from '../lib/rules';
import { buildPythonSnippet, buildTypeScriptSnippet } from '../lib/snippets';
import type { EvalStatus, FeatureStatus, GuardrailStatus, RoleType, ThinkingLevel } from '../types/domain';

type TabKey = 'overview' | 'prompts' | 'guardrails' | 'cost';

export function CardDetailPage() {
  const { slug, cardSlug } = useParams<{ slug: string; cardSlug: string }>();
  const navigate = useNavigate();
  const {
    data,
    allModels,
    updateCard,
    deleteCard,
    createPromptVersion,
    updatePromptEval,
    activatePromptVersion,
    updateGuardrail,
    addCustomGuardrail,
  } = useWorkspace();
  const { t, locale, theme } = usePreferences();

  const project = data.projects.find((p) => p.slug === slug);
  const card = data.cards.find((c) => c.projectId === project?.id && c.slug === cardSlug);

  const [tab, setTab] = useState<TabKey>('overview');
  const [diffMode, setDiffMode] = useState<'unified' | 'side-by-side'>('unified');
  const [snippetLang, setSnippetLang] = useState<'python' | 'ts'>('python');
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [newPromptOpen, setNewPromptOpen] = useState(false);
  const [promptLabel, setPromptLabel] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [userTemplate, setUserTemplate] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [customCheckTitle, setCustomCheckTitle] = useState('');

  const cardPrompts = useMemo(() => {
    if (!card) return [];
    return data.prompts
      .filter((p) => p.featureCardId === card.id)
      .sort((a, b) => a.versionNumber - b.versionNumber);
  }, [data.prompts, card]);

  const [fromId, setFromId] = useState<string>('');
  const [toId, setToId] = useState<string>('');

  const effectiveFrom = cardPrompts.find((p) => p.id === fromId) ?? cardPrompts[Math.max(0, cardPrompts.length - 2)];
  const effectiveTo = cardPrompts.find((p) => p.id === toId) ?? cardPrompts[cardPrompts.length - 1];

  const cardGuardrails = useMemo(() => {
    if (!card) return [];
    return data.guardrails.filter((g) => g.featureCardId === card.id);
  }, [data.guardrails, card]);

  const liveIssues = useMemo(() => (card ? evaluateCardGuardrails(card, allModels) : []), [card, allModels]);
  const invalidThinking = liveIssues.some(
    (i) => i.id === 'rule-unsupported-thinking' || i.id === 'rule-minimal-level',
  );

  const currentModel = card ? getModelById(card.modelId, allModels) : undefined;
  const currentCost = useMemo(() => {
    if (!card || !currentModel) return null;
    return calculateModelCost(currentModel, card);
  }, [card, currentModel]);

  const comparison = useMemo(() => {
    if (!card) return [];
    return allModels.map((model) => calculateModelCost(model, card));
  }, [card, allModels]);

  if (!project || !card) {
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

  const openNewPromptModal = () => {
    const latest = cardPrompts[cardPrompts.length - 1];
    setPromptLabel(`v${(latest?.versionNumber ?? 0) + 1}-update`);
    setSystemPrompt(latest?.systemPrompt ?? '');
    setUserTemplate(latest?.userTemplate ?? '');
    setChangeNote('');
    setNewPromptOpen(true);
  };

  const handleCreatePrompt = (e: FormEvent) => {
    e.preventDefault();
    createPromptVersion({
      featureCardId: card.id,
      label: promptLabel,
      systemPrompt,
      userTemplate,
      changeNote,
      activate: true,
    });
    setNewPromptOpen(false);
  };

  const handleAddGuardrail = (e: FormEvent) => {
    e.preventDefault();
    if (!customCheckTitle.trim()) return;
    addCustomGuardrail(card.id, customCheckTitle);
    setCustomCheckTitle('');
  };

  const activePrompt = cardPrompts.find((p) => p.isActive) ?? cardPrompts[cardPrompts.length - 1];
  const snippetText =
    snippetLang === 'python'
      ? buildPythonSnippet(card, activePrompt)
      : buildTypeScriptSnippet(card, activePrompt);

  const handleExportBailo = () => {
    const json = JSON.stringify(buildBailoCardExport(project, card, data.prompts, data.guardrails), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${card.slug}.bailo-card.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippetText);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDeleteCard = () => {
    if (!window.confirm(`${t.common.confirmDelete}: ${card.name}?`)) return;
    deleteCard(card.id);
    navigate(`/projects/${project.slug}`);
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'overview', label: t.card.tabs.overview },
    { key: 'prompts', label: t.card.tabs.prompts },
    { key: 'guardrails', label: t.card.tabs.guardrails },
    { key: 'cost', label: t.card.tabs.cost },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Heading */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Link to="/" className="hover:underline">
            {t.nav.overview}
          </Link>
          <span>/</span>
          <Link to={`/projects/${project.slug}`} className="hover:underline">
            {project.name}
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)' }}>{card.name}</span>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">{card.name}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <ModelBadge modelId={card.modelId} />
              <ThinkingBadge level={card.thinkingLevel} invalid={invalidThinking} />
              <StatusBadge status={card.status} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.roles[card.roleType]}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={handleExportBailo}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Download className="h-3.5 w-3.5" />
              {t.card.exportBailoCard}
            </button>
            <button
              type="button"
              onClick={handleDeleteCard}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--status-risk-fg)' }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.card.deleteCard}
            </button>
          </div>
        </div>
      </div>

      {/* Live Guardrail Alert Banner */}
      {liveIssues.some((i) => i.severity === 'critical') && (
        <div
          className="rounded-lg border p-4"
          style={{
            backgroundColor: 'var(--status-risk-bg)',
            borderColor: 'var(--status-risk-border)',
            color: 'var(--status-risk-fg)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1 text-sm">
              {liveIssues
                .filter((i) => i.severity === 'critical')
                .map((issue) => (
                  <div key={issue.id}>
                    <span className="font-mono-tech mr-2 font-semibold">{issue.code}</span>
                    {locale === 'tr' ? issue.messageTr : issue.messageEn}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b" style={{ borderColor: 'var(--border)' }}>
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className="border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors"
              style={{
                borderColor: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Config */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section
              className="space-y-4 rounded-lg border p-5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <h2 className="text-sm font-semibold">{t.card.configSection}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {t.common.model}
                  </label>
                  <select
                    value={card.modelId}
                    onChange={(e) => updateCard(card.id, { modelId: e.target.value })}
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
                    value={card.thinkingLevel}
                    onChange={(e) => updateCard(card.id, { thinkingLevel: e.target.value as ThinkingLevel })}
                    className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: invalidThinking ? 'var(--status-risk-border)' : 'var(--border)',
                      color: invalidThinking ? 'var(--status-risk-fg)' : 'var(--text-primary)',
                    }}
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="XHIGH">XHIGH</option>
                    <option value="MINIMAL">MINIMAL</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {t.common.role}
                  </label>
                  <select
                    value={card.roleType}
                    onChange={(e) => updateCard(card.id, { roleType: e.target.value as RoleType })}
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
                    {t.common.status}
                  </label>
                  <select
                    value={card.status}
                    onChange={(e) => updateCard(card.id, { status: e.target.value as FeatureStatus })}
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  >
                    <option value="draft">{t.status.draft}</option>
                    <option value="testing">{t.status.testing}</option>
                    <option value="production">{t.status.production}</option>
                    <option value="deprecated">{t.status.deprecated}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t.common.notes}
                </label>
                <textarea
                  rows={3}
                  value={card.notes}
                  onChange={(e) => updateCard(card.id, { notes: e.target.value })}
                  className="w-full rounded-md border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                />
              </div>
            </section>

            <section
              className="space-y-3 rounded-lg border p-5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <h2 className="text-sm font-semibold">{t.card.flagsSection}</h2>
              {[
                { key: 'cacheEnabled' as const, label: t.card.flagCache },
                { key: 'structuredOutput' as const, label: t.card.flagStructured },
                { key: 'storeEnabled' as const, label: t.card.flagStore },
                { key: 'usesParallelTools' as const, label: t.card.flagParallelTools },
                { key: 'usesContinuation' as const, label: t.card.flagContinuation },
                { key: 'usesThinkingBudget' as const, label: t.card.flagThinkingBudget },
              ].map((flag) => (
                <label key={flag.key} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={card[flag.key]}
                    onChange={(e) => updateCard(card.id, { [flag.key]: e.target.checked })}
                  />
                  <span style={{ color: flag.key === 'usesThinkingBudget' && card.usesThinkingBudget ? 'var(--status-risk-fg)' : 'var(--text-primary)' }}>
                    {flag.label}
                  </span>
                </label>
              ))}
            </section>

            <section
              className="space-y-3 rounded-lg border p-5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">{t.card.snippetTitle}</h2>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t.card.snippetDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="inline-flex rounded-md border p-0.5 text-xs font-medium"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setSnippetLang('python')}
                      className="rounded px-2 py-1"
                      style={{
                        backgroundColor: snippetLang === 'python' ? 'var(--bg-surface)' : 'transparent',
                        color: snippetLang === 'python' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      Python
                    </button>
                    <button
                      type="button"
                      onClick={() => setSnippetLang('ts')}
                      className="rounded px-2 py-1"
                      style={{
                        backgroundColor: snippetLang === 'ts' ? 'var(--bg-surface)' : 'transparent',
                        color: snippetLang === 'ts' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      TypeScript
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySnippet()}
                    className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                  >
                    {copiedSnippet ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--status-prod-fg)' }} /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedSnippet ? t.common.copied : t.common.copy}
                  </button>
                </div>
              </div>
              <pre
                className="font-mono-tech overflow-x-auto rounded-md border p-4 text-xs leading-5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                <code>{snippetText}</code>
              </pre>
            </section>
          </div>

          <div className="space-y-4">
            <section
              className="space-y-3 rounded-lg border p-5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <h2 className="text-sm font-semibold">{t.card.liveChecksTitle}</h2>
              {liveIssues.length === 0 ? (
                <div className="flex items-start gap-2 text-sm" style={{ color: 'var(--status-prod-fg)' }}>
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.card.liveChecksClean}</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {liveIssues.map((issue) => (
                    <div
                      key={issue.id}
                      className="rounded-md border p-3 text-xs leading-relaxed"
                      style={{
                        backgroundColor:
                          issue.severity === 'critical'
                            ? 'var(--status-risk-bg)'
                            : issue.severity === 'warning'
                              ? 'var(--status-test-bg)'
                              : 'var(--bg-subtle)',
                        borderColor:
                          issue.severity === 'critical'
                            ? 'var(--status-risk-border)'
                            : issue.severity === 'warning'
                              ? 'var(--status-test-border)'
                              : 'var(--border)',
                        color:
                          issue.severity === 'critical'
                            ? 'var(--status-risk-fg)'
                            : issue.severity === 'warning'
                              ? 'var(--status-test-fg)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      <div className="mb-1 flex items-center gap-1.5 font-semibold">
                        {issue.severity === 'info' ? <Info className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                        <span className="font-mono-tech">{issue.code}</span>
                      </div>
                      {locale === 'tr' ? issue.messageTr : issue.messageEn}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Prompts & Diff */}
      {tab === 'prompts' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{t.card.promptHistory}</h2>
            <button
              type="button"
              onClick={openNewPromptModal}
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Plus className="h-4 w-4" />
              {t.card.newVersion}
            </button>
          </div>

          <div className="divide-y rounded-lg border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            {[...cardPrompts].reverse().map((p) => (
              <div key={p.id} className="space-y-3 px-5 py-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-sm font-semibold">v{p.versionNumber}</span>
                      <span className="font-mono-tech text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {p.label}
                      </span>
                      {p.isActive && (
                        <span
                          className="rounded-full border px-2 py-0.5 text-xs font-medium"
                          style={{
                            backgroundColor: 'var(--status-prod-bg)',
                            color: 'var(--status-prod-fg)',
                            borderColor: 'var(--status-prod-border)',
                          }}
                        >
                          {t.common.active}
                        </span>
                      )}
                      <span
                        className="font-mono-tech rounded border px-2 py-0.5 text-xs font-medium"
                        style={
                          p.evalStatus === 'pass'
                            ? {
                                backgroundColor: 'var(--status-prod-bg)',
                                color: 'var(--status-prod-fg)',
                                borderColor: 'var(--status-prod-border)',
                              }
                            : p.evalStatus === 'fail'
                              ? {
                                  backgroundColor: 'var(--status-risk-bg)',
                                  color: 'var(--status-risk-fg)',
                                  borderColor: 'var(--status-risk-border)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-subtle)',
                                  color: 'var(--text-muted)',
                                  borderColor: 'var(--border)',
                                }
                        }
                      >
                        {t.card.evalStatus[p.evalStatus]}
                        {p.evalScore !== null ? ` · ${p.evalScore}/100` : ''}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {p.changeNote || '—'}
                    </p>
                  </div>
                  {!p.isActive && (
                    <button
                      type="button"
                      onClick={() => activatePromptVersion(card.id, p.id)}
                      className="self-start rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)] sm:self-center"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      {t.common.activate}
                    </button>
                  )}
                </div>

                {/* Inline lightweight eval snapshot */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={p.evalStatus}
                    onChange={(e) =>
                      updatePromptEval(p.id, {
                        evalStatus: e.target.value as EvalStatus,
                        evalScore: p.evalScore,
                        evalNote: p.evalNote,
                      })
                    }
                    className="rounded-md border px-2 py-1 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  >
                    <option value="untested">{t.card.evalStatus.untested}</option>
                    <option value="pass">{t.card.evalStatus.pass}</option>
                    <option value="fail">{t.card.evalStatus.fail}</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={p.evalScore ?? ''}
                    placeholder={t.card.evalScorePlaceholder}
                    onChange={(e) =>
                      updatePromptEval(p.id, {
                        evalStatus: p.evalStatus,
                        evalScore: e.target.value === '' ? null : Math.min(100, Math.max(0, Number(e.target.value))),
                        evalNote: p.evalNote,
                      })
                    }
                    className="font-mono-tech w-24 rounded-md border px-2 py-1 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  />
                  <input
                    type="text"
                    value={p.evalNote}
                    placeholder={t.card.evalNotePlaceholder}
                    onChange={(e) =>
                      updatePromptEval(p.id, {
                        evalStatus: p.evalStatus,
                        evalScore: p.evalScore,
                        evalNote: e.target.value,
                      })
                    }
                    className="min-w-[180px] flex-1 rounded-md border px-2.5 py-1 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>
            ))}
          </div>

          {cardPrompts.length < 2 ? (
            <div className="rounded-lg border px-5 py-8 text-center text-sm" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              {t.card.needTwoVersions}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5">
                    <span style={{ color: 'var(--text-muted)' }}>{t.card.compareFrom}</span>
                    <select
                      value={effectiveFrom?.id ?? ''}
                      onChange={(e) => setFromId(e.target.value)}
                      className="font-mono-tech rounded-md border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                    >
                      {cardPrompts.map((p) => (
                        <option key={p.id} value={p.id}>
                          v{p.versionNumber} · {p.label}{p.evalScore !== null ? ` (${p.evalScore})` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span style={{ color: 'var(--text-muted)' }}>{t.card.compareTo}</span>
                    <select
                      value={effectiveTo?.id ?? ''}
                      onChange={(e) => setToId(e.target.value)}
                      className="font-mono-tech rounded-md border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                    >
                      {cardPrompts.map((p) => (
                        <option key={p.id} value={p.id}>
                          v{p.versionNumber} · {p.label}{p.evalScore !== null ? ` (${p.evalScore})` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="inline-flex rounded-md border p-0.5 text-xs font-medium" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}>
                  <button
                    type="button"
                    onClick={() => setDiffMode('unified')}
                    className="rounded px-2.5 py-1"
                    style={{
                      backgroundColor: diffMode === 'unified' ? 'var(--bg-surface)' : 'transparent',
                      color: diffMode === 'unified' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {t.card.unifiedDiff}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiffMode('side-by-side')}
                    className="rounded px-2.5 py-1"
                    style={{
                      backgroundColor: diffMode === 'side-by-side' ? 'var(--bg-surface)' : 'transparent',
                      color: diffMode === 'side-by-side' ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {t.card.sideBySide}
                  </button>
                </div>
              </div>

              <DiffViewer
                oldText={effectiveFrom?.systemPrompt ?? ''}
                newText={effectiveTo?.systemPrompt ?? ''}
                mode={diffMode}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Guardrails */}
      {tab === 'guardrails' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t.card.guardrailScore}:{' '}
              <span className="font-mono-tech font-semibold" style={{ color: 'var(--text-primary)' }}>
                {cardGuardrails.filter((g) => g.status === 'pass').length}/{cardGuardrails.length}
              </span>
            </div>
          </div>

          <div className="divide-y rounded-lg border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            {cardGuardrails.map((item) => {
              const tpl = item.templateId
                ? GUARDRAIL_TEMPLATES.find((gt) => gt.id === item.templateId)
                : undefined;
              const title = tpl ? (locale === 'tr' ? tpl.titleTr : tpl.titleEn) : item.customTitle ?? 'Custom Check';
              const desc = tpl ? (locale === 'tr' ? tpl.descriptionTr : tpl.descriptionEn) : '';

              return (
                <div key={item.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <GuardrailStatusIcon status={item.status} />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-medium">{title}</div>
                      {desc && (
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {desc}
                        </p>
                      )}
                      {item.note && (
                        <p className="font-mono-tech text-xs" style={{ color: 'var(--text-muted)' }}>
                          {item.note}
                        </p>
                      )}
                    </div>
                  </div>
                  <select
                    value={item.status}
                    onChange={(e) => updateGuardrail(item.id, e.target.value as GuardrailStatus)}
                    className="self-start rounded-md border px-2.5 py-1.5 text-xs font-medium"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  >
                    <option value="pass">{t.guardrailStatus.pass}</option>
                    <option value="fail">{t.guardrailStatus.fail}</option>
                    <option value="pending">{t.guardrailStatus.pending}</option>
                    <option value="skip">{t.guardrailStatus.skip}</option>
                  </select>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddGuardrail} className="flex gap-2">
            <input
              type="text"
              value={customCheckTitle}
              onChange={(e) => setCustomCheckTitle(e.target.value)}
              placeholder={t.card.customGuardrailPlaceholder}
              className="flex-1 rounded-md border px-3 py-2 text-sm outline-none focus:border-[var(--link)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Plus className="h-4 w-4" />
              {t.card.addCustomGuardrail}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: Cost & Compare */}
      {tab === 'cost' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.card.perRequest}
              </div>
              <div className="font-mono-tech mt-1.5 text-xl font-semibold">
                {currentCost ? formatUsd(currentCost.perRequestUsd) : '—'}
              </div>
            </div>
            <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.card.monthlyTotal}
              </div>
              <div className="font-mono-tech mt-1.5 text-xl font-semibold">
                {currentCost ? formatUsd(currentCost.monthlyTotalUsd) : '—'}
              </div>
            </div>
            <div className="rounded-lg border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.card.cacheSavings}
              </div>
              <div className="font-mono-tech mt-1.5 text-xl font-semibold" style={{ color: 'var(--status-prod-fg)' }}>
                {currentCost ? formatUsd(currentCost.monthlySavingsUsd) : '—'}
              </div>
            </div>
          </div>

          <section className="grid grid-cols-1 gap-4 rounded-lg border p-5 sm:grid-cols-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.project.avgInput}
              </label>
              <input
                type="number"
                min={0}
                value={card.avgInputTokens}
                onChange={(e) => updateCard(card.id, { avgInputTokens: Number(e.target.value) })}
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
                value={card.avgOutputTokens}
                onChange={(e) => updateCard(card.id, { avgOutputTokens: Number(e.target.value) })}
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
                value={card.monthlyRequests}
                onChange={(e) => updateCard(card.id, { monthlyRequests: Number(e.target.value) })}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.card.cacheHitRate} ({Math.round(card.cacheHitRate * 100)}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(card.cacheHitRate * 100)}
                onChange={(e) => updateCard(card.id, { cacheHitRate: Number(e.target.value) / 100 })}
                className="mt-2 w-full"
              />
            </div>
          </section>

          <section className="rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <h3 className="mb-4 text-sm font-semibold">{t.card.modelCompareTitle}</h3>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#232833' : '#e2e6ec'} />
                  <XAxis dataKey="displayName" tick={{ fill: theme === 'dark' ? '#a1a8b3' : '#4b5563', fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `$${v}`} tick={{ fill: theme === 'dark' ? '#a1a8b3' : '#4b5563', fontSize: 12 }} />
                  <Tooltip formatter={(value: number) => formatUsd(value)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="monthlyInputUsd" stackId="a" name={t.calculator.inputSpend} fill={theme === 'dark' ? '#60a5fa' : '#2563eb'} />
                  <Bar dataKey="monthlyOutputUsd" stackId="a" name={t.calculator.outputSpend} fill={theme === 'dark' ? '#4b5563' : '#0f172a'} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* New Prompt Version Modal */}
      <Modal open={newPromptOpen} title={t.card.newVersion} onClose={() => setNewPromptOpen(false)}>
        <form onSubmit={handleCreatePrompt} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.card.versionLabel}
            </label>
            <input
              type="text"
              required
              value={promptLabel}
              onChange={(e) => setPromptLabel(e.target.value)}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.card.systemPrompt}
            </label>
            <textarea
              rows={6}
              required
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-xs leading-5"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.card.userTemplate}
            </label>
            <textarea
              rows={3}
              value={userTemplate}
              onChange={(e) => setUserTemplate(e.target.value)}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-xs leading-5"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.card.changeNote}
            </label>
            <input
              type="text"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewPromptOpen(false)}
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
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
