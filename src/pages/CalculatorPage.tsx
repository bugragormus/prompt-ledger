import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ModelBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';
import { calculateModelCost, formatUsd } from '../lib/rules';

export function CalculatorPage() {
  const { allModels, addCustomModel, deleteCustomModel } = useWorkspace();
  const { t, locale, theme } = usePreferences();

  const [avgInputTokens, setAvgInputTokens] = useState(12000);
  const [avgOutputTokens, setAvgOutputTokens] = useState(2000);
  const [monthlyRequests, setMonthlyRequests] = useState(25000);
  const [cacheEnabled, setCacheEnabled] = useState(true);
  const [cacheHitRate, setCacheHitRate] = useState(0.5);

  const [addOpen, setAddOpen] = useState(false);
  const [mId, setMId] = useState('');
  const [mProvider, setMProvider] = useState('openai');
  const [mName, setMName] = useState('');
  const [mInputPrice, setMInputPrice] = useState(2.5);
  const [mOutputPrice, setMOutputPrice] = useState(10.0);
  const [mContext, setMContext] = useState(128000);

  const handleAddModel = (e: FormEvent) => {
    e.preventDefault();
    if (!mId.trim()) return;
    addCustomModel({
      id: mId,
      provider: mProvider,
      displayName: mName || mId,
      inputPrice1m: mInputPrice,
      outputPrice1m: mOutputPrice,
      maxContextTokens: mContext,
    });
    setMId('');
    setMName('');
    setAddOpen(false);
  };

  const results = useMemo(() => {
    return allModels.map((model) =>
      calculateModelCost(model, {
        avgInputTokens,
        avgOutputTokens,
        monthlyRequests,
        cacheEnabled,
        cacheHitRate,
      }),
    );
  }, [allModels, avgInputTokens, avgOutputTokens, monthlyRequests, cacheEnabled, cacheHitRate]);

  const lowestCostId = useMemo(() => {
    return [...results].sort((a, b) => a.monthlyTotalUsd - b.monthlyTotalUsd)[0]?.modelId;
  }, [results]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.calculator.title}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.calculator.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium hover:opacity-90"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" />
          {t.calculator.addCustomModel}
        </button>
      </div>

      {/* Reference Matrix */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">{t.calculator.matrixTitle}</h2>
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
                <th className="px-4 py-3">{t.common.model}</th>
                <th className="px-4 py-3">{t.calculator.defaultThinking}</th>
                <th className="px-4 py-3">{t.calculator.supportedLevels}</th>
                <th className="px-4 py-3">{t.calculator.contextBudget}</th>
                <th className="px-4 py-3 text-right">
                  {t.common.input} ({t.common.per1m})
                </th>
                <th className="px-4 py-3 text-right">
                  {t.common.output} ({t.common.per1m})
                </th>
                <th className="px-4 py-3 text-right">{t.calculator.cachedPrice}</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {allModels.map((model) => (
                <tr key={model.id}>
                  <td className="px-4 py-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ModelBadge modelId={model.id} />
                        {model.isCustom && (
                          <span
                            className="rounded border px-1.5 py-0.5 text-[11px] font-medium"
                            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                          >
                            {t.calculator.customBadge}
                          </span>
                        )}
                        {model.isCustom && (
                          <button
                            type="button"
                            onClick={() => deleteCustomModel(model.id)}
                            aria-label={t.common.delete}
                            className="rounded p-0.5 opacity-70 hover:opacity-100"
                            style={{ color: 'var(--status-risk-fg)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="max-w-xs text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {locale === 'tr' ? model.notesTr : model.notesEn}
                      </div>
                    </div>
                  </td>
                  <td className="font-mono-tech px-4 py-3.5 text-xs font-medium">{model.defaultThinking}</td>
                  <td className="font-mono-tech px-4 py-3.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {model.supportedThinkingLevels.join(' → ')}
                  </td>
                  <td className="font-mono-tech px-4 py-3.5 text-xs">
                    {model.maxContextTokens.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                  </td>
                  <td className="font-mono-tech px-4 py-3.5 text-right">{formatUsd(model.inputPrice1m)}</td>
                  <td className="font-mono-tech px-4 py-3.5 text-right">{formatUsd(model.outputPrice1m)}</td>
                  <td className="font-mono-tech px-4 py-3.5 text-right" style={{ color: model.cachedInputPrice1m !== null ? 'var(--status-prod-fg)' : 'var(--text-muted)' }}>
                    {model.cachedInputPrice1m !== null ? formatUsd(model.cachedInputPrice1m) : t.calculator.notApplicable}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Simulator */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">{t.calculator.simulatorTitle}</h2>
        <div className="grid grid-cols-1 gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.calculator.avgInput}
            </label>
            <input
              type="number"
              min={0}
              value={avgInputTokens}
              onChange={(e) => setAvgInputTokens(Number(e.target.value))}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.calculator.avgOutput}
            </label>
            <input
              type="number"
              min={0}
              value={avgOutputTokens}
              onChange={(e) => setAvgOutputTokens(Number(e.target.value))}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.calculator.monthlyRequests}
            </label>
            <input
              type="number"
              min={0}
              value={monthlyRequests}
              onChange={(e) => setMonthlyRequests(Number(e.target.value))}
              className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={cacheEnabled} onChange={(e) => setCacheEnabled(e.target.checked)} />
              {t.calculator.cacheToggle} ({Math.round(cacheHitRate * 100)}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!cacheEnabled}
              value={Math.round(cacheHitRate * 100)}
              onChange={(e) => setCacheHitRate(Number(e.target.value) / 100)}
              className="mt-2 w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {results.map((r) => {
            const isLowest = r.modelId === lowestCostId;
            return (
              <div
                key={r.modelId}
                className="rounded-lg border p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: isLowest ? 'var(--status-prod-border)' : 'var(--border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <ModelBadge modelId={r.modelId} />
                  {isLowest && (
                    <span
                      className="rounded-full border px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--status-prod-bg)',
                        color: 'var(--status-prod-fg)',
                        borderColor: 'var(--status-prod-border)',
                      }}
                    >
                      {t.calculator.winnerLabel}
                    </span>
                  )}
                </div>
                <div className="font-mono-tech mt-4 text-3xl font-semibold tracking-tight">
                  {formatUsd(r.monthlyTotalUsd)}
                </div>
                <div className="font-mono-tech mt-2 space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <div className="flex justify-between">
                    <span>{t.calculator.inputSpend}</span>
                    <span>{formatUsd(r.monthlyInputUsd)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.calculator.outputSpend}</span>
                    <span>{formatUsd(r.monthlyOutputUsd)}</span>
                  </div>
                  {r.monthlySavingsUsd > 0 && (
                    <div className="flex justify-between" style={{ color: 'var(--status-prod-fg)' }}>
                      <span>{t.card.cacheSavings}</span>
                      <span>−{formatUsd(r.monthlySavingsUsd)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <h3 className="mb-4 text-sm font-semibold">{t.calculator.chartTitle}</h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={results}>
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
        </div>
      </section>

      <Modal open={addOpen} title={t.calculator.addCustomModel} onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAddModel} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.calculator.customModelId}
              </label>
              <input
                type="text"
                required
                value={mId}
                onChange={(e) => setMId(e.target.value)}
                placeholder="e.g. gpt-4o-mini"
                className="font-mono-tech w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.calculator.customProvider}
              </label>
              <input
                type="text"
                value={mProvider}
                onChange={(e) => setMProvider(e.target.value)}
                placeholder="openai | anthropic | local"
                className="w-full rounded-md border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.calculator.customDisplayName}
            </label>
            <input
              type="text"
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="e.g. GPT-4o Mini"
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.input} ({t.common.per1m})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={mInputPrice}
                onChange={(e) => setMInputPrice(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.common.output} ({t.common.per1m})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={mOutputPrice}
                onChange={(e) => setMOutputPrice(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.calculator.customContext}
              </label>
              <input
                type="number"
                min={1024}
                value={mContext}
                onChange={(e) => setMContext(Number(e.target.value))}
                className="font-mono-tech w-full rounded-md border px-2.5 py-1.5 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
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
