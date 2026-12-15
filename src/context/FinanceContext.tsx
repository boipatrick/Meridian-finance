import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { createSampleData } from '../data/sampleData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase';
import {
  Account,
  ActivityLog,
  Budget,
  Category,
  Debt,
  FinanceState,
  Goal,
  Holding,
  InsurancePolicy,
  LifeAspect,
  NavPage,
  Paycheck,
  Receivable,
  RecurringRule,
  ResearchNote,
  Transaction,
  TransactionType,
  UserSettings,
  WatchlistItem,
} from '../types/finance';
import {
  calculateTotals,
  countWorkdays,
  getBudgetSummaryForCycle,
} from '../utils/calculations';
import {
  authenticatePasskey,
  generateRandomSalt,
  getDeviceLabel,
  hashPin,
  registerPasskey,
  verifyPin,
  verifyTotpCode,
} from '../utils/security';

const STORAGE_KEY = 'meridian_finance_state_v2';
const THEME_STORAGE_KEY = 'meridian_theme';
const SESSION_ISSUED_KEY = 'meridian_session_issued_at';

interface TransactionModalState {
  isOpen: boolean;
  defaultType: TransactionType;
  editingTransaction: Transaction | null;
  prefill?: Partial<Omit<Transaction, 'id'>>;
}

