import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  calculateCycleCashFlow,
  computeEmergencyFundTarget,
  getResolvedGoalTarget,
  maskCurrency,
} from '../utils/calculations';

interface AllocationItem {
  title: string;
  targetName: string;
  actionType: string;
  percentage: number;
  amountKes: number;
  urgency: string;
  reason: string;
}

interface AllocationPlan {
  headline: string;
  freedomSummary: string;
  fulizaWarning: string;
  allocations: AllocationItem[];
  tradeoffs: string[];
  nextSteps: string[];
}

interface QaMessage {
  id: string;
  role: 'user' | 'advisor';
  text: string;
  takeaways?: string[];
}

const SOURCE_OPTIONS = [
  'Side income',
  'Bonus',
  'Business',
  'Gift',
  'Rental',
  'Dividends',
  'Refund',
  'Other',
];

const PRIORITY_OPTIONS = [
  'Balanced freedom plan',
  'Crush urgent debt first',
  'Build emergency buffer',
  'Grow investments',
];

const QUICK_AMOUNTS = [2000, 5000, 10000, 25000];

const STARTER_QUESTIONS = [
  'Should I clear Fuliza and M-Shwari before putting money in CIC MMF?',
  'How fast can I build a solid emergency cushion on my current pay?',
  'When does paying HELB faster make sense vs saving first?',
];

const SEGMENT_COLORS = [
  '#5B3DF5',
  '#D6F53C',
  '#15803D',
  '#0EA5E9',
  '#F59E0B',
];

