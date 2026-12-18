import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export function assertSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
  return supabase;
}

export function getFriendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const msg = String(error.message || error.error_description || '');
  if (error.code === '23505') return msg || 'A duplicate or overlapping record already exists.';
  if (error.code === '23514') return 'One or more values failed validation (amounts must be greater than zero).';
  if (error.code === '42501') return 'You do not have permission to perform this action.';
  if (/invalid login credentials/i.test(msg)) return 'Invalid email or password.';
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email address before signing in.';
  if (/jwt expired|invalid token/i.test(msg)) return 'Your session expired. Please sign in again.';
  return msg || fallback;
}
