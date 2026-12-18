import { useMemo, useRef } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import {
  anchorMonthFromData,
  computeYearlySummary,
  monthSeries,
  percentChange,
  rangeFlows,
  savingsSeries,
  shiftMonth
} from '../utils/finance.js';
import { formatMoney } from '../utils/format.js';
import { exportSvgAsPNG } from '../utils/exports.js';
import { IncomeExpenseChart, SavingsGrowthChart } from '../components/Charts.jsx';

const BAR_COLORS = ['var(--red)', 'var(--primary)', 'var(--purple)', 'var(--green)', 'var(--amber)'];

export function AnalyticsPage() {
  const trendSvgRef = useRef(null);

  const transactions = useFinanceStore((s) => s.transactions);
  const goals = useFinanceStore((s) => s.goals);
  const contributions = useFinanceStore((s) => s.contributions);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const setSelectedMonth = useFinanceStore((s) => s.setSelectedMonth);
  const analyticsRange = useFinanceStore((s) => s.analyticsRange);
  const setAnalyticsRange = useFinanceStore((s) => s.setAnalyticsRange);
  const preferences = useFinanceStore((s) => s.preferences);
  const addToast = useFinanceStore((s) => s.addToast);

  const currency = preferences.currency;
  const privacy = preferences.privacyMode;
  const fmt = (val, opts) => formatMoney(val, currency, { privacy, ...opts });

  const monthCount = analyticsRange === '1Y' ? 12 : analyticsRange === '6M' ? 6 : 3;
  const anchor = useMemo(
    () => anchorMonthFromData(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const series = useMemo(
    () => monthSeries(transactions, anchor, monthCount),
    [transactions, anchor, monthCount]
  );

  const flows = useMemo(
    () => rangeFlows(transactions, series.map((m) => m.key)),
    [transactions, series]
  );

  const savSeries = useMemo(
    () => savingsSeries(goals, contributions, anchor, monthCount),
    [goals, contributions, anchor, monthCount]
  );

  const savGrowth = useMemo(() => {
    const first = savSeries[0]?.value || 0;
    const last = savSeries[savSeries.length - 1]?.value || 0;
    return percentChange(last, first);
  }, [savSeries]);

  const catEntries = useMemo(
    () => Object.entries(flows.categories).sort((a, b) => b[1] - a[1]),
    [flows.categories]
  );
  const maxCat = catEntries[0]?.[1] || 1;

  const activeYear = Number((selectedMonth || '2025-03').slice(0, 4)) || 2025;
  const thisYear = useMemo(() => computeYearlySummary(transactions, activeYear), [transactions, activeYear]);
  const prevYear = useMemo(() => computeYearlySummary(transactions, activeYear - 1), [transactions, activeYear]);

  const handleExportPNG = async () => {
    try {
      await exportSvgAsPNG(trendSvgRef.current, `Finora_Analytics_${analyticsRange}.png`);
      addToast('Analytics snapshot exported');
    } catch {
      addToast('Unable to export chart snapshot');
    }
  };

  return (
    <>
      <div className="toolbar">
        <div className="segmented">
          {[
            { val: '3M', label: '3 Months' },
            { val: '6M', label: '6 Months' },
            { val: '1Y', label: '1 Year' }
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={`seg-btn ${analyticsRange === opt.val ? 'active' : ''}`}
              onClick={() => setAnalyticsRange(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportPNG}>
          Export PNG
        </button>
      </div>

      <div className="grid-equal">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Category Spending</span>
            <span className="chip chip-blue">{analyticsRange}</span>
          </div>
          {catEntries.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 6 }}>
              {catEntries.slice(0, 6).map(([cat, amount], i) => {
                const pct = Math.max(4, Math.round((amount / maxCat) * 100));
                return (
                  <div key={cat}>
                    <div className="donut-row" style={{ marginBottom: 6 }}>
                      <span>{cat}</span>
                      <strong>{fmt(amount)}</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: BAR_COLORS[i % BAR_COLORS.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">No expense data in this range.</div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Savings Growth</span>
            <span className={`chip ${savGrowth.direction === 'down' ? 'chip-red' : 'chip-green'}`}>
              {savGrowth.label} ({analyticsRange})
            </span>
          </div>
          <SavingsGrowthChart series={savSeries} currency={currency} privacy={privacy} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Income &amp; Expense Trends ({analyticsRange})</span>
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
        <IncomeExpenseChart
          series={series}
          selectedKey={selectedMonth}
          onSelectMonth={setSelectedMonth}
          currency={currency}
          privacy={privacy}
          svgRef={trendSvgRef}
        />
      </div>

      <div className="grid-equal">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Period Summary ({analyticsRange})</span>
            <span className="chip chip-blue">
              {shiftMonth(anchor, -(monthCount - 1))} → {anchor}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Total Income</span>
            <span className="detail-value amt-pos">{fmt(flows.income)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Total Expenses</span>
            <span className="detail-value">{fmt(flows.expenses)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Net Cashflow</span>
            <span className="detail-value" style={{ color: flows.net >= 0 ? 'var(--green)' : 'var(--red)' }}>
              {fmt(flows.net, { showSign: true })}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Savings Rate</span>
            <span className="detail-value">{Math.round(flows.savingsRate)}%</span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Yearly Comparison</span>
            <span className="chip chip-purple">
              {activeYear - 1} vs {activeYear}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">{activeYear} Income</span>
            <span className="detail-value">{fmt(thisYear.income)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">{activeYear - 1} Income</span>
            <span className="detail-value">{fmt(prevYear.income)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">{activeYear} Expenses</span>
            <span className="detail-value">{fmt(thisYear.expenses)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">{activeYear - 1} Expenses</span>
            <span className="detail-value">{fmt(prevYear.expenses)}</span>
          </div>
        </div>
      </div>
    </>
  );
}
