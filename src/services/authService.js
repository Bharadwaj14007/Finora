import { assertSupabase } from '../lib/supabase.js';

export async function signUp({ fullName, email, password }) {
  const supabase = assertSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/`,
      data: { full_name: fullName.trim() }
    }
  });
  if (error) throw error;
  return data;
}

export async function resendConfirmationEmail(email) {
  const supabase = assertSupabase();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: `${window.location.origin}/`
    }
  });
  if (error) throw error;
}

export async function signIn({ email, password }) {
  const supabase = assertSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const supabase = assertSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function sendPasswordReset(email) {
  const supabase = assertSupabase();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const supabase = assertSupabase();
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
}

export async function updateLoginEmail(newEmail) {
  const supabase = assertSupabase();
  const { data, error } = await supabase.auth.updateUser({ email: newEmail.trim() });
  if (error) throw error;
  return data;
}

export async function getCurrentSession() {
  const supabase = assertSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback) {
  const supabase = assertSupabase();
  const { data } = supabase.auth.onAuthStateChange(callback);
  return data.subscription;
}
