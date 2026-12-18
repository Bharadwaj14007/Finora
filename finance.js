(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinoraFinance = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function finiteNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (value == null || value === "") return null;
    var cleaned = String(value).replace(/[₹,\s]/g, "");
    if (!cleaned || cleaned === "-" || cleaned === ".") return null;
    var n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  function positiveAmount(value) {
    var n = finiteNumber(value);
    if (n == null || n <= 0) return 0;
    return n;
  }

  function openingBalance(value) {
    var n = finiteNumber(value);
    return n == null ? 0 : n;
  }

  function monthKey(dateStr) {
    var s = String(dateStr || "");
    return /^\d{4}-\d{2}/.test(s) ? s.slice(0, 7) : "";
  }

  function shiftMonth(key, delta) {
    var parts = String(key).split("-");
    var d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1 + delta, 1));
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
  }

  function monthEnd(key) {
    var parts = String(key).split("-");
    var last = new Date(Date.UTC(Number(parts[0]), Number(parts[1]), 0)).getUTCDate();
    return key + "-" + String(last).padStart(2, "0");
  }

  function monthLabel(key) {
    var names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var parts = String(key).split("-");
    return names[Number(parts[1]) - 1] + " " + parts[0];
  }

  function eachValidTransaction(transactions, fn) {
    (transactions || []).forEach(function (t) {
      if (!t) return;
      var amount = positiveAmount(t.amount);
      if (!amount) return;
      if (t.type !== "income" && t.type !== "expense") return;
      fn(t, amount);
    });
  }

  function sumSavings(goals) {
    return (goals || []).reduce(function (sum, goal) {
      return sum + positiveAmount(goal && goal.current);
    }, 0);
  }

  function computeTotals(transactions, goals, initialBalance) {
    var income = 0;
    var expenses = 0;
    eachValidTransaction(transactions, function (t, amount) {
      if (t.type === "income") income += amount;
      else expenses += amount;
    });
    return {
      income: income,
      expenses: expenses,
      balance: openingBalance(initialBalance) + income - expenses,
      savings: sumSavings(goals)
    };
  }

  function monthFlows(transactions, key) {
    var income = 0;
    var expenses = 0;
    var categories = {};
    eachValidTransaction(transactions, function (t, amount) {
      if (monthKey(t.date) !== key) return;
      if (t.type === "income") {
        income += amount;
        return;
      }
      expenses += amount;
      var cat = String(t.category || "Other").trim() || "Other";
      categories[cat] = (categories[cat] || 0) + amount;
    });
    return { income: income, expenses: expenses, categories: categories };
  }

  function balanceThrough(transactions, initialBalance, key) {
    var end = monthEnd(key);
    var income = 0;
    var expenses = 0;
    eachValidTransaction(transactions, function (t, amount) {
      var date = String(t.date || "");
      if (!/^\d{4}-\d{2}-\d{2}/.test(date) || date > end) return;
      if (t.type === "income") income += amount;
      else expenses += amount;
    });
    return openingBalance(initialBalance) + income - expenses;
  }

  function savingsAt(goals, contributions, key) {
    var total = sumSavings(goals);
    var end = monthEnd(key);
    var later = (contributions || []).reduce(function (sum, entry) {
      var date = String(entry && entry.date || "");
      if (date > end) return sum + positiveAmount(entry.amount);
      return sum;
    }, 0);
    return Math.max(0, total - later);
  }

  function percentChange(current, previous) {
    var now = Number.isFinite(current) ? current : 0;
    if (!Number.isFinite(previous) || previous === 0) {
      if (!now) return { label: "0%", direction: "flat" };
      return { label: "New", direction: "up" };
    }
    var pct = ((now - previous) / Math.abs(previous)) * 100;
    var rounded = (Math.round(Math.abs(pct) * 10) / 10).toFixed(1);
    if (pct > 0.05) return { label: "↑ " + rounded + "%", direction: "up" };
    if (pct < -0.05) return { label: "↓ " + rounded + "%", direction: "down" };
    return { label: "0%", direction: "flat" };
  }

  function monthSeries(transactions, endKey, count) {
    var keys = [];
    var i;
    for (i = count - 1; i >= 0; i -= 1) keys.push(shiftMonth(endKey, -i));
    return keys.map(function (key) {
      var flows = monthFlows(transactions, key);
      return {
        key: key,
        shortLabel: monthLabel(key).slice(0, 3),
        income: flows.income,
        expenses: flows.expenses,
        categories: flows.categories
      };
    });
  }

  function compareMonth(transactions, goals, contributions, initialBalance, key) {
    var prev = shiftMonth(key, -1);
    var current = monthFlows(transactions, key);
    var previous = monthFlows(transactions, prev);
    return {
      key: key,
      label: monthLabel(key),
      income: current.income,
      expenses: current.expenses,
      categories: current.categories,
      incomeChange: percentChange(current.income, previous.income),
      expenseChange: percentChange(current.expenses, previous.expenses),
      balanceChange: percentChange(
        balanceThrough(transactions, initialBalance, key),
        balanceThrough(transactions, initialBalance, prev)
      ),
      savingsChange: percentChange(
        savingsAt(goals, contributions, key),
        savingsAt(goals, contributions, prev)
      )
    };
  }

  return {
    finiteNumber: finiteNumber,
    positiveAmount: positiveAmount,
    openingBalance: openingBalance,
    monthKey: monthKey,
    shiftMonth: shiftMonth,
    monthEnd: monthEnd,
    monthLabel: monthLabel,
    computeTotals: computeTotals,
    monthFlows: monthFlows,
    balanceThrough: balanceThrough,
    savingsAt: savingsAt,
    percentChange: percentChange,
    monthSeries: monthSeries,
    compareMonth: compareMonth,
    sumSavings: sumSavings
  };
});
