import { useFinanceStore } from '../store/useFinanceStore.js';

export function MigrationBanner() {
  const candidate = useFinanceStore((s) => s.localMigrationCandidate);
  const migrating = useFinanceStore((s) => s.migrating);
  const runLocalMigration = useFinanceStore((s) => s.runLocalMigration);
  const dismissLocalMigration = useFinanceStore((s) => s.dismissLocalMigration);

  if (!candidate) return null;

  return (
    <div className="ai-banner" style={{ marginBottom: 20 }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: 14 }}>Local browser data detected</div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Found {candidate.transactions.length} transactions, {candidate.budgets.length} budgets, and{' '}
          {candidate.goals.length} savings goals in localStorage. Import them once to your Supabase account?
        </div>
      </div>
      <div className="row-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={migrating}
          onClick={dismissLocalMigration}
        >
          Skip
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={migrating}
          onClick={runLocalMigration}
        >
          {migrating ? 'Migrating...' : 'Migrate to Cloud'}
        </button>
      </div>
    </div>
  );
}
