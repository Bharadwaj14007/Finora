export const CATEGORIES = [
  'Salary',
  'Rent',
  'Food',
  'Transport',
  'Shopping',
  'Investments',
  'Utilities',
  'Education',
  'Health',
  'Other'
];

export const PAYMENT_METHODS = [
  'UPI',
  'Bank Transfer',
  'Credit Card',
  'Debit Card',
  'Cash',
  'Auto Debit'
];

export const DONUT_COLORS = ['#F04452', '#5B8CF0', '#7651F5', '#10B981', '#F59E0B', '#1677FF'];

export function finiteNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value == null || value === '') return null;
  const cleaned = String(value).replace(/[₹$€,\s]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function positiveAmount(value) {
  const n = finiteNumber(value);
  if (n == null || n <= 0) return 0;
  return n;
}

export function openingBalance(value) {
  const n = finiteNumber(value);
  return n == null ? 0 : n;
}

export function isValidIsoDate(dateStr) {
  const s = String(dateStr || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function monthKey(dateStr) {
  const s = String(dateStr || '');
  return /^\d{4}-\d{2}/.test(s) ? s.slice(0, 7) : '';
}

export function shiftMonth(key, delta) {
  const parts = String(key).split('-');
  const d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1 + delta, 1));
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

export function monthEnd(key) {
  const parts = String(key).split('-');
  const last = new Date(Date.UTC(Number(parts[0]), Number(parts[1]), 0)).getUTCDate();
  return key + '-' + String(last).padStart(2, '0');
}

export function monthLabel(key) {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parts = String(key).split('-');
  const idx = Number(parts[1]) - 1;
  if (idx < 0 || idx > 11 || !parts[0]) return String(key || '');
  return names[idx] + ' ' + parts[0];
}

export function monthLongLabel(key) {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const parts = String(key).split('-');
  const idx = Number(parts[1]) - 1;
  if (idx < 0 || idx > 11 || !parts[0]) return String(key || '');
  return names[idx] + ' ' + parts[0];
}

export function eachValidTransaction(transactions, fn) {
  (transactions || []).forEach((t) => {
    if (!t) return;
    const amount = positiveAmount(t.amount);
    if (!amount) return;
    if (t.type !== 'income' && t.type !== 'expense') return;
    fn(t, amount);
  });
}

// Compute each goal's saved amount strictly from savings_contributions
export function enrichGoalsWithContributions(goals, contributions) {
  const savedByGoal = {};
  (contributions || []).forEach((c) => {
    if (!c || !c.goalId) return;
    if (c.date && !/^\d{4}-\d{2}-\d{2}/.test(String(c.date))) return;
    savedByGoal[c.goalId] = (savedByGoal[c.goalId] || 0) + positiveAmount(c.amount);
  });
  return (goals || []).map((g) => {
    const current = savedByGoal[g.id] || 0;
    const target = positiveAmount(g.target);
    const remaining = Math.max(0, target - current);
    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    return {
      ...g,
      current,
      target,
      remaining,
      pct,
      completed: target > 0 && current >= target
    };
  });
}

export function sumSavings(goals) {
  return (goals || []).reduce((sum, goal) => sum + positiveAmount(goal && goal.current), 0);
}

export function sumContributions(contributions) {
  return (contributions || []).reduce((sum, c) => sum + positiveAmount(c && c.amount), 0);
}

export function computeTotals(transactions, goalsOrContributions, initialBalance) {
  let income = 0;
  let expenses = 0;
  eachValidTransaction(transactions, (t, amount) => {
    if (t.type === 'income') income += amount;
    else expenses += amount;
  });
  // Accept enriched goals (with .current) OR raw contributions
  const savings = (goalsOrContributions || []).reduce((sum, item) => {
    if (!item) return sum;
    if (item.current !== undefined) return sum + positiveAmount(item.current);
    return sum + positiveAmount(item.amount);
  }, 0);
  return {
    income,
    expenses,
    balance: openingBalance(initialBalance) + income - expenses,
    savings
  };
}

export function monthFlows(transactions, key) {
  let income = 0;
  let expenses = 0;
  const categories = {};
  eachValidTransaction(transactions, (t, amount) => {
    if (monthKey(t.date) !== key) return;
    if (t.type === 'income') {
      income += amount;
      return;
    }
    expenses += amount;
    const cat = String(t.category || 'Other').trim() || 'Other';
    categories[cat] = (categories[cat] || 0) + amount;
  });
  return { income, expenses, net: income - expenses, categories };
}

export function rangeFlows(transactions, keys) {
  const keySet = new Set(keys || []);
  let income = 0;
  let expenses = 0;
  const categories = {};
  const matched = [];
  eachValidTransaction(transactions, (t, amount) => {
    const mk = monthKey(t.date);
    if (!keySet.has(mk)) return;
    matched.push(t);
    if (t.type === 'income') {
      income += amount;
    } else {
      expenses += amount;
      const cat = String(t.category || 'Other').trim() || 'Other';
      categories[cat] = (categories[cat] || 0) + amount;
    }
  });
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
  return { income, expenses, net: income - expenses, savingsRate, categories, transactions: matched };
}

export function balanceThrough(transactions, initialBalance, key) {
  const end = monthEnd(key);
  let income = 0;
  let expenses = 0;
  eachValidTransaction(transactions, (t, amount) => {
    const date = String(t.date || '');
    if (!/^\d{4}-\d{2}-\d{2}/.test(date) || date > end) return;
    if (t.type === 'income') income += amount;
    else expenses += amount;
  });
  return openingBalance(initialBalance) + income - expenses;
}

export function savingsAt(goals, contributions, key) {
  const end = monthEnd(key);
  if (Array.isArray(contributions) && contributions.length > 0) {
    const goalIds = new Set((goals || []).map((g) => g.id).filter(Boolean));
    // Sum contributions dated on or before end of month
    const hasGoalIds = goalIds.size > 0 && contributions.some((c) => c && c.goalId);
    if (hasGoalIds) {
      return contributions.reduce((sum, entry) => {
        if (!entry || !goalIds.has(entry.goalId)) return sum;
        const date = String(entry.date || '');
        if (/^\d{4}-\d{2}-\d{2}/.test(date) && date <= end) {
          return sum + positiveAmount(entry.amount);
        }
        return sum;
      }, 0);
    }
  }
  const total = sumSavings(goals);
  const later = (contributions || []).reduce((sum, entry) => {
    const date = String((entry && entry.date) || '');
    if (/^\d{4}-\d{2}-\d{2}/.test(date) && date > end) {
      return sum + positiveAmount(entry.amount);
    }
    return sum;
  }, 0);
  return Math.max(0, total - later);
}

export function savingsSeries(goals, contributions, endKey, count) {
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) keys.push(shiftMonth(endKey, -i));
  return keys.map((key) => ({
    key,
    shortLabel: monthLabel(key).slice(0, 3),
    value: savingsAt(goals, contributions, key)
  }));
}

export function percentChange(current, previous) {
  const now = Number.isFinite(current) ? current : 0;
  if (!Number.isFinite(previous) || previous === 0) {
    if (!now) return { label: '0%', direction: 'flat', value: 0 };
    return { label: 'New', direction: now > 0 ? 'up' : 'down', value: null };
  }
  const pct = ((now - previous) / Math.abs(previous)) * 100;
  const rounded = (Math.round(Math.abs(pct) * 10) / 10).toFixed(1);
  if (pct > 0.05) return { label: `↑ ${rounded}%`, direction: 'up', value: pct };
  if (pct < -0.05) return { label: `↓ ${rounded}%`, direction: 'down', value: pct };
  return { label: '0%', direction: 'flat', value: 0 };
}

export function monthSeries(transactions, endKey, count) {
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) keys.push(shiftMonth(endKey, -i));
  return keys.map((key) => {
    const flows = monthFlows(transactions, key);
    return {
      key,
      shortLabel: monthLabel(key).slice(0, 3),
      label: monthLabel(key),
      income: flows.income,
      expenses: flows.expenses,
      net: flows.net,
      categories: flows.categories
    };
  });
}

