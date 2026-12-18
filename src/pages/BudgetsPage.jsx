import { useMemo, useState } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { CATEGORIES, computeBudgetUtilization, monthEnd, monthLabel, normalizeCategoryKey, positiveAmount } from '../utils/finance.js';
import { formatMoney, getCurrencyMeta } from '../utils/format.js';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

export function BudgetsPage() {
  const budgets = useFinanceStore((s) => s.budgets);
  const transactions = useFinanceStore((s) => s.transactions);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const addBudget = useFinanceStore((s) => s.addBudget);
  const updateBudget = useFinanceStore((s) => s.updateBudget);
  const deleteBudget = useFinanceStore((s) => s.deleteBudget);
  const preferences = useFinanceStore((s) => s.preferences);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Food',
    limit: '',
    period: 'monthly',
    startDate: `${selectedMonth}-01`,
    endDate: monthEnd(selectedMonth)
  });
  const [errors, setErrors] = useState({});

  const fmt = (val) => formatMoney(val, preferences.currency, { privacy: preferences.privacyMode });
  const symbol = getCurrencyMeta(preferences.currency).symbol;

  const util = useMemo(
    () => computeBudgetUtilization(budgets, transactions, selectedMonth),
    [budgets, transactions, selectedMonth]
  );

  const applyPeriodDefaults = (period) => {
    const year = selectedMonth.slice(0, 4);
    if (period === 'yearly') {
      return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
    }
    return { startDate: `${selectedMonth}-01`, endDate: monthEnd(selectedMonth) };
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      category: 'Food',
      limit: '',
      period: 'monthly',
      ...applyPeriodDefaults('monthly')
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      name: b.name || '',
      category: b.category || 'Other',
      limit: String(positiveAmount(b.limit) || ''),
      period: b.period || 'monthly',
      startDate: b.startDate || `${selectedMonth}-01`,
      endDate: b.endDate || monthEnd(selectedMonth)
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!form.name.trim()) nextErr.name = 'Enter a budget name.';
    if (!positiveAmount(form.limit)) nextErr.limit = 'Enter a valid limit greater than 0.';
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      nextErr.dates = 'End date must be on or after start date.';
    }
    if (Object.keys(nextErr).length) {
      setErrors(nextErr);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        limit: positiveAmount(form.limit),
        period: form.period,
        startDate: form.startDate,
        endDate: form.endDate
      };
      const ok = editing
        ? await updateBudget(editing.id, payload)
        : await addBudget(payload);
      if (ok) {
        setModalOpen(false);
        setEditing(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const expenseCategories = CATEGORIES.filter((c) => c !== 'Salary');

  return (
    <>
      <div className="toolbar">
        <div
          style={{
            fontSize: 13.5,
            color: 'var(--text-secondary)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            alignItems: 'center'
          }}
        >
          <span>
            Allocation ({monthLabel(selectedMonth)}):{' '}
            <strong style={{ color: 'var(--text-main)' }}>{fmt(util.totalLimit)}</strong>
          </span>
          <span>
            Spent:{' '}
            <strong style={{ color: util.totalSpent > util.totalLimit ? 'var(--red)' : 'var(--text-main)' }}>
              {fmt(util.totalSpent)}
            </strong>
          </span>
          <span>
            Remaining: <strong style={{ color: 'var(--green)' }}>{fmt(util.remaining)}</strong>
          </span>
          {util.overspentCount > 0 && (
            <span className="chip chip-red">{util.overspentCount} over limit</span>
          )}
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + New Budget
        </button>
      </div>

      {util.items.length ? (
        <div className="grid-3">
          {util.items.map((b) => {
            const color = b.over ? 'var(--red)' : b.warning ? 'var(--amber)' : 'var(--primary)';
            return (
              <div key={b.id} className="card">
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <span className="card-title">{b.name}</span>
                  <span className={`chip ${b.over ? 'chip-red' : b.warning ? 'chip-amber' : 'chip-blue'}`}>
                    {b.pct}%
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 10 }}>
                  {fmt(b.spent)}{' '}
                  <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>
                    / {fmt(b.limit)}
                  </span>
                </div>
                <div className="progress-track" style={{ marginBottom: 10 }}>
                  <div className="progress-fill" style={{ width: `${b.clampedPct}%`, background: color }} />
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: b.over ? 'var(--red)' : b.warning ? 'var(--amber)' : 'var(--text-secondary)',
                    marginBottom: 14
                  }}
                >
                  {b.over ? `Overspent by ${fmt(b.overspentBy)}` : `${fmt(b.remaining)} remaining`}
                  {b.period === 'yearly' ? ' • Yearly' : ' • Monthly'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {b.category} ({b.startDate} – {b.endDate})
                  </span>
                  <div className="row-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewing(b)}>
                      Details
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(b)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(b)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card empty-state">
          No budgets cover {monthLabel(selectedMonth)}. Create a monthly or yearly budget to track spending automatically.
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop open" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Budget' : 'New Budget'}</span>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="budgetName">Budget Name</label>
                <input
                  id="budgetName"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Food & Dining"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (errors.name) setErrors({ ...errors, name: null });
                  }}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="budgetCategory">Category</label>
                  <select
                    id="budgetCategory"
                    className="form-control"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {expenseCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="budgetPeriod">Period</label>
                  <select
                    id="budgetPeriod"
                    className="form-control"
                    value={form.period}
                    onChange={(e) => {
                      const period = e.target.value;
                      setForm({ ...form, period, ...applyPeriodDefaults(period) });
                    }}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="budgetLimit">Budget Limit ({symbol})</label>
                <input
                  id="budgetLimit"
                  type="number"
                  className="form-control"
                  min="1"
                  step="any"
                  placeholder="10000"
                  value={form.limit}
                  onChange={(e) => {
                    setForm({ ...form, limit: e.target.value });
                    if (errors.limit) setErrors({ ...errors, limit: null });
                  }}
                />
                {errors.limit && <span className="form-error">{errors.limit}</span>}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="budgetStart">Start Date</label>
                  <input
                    id="budgetStart"
                    type="date"
                    className="form-control"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="budgetEnd">End Date</label>
                  <input
                    id="budgetEnd"
                    type="date"
                    className="form-control"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>
              {errors.dates && <span className="form-error">{errors.dates}</span>}

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && (() => {
        const normCat = normalizeCategoryKey(viewing.category || viewing.name);
        const matchingTx = transactions.filter(
          (t) =>
            t.type === 'expense' &&
            normalizeCategoryKey(t.category) === normCat &&
            (!viewing.startDate || t.date >= viewing.startDate) &&
            (!viewing.endDate || t.date <= viewing.endDate)
        );
        return (
          <div className="modal-backdrop open" onClick={() => setViewing(null)}>
            <div className="modal modal-scroll" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <div className="modal-header">
                <span className="modal-title">{viewing.name} — Details</span>
                <button type="button" className="icon-btn" onClick={() => setViewing(null)}>✕</button>
              </div>
              <div className="detail-row">
                <span className="detail-label">Period</span>
                <span className="detail-value">{viewing.startDate} – {viewing.endDate} ({viewing.period})</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Spent / Limit</span>
                <span className="detail-value">{fmt(viewing.spent)} / {fmt(viewing.limit)} ({viewing.pct}%)</span>
              </div>
              <div style={{ marginTop: 14, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Matching Expenses ({matchingTx.length})
              </div>
              {matchingTx.length ? (
                matchingTx.map((t) => (
                  <div key={t.id} className="detail-row">
                    <div>
                      <div style={{ fontWeight: 500 }}>{t.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.date} • {t.paymentMethod || '—'}</div>
                    </div>
                    <span className="detail-value">{fmt(positiveAmount(t.amount))}</span>
                  </div>
                ))
              ) : (
                <div className="empty-state" style={{ padding: '18px 0' }}>No matching expenses in this period.</div>
              )}
              <div className="modal-footer">
                <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Budget"
        message={deleting ? `Delete the "${deleting.name}" budget? Existing transactions will not be removed.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteBudget(deleting.id);
          setDeleting(null);
        }}
      />
    </>
  );
}
