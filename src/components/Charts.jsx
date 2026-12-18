import { useState } from 'react';
import { DONUT_COLORS, monthLabel } from '../utils/finance.js';
import { formatCompactMoney, formatMoney } from '../utils/format.js';

function niceMax(value) {
  if (!value || value <= 0) return 100000;
  const padded = value * 1.2;
  const pow = Math.pow(10, Math.floor(Math.log10(padded)));
  const fraction = padded / pow;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * pow;
}

function curvePath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const cx = (a.x + b.x) / 2;
    d += ` C${cx},${a.y} ${cx},${b.y} ${b.x},${b.y}`;
  }
  return d;
}

export function Sparkline({ values = [], color = '#1677FF', gradientId = 'gBlue' }) {
  const safeVals = values.length >= 2 ? values : [0, values[0] || 0];
  const min = Math.min(...safeVals);
  const max = Math.max(...safeVals);
  const span = max - min || 1;
  const pts = safeVals.map((v, i) => ({
    x: Math.round((i / (safeVals.length - 1)) * 220),
    y: Math.round(38 - ((v - min) / span) * 32)
  }));
  const line = curvePath(pts);
  const area = `${line} L220,44 L0,44 Z`;

  return (
    <svg className="sparkline-box" viewBox="0 0 220 44" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.26" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export function IncomeExpenseChart({ series = [], selectedKey, onSelectMonth, currency = 'INR', privacy = false, svgRef }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const max = niceMax(Math.max(0, ...series.map((m) => Math.max(m.income, m.expenses))));
  const count = Math.max(series.length, 1);
  const startX = 68;
  const endX = 528;
  const step = count > 1 ? (endX - startX) / (count - 1) : 0;
  const xs = series.map((_, i) => Math.round(startX + i * step));
  const yFor = (val) => 174 - (Math.max(0, val) / max) * 150;

  const incomePts = series.map((m, i) => ({ x: xs[i], y: Math.round(yFor(m.income)) }));
  const expensePts = series.map((m, i) => ({ x: xs[i], y: Math.round(yFor(m.expenses)) }));
  const incomePath = curvePath(incomePts);
  const expensePath = curvePath(expensePts);
  const area = incomePts.length
    ? `${incomePath} L${incomePts[incomePts.length - 1].x},174 L${incomePts[0].x},174 Z`
    : '';

  const ticks = [max, (max * 2) / 3, max / 3, 0];
  const tickY = [28, 78, 128, 178];

  const selectedIdx = series.findIndex((m) => m.key === selectedKey);
  const activeIdx = hoveredIdx != null ? hoveredIdx : selectedIdx >= 0 ? selectedIdx : Math.max(0, series.length - 1);
  const focus = series[activeIdx];
  const focusIncome = incomePts[activeIdx];
  const focusExpense = expensePts[activeIdx];

  const tipW = 148;
  const tipH = 60;
  const tipX = focusIncome ? Math.min(544 - tipW, Math.max(46, focusIncome.x - tipW / 2)) : 300;
  const tipY = focusIncome ? Math.max(6, Math.min(106, focusIncome.y - 68)) : 56;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 560 210"
      style={{ width: '100%', height: 'auto', display: 'block' }}
      onMouseLeave={() => setHoveredIdx(null)}
    >
      <g stroke="var(--border-subtle)" strokeWidth="1">
        <line x1="46" y1="24" x2="544" y2="24" />
        <line x1="46" y1="74" x2="544" y2="74" />
        <line x1="46" y1="124" x2="544" y2="124" />
        <line x1="46" y1="174" x2="544" y2="174" />
      </g>
      <g fill="var(--text-muted)" fontSize="10.5">
        {ticks.map((tick, i) => (
          <text key={i} x="4" y={tickY[i]}>
            {formatCompactMoney(tick, currency, { privacy })}
          </text>
        ))}
        {series.map((m, i) => (
          <text
            key={m.key}
            x={xs[i]}
            y="198"
            textAnchor="middle"
            fill={m.key === selectedKey ? 'var(--text-main)' : 'var(--text-muted)'}
            fontWeight={m.key === selectedKey ? '600' : '400'}
          >
            {count > 8 ? m.shortLabel.slice(0, 1) : m.shortLabel}
          </text>
        ))}
      </g>
      {area && <path d={area} fill="rgba(22,119,255,0.08)" />}
      {incomePath && <path d={incomePath} fill="none" stroke="#10B981" strokeWidth="2.2" />}
      {expensePath && <path d={expensePath} fill="none" stroke="#F04452" strokeWidth="2.2" />}

      {series.map((m, i) => (
        <g
          key={m.key}
          className="chart-point-hit"
          onMouseEnter={() => setHoveredIdx(i)}
          onClick={() => onSelectMonth && onSelectMonth(m.key)}
        >
          <rect x={xs[i] - 20} y="16" width="40" height="170" fill="transparent" />
          {i === activeIdx && (
            <>
              <line
                x1={xs[i]}
                y1="24"
                x2={xs[i]}
                y2="174"
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle cx={incomePts[i].x} cy={incomePts[i].y} r="4.5" fill="#10B981" stroke="var(--bg-card)" strokeWidth="2" />
              <circle cx={expensePts[i].x} cy={expensePts[i].y} r="4.5" fill="#F04452" stroke="var(--bg-card)" strokeWidth="2" />
            </>
          )}
        </g>
      ))}

      {focus && (
        <g transform={`translate(${tipX}, ${tipY})`} style={{ pointerEvents: 'none' }}>
          <rect width={tipW} height={tipH} rx="8" fill="var(--bg-elevated)" stroke="var(--border)" />
          <text x="10" y="17" fill="var(--text-main)" fontSize="11" fontWeight="600">
            {monthLabel(focus.key)}
          </text>
          <text x="10" y="34" fill="var(--green)" fontSize="10.5">
            Income: {formatMoney(focus.income, currency, { privacy })}
          </text>
          <text x="10" y="50" fill="var(--red)" fontSize="10.5">
            Spend: {formatMoney(focus.expenses, currency, { privacy })}
          </text>
        </g>
      )}
    </svg>
  );
}

