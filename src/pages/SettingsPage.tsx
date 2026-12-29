import { useRef, useState, type ChangeEvent } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';
import { exportWorkspaceAsBailoJson } from '../lib/bailoExport';
import { exportWorkspaceJson, parseImportWorkspaceJson } from '../lib/storage';

export function SettingsPage() {
  const { t, locale, setLocale, theme, setTheme } = usePreferences();
  const { data, importWorkspace, resetDemo } = useWorkspace();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleExport = () => {
    const json = exportWorkspaceJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-ledger-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportBailo = () => {
    const json = exportWorkspaceAsBailoJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-ledger-bailo-cards-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportWorkspaceJson(text);
    if (parsed.error || !parsed.data) {
      setMessage({ type: 'err', text: `${t.settings.importError} ${parsed.error}` });
    } else {
      importWorkspace(parsed.data);
      setMessage({ type: 'ok', text: t.settings.importSuccess });
    }
    e.target.value = '';
  };

  const handleReset = () => {
    resetDemo();
    setMessage({ type: 'ok', text: t.settings.resetDone });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t.settings.title}</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.subtitle}
        </p>
      </div>

      {message && (
        <div
          className="rounded-md border px-4 py-2.5 text-sm"
          style={
            message.type === 'ok'
              ? {
                  backgroundColor: 'var(--status-prod-bg)',
                  borderColor: 'var(--status-prod-border)',
                  color: 'var(--status-prod-fg)',
                }
              : {
                  backgroundColor: 'var(--status-risk-bg)',
                  borderColor: 'var(--status-risk-border)',
                  color: 'var(--status-risk-fg)',
                }
          }
        >
          {message.text}
        </div>
      )}

      {/* Language */}
      <section className="space-y-3 rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-sm font-semibold">{t.settings.language}</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.languageDesc}
        </p>
        <div className="flex gap-2">
          {(['en', 'tr'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLocale(lang)}
              className="rounded-md border px-3.5 py-2 text-sm font-medium"
              style={
                locale === lang
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)', borderColor: 'var(--border)' }
              }
            >
              {lang === 'en' ? 'English (Primary)' : 'Türkçe'}
            </button>
          ))}
        </div>
      </section>

      {/* Theme */}
      <section className="space-y-3 rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-sm font-semibold">{t.settings.appearance}</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.appearanceDesc}
        </p>
        <div className="flex gap-2">
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className="rounded-md border px-3.5 py-2 text-sm font-medium"
              style={
                theme === mode
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)', borderColor: 'var(--border)' }
              }
            >
              {mode === 'light' ? t.nav.lightMode : t.nav.darkMode}
            </button>
          ))}
        </div>
      </section>

      {/* Portability */}
      <section className="space-y-3 rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-sm font-semibold">{t.settings.portability}</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.portabilityDesc}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <Download className="h-4 w-4" />
            {t.common.export}
          </button>
          <button
            type="button"
            onClick={handleExportBailo}
            className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)' }}
            title={t.settings.exportBailoHint}
          >
            <Download className="h-4 w-4" />
            {t.settings.exportBailoBundle}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <Upload className="h-4 w-4" />
            {t.common.import}
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleFileImport} className="hidden" />
        </div>
      </section>

      {/* Reset Demo */}
      <section className="space-y-3 rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-sm font-semibold">{t.settings.resetTitle}</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.resetDesc}
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--status-risk-fg)' }}
        >
          <RotateCcw className="h-4 w-4" />
          {t.common.reset}
        </button>
      </section>

      {/* Cloud Sync Note */}
      <section className="space-y-2 rounded-lg border p-5" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}>
        <h2 className="text-sm font-semibold">{t.settings.authTitle}</h2>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.authDesc}
        </p>
      </section>
    </div>
  );
}
