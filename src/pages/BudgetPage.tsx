import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { SpendingChart } from '../components/SpendingChart';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod } from '../types/finance';
import {
  countWorkdays,
  formatDisplayDate,
  getBudgetSummaryForCycle,
  getCycleRangeHistory,
  maskCurrency,
} from '../utils/calculations';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Send Money',
  'Paybill',
  'Buy Goods (Till)',
  'Pochi la Biashara',
  'Cash',
];

export function BudgetPage() {
  const {
    state,
    selectedCycleId,
    setSelectedCycleId,
    activeCycleBounds,
    budgetAlerts,
    upsertBudget,
    addCategory,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    triggerRecurringNow,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;
  const workdays = countWorkdays(activeCycleBounds.start, activeCycleBounds.end);

  const [viewMode, setViewMode] = useState<'cycle' | 'daily' | 'annual'>('cycle');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCadence, setEditCadence] = useState<'cycle' | 'daily_workday'>('cycle');

  // Add category form
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense');
  const [newCatColor, setNewCatColor] = useState('#C9BDFF');

  // Add recurring rule form
  const [showAddRec, setShowAddRec] = useState(false);
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recType, setRecType] = useState<'expense' | 'income'>('expense');
  const [recCadence, setRecCadence] = useState<'monthly' | 'workday'>('monthly');
  const [recCatId, setRecCatId] = useState('cat-subscriptions');
  const [recAccId, setRecAccId] = useState('acc-mpesa');
  const [recMethod, setRecMethod] = useState<PaymentMethod>('Buy Goods (Till)');

  const summary = getBudgetSummaryForCycle(
    state.categories,
    state.budgets,
    state.transactions,
    selectedCycleId,
    activeCycleBounds.start,
    activeCycleBounds.end
  );

  const totalPlanned = summary.reduce((s, r) => s + r.planned, 0);
  const totalSpent = summary.reduce((s, r) => s + r.spent, 0);

  const multiplier = viewMode === 'annual' ? 12 : viewMode === 'daily' ? 1 / Math.max(workdays, 1) : 1;

  const cycleHistory = getCycleRangeHistory(
    state.paychecks,
    state.transactions,
    selectedCycleId
  );

  const startEdit = (
    catId: string,
    currentPlanned: number,
    cadence: 'cycle' | 'daily_workday',
    dailyAmt?: number
  ) => {
    setEditingCatId(catId);
    setEditCadence(cadence);
    setEditAmount(
      cadence === 'daily_workday'
        ? String(dailyAmt ?? 200)
        : String(currentPlanned)
    );
  };

  const saveBudget = (catId: string) => {
    const val = parseFloat(editAmount);
    if (isNaN(val) || val < 0) return;

    if (editCadence === 'daily_workday') {
      upsertBudget({
        categoryId: catId,
        cycleId: selectedCycleId,
        cadence: 'daily_workday',
        dailyAmount: val,
        workdaysCount: workdays,
        plannedAmount: Math.round(val * workdays * 100) / 100,
      });
    } else {
      upsertBudget({
        categoryId: catId,
        cycleId: selectedCycleId,
        cadence: 'cycle',
        plannedAmount: val,
      });
    }
    setEditingCatId(null);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      type: newCatType,
      color: newCatColor,
      icon: newCatType === 'income' ? 'coins' : 'tag',
    });
    setNewCatName('');
    setShowAddCat(false);
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(recAmount);
    if (!recName.trim() || isNaN(amt) || amt <= 0) return;
    addRecurring({
      name: recName.trim(),
      type: recType,
      amount: amt,
      cadence: recCadence,
      categoryId: recCatId,
      accountId: recAccId,
      paymentMethod: recMethod,
      nextDate: new Date().toISOString().slice(0, 10),
      active: true,
    });
    setRecName('');
    setRecAmount('');
    setShowAddRec(false);
  };

  return (
    <div className="space-y-5">
      {/* Cycle Header Card */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B3DF5] dark:text-[#A594FF]">
            <Calendar className="w-4 h-4" />
            <span>
              Pay-cycle budget · {formatDisplayDate(activeCycleBounds.start)} –{' '}
              {activeCycleBounds.unconfirmed
                ? `${formatDisplayDate(activeCycleBounds.end)} (Date TBC)`
                : formatDisplayDate(activeCycleBounds.end)}{' '}
              · {workdays} workdays
            </span>
          </div>
          <h2 className="mt-1 text-xl font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
            {maskCurrency(totalSpent * multiplier, isMasked)} spent of{' '}
            {maskCurrency(totalPlanned * multiplier, isMasked)} planned
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex p-1 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B]">
            {(
              [
                { id: 'cycle', label: 'Cycle' },
                { id: 'daily', label: 'Per workday' },
                { id: 'annual', label: '12-cycle' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  viewMode === opt.id
                    ? 'bg-[#5B3DF5] text-white'
                    : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddCat(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add category
          </button>
        </div>
      </div>

      {/* 80% / 100% Budget Alerts */}
      {budgetAlerts.length > 0 && (
        <div className="rounded-[18px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] p-4 flex items-center gap-3 text-xs text-[#C2410C] dark:text-[#FCA582]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Budget warnings:</strong>{' '}
            {budgetAlerts
              .map(
                (a) =>
                  `${a.categoryName} (${a.pct}% — ${
                    a.level === '100' ? 'reached 100%+' : 'reached 80%'
                  })`
              )
              .join(', ')}
          </span>
        </div>
      )}

      {/* Add Category Modal/Panel */}
      {showAddCat && (
        <form
          onSubmit={handleAddCategory}
          className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#5B3DF5]/40 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Add custom category (e.g., Rent, School fees, Vehicle)
            </h3>
            <button
              type="button"
              onClick={() => setShowAddCat(false)}
              className="text-xs text-[#6A6C7A] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category name"
              className="sm:col-span-2 rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
            />
            <select
              value={newCatType}
              onChange={(e) => setNewCatType(e.target.value as 'expense' | 'income')}
              className="rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <div className="flex items-center gap-2">
              {['#C9BDFF', '#BFF2C4', '#FFD3B8', '#BFE3F2'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewCatColor(col)}
                  style={{ backgroundColor: col }}
                  className={`w-7 h-7 rounded-full cursor-pointer ${
                    newCatColor === col ? 'ring-2 ring-[#5B3DF5] ring-offset-2' : ''
                  }`}
                />
              ))}
              <button
                type="submit"
                className="ml-auto px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Main Grid: Categories + Spending Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.3fr_0.9fr] gap-5 items-start">
        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] divide-y divide-[#ECECF4] dark:divide-[#27293B]">
          {summary.map((row) => {
            const isEditing = editingCatId === row.category.id;
            const barColor = row.isOver
              ? 'bg-[#E2552E]'
              : row.isWarning
              ? 'bg-amber-500'
              : 'bg-[#5B3DF5]';

            return (
              <div key={row.category.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#14151F] shrink-0"
                      style={{ backgroundColor: row.category.color }}
                    >
                      <CategoryIcon icon={row.category.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                        {row.category.name}
                      </p>
                      <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                        {row.budget?.cadence === 'daily_workday'
                          ? `${maskCurrency(row.budget.dailyAmount ?? 200, isMasked)}/workday × ${workdays} days`
                          : row.budget?.label || 'Fixed cycle limit'}
                      </p>
                    </div>
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm font-extrabold tabular-nums ${
                            row.isOver
                              ? 'text-[#C2410C] dark:text-[#FCA582]'
                              : 'text-[#14151F] dark:text-[#F4F4F8]'
                          }`}
                        >
                          {maskCurrency(row.spent * multiplier, isMasked)}
                          <span className="font-normal text-[#6A6C7A] dark:text-[#A0A3B5]">
                            {' '}
                            / {maskCurrency(row.planned * multiplier, isMasked)}
                          </span>
                        </p>
                        {row.isWarning && (
                          <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            {Math.round(row.rawPct)}% used (warning)
                          </p>
                        )}
                        {row.isOver && row.planned > 0 && (
                          <p className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FCA582]">
                            Reached {Math.round(row.rawPct)}%
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          startEdit(
                            row.category.id,
                            row.planned,
                            row.budget?.cadence || 'cycle',
                            row.budget?.dailyAmount
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:border-[#5B3DF5] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      <select
                        value={editCadence}
                        onChange={(e) =>
                          setEditCadence(e.target.value as 'cycle' | 'daily_workday')
                        }
                        className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                      >
                        <option value="cycle">Cycle total</option>
                        <option value="daily_workday">Per workday</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="w-28 rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                      />
                      <button
                        type="button"
                        onClick={() => saveBudget(row.category.id)}
                        className="px-3 py-1.5 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="px-2.5 py-1.5 text-xs text-[#6A6C7A] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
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

        {/* Right column: Spending Chart & Recurring Entries */}
        <div className="space-y-5">
          <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5">
            <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] mb-2">
              Spending across pay cycles
            </h3>
            <SpendingChart
              data={cycleHistory}
              onSelectCycle={(id) => setSelectedCycleId(id)}
              isMasked={isMasked}
            />
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-[#5B3DF5]" />
                <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  Recurring Entries
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRec(!showAddRec)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add rule
              </button>
            </div>

            {showAddRec && (
              <form
                onSubmit={handleAddRecurring}
                className="p-3.5 rounded-[16px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] space-y-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  value={recName}
                  onChange={(e) => setRecName(e.target.value)}
                  placeholder="Rule name (e.g. Wi-Fi, Haircut)"
                  className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={recAmount}
                    onChange={(e) => setRecAmount(e.target.value)}
                    placeholder="Amount (KSh)"
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  />
                  <select
                    value={recCadence}
                    onChange={(e) =>
                      setRecCadence(e.target.value as 'monthly' | 'workday')
                    }
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="workday">Workday</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={recType}
                    onChange={(e) => setRecType(e.target.value as 'expense' | 'income')}
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                  <select
                    value={recMethod}
                    onChange={(e) => setRecMethod(e.target.value as PaymentMethod)}
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={recCatId}
                    onChange={(e) => setRecCatId(e.target.value)}
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {state.categories
                      .filter((c) => c.type === recType)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={recAccId}
                    onChange={(e) => setRecAccId(e.target.value)}
                    className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-2.5 py-2 text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {state.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-full bg-[#5B3DF5] text-white font-semibold cursor-pointer"
                >
                  Save recurring rule
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {state.recurring.map((rule) => (
                <div
                  key={rule.id}
                  className="p-3 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                      {rule.name}
                    </p>
                    <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                      {rule.cadence === 'workday' ? 'Workday' : 'Monthly'} ·{' '}
                      {maskCurrency(rule.amount, isMasked)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => triggerRecurringNow(rule)}
                      title="Log this recurring transaction today"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#D6F53C] text-[#14151F] font-bold cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      Log
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateRecurring({ ...rule, active: !rule.active })
                      }
                      className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        rule.active
                          ? 'bg-[#ECE8FE] text-[#5B3DF5]'
                          : 'bg-white dark:bg-[#1C1D2B] text-[#6A6C7A]'
                      }`}
                    >
                      {rule.active ? 'On' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRecurring(rule.id)}
                      aria-label={`Delete ${rule.name}`}
                      className="p-1.5 text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