export function ExpenseDonutChart({ categories = {}, currency = 'INR', privacy = false }) {
  const entries = Object.entries(categories || {})
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
  const radius = 58;
  const circ = 2 * Math.PI * radius;
  let offset = 0;

  const rings = entries.map(([name, amount], index) => {
    const length = total ? (amount / total) * circ : 0;
    const dash = `${length} ${Math.max(0, circ - length)}`;
    const color = DONUT_COLORS[index % DONUT_COLORS.length];
    const currentOffset = offset;
    offset += length;
    return {
      name,
      amount,
      color,
      pct: total ? Math.round((amount / total) * 100) : 0,
      dash,
      dashOffset: -currentOffset
    };
  });

  return (
    <div className="donut-layout">
      <svg width="152" height="152" viewBox="0 0 160 160" style={{ flexShrink: 0, margin: '0 auto' }}>
        <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--bg-elevated)" strokeWidth="18" />
        {rings.map((ring) => (
          <circle
            key={ring.name}
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={ring.color}
            strokeWidth="18"
            strokeDasharray={ring.dash}
            strokeDashoffset={ring.dashOffset}
            transform="rotate(-90 80 80)"
          />
        ))}
        <text x="80" y="76" textAnchor="middle" fill="var(--text-main)" fontSize="17" fontWeight="700">
          {formatCompactMoney(total, currency, { privacy })}
        </text>
        <text x="80" y="94" textAnchor="middle" fill="var(--text-muted)" fontSize="11">
          Total
        </text>
      </svg>

      <div className="donut-list">
        {rings.length ? (
          rings.slice(0, 6).map((ring) => (
            <div key={ring.name} className="donut-row">
              <span className="donut-row-left">
                <i className="legend-dot" style={{ background: ring.color }} />
                {ring.name}
              </span>
              <span className="donut-row-right">
                {formatMoney(ring.amount, currency, { privacy })}
              </span>
            </div>
          ))
        ) : (
          <div className="donut-row">
            <span className="donut-row-left">No expenses this month</span>
            <span className="donut-row-right">{formatMoney(0, currency, { privacy })}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SavingsGrowthChart({ series = [], currency = 'INR', privacy = false }) {
  const values = series.map((s) => s.value);
  const max = Math.max(100000, ...values) * 1.1;
  const min = Math.max(0, Math.min(...values) * 0.85);
  const span = max - min || 1;
  const count = Math.max(series.length, 1);
  const startX = 48;
  const endX = 398;
  const step = count > 1 ? (endX - startX) / (count - 1) : 0;
  const pts = series.map((s, i) => ({
    x: Math.round(startX + i * step),
    y: Math.round(138 - ((s.value - min) / span) * 114),
    label: s.shortLabel,
    value: s.value,
    key: s.key
  }));
  const path = curvePath(pts);
  const area = pts.length ? `${path} L${pts[pts.length - 1].x},140 L${pts[0].x},140 Z` : '';

  return (
    <svg viewBox="0 0 420 180" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <g stroke="var(--border-subtle)">
        <line x1="42" y1="20" x2="404" y2="20" />
        <line x1="42" y1="80" x2="404" y2="80" />
        <line x1="42" y1="140" x2="404" y2="140" />
      </g>
      <g fill="var(--text-muted)" fontSize="9.5">
        <text x="2" y="24">{formatCompactMoney(max, currency, { privacy })}</text>
        <text x="2" y="84">{formatCompactMoney((max + min) / 2, currency, { privacy })}</text>
        <text x="2" y="144">{formatCompactMoney(min, currency, { privacy })}</text>
      </g>
      {area && <path d={area} fill="rgba(118,81,245,0.14)" />}
      {path && <path d={path} fill="none" stroke="#7651F5" strokeWidth="2.4" />}
      {pts.map((p, idx) => (
        <g key={p.key}>
          {idx === pts.length - 1 && (
            <circle cx={p.x} cy={p.y} r="4" fill="#7651F5" stroke="var(--bg-card)" strokeWidth="2" />
          )}
          {(count <= 6 || idx % 2 === 0 || idx === count - 1) && (
            <text x={p.x} y="164" textAnchor="middle" fill="var(--text-muted)" fontSize="10.5">
              {p.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