interface FinanceContextValue {
  state: FinanceState;
  user: User | null;
  authReady: boolean;
  isOnline: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'offline';
  activeAspect: LifeAspect;
  setActiveAspect: (aspect: LifeAspect) => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  selectedCycleId: string;
  setSelectedCycleId: (cycleId: string) => void;
  activeCycleBounds: { start: string; end: string; unconfirmed: boolean };
  totals: { totalAssets: number; totalDebts: number; netWorth: number };
  budgetAlerts: { categoryName: string; level: '80' | '100'; pct: number }[];
  isLocked: boolean;
  hasLockConfigured: boolean;
  lockApp: () => void;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithTotp: (code: string) => Promise<boolean>;
  unlockWithPasskey: () => Promise<boolean>;
  setupPin: (pin: string) => Promise<void>;
  setupTotp: (secret: string, code: string) => Promise<boolean>;
  disableTotp: () => void;
  enrollPasskey: () => Promise<void>;
  verifyPinForExport: (pin: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  signOutCurrent: () => Promise<void>;
  signOutAllDevices: () => Promise<void>;
  logActivity: (eventType: ActivityLog['eventType'], detail: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  togglePrivacyMask: () => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  txModal: TransactionModalState;
  openAddTransaction: (
    type?: TransactionType,
    prefill?: Partial<Omit<Transaction, 'id'>>
  ) => void;
  openEditTransaction: (tx: Transaction) => void;
  closeTransactionModal: () => void;
  isSmsModalOpen: boolean;
  setIsSmsModalOpen: (open: boolean) => void;
  sharedSmsDraft: string | null;
  setSharedSmsDraft: (draft: string | null) => void;
  isImportModalOpen: boolean;
  setIsImportModalOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  importTransactionsBatch: (txs: Omit<Transaction, 'id'>[]) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  updateAccount: (account: Account) => void;
  deleteAccount: (id: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  upsertBudget: (budget: Omit<Budget, 'id'> & { id?: string }) => void;
  addDebt: (debt: Omit<Debt, 'id'>) => Debt;
  updateDebt: (debt: Debt) => void;
  deleteDebt: (id: string) => void;
  addReceivable: (rec: Omit<Receivable, 'id'>) => void;
  updateReceivable: (rec: Receivable) => void;
  deleteReceivable: (id: string) => void;
  addGoal: (goal: Omit<Goal, 'id'>) => void;
  updateGoal: (goal: Goal) => void;
  deleteGoal: (id: string) => void;
  addHolding: (holding: Omit<Holding, 'id'>) => void;
  updateHolding: (holding: Holding) => void;
  deleteHolding: (id: string) => void;
  addWatchlistItem: (item: Omit<WatchlistItem, 'id'>) => WatchlistItem;
  updateWatchlistItem: (item: WatchlistItem) => void;
  deleteWatchlistItem: (id: string) => void;
  addResearchNote: (note: Omit<ResearchNote, 'id'>) => ResearchNote;
  updateResearchNote: (note: ResearchNote) => void;
  deleteResearchNote: (id: string) => void;
  toggleInvestmentStepperStep: (stepId: string) => void;
  markPaycheckReceived: (paycheckId: string, payDate?: string, accountId?: string) => void;
  markPaycheckExpected: (paycheckId: string) => void;
  updatePaycheck: (paycheck: Paycheck) => void;
  updateCycleDates: (start: string, end: string, unconfirmed: boolean) => void;
  addRecurring: (rule: Omit<RecurringRule, 'id'>) => void;
  updateRecurring: (rule: RecurringRule) => void;
  deleteRecurring: (id: string) => void;
  triggerRecurringNow: (rule: RecurringRule) => void;
  addInsurance: (policy: Omit<InsurancePolicy, 'id'>) => void;
  updateInsurance: (policy: InsurancePolicy) => void;
  deleteInsurance: (id: string) => void;
  resetAllData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function loadInitialState(): FinanceState {
  const sample = createSampleData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FinanceState>;
      if (parsed && parsed.settings && Array.isArray(parsed.accounts)) {
        const mergedSettings: UserSettings = {
          ...sample.settings,
          ...parsed.settings,
          inactivityLockMinutes: parsed.settings.inactivityLockMinutes ?? 1,
          lockOnBackground: parsed.settings.lockOnBackground ?? false,
        };

        // One-time migration for Patrick's 10 Dec 2026 Fuliza (184/500) & 3 M-Pesa spends
        if (!parsed.settings.fulizaDec10Applied) {
          const existingAccounts = parsed.accounts.map((a) =>
            a.id === 'acc-mpesa' && !a.balanceSet && a.balance === 0
              ? { ...a, balance: 0, balanceSet: true }
              : a
          );

          const existingDebts = Array.isArray(parsed.debts) ? [...parsed.debts] : [...sample.debts];
          const fulizaSample = sample.debts.find((d) => d.id === 'debt-fuliza');
          if (fulizaSample && !existingDebts.some((d) => d.id === 'debt-fuliza' || d.debtType === 'Fuliza')) {
            existingDebts.push(fulizaSample);
          }

          const existingTxs = Array.isArray(parsed.transactions) ? [...parsed.transactions] : [];
          const existingCodes = new Set(
            existingTxs.map((t) => t.mpesaCode?.toUpperCase()).filter(Boolean)
          );
          const existingIds = new Set(existingTxs.map((t) => t.id));
          const toAdd = sample.transactions.filter(
            (st) =>
              !existingIds.has(st.id) &&
              !(st.mpesaCode && existingCodes.has(st.mpesaCode.toUpperCase()))
          );

          return {
            ...sample,
            ...parsed,
            settings: {
              ...mergedSettings,
              investmentStepperSteps: Array.isArray(mergedSettings.investmentStepperSteps)
                ? mergedSettings.investmentStepperSteps
                : [],
              fulizaDec10Applied: true,
            },
            accounts: existingAccounts,
            debts: existingDebts,
            transactions: [...toAdd, ...existingTxs],
            watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : sample.watchlist,
            researchNotes: Array.isArray(parsed.researchNotes)
              ? parsed.researchNotes
              : sample.researchNotes,
          };
        }

        return {
          ...sample,
          ...parsed,
          settings: {
            ...mergedSettings,
            investmentStepperSteps: Array.isArray(mergedSettings.investmentStepperSteps)
              ? mergedSettings.investmentStepperSteps
              : [],
          },
          watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : sample.watchlist,
          researchNotes: Array.isArray(parsed.researchNotes)
            ? parsed.researchNotes
            : sample.researchNotes,
        };
      }
    }
  } catch {
    // Fallback to sample
  }
  return sample;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function applyTransactionEffects(
  accounts: Account[],
  debts: Debt[],
  receivables: Receivable[],
  tx: Omit<Transaction, 'id'>,
  direction: 1 | -1
): { accounts: Account[]; debts: Debt[]; receivables: Receivable[] } {
  const autoRepaid = tx.autoFulizaRepaid || 0;

  const nextAccounts = accounts.map((acc) => {
    let delta = 0;
    if (tx.type === 'expense' && acc.id === tx.accountId) {
      // Expenses funded by Fuliza/debt facility leave M-Pesa balance unchanged (e.g. KSh 0.00)
      delta = tx.fundedByDebtId ? 0 : -tx.amount;
    } else if (tx.type === 'income' && acc.id === tx.accountId) {
      delta = tx.amount - autoRepaid;
    } else if (tx.type === 'transfer') {
      if (acc.id === tx.accountId) delta = -tx.amount;
      if (tx.toAccountId && acc.id === tx.toAccountId) {
        delta = tx.amount - autoRepaid;
      }
    }
    if (delta === 0) return acc;
    return {
      ...acc,
      balance: Math.round((acc.balance + delta * direction) * 100) / 100,
      balanceSet: true,
    };
  });

  const nextDebts = debts.map((debt) => {
    let debtDelta = 0;
    if (tx.type === 'expense' && tx.fundedByDebtId && debt.id === tx.fundedByDebtId) {
      debtDelta += tx.amount * direction;
    }
    if (tx.type === 'income' && tx.borrowedDebtId && debt.id === tx.borrowedDebtId) {
      debtDelta += tx.amount * direction;
    }
    if (tx.type === 'transfer' && tx.toDebtId && debt.id === tx.toDebtId) {
      debtDelta -= tx.amount * direction;
    }
    if (autoRepaid > 0 && tx.autoFulizaDebtId && debt.id === tx.autoFulizaDebtId) {
      debtDelta -= autoRepaid * direction;
    }
    if (debtDelta === 0) return debt;
    return {
      ...debt,
      balance: Math.max(0, Math.round((debt.balance + debtDelta) * 100) / 100),
    };
  });

  const nextReceivables = receivables.map((rec) => {
    if (tx.type === 'income' && tx.fromReceivableId && rec.id === tx.fromReceivableId) {
      const nextAmt = Math.max(
        0,
        Math.round((rec.amount - tx.amount * direction) * 100) / 100
      );
      return {
        ...rec,
        amount: nextAmt,
        status: nextAmt <= 0.01 ? ('settled' as const) : ('pending' as const),
      };
    }
    return rec;
  });

  return { accounts: nextAccounts, debts: nextDebts, receivables: nextReceivables };
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FinanceState>(loadInitialState);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'offline'>('local');

  const [activeAspect, setActiveAspect] = useState<LifeAspect>('overview');
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [selectedCycleId, setSelectedCycleId] = useState<string>(
    () => loadInitialState().settings.currentCycleId || '2026-12'
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [sharedSmsDraft, setSharedSmsDraft] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [txModal, setTxModal] = useState<TransactionModalState>({
    isOpen: false,
    defaultType: 'expense',
    editingTransaction: null,
  });

  const hasLockConfigured = Boolean(
    state.settings.pinHash || state.settings.totpEnabled || state.settings.webauthnCredentialId
  );
  const [isLocked, setIsLocked] = useState(false);

  // Capture Android PWA Web Share Target parameters (?share-sms=1&title=...&text=...&url=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (
      params.has('share-sms') ||
      params.has('text') ||
      params.has('title') ||
      params.has('url')
    ) {
      const combined = [
        params.get('title'),
        params.get('text'),
        params.get('url'),
      ]
        .map((s) => (s || '').trim())
        .filter(Boolean)
        .join('\n');

      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${window.location.hash}`
      );
      if (combined) {
        setSharedSmsDraft(combined);
      }
    }
  }, []);

  // Automatically switch to Finance and open Paste SMS modal with shared text once app is unlocked
  useEffect(() => {
    if (sharedSmsDraft && !isLocked) {
      setActiveAspect('finance');
      setIsSmsModalOpen(true);
    }
  }, [sharedSmsDraft, isLocked]);
  const sessionIssuedAtRef = useRef<number>(
    Number(sessionStorage.getItem(SESSION_ISSUED_KEY) || Date.now())
  );

  // Sync theme with <html> and localStorage
  useEffect(() => {
    const isDark = state.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.settings.theme);
    } catch {
      // Ignore
    }
  }, [state.settings.theme]);

  // Persist locally so offline reloads always preserve state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Test Firestore connectivity at boot
  useEffect(() => {
    testConnection();
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        const now = Date.now();
        sessionIssuedAtRef.current = now;
        sessionStorage.setItem(SESSION_ISSUED_KEY, String(now));
      } else {
        setSyncStatus('local');
      }
    });
    return unsub;
  }, []);

  // Helper to write a single doc to Firestore when signed in
  const writeDocToCloud = useCallback(
    async (colPath: string, docId: string, data: Record<string, unknown>, op = OperationType.WRITE) => {
      if (!user || !user.emailVerified) return;
      try {
        const ref = doc(db, 'users', user.uid, colPath, docId);
        await setDoc(
          ref,
          stripUndefined({
            ...data,
            uid: user.uid,
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, op, `users/${user.uid}/${colPath}/${docId}`);
      }
    },
    [user]
  );

  const deleteDocFromCloud = useCallback(
    async (colPath: string, docId: string) => {
      if (!user || !user.emailVerified) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, colPath, docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/${colPath}/${docId}`);
      }
    },
    [user]
  );

