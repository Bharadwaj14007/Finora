import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { computeBudgetUtilization, getAvailableMonths, monthLabel } from '../utils/finance.js';
import { formatMoney } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';
import { MigrationBanner } from './MigrationBanner.jsx';

const NAV_ITEMS = [
  { path: '/', page: 'dashboard', label: 'Dashboard', title: 'Overview' },
  { path: '/transactions', page: 'transactions', label: 'Transactions', title: 'Transactions' },
  { path: '/budgets', page: 'budgets', label: 'Budgets', title: 'Budgets' },
  { path: '/goals', page: 'goals', label: 'Savings Goals', title: 'Savings Goals' },
  { path: '/analytics', page: 'analytics', label: 'Analytics', title: 'Analytics' },
  { path: '/reports', page: 'reports', label: 'Reports', title: 'Reports' }
];

const INTEL_ITEMS = [
  { path: '/ai', page: 'ai', label: 'AI Assistant', title: 'AI Assistant' },
  { path: '/settings', page: 'settings', label: 'Settings', title: 'Settings' }
];

function NavIcon({ page }) {
  switch (page) {
    case 'dashboard':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'transactions':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <circle cx="4" cy="6" r="1" />
          <circle cx="4" cy="12" r="1" />
          <circle cx="4" cy="18" r="1" />
        </svg>
      );
    case 'budgets':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    case 'goals':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" />
        </svg>
      );
    case 'analytics':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case 'reports':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'ai':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
        </svg>
      );
    case 'settings':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    default:
      return null;
  }
}

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // 'date' | 'notif' | 'profile' | null

  const transactions = useFinanceStore((s) => s.transactions);
  const budgets = useFinanceStore((s) => s.budgets);
  const selectedMonth = useFinanceStore((s) => s.selectedMonth);
  const setSelectedMonth = useFinanceStore((s) => s.setSelectedMonth);
  const globalSearch = useFinanceStore((s) => s.globalSearch);
  const setGlobalSearch = useFinanceStore((s) => s.setGlobalSearch);
  const preferences = useFinanceStore((s) => s.preferences);
  const toggleTheme = useFinanceStore((s) => s.toggleTheme);
  const markNotificationsRead = useFinanceStore((s) => s.markNotificationsRead);
  const addToast = useFinanceStore((s) => s.addToast);
  const signOut = useFinanceStore((s) => s.signOut);
  const dataLoading = useFinanceStore((s) => s.dataLoading);
  const dataError = useFinanceStore((s) => s.dataError);
  const loadAllUserData = useFinanceStore((s) => s.loadAllUserData);

  useEffect(() => {
    if (preferences.theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [preferences.theme]);

  useEffect(() => {
    const closeAll = () => setOpenMenu(null);
    document.addEventListener('click', closeAll);
    return () => document.removeEventListener('click', closeAll);
  }, []);

  const allRoutes = [...NAV_ITEMS, ...INTEL_ITEMS];
  const currentMeta = allRoutes.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const months = useMemo(
    () => getAvailableMonths(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const notifications = useMemo(() => {
    const list = [];
    if (preferences.overspendingAlerts || preferences.budgetAlerts) {
      const util = computeBudgetUtilization(budgets, transactions, selectedMonth);
      util.items
        .filter((b) => b.over || b.warning)
        .forEach((b) => {
          list.push({
            id: `budget-${selectedMonth}-${b.id}-${b.pct}`,
            title: b.over ? `${b.name} over budget (${b.pct}%)` : `${b.name} budget at ${b.pct}%`,
            subtitle: b.over
              ? `Overspent by ${formatMoney(b.overspentBy, preferences.currency, { privacy: preferences.privacyMode })}`
              : `${formatMoney(b.remaining, preferences.currency, { privacy: preferences.privacyMode })} remaining this month`,
            to: '/budgets'
          });
        });
    }
    const latestIncome = transactions
      .filter((t) => t.type === 'income')
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
    if (latestIncome) {
      list.push({
        id: `inc-${latestIncome.id}`,
        title: `Income credited`,
        subtitle: `${formatMoney(Number(latestIncome.amount), preferences.currency, { privacy: preferences.privacyMode })} — ${latestIncome.title}`,
        to: '/transactions'
      });
    }
    return list;
  }, [budgets, transactions, selectedMonth, preferences]);

  const unreadIds = notifications
    .map((n) => n.id)
    .filter((id) => !(preferences.readNotificationIds || []).includes(id));

  const go = (path) => {
    navigate(path);
    setMobileOpen(false);
    setOpenMenu(null);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`} id="sidebar">
        <div className="sidebar-header">
          <a
            href="/"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="6" fill="#5B8CF0" />
              <path d="M22 8V16C22 19.3137 19.3137 22 16 22H8L22 8Z" fill="#8B6CF0" />
              <circle cx="17" cy="17" r="2.2" fill="#080F1E" />
            </svg>
            <span className="brand-wordmark">finora</span>
          </a>
          <button
            type="button"
            className="icon-btn collapse-btn"
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed((c) => !c)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }}
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              type="button"
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              data-page={item.page}
              data-tooltip={item.label}
              onClick={() => go(item.path)}
            >
              <span className="nav-icon-tile">
                <NavIcon page={item.page} />
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}

          <div className="nav-section-label">Intelligence</div>

          {INTEL_ITEMS.map((item) => (
            <button
              key={item.path}
              type="button"
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              data-page={item.page}
              data-tooltip={item.label}
              onClick={() => go(item.path)}
            >
              <span className="nav-icon-tile">
                <NavIcon page={item.page} />
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={() => go('/settings')}>
            <Avatar src={preferences.avatarUrl} name={preferences.name} size={36} />
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{preferences.name}</div>
              <div className="sidebar-user-email">{preferences.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileOpen((o) => !o)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <h1 className="page-title">{currentMeta.title}</h1>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
              <input
                type="text"
                className="search-input"
                placeholder="Search transactions..."
                value={globalSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setGlobalSearch(val);
                  if (val.trim() && location.pathname !== '/transactions') {
                    navigate('/transactions');
                  }
                }}
              />
            </div>

            <div className="dropdown-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="date-chip"
                onClick={() => setOpenMenu((m) => (m === 'date' ? null : 'date'))}
                aria-label="Select month"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{monthLabel(selectedMonth)}</span>
              </button>
              <div className={`dropdown-menu ${openMenu === 'date' ? 'open' : ''}`} style={{ width: 200 }}>
                <div className="dropdown-header">
                  <span>Active Month</span>
                </div>
                {months.map((mk) => (
                  <button
                    key={mk}
                    type="button"
                    className={`date-dropdown-item ${mk === selectedMonth ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedMonth(mk);
                      setOpenMenu(null);
                      addToast(`Month: ${monthLabel(mk)}`);
                    }}
                  >
                    <span>{monthLabel(mk)}</span>
                    {mk === selectedMonth && <span style={{ color: 'var(--primary)' }}>●</span>}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="icon-btn"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {preferences.theme === 'light' ? (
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

            <div className="dropdown-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="icon-btn"
                aria-label="Notifications"
                onClick={() => setOpenMenu((m) => (m === 'notif' ? null : 'notif'))}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {unreadIds.length > 0 && <span className="notif-dot" />}
              </button>
              <div className={`dropdown-menu ${openMenu === 'notif' ? 'open' : ''}`}>
                <div className="dropdown-header">
                  <span>Notifications</span>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: 11.5, color: 'var(--primary)' }}
                    onClick={() => {
                      markNotificationsRead(notifications.map((n) => n.id));
                      setOpenMenu(null);
                    }}
                  >
                    Mark read
                  </button>
                </div>
                {notifications.length ? (
                  notifications.map((n) => (
                    <button key={n.id} type="button" className="dropdown-item" onClick={() => go(n.to)}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{n.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.subtitle}</div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div style={{ padding: 12, fontSize: 12.5, color: 'var(--text-muted)' }}>No new alerts.</div>
                )}
              </div>
            </div>

            <div className="dropdown-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="icon-btn"
                style={{ padding: 0, borderRadius: '50%' }}
                aria-label="Profile menu"
                onClick={() => setOpenMenu((m) => (m === 'profile' ? null : 'profile'))}
              >
                <Avatar src={preferences.avatarUrl} name={preferences.name} size={32} />
              </button>
              <div className={`dropdown-menu ${openMenu === 'profile' ? 'open' : ''}`} style={{ width: 200 }}>
                <div className="dropdown-header">
                  <span>{preferences.name}</span>
                </div>
                <button type="button" className="dropdown-item" onClick={() => go('/settings')}>
                  Profile &amp; Settings
                </button>
                <button type="button" className="dropdown-item" onClick={() => go('/reports')}>
                  Export Statements
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  style={{ color: 'var(--red)' }}
                  onClick={async () => {
                    setOpenMenu(null);
                    await signOut();
                    navigate('/login', { replace: true });
                  }}
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="content">
          <div className="page-view active">
            <MigrationBanner />
            {dataError && (
              <div
                className="card"
                style={{
                  marginBottom: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  borderColor: 'rgba(240, 68, 82, 0.35)'
                }}
              >
                <span style={{ color: 'var(--red)', fontSize: 13 }}>{dataError}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAllUserData()}>
                  Retry
                </button>
              </div>
            )}
            {dataLoading && (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
                Syncing with Supabase...
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[
          { path: '/', page: 'dashboard', label: 'Home' },
          { path: '/transactions', page: 'transactions', label: 'Ledger' },
          { path: '/budgets', page: 'budgets', label: 'Budgets' },
          { path: '/ai', page: 'ai', label: 'AI' }
        ].map((item) => (
          <button
            key={item.path}
            type="button"
            className={`mobile-nav-btn ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => go(item.path)}
          >
            <NavIcon page={item.page} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