export function AdvisorPage() {
  const {
    state,
    totals,
    activeCycleBounds,
    openAddTransaction,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;

  const [amountInput, setAmountInput] = useState('5000');
  const [sourceType, setSourceType] = useState('Side income');
  const [priority, setPriority] = useState('Balanced freedom plan');
  const [customGoal, setCustomGoal] = useState('');

  const [plan, setPlan] = useState<AllocationPlan | null>(null);
  const [planAmount, setPlanAmount] = useState<number>(0);
  const [planSource, setPlanSource] = useState<string>('Side income');
  const [isPlanning, setIsPlanning] = useState(false);
  const [planError, setPlanError] = useState('');

  const [qaInput, setQaInput] = useState('');
  const [qaMessages, setQaMessages] = useState<QaMessage[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [qaError, setQaError] = useState('');

  const cycleCashFlow = useMemo(
    () =>
      calculateCycleCashFlow(
        state.transactions,
        activeCycleBounds.start,
        activeCycleBounds.end
      ),
    [state.transactions, activeCycleBounds]
  );

  const emergencyInfo = useMemo(
    () => computeEmergencyFundTarget(state.transactions, state.settings),
    [state.transactions, state.settings]
  );

  const emergencyGoal = useMemo(
    () => state.goals.find((g) => g.isEmergencyFund),
    [state.goals]
  );

  const snapshot = useMemo(() => {
    const latestSalary = state.paychecks[state.paychecks.length - 1];
    const pendingSalaries = state.paychecks.filter((p) => p.status === 'expected');

    return {
      totalAssets: totals.totalAssets,
      totalDebts: totals.totalDebts,
      netWorth: totals.netWorth,
      monthlyNetSalary: latestSalary?.netPay ?? 32747,
      pendingSalaryCount: pendingSalaries.length,
      cycleIncome: cycleCashFlow.income,
      cycleExpenses: cycleCashFlow.expenses,
      cycleStart: activeCycleBounds.start,
      cycleEnd: activeCycleBounds.end,
      accounts: state.accounts.map((a) => ({
        name: a.name,
        type: a.type,
        balance: a.balance,
        balanceSet: a.balanceSet,
      })),
      debts: state.debts.map((d) => ({
        name: d.name,
        debtType: d.debtType,
        balance: d.balance,
        creditLimit: d.creditLimit,
        interestRate: d.interestRate,
        monthlyRepayment: d.monthlyRepayment,
        dueDate: d.dueDate,
        note: d.note,
      })),
      goals: state.goals.map((g) => ({
        name: g.name,
        targetAmount: getResolvedGoalTarget(g, state.transactions, state.settings),
        savedAmount: g.savedAmount,
        isEmergencyFund: g.isEmergencyFund,
        deadline: g.deadline,
      })),
      holdings: state.holdings.map((h) => ({
        name: h.name,
        assetClass: h.assetClass,
        currentValue: h.currentValue,
        currentRate: h.currentRate,
      })),
    };
  }, [
    totals,
    state.paychecks,
    state.accounts,
    state.debts,
    state.goals,
    state.holdings,
    state.transactions,
    state.settings,
    cycleCashFlow,
    activeCycleBounds,
  ]);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountInput);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setPlanError('Enter a valid amount above KSh 0.00.');
      return;
    }

    setPlanError('');
    setIsPlanning(true);

    try {
      const res = await fetch('/api/advisor/allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numericAmount,
          sourceType,
          priority,
          customGoal,
          snapshot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate allocation plan.');
      }
      setPlan(data as AllocationPlan);
      setPlanAmount(numericAmount);
      setPlanSource(sourceType);
    } catch (err) {
      setPlanError(
        err instanceof Error
          ? err.message
          : 'Failed to reach advisor service. Please try again.'
      );
    } finally {
      setIsPlanning(false);
    }
  };

  const handleAskQuestion = async (questionText?: string) => {
    const q = (questionText ?? qaInput).trim();
    if (!q || isAsking) return;

    setQaError('');
    const userMsg: QaMessage = {
      id: `q-${Date.now()}`,
      role: 'user',
      text: q,
    };
    const nextHistory = [...qaMessages, userMsg];
    setQaMessages(nextHistory);
    if (!questionText) setQaInput('');
    setIsAsking(true);

    try {
      const lastPlanSummary = plan
        ? `Amount: KSh ${planAmount.toFixed(2)} (${planSource}). Plan: ${plan.headline} Splits: ${plan.allocations
            .map((a) => `${a.percentage}% (KSh ${a.amountKes}) -> ${a.targetName}`)
            .join('; ')}`
        : undefined;

      const res = await fetch('/api/advisor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          snapshot,
          lastPlanSummary,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to get an answer right now.');
      }

      const advisorMsg: QaMessage = {
        id: `a-${Date.now()}`,
        role: 'advisor',
        text: data.answer,
        takeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways : undefined,
      };
      setQaMessages((prev) => [...prev, advisorMsg]);
    } catch (err) {
      setQaError(
        err instanceof Error ? err.message : 'Could not reach advisor service.'
      );
    } finally {
      setIsAsking(false);
    }
  };

  const handleRecordMove = (item: AllocationItem) => {
    const targetLower = `${item.targetName} ${item.title}`.toLowerCase();
    const kcbAcc =
      state.accounts.find((a) => a.type === 'bank')?.id ||
      state.accounts[0]?.id ||
      '';
    const mpesaAcc =
      state.accounts.find((a) => a.type === 'mpesa_wallet')?.id ||
      state.accounts[0]?.id ||
      '';

    const matchedDebt = state.debts.find(
      (d) =>
        targetLower.includes(d.name.toLowerCase()) ||
        targetLower.includes(d.debtType.toLowerCase())
    );
    if (matchedDebt) {
      openAddTransaction('transfer', {
        type: 'transfer',
        amount: item.amountKes,
        accountId: kcbAcc || mpesaAcc,
        toDebtId: matchedDebt.id,
        paymentMethod: 'Paybill',
        note: `${planSource} allocation → ${matchedDebt.name}`,
      });
      return;
    }

    const matchedAccount = state.accounts.find((a) =>
      targetLower.includes(a.name.toLowerCase())
    );
    const cicAcc = state.accounts.find(
      (a) =>
        a.type === 'investment' || a.name.toLowerCase().includes('cic')
    );
    const destAcc =
      matchedAccount ||
      (item.actionType === 'transfer_investment' ||
      item.actionType === 'emergency_buffer'
        ? cicAcc
        : undefined);

    if (destAcc) {
      const sourceAcc =
        destAcc.id === kcbAcc ? mpesaAcc : kcbAcc || mpesaAcc;
      openAddTransaction('transfer', {
        type: 'transfer',
        amount: item.amountKes,
        accountId: sourceAcc,
        toAccountId: destAcc.id,
        paymentMethod: 'Paybill',
        note: `${planSource} allocation → ${destAcc.name}`,
      });
      return;
    }

    openAddTransaction('transfer', {
      type: 'transfer',
      amount: item.amountKes,
      accountId: kcbAcc || mpesaAcc,
      note: `${planSource}: ${item.title}`,
    });
  };

  const handleLogExtraIncome = () => {
    const numeric = parseFloat(amountInput);
    const kcbAcc =
      state.accounts.find((a) => a.type === 'bank')?.id ||
      state.accounts[0]?.id ||
      '';
    const sideCat =
      state.categories.find((c) => c.id === 'cat-side')?.id ||
      state.categories.find((c) => c.type === 'income')?.id ||
      'cat-side';
    openAddTransaction('income', {
      type: 'income',
      amount: !isNaN(numeric) && numeric > 0 ? numeric : undefined,
      accountId: kcbAcc,
      categoryId: sideCat,
      paymentMethod: 'Paybill',
      note: `${sourceType} inflow`,
    });
  };

  const emergencyTarget = emergencyGoal
    ? getResolvedGoalTarget(emergencyGoal, state.transactions, state.settings)
    : emergencyInfo.target;
  const emergencySaved = emergencyGoal?.savedAmount ?? 0;

  return (
    <div className="space-y-5">
      {/* Freedom Baseline Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4">
          <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
            Total Assets
          </p>
          <p className="mt-1.5 text-lg sm:text-xl font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
            {maskCurrency(totals.totalAssets, isMasked)}
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4">
          <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
            Total Debt to Clear
          </p>
          <p className="mt-1.5 text-lg sm:text-xl font-extrabold tabular-nums text-[#C2410C] dark:text-[#FCA582]">
            {maskCurrency(totals.totalDebts, isMasked)}
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4">
          <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
            Emergency Cushion
          </p>
          <p className="mt-1.5 text-lg sm:text-xl font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
            {maskCurrency(emergencySaved, isMasked)}
            {emergencyTarget > 0 && (
              <span className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                {' '}
                / {maskCurrency(emergencyTarget, isMasked, false)}
              </span>
            )}
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4">
          <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
            Current Net Worth
          </p>
          <p
            className={`mt-1.5 text-lg sm:text-xl font-extrabold tabular-nums ${
              totals.netWorth < 0
                ? 'text-[#C2410C] dark:text-[#FCA582]'
                : 'text-[#15803D] dark:text-[#4ADE80]'
            }`}
          >
            {maskCurrency(totals.netWorth, isMasked)}
          </p>
        </div>
      </div>

      {/* Main Two-Column Advisor Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
        {/* LEFT COLUMN: Extra Income Allocator */}
        <div className="space-y-5 min-w-0">
          <form
            onSubmit={handleGeneratePlan}
            className="rounded-[24px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    Extra Cash Allocation Advisor
                  </h2>
                  <p className="text-[13px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Enter any money arriving outside your salary to get a personalized split toward financial freedom.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogExtraIncome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] hover:border-[#5B3DF5] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#5B3DF5]" />
                Log income
              </button>
            </div>

            {/* Amount & Source */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="advisor-amount"
                  className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
                >
                  Amount received or expected (KSh)
                </label>
                <input
                  id="advisor-amount"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-4 py-3 text-base font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                        Number(amountInput) === preset
                          ? 'bg-[#5B3DF5] text-white'
                          : 'bg-[#F7F7FB] dark:bg-[#14151F] text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8]'
                      }`}
                    >
                      +{preset.toLocaleString('en-KE')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="advisor-source"
                    className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
                  >
                    Income source
                  </label>
                  <select
                    id="advisor-source"
                    value={sourceType}
                    onChange={(e) => setSourceType(e.target.value)}
                    className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3.5 py-3 text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {SOURCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="advisor-priority"
                    className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
                  >
                    Strategy focus
                  </label>
                  <select
                    id="advisor-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3.5 py-3 text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="advisor-note"
                className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5"
              >
                Optional goal or constraint (e.g. &quot;Need KSh 1,500 for transport this week&quot;)
              </label>
              <input
                id="advisor-note"
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                placeholder="Tell Meridian what matters most with this money..."
                className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-4 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
              />
            </div>

            {planError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-[14px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] text-xs text-[#C2410C] dark:text-[#FCA582]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{planError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Analyzes your live balances, Fuliza/M-Shwari/HELB/personal debts, and CIC MMF
              </span>
              <button
                type="submit"
                disabled={isPlanning}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-[#14151F] text-sm font-bold transition-all cursor-pointer disabled:opacity-60 min-h-[44px]"
              >
                {isPlanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Building plan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Get allocation plan</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Plan Output */}
          {plan && (
            <div className="space-y-4">
              {/* Indigo Summary Card */}
              <div className="rounded-[24px] bg-gradient-to-br from-[#5B3DF5] to-[#472BD4] text-white p-5 sm:p-6 space-y-2.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D6F53C]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Recommended split for {maskCurrency(planAmount, isMasked)}
                  </span>
                  <span className="text-xs font-semibold text-white/80">
                    {planSource}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold leading-snug">
                  {plan.headline}
                </h3>
                <p className="text-sm text-white/90 leading-relaxed">
                  {plan.freedomSummary}
                </p>
              </div>

              {/* Fuliza Routing Warning */}
              {plan.fulizaWarning && (
                <div className="rounded-[20px] bg-[#FFFBEB] dark:bg-[#33270E] border border-[#FDE68A] dark:border-[#785314] p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#92400E] dark:text-[#FCD34D]">
                      M-Pesa / Fuliza routing note
                    </p>
                    <p className="text-xs text-[#78350F] dark:text-[#FDE68A]/90 mt-0.5 leading-relaxed">
                      {plan.fulizaWarning}
                    </p>
                  </div>
                </div>
              )}

              {/* Stacked Proportion Bar */}
              {plan.allocations.length > 0 && (
                <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6A6C7A] dark:text-[#A0A3B5]">
                      Allocation breakdown
                    </span>
                    <span className="text-xs font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                      100% · {maskCurrency(planAmount, isMasked)}
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full overflow-hidden flex gap-0.5 bg-[#F7F7FB] dark:bg-[#14151F]">
                    {plan.allocations.map((item, idx) => (
                      <div
                        key={`${item.title}-${idx}`}
                        style={{
                          width: `${Math.max(item.percentage, 3)}%`,
                          backgroundColor:
                            SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                        }}
                        title={`${item.title}: ${item.percentage}%`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {plan.allocations.map((item, idx) => (
                      <div
                        key={`${item.title}-legend-${idx}`}
                        className="flex items-center gap-1.5 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                          }}
                        />
                        <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                          {item.targetName}
                        </span>
                        <span className="tabular-nums">{item.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Individual Split Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plan.allocations.map((item, idx) => (
                  <div
                    key={`${item.title}-card-${idx}`}
                    className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                            }}
                          />
                          <h4 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                            {item.title}
                          </h4>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize shrink-0 ${
                            item.urgency === 'high'
                              ? 'bg-[#FFF4EF] dark:bg-[#3A1E15] text-[#C2410C] dark:text-[#FCA582]'
                              : item.urgency === 'medium'
                              ? 'bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF]'
                              : 'bg-[#EFFCF1] dark:bg-[#183324] text-[#15803D] dark:text-[#4ADE80]'
                          }`}
                        >
                          {item.urgency} priority
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                          {maskCurrency(item.amountKes, isMasked)}
                        </span>
                        <span className="text-xs font-bold tabular-nums text-[#5B3DF5] dark:text-[#A996FF]">
                          {item.percentage}% share
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                        Target: {item.targetName}
                      </p>

                      <p className="text-[13px] text-[#4A525D] dark:text-[#C4C7D4] leading-relaxed">
                        {item.reason}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRecordMove(item)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] hover:bg-[#EFEBFD] dark:hover:bg-[#28224A] text-xs font-bold text-[#5B3DF5] dark:text-[#A996FF] transition-colors cursor-pointer"
                    >
                      <span>Record this move</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Trade-offs & Next Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#5B3DF5]" />
                    <h4 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Trade-offs &amp; watch-outs
                    </h4>
                  </div>
                  <ul className="space-y-2 text-[13px] text-[#4A525D] dark:text-[#C4C7D4]">
                    {plan.tradeoffs.map((t, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5B3DF5] mt-1.5 shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                    <h4 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      Next actions
                    </h4>
                  </div>
                  <ul className="space-y-2 text-[13px] text-[#4A525D] dark:text-[#C4C7D4]">
                    {plan.nextSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] mt-0.5 shrink-0" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Financial Freedom Q&A Coach */}
        <div className="rounded-[24px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#EFFCF1] dark:bg-[#183324] text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Ask Freedom Coach
              </h3>
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Compare debt payoff vs investing using your Meridian numbers
              </p>
            </div>
          </div>

          {qaMessages.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                Try asking:
              </p>
              <div className="flex flex-col gap-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAskQuestion(q)}
                    className="text-left px-3.5 py-2.5 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F] hover:bg-[#EFEBFD] dark:hover:bg-[#28224A] text-xs font-medium text-[#14151F] dark:text-[#F4F4F8] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {qaMessages.length > 0 && (
            <div className="space-y-3">
              {qaMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-[16px] p-3.5 text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#5B3DF5] text-white ml-6'
                      : 'bg-[#F7F7FB] dark:bg-[#14151F] text-[#14151F] dark:text-[#F4F4F8] mr-2 border border-[#ECECF4] dark:border-[#27293B]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.takeaways && msg.takeaways.length > 0 && (
                    <ul className="mt-2.5 pt-2.5 border-t border-[#ECECF4] dark:border-[#27293B] space-y-1.5 text-xs text-[#4A525D] dark:text-[#B4B8C8]">
                      {msg.takeaways.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] dark:bg-[#4ADE80] mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {qaError && (
            <div className="p-3 rounded-[12px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] text-xs text-[#C2410C] dark:text-[#FCA582]">
              {qaError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskQuestion();
            }}
            className="flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              placeholder="Ask a financial question..."
              className="flex-1 min-w-0 rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-4 py-2.5 text-xs text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
            <button
              type="submit"
              disabled={!qaInput.trim() || isAsking}
              aria-label="Send question"
              className="w-10 h-10 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-[#14151F] flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {isAsking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
