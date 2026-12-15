import {
  Account,
  Budget,
  Category,
  Debt,
  Goal,
  Paycheck,
  Transaction,
  UserSettings,
} from '../types/finance';

const kesFormatterWithCents = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const kesFormatterNoCents = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number, showDecimals = true): string {
  const absVal = Math.abs(amount);
  const formatter = showDecimals ? kesFormatterWithCents : kesFormatterNoCents;
  const formatted = formatter
    .formatToParts(absVal)
    .map((p) => (p.type === 'currency' ? 'KSh ' : p.value))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

  return amount < 0 ? `-${formatted}` : formatted;
}

export function maskCurrency(
  amount: number,
  isMasked: boolean,
  showDecimals = true
): string {
  if (isMasked) return '••••';
  return formatCurrency(amount, showDecimals);
}

export function formatCompactCurrency(amount: number, isMasked = false): string {
  if (isMasked) return '••••';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1);
    return `${sign}KSh ${val}M`;
  }
  if (abs >= 1000) {
    const val = (abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1);
    return `${sign}KSh ${val}k`;
  }
  return formatCurrency(amount, false);
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return 'To be confirmed';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [y, m, day] = parts;
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCycleLabel(paycheck: Paycheck | undefined, settings: UserSettings): string {
  if (paycheck) {
    const start = paycheck.cycleStart ? formatDisplayDate(paycheck.cycleStart) : '';
    const end = paycheck.cycleEnd ? formatDisplayDate(paycheck.cycleEnd) : '';
    if (paycheck.cycleEndUnconfirmed) {
      return `${paycheck.label.replace(' Salary', '')} (${start} – TBC)`;
    }
    if (start && end) {
      return `${paycheck.label.replace(' Salary', '')} (${start} – ${end})`;
    }
    return paycheck.label;
  }
  return `${formatDisplayDate(settings.currentCycleStart)} – ${
    settings.cycleEndUnconfirmed ? 'Date TBC' : formatDisplayDate(settings.currentCycleEnd)
  }`;
}

export function countWorkdays(startStr: string, endStr: string): number {
  const sParts = startStr.split('-').map(Number);
  const eParts = endStr.split('-').map(Number);
  if (sParts.length !== 3 || eParts.length !== 3) return 14;

  const start = new Date(sParts[0], sParts[1] - 1, sParts[2]);
  const end = new Date(eParts[0], eParts[1] - 1, eParts[2]);
  if (end < start) return 0;

  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) {
      count += 1;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export function calculateTotals(accounts: Account[], debts: Debt[]) {
  const totalAssets = accounts.reduce((sum, a) => {
    if (!a.balanceSet) return sum;
    return sum + a.balance;
  }, 0);

  const totalDebts = debts.reduce((sum, d) => sum + d.balance, 0);
  const netWorth = Math.round((totalAssets - totalDebts) * 100) / 100;

  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    totalDebts: Math.round(totalDebts * 100) / 100,
    netWorth,
  };
}

export function isDateInCycle(dateStr: string, startStr: string, endStr: string): boolean {
  if (!dateStr) return false;
  if (startStr && dateStr < startStr) return false;
  if (endStr && dateStr > endStr) return false;
  return true;
}

export function calculateCycleCashFlow(
  transactions: Transaction[],
  cycleStart: string,
  cycleEnd: string
) {
  let income = 0;
  let expenses = 0;

  for (const tx of transactions) {
    if (!isDateInCycle(tx.date, cycleStart, cycleEnd)) continue;
    // Transfers, debt repayments (type === 'transfer'), and borrowed cash/Fuliza advances do NOT count as earned income
    if (tx.type === 'income' && !tx.excludeFromIncome && !tx.borrowedDebtId) {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expenses += tx.amount;
    }
  }

  const saved = income - expenses;
  const savingsRate = income > 0 ? (saved / income) * 100 : 0;

  return {
    income: Math.round(income * 100) / 100,
    expenses: Math.round(expenses * 100) / 100,
    saved: Math.round(saved * 100) / 100,
    savingsRate,
  };
}

export function calculateCategorySpentInCycle(
  transactions: Transaction[],
  cycleStart: string,
  cycleEnd: string
): Record<string, number> {
  const spent: Record<string, number> = {};
  for (const tx of transactions) {
    if (tx.type === 'expense' && isDateInCycle(tx.date, cycleStart, cycleEnd)) {
      spent[tx.categoryId] = Math.round(((spent[tx.categoryId] || 0) + tx.amount) * 100) / 100;
    }
  }
  return spent;
}

