import React, { useState } from 'react';
import { Calendar, Plus, Shield, Sparkles, Target, Trash2, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { Goal } from '../types/finance';
import {
  computeEmergencyFundTarget,
  formatDisplayDate,
  getResolvedGoalTarget,
  maskCurrency,
} from '../utils/calculations';

export function GoalsPage() {
  const {
    state,
    addGoal,
    updateGoal,
    deleteGoal,
    updateSettings,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;
  const emergencyInfo = computeEmergencyFundTarget(state.transactions, state.settings);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState('2027-06-30');
  const [paceLabel, setPaceLabel] = useState('Work on slowly');

  // Contribute prompt
  const [contribGoal, setContribGoal] = useState<Goal | null>(null);
  const [contribAmount, setContribAmount] = useState('');

  // Emergency override input
  const [overrideInput, setOverrideInput] = useState(
    state.settings.emergencyTargetOverride
      ? String(state.settings.emergencyTargetOverride)
      : ''
  );

  const openNewGoal = () => {
    setEditingGoal(null);
    setName('');
    setTargetAmount('');
    setSavedAmount('0');
    setHasDeadline(false);
    setDeadline('2027-06-30');
    setPaceLabel('Work on slowly');
    setModalOpen(true);
  };

  const openEditGoal = (g: Goal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setSavedAmount(String(g.savedAmount));
    setHasDeadline(g.hasDeadline);
    setDeadline(g.deadline || '2027-06-30');
    setPaceLabel(g.paceLabel || 'Work on slowly');
    setModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount) || 0;
    const saved = parseFloat(savedAmount) || 0;
    if (!name.trim()) return;

    const payload: Omit<Goal, 'id'> = {
      name: name.trim(),
      targetAmount: Math.round(target * 100) / 100,
      savedAmount: Math.round(saved * 100) / 100,
      hasDeadline,
      deadline: hasDeadline ? deadline : undefined,
      isEmergencyFund: editingGoal?.isEmergencyFund,
      paceLabel: hasDeadline ? undefined : paceLabel.trim() || 'Work on slowly',
    };

    if (editingGoal) {
      updateGoal({ ...payload, id: editingGoal.id });
    } else {
      addGoal(payload);
    }
    setModalOpen(false);
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const amt = parseFloat(contribAmount);
    if (isNaN(amt) || amt <= 0) return;

    updateGoal({
      ...contribGoal,
      savedAmount: Math.round((contribGoal.savedAmount + amt) * 100) / 100,
    });
    setContribGoal(null);
    setContribAmount('');
  };

  const saveEmergencyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(overrideInput);
    updateSettings({
      emergencyTargetOverride: !isNaN(num) && num > 0 ? Math.round(num * 100) / 100 : undefined,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
            Savings Goals
          </h2>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Emergency fund calculated from 6× monthly tracked expenses, plus steady workspace goals
          </p>
        </div>
        <button
          type="button"
          onClick={openNewGoal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add goal
        </button>
      </div>

      {/* Emergency Fund Formula Helper */}
      <div className="rounded-[20px] bg-[#5B3DF5] text-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D6F53C]">
            <Shield className="w-4 h-4" />
            <span>6-Month Emergency Fund Formula</span>
          </div>
          <p className="text-base font-bold">
            {emergencyInfo.target > 0
              ? `Target: ${maskCurrency(emergencyInfo.target, isMasked)}`
              : 'Target updates automatically once monthly expenses are logged'}
          </p>
          <p className="text-xs text-white/80">
            {emergencyInfo.isCalculatedFromExpenses
              ? `Based on 6 × your average monthly tracked spending (${maskCurrency(
                  emergencyInfo.monthlyAvgExpense,
                  isMasked
                )}/mo).`
              : state.settings.emergencyTargetOverride
              ? 'Using your custom manual target override.'
              : 'Record expenses or enter an optional manual target on the right.'}
          </p>
        </div>

        <form onSubmit={saveEmergencyOverride} className="flex items-center gap-2 shrink-0">
          <input
            type="number"
            step="0.01"
            value={overrideInput}
            onChange={(e) => setOverrideInput(e.target.value)}
            placeholder="Optional target (KSh)"
            className="w-44 rounded-full bg-white/15 border border-white/25 px-3.5 py-2 text-xs text-white placeholder:text-white/60 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
          >
            {overrideInput.trim() ? 'Set target' : 'Auto'}
          </button>
        </form>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.goals.map((goal) => {
          const resolvedTarget = getResolvedGoalTarget(
            goal,
            state.transactions,
            state.settings
          );
          const pct =
            resolvedTarget > 0
              ? Math.min((goal.savedAmount / resolvedTarget) * 100, 100)
              : 0;
          const remaining = Math.max(0, resolvedTarget - goal.savedAmount);

          return (
            <div
              key={goal.id}
              className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] flex items-center justify-center shrink-0">
                    {goal.isEmergencyFund ? (
                      <Shield className="w-5 h-5" />
                    ) : (
                      <Target className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                      {goal.name}
                    </h3>
                    <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-0.5 flex items-center gap-1.5">
                      {goal.hasDeadline && goal.deadline ? (
                        <>
                          <Calendar className="w-3.5 h-3.5 text-[#5B3DF5]" />
                          Deadline {formatDisplayDate(goal.deadline)}
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-[#15803D]" />
                          {goal.paceLabel || 'Work on slowly'} · No deadline
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditGoal(goal)}
                    className="px-2.5 py-1 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] text-xs font-semibold text-[#6A6C7A] hover:text-[#14151F] cursor-pointer"
                  >
                    Edit
                  </button>
                  {!goal.isEmergencyFund && (
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="p-1.5 text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
                    {maskCurrency(goal.savedAmount, isMasked)}
                  </span>
                  <span className="text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                    {resolvedTarget > 0
                      ? `Target ${maskCurrency(resolvedTarget, isMasked)}`
                      : 'Target from 6× monthly expenses'}
                  </span>
                </div>

                <div className="h-2.5 rounded-full bg-[#ECECF4] dark:bg-[#27293B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5B3DF5] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                    {resolvedTarget > 0
                      ? `${pct.toFixed(0)}% · ${maskCurrency(remaining, isMasked)} left`
                      : 'Add expenses or override target'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(goal);
                      setContribAmount('');
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 cursor-pointer"
                  >
                    + Add savings
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Goal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveGoal}
            className="w-full max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {editingGoal ? 'Edit Goal' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]"
              >
                <X className="w-5 h-5 text-[#6A6C7A]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#6A6C7A] mb-1">
                  Goal name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Target (KSh)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    disabled={Boolean(editingGoal?.isEmergencyFund)}
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Saved so far (KSh)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={savedAmount}
                    onChange={(e) => setSavedAmount(e.target.value)}
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDeadline}
                  onChange={(e) => setHasDeadline(e.target.checked)}
                />
                <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  Has a target deadline
                </span>
              </label>

              {hasDeadline ? (
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              ) : (
                <input
                  type="text"
                  value={paceLabel}
                  onChange={(e) => setPaceLabel(e.target.value)}
                  placeholder="e.g. Work on slowly"
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#6A6C7A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
              >
                Save goal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contribute Modal */}
      {contribGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleContribute}
            className="w-full max-w-[380px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Add savings to {contribGoal.name}
            </h3>
            <input
              type="number"
              step="0.01"
              autoFocus
              required
              value={contribAmount}
              onChange={(e) => setContribAmount(e.target.value)}
              placeholder="Amount in KSh"
              className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3.5 py-2.5 text-sm font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContribGoal(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#6A6C7A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-bold cursor-pointer"
              >
                Add amount
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
