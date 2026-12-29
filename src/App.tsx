import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { AppPreferencesProvider } from './i18n/context';
import { CalculatorPage } from './pages/CalculatorPage';
import { CardDetailPage } from './pages/CardDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectPage } from './pages/ProjectPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <AppPreferencesProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/projects/:slug" element={<ProjectPage />} />
              <Route path="/projects/:slug/cards/:cardSlug" element={<CardDetailPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </WorkspaceProvider>
    </AppPreferencesProvider>
  );
}

export default App;