  const saveSettingsToCloud = useCallback(
    async (nextSettings: UserSettings) => {
      if (!user || !user.emailVerified) return;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'private', 'settings'),
          stripUndefined({
            ...nextSettings,
            uid: user.uid,
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/settings`);
      }
    },
    [user]
  );

  // Initial Cloud Seed & Live Sync when authenticated
  const seededUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const uid = user.uid;
    let unsubs: (() => void)[] = [];
    let cancelled = false;

    const bootstrapAndListen = async () => {
      setSyncStatus(isOnline ? 'syncing' : 'offline');
      const userRef = doc(db, 'users', uid);

      try {
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists() && seededUidRef.current !== uid) {
          seededUidRef.current = uid;
          await setDoc(userRef, {
            uid,
            displayName: 'Patrick',
            email: user.email || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const batch = writeBatch(db);
          batch.set(
            doc(db, 'users', uid, 'private', 'settings'),
            stripUndefined({ ...state.settings, uid, updatedAt: serverTimestamp() })
          );

          const colMap: [string, { id: string }[]][] = [
            ['accounts', state.accounts],
            ['categories', state.categories],
            ['transactions', state.transactions],
            ['budgets', state.budgets],
            ['debts', state.debts],
            ['receivables', state.receivables],
            ['goals', state.goals],
            ['holdings', state.holdings],
            ['watchlist', state.watchlist],
            ['researchNotes', state.researchNotes],
            ['paychecks', state.paychecks],
            ['recurring', state.recurring],
            ['insurance', state.insurance],
          ];

          for (const [colName, items] of colMap) {
            for (const item of items) {
              batch.set(
                doc(db, 'users', uid, colName, item.id),
                stripUndefined({ ...item, uid, updatedAt: serverTimestamp() })
              );
            }
          }
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }

      if (cancelled) return;

      // Subscribe to private settings
      unsubs.push(
        onSnapshot(
          doc(db, 'users', uid, 'private', 'settings'),
          (snap) => {
            if (!snap.exists()) return;
            const data = snap.data() as UserSettings & { revokedBefore?: number };
            if (
              data.revokedBefore &&
              data.revokedBefore > sessionIssuedAtRef.current
            ) {
              signOut(auth);
              setIsLocked(true);
              return;
            }
            setState((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                theme: data.theme ?? prev.settings.theme,
                privacyMasked: data.privacyMasked ?? prev.settings.privacyMasked,
                kraPinMasked: data.kraPinMasked ?? '',
                taxReliefInsurance: data.taxReliefInsurance ?? 0,
                taxReliefPension: data.taxReliefPension ?? 0,
                emergencyTargetOverride: data.emergencyTargetOverride,
                mpesaResearchNotes: data.mpesaResearchNotes ?? '',
                currentCycleStart: data.currentCycleStart ?? prev.settings.currentCycleStart,
                currentCycleEnd: data.currentCycleEnd ?? prev.settings.currentCycleEnd,
                cycleEndUnconfirmed: data.cycleEndUnconfirmed ?? prev.settings.cycleEndUnconfirmed,
                cycleEndOptions: data.cycleEndOptions ?? prev.settings.cycleEndOptions,
                pinHash: data.pinHash,
                pinSalt: data.pinSalt,
                totpEnabled: Boolean(data.totpEnabled),
                totpSecret: data.totpSecret,
                webauthnCredentialId: data.webauthnCredentialId,
                revokedBefore: data.revokedBefore,
                inactivityLockMinutes:
                  data.inactivityLockMinutes ?? prev.settings.inactivityLockMinutes ?? 1,
                lockOnBackground:
                  data.lockOnBackground ?? prev.settings.lockOnBackground ?? false,
                fulizaDec10Applied:
                  data.fulizaDec10Applied ?? prev.settings.fulizaDec10Applied,
                investmentStepperSteps: Array.isArray(data.investmentStepperSteps)
                  ? data.investmentStepperSteps
                  : prev.settings.investmentStepperSteps ?? [],
                fridayAutoBudgetEnabled:
                  data.fridayAutoBudgetEnabled ?? prev.settings.fridayAutoBudgetEnabled ?? true,
                fridayAutoInsightsEnabled:
                  data.fridayAutoInsightsEnabled ?? prev.settings.fridayAutoInsightsEnabled ?? true,
              },
            }));
            setSyncStatus(navigator.onLine ? 'synced' : 'offline');
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/private/settings`)
        )
      );

      const subscribeCollection = <K extends keyof FinanceState>(
        colName: string,
        stateKey: K,
        maxLimit = 200,
        orderField?: string
      ) => {
        const q = orderField
          ? query(
              collection(db, 'users', uid, colName),
              orderBy(orderField, 'desc'),
              limit(maxLimit)
            )
          : query(collection(db, 'users', uid, colName), limit(maxLimit));
        unsubs.push(
          onSnapshot(
            q,
            (snap) => {
              const items = snap.docs.map((d) => {
                const raw = d.data() as Record<string, unknown>;
                const clean: Record<string, unknown> = { id: d.id };
                for (const [k, v] of Object.entries(raw)) {
                  if (k === 'uid' || k === 'updatedAt') continue;
                  if (k === 'createdAt' && v instanceof Timestamp) {
                    clean.timestamp = v.toDate().toISOString();
                  } else {
                    clean[k] = v;
                  }
                }
                return clean;
              });
              setState((prev) => ({
                ...prev,
                [stateKey]: items as unknown as FinanceState[K],
              }));
              setSyncStatus(navigator.onLine ? 'synced' : 'offline');
            },
            (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/${colName}`)
          )
        );
      };

      subscribeCollection('accounts', 'accounts', 50);
      subscribeCollection('categories', 'categories', 100);
      subscribeCollection('transactions', 'transactions', 3000, 'date');
      subscribeCollection('budgets', 'budgets', 300);
      subscribeCollection('debts', 'debts', 50);
      subscribeCollection('receivables', 'receivables', 50);
      subscribeCollection('goals', 'goals', 50);
      subscribeCollection('holdings', 'holdings', 150);
      subscribeCollection('watchlist', 'watchlist', 80);
      subscribeCollection('researchNotes', 'researchNotes', 150);
      subscribeCollection('paychecks', 'paychecks', 60);
      subscribeCollection('recurring', 'recurring', 60);
      subscribeCollection('insurance', 'insurance', 40);

      // Activity logs ordered by newest
      const logsQ = query(
        collection(db, 'users', uid, 'activityLogs'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      unsubs.push(
        onSnapshot(
          logsQ,
          (snap) => {
            const logs: ActivityLog[] = snap.docs.map((d) => {
              const raw = d.data();
              const ts =
                raw.createdAt instanceof Timestamp
                  ? raw.createdAt.toDate().toISOString()
                  : new Date().toISOString();
              return {
                id: d.id,
                eventType: raw.eventType,
                detail: raw.detail,
                deviceLabel: raw.deviceLabel,
                timestamp: ts,
              };
            });
            setState((prev) => ({ ...prev, activityLogs: logs }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/activityLogs`)
        )
      );
    };

