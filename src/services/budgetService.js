import { assertSupabase } from '../lib/supabase.js';

function mapRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    category: row.category,
    limit: Number(row.amount),
    amount: Number(row.amount),
    period: row.period || 'monthly',
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function fetchBudgets() {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .order('start_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapRow);
}

export async function createBudget(userId, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('budgets')
    .insert({
      user_id: userId,
      name: String(payload.name).trim(),
      category: String(payload.category).trim(),
      amount: Number(payload.limit ?? payload.amount),
      period: payload.period === 'yearly' ? 'yearly' : 'monthly',
      start_date: payload.startDate,
      end_date: payload.endDate
    })
    .select()
    .single();
  if (error) throw error;
  return mapRow(data);
}

export async function updateBudget(id, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('budgets')
    .update({
      name: String(payload.name).trim(),
      category: String(payload.category).trim(),
      amount: Number(payload.limit ?? payload.amount),
      period: payload.period === 'yearly' ? 'yearly' : 'monthly',
      start_date: payload.startDate,
      end_date: payload.endDate
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapRow(data);
}

export async function deleteBudget(id) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) throw error;
}
