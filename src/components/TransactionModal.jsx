import { useEffect, useState } from 'react';
import { CATEGORIES, PAYMENT_METHODS, isValidIsoDate, positiveAmount } from '../utils/finance.js';
import { getCurrencyMeta } from '../utils/format.js';

export function TransactionModal({ open, initialTx, defaultDate, currency = 'INR', onClose, onSave }) {
  const [form, setForm] = useState({
    title: '',
    type: 'expense',
    category: 'Food',
    amount: '',
    date: defaultDate || new Date().toISOString().slice(0, 10),
    paymentMethod: 'UPI',
    description: ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTx) {
      setForm({
        title: initialTx.title || '',
        type: initialTx.type === 'income' ? 'income' : 'expense',
        category: initialTx.category || 'Food',
        amount: String(positiveAmount(initialTx.amount) || ''),
        date: initialTx.date || defaultDate || new Date().toISOString().slice(0, 10),
        paymentMethod: initialTx.paymentMethod || 'UPI',
        description: initialTx.description || ''
      });
    } else {
      setForm({
        title: '',
        type: 'expense',
        category: 'Food',
        amount: '',
        date: defaultDate || new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
        description: ''
      });
    }
    setErrors({});
  }, [open, initialTx, defaultDate]);

  if (!open) return null;

  const categoryOptions = CATEGORIES.includes(form.category)
    ? CATEGORIES
    : [...CATEGORIES, form.category];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Enter a transaction title.';
    if (!positiveAmount(form.amount)) nextErrors.amount = 'Enter a valid amount greater than 0.';
    if (!isValidIsoDate(form.date)) nextErrors.date = 'Choose a valid date.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    try {
      const ok = await onSave({
        ...form,
        title: form.title.trim(),
        amount: positiveAmount(form.amount),
        description: form.description.trim()
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  const symbol = getCurrencyMeta(currency).symbol;

  return (
    <div className="modal-backdrop open" onClick={onClose}>
      <div className="modal modal-scroll" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <span className="modal-title">{initialTx ? 'Edit Transaction' : 'Add Transaction'}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="txTitle">Description / Title</label>
            <input
              id="txTitle"
              type="text"
              className="form-control"
              placeholder="e.g. Swiggy Instamart"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                if (errors.title) setErrors({ ...errors, title: null });
              }}
            />
            {errors.title && <span className="form-error">{errors.title}</span>}
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="txType">Type</label>
              <select
                id="txType"
                className="form-control"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="txCat">Category</label>
              <select
                id="txCat"
                className="form-control"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="txAmt">Amount ({symbol})</label>
              <input
                id="txAmt"
                type="number"
                className="form-control"
                min="1"
                step="any"
                placeholder="2500"
                value={form.amount}
                onChange={(e) => {
                  setForm({ ...form, amount: e.target.value });
                  if (errors.amount) setErrors({ ...errors, amount: null });
                }}
              />
              {errors.amount && <span className="form-error">{errors.amount}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="txDate">Date</label>
              <input
                id="txDate"
                type="date"
                className="form-control"
                value={form.date}
                onChange={(e) => {
                  setForm({ ...form, date: e.target.value });
                  if (errors.date) setErrors({ ...errors, date: null });
                }}
              />
              {errors.date && <span className="form-error">{errors.date}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="txMethod">Payment Method</label>
            <select
              id="txMethod"
              className="form-control"
              value={form.paymentMethod}
              onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="txDesc">Notes (Optional)</label>
            <textarea
              id="txDesc"
              rows={2}
              className="form-control"
              style={{ height: 'auto', padding: '9px 12px', resize: 'vertical' }}
              placeholder="Add any extra details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : initialTx ? 'Save Changes' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