export function balanceSeries(transactions, initialBalance, endKey, count) {
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) keys.push(shiftMonth(endKey, -i));
  return keys.map((key) => ({
    key,
    value: balanceThrough(transactions, initialBalance, key)
  }));
}

export function compareMonth(transactions, goals, contributions, initialBalance, key) {
  const prev = shiftMonth(key, -1);
  const current = monthFlows(transactions, key);
  const previous = monthFlows(transactions, prev);
  const curBalance = balanceThrough(transactions, initialBalance, key);
  const prevBalance = balanceThrough(transactions, initialBalance, prev);
  const curSavings = savingsAt(goals, contributions, key);
  const prevSavings = savingsAt(goals, contributions, prev);
  return {
    key,
    prevKey: prev,
    label: monthLabel(key),
    prevLabel: monthLabel(prev),
    income: current.income,
    expenses: current.expenses,
    net: current.net,
    prevIncome: previous.income,
    prevExpenses: previous.expenses,
    prevNet: previous.net,
    balance: curBalance,
    savings: curSavings,
    categories: current.categories,
    incomeChange: percentChange(current.income, previous.income),
    expenseChange: percentChange(current.expenses, previous.expenses),
    balanceChange: percentChange(curBalance, prevBalance),
    savingsChange: percentChange(curSavings, prevSavings)
  };
}