    bootstrapAndListen();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, user?.emailVerified]);

  const logActivity = useCallback(
    (eventType: ActivityLog['eventType'], detail: string) => {
      const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const entry: ActivityLog = {
        id,
        eventType,
        detail: detail.slice(0, 200),
        deviceLabel: getDeviceLabel(),
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        activityLogs: [entry, ...prev.activityLogs].slice(0, 50),
      }));

      if (user && user.emailVerified) {
        setDoc(doc(db, 'users', user.uid, 'activityLogs', id), {
          uid: user.uid,
          eventType: entry.eventType,
          detail: entry.detail,
          deviceLabel: entry.deviceLabel,
          createdAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${user.uid}/activityLogs/${id}`
          )
        );
      }
    },
    [user]
  );

  // Inactivity & optional background lock
  useEffect(() => {
    if (!hasLockConfigured || isLocked) return;

    const minutes = state.settings.inactivityLockMinutes ?? 1;
    const lockOnBackground = state.settings.lockOnBackground ?? false;

    let timer: number | undefined;
    const scheduleTimer = () => {
      if (minutes <= 0) return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIsLocked(true);
        logActivity('lock', `Locked after ${minutes} min of inactivity`);
      }, minutes * 60 * 1000);
    };

    scheduleTimer();

    const onVisibility = () => {
      if (lockOnBackground && document.visibilityState === 'hidden') {
        setIsLocked(true);
        logActivity('lock', 'Locked when app moved to background');
      }
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    if (minutes > 0) {
      events.forEach((ev) => window.addEventListener(ev, scheduleTimer, { passive: true }));
    }
    if (lockOnBackground) {
      document.addEventListener('visibilitychange', onVisibility);
    }

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, scheduleTimer));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    hasLockConfigured,
    isLocked,
    state.settings.inactivityLockMinutes,
    state.settings.lockOnBackground,
    logActivity,
  ]);

  const lockApp = () => {
    setIsLocked(true);
    logActivity('lock', 'Manually locked Meridian');
  };

  const unlockWithPin = async (pin: string): Promise<boolean> => {
    if (!state.settings.pinHash || !state.settings.pinSalt) return false;
    const ok = await verifyPin(pin, state.settings.pinHash, state.settings.pinSalt);
    if (ok) {
      setIsLocked(false);
      logActivity('unlock', 'Unlocked with PIN');
    }
    return ok;
  };

  const unlockWithTotp = async (code: string): Promise<boolean> => {
    if (!state.settings.totpEnabled || !state.settings.totpSecret) return false;
    const ok = await verifyTotpCode(state.settings.totpSecret, code);
    if (ok) {
      setIsLocked(false);
      logActivity('unlock', 'Unlocked with Authenticator app');
    }
    return ok;
  };

  const unlockWithPasskey = async (): Promise<boolean> => {
    if (!state.settings.webauthnCredentialId) return false;
    const ok = await authenticatePasskey(state.settings.webauthnCredentialId);
    if (ok) {
      setIsLocked(false);
      logActivity('unlock', 'Unlocked with Passkey / Biometrics');
    }
    return ok;
  };

  const setupPin = async (pin: string) => {
    const salt = generateRandomSalt();
    const hash = await hashPin(pin, salt);
    const nextSettings: UserSettings = {
      ...state.settings,
      pinHash: hash,
      pinSalt: salt,
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    await saveSettingsToCloud(nextSettings);
    logActivity('pin_change', 'Updated app PIN lock');
  };

  const setupTotp = async (secret: string, code: string): Promise<boolean> => {
    const valid = await verifyTotpCode(secret, code);
    if (!valid) return false;
    const nextSettings: UserSettings = {
      ...state.settings,
      totpEnabled: true,
      totpSecret: secret,
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    await saveSettingsToCloud(nextSettings);
    logActivity('pin_change', 'Enabled Authenticator app 2FA');
    return true;
  };

  const disableTotp = () => {
    const nextSettings: UserSettings = {
      ...state.settings,
      totpEnabled: false,
      totpSecret: undefined,
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    saveSettingsToCloud(nextSettings);
  };

  const enrollPasskey = async () => {
    const credId = await registerPasskey('Patrick');
    const nextSettings: UserSettings = {
      ...state.settings,
      webauthnCredentialId: credId,
    };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    await saveSettingsToCloud(nextSettings);
    logActivity('pin_change', 'Registered Passkey / Biometrics');
  };

  const verifyPinForExport = async (pin: string): Promise<boolean> => {
    if (!state.settings.pinHash || !state.settings.pinSalt) return true;
    return verifyPin(pin, state.settings.pinHash, state.settings.pinSalt);
  };

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user) {
      logActivity('sign_in', `Signed in as ${result.user.email || 'Patrick'}`);
    }
  };

  const signOutCurrent = async () => {
    await signOut(auth);
  };

  const signOutAllDevices = async () => {
    const revokedBefore = Date.now();
    const nextSettings: UserSettings = { ...state.settings, revokedBefore };
    setState((prev) => ({ ...prev, settings: nextSettings }));
    await saveSettingsToCloud(nextSettings);
    logActivity('sign_out_all', 'Signed out all devices');
    if (user) {
      await signOut(auth);
    }
  };

  const updateSettings = (partial: Partial<UserSettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...partial };
      saveSettingsToCloud(nextSettings);
      return { ...prev, settings: nextSettings };
    });
  };

  const toggleTheme = () => {
    updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const setTheme = (theme: 'light' | 'dark') => {
    updateSettings({ theme });
  };

  const togglePrivacyMask = () => {
    updateSettings({ privacyMasked: !state.settings.privacyMasked });
  };

  // Derived active cycle bounds
  const activeCycleBounds = useMemo(() => {
    const pay = state.paychecks.find((p) => p.cycleId === selectedCycleId);
    if (pay && pay.cycleStart) {
      return {
        start: pay.cycleStart,
        end: pay.cycleEnd || state.settings.currentCycleEnd,
        unconfirmed: Boolean(pay.cycleEndUnconfirmed),
      };
    }
    return {
      start: state.settings.currentCycleStart,
      end: state.settings.currentCycleEnd,
      unconfirmed: state.settings.cycleEndUnconfirmed,
    };
  }, [state.paychecks, state.settings, selectedCycleId]);

  const totals = useMemo(
    () => calculateTotals(state.accounts, state.debts),
    [state.accounts, state.debts]
  );

  // Budget 80% / 100% alerts
  const budgetAlerts = useMemo(() => {
    const summary = getBudgetSummaryForCycle(
      state.categories,
      state.budgets,
      state.transactions,
      selectedCycleId,
      activeCycleBounds.start,
      activeCycleBounds.end
    );
    const alerts: { categoryName: string; level: '80' | '100'; pct: number }[] = [];
    for (const row of summary) {
      if (row.planned <= 0) continue;
      if (row.isOver) {
        alerts.push({
          categoryName: row.category.name,
          level: '100',
          pct: Math.round(row.rawPct),
        });
      } else if (row.isWarning) {
        alerts.push({
          categoryName: row.category.name,
          level: '80',
          pct: Math.round(row.rawPct),
        });
      }
    }
    return alerts;
  }, [state.categories, state.budgets, state.transactions, selectedCycleId, activeCycleBounds]);

  // Modal controls
  const openAddTransaction = (
    type: TransactionType = 'expense',
    prefill?: Partial<Omit<Transaction, 'id'>>
  ) => {
    setTxModal({
      isOpen: true,
      defaultType: type,
      editingTransaction: null,
      prefill,
    });
  };

  const openEditTransaction = (tx: Transaction) => {
    setTxModal({
      isOpen: true,
      defaultType: tx.type,
      editingTransaction: tx,
      prefill: undefined,
    });
  };

  const closeTransactionModal = () => {
    setTxModal((prev) => ({
      ...prev,
      isOpen: false,
      editingTransaction: null,
      prefill: undefined,
    }));
  };

  const addTransaction = (txData: Omit<Transaction, 'id'>) => {
    const mainId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setState((prev) => {
      let mainTx: Transaction = { ...txData, id: mainId };

      // If money arrives into M-Pesa wallet while Fuliza has an active balance, auto-repay Fuliza first
      const targetAccId =
        mainTx.type === 'income'
          ? mainTx.accountId
          : mainTx.type === 'transfer'
          ? mainTx.toAccountId
          : undefined;
      const targetAcc = targetAccId
        ? prev.accounts.find((a) => a.id === targetAccId)
        : undefined;
      if (
        targetAcc?.type === 'mpesa_wallet' &&
        !mainTx.autoFulizaRepaid &&
        !mainTx.skipAutoFulizaSweep &&
        mainTx.borrowedDebtId !== prev.debts.find((d) => d.debtType === 'Fuliza')?.id
      ) {
        const fuliza = prev.debts.find(
          (d) => d.debtType === 'Fuliza' && d.balance > 0
        );
        if (fuliza) {
          const repaid = Math.round(Math.min(fuliza.balance, mainTx.amount) * 100) / 100;
          if (repaid > 0) {
            mainTx = {
              ...mainTx,
              autoFulizaRepaid: repaid,
              autoFulizaDebtId: fuliza.id,
            };
          }
        }
      }

      const created: Transaction[] = [mainTx];

      // Automatically create linked fee expense in "Bank & mobile charges"
      if (txData.feeAmount && txData.feeAmount > 0 && !txData.isFeeEntry) {
        const feeTx: Transaction = {
          id: `tx-fee-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: txData.date,
          amount: Math.round(txData.feeAmount * 100) / 100,
          type: 'expense',
          accountId: txData.accountId,
          fundedByDebtId: txData.fundedByDebtId,
          categoryId: 'cat-charges',
          paymentMethod: txData.paymentMethod,
          mpesaCode: txData.mpesaCode ? `${txData.mpesaCode}-FEE` : undefined,
          linkedParentTxId: mainId,
          isFeeEntry: true,
          note: `Transaction fee · ${txData.note}`,
        };
        created.push(feeTx);
      }

      let accounts = prev.accounts;
      let debts = prev.debts;
      let receivables = prev.receivables;
      for (const tx of created) {
        const res = applyTransactionEffects(accounts, debts, receivables, tx, 1);
        accounts = res.accounts;
        debts = res.debts;
        receivables = res.receivables;
      }
      accounts.forEach((a) => writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>));
      debts.forEach((d) => writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>));
      receivables.forEach((r) => {
        const prevRec = prev.receivables.find((pr) => pr.id === r.id);
        if (prevRec?.amount !== r.amount || prevRec?.status !== r.status) {
          writeDocToCloud('receivables', r.id, r as unknown as Record<string, unknown>);
        }
      });
      created.forEach((t) => writeDocToCloud('transactions', t.id, t as unknown as Record<string, unknown>));

      return {
        ...prev,
        accounts,
        debts,
        receivables,
        transactions: [...created, ...prev.transactions],
      };
    });
  };

  const importTransactionsBatch = (txs: Omit<Transaction, 'id'>[]) => {
    if (txs.length === 0) return;
    const baseTime = Date.now();

    setState((prev) => {
      let accounts = prev.accounts;
      let debts = prev.debts;
      let receivables = prev.receivables;
      const allCreated: Transaction[] = [];

      txs.forEach((txData, idx) => {
        const mainId = `tx-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        let mainTx: Transaction = { ...txData, id: mainId };

        const targetAccId =
          mainTx.type === 'income'
            ? mainTx.accountId
            : mainTx.type === 'transfer'
            ? mainTx.toAccountId
            : undefined;
        const targetAcc = targetAccId
          ? accounts.find((a) => a.id === targetAccId)
          : undefined;
        if (
          targetAcc?.type === 'mpesa_wallet' &&
          !mainTx.autoFulizaRepaid &&
          !mainTx.skipAutoFulizaSweep &&
          mainTx.borrowedDebtId !== debts.find((d) => d.debtType === 'Fuliza')?.id
        ) {
          const fuliza = debts.find(
            (d) => d.debtType === 'Fuliza' && d.balance > 0
          );
          if (fuliza) {
            const repaid = Math.round(Math.min(fuliza.balance, mainTx.amount) * 100) / 100;
            if (repaid > 0) {
              mainTx = {
                ...mainTx,
                autoFulizaRepaid: repaid,
                autoFulizaDebtId: fuliza.id,
              };
            }
          }
        }

        const entryGroup: Transaction[] = [mainTx];

        if (txData.feeAmount && txData.feeAmount > 0 && !txData.isFeeEntry) {
          const feeTx: Transaction = {
            id: `tx-fee-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            date: txData.date,
            amount: Math.round(txData.feeAmount * 100) / 100,
            type: 'expense',
            accountId: txData.accountId,
            fundedByDebtId: txData.fundedByDebtId,
            categoryId: 'cat-charges',
            paymentMethod: txData.paymentMethod,
            mpesaCode: txData.mpesaCode ? `${txData.mpesaCode}-FEE` : undefined,
            linkedParentTxId: mainId,
            isFeeEntry: true,
            note: `Transaction fee · ${txData.note}`,
          };
          entryGroup.push(feeTx);
        }

        for (const tx of entryGroup) {
          const res = applyTransactionEffects(accounts, debts, receivables, tx, 1);
          accounts = res.accounts;
          debts = res.debts;
          receivables = res.receivables;
          allCreated.push(tx);
        }
      });

      accounts.forEach((a) => {
        const prevAcc = prev.accounts.find((pa) => pa.id === a.id);
        if (prevAcc?.balance !== a.balance || prevAcc?.balanceSet !== a.balanceSet) {
          writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>);
        }
      });
      debts.forEach((d) => {
        const prevDebt = prev.debts.find((pd) => pd.id === d.id);
        if (prevDebt?.balance !== d.balance) {
          writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>);
        }
      });
      receivables.forEach((r) => {
        const prevRec = prev.receivables.find((pr) => pr.id === r.id);
        if (prevRec?.amount !== r.amount || prevRec?.status !== r.status) {
          writeDocToCloud('receivables', r.id, r as unknown as Record<string, unknown>);
        }
      });
      allCreated.forEach((t) =>
        writeDocToCloud('transactions', t.id, t as unknown as Record<string, unknown>)
      );

      return {
        ...prev,
        accounts,
        debts,
        receivables,
        transactions: [...allCreated, ...prev.transactions],
      };
    });
  };

  const updateTransaction = (updatedTx: Transaction) => {
    setState((prev) => {
      const oldTx = prev.transactions.find((t) => t.id === updatedTx.id);
      if (!oldTx) return prev;
      const rev = applyTransactionEffects(prev.accounts, prev.debts, prev.receivables, oldTx, -1);
      const next = applyTransactionEffects(rev.accounts, rev.debts, rev.receivables, updatedTx, 1);

      next.accounts.forEach((a) => writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>));
      next.debts.forEach((d) => writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>));
      next.receivables.forEach((r) => {
        const prevRec = prev.receivables.find((pr) => pr.id === r.id);
        if (prevRec?.amount !== r.amount || prevRec?.status !== r.status) {
          writeDocToCloud('receivables', r.id, r as unknown as Record<string, unknown>);
        }
      });
      writeDocToCloud('transactions', updatedTx.id, updatedTx as unknown as Record<string, unknown>);

      return {
        ...prev,
        accounts: next.accounts,
        debts: next.debts,
        receivables: next.receivables,
        transactions: prev.transactions.map((t) => (t.id === updatedTx.id ? updatedTx : t)),
      };
    });
  };

  const deleteTransaction = (id: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      if (!target) return prev;
      const linkedFee = prev.transactions.filter((t) => t.linkedParentTxId === id);
      const toRemove = [target, ...linkedFee];

      let accounts = prev.accounts;
      let debts = prev.debts;
      let receivables = prev.receivables;
      for (const tx of toRemove) {
        const res = applyTransactionEffects(accounts, debts, receivables, tx, -1);
        accounts = res.accounts;
        debts = res.debts;
        receivables = res.receivables;
        deleteDocFromCloud('transactions', tx.id);
      }
      accounts.forEach((a) => writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>));
      debts.forEach((d) => writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>));
      receivables.forEach((r) => {
        const prevRec = prev.receivables.find((pr) => pr.id === r.id);
        if (prevRec?.amount !== r.amount || prevRec?.status !== r.status) {
          writeDocToCloud('receivables', r.id, r as unknown as Record<string, unknown>);
        }
      });

      const removeIds = new Set(toRemove.map((t) => t.id));
      return {
        ...prev,
        accounts,
        debts,
        receivables,
        transactions: prev.transactions.filter((t) => !removeIds.has(t.id)),
      };
    });
  };

  const addAccount = (data: Omit<Account, 'id'>) => {
    const acc: Account = { ...data, id: `acc-${Date.now()}` };
    setState((prev) => ({ ...prev, accounts: [...prev.accounts, acc] }));
    writeDocToCloud('accounts', acc.id, acc as unknown as Record<string, unknown>);
  };

  const updateAccount = (acc: Account) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === acc.id ? acc : a)),
    }));
    writeDocToCloud('accounts', acc.id, acc as unknown as Record<string, unknown>);
  };

  const deleteAccount = (id: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.filter((a) => a.id !== id),
    }));
    deleteDocFromCloud('accounts', id);
  };

  const addCategory = (data: Omit<Category, 'id'>) => {
    const cat: Category = { ...data, id: `cat-${Date.now()}` };
    setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    writeDocToCloud('categories', cat.id, cat as unknown as Record<string, unknown>);
  };

  const upsertBudget = (budgetData: Omit<Budget, 'id'> & { id?: string }) => {
    setState((prev) => {
      const existing = prev.budgets.find(
        (b) =>
          (budgetData.id && b.id === budgetData.id) ||
          (b.categoryId === budgetData.categoryId && b.cycleId === budgetData.cycleId)
      );
      const id = existing?.id || budgetData.id || `bud-${budgetData.categoryId}-${budgetData.cycleId}`;
      const nextBudget: Budget = { ...budgetData, id };
      writeDocToCloud('budgets', id, nextBudget as unknown as Record<string, unknown>);
      const nextBudgets = existing
        ? prev.budgets.map((b) => (b.id === id ? nextBudget : b))
        : [...prev.budgets, nextBudget];
      return { ...prev, budgets: nextBudgets };
    });
  };

  const addDebt = (data: Omit<Debt, 'id'>): Debt => {
    const debt: Debt = { ...data, id: `debt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` };
    setState((prev) => ({ ...prev, debts: [...prev.debts, debt] }));
    writeDocToCloud('debts', debt.id, debt as unknown as Record<string, unknown>);
    return debt;
  };

  const updateDebt = (debt: Debt) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === debt.id ? debt : d)),
    }));
    writeDocToCloud('debts', debt.id, debt as unknown as Record<string, unknown>);
  };

  const deleteDebt = (id: string) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.filter((d) => d.id !== id),
    }));
    deleteDocFromCloud('debts', id);
  };

  const addReceivable = (data: Omit<Receivable, 'id'>) => {
    const rec: Receivable = { ...data, id: `rec-${Date.now()}` };
    setState((prev) => ({ ...prev, receivables: [...prev.receivables, rec] }));
    writeDocToCloud('receivables', rec.id, rec as unknown as Record<string, unknown>);
  };

  const updateReceivable = (rec: Receivable) => {
    setState((prev) => ({
      ...prev,
      receivables: prev.receivables.map((r) => (r.id === rec.id ? rec : r)),
    }));
    writeDocToCloud('receivables', rec.id, rec as unknown as Record<string, unknown>);
  };

  const deleteReceivable = (id: string) => {
    setState((prev) => ({
      ...prev,
      receivables: prev.receivables.filter((r) => r.id !== id),
    }));
    deleteDocFromCloud('receivables', id);
  };

  const addGoal = (data: Omit<Goal, 'id'>) => {
    const goal: Goal = { ...data, id: `goal-${Date.now()}` };
    setState((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
    writeDocToCloud('goals', goal.id, goal as unknown as Record<string, unknown>);
  };

  const updateGoal = (goal: Goal) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goal.id ? goal : g)),
    }));
    writeDocToCloud('goals', goal.id, goal as unknown as Record<string, unknown>);
  };

  const deleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
    deleteDocFromCloud('goals', id);
  };

  const addHolding = (data: Omit<Holding, 'id'>) => {
    const holding: Holding = { ...data, id: `hold-${Date.now()}` };
    setState((prev) => ({ ...prev, holdings: [...prev.holdings, holding] }));
    writeDocToCloud('holdings', holding.id, holding as unknown as Record<string, unknown>);
  };

  const updateHolding = (holding: Holding) => {
    setState((prev) => ({
      ...prev,
      holdings: prev.holdings.map((h) => (h.id === holding.id ? holding : h)),
    }));
    writeDocToCloud('holdings', holding.id, holding as unknown as Record<string, unknown>);
  };

  const deleteHolding = (id: string) => {
    setState((prev) => ({
      ...prev,
      holdings: prev.holdings.filter((h) => h.id !== id),
    }));
    deleteDocFromCloud('holdings', id);
  };

  const addWatchlistItem = (data: Omit<WatchlistItem, 'id'>): WatchlistItem => {
    const item: WatchlistItem = {
      ...data,
      providerName: data.providerName.slice(0, 120),
      source: data.source ? data.source.slice(0, 160) : undefined,
      minimumDeposit: data.minimumDeposit ? data.minimumDeposit.slice(0, 80) : undefined,
      fees: data.fees ? data.fees.slice(0, 120) : undefined,
      questions: data.questions.slice(0, 20),
      id: `watch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({ ...prev, watchlist: [item, ...prev.watchlist] }));
    writeDocToCloud('watchlist', item.id, item as unknown as Record<string, unknown>);
    return item;
  };

  const updateWatchlistItem = (item: WatchlistItem) => {
    const clean: WatchlistItem = {
      ...item,
      providerName: item.providerName.slice(0, 120),
      source: item.source ? item.source.slice(0, 160) : undefined,
      minimumDeposit: item.minimumDeposit ? item.minimumDeposit.slice(0, 80) : undefined,
      fees: item.fees ? item.fees.slice(0, 120) : undefined,
      questions: item.questions.slice(0, 20),
    };
    setState((prev) => ({
      ...prev,
      watchlist: prev.watchlist.map((w) => (w.id === clean.id ? clean : w)),
    }));
    writeDocToCloud('watchlist', clean.id, clean as unknown as Record<string, unknown>);
  };

  const deleteWatchlistItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      watchlist: prev.watchlist.filter((w) => w.id !== id),
    }));
    deleteDocFromCloud('watchlist', id);
  };

  const addResearchNote = (data: Omit<ResearchNote, 'id'>): ResearchNote => {
    const note: ResearchNote = {
      ...data,
      title: data.title.slice(0, 140),
      sourceUrl: data.sourceUrl ? data.sourceUrl.slice(0, 300) : undefined,
      tags: data.tags.slice(0, 10).map((t) => t.slice(0, 40)),
      body: data.body.slice(0, 4000),
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({ ...prev, researchNotes: [note, ...prev.researchNotes] }));
    writeDocToCloud('researchNotes', note.id, note as unknown as Record<string, unknown>);
    return note;
  };

  const updateResearchNote = (note: ResearchNote) => {
    const clean: ResearchNote = {
      ...note,
      title: note.title.slice(0, 140),
      sourceUrl: note.sourceUrl ? note.sourceUrl.slice(0, 300) : undefined,
      tags: note.tags.slice(0, 10).map((t) => t.slice(0, 40)),
      body: note.body.slice(0, 4000),
    };
    setState((prev) => ({
      ...prev,
      researchNotes: prev.researchNotes.map((n) => (n.id === clean.id ? clean : n)),
    }));
    writeDocToCloud('researchNotes', clean.id, clean as unknown as Record<string, unknown>);
  };

  const deleteResearchNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      researchNotes: prev.researchNotes.filter((n) => n.id !== id),
    }));
    deleteDocFromCloud('researchNotes', id);
  };

  const toggleInvestmentStepperStep = (stepId: string) => {
    setState((prev) => {
      const current = prev.settings.investmentStepperSteps || [];
      const exists = current.includes(stepId);
      const nextSteps = exists
        ? current.filter((s) => s !== stepId)
        : [...current, stepId].slice(0, 4);
      const nextSettings: UserSettings = {
        ...prev.settings,
        investmentStepperSteps: nextSteps,
      };
      saveSettingsToCloud(nextSettings);
      return { ...prev, settings: nextSettings };
    });
  };

  const markPaycheckReceived = (
    paycheckId: string,
    payDate?: string,
    accountId?: string
  ) => {
    setState((prev) => {
      const target = prev.paychecks.find((p) => p.id === paycheckId);
      if (!target || target.status === 'received') return prev;

      const destAccId = accountId || target.destinationAccountId;
      const effectiveDate = payDate || new Date().toISOString().slice(0, 10);

      const updatedPaycheck: Paycheck = {
        ...target,
        status: 'received',
        payDate: effectiveDate,
        destinationAccountId: destAccId,
      };

      let salaryTx: Transaction = {
        id: `tx-sal-${Date.now()}`,
        date: effectiveDate,
        amount: target.netPay,
        type: 'income',
        accountId: destAccId,
        categoryId: 'cat-salary',
        paymentMethod: 'Paybill',
        note: `${target.label} (Net Pay)`,
      };

      const destAcc = prev.accounts.find((a) => a.id === destAccId);
      if (destAcc?.type === 'mpesa_wallet') {
        const fuliza = prev.debts.find(
          (d) => d.debtType === 'Fuliza' && d.balance > 0
        );
        if (fuliza) {
          const repaid = Math.round(Math.min(fuliza.balance, salaryTx.amount) * 100) / 100;
          if (repaid > 0) {
            salaryTx = {
              ...salaryTx,
              autoFulizaRepaid: repaid,
              autoFulizaDebtId: fuliza.id,
            };
          }
        }
      }

      const effects = applyTransactionEffects(
        prev.accounts,
        prev.debts,
        prev.receivables,
        salaryTx,
        1
      );

      effects.accounts.forEach((a) =>
        writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>)
      );
      effects.debts.forEach((d) =>
        writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>)
      );
      writeDocToCloud('paychecks', updatedPaycheck.id, updatedPaycheck as unknown as Record<string, unknown>);
      writeDocToCloud('transactions', salaryTx.id, salaryTx as unknown as Record<string, unknown>);

      return {
        ...prev,
        accounts: effects.accounts,
        debts: effects.debts,
        paychecks: prev.paychecks.map((p) =>
          p.id === paycheckId ? updatedPaycheck : p
        ),
        transactions: [salaryTx, ...prev.transactions],
      };
    });
  };

  const markPaycheckExpected = (paycheckId: string) => {
    setState((prev) => {
      const target = prev.paychecks.find((p) => p.id === paycheckId);
      if (!target || target.status !== 'received') return prev;

      const updatedPaycheck: Paycheck = {
        ...target,
        status: 'expected',
        payDate: '',
      };

      const expectedNote = `${target.label} (Net Pay)`;
      const matchingTx =
        prev.transactions.find(
          (t) =>
            t.id.startsWith('tx-sal-') &&
            t.type === 'income' &&
            t.categoryId === 'cat-salary' &&
            t.note === expectedNote &&
            (!target.payDate || t.date === target.payDate) &&
            t.accountId === target.destinationAccountId
        ) ||
        prev.transactions.find(
          (t) =>
            t.id.startsWith('tx-sal-') &&
            t.type === 'income' &&
            t.categoryId === 'cat-salary' &&
            t.note === expectedNote
        ) ||
        prev.transactions.find(
          (t) =>
            t.type === 'income' &&
            t.categoryId === 'cat-salary' &&
            t.note === expectedNote &&
            Math.abs(t.amount - target.netPay) < 0.01
        );

      let nextAccounts = prev.accounts;
      let nextDebts = prev.debts;
      let nextTransactions = prev.transactions;

      if (matchingTx) {
        const effects = applyTransactionEffects(
          prev.accounts,
          prev.debts,
          prev.receivables,
          matchingTx,
          -1
        );
        nextAccounts = effects.accounts;
        nextDebts = effects.debts;
        nextTransactions = prev.transactions.filter((t) => t.id !== matchingTx.id);

        deleteDocFromCloud('transactions', matchingTx.id);
        nextAccounts.forEach((a) => {
          const prevAcc = prev.accounts.find((pa) => pa.id === a.id);
          if (
            prevAcc?.balance !== a.balance ||
            prevAcc?.balanceSet !== a.balanceSet
          ) {
            writeDocToCloud('accounts', a.id, a as unknown as Record<string, unknown>);
          }
        });
        nextDebts.forEach((d) => {
          const prevDebt = prev.debts.find((pd) => pd.id === d.id);
          if (prevDebt?.balance !== d.balance) {
            writeDocToCloud('debts', d.id, d as unknown as Record<string, unknown>);
          }
        });
      }

      writeDocToCloud(
        'paychecks',
        updatedPaycheck.id,
        updatedPaycheck as unknown as Record<string, unknown>
      );

      return {
        ...prev,
        accounts: nextAccounts,
        debts: nextDebts,
        paychecks: prev.paychecks.map((p) =>
          p.id === paycheckId ? updatedPaycheck : p
        ),
        transactions: nextTransactions,
      };
    });
  };

  const updatePaycheck = (paycheck: Paycheck) => {
    setState((prev) => ({
      ...prev,
      paychecks: prev.paychecks.map((p) => (p.id === paycheck.id ? paycheck : p)),
    }));
    writeDocToCloud('paychecks', paycheck.id, paycheck as unknown as Record<string, unknown>);
  };

  const updateCycleDates = (start: string, end: string, unconfirmed: boolean) => {
    setState((prev) => {
      const nextSettings: UserSettings = {
        ...prev.settings,
        currentCycleStart: start,
        currentCycleEnd: end,
        cycleEndUnconfirmed: unconfirmed,
      };
      saveSettingsToCloud(nextSettings);

      const workdays = countWorkdays(start, end);
      const nextBudgets = prev.budgets.map((b) => {
        if (b.cycleId === selectedCycleId && b.cadence === 'daily_workday') {
          const updated = {
            ...b,
            workdaysCount: workdays,
            plannedAmount: Math.round((b.dailyAmount ?? 200) * workdays * 100) / 100,
          };
          writeDocToCloud('budgets', updated.id, updated as unknown as Record<string, unknown>);
          return updated;
        }
        return b;
      });

      const nextPaychecks = prev.paychecks.map((p) => {
        if (p.cycleId === selectedCycleId) {
          const updated = {
            ...p,
            cycleStart: start,
            cycleEnd: end,
            cycleEndUnconfirmed: unconfirmed,
          };
          writeDocToCloud('paychecks', updated.id, updated as unknown as Record<string, unknown>);
          return updated;
        }
        return p;
      });

      return {
        ...prev,
        settings: nextSettings,
        budgets: nextBudgets,
        paychecks: nextPaychecks,
      };
    });
  };

  const addRecurring = (data: Omit<RecurringRule, 'id'>) => {
    const rule: RecurringRule = { ...data, id: `rec-rule-${Date.now()}` };
    setState((prev) => ({ ...prev, recurring: [...prev.recurring, rule] }));
    writeDocToCloud('recurring', rule.id, rule as unknown as Record<string, unknown>);
  };

  const updateRecurring = (rule: RecurringRule) => {
    setState((prev) => ({
      ...prev,
      recurring: prev.recurring.map((r) => (r.id === rule.id ? rule : r)),
    }));
    writeDocToCloud('recurring', rule.id, rule as unknown as Record<string, unknown>);
  };

  const deleteRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurring: prev.recurring.filter((r) => r.id !== id),
    }));
    deleteDocFromCloud('recurring', id);
  };

  const triggerRecurringNow = (rule: RecurringRule) => {
    addTransaction({
      date: new Date().toISOString().slice(0, 10),
      amount: rule.amount,
      type: rule.type,
      accountId: rule.accountId,
      categoryId: rule.categoryId,
      paymentMethod: rule.paymentMethod,
      note: rule.name,
    });
  };

  const addInsurance = (data: Omit<InsurancePolicy, 'id'>) => {
    const pol: InsurancePolicy = { ...data, id: `ins-${Date.now()}` };
    setState((prev) => ({ ...prev, insurance: [...prev.insurance, pol] }));
    writeDocToCloud('insurance', pol.id, pol as unknown as Record<string, unknown>);
  };

  const updateInsurance = (pol: InsurancePolicy) => {
    setState((prev) => ({
      ...prev,
      insurance: prev.insurance.map((i) => (i.id === pol.id ? pol : i)),
    }));
    writeDocToCloud('insurance', pol.id, pol as unknown as Record<string, unknown>);
  };

  const deleteInsurance = (id: string) => {
    setState((prev) => ({
      ...prev,
      insurance: prev.insurance.filter((i) => i.id !== id),
    }));
    deleteDocFromCloud('insurance', id);
  };

  const resetAllData = () => {
    const fresh = createSampleData();
    setState(fresh);
    setSelectedCycleId(fresh.settings.currentCycleId);
    if (user && user.emailVerified) {
      seededUidRef.current = null;
      saveSettingsToCloud(fresh.settings);
    }
  };

  return (
    <FinanceContext.Provider
      value={{
        state,
        user,
        authReady,
        isOnline,
        syncStatus,
        activeAspect,
        setActiveAspect,
        activePage,
        setActivePage,
        selectedCycleId,
        setSelectedCycleId,
        activeCycleBounds,
        totals,
        budgetAlerts,
        isLocked,
        hasLockConfigured,
        lockApp,
        unlockWithPin,
        unlockWithTotp,
        unlockWithPasskey,
        setupPin,
        setupTotp,
        disableTotp,
        enrollPasskey,
        verifyPinForExport,
        signInWithGoogle,
        signOutCurrent,
        signOutAllDevices,
        logActivity,
        theme: state.settings.theme,
        toggleTheme,
        setTheme,
        togglePrivacyMask,
        updateSettings,
        txModal,
        openAddTransaction,
        openEditTransaction,
        closeTransactionModal,
        isSmsModalOpen,
        setIsSmsModalOpen,
        sharedSmsDraft,
        setSharedSmsDraft,
        isImportModalOpen,
        setIsImportModalOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        addTransaction,
        importTransactionsBatch,
        updateTransaction,
        deleteTransaction,
        addAccount,
        updateAccount,
        deleteAccount,
        addCategory,
        upsertBudget,
        addDebt,
        updateDebt,
        deleteDebt,
        addReceivable,
        updateReceivable,
        deleteReceivable,
        addGoal,
        updateGoal,
        deleteGoal,
        addHolding,
        updateHolding,
        deleteHolding,
        addWatchlistItem,
        updateWatchlistItem,
        deleteWatchlistItem,
        addResearchNote,
        updateResearchNote,
        deleteResearchNote,
        toggleInvestmentStepperStep,
        markPaycheckReceived,
        markPaycheckExpected,
        updatePaycheck,
        updateCycleDates,
        addRecurring,
        updateRecurring,
        deleteRecurring,
        triggerRecurringNow,
        addInsurance,
        updateInsurance,
        deleteInsurance,
        resetAllData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within a FinanceProvider');
  return ctx;
}
