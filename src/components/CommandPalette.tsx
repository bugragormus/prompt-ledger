import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calculator,
  FileCode2,
  FolderKanban,
  Languages,
  LayoutDashboard,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePreferences } from '../i18n/context';

interface CommandItem {
  id: string;
  label: string;
  meta: string;
  icon: typeof Search;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const { data } = useWorkspace();
  const { t, locale, setLocale, theme, toggleTheme } = usePreferences();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: 'nav-overview',
        label: t.nav.overview,
        meta: t.palette.groupPages,
        icon: LayoutDashboard,
        action: () => navigate('/'),
      },
      {
        id: 'nav-calculator',
        label: t.nav.calculator,
        meta: t.palette.groupPages,
        icon: Calculator,
        action: () => navigate('/calculator'),
      },
      {
        id: 'nav-settings',
        label: t.nav.settings,
        meta: t.palette.groupPages,
        icon: Settings,
        action: () => navigate('/settings'),
      },
      {
        id: 'act-theme',
        label: theme === 'dark' ? t.palette.switchLight : t.palette.switchDark,
        meta: t.palette.groupActions,
        icon: theme === 'dark' ? Sun : Moon,
        action: () => toggleTheme(),
      },
      {
        id: 'act-lang',
        label: locale === 'en' ? t.palette.switchTr : t.palette.switchEn,
        meta: t.palette.groupActions,
        icon: Languages,
        action: () => setLocale(locale === 'en' ? 'tr' : 'en'),
      },
    ];

    const projects: CommandItem[] = data.projects.map((p) => ({
      id: `proj-${p.id}`,
      label: p.name,
      meta: t.nav.projects,
      icon: FolderKanban,
      action: () => navigate(`/projects/${p.slug}`),
    }));

    const cards: CommandItem[] = data.cards
      .map((c) => {
        const proj = data.projects.find((p) => p.id === c.projectId);
        if (!proj) return null;
        return {
          id: `card-${c.id}`,
          label: c.name,
          meta: `${proj.name} · ${c.modelId}`,
          icon: FileCode2,
          action: () => navigate(`/projects/${proj.slug}/cards/${c.slug}`),
        };
      })
      .filter((x): x is CommandItem => x !== null);

    const all = [...cards, ...projects, ...base];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((i) => i.label.toLowerCase().includes(q) || i.meta.toLowerCase().includes(q));
  }, [data, query, t, locale, theme, navigate, toggleTheme, setLocale]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-lg border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.palette.placeholder}
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd
            className="font-mono-tech rounded border px-1.5 py-0.5 text-[11px]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-subtle)' }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {t.common.noResults}
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--bg-subtle)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="font-mono-tech shrink-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.meta}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