export function normalizeCategoryKey(name) {
  const raw = String(name || '').trim().toLowerCase();
  if (!raw) return 'other';
  if (raw.includes('rent') || raw.includes('hous')) return 'rent';
  if (raw.includes('food') || raw.includes('din') || raw.includes('grocer')) return 'food';
  if (raw.includes('transport') || raw.includes('travel') || raw.includes('commut')) return 'transport';
  if (raw.includes('shop')) return 'shopping';
  if (raw.includes('utilit') || raw.includes('ott') || raw.includes('bill') || raw.includes('sub')) return 'utilities';
  if (raw.includes('invest') || raw.includes('sip')) return 'investments';
  if (raw.includes('edu')) return 'education';
  if (raw.includes('health') || raw.includes('fit') || raw.includes('med')) return 'health';
  return raw;
}

export function computeBudgetUtilization(budgets, transactions, activeMonth) {
  const activeStart = activeMonth ? `${activeMonth}-01` : '';
  const activeEnd = activeMonth ? monthEnd(activeMonth) : '';

  const relevantBudgets = (budgets || []).filter((b) => {
    if (b.startDate && b.endDate && activeMonth) {
      return b.startDate <= activeEnd && b.endDate >= activeStart;
    }
    return !b.month || b.month === activeMonth;
  });

  const items = relevantBudgets.map((b) => {
    const limit = positiveAmount(b.limit ?? b.amount);
    const normCat = normalizeCategoryKey(b.category || b.name);
    const rangeStart = b.startDate || activeStart;
    const rangeEnd = b.endDate || activeEnd;

    let spent = 0;
    eachValidTransaction(transactions, (t, amount) => {
      if (t.type !== 'expense') return;
      if (normalizeCategoryKey(t.category) !== normCat) return;
      const d = String(t.date || '');
      if (rangeStart && rangeEnd) {
        if (d < rangeStart || d > rangeEnd) return;
      } else if (activeMonth && monthKey(d) !== activeMonth) {
        return;
      }
      spent += amount;
    });

    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const clampedPct = Math.min(100, Math.max(0, pct));
    const over = spent > limit && limit > 0;
    const warning = !over && pct >= 85;
    return {
      ...b,
      category: b.category || b.name,
      limit,
      spent,
      remaining: Math.max(0, limit - spent),
      overspentBy: over ? spent - limit : 0,
      pct,
      clampedPct,
      over,
      warning
    };
  });

  const totalLimit = items.reduce((s, b) => s + b.limit, 0);
  const totalSpent = items.reduce((s, b) => s + b.spent, 0);
  const overallPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  return {
    items,
    totalLimit,
    totalSpent,
    remaining: Math.max(0, totalLimit - totalSpent),
    overallPct,
    overspentCount: items.filter((b) => b.over).length,
    warningCount: items.filter((b) => b.warning).length
  };
}

export function anchorMonthFromData(transactions, selectedMonth) {
  const keys = (transactions || [])
    .map((t) => monthKey(t && t.date))
    .filter(Boolean)
    .sort();
  const fallback = /^\d{4}-\d{2}$/.test(selectedMonth || '')
    ? selectedMonth
    : new Date().toISOString().slice(0, 7);
  const latest = keys.length ? keys[keys.length - 1] : fallback;
  if (/^\d{4}-\d{2}$/.test(selectedMonth || '') && selectedMonth > latest) {
    return selectedMonth;
  }
  return latest;
}

export function getAvailableMonths(transactions, selectedMonth) {
  const anchor = anchorMonthFromData(transactions, selectedMonth);
  const set = new Set();
  for (let i = 0; i < 6; i += 1) set.add(shiftMonth(anchor, -i));
  (transactions || []).forEach((t) => {
    const mk = monthKey(t && t.date);
    if (mk) set.add(mk);
  });
  if (/^\d{4}-\d{2}$/.test(selectedMonth || '')) set.add(selectedMonth);
  return Array.from(set).sort().reverse();
}

export function computeYearlySummary(transactions, year) {
  const yr = String(year);
  let income = 0;
  let expenses = 0;
  const categories = {};
  const matched = [];
  eachValidTransaction(transactions, (t, amount) => {
    if (!String(t.date || '').startsWith(yr + '-')) return;
    matched.push(t);
    if (t.type === 'income') income += amount;
    else {
      expenses += amount;
      const cat = String(t.category || 'Other').trim() || 'Other';
      categories[cat] = (categories[cat] || 0) + amount;
    }
  });
  return {
    year: yr,
    income,
    expenses,
    net: income - expenses,
    savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
    categories,
    transactions: matched
  };
}
