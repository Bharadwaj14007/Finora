const assert = require("assert");
const f = require("./finance.js");

const transactions = [
  { id: 1, title: "Salary", category: "Salary", date: "2025-03-01", amount: 250000, type: "income" },
  { id: 2, title: "Rent", category: "Rent", date: "2025-03-03", amount: 60000, type: "expense" },
  { id: 3, title: "SIP", category: "Investments", date: "2025-03-05", amount: 35000, type: "expense" },
  { id: 4, title: "Food", category: "Food", date: "2025-03-11", amount: 14200, type: "expense" },
  { id: 5, title: "Transport", category: "Transport", date: "2025-03-14", amount: 6800, type: "expense" },
  { id: 6, title: "Freelance", category: "Salary", date: "2025-03-18", amount: 45000, type: "income" },
  { id: 7, title: "Amazon", category: "Shopping", date: "2025-03-21", amount: 12400, type: "expense" },
  { id: 8, title: "Bad", category: "Food", date: "2025-03-22", amount: "nope", type: "expense" },
  { id: 9, title: "Zero", category: "Food", date: "2025-03-22", amount: 0, type: "expense" },
  { id: 10, title: "Feb dining", category: "Food", date: "2025-02-12", amount: "10,000", type: "expense" },
  { id: 11, title: "Ignored", category: "Food", date: "2025-03-22", amount: 500, type: "transfer" }
];

const goals = [
  { current: 450000 },
  { current: 102000 },
  { current: "248,000" },
  { current: null }
];

const totals = f.computeTotals(transactions, goals, 100000);
assert.strictEqual(totals.income, 295000);
assert.strictEqual(totals.expenses, 138400);
assert.strictEqual(totals.balance, 100000 + 295000 - 138400);
assert.strictEqual(totals.savings, 800000);
assert.notStrictEqual(totals.balance, totals.savings);

const empty = f.computeTotals([], [], null);
assert.deepStrictEqual(empty, { income: 0, expenses: 0, balance: 0, savings: 0 });

const withOpening = f.computeTotals([], [], -500);
assert.strictEqual(withOpening.balance, -500);

const march = f.monthFlows(transactions, "2025-03");
assert.strictEqual(march.income, 295000);
assert.strictEqual(march.expenses, 128400);
assert.strictEqual(march.categories.Rent, 60000);
assert.strictEqual(march.categories.Food, 14200);

const comparison = f.compareMonth(transactions, goals, [], 100000, "2025-03");
assert.strictEqual(comparison.incomeChange.direction, "up");
assert.strictEqual(comparison.expenseChange.label, "↑ 1184.0%");

const febBalance = f.balanceThrough(transactions, 100000, "2025-02");
const marBalance = f.balanceThrough(transactions, 100000, "2025-03");
assert.strictEqual(febBalance, 90000);
assert.strictEqual(marBalance, 256600);

const contributions = [{ amount: 10000, date: "2025-03-20" }];
assert.strictEqual(f.savingsAt(goals, contributions, "2025-02"), 790000);
assert.strictEqual(f.savingsAt(goals, contributions, "2025-03"), 800000);
assert.strictEqual(f.compareMonth(transactions, goals, contributions, 0, "2025-03").savingsChange.direction, "up");

const series = f.monthSeries(transactions, "2025-03", 6);
assert.strictEqual(series.length, 6);
assert.strictEqual(series[4].key, "2025-02");
assert.strictEqual(series[4].expenses, 10000);
assert.strictEqual(series[5].key, "2025-03");
assert.strictEqual(series[0].income, 0);

assert.deepStrictEqual(f.percentChange(0, 0), { label: "0%", direction: "flat" });
assert.strictEqual(f.percentChange(10, 0).label, "New");
assert.strictEqual(f.positiveAmount(-20), 0);
assert.strictEqual(f.monthKey("bad"), "");

console.log("finance tests passed");
