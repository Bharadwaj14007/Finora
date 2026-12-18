import { create } from 'zustand';
import { getFriendlyError, isSupabaseConfigured } from '../lib/supabase.js';
import * as authService from '../services/authService.js';
import * as profileService from '../services/profileService.js';
import * as txService from '../services/transactionService.js';
import * as budgetService from '../services/budgetService.js';
import * as savingsService from '../services/savingsService.js';
import * as aiService from '../services/aiService.js';
import { detectLocalData, migrateLocalDataToSupabase } from '../services/migrationService.js';
import { enrichGoalsWithContributions, monthKey } from '../utils/finance.js';

function currentMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

const DEFAULT_PREFERENCES = {
  name: 'User',
  email: '',
  avatarUrl: null,
  currency: 'INR',
  theme: 'dark',
  overspendingAlerts: true,
  budgetAlerts: true,
  twoFactorAuth: true,
  privacyMode: false,
  readNotificationIds: [],
  localMigrationCompletedAt: null
};

export const useFinanceStore = create((set, get) => ({
  // Auth state
  user: null,
  session: null,
  authLoading: true,
  isConfigured: isSupabaseConfigured,

  // Data state (authoritative from Supabase)
  dataLoading: false,
  dataLoaded: false,
  dataError: null,
  transactions: [],
  budgets: [],
  rawGoals: [],
  goals: [],
  contributions: [],
  initialBalance: 0,
  preferences: { ...DEFAULT_PREFERENCES },
  chatSessions: [],
  activeChatId: null,
  aiSending: false,

  // LocalStorage migration state
  localMigrationCandidate: null,
  migrating: false,

  // UI state
  selectedMonth: currentMonthStr(),
  analyticsRange: '3M',
  globalSearch: '',
  toasts: [],

  addToast: (message, tone = 'default') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },

  setGlobalSearch: (value) => set({ globalSearch: value }),
  setSelectedMonth: (month) => {
    if (/^\d{4}-\d{2}$/.test(month)) set({ selectedMonth: month });
  },
  setAnalyticsRange: (range) => set({ analyticsRange: range }),

  // Auth lifecycle
  initializeAuth: () => {
    if (!isSupabaseConfigured) {
      set({ authLoading: false });
      return () => {};
    }

    let active = true;

    authService
      .getCurrentSession()
      .then((session) => {
        if (!active) return;
        set({ session, user: session?.user || null, authLoading: false });
        if (session?.user) {
          get().loadAllUserData(session.user);
        }
      })
      .catch(() => {
        if (!active) return;
        set({ session: null, user: null, authLoading: false });
      });

    const subscription = authService.onAuthStateChange((event, session) => {
      if (!active) return;
      const prevUserId = get().user?.id;
      const nextUser = session?.user || null;
      set({ session, user: nextUser, authLoading: false });

      if (!nextUser) {
        get().clearUserState();
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || nextUser.id !== prevUserId) {
        if (nextUser.id !== prevUserId || !get().dataLoaded) {
          get().loadAllUserData(nextUser);
        }
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  },

  clearUserState: () => {
    set({
      dataLoading: false,
      dataLoaded: false,
      dataError: null,
      transactions: [],
      budgets: [],
      rawGoals: [],
      goals: [],
      contributions: [],
      initialBalance: 0,
      preferences: { ...DEFAULT_PREFERENCES },
      chatSessions: [],
      activeChatId: null,
      localMigrationCandidate: null,
      globalSearch: ''
    });
  },

  loadAllUserData: async (userObj) => {
    const user = userObj || get().user;
    if (!user) return;
    set({ dataLoading: true, dataError: null });

    try {
      const [profileData, transactions, budgets, savingsData, chatSessions] = await Promise.all([
        profileService.fetchProfileAndPreferences(user),
        txService.fetchTransactions(),
        budgetService.fetchBudgets(),
        savingsService.fetchSavingsData(),
        aiService.fetchChatSessions()
      ]);

      const { profile, preferences: dbPrefs } = profileData;
      const notifPrefs = dbPrefs?.notification_preferences || {};
      const goals = enrichGoalsWithContributions(savingsData.goals, savingsData.contributions);

      const latestTxMonth = transactions[0]?.date ? monthKey(transactions[0].date) : '';
      const selectedMonth = latestTxMonth || currentMonthStr();

      const localCandidate =
        !dbPrefs?.local_migration_completed_at ? detectLocalData() : null;

      set({
        dataLoading: false,
        dataLoaded: true,
        dataError: null,
        transactions,
        budgets,
        rawGoals: savingsData.goals,
        goals,
        contributions: savingsData.contributions,
        initialBalance: Number(dbPrefs?.initial_balance || 0),
        selectedMonth,
        preferences: {
          name: profile?.full_name || (user.email || 'User').split('@')[0],
          email: profile?.email || user.email || '',
          avatarUrl: profile?.avatar_url || null,
          currency: dbPrefs?.currency || 'INR',
          theme: dbPrefs?.theme || 'dark',
          overspendingAlerts: notifPrefs.overspendingAlerts ?? true,
          budgetAlerts: notifPrefs.budgetAlerts ?? true,
          twoFactorAuth: notifPrefs.twoFactorAuth ?? true,
          privacyMode: notifPrefs.privacyMode ?? false,
          readNotificationIds: Array.isArray(notifPrefs.readNotificationIds)
            ? notifPrefs.readNotificationIds
            : [],
          localMigrationCompletedAt: dbPrefs?.local_migration_completed_at || null
        },
        chatSessions,
        activeChatId: chatSessions[0]?.id || null,
        localMigrationCandidate: localCandidate
      });
    } catch (err) {
      const message = getFriendlyError(err, 'Failed to load your financial data.');
      set({ dataLoading: false, dataError: message });
      get().addToast(message, 'error');
    }
  },

  // Safe one-time LocalStorage migration
  runLocalMigration: async () => {
    const { user, localMigrationCandidate, selectedMonth } = get();
    if (!user || !localMigrationCandidate) return;
    set({ migrating: true });
    try {
      const result = await migrateLocalDataToSupabase(
        user.id,
        localMigrationCandidate,
        selectedMonth
      );
      set({ localMigrationCandidate: null, migrating: false });
      get().addToast(
        `Migrated ${result.transactions} transactions, ${result.budgets} budgets, and ${result.goals} goals.`
      );
      await get().loadAllUserData(user);
    } catch (err) {
      set({ migrating: false });
      get().addToast(getFriendlyError(err, 'Migration failed. Your local data was kept safe.'), 'error');
    }
  },

  dismissLocalMigration: async () => {
    const user = get().user;
    set({ localMigrationCandidate: null });
    if (!user) return;
    try {
      await profileService.updatePreferences(user.id, {
        localMigrationCompletedAt: new Date().toISOString()
      });
    } catch {
      /* non-fatal */
    }
  },

  // Auth actions
  signOut: async () => {
    try {
      await authService.signOut();
      get().clearUserState();
      get().addToast('Signed out');
    } catch (err) {
      get().addToast(getFriendlyError(err), 'error');
    }
  },

  // Transactions CRUD
  addTransaction: async (payload) => {
    const user = get().user;
    if (!user) return false;
    try {
      const created = await txService.createTransaction(user.id, payload);
      set((s) => ({
        transactions: [created, ...s.transactions].sort(
          (a, b) => String(b.date || '').localeCompare(String(a.date || ''))
        ),
        selectedMonth: monthKey(created.date) || s.selectedMonth
      }));
      get().addToast('Transaction added');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to add transaction.'), 'error');
      return false;
    }
  },

  updateTransaction: async (id, payload) => {
    try {
      const updated = await txService.updateTransaction(id, payload);
      set((s) => ({
        transactions: s.transactions.map((t) => (t.id === id ? updated : t))
      }));
      get().addToast('Transaction updated');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to update transaction.'), 'error');
      return false;
    }
  },

  deleteTransaction: async (id) => {
    try {
      await txService.deleteTransaction(id);
      set((s) => ({
        transactions: s.transactions.filter((t) => t.id !== id)
      }));
      get().addToast('Transaction removed');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to delete transaction.'), 'error');
      return false;
    }
  },

  // Budgets CRUD
  addBudget: async (payload) => {
    const user = get().user;
    if (!user) return false;
    try {
      const created = await budgetService.createBudget(user.id, payload);
      set((s) => ({ budgets: [created, ...s.budgets] }));
      get().addToast('Budget created');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to create budget.'), 'error');
      return false;
    }
  },

  updateBudget: async (id, payload) => {
    try {
      const updated = await budgetService.updateBudget(id, payload);
      set((s) => ({
        budgets: s.budgets.map((b) => (b.id === id ? updated : b))
      }));
      get().addToast('Budget updated');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to update budget.'), 'error');
      return false;
    }
  },

  deleteBudget: async (id) => {
    try {
      await budgetService.deleteBudget(id);
      set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) }));
      get().addToast('Budget deleted');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to delete budget.'), 'error');
      return false;
    }
  },

  // Savings Goals & Contributions CRUD
  addGoal: async (payload) => {
    const user = get().user;
    if (!user) return false;
    try {
      const created = await savingsService.createGoal(user.id, payload);
      set((s) => {
        const rawGoals = [created, ...s.rawGoals];
        return { rawGoals, goals: enrichGoalsWithContributions(rawGoals, s.contributions) };
      });
      get().addToast('Savings goal created');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to create savings goal.'), 'error');
      return false;
    }
  },

  updateGoal: async (id, payload) => {
    try {
      const updated = await savingsService.updateGoal(id, payload);
      set((s) => {
        const rawGoals = s.rawGoals.map((g) => (g.id === id ? updated : g));
        return { rawGoals, goals: enrichGoalsWithContributions(rawGoals, s.contributions) };
      });
      get().addToast('Savings goal updated');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to update savings goal.'), 'error');
      return false;
    }
  },

  deleteGoal: async (id) => {
    try {
      await savingsService.deleteGoal(id);
      set((s) => {
        const rawGoals = s.rawGoals.filter((g) => g.id !== id);
        const contributions = s.contributions.filter((c) => c.goalId !== id);
        return {
          rawGoals,
          contributions,
          goals: enrichGoalsWithContributions(rawGoals, contributions)
        };
      });
      get().addToast('Savings goal deleted');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to delete savings goal.'), 'error');
      return false;
    }
  },

  contributeGoal: async (goalId, amount, date, note) => {
    const user = get().user;
    if (!user) return false;
    try {
      const created = await savingsService.createContribution(user.id, {
        goalId,
        amount,
        date,
        note
      });
      set((s) => {
        const contributions = [created, ...s.contributions];
        return {
          contributions,
          goals: enrichGoalsWithContributions(s.rawGoals, contributions)
        };
      });
      get().addToast('Contribution saved');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to add contribution.'), 'error');
      return false;
    }
  },

  deleteContribution: async (id) => {
    try {
      await savingsService.deleteContribution(id);
      set((s) => {
        const contributions = s.contributions.filter((c) => c.id !== id);
        return {
          contributions,
          goals: enrichGoalsWithContributions(s.rawGoals, contributions)
        };
      });
      get().addToast('Contribution removed');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to delete contribution.'), 'error');
      return false;
    }
  },

  // Profile & Preferences
  uploadAvatar: async (file) => {
    const user = get().user;
    if (!user) return false;
    try {
      const avatarUrl = await profileService.uploadAvatar(user.id, file);
      set((s) => ({ preferences: { ...s.preferences, avatarUrl } }));
      get().addToast('Avatar updated');
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to upload avatar.'), 'error');
      return false;
    }
  },

  saveProfileAndBalance: async ({ name, email, initialBalance }) => {
    const user = get().user;
    if (!user) return false;
    try {
      const prevEmail = get().preferences.email;
      const [profile, prefs] = await Promise.all([
        profileService.updateProfile(user.id, { fullName: name, email }),
        profileService.updatePreferences(user.id, { initialBalance })
      ]);
      let emailNote = '';
      if (email.trim() && email.trim().toLowerCase() !== String(prevEmail || '').toLowerCase()) {
        try {
          await authService.updateLoginEmail(email.trim());
          emailNote = ' (confirmation sent for login email change)';
        } catch (emailErr) {
          get().addToast(getFriendlyError(emailErr, 'Display email saved, but login email update failed.'), 'error');
        }
      }
      set((s) => ({
        initialBalance: Number(prefs.initial_balance || 0),
        preferences: {
          ...s.preferences,
          name: profile.full_name,
          email: profile.email
        }
      }));
      get().addToast(`Profile & opening balance saved${emailNote}`);
      return true;
    } catch (err) {
      get().addToast(getFriendlyError(err, 'Failed to save profile.'), 'error');
      return false;
    }
  },

  updatePreferences: async (patch) => {
    const user = get().user;
    const prevPrefs = get().preferences;
    const nextPrefs = { ...prevPrefs, ...patch };
    set({ preferences: nextPrefs });

    if (!user) return;
    try {
      await profileService.updatePreferences(user.id, {
        currency: nextPrefs.currency,
        theme: nextPrefs.theme,
        notificationPreferences: {
          overspendingAlerts: nextPrefs.overspendingAlerts,
          budgetAlerts: nextPrefs.budgetAlerts,
          twoFactorAuth: nextPrefs.twoFactorAuth,
          privacyMode: nextPrefs.privacyMode,
          readNotificationIds: nextPrefs.readNotificationIds
        }
      });
    } catch (err) {
      set({ preferences: prevPrefs });
      get().addToast(getFriendlyError(err, 'Failed to save preference.'), 'error');
    }
  },

  toggleTheme: () => {
    const next = get().preferences.theme === 'light' ? 'dark' : 'light';
    get().updatePreferences({ theme: next });
  },

  markNotificationsRead: (ids) => {
    const merged = Array.from(new Set([...(get().preferences.readNotificationIds || []), ...ids]));
    get().updatePreferences({ readNotificationIds: merged });
    get().addToast('All notifications marked read');
  },

  // AI Assistant (Gemini via Supabase Edge Function + ai_chat_history)
  createChatSession: () => {
    const id = crypto.randomUUID();
    const session = { id, title: 'New conversation', messages: [], isDraft: true };
    set((s) => ({
      chatSessions: [session, ...s.chatSessions.filter((c) => !c.isDraft)],
      activeChatId: id
    }));
  },

  setActiveChat: (id) => set({ activeChatId: id }),

  deleteChatSession: async (id) => {
    const target = get().chatSessions.find((c) => c.id === id);
    if (target && !target.isDraft) {
      try {
        await aiService.deleteChatSession(id);
      } catch (err) {
        get().addToast(getFriendlyError(err, 'Failed to delete conversation.'), 'error');
        return;
      }
    }
    set((s) => {
      const remaining = s.chatSessions.filter((c) => c.id !== id);
      return {
        chatSessions: remaining,
        activeChatId: s.activeChatId === id ? remaining[0]?.id || null : s.activeChatId
      };
    });
    get().addToast('Conversation deleted');
  },

  clearChatMessages: async (id) => {
    const target = get().chatSessions.find((c) => c.id === id);
    if (!target) return;
    if (!target.isDraft) {
      try {
        await aiService.deleteChatSession(id);
      } catch (err) {
        get().addToast(getFriendlyError(err, 'Failed to clear conversation.'), 'error');
        return;
      }
    }
    set((s) => ({
      chatSessions: s.chatSessions.map((c) =>
        c.id === id ? { ...c, messages: [], isDraft: true } : c
      )
    }));
    get().addToast('Conversation cleared');
  },

  renameChatSession: async (id, newTitle) => {
    const cleaned = String(newTitle || '').trim().slice(0, 64);
    if (!cleaned) return false;
    const target = get().chatSessions.find((c) => c.id === id);
    if (!target) return false;
    if (!target.isDraft) {
      try {
        await aiService.renameChatSession(id, cleaned);
      } catch (err) {
        get().addToast(getFriendlyError(err, 'Failed to rename conversation.'), 'error');
        return false;
      }
    }
    set((s) => ({
      chatSessions: s.chatSessions.map((c) =>
        c.id === id ? { ...c, title: cleaned } : c
      )
    }));
    get().addToast('Conversation renamed');
    return true;
  },

  sendChatMessage: async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const state = get();
    let active = state.chatSessions.find((c) => c.id === state.activeChatId);
    const sessionId = active?.id || crypto.randomUUID();
    const sessionTitle =
      active && active.title && active.title !== 'New conversation'
        ? active.title
        : trimmed.slice(0, 48);

    const tempUserId = 'pending-u-' + Date.now();
    set((s) => {
      const exists = s.chatSessions.some((c) => c.id === sessionId);
      const userMsg = { id: tempUserId, role: 'user', text: trimmed };
      const updated = exists
        ? s.chatSessions.map((c) =>
            c.id === sessionId
              ? { ...c, title: sessionTitle, isDraft: false, messages: [...c.messages, userMsg] }
              : c
          )
        : [{ id: sessionId, title: sessionTitle, messages: [userMsg] }, ...s.chatSessions];
      return { chatSessions: updated, activeChatId: sessionId, aiSending: true };
    });

    try {
      const resp = await aiService.askAssistant({
        message: trimmed,
        sessionId,
        sessionTitle,
        selectedMonth: state.selectedMonth
      });

      const assistantMsg = {
        id: 'a-' + Date.now(),
        role: 'assistant',
        text: resp.reply,
        model: resp.model
      };

      set((s) => ({
        aiSending: false,
        chatSessions: s.chatSessions.map((c) =>
          c.id === sessionId
            ? { ...c, title: resp.sessionTitle || sessionTitle, messages: [...c.messages, assistantMsg] }
            : c
        )
      }));
    } catch (err) {
      const msg = getFriendlyError(err, 'Unable to reach Finora AI.');
      set((s) => ({
        aiSending: false,
        chatSessions: s.chatSessions.map((c) =>
          c.id === sessionId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  { id: 'err-' + Date.now(), role: 'assistant', text: msg, isError: true }
                ]
              }
            : c
        )
      }));
      get().addToast(msg, 'error');
    }
  }
}));
