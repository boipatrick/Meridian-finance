import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CalendarClock,
  ClipboardPaste,
  Plus,
  Repeat,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { SalaryIncomeSection } from '../components/SalaryIncomeSection';
import { SparklineChart } from '../components/SparklineChart';
import { SpendingChart } from '../components/SpendingChart';
import { useFinance } from '../context/FinanceContext';
import {
  calculateCycleCashFlow,
  formatDisplayDate,
  getBudgetSummaryForCycle,
  getCycleRangeHistory,
  getResolvedGoalTarget,
  maskCurrency,
} from '../utils/calculations';

export function DashboardPage() {
  const {
    state,
    selectedCycleId,
    setSelectedCycleId,
    activeCycleBounds,
    totals,
    budgetAlerts,
    openAddTransaction,
    openEditTransaction,
    setIsSmsModalOpen,
    setActivePage,
    markPaycheckReceived,
    markPaycheckExpected,
    updateCycleDates,
    updatePaycheck,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;

  const cycleCashFlow = calculateCycleCashFlow(
    state.transactions,
    activeCycleBounds.start,
    activeCycleBounds.end
  );

  const budgetSummary = getBudgetSummaryForCycle(
    state.categories,
    state.budgets,
    state.transactions,
    selectedCycleId,
    activeCycleBounds.start,
    activeCycleBounds.end
  ).filter((b) => b.planned > 0 || b.spent > 0);

  const cycleHistory = getCycleRangeHistory(
    state.paychecks,
    state.transactions,
    selectedCycleId
  );

  const sparklineData = cycleHistory.map((item, idx) => ({
    month: item.cycleId,
    label: item.label,
    netWorth:
      idx === cycleHistory.length - 1
        ? totals.netWorth
        : totals.netWorth - (cycleCashFlow.saved || 0),
  }));

  const pendingPaychecks = state.paychecks.filter((p) => p.status === 'expected');
  const activePaycheck =
    state.paychecks.find((p) => p.cycleId === selectedCycleId) ||
    state.paychecks[state.paychecks.length - 1];

  const recentTransactions = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const activeRecurring = state.recurring.filter((r) => r.active);
  const unsettledAccounts = state.accounts.filter((a) => !a.balanceSet).length;

  const getAccountCardClasses = (idx: number) => {
    const mod = idx % 3;
    if (mod === 0) {
      return 'bg-[#5B3DF5] text-white border-transparent';
    }
    if (mod === 1) {
      return 'bg-[#BFF2C4] text-[#14151F] border-transparent';
    }
    return 'bg-[#14151F] text-white border-transparent';
  };

  return (
    <div className="space-y-5">
      {/* 80% / 100% Budget Alerts */}
      {budgetAlerts.length > 0 && (
        <div className="rounded-[20px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#E2552E] text-white flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#C2410C] dark:text-[#FCA582]">
                Budget threshold alert
              </p>
              <p className="text-xs text-[#6A6C7A] dark:text-[#D9B8AD]">
                {budgetAlerts
                  .map(
                    (a) =>
                      `${a.categoryName} at ${a.pct}% (${
                        a.level === '100' ? 'over budget' : 'nearing limit'
                      })`
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('budget')}
            className="px-4 py-2 rounded-full bg-white dark:bg-[#1C1D2B] text-xs font-semibold text-[#C2410C] dark:text-[#FCA582] self-start sm:self-auto cursor-pointer"
          >
            Review budgets
          </button>
        </div>
      )}

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="space-y-5 min-w-0">
          {/* 1. Hero Card (Indigo) */}
          <div className="rounded-[24px] bg-[#5B3DF5] text-white p-5 sm:p-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-6 items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                  Total Net Worth
                </p>
                <div className="mt-1.5 flex items-baseline gap-3 flex-wrap">
                  <h2 className="text-3xl sm:text-[34px] font-extrabold tracking-tight tabular-nums">
                    {maskCurrency(totals.netWorth, isMasked)}
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-white/80">
                  Assets {maskCurrency(totals.totalAssets, isMasked)} minus Debts{' '}
                  {maskCurrency(totals.totalDebts, isMasked)}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openAddTransaction('expense')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white text-[#14151F] text-xs font-bold hover:bg-[#D6F53C] transition-colors cursor-pointer"
                  >
                    <ArrowUpRight className="w-4 h-4 text-[#C2410C]" />
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddTransaction('income')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white text-[#14151F] text-xs font-bold hover:bg-[#D6F53C] transition-colors cursor-pointer"
                  >
                    <ArrowDownLeft className="w-4 h-4 text-[#15803D]" />
                    Income
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSmsModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 text-white text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[#D6F53C]" />
                    Paste SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePage('advisor')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Allocate extra KSh
                  </button>
                </div>
              </div>

              <div>
                <SparklineChart data={sparklineData} isMasked={isMasked} />
              </div>
            </div>
          </div>

          {/* 2. Three Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Assets (Lime) */}
            <div className="rounded-[20px] bg-[#D6F53C] text-[#14151F] p-5">
              <p className="text-xs font-semibold text-[#14151F]/75">Total Assets</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums">
                {maskCurrency(totals.totalAssets, isMasked)}
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#14151F]/75">
                {unsettledAccounts > 0
                  ? `${unsettledAccounts} account balance not set`
                  : `${state.accounts.length} active accounts`}
              </p>
            </div>

            {/* Debts (Black) */}
            <div className="rounded-[20px] bg-[#14151F] dark:bg-[#0D0E16] text-white p-5 border border-transparent dark:border-[#27293B]">
              <p className="text-xs font-semibold text-white/70">Total Debts</p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums">
                {maskCurrency(totals.totalDebts, isMasked)}
              </p>
              <p className="mt-1.5 text-xs text-white/70 truncate">
                {state.debts.filter((d) => d.balance > 0).length} active loans ·{' '}
                {state.debts
                  .filter((d) => d.balance > 0)
                  .map((d) => d.debtType)
                  .join(', ')}
              </p>
            </div>

            {/* Saved this cycle (White) */}
            <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5">
              <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                Saved this cycle
              </p>
              <p
                className={`mt-2 text-2xl font-extrabold tabular-nums ${
                  cycleCashFlow.saved < 0
                    ? 'text-[#C2410C] dark:text-[#FCA582]'
                    : 'text-[#14151F] dark:text-[#F4F4F8]'
                }`}
              >
                {maskCurrency(cycleCashFlow.saved, isMasked)}
              </p>
              <p className="mt-1.5 text-xs text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                {cycleCashFlow.income > 0
                  ? `${cycleCashFlow.savingsRate.toFixed(0)}% of income`
                  : `Spent ${maskCurrency(cycleCashFlow.expenses, isMasked)}`}
              </p>
            </div>
          </div>

          {/* Pending Salary (Option B) & Where Your Pay Goes (Option C) */}
          <SalaryIncomeSection
            pendingPaychecks={pendingPaychecks}
            activePaycheck={activePaycheck}
            allPaychecks={state.paychecks}
            accounts={state.accounts}
            settings={state.settings}
            isMasked={isMasked}
            onMarkReceived={markPaycheckReceived}
            onMarkExpected={markPaycheckExpected}
            onUpdateCycleDates={updateCycleDates}
            onUpdatePaycheck={updatePaycheck}
          />

          {/* 3. Two cards side-by-side: Spending chart + Cycle Budget */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  Spending by cycle
                </h3>
                <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                  {maskCurrency(cycleCashFlow.expenses, isMasked)} spent
                </span>
              </div>
              <SpendingChart
                data={cycleHistory}
                onSelectCycle={(id) => setSelectedCycleId(id)}
                isMasked={isMasked}
              />
            </div>

            <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Cycle Budget
                    </h3>
                    <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                      {formatDisplayDate(activeCycleBounds.start)} –{' '}
                      {activeCycleBounds.unconfirmed
                        ? `${formatDisplayDate(activeCycleBounds.end)} (TBC)`
                        : formatDisplayDate(activeCycleBounds.end)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage('budget')}
                    className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>

                {budgetSummary.length === 0 ? (
                  <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] py-6">
                    No category budgets set for this cycle yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {budgetSummary.slice(0, 5).map((row) => {
                      const barColor = row.isOver
                        ? 'bg-[#E2552E]'
                        : row.isWarning
                        ? 'bg-amber-500'
                        : 'bg-[#5B3DF5]';

                      return (
                        <div key={row.category.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-6 h-6 rounded-full flex items-center justify-center text-[#14151F] shrink-0"
                                style={{ backgroundColor: row.category.color }}
                              >
                                <CategoryIcon icon={row.category.icon} className="w-3.5 h-3.5" />
                              </span>
                              <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8] truncate">
                                {row.budget?.label || row.category.name}
                              </span>
                            </div>
                            <span
                              className={`tabular-nums font-semibold shrink-0 ${
                                row.isOver
                                  ? 'text-[#C2410C] dark:text-[#FCA582]'
                                  : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                              }`}
                            >
                              {maskCurrency(row.spent, isMasked)} /{' '}
                              {maskCurrency(row.planned, isMasked)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#ECECF4] dark:bg-[#27293B] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Upcoming bills & Goals snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Upcoming Recurring */}
            <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Repeat className="w-4 h-4 text-[#5B3DF5]" />
                  <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Upcoming &amp; Recurring
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('budget')}
                  className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="space-y-2.5">
                {activeRecurring.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-[#ECECF4] dark:border-[#27293B]"
                  >
                    <div>
                      <p className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                        {rule.name}
                      </p>
                      <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                        {rule.cadence === 'workday' ? 'Every workday' : 'Monthly'}
                        {rule.nextDate ? ` · ${formatDisplayDate(rule.nextDate)}` : ''}
                      </p>
                    </div>
                    <span
                      className={`font-bold tabular-nums ${
                        rule.type === 'income'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-[#14151F] dark:text-[#F4F4F8]'
                      }`}
                    >
                      {rule.type === 'income' ? '+' : '-'}
                      {maskCurrency(rule.amount, isMasked)}
                    </span>
                  </div>
                ))}
                {/* M-Shwari target reminder */}
                {state.debts.some((d) => d.id === 'debt-mshwari' && d.balance > 0) && (
                  <div className="flex items-center justify-between text-xs pt-1 text-[#C2410C] dark:text-[#FCA582]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Clear M-Shwari loan before year-end
                    </span>
                    <span className="font-bold tabular-nums">
                      {maskCurrency(
                        state.debts.find((d) => d.id === 'debt-mshwari')?.balance || 0,
                        isMasked
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Goals Snapshot */}
            <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#5B3DF5]" />
                  <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Savings Goals
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('goals')}
                  className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] cursor-pointer"
                >
                  All goals
                </button>
              </div>
              <div className="space-y-3">
                {state.goals.slice(0, 4).map((goal) => {
                  const target = getResolvedGoalTarget(goal, state.transactions, state.settings);
                  const pct = target > 0 ? Math.min((goal.savedAmount / target) * 100, 100) : 0;
                  return (
                    <div key={goal.id} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8] truncate">
                          {goal.name}
                        </span>
                        <span className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                          {target > 0
                            ? `${maskCurrency(goal.savedAmount, isMasked, false)} / ${maskCurrency(
                                target,
                                isMasked,
                                false
                              )}`
                            : '6× monthly expenses'}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#ECECF4] dark:bg-[#27293B] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#5B3DF5]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (340px) */}
        <div className="space-y-5">
          {/* Stacked Account Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Accounts
              </h3>
              <button
                type="button"
                onClick={() => setActivePage('accounts')}
                className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            {state.accounts.map((acc, idx) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActivePage('accounts')}
                className={`w-full text-left rounded-[20px] p-5 border transition-transform hover:-translate-y-0.5 cursor-pointer ${getAccountCardClasses(
                  idx
                )}`}
              >
                <div className="flex items-center justify-between text-xs opacity-80">
                  <span>{acc.institution}</span>
                  <span className="font-mono">{acc.maskedRef || '••••'}</span>
                </div>
                <p className="mt-1 text-sm font-bold">{acc.name}</p>
                <div className="mt-3 flex items-baseline justify-between">
                  {acc.balanceSet ? (
                    <span className="text-xl font-extrabold tabular-nums">
                      {maskCurrency(acc.balance, isMasked)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold opacity-90">
                      <AlertTriangle className="w-4 h-4 text-[#D6F53C]" />
                      Balance not set
                    </span>
                  )}
                  <Wallet className="w-4 h-4 opacity-70" />
                </div>
              </button>
            ))}
          </div>

          {/* Recent Transactions */}
          <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Recent
              </h3>
              <button
                type="button"
                onClick={() => setActivePage('history')}
                className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  No transactions yet
                </p>
                <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                  Add a transaction manually or paste an M-Pesa / KCB SMS to start tracking.
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddTransaction('expense')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSmsModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] text-[#14151F] dark:text-[#F4F4F8] text-xs font-semibold cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Paste SMS
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTransactions.map((tx) => {
                  const cat = state.categories.find((c) => c.id === tx.categoryId);
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => openEditTransaction(tx)}
                      className="w-full flex items-center justify-between gap-3 text-left hover:bg-[#F7F7FB] dark:hover:bg-[#14151F] p-2 -mx-2 rounded-[14px] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 rounded-full flex items-center justify-center text-[#14151F] shrink-0"
                          style={{ backgroundColor: cat?.color || '#ECECF4' }}
                        >
                          <CategoryIcon icon={cat?.icon || 'tag'} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                            {tx.note}
                          </p>
                          <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                            {formatDisplayDate(tx.date)} · {tx.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          tx.type === 'income'
                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                            : tx.type === 'transfer'
                            ? 'text-[#5B3DF5] dark:text-[#A594FF]'
                            : 'text-[#14151F] dark:text-[#F4F4F8]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                        {maskCurrency(tx.amount, isMasked)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
