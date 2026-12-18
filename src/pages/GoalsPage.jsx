import { useState } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { positiveAmount, sumSavings } from '../utils/finance.js';
import { formatMoney, getCurrencyMeta } from '../utils/format.js';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

export function GoalsPage() {
  const goals = useFinanceStore((s) => s.goals);
  const contributions = useFinanceStore((s) => s.contributions);
  const addGoal = useFinanceStore((s) => s.addGoal);
  const updateGoal = useFinanceStore((s) => s.updateGoal);
  const deleteGoal = useFinanceStore((s) => s.deleteGoal);
  const contributeGoal = useFinanceStore((s) => s.contributeGoal);
  const deleteContribution = useFinanceStore((s) => s.deleteContribution);
  const preferences = useFinanceStore((s) => s.preferences);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deletingGoal, setDeletingGoal] = useState(null);
  const [contribGoal, setContribGoal] = useState(null);
  const [historyGoal, setHistoryGoal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ name: '', target: '', date: '', category: 'General', notes: '' });
  const [contribForm, setContribForm] = useState({
    amount: '10000',
    date: new Date().toISOString().slice(0, 10),
    note: ''
  });
  const [errors, setErrors] = useState({});

  const fmt = (val) => formatMoney(val, preferences.currency, { privacy: preferences.privacyMode });
  const symbol = getCurrencyMeta(preferences.currency).symbol;
  const totalSaved = sumSavings(goals);

  const openCreate = () => {
    setEditingGoal(null);
    setForm({ name: '', target: '', date: '', category: 'General', notes: '' });
    setErrors({});
    setGoalModalOpen(true);
  };

  const openEdit = (g) => {
    setEditingGoal(g);
    setForm({
      name: g.name || '',
      target: String(positiveAmount(g.target) || ''),
      date: g.date || '',
      category: g.category || 'General',
      notes: g.notes || ''
    });
    setErrors({});
    setGoalModalOpen(true);
  };

  const openContrib = (g) => {
    setContribGoal(g);
    const remaining = Math.max(0, positiveAmount(g.target) - positiveAmount(g.current));
    setContribForm({
      amount: String(remaining > 0 ? Math.min(10000, remaining) : 10000),
      date: new Date().toISOString().slice(0, 10),
      note: ''
    });
    setErrors({});
  };

  const submitGoal = async (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!form.name.trim()) nextErr.name = 'Enter a goal name.';
    if (!positiveAmount(form.target)) nextErr.target = 'Enter a valid target amount greater than 0.';
    if (Object.keys(nextErr).length) {
      setErrors(nextErr);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        target: positiveAmount(form.target),
        date: form.date || null,
        category: form.category.trim() || 'General',
        notes: form.notes.trim()
      };
      const ok = editingGoal
        ? await updateGoal(editingGoal.id, payload)
        : await addGoal(payload);
      if (ok) {
        setGoalModalOpen(false);
        setEditingGoal(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const submitContrib = async (e) => {
    e.preventDefault();
    const amt = positiveAmount(contribForm.amount);
    if (!amt) {
      setErrors({ contribAmount: 'Enter a valid amount greater than 0.' });
      return;
    }
    setSaving(true);
    try {
      const ok = await contributeGoal(
        contribGoal.id,
        amt,
        contribForm.date,
        contribForm.note || 'Manual contribution'
      );
      if (ok) setContribGoal(null);
    } finally {
      setSaving(false);
    }
  };

  const formatTargetDate = (dateStr) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) {
      const [y, m] = dateStr.split('-');
      const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${names[Number(m) - 1]} ${y}`;
    }
    return dateStr || 'No deadline';
  };

  const activeHistory = historyGoal
    ? contributions.filter((c) => c.goalId === historyGoal.id)
    : [];

  return (
    <>
      <div className="toolbar">
        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Total Saved Across Goals:{' '}
          <strong style={{ color: 'var(--text-main)' }}>{fmt(totalSaved)}</strong>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Create Goal
        </button>
      </div>

      {goals.length ? (
        <div className="grid-3">
          {goals.map((g) => {
            const current = positiveAmount(g.current);
            const target = positiveAmount(g.target);
            const remaining = Math.max(0, target - current);
            const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
            const funded = target > 0 && current >= target;

            return (
              <div key={g.id} className="card">
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <span className="card-title">{g.name}</span>
                  <span className="chip chip-green">{funded ? 'Completed' : formatTargetDate(g.date)}</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 10 }}>
                  {fmt(current)}{' '}
                  <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>
                    / {fmt(target)}
                  </span>
                </div>
                <div className="progress-track" style={{ marginBottom: 10 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${pct}%`, background: funded ? 'var(--green)' : 'var(--primary)' }}
                  />
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
                  {funded ? 'Goal completed!' : `${pct}% funded • ${fmt(remaining)} remaining`}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <div className="row-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHistoryGoal(g)}>
                      History
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(g)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeletingGoal(g)}>
                      Delete
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openContrib(g)}
                  >
                    + Add funds
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card empty-state">
          No savings goals yet. Create one to start tracking dedicated savings contributions.
        </div>
      )}

      {goalModalOpen && (
        <div className="modal-backdrop open" onClick={() => setGoalModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">{editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}</span>
              <button type="button" className="icon-btn" onClick={() => setGoalModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={submitGoal} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="goalName">Goal Name</label>
                <input
                  id="goalName"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Emergency Fund"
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
                  <label className="form-label" htmlFor="goalTarget">Target Amount ({symbol})</label>
                  <input
                    id="goalTarget"
                    type="number"
                    className="form-control"
                    min="1"
                    step="any"
                    placeholder="200000"
                    value={form.target}
                    onChange={(e) => {
                      setForm({ ...form, target: e.target.value });
                      if (errors.target) setErrors({ ...errors, target: null });
                    }}
                  />
                  {errors.target && <span className="form-error">{errors.target}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="goalCategory">Category</label>
                  <input
                    id="goalCategory"
                    type="text"
                    className="form-control"
                    placeholder="General"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="goalDate">Target Date</label>
                <input
                  id="goalDate"
                  type="date"
                  className="form-control"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="goalNotes">Description (Optional)</label>
                <input
                  id="goalNotes"
                  type="text"
                  className="form-control"
                  placeholder="Optional goal description"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setGoalModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingGoal ? 'Save Changes' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {contribGoal && (
        <div className="modal-backdrop open" onClick={() => setContribGoal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">Add Contribution — {contribGoal.name}</span>
              <button type="button" className="icon-btn" onClick={() => setContribGoal(null)}>
                ✕
              </button>
            </div>
            <form onSubmit={submitContrib} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="contribAmt">Amount ({symbol})</label>
                <input
                  id="contribAmt"
                  type="number"
                  className="form-control"
                  min="1"
                  step="any"
                  value={contribForm.amount}
                  onChange={(e) => {
                    setContribForm({ ...contribForm, amount: e.target.value });
                    if (errors.contribAmount) setErrors({});
                  }}
                />
                {errors.contribAmount && <span className="form-error">{errors.contribAmount}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="contribDate">Date</label>
                <input
                  id="contribDate"
                  type="date"
                  className="form-control"
                  value={contribForm.date}
                  onChange={(e) => setContribForm({ ...contribForm, date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="contribNote">Note (Optional)</label>
                <input
                  id="contribNote"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Monthly savings transfer"
                  value={contribForm.note}
                  onChange={(e) => setContribForm({ ...contribForm, note: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setContribGoal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Add Funds'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyGoal && (
        <div className="modal-backdrop open" onClick={() => setHistoryGoal(null)}>
          <div className="modal modal-scroll" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">{historyGoal.name} — Contributions</span>
              <button type="button" className="icon-btn" onClick={() => setHistoryGoal(null)}>
                ✕
              </button>
            </div>
            {activeHistory.length ? (
              activeHistory.map((c) => (
                <div key={c.id} className="detail-row" style={{ alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{fmt(c.amount)}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {c.date} {c.note ? `• ${c.note}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => deleteContribution(c.id)}
                  >
                    Remove
                  </button>
                </div>
              ))
            ) : (
              <div className="empty-state">No contributions yet.</div>
            )}
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={() => setHistoryGoal(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingGoal)}
        title="Delete Savings Goal"
        message={deletingGoal ? `Delete "${deletingGoal.name}" and its contribution history?` : ''}
        onCancel={() => setDeletingGoal(null)}
        onConfirm={async () => {
          if (deletingGoal) await deleteGoal(deletingGoal.id);
          setDeletingGoal(null);
        }}
      />
    </>
  );
}
