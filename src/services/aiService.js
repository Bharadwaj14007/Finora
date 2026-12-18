import { assertSupabase } from '../lib/supabase.js';

export async function fetchChatSessions() {
  const supabase = assertSupabase();
  const { data, error } = await supabase
    .from('ai_chat_history')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;

  const map = new Map();
  (data || []).forEach((row) => {
    const sid = row.session_id;
    if (!map.has(sid)) {
      map.set(sid, {
        id: sid,
        title: row.session_title || 'Conversation',
        messages: [],
        updatedAt: row.created_at
      });
    }
    const session = map.get(sid);
    session.messages.push({
      id: row.id,
      role: row.role,
      text: row.message,
      createdAt: row.created_at
    });
    session.updatedAt = row.created_at;
    if (row.session_title) session.title = row.session_title;
  });

  return Array.from(map.values()).sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
}

export async function deleteChatSession(sessionId) {
  const supabase = assertSupabase();
  const { error } = await supabase
    .from('ai_chat_history')
    .delete()
    .eq('session_id', sessionId);
  if (error) throw error;
}

export async function renameChatSession(sessionId, newTitle) {
  const supabase = assertSupabase();
  const cleaned = String(newTitle || '').trim().slice(0, 64);
  if (!cleaned) throw new Error('Chat title cannot be empty.');
  const { error } = await supabase
    .from('ai_chat_history')
    .update({ session_title: cleaned })
    .eq('session_id', sessionId);
  if (error) throw error;
  return cleaned;
}

export async function askAssistant({ message, sessionId, sessionTitle, selectedMonth }) {
  const supabase = assertSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) {
    throw new Error('Your session expired. Please sign in again.');
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${supabaseUrl}/functions/v1/ai-financial-assistant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ message, sessionId, sessionTitle, selectedMonth })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.error || `Assistant request failed (${res.status}).`);
    err.status = res.status;
    err.code = payload.code;
    throw err;
  }
  return payload;
}
