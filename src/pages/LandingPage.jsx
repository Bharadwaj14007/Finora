import { Link } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { Sparkline } from '../components/Charts.jsx';

const FEATURES = [
  {
    title: 'Smart Ledger',
    desc: 'Add, edit, filter, sort, and paginate income and expenses with instant validation and payment tracking.',
    tone: 'var(--primary)',
    soft: 'var(--primary-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <circle cx="4" cy="6" r="1" />
        <circle cx="4" cy="12" r="1" />
        <circle cx="4" cy="18" r="1" />
      </svg>
    )
  },
  {
    title: 'Dynamic Budgets',
    desc: 'Monthly and yearly category budgets with automatic spend tracking, overspending warnings, and drill-down details.',
    tone: 'var(--amber)',
    soft: 'var(--amber-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    )
  },
  {
    title: 'Savings Goals',
    desc: 'Track emergency funds, travel, or upgrades strictly through real contributions with full history logs.',
    tone: 'var(--green)',
    soft: 'var(--green-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
      </svg>
    )
  },
  {
    title: 'Live Analytics',
    desc: 'Compare 3-month, 6-month, and yearly trends with interactive income vs expense curves and PNG snapshots.',
    tone: 'var(--primary)',
    soft: 'var(--primary-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    )
  },
  {
    title: 'Instant Reports',
    desc: 'Preview monthly, quarterly, and annual statements and export clean PDF and CSV files anytime.',
    tone: 'var(--green)',
    soft: 'var(--green-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    )
  },
  {
    title: 'Gemini AI Assistant',
    desc: 'Ask natural questions about your spending, budgets, and goals — powered by Gemini 2.5 Flash on real SQL summaries.',
    tone: 'var(--purple)',
    soft: 'var(--purple-soft)',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
      </svg>
    )
  }
];

const STEPS = [
  { num: '01', title: 'Create your account', desc: 'Sign up with email verification powered by Supabase Auth. Your workspace starts private and clean.' },
  { num: '02', title: 'Log money & limits', desc: 'Set your opening balance, record transactions, define budgets, and fund dedicated savings goals.' },
  { num: '03', title: 'Unlock clarity', desc: 'Watch charts update live, export PDF/CSV statements, and ask Finora AI for grounded insights.' }
];

