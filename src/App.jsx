import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useFinanceStore } from './store/useFinanceStore.js';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage })));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage.jsx').then((m) => ({ default: m.TransactionsPage })));
const BudgetsPage = lazy(() => import('./pages/BudgetsPage.jsx').then((m) => ({ default: m.BudgetsPage })));
const GoalsPage = lazy(() => import('./pages/GoalsPage.jsx').then((m) => ({ default: m.GoalsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx').then((m) => ({ default: m.AnalyticsPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx').then((m) => ({ default: m.ReportsPage })));
const AiAssistantPage = lazy(() => import('./pages/AiAssistantPage.jsx').then((m) => ({ default: m.AiAssistantPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx').then((m) => ({ default: m.SettingsPage })));

function PageFallback() {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
      Loading view...
    </div>
  );
}

function RootGate() {
  const user = useFinanceStore((s) => s.user);
  const authLoading = useFinanceStore((s) => s.authLoading);

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-main)',
          color: 'var(--text-secondary)',
          fontSize: 14
        }}
      >
        Loading Finora...
      </div>
    );
  }

  if (!user) return <LandingPage />;

  return <Layout />;
}

export default function App() {
  const initializeAuth = useFinanceStore((s) => s.initializeAuth);
  const theme = useFinanceStore((s) => s.preferences.theme);
  const user = useFinanceStore((s) => s.user);

  useEffect(() => {
    const cleanup = initializeAuth();
    return cleanup;
  }, [initializeAuth]);

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Unauthenticated / shows LandingPage; Authenticated / shows Dashboard inside Layout */}
          <Route path="/" element={<RootGate />}>
            <Route index element={user ? <DashboardPage /> : null} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/ai" element={<AiAssistantPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer />
    </BrowserRouter>
  );
}
