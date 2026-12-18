import { assertSupabase } from '../lib/supabase.js';

function mapRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    date: row.transaction_date,
    paymentMethod: row.payment_method || 'UPI',
    description: row.description || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function fetchTransactions() {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapRow);
}

export async function createTransaction(userId, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      title: String(payload.title).trim(),
      amount: Number(payload.amount),
      type: payload.type === 'income' ? 'income' : 'expense',
      category: String(payload.category || 'Other').trim(),
      transaction_date: payload.date,
      payment_method: String(payload.paymentMethod || 'UPI').trim(),
      description: String(payload.description || '').trim()
    })
    .select()
    .single();
  if (error) throw error;
  return mapRow(data);
}

export async function updateTransaction(id, payload) {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('transactions')
    .update({
      title: String(payload.title).trim(),
      amount: Number(payload.amount),
      type: payload.type === 'income' ? 'income' : 'expense',
      category: String(payload.category || 'Other').trim(),
      transaction_date: payload.date,
      payment_method: String(payload.paymentMethod || 'UPI').trim(),
      description: String(payload.description || '').trim()
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapRow(data);
}

export async function deleteTransaction(id) {
  const supabase = assertSupabase();
  const { error } = await supabase.from('transactions').delete().eq('id', id);
  if (error) throw error;
}
