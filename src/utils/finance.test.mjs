import assert from 'node:assert/strict';
import {
  computeTotals,
  monthFlows,
  compareMonth,
  balanceThrough,
  savingsAt,
  percentChange,
  monthSeries,
  computeBudgetUtilization,
  computeYearlySummary,
  enrichGoalsWithContributions,
  positiveAmount,
  isValidIsoDate,
  monthKey
} from './finance.js';
import { formatMoney, formatCompactMoney } from './format.js';

const tx = [
  { id: 't1', title: 'Salary', category: 'Salary', date: '2025-03-01', amount: 250000, type: 'income' },
  { id: 't2', title: 'Rent', category: 'Rent', date: '2025-03-03', amount: 60000, type: 'expense' },
  { id: 't3', title: 'Food', category: 'Food', date: '2025-03-11', amount: 32000, type: 'expense' },
  { id: 't4', title: 'Feb Food', category: 'Food', date: '2025-02-12', amount: '10,000', type: 'expense' },
  { id: 't5', title: 'Bad', category: 'Food', date: '2025-03-22', amount: 'nope', type: 'expense' },
  { id: 't6', title: 'Old 2024', category: 'Salary', date: '2024-12-01', amount: 200000, type: 'income' }
];

const rawGoals = [
  { id: 'g1', name: 'Emergency', target: 500000 },
  { id: 'g2', name: 'Laptop', target: 150000 }
];
const contributions = [
  { id: 'c1', goalId: 'g1', amount: 425000, date: '2025-02-10' },
  { id: 'c2', goalId: 'g2', amount: 100000, date: '2025-02-20' },
  { id: 'c3', goalId: 'g1', amount: 25000, date: '2025-03-15' },
  { id: 'c4', goalId: 'g1', amount: 999, date: 'invalid-date' }
];

const goals = enrichGoalsWithContributions(rawGoals, contributions);
assert.equal(goals[0].current, 450000);
assert.equal(goals[0].remaining, 50000);
assert.equal(goals[1].current, 100000);

const totals = computeTotals(tx, goals, 100000);
assert.equal(totals.income, 450000);
assert.equal(totals.expenses, 102000);
assert.equal(totals.balance, 100000 + 450000 - 102000);
assert.equal(totals.savings, 550000);

const empty = computeTotals([], [], null);
assert.deepEqual(empty, { income: 0, expenses: 0, balance: 0, savings: 0 });

assert.equal(monthFlows(tx, '2025-03').expenses, 92000);
assert.equal(balanceThrough(tx, 100000, '2025-02'), 290000);
assert.equal(savingsAt(goals, contributions, '2025-02'), 525000);
assert.equal(savingsAt(goals, contributions, '2025-03'), 550000);

const cmp = compareMonth(tx, goals, contributions, 100000, '2025-03');
assert.equal(cmp.expenseChange.label, '↑ 820.0%');
assert.equal(cmp.savingsChange.direction, 'up');

const series = monthSeries(tx, '2025-03', 6);
assert.equal(series.length, 6);
assert.equal(series[5].key, '2025-03');

const budgets = [
  { id: 'b1', name: 'Rent & Housing', category: 'Rent', limit: 60000, period: 'monthly', startDate: '2025-03-01', endDate: '2025-03-31' },
  { id: 'b2', name: 'Food & Dining', category: 'Food', limit: 30000, period: 'monthly', startDate: '2025-03-01', endDate: '2025-03-31' },
  { id: 'b3', name: 'Annual Food', category: 'Food', limit: 100000, period: 'yearly', startDate: '2025-01-01', endDate: '2025-12-31' }
];
const util = computeBudgetUtilization(budgets, tx, '2025-03');
assert.equal(util.items[0].spent, 60000);
assert.equal(util.items[0].pct, 100);
assert.equal(util.items[1].spent, 32000);
assert.equal(util.items[1].over, true);
assert.equal(util.items[1].overspentBy, 2000);
assert.equal(util.items[2].spent, 42000); // Feb 10k + Mar 32k inside 2025
assert.equal(util.overspentCount, 1);

const y2025 = computeYearlySummary(tx, '2025');
assert.equal(y2025.income, 250000);
assert.equal(y2025.expenses, 102000);

assert.equal(percentChange(0, 0).label, '0%');
assert.equal(percentChange(10, 0).label, 'New');
assert.equal(positiveAmount(-10), 0);
assert.equal(monthKey('bad'), '');
assert.equal(isValidIsoDate('2025-02-29'), false);
assert.equal(isValidIsoDate('2025-03-15'), true);

assert.equal(formatMoney(-5000, 'INR'), '-₹5,000');
assert.equal(formatMoney(125000, 'INR'), '₹1,25,000');
assert.equal(formatMoney(2500, 'USD', { showSign: true }), '+$2,500');
assert.equal(formatCompactMoney(120000, 'INR'), '₹1.2L');
assert.equal(formatCompactMoney(-50000, 'INR'), '-₹50K');

console.log('src/utils/finance tests passed');
