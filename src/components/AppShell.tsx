import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Calculator,
  ExternalLink,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { CommandPalette } from './CommandPalette';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';

export function AppShell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale, theme, toggleTheme } = usePreferences();
  const { data, user, authConfigured, isCloudMode, signOut, syncToast, dismissToast } = useWorkspace();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2.5 border-b px-4" style={{ borderColor: 'var(--border)' }}>
        <div
          className="flex h-7 w-7 items-center justify-center rounded-md border"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)', borderColor: 'var(--accent)' }}
        >
          <Layers className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold leading-tight tracking-tight">{t.brand.name}</div>
          <div className="truncate text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>
            {t.brand.subtitle}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={navItemClass}
            style={({ isActive }) => (isActive ? { backgroundColor: 'var(--bg-subtle)' } : undefined)}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>{t.nav.overview}</span>
          </NavLink>
          <NavLink
            to="/calculator"
            onClick={() => setMobileOpen(false)}
            className={navItemClass}
            style={({ isActive }) => (isActive ? { backgroundColor: 'var(--bg-subtle)' } : undefined)}
          >
            <Calculator className="h-4 w-4 shrink-0" />
            <span>{t.nav.calculator}</span>
          </NavLink>
          <NavLink
            to="/settings"
            onClick={() => setMobileOpen(false)}
            className={navItemClass}
            style={({ isActive }) => (isActive ? { backgroundColor: 'var(--bg-subtle)' } : undefined)}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>{t.nav.settings}</span>
          </NavLink>
        </div>

        <div className="space-y-1">
          <div
            className="flex items-center gap-1.5 px-3 pb-1 text-xs font-medium tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span>{t.nav.projects}</span>
          </div>
          {data.projects.map((project) => {
            const path = `/projects/${project.slug}`;
            const active = location.pathname.startsWith(path);
            const count = data.cards.filter((c) => c.projectId === project.id).length;
            return (
              <Link
                key={project.id}
                to={path}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between gap-2 rounded-md px-3 py-1.5 text-sm transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: active ? 500 : 400,
                }}
              >
                <span className="truncate">{project.name}</span>
                <span className="font-mono-tech text-xs" style={{ color: 'var(--text-muted)' }}>
                  {count}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t px-4 py-3 text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
        <div className="flex items-center justify-between">
          <span>{t.brand.inspiredBy}</span>
          <a
            href="https://github.com/bugragormus/prompt-ledger"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.nav.githubRepo}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden w-[240px] shrink-0 border-r lg:sticky lg:top-0 lg:block lg:h-screen"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside
            className="relative z-10 w-[260px] max-w-[85vw] border-r"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3 rounded-md p-1"
              aria-label={t.common.close}
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b px-4 sm:px-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border p-1.5 lg:hidden"
              aria-label="Menu"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <Menu className="h-4 w-4" />
            </button>
            <span
              className="inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
              style={{
                backgroundColor: isCloudMode ? 'var(--status-prod-bg)' : 'var(--bg-subtle)',
                borderColor: isCloudMode ? 'var(--status-prod-border)' : 'var(--border)',
                color: isCloudMode ? 'var(--status-prod-fg)' : 'var(--text-secondary)',
              }}
            >
              {isCloudMode ? t.brand.cloudSynced : t.brand.demoBadge}
            </span>
            {!isCloudMode && (
              <span className="hidden truncate text-xs sm:inline" style={{ color: 'var(--text-muted)' }}>
                {t.brand.demoBanner}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:border-[var(--border-strong)]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
              aria-label={t.palette.trigger}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t.palette.trigger}</span>
              <kbd
                className="font-mono-tech hidden rounded border px-1 py-0 text-[11px] sm:inline"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)' }}
              >
                ⌘K
              </kbd>
            </button>

            {/* Language Switcher */}
            <div
              className="inline-flex rounded-md border p-0.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
            >
              <button
                type="button"
                onClick={() => setLocale('en')}
                className="rounded px-2 py-1 transition-colors"
                style={{
                  backgroundColor: locale === 'en' ? 'var(--bg-surface)' : 'transparent',
                  color: locale === 'en' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('tr')}
                className="rounded px-2 py-1 transition-colors"
                style={{
                  backgroundColor: locale === 'tr' ? 'var(--bg-surface)' : 'transparent',
                  color: locale === 'tr' ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                TR
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
                title={t.brand.signOut}
              >
                <span className="font-mono-tech">@{user.username}</span>
                <span className="hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                  · {t.brand.signOut}
                </span>
              </button>
            ) : (
              authConfigured && (
                <a
                  href="/api/auth/github"
                  className="inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-medium hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  {t.brand.signInGitHub}
                </a>
              )
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {syncToast && (
        <div
          role="alert"
          className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-lg border px-4 py-3 text-sm"
          style={
            syncToast.type === 'error'
              ? {
                  backgroundColor: 'var(--status-risk-bg)',
                  borderColor: 'var(--status-risk-border)',
                  color: 'var(--status-risk-fg)',
                }
              : {
                  backgroundColor: 'var(--status-prod-bg)',
                  borderColor: 'var(--status-prod-border)',
                  color: 'var(--status-prod-fg)',
                }
          }
        >
          <span className="min-w-0 flex-1 break-words">
            {syncToast.type === 'error' ? `${t.dashboard.syncErrorPrefix} ` : ''}
            {syncToast.message}
          </span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label={t.common.close}
            className="shrink-0 opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
