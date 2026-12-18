import { assertSupabase } from '../lib/supabase.js';

function mapGoal(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    target: Number(row.target_amount),
    date: row.target_date || '',
    category: row.category || 'General',
    notes: row.description || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapContribution(row) {
  return {
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    amount: Number(row.amount),
    date: row.contribution_date,
    note: row.note || '',
    createdAt: row.created_at
  };
}

export async function fetchSavingsData() {
  const supabase = assertSupabase();
  const [goalsRes, contribRes] = await Promise.all([
    supabase.from('savings_goals').select('*').order('created_at', { ascending: false }),
    supabase
      .from('savings_contributions')
      .select('*')
      .order('contribution_date', { ascending: false })
      .order('created_at', { ascending: false })
  ]);
  if (goalsRes.error) throw goalsRes.error;
  if (contribRes.error) throw contribRes.error;

  const contributions = (contribRes.data || []).map(mapContribution);
  const goals = (goalsRes.data || []).map(mapGoal);
  return { goals, contributions };
}

export async function createGoal(userId, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: userId,
      name: String(payload.name).trim(),
      target_amount: Number(payload.target),
      target_date: payload.date || null,
      category: String(payload.category || 'General').trim(),
      description: String(payload.notes || '').trim()
    })
    .select()
    .single();
  if (error) throw error;
  return mapGoal(data);
}

export async function updateGoal(id, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('savings_goals')
    .update({
      name: String(payload.name).trim(),
      target_amount: Number(payload.target),
      target_date: payload.date || null,
      category: String(payload.category || 'General').trim(),
      description: String(payload.notes || '').trim()
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapGoal(data);
}

export async function deleteGoal(id) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('savings_goals').delete().eq('id', id);
  if (error) throw error;
}

export async function createContribution(userId, { goalId, amount, date, note }) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('savings_contributions')
    .insert({
      user_id: userId,
      goal_id: goalId,
      amount: Number(amount),
      contribution_date: date || new Date().toISOString().slice(0, 10),
      note: String(note || '').trim()
    })
    .select()
    .single();
  if (error) throw error;
  return mapContribution(data);
}

export async function deleteContribution(id) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('savings_contributions').delete().eq('id', id);
  if (error) throw error;
}
