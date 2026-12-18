import { assertSupabase } from '../lib/supabase.js';

export async function fetchProfileAndPreferences(user) {
  const supabase = assertSupabase();
  const userId = user.id;

  const [profileRes, prefRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle()
  ]);

  if (profileRes.error) throw profileRes.error;
  if (prefRes.error) throw prefRes.error;

  let profile = profileRes.data;
  if (!profile) {
    const fallbackName =
      user.user_metadata?.full_name || (user.email || 'User').split('@')[0];
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          full_name: fallbackName,
          email: user.email || '',
          avatar_url: user.user_metadata?.avatar_url || null
        },
        { onConflict: 'id' }
      )
      .select()
      .single();
    if (error) throw error;
    profile = data;
  }

  let preferences = prefRes.data;
  if (!preferences) {
    const { data, error } = await supabase
      .from('user_preferences')
      .upsert({ user_id: userId }, { onConflict: 'user_id' })
      .select()
      .single();
    if (error) throw error;
    preferences = data;
  }

  return { profile, preferences };
}

export async function updateProfile(userId, patch) {
  const supabase = assertSupabase();
  const payload = {};
  if (patch.fullName !== undefined) payload.full_name = String(patch.fullName).trim();
  if (patch.email !== undefined) payload.email = String(patch.email).trim();
  if (patch.avatarUrl !== undefined) payload.avatar_url = patch.avatarUrl || null;

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePreferences(userId, patch) {
  const supabase = assertSupabase();
  const payload = {};
  if (patch.currency !== undefined) payload.currency = patch.currency;
  if (patch.theme !== undefined) payload.theme = patch.theme;
  if (patch.initialBalance !== undefined) payload.initial_balance = Number(patch.initialBalance) || 0;
  if (patch.notificationPreferences !== undefined) {
    payload.notification_preferences = patch.notificationPreferences;
  }
  if (patch.localMigrationCompletedAt !== undefined) {
    payload.local_migration_completed_at = patch.localMigrationCompletedAt;
  }

  const { data, error } = await supabase
    .from('user_preferences')
    .update(payload)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function uploadAvatar(userId, file) {
  const supabase = assertSupabase();
  if (!file) throw new Error('Select an image file.');
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or GIF images are allowed.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Avatar image must be 2 MB or smaller.');
  }
  const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
  const path = `${userId}/avatar.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadError) throw uploadError;

  const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
  const avatarUrl = `${pub.publicUrl}?v=${Date.now()}`;
  await updateProfile(userId, { avatarUrl });
  return avatarUrl;
}
