import { useMemo, useState } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { CATEGORIES, positiveAmount } from '../utils/finance.js';
import { formatMoney } from '../utils/format.js';
import { TransactionModal } from '../components/TransactionModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

const PAGE_SIZE = 10;

export function TransactionsPage() {
  const transactions = useFinanceStore((s) => s.transactions);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const setGlobalSearch = useFinanceStore((s) => s.setGlobalSearch);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);
  const preferences = useFinanceStore((s) => s.preferences);

  const [typeFilter, setTypeFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState({ key: 'date', dir: -1 });
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [viewingTx, setViewingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);

  const fmt = (val) => formatMoney(val, preferences.currency, { privacy: preferences.privacyMode });

  const allCategories = useMemo(() => {
    const set = new Set(CATEGORIES);
    transactions.forEach((t) => t.category && set.add(t.category));
    return Array.from(set);
  }, [transactions]);

  const filtered = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (dateFrom && String(t.date || '') < dateFrom) return false;
      if (dateTo && String(t.date || '') > dateTo) return false;
      if (query) {
        const hay = `${t.title || ''} ${t.category || ''} ${t.description || ''} ${t.paymentMethod || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const k = sort.key;
      let cmp = 0;
      if (k === 'amount') {
        cmp = positiveAmount(a.amount) - positiveAmount(b.amount);
      } else {
        cmp = String(a[k] || '').localeCompare(String(b[k] || ''));
      }
      if (cmp === 0) cmp = (a.id || 0) - (b.id || 0);
      return cmp * sort.dir;
    });
    return list;
  }, [transactions, typeFilter, catFilter, dateFrom, dateTo, globalSearch, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSort = (key) => {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir * -1 } : { key, dir: -1 }
    );
    setPage(1);
  };

  const sortArrow = (key) => {
    if (sort.key !== key) return '↕';
    return sort.dir === 1 ? '↑' : '↓';
  };

  const clearFilters = () => {
    setTypeFilter('all');
    setCatFilter('all');
    setDateFrom('');
    setDateTo('');
    setGlobalSearch('');
    setPage(1);
  };

  const hasFilters = typeFilter !== 'all' || catFilter !== 'all' || dateFrom || dateTo || globalSearch;

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="segmented">
            {[
              { val: 'all', label: 'All' },
              { val: 'income', label: 'Income' },
              { val: 'expense', label: 'Expense' }
            ].map((item) => (
              <button
                key={item.val}
                type="button"
                className={`seg-btn ${typeFilter === item.val ? 'active' : ''}`}
                onClick={() => {
                  setTypeFilter(item.val);
                  setPage(1);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            className="form-control"
            style={{ height: 36, width: 150 }}
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <input
            type="date"
            className="form-control date-input-inline"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            title="From date"
          />
          <input
            type="date"
            className="form-control date-input-inline"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            title="To date"
          />

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          + Add Transaction
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggleSort('title')}>
                  Description {sortArrow('title')}
                </th>
                <th>Category</th>
                <th className="sortable" onClick={() => toggleSort('date')}>
                  Date {sortArrow('date')}
                </th>
                <th className="sortable" style={{ textAlign: 'right' }} onClick={() => toggleSort('amount')}>
                  Amount {sortArrow('amount')}
                </th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length ? (
                paged.map((t) => (
                  <tr key={t.id} onClick={() => setViewingTx(t)}>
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
                    <td style={{ textAlign: 'right' }}>
                      <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingTx(t);
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeletingTx(t)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No matching transactions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > PAGE_SIZE && (
          <div className="pagination-bar">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length}
            </span>
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <span style={{ padding: '0 6px' }}>
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <TransactionModal
        open={modalOpen}
        initialTx={editingTx}
        defaultDate={`${selectedMonth}-15`}
        currency={preferences.currency}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={(payload) =>
          editingTx
            ? updateTransaction(editingTx.id, payload)
            : addTransaction(payload)
        }
      />

      {viewingTx && (
        <div className="modal-backdrop open" onClick={() => setViewingTx(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">Transaction Details</span>
              <button type="button" className="icon-btn" onClick={() => setViewingTx(null)}>
                ✕
              </button>
            </div>
            <div className="detail-row">
              <span className="detail-label">Title</span>
              <span className="detail-value">{viewingTx.title}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Type</span>
              <span className="detail-value" style={{ textTransform: 'capitalize' }}>{viewingTx.type}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Category</span>
              <span className="detail-value">{viewingTx.category}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Amount</span>
              <span className={`detail-value ${viewingTx.type === 'income' ? 'amt-pos' : ''}`}>
                {viewingTx.type === 'income' ? '+' : '-'}
                {fmt(positiveAmount(viewingTx.amount))}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Date</span>
              <span className="detail-value">{viewingTx.date}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Payment Method</span>
              <span className="detail-value">{viewingTx.paymentMethod || '—'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Description</span>
              <span className="detail-value">{viewingTx.description || 'No description'}</span>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const target = viewingTx;
                  setViewingTx(null);
                  setEditingTx(target);
                  setModalOpen(true);
                }}
              >
                Edit
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setViewingTx(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        message={
          deletingTx
            ? `Remove "${deletingTx.title}" (${fmt(positiveAmount(deletingTx.amount))})? This will update balances and budgets immediately.`
            : ''
        }
        onCancel={() => setDeletingTx(null)}
        onConfirm={async () => {
          if (deletingTx) await deleteTransaction(deletingTx.id);
          setDeletingTx(null);
        }}
      />
    </>
  );
}
