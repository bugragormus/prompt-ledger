import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { AppPreferencesProvider } from './i18n/context';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectPage } from './pages/ProjectPage';
import { SettingsPage } from './pages/SettingsPage';

const CardDetailPage = lazy(() =>
  import('./pages/CardDetailPage').then((m) => ({ default: m.CardDetailPage })),
);
const CalculatorPage = lazy(() =>
  import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
      Loading…
    </div>
  );
}

export function App() {
  return (
    <AppPreferencesProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/projects/:slug" element={<ProjectPage />} />
                <Route path="/projects/:slug/cards/:cardSlug" element={<CardDetailPage />} />
                <Route path="/calculator" element={<CalculatorPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppShell>
        </BrowserRouter>
      </WorkspaceProvider>
    </AppPreferencesProvider>
  );
}

export default App;
