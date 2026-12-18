import { Navigate } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';

export function ProtectedRoute({ children }) {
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

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
