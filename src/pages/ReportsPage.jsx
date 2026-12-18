import { useMemo, useState } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import {
  computeYearlySummary,
  monthLabel,
  monthLongLabel,
  rangeFlows,
  shiftMonth,
  sumSavings
} from '../utils/finance.js';
import { formatMoney } from '../utils/format.js';
import { exportSummaryPDF, exportTransactionsCSV } from '../utils/exports.js';

export function ReportsPage() {
  const [previewReport, setPreviewReport] = useState(null);

  const transactions = useFinanceStore((s) => s.transactions);
  const goals = useFinanceStore((s) => s.goals);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const preferences = useFinanceStore((s) => s.preferences);
  const addToast = useFinanceStore((s) => s.addToast);

  const currency = preferences.currency;
  const privacy = preferences.privacyMode;
  const fmt = (val, opts) => formatMoney(val, currency, { privacy, ...opts });
  const totalSavings = useMemo(() => sumSavings(goals), [goals]);

  const monthly = useMemo(
    () => rangeFlows(transactions, [selectedMonth]),
    [transactions, selectedMonth]
  );

  const qKeys = useMemo(
    () => [shiftMonth(selectedMonth, -2), shiftMonth(selectedMonth, -1), selectedMonth],
    [selectedMonth]
  );
  const quarterly = useMemo(
    () => rangeFlows(transactions, qKeys),
    [transactions, qKeys]
  );

  const activeYear = Number((selectedMonth || '2025-03').slice(0, 4)) || 2025;
  const yearly = useMemo(
    () => computeYearlySummary(transactions, activeYear),
    [transactions, activeYear]
  );

  const reports = [
    {
      id: 'monthly',
      title: `${monthLongLabel(selectedMonth)} Statement`,
      badge: 'Monthly',
      badgeClass: 'chip-green',
      subtitle: `Period: ${monthLabel(selectedMonth)}`,
      metricLabel: 'Net Cashflow',
      metricValue: fmt(monthly.net, { showSign: true }),
      metricColor: monthly.net >= 0 ? 'var(--green)' : 'var(--red)',
      filenameBase: `Finora_${selectedMonth}_Statement`,
      data: monthly
    },
    {
      id: 'quarterly',
      title: `3-Month Summary`,
      badge: 'Quarterly',
      badgeClass: 'chip-blue',
      subtitle: `Period: ${monthLabel(qKeys[0])} – ${monthLabel(qKeys[2])}`,
      metricLabel: 'Savings Rate',
      metricValue: `${Math.round(quarterly.savingsRate)}%`,
      metricColor: 'var(--text-main)',
      filenameBase: `Finora_${qKeys[0]}_to_${qKeys[2]}_Report`,
      data: quarterly
    },
    {
      id: 'yearly',
      title: `${activeYear} Annual Summary`,
      badge: 'Annual',
      badgeClass: 'chip-purple',
      subtitle: `Calendar Year ${activeYear}`,
      metricLabel: 'Total Savings (Goals)',
      metricValue: fmt(totalSavings),
      metricColor: 'var(--text-main)',
      filenameBase: `Finora_${activeYear}_Annual_Report`,
      data: yearly
    }
  ];

  const handlePDF = async (report) => {
    try {
      await exportSummaryPDF({
        title: report.title,
        subtitle: report.subtitle,
        summary: {
          income: report.data.income,
          expenses: report.data.expenses,
          net: report.data.net,
          savingsRate: report.data.savingsRate,
          totalSavings
        },
        categories: report.data.categories,
        transactions: report.data.transactions,
        currency,
        filename: `${report.filenameBase}.pdf`
      });
      addToast(`Downloaded ${report.filenameBase}.pdf`);
    } catch {
      addToast('Failed to generate PDF report', 'error');
    }
  };

  const handleCSV = (report) => {
    exportTransactionsCSV(`${report.filenameBase}.csv`, report.data.transactions);
    addToast(`Downloaded ${report.filenameBase}.csv`);
  };

  return (
    <>
      <div className="grid-3">
        {reports.map((report) => (
          <div key={report.id} className="card">
            <div className="card-header">
              <span className="card-title">{report.title}</span>
              <span className={`chip ${report.badgeClass}`}>{report.badge}</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              {report.metricLabel}:{' '}
              <strong style={{ color: report.metricColor }}>{report.metricValue}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePDF(report)}>
                Export PDF
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleCSV(report)}>
                CSV
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreviewReport(report)}>
                Preview
              </button>
            </div>
          </div>
        ))}
      </div>

      {previewReport && (
        <div className="modal-backdrop open" onClick={() => setPreviewReport(null)}>
          <div className="modal modal-scroll" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <span className="modal-title">{previewReport.title}</span>
              <button type="button" className="icon-btn" onClick={() => setPreviewReport(null)}>
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
              {previewReport.subtitle}
            </div>
            <div className="detail-row">
              <span className="detail-label">Income</span>
              <span className="detail-value amt-pos">{fmt(previewReport.data.income)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Expenses</span>
              <span className="detail-value">{fmt(previewReport.data.expenses)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Net Cashflow</span>
              <span className="detail-value" style={{ color: previewReport.data.net >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {fmt(previewReport.data.net, { showSign: true })}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Savings Rate</span>
              <span className="detail-value">{Math.round(previewReport.data.savingsRate)}%</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Transactions Included</span>
              <span className="detail-value">{previewReport.data.transactions.length}</span>
            </div>

            {Object.keys(previewReport.data.categories).length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Category Breakdown
                </div>
                {Object.entries(previewReport.data.categories)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, amt]) => (
                    <div key={cat} className="detail-row">
                      <span className="detail-label">{cat}</span>
                      <span className="detail-value">{fmt(amt)}</span>
                    </div>
                  ))}
              </div>
            )}

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => handleCSV(previewReport)}>
                Download CSV
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handlePDF(previewReport)}>
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
