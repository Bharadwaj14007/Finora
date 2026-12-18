import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';
import * as authService from '../services/authService.js';
import { getFriendlyError } from '../lib/supabase.js';

export function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const user = useFinanceStore((s) => s.user);
  const authLoading = useFinanceStore((s) => s.authLoading);
  const isConfigured = useFinanceStore((s) => s.isConfigured);
  const addToast = useFinanceStore((s) => s.addToast);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Clear stale error/info messages when switching between login, register, and forgot routes
  useEffect(() => {
    setError('');
    setInfo('');
    setShowResend(false);
  }, [mode]);

  if (!authLoading && user && mode !== 'forgot') {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        await authService.sendPasswordReset(email);
        setInfo('Password reset link sent. Check your email inbox.');
        addToast('Password reset email sent');
      } catch (err) {
        setError(getFriendlyError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await authService.signUp({ fullName, email, password });
        if (res.session) {
          addToast('Account created');
          navigate('/', { replace: true });
        } else {
          setShowResend(true);
          setInfo('Account created! We sent a verification email — click the link inside to verify and sign in automatically.');
        }
      } else {
        await authService.signIn({ email, password });
        addToast('Welcome back');
        navigate('/', { replace: true });
      }
    } catch (err) {
      const msg = getFriendlyError(err);
      setError(msg);
      if (/confirm your email/i.test(msg)) {
        setShowResend(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'var(--bg-main)'
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 28 }}>
        <Link to="/" className="brand" style={{ justifyContent: 'center', marginBottom: 22 }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="6" fill="#5B8CF0" />
            <path d="M22 8V16C22 19.3137 19.3137 22 16 22H8L22 8Z" fill="#8B6CF0" />
            <circle cx="17" cy="17" r="2.2" fill="#080F1E" />
          </svg>
          <span className="brand-wordmark" style={{ fontSize: 24 }}>finora</span>
        </Link>

        <h1 style={{ fontSize: 18, fontWeight: 600, textAlign: 'center', marginBottom: 6 }}>
          {mode === 'login'
            ? 'Sign in to Finora'
            : mode === 'register'
              ? 'Create your account'
              : 'Reset your password'}
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 20 }}>
          {mode === 'login'
            ? 'Access your personal finance workspace'
            : mode === 'register'
              ? 'Start tracking income, budgets, and savings securely'
              : 'Enter your email and we will send a recovery link'}
        </p>

        {!isConfigured && (
          <div
            style={{
              background: 'var(--red-soft)',
              color: 'var(--red)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 12.5,
              marginBottom: 14
            }}
          >
            Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in your .env file.
          </div>
        )}

        {error && (
          <div
            style={{
              background: 'var(--red-soft)',
              color: 'var(--red)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 12.5,
              marginBottom: 14
            }}
          >
            {error}
          </div>
        )}

        {info && (
          <div
            style={{
              background: 'var(--green-soft)',
              color: 'var(--green)',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 12.5,
              marginBottom: 14
            }}
          >
            {info}
          </div>
        )}

        {showResend && email.trim() && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', marginBottom: 14 }}
            disabled={resending}
            onClick={async () => {
              setResending(true);
              setError('');
              try {
                await authService.resendConfirmationEmail(email);
                setInfo('Verification email resent. Check your inbox (and spam folder).');
                addToast('Verification email sent');
              } catch (err) {
                setError(getFriendlyError(err));
              } finally {
                setResending(false);
              }
            }}
          >
            {resending ? 'Sending...' : 'Resend verification email'}
          </button>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label" htmlFor="authName">Full Name</label>
              <input
                id="authName"
                type="text"
                className="form-control"
                placeholder="Alex Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="authEmail">Email Address</label>
            <input
              id="authEmail"
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {mode !== 'forgot' && (
            <div className="form-group">
              <label className="form-label" htmlFor="authPassword">Password</label>
              <input
                id="authPassword"
                type="password"
                className="form-control"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label" htmlFor="authConfirm">Confirm Password</label>
              <input
                id="authConfirm"
                type="password"
                className="form-control"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            disabled={submitting || !isConfigured}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            fontSize: 13,
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            alignItems: 'center'
          }}
        >
          {mode === 'login' && (
            <>
              <Link to="/forgot-password" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                Forgot password?
              </Link>
              <span>
                New to Finora?{' '}
                <Link to="/register" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>
                  Create an account
                </Link>
              </span>
            </>
          )}
          {mode === 'register' && (
            <span>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>
                Sign in
              </Link>
            </span>
          )}
          {mode === 'forgot' && (
            <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
              Back to sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
