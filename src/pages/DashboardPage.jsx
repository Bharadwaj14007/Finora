import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';
import {
  anchorMonthFromData,
  balanceSeries,
  compareMonth,
  computeBudgetUtilization,
  computeTotals,
  monthLabel,
  monthSeries,
  positiveAmount,
  savingsSeries
} from '../utils/finance.js';
import { formatMoney } from '../utils/format.js';
import { ExpenseDonutChart, IncomeExpenseChart, Sparkline } from '../components/Charts.jsx';

export function DashboardPage() {
  const navigate = useNavigate();
  const [selectedTx, setSelectedTx] = useState(null);

  const transactions = useFinanceStore((s) => s.transactions);
  const budgets = useFinanceStore((s) => s.budgets);
  const goals = useFinanceStore((s) => s.goals);
  const contributions = useFinanceStore((s) => s.contributions);
  const initialBalance = useFinanceStore((s) => s.initialBalance);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const setSelectedMonth = useFinanceStore((s) => s.setSelectedMonth);
  const preferences = useFinanceStore((s) => s.preferences);

  const currency = preferences.currency;
  const privacy = preferences.privacyMode;
  const fmt = (val, opts) => formatMoney(val, currency, { privacy, ...opts });

  const totals = useMemo(
    () => computeTotals(transactions, goals, initialBalance),
    [transactions, goals, initialBalance]
  );

  const comparison = useMemo(
    () => compareMonth(transactions, goals, contributions, initialBalance, selectedMonth),
    [transactions, goals, contributions, initialBalance, selectedMonth]
  );

  const anchor = useMemo(
    () => anchorMonthFromData(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const series6 = useMemo(
    () => monthSeries(transactions, anchor, 6),
    [transactions, anchor]
  );

  const balSpark = useMemo(
    () => balanceSeries(transactions, initialBalance, anchor, 6).map((p) => p.value),
    [transactions, initialBalance, anchor]
  );

  const savSpark = useMemo(
    () => savingsSeries(goals, contributions, anchor, 6).map((p) => p.value),
    [goals, contributions, anchor]
  );

  const budgetUtil = useMemo(
    () => computeBudgetUtilization(budgets, transactions, selectedMonth),
    [budgets, transactions, selectedMonth]
  );

  const recentTx = useMemo(
    () =>
      transactions
        .slice()
        .sort(
          (a, b) =>
            String(b.date || '').localeCompare(String(a.date || '')) ||
            (b.id || 0) - (a.id || 0)
        )
        .slice(0, 5),
    [transactions]
  );

  const insight = useMemo(() => {
    const overspent = budgetUtil.items.find((b) => b.over);
    if (overspent) {
      return {
        title: `${overspent.name} budget exceeded by ${fmt(overspent.overspentBy)}`,
        body: `You've used ${overspent.pct}% of your ${fmt(overspent.limit)} limit in ${monthLabel(selectedMonth)}.`
      };
    }
    const warning = budgetUtil.items.find((b) => b.warning);
    if (warning) {
      return {
        title: `${warning.name} is at ${warning.pct}% of its monthly limit`,
        body: `${fmt(warning.remaining)} remaining for ${monthLabel(selectedMonth)}. Review spending to stay under target.`
      };
    }
    const topCat = Object.entries(comparison.categories).sort((a, b) => b[1] - a[1])[0];
    if (topCat) {
      const rate = comparison.income > 0 ? Math.round((comparison.net / comparison.income) * 100) : 0;
      return {
        title: `${topCat[0]} leads spending in ${monthLabel(selectedMonth)}`,
        body: `${fmt(topCat[1])} spent on ${topCat[0]}. Current monthly savings rate: ${rate}%.`
      };
    }
    return {
      title: `No expenses recorded for ${monthLabel(selectedMonth)}`,
      body: 'Add transactions to unlock live spending trends, budget utilization, and AI insights.'
    };
  }, [budgetUtil, comparison, selectedMonth, currency, privacy]);

  const chipTone = (change, invert = false) => {
    if (change.direction === 'flat') return 'chip-blue';
    if (invert) return change.direction === 'down' ? 'chip-green' : 'chip-red';
    return change.direction === 'up' ? 'chip-green' : 'chip-red';
  };

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Balance</span>
            <span className={`chip ${chipTone(comparison.balanceChange)}`}>
              {comparison.balanceChange.label}
            </span>
          </div>
          <div className="kpi-value">{fmt(totals.balance)}</div>
          <Sparkline values={balSpark} color="#1677FF" gradientId="gBlue" />
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Income</span>
            <span className={`chip ${chipTone(comparison.incomeChange)}`}>
              {comparison.incomeChange.label}
            </span>
          </div>
          <div className="kpi-value">{fmt(totals.income)}</div>
          <Sparkline values={series6.map((m) => m.income)} color="#10B981" gradientId="gGreen" />
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Expenses</span>
            <span className={`chip ${chipTone(comparison.expenseChange, true)}`}>
              {comparison.expenseChange.label}
            </span>
          </div>
          <div className="kpi-value">{fmt(totals.expenses)}</div>
          <Sparkline values={series6.map((m) => m.expenses)} color="#F04452" gradientId="gRed" />
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Savings</span>
            <span className={`chip ${comparison.savingsChange.direction === 'down' ? 'chip-red' : 'chip-purple'}`}>
              {comparison.savingsChange.label}
            </span>
          </div>
          <div className="kpi-value">{fmt(totals.savings)}</div>
          <Sparkline values={savSpark} color="#7651F5" gradientId="gPurple" />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Income vs Expense</span>
            <div className="chart-legend">
              <span>
                <i className="legend-dot" style={{ background: 'var(--green)' }} />
                Income
              </span>
              <span>
                <i className="legend-dot" style={{ background: 'var(--red)' }} />
                Spending
              </span>
            </div>
          </div>
          <div className="chart-panel">
            <IncomeExpenseChart
              series={series6}
              selectedKey={selectedMonth}
              onSelectMonth={setSelectedMonth}
              currency={currency}
              privacy={privacy}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Expense Categories</span>
            <span className="chip chip-blue">{monthLabel(selectedMonth)}</span>
          </div>
          <ExpenseDonutChart categories={comparison.categories} currency={currency} privacy={privacy} />
        </div>
      </div>

      <div className="ai-banner" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="nav-icon-tile" style={{ width: 38, height: 38, background: 'var(--purple)', color: '#fff' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
            </svg>
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{insight.title}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{insight.body}</div>
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/ai')}>
          Ask Finora AI
        </button>
      </div>

      <div className="grid-equal">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Budget Utilization</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/budgets')}>
              Manage
            </button>
          </div>
          {budgetUtil.items.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {fmt(budgetUtil.totalSpent)} of {fmt(budgetUtil.totalLimit)} used ({budgetUtil.overallPct}%)
              </div>
              {budgetUtil.items.slice(0, 4).map((b) => {
                const color = b.over ? 'var(--red)' : b.warning ? 'var(--amber)' : 'var(--primary)';
                return (
                  <div key={b.id}>
                    <div className="donut-row" style={{ marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{b.name}</span>
                      <span style={{ fontWeight: 600, color: b.over ? 'var(--red)' : 'var(--text-main)' }}>
                        {b.pct}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${b.clampedPct}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '18px 0' }}>No budgets configured yet.</div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Monthly Comparison</span>
            <span className="chip chip-blue">
              {comparison.prevLabel} → {comparison.label}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Income</span>
            <span className="detail-value">
              {fmt(comparison.income)}{' '}
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                (was {fmt(comparison.prevIncome)})
              </span>
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Expenses</span>
            <span className="detail-value">
              {fmt(comparison.expenses)}{' '}
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                (was {fmt(comparison.prevExpenses)})
              </span>
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Net Cashflow</span>
            <span className={`detail-value ${comparison.net >= 0 ? 'amt-pos' : ''}`} style={comparison.net < 0 ? { color: 'var(--red)' } : undefined}>
              {fmt(comparison.net, { showSign: true })}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Monthly Spending Trend</span>
            <span className="detail-value">{comparison.expenseChange.label}</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Transactions</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/transactions')}>
            View all
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Category</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentTx.length ? (
                recentTx.map((t) => (
                  <tr key={t.id} onClick={() => setSelectedTx(t)}>
                    <td style={{ fontWeight: 500 }}>{t.title}</td>
                    <td>
                      <span className="chip chip-blue">{t.category}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.date}</td>
                    <td
                      style={{ textAlign: 'right' }}
                      className={t.type === 'income' ? 'amt-pos' : 'amt-neg'}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {fmt(positiveAmount(t.amount))}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="empty-state">
                    No transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <div className="modal-backdrop open" onClick={() => setSelectedTx(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">Transaction Details</span>
              <button type="button" className="icon-btn" onClick={() => setSelectedTx(null)}>
                ✕
              </button>
            </div>
            <div className="detail-row">
              <span className="detail-label">Title</span>
              <span className="detail-value">{selectedTx.title}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Type</span>
              <span className="detail-value" style={{ textTransform: 'capitalize' }}>{selectedTx.type}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Amount</span>
              <span className={`detail-value ${selectedTx.type === 'income' ? 'amt-pos' : ''}`}>
                {selectedTx.type === 'income' ? '+' : '-'}
                {fmt(positiveAmount(selectedTx.amount))}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Category</span>
              <span className="detail-value">{selectedTx.category}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Date</span>
              <span className="detail-value">{selectedTx.date}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Payment Method</span>
              <span className="detail-value">{selectedTx.paymentMethod || '—'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Description</span>
              <span className="detail-value">{selectedTx.description || 'No description'}</span>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedTx(null);
                  navigate('/transactions');
                }}
              >
                Open Ledger
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedTx(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
