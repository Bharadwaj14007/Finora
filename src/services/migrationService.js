import { assertSupabase } from '../lib/supabase.js';
import { monthEnd, positiveAmount } from '../utils/finance.js';

const LEGACY_KEYS = ['finora-store-v1', 'finora-data-v1'];

export function detectLocalData() {
  for (const key of LEGACY_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const state = parsed?.state || parsed;
      if (!state || typeof state !== 'object') continue;
      const transactions = Array.isArray(state.transactions) ? state.transactions : [];
      const budgets = Array.isArray(state.budgets) ? state.budgets : [];
      const goals = Array.isArray(state.goals) ? state.goals : [];
      const contributions = Array.isArray(state.contributions) ? state.contributions : [];
      if (transactions.length || budgets.length || goals.length) {
        return {
          key,
          transactions,
          budgets,
          goals,
          contributions,
          initialBalance: Number(state.initialBalance) || 0,
          currency: ['INR', 'USD', 'EUR'].includes(state.preferences?.currency)
            ? state.preferences.currency
            : 'INR'
        };
      }
    } catch {
      /* ignore corrupt local storage */
    }
  }
  return null;
}

export async function migrateLocalDataToSupabase(userId, localData, selectedMonth) {
  const supabase = assertSupabase();
  if (!localData) return { imported: 0 };

  const activeMonth = /^\d{4}-\d{2}$/.test(selectedMonth || '')
    ? selectedMonth
    : new Date().toISOString().slice(0, 7);

  // 1. Migrate valid transactions
  const txRows = (localData.transactions || [])
    .map((t) => {
      const amount = positiveAmount(t?.amount);
      if (!amount || !String(t?.title || '').trim()) return null;
      if (t.type !== 'income' && t.type !== 'expense') return null;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t.date || ''))) return null;
      return {
        user_id: userId,
        title: String(t.title).trim(),
        amount,
        type: t.type,
        category: String(t.category || 'Other').trim(),
        transaction_date: t.date,
        payment_method: String(t.paymentMethod || 'UPI').trim(),
        description: String(t.description || '').trim()
      };
    })
    .filter(Boolean);

  if (txRows.length) {
    const { error } = await supabase.from('transactions').insert(txRows);
    if (error) throw error;
  }

  // 2. Migrate non-overlapping budgets for the active month
  const startDate = `${activeMonth}-01`;
  const endDate = monthEnd(activeMonth);
  let migratedBudgets = 0;
  for (const b of localData.budgets || []) {
    const amount = positiveAmount(b?.limit ?? b?.amount);
    if (!amount || !String(b?.name || b?.category || '').trim()) continue;
    const { error } = await supabase.from('budgets').insert({
      user_id: userId,
      name: String(b.name || b.category).trim(),
      category: String(b.category || b.name).trim(),
      amount,
      period: 'monthly',
      start_date: startDate,
      end_date: endDate
    });
    if (!error) migratedBudgets += 1;
    else if (error.code !== '23505') throw error;
  }

  // 3. Migrate savings goals and their contributions (preserving ownership)
  let migratedGoals = 0;
  for (const g of localData.goals || []) {
    const target = positiveAmount(g?.target);
    if (!target || !String(g?.name || '').trim()) continue;
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(g.date || '')) ? g.date : null;
    const { data: created, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: userId,
        name: String(g.name).trim(),
        target_amount: target,
        target_date: targetDate,
        category: String(g.category || 'General').trim(),
        description: String(g.notes || '').trim()
      })
      .select()
      .single();
    if (error) throw error;
    migratedGoals += 1;

    const matchingContribs = (localData.contributions || []).filter(
      (c) => String(c.goalId) === String(g.id) && positiveAmount(c.amount) > 0
    );
    const contribSum = matchingContribs.reduce((s, c) => s + positiveAmount(c.amount), 0);
    const currentGoalVal = positiveAmount(g.current);

    const contribRows = matchingContribs.map((c) => ({
      user_id: userId,
      goal_id: created.id,
      amount: positiveAmount(c.amount),
      contribution_date: /^\d{4}-\d{2}-\d{2}$/.test(String(c.date || ''))
        ? c.date
        : new Date().toISOString().slice(0, 10),
      note: String(c.note || 'Migrated contribution').trim()
    }));

    if (currentGoalVal > contribSum) {
      contribRows.push({
        user_id: userId,
        goal_id: created.id,
        amount: currentGoalVal - contribSum,
        contribution_date: new Date().toISOString().slice(0, 10),
        note: 'Opening migrated balance'
      });
    }

    if (contribRows.length) {
      const { error: cErr } = await supabase.from('savings_contributions').insert(contribRows);
      if (cErr) throw cErr;
    }
  }

  // 4. Mark migration complete + set initial balance without overwriting non-zero existing value
  const { error: prefErr } = await supabase
    .from('user_preferences')
    .update({
      initial_balance: Number(localData.initialBalance) || 0,
      local_migration_completed_at: new Date().toISOString()
    })
    .eq('user_id', userId);
  if (prefErr) throw prefErr;

  return {
    transactions: txRows.length,
    budgets: migratedBudgets,
    goals: migratedGoals
  };
}