export function LandingPage() {
  const theme = useFinanceStore((s) => s.preferences.theme);
  const toggleTheme = useFinanceStore((s) => s.toggleTheme);

  return (
    <div className="landing-page">
      {/* Top Navbar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="brand">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="6" fill="#5B8CF0" />
              <path d="M22 8V16C22 19.3137 19.3137 22 16 22H8L22 8Z" fill="#8B6CF0" />
              <circle cx="17" cy="17" r="2.2" fill="#080F1E" />
            </svg>
            <span className="brand-wordmark">finora</span>
          </Link>

          <nav className="landing-links" aria-label="Landing navigation">
            <a href="#features">Features</a>
            <a href="#preview">Preview</a>
            <a href="#how-it-works">How it works</a>
            <a href="#security">Security</a>
          </nav>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="icon-btn"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {theme === 'light' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <line x1="12" y1="2" x2="12" y2="4" />
                  <line x1="12" y1="20" x2="12" y2="22" />
                  <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                  <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                  <line x1="2" y1="12" x2="4" y2="12" />
                  <line x1="20" y1="12" x2="22" y2="12" />
                </svg>
              )}
            </button>
            <Link to="/login" className="btn btn-secondary btn-sm landing-btn-link">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm landing-btn-link">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="landing-container">
        {/* Hero */}
        <section className="landing-hero">
          <span className="chip chip-purple" style={{ padding: '5px 12px', fontSize: 12 }}>
            AI Personal Finance Manager
          </span>
          <h1 className="landing-title">
            Take complete control of your{' '}
            <span className="landing-gradient-text">finances &amp; savings</span>
          </h1>
          <p className="landing-subtitle">
            Track income, expenses, budgets, and savings goals in one crisp banking-grade workspace —
            backed by PostgreSQL security and Gemini 2.5 Flash insights.
          </p>
          <div className="landing-cta-row">
            <Link to="/register" className="btn btn-primary landing-btn-link" style={{ height: 42, padding: '0 22px' }}>
              Create Free Account
            </Link>
            <Link to="/login" className="btn btn-secondary landing-btn-link" style={{ height: 42, padding: '0 22px' }}>
              Sign In
            </Link>
          </div>
          <div className="landing-trust">
            <span>INR, USD &amp; EUR support</span>
            <span className="landing-dot">•</span>
            <span>Row Level Security</span>
            <span className="landing-dot">•</span>
            <span>PDF &amp; CSV exports</span>
          </div>
        </section>

        {/* Dashboard Preview (styled identically to actual Finora UI) */}
        <section id="preview" className="landing-preview-wrap">
          <div className="landing-preview-shell">
            <div className="landing-preview-bar">
              <div className="landing-preview-dots">
                <span style={{ background: '#F04452' }} />
                <span style={{ background: '#F59E0B' }} />
                <span style={{ background: '#10B981' }} />
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                Finora Overview — Illustrative Preview
              </span>
              <span className="chip chip-blue">Mar 2025</span>
            </div>

            <div className="kpi-grid" style={{ marginBottom: 16 }}>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Total Balance</span>
                  <span className="chip chip-green">↑ 12.5%</span>
                </div>
                <div className="kpi-value">₹8,81,100</div>
                <Sparkline values={[42, 49, 54, 62, 68, 79]} color="#1677FF" gradientId="lpBlue" />
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Total Income</span>
                  <span className="chip chip-green">↑ 8.2%</span>
                </div>
                <div className="kpi-value">₹2,95,000</div>
                <Sparkline values={[60, 62, 70, 66, 65, 78]} color="#10B981" gradientId="lpGreen" />
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Total Expenses</span>
                  <span className="chip chip-green">↓ 5.1%</span>
                </div>
                <div className="kpi-value">₹1,52,600</div>
                <Sparkline values={[58, 54, 60, 50, 48, 45]} color="#F04452" gradientId="lpRed" />
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Total Savings</span>
                  <span className="chip chip-purple">↑ 15.3%</span>
                </div>
                <div className="kpi-value">₹8,50,000</div>
                <Sparkline values={[40, 48, 55, 63, 72, 84]} color="#7651F5" gradientId="lpPurple" />
              </div>
            </div>

            <div className="grid-2" style={{ marginBottom: 16 }}>
              <div className="card" style={{ boxShadow: 'none' }}>
                <div className="card-header">
                  <span className="card-title">Income vs Expense</span>
                  <div className="chart-legend">
                    <span><i className="legend-dot" style={{ background: 'var(--green)' }} />Income</span>
                    <span><i className="legend-dot" style={{ background: 'var(--red)' }} />Spending</span>
                  </div>
                </div>
                <svg viewBox="0 0 560 190" style={{ width: '100%', height: 'auto', display: 'block' }} aria-hidden="true">
                  <g stroke="var(--border-subtle)" strokeWidth="1">
                    <line x1="42" y1="22" x2="540" y2="22" />
                    <line x1="42" y1="68" x2="540" y2="68" />
                    <line x1="42" y1="114" x2="540" y2="114" />
                    <line x1="42" y1="160" x2="540" y2="160" />
                  </g>
                  <g fill="var(--text-muted)" fontSize="10.5">
                    <text x="8" y="26">₹3L</text>
                    <text x="8" y="72">₹2L</text>
                    <text x="8" y="118">₹1L</text>
                    <text x="16" y="164">₹0</text>
                    <text x="68" y="182">Oct</text>
                    <text x="158" y="182">Nov</text>
                    <text x="248" y="182">Dec</text>
                    <text x="338" y="182">Jan</text>
                    <text x="428" y="182">Feb</text>
                    <text x="514" y="182">Mar</text>
                  </g>
                  <path d="M74,60 C118,56 140,62 164,58 C198,48 224,36 254,44 C288,52 316,42 344,44 C378,46 408,46 434,44 C468,42 498,34 522,30 L522,160 L74,160 Z" fill="rgba(22,119,255,0.08)" />
                  <path d="M74,60 C118,56 140,62 164,58 C198,48 224,36 254,44 C288,52 316,42 344,44 C378,46 408,46 434,44 C468,42 498,34 522,30" fill="none" stroke="#10B981" strokeWidth="2.2" />
                  <path d="M74,112 C118,108 140,118 164,114 C198,106 224,98 254,106 C288,112 316,108 344,102 C378,100 408,106 434,108 C468,108 498,102 522,98" fill="none" stroke="#F04452" strokeWidth="2.2" />
                  <circle cx="522" cy="30" r="4" fill="#10B981" stroke="var(--bg-card)" strokeWidth="2" />
                  <circle cx="522" cy="98" r="4" fill="#F04452" stroke="var(--bg-card)" strokeWidth="2" />
                </svg>
              </div>

              <div className="card" style={{ boxShadow: 'none' }}>
                <div className="card-header">
                  <span className="card-title">Expense Categories</span>
                  <span className="chip chip-blue">Mar 2025</span>
                </div>
                <div className="donut-layout">
                  <svg width="136" height="136" viewBox="0 0 160 160" style={{ flexShrink: 0, margin: '0 auto' }} aria-hidden="true">
                    <circle cx="80" cy="80" r="58" fill="none" stroke="var(--bg-elevated)" strokeWidth="18" />
                    <circle cx="80" cy="80" r="58" fill="none" stroke="#F04452" strokeWidth="18" strokeDasharray="165 364" strokeDashoffset="0" transform="rotate(-90 80 80)" />
                    <circle cx="80" cy="80" r="58" fill="none" stroke="#5B8CF0" strokeWidth="18" strokeDasharray="105 364" strokeDashoffset="-165" transform="rotate(-90 80 80)" />
                    <circle cx="80" cy="80" r="58" fill="none" stroke="#7651F5" strokeWidth="18" strokeDasharray="94 364" strokeDashoffset="-270" transform="rotate(-90 80 80)" />
                    <text x="80" y="76" textAnchor="middle" fill="var(--text-main)" fontSize="17" fontWeight="700">₹1.5L</text>
                    <text x="80" y="94" textAnchor="middle" fill="var(--text-muted)" fontSize="11">Total</text>
                  </svg>
                  <div className="donut-list">
                    <div className="donut-row">
                      <span className="donut-row-left"><i className="legend-dot" style={{ background: '#F04452' }} />Rent</span>
                      <span className="donut-row-right">₹60,000</span>
                    </div>
                    <div className="donut-row">
                      <span className="donut-row-left"><i className="legend-dot" style={{ background: '#5B8CF0' }} />Food</span>
                      <span className="donut-row-right">₹26,400</span>
                    </div>
                    <div className="donut-row">
                      <span className="donut-row-left"><i className="legend-dot" style={{ background: '#7651F5' }} />Investments</span>
                      <span className="donut-row-right">₹35,000</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="ai-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="nav-icon-tile" style={{ width: 36, height: 36, background: 'var(--purple)', color: '#fff' }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>Grounded AI Insights</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Gemini 2.5 Flash analyzes your actual spending, budgets, and savings goals securely.
                  </div>
                </div>
              </div>
              <Link to="/register" className="btn btn-primary btn-sm landing-btn-link">
                Try Finora AI
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="landing-section">
          <div className="landing-section-head">
            <span className="chip chip-blue">Features</span>
            <h2>Everything you need to manage money clearly</h2>
            <p>Designed around real daily workflows — zero clutter, instant feedback, and dark/light themes.</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card">
                <div
                  className="nav-icon-tile"
                  style={{ width: 38, height: 38, background: f.soft, color: f.tone, marginBottom: 14 }}
                >
                  {f.icon}
                </div>
                <div className="card-title" style={{ marginBottom: 6 }}>{f.title}</div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="landing-section">
          <div className="landing-section-head">
            <span className="chip chip-green">Workflow</span>
            <h2>Get started in under a minute</h2>
          </div>
          <div className="grid-3">
            {STEPS.map((s) => (
              <div key={s.num} className="card">
                <span className="chip chip-blue" style={{ marginBottom: 12 }}>{s.num}</span>
                <div className="card-title" style={{ marginBottom: 6 }}>{s.title}</div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Security */}
        <section id="security" className="landing-section">
          <div className="ai-banner landing-security-box">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span className="chip chip-green">Private by design</span>
                <span style={{ fontSize: 16, fontWeight: 600 }}>Your data stays strictly yours</span>
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', maxWidth: 640 }}>
                Every table and avatar bucket is protected by PostgreSQL Row Level Security (RLS) scoped to your
                authenticated Supabase user ID. AI requests run through an authenticated Edge Function — API keys never
                reach your browser.
              </p>
            </div>
            <Link to="/register" className="btn btn-primary landing-btn-link">
              Create Account
            </Link>
          </div>
        </section>

        {/* Final CTA */}
        <section className="landing-section" style={{ textAlign: 'center' }}>
          <div className="card" style={{ padding: '40px 24px' }}>
            <h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 10 }}>
              Ready to build calmer financial habits?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 22 }}>
              Open your private Finora dashboard in seconds — free to use, responsive on every device.
            </p>
            <div className="landing-cta-row">
              <Link to="/register" className="btn btn-primary landing-btn-link" style={{ height: 42, padding: '0 24px' }}>
                Get Started Free
              </Link>
              <Link to="/login" className="btn btn-secondary landing-btn-link" style={{ height: 42, padding: '0 24px' }}>
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="brand">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="6" fill="#5B8CF0" />
              <path d="M22 8V16C22 19.3137 19.3137 22 16 22H8L22 8Z" fill="#8B6CF0" />
              <circle cx="17" cy="17" r="2.2" fill="#080F1E" />
            </svg>
            <span className="brand-wordmark" style={{ fontSize: 18 }}>finora</span>
          </div>
          <div style={{ display: 'flex', gap: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
            <Link to="/login" style={{ color: 'inherit', textDecoration: 'none' }}>Sign In</Link>
            <Link to="/register" style={{ color: 'inherit', textDecoration: 'none' }}>Create Account</Link>
            <span>Informational insights only</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