export function getEffectiveBudgetAmount(
  budget: Budget | undefined,
  cycleStart: string,
  cycleEnd: string
): { planned: number; workdays: number } {
  if (!budget) return { planned: 0, workdays: 0 };
  if (budget.cadence === 'daily_workday') {
    const workdays = countWorkdays(cycleStart, cycleEnd);
    const daily = budget.dailyAmount ?? 200;
    return {
      planned: Math.round(daily * workdays * 100) / 100,
      workdays,
    };
  }
  return { planned: budget.plannedAmount, workdays: 0 };
}

export function getBudgetSummaryForCycle(
  categories: Category[],
  budgets: Budget[],
  transactions: Transaction[],
  cycleId: string,
  cycleStart: string,
  cycleEnd: string
) {
  const spentMap = calculateCategorySpentInCycle(transactions, cycleStart, cycleEnd);
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  return expenseCategories.map((cat) => {
    const budget = budgets.find(
      (b) => b.categoryId === cat.id && b.cycleId === cycleId
    );
    const { planned, workdays } = getEffectiveBudgetAmount(budget, cycleStart, cycleEnd);
    const spent = spentMap[cat.id] || 0;
    const rawPct = planned > 0 ? (spent / planned) * 100 : spent > 0 ? 100 : 0;
    const pct = Math.min(rawPct, 100);
    const isOver = planned > 0 ? spent >= planned : spent > 0;
    const isWarning = !isOver && planned > 0 && rawPct >= 80;

    return {
      category: cat,
      budget,
      planned,
      workdays,
      spent,
      rawPct,
      pct,
      isOver,
      isWarning,
      remaining: Math.round((planned - spent) * 100) / 100,
    };
  });
}

export function computeEmergencyFundTarget(
  transactions: Transaction[],
  settings: UserSettings
): { target: number; isCalculatedFromExpenses: boolean; monthlyAvgExpense: number } {
  if (settings.emergencyTargetOverride && settings.emergencyTargetOverride > 0) {
    return {
      target: settings.emergencyTargetOverride,
      isCalculatedFromExpenses: false,
      monthlyAvgExpense: 0,
    };
  }

  const expenses = transactions.filter((t) => t.type === 'expense');
  if (expenses.length === 0) {
    return {
      target: 0,
      isCalculatedFromExpenses: false,
      monthlyAvgExpense: 0,
    };
  }

  const byMonth = new Map<string, number>();
  for (const tx of expenses) {
    const m = tx.date.slice(0, 7);
    byMonth.set(m, (byMonth.get(m) || 0) + tx.amount);
  }
  const monthTotals = Array.from(byMonth.values());
  const avg = monthTotals.reduce((s, v) => s + v, 0) / monthTotals.length;

  return {
    target: Math.round(avg * 6 * 100) / 100,
    isCalculatedFromExpenses: true,
    monthlyAvgExpense: Math.round(avg * 100) / 100,
  };
}

export function getResolvedGoalTarget(
  goal: Goal,
  transactions: Transaction[],
  settings: UserSettings
): number {
  if (goal.isEmergencyFund) {
    const ef = computeEmergencyFundTarget(transactions, settings);
    return ef.target > 0 ? ef.target : goal.targetAmount;
  }
  return goal.targetAmount;
}

export function getCycleRangeHistory(
  paychecks: Paycheck[],
  transactions: Transaction[],
  currentCycleId: string
) {
  const sorted = [...paychecks].sort((a, b) => a.cycleId.localeCompare(b.cycleId));
  return sorted.map((p) => {
    const start = p.cycleStart || `${p.cycleId}-01`;
    const end = p.cycleEnd || `${p.cycleId}-28`;
    const cf = calculateCycleCashFlow(transactions, start, end);
    return {
      cycleId: p.cycleId,
      label: p.label.replace(' Salary', '').replace(' 2026', ''),
      expenses: cf.expenses,
      income: cf.income,
      isSelected: p.cycleId === currentCycleId,
    };
  });
}

export function getDaysUntilJune30(): number {
  const now = new Date();
  let target = new Date(now.getFullYear(), 5, 30); // June is month 5
  if (now > target) {
    target = new Date(now.getFullYear() + 1, 5, 30);
  }
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
