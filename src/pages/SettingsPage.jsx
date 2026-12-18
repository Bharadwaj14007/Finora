import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';
import * as authService from '../services/authService.js';
import { getFriendlyError } from '../lib/supabase.js';
import { Avatar } from '../components/Avatar.jsx';

export function SettingsPage() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const preferences = useFinanceStore((s) => s.preferences);
  const initialBalance = useFinanceStore((s) => s.initialBalance);
  const saveProfileAndBalance = useFinanceStore((s) => s.saveProfileAndBalance);
  const uploadAvatar = useFinanceStore((s) => s.uploadAvatar);
  const updatePreferences = useFinanceStore((s) => s.updatePreferences);
  const toggleTheme = useFinanceStore((s) => s.toggleTheme);
  const addToast = useFinanceStore((s) => s.addToast);
  const signOut = useFinanceStore((s) => s.signOut);

  const [name, setName] = useState(preferences.name);
  const [email, setEmail] = useState(preferences.email);
  const [opening, setOpening] = useState(String(initialBalance));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setName(preferences.name);
    setEmail(preferences.email);
  }, [preferences.name, preferences.email]);

  useEffect(() => {
    setOpening(String(initialBalance));
  }, [initialBalance]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast('Name and email are required', 'error');
      return;
    }
    const parsedOpening = Number(opening);
    if (!Number.isFinite(parsedOpening)) {
      addToast('Enter a valid opening balance', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveProfileAndBalance({
        name: name.trim(),
        email: email.trim(),
        initialBalance: parsedOpening
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!preferences.email) return;
    try {
      await authService.sendPasswordReset(preferences.email);
      addToast('Password reset link sent to your email');
    } catch (err) {
      addToast(getFriendlyError(err), 'error');
    }
  };

  return (
    <div className="grid-equal">
      <div className="card">
        <div className="card-header">
          <span className="card-title">Profile &amp; Currency</span>
        </div>
        <form onSubmit={handleSaveProfile}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <Avatar src={preferences.avatarUrl} name={preferences.name} size={48} />
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  try {
                    await uploadAvatar(file);
                  } finally {
                    setUploading(false);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? 'Uploading...' : 'Upload Avatar'}
              </button>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                JPG, PNG, WebP or GIF (max 2 MB)
              </div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="setName">Full Name</label>
            <input
              id="setName"
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="setEmail">Display Email</label>
            <input
              id="setEmail"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="currencySelect">Default Currency</label>
            <select
              id="currencySelect"
              className="form-control"
              value={preferences.currency}
              onChange={(e) => {
                updatePreferences({ currency: e.target.value });
                addToast(`Currency updated to ${e.target.value}`);
              }}
            >
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="openingBal">Initial Balance</label>
            <input
              id="openingBal"
              type="number"
              className="form-control"
              step="any"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handlePasswordReset}>
              Send Password Reset
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await signOut();
                navigate('/login', { replace: true });
              }}
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Preferences &amp; Security</span>
        </div>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 500 }}>Dark Banking Theme</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Switch between dark and light surfaces
            </div>
          </div>
          <button
            type="button"
            className={`switch ${preferences.theme !== 'light' ? 'on' : ''}`}
            aria-label="Toggle dark banking theme"
            onClick={toggleTheme}
          />
        </div>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 500 }}>Overspending Alerts</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Notify when a category exceeds 85%
            </div>
          </div>
          <button
            type="button"
            className={`switch ${preferences.overspendingAlerts ? 'on' : ''}`}
            aria-label="Toggle overspending alerts"
            onClick={() => {
              updatePreferences({ overspendingAlerts: !preferences.overspendingAlerts });
              addToast('Alert preference updated');
            }}
          />
        </div>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 500 }}>Privacy Mode</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Hide monetary amounts across dashboard and charts
            </div>
          </div>
          <button
            type="button"
            className={`switch ${preferences.privacyMode ? 'on' : ''}`}
            aria-label="Toggle privacy mode"
            onClick={() => {
              updatePreferences({ privacyMode: !preferences.privacyMode });
              addToast(!preferences.privacyMode ? 'Privacy mode enabled' : 'Privacy mode disabled');
            }}
          />
        </div>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 500 }}>Two-Factor Authentication</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Require OTP for statement exports (UI preference)
            </div>
          </div>
          <button
            type="button"
            className={`switch ${preferences.twoFactorAuth ? 'on' : ''}`}
            aria-label="Toggle two-factor authentication"
            onClick={() => {
              updatePreferences({ twoFactorAuth: !preferences.twoFactorAuth });
              addToast('Security setting updated');
            }}
          />
        </div>
      </div>
    </div>
  );
}
