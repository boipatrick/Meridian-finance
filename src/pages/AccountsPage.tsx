import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { Account, AccountType, Debt, DebtType } from '../types/finance';
import { formatDisplayDate, maskCurrency } from '../utils/calculations';
import { maskSensitiveRef } from '../utils/security';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'mpesa_wallet', label: 'M-Pesa Wallet' },
  { value: 'bank', label: 'Bank Account' },
  { value: 'mobile_bank', label: 'Mobile Bank (M-Shwari / KCB M-Pesa)' },
  { value: 'investment', label: 'Investment (MMF, T-bills, NSE, Unit Trust)' },
  { value: 'sacco', label: 'SACCO' },
  { value: 'chama', label: 'Chama' },
  { value: 'pension', label: 'Pension' },
  { value: 'cash', label: 'Cash' },
  { value: 'foreign_currency', label: 'Foreign-Currency Account (→ KSh)' },
];

const DEBT_TYPES: DebtType[] = [
  'M-Shwari',
  'KCB M-Pesa',
  'Fuliza',
  'HELB',
  'SACCO loan',
  'Bank loan',
  'Credit card',
  'Friends and family',
];

export function AccountsPage() {
  const {
    state,
    totals,
    addAccount,
    updateAccount,
    deleteAccount,
    addDebt,
    updateDebt,
    deleteDebt,
    addReceivable,
    updateReceivable,
    deleteReceivable,
    openAddTransaction,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;

  // Account Modal
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accInstitution, setAccInstitution] = useState('');
  const [accBalance, setAccBalance] = useState('');
  const [accBalanceSet, setAccBalanceSet] = useState(true);
  const [accRef, setAccRef] = useState('');
  const [accFxCode, setAccFxCode] = useState('USD');
  const [accFxAmount, setAccFxAmount] = useState('');
  const [accFxRate, setAccFxRate] = useState('');

  // Debt Modal
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [debtName, setDebtName] = useState('');
  const [debtType, setDebtType] = useState<DebtType>('M-Shwari');
  const [debtLender, setDebtLender] = useState('');
  const [debtBalance, setDebtBalance] = useState('');
  const [debtCreditLimit, setDebtCreditLimit] = useState('');
  const [debtTrackTerms, setDebtTrackTerms] = useState(false);
  const [debtInterest, setDebtInterest] = useState('');
  const [debtMonthly, setDebtMonthly] = useState('');
  const [debtDueDate, setDebtDueDate] = useState('');
  const [debtNote, setDebtNote] = useState('');

  // Receivable form
  const [showAddRec, setShowAddRec] = useState(false);
  const [recPerson, setRecPerson] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDueDate, setRecDueDate] = useState('');
  const [recNote, setRecNote] = useState('');

  const openNewAccount = () => {
    setEditingAcc(null);
    setAccName('');
    setAccType('bank');
    setAccInstitution('');
    setAccBalance('0');
    setAccBalanceSet(true);
    setAccRef('');
    setAccFxCode('USD');
    setAccFxAmount('');
    setAccFxRate('');
    setAccModalOpen(true);
  };

  const openEditAccount = (acc: Account) => {
    setEditingAcc(acc);
    setAccName(acc.name);
    setAccType(acc.type);
    setAccInstitution(acc.institution);
    setAccBalance(String(acc.balance));
    setAccBalanceSet(acc.balanceSet);
    setAccRef(acc.maskedRef);
    setAccFxCode(acc.currencyCode || 'USD');
    setAccFxAmount(
      acc.fxRateToKes && acc.fxRateToKes > 0
        ? String(Math.round((acc.balance / acc.fxRateToKes) * 100) / 100)
        : ''
    );
    setAccFxRate(acc.fxRateToKes ? String(acc.fxRateToKes) : '');
    setAccModalOpen(true);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;

    let finalBalance = parseFloat(accBalance) || 0;
    let fxRate: number | undefined;
    if (accType === 'foreign_currency') {
      const fAmt = parseFloat(accFxAmount) || 0;
      const fRate = parseFloat(accFxRate) || 0;
      if (fAmt > 0 && fRate > 0) {
        finalBalance = Math.round(fAmt * fRate * 100) / 100;
        fxRate = fRate;
      }
    }

    const payload: Omit<Account, 'id'> = {
      name: accName.trim(),
      type: accType,
      institution: accInstitution.trim() || 'Kenya',
      balance: accBalanceSet ? Math.round(finalBalance * 100) / 100 : 0,
      balanceSet: accBalanceSet,
      maskedRef: maskSensitiveRef(accRef),
      currencyCode: accType === 'foreign_currency' ? accFxCode : undefined,
      fxRateToKes: fxRate,
    };

    if (editingAcc) {
      updateAccount({ ...payload, id: editingAcc.id });
    } else {
      addAccount(payload);
    }
    setAccModalOpen(false);
  };

  const openNewDebt = () => {
    setEditingDebt(null);
    setDebtName('');
    setDebtType('M-Shwari');
    setDebtLender('');
    setDebtBalance('');
    setDebtCreditLimit('');
    setDebtTrackTerms(false);
    setDebtInterest('');
    setDebtMonthly('');
    setDebtDueDate('');
    setDebtNote('');
    setDebtModalOpen(true);
  };

  const openEditDebt = (d: Debt) => {
    setEditingDebt(d);
    setDebtName(d.name);
    setDebtType(d.debtType);
    setDebtLender(d.lender);
    setDebtBalance(String(d.balance));
    setDebtCreditLimit(d.creditLimit !== undefined ? String(d.creditLimit) : '');
    setDebtTrackTerms(d.trackTerms);
    setDebtInterest(d.interestRate !== undefined ? String(d.interestRate) : '');
    setDebtMonthly(d.monthlyRepayment !== undefined ? String(d.monthlyRepayment) : '');
    setDebtDueDate(d.dueDate || '');
    setDebtNote(d.note || '');
    setDebtModalOpen(true);
  };

  const handleSaveDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = parseFloat(debtBalance);
    if (!debtName.trim() || isNaN(bal) || bal < 0) return;

    const limitNum = parseFloat(debtCreditLimit);
    const payload: Omit<Debt, 'id'> = {
      name: debtName.trim(),
      debtType,
      lender: debtLender.trim() || debtType,
      balance: Math.round(bal * 100) / 100,
      creditLimit: !isNaN(limitNum) && limitNum > 0 ? Math.round(limitNum * 100) / 100 : undefined,
      trackTerms: debtTrackTerms,
      interestRate:
        debtTrackTerms && debtInterest ? parseFloat(debtInterest) : undefined,
      monthlyRepayment:
        debtTrackTerms && debtMonthly ? parseFloat(debtMonthly) : undefined,
      dueDate: debtTrackTerms && debtDueDate ? debtDueDate : undefined,
      note: debtNote.trim() || undefined,
    };

    if (editingDebt) {
      updateDebt({ ...payload, id: editingDebt.id });
    } else {
      addDebt(payload);
    }
    setDebtModalOpen(false);
  };

  const handleAddReceivable = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(recAmount);
    if (!recPerson.trim() || isNaN(amt) || amt <= 0) return;
    addReceivable({
      person: recPerson.trim(),
      amount: Math.round(amt * 100) / 100,
      dueDate: recDueDate || undefined,
      note: recNote.trim() || undefined,
      status: 'pending',
    });
    setRecPerson('');
    setRecAmount('');
    setRecDueDate('');
    setRecNote('');
    setShowAddRec(false);
  };

  const typeLabel = (t: AccountType) =>
    ACCOUNT_TYPES.find((item) => item.value === t)?.label || t;

  return (
    <div className="space-y-6">
      {/* Accounts Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
            Accounts &amp; Wallets
          </h2>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Total recorded assets: {maskCurrency(totals.totalAssets, isMasked)} · Supports M-Pesa, banks, SACCOs, chamas, pensions &amp; FX
          </p>
        </div>
        <button
          type="button"
          onClick={openNewAccount}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add account
        </button>
      </div>

      {/* Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.accounts.map((acc, idx) => (
          <div
            key={acc.id}
            className={`rounded-[20px] p-5 border flex flex-col justify-between gap-4 ${
              idx === 0
                ? 'bg-[#5B3DF5] text-white border-transparent'
                : 'bg-white dark:bg-[#1C1D2B] text-[#14151F] dark:text-[#F4F4F8] border-[#ECECF4] dark:border-[#27293B]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  className={`text-xs font-medium ${
                    idx === 0 ? 'text-white/75' : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                  }`}
                >
                  {typeLabel(acc.type)} · {acc.institution}
                </p>
                <h3 className="mt-1 text-base font-bold">{acc.name}</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditAccount(acc)}
                  aria-label={`Edit ${acc.name}`}
                  className={`p-2 rounded-full cursor-pointer ${
                    idx === 0
                      ? 'hover:bg-white/15 text-white'
                      : 'hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] text-[#6A6C7A]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                {state.accounts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteAccount(acc.id)}
                    aria-label={`Delete ${acc.name}`}
                    className={`p-2 rounded-full cursor-pointer ${
                      idx === 0
                        ? 'hover:bg-white/15 text-white/80'
                        : 'hover:bg-[#FFF4EF] text-[#C2410C]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-end justify-between gap-2">
              {acc.balanceSet ? (
                <div>
                  <p className="text-2xl font-extrabold tabular-nums">
                    {maskCurrency(acc.balance, isMasked)}
                  </p>
                  <p
                    className={`text-xs font-mono mt-0.5 ${
                      idx === 0 ? 'text-white/75' : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                    }`}
                  >
                    Ref {acc.maskedRef || '••••'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D6F53C]">
                    <AlertTriangle className="w-4 h-4" />
                    Balance not set
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => openEditAccount(acc)}
                      className="px-3.5 py-1.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
                    >
                      Set balance
                    </button>
                  </div>
                </div>
              )}
              <Wallet className="w-5 h-5 opacity-60" />
            </div>
          </div>
        ))}
      </div>

      {/* Debts Section */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#C2410C]" />
              <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Debts &amp; Loans
              </h2>
            </div>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Total debt: {maskCurrency(totals.totalDebts, isMasked)} · Turn on terms tracking only where needed
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAddTransaction('transfer')}
              className="px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
            >
              Record repayment
            </button>
            <button
              type="button"
              onClick={openNewDebt}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#14151F] dark:bg-[#D6F53C] text-white dark:text-[#14151F] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add debt
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
          {state.debts.map((debt) => (
            <div
              key={debt.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    {debt.name}
                  </span>
                  <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                    · {debt.debtType} · {debt.lender}
                  </span>
                </div>
                {debt.note && (
                  <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-0.5">
                    {debt.note}
                  </p>
                )}
                {debt.creditLimit && debt.creditLimit > 0 && (
                  <div className="mt-2 space-y-1 max-w-sm">
                    <div className="flex justify-between text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                      <span>
                        Used {maskCurrency(debt.balance, isMasked)} of{' '}
                        {maskCurrency(debt.creditLimit, isMasked)}
                      </span>
                      <span>
                        {maskCurrency(Math.max(0, debt.creditLimit - debt.balance), isMasked)}{' '}
                        available
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#ECECF4] dark:bg-[#27293B] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E2552E]"
                        style={{
                          width: `${Math.min((debt.balance / debt.creditLimit) * 100, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
                {debt.trackTerms && (
                  <p className="text-xs text-[#5B3DF5] dark:text-[#A594FF] mt-1">
                    Terms tracked:{' '}
                    {debt.interestRate !== undefined ? `${debt.interestRate}% APR` : 'Rate not set'}{' '}
                    ·{' '}
                    {debt.monthlyRepayment !== undefined
                      ? `${maskCurrency(debt.monthlyRepayment, isMasked)}/mo`
                      : 'Repayment not set'}{' '}
                    · {debt.dueDate ? `Due ${formatDisplayDate(debt.dueDate)}` : 'No due date'}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                <span className="text-base font-extrabold text-[#C2410C] dark:text-[#FCA582] tabular-nums mr-1">
                  {maskCurrency(debt.balance, isMasked)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    openAddTransaction('income', {
                      type: 'income',
                      borrowedDebtId: debt.id,
                      excludeFromIncome: true,
                      note: `Borrowed via ${debt.name}`,
                    })
                  }
                  className="px-3 py-1.5 rounded-full bg-[#EFEBFD] dark:bg-[#28224A] text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF] cursor-pointer"
                >
                  + Sent to me
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openAddTransaction('transfer', {
                      type: 'transfer',
                      toDebtId: debt.id,
                      note: `Repayment · ${debt.name}`,
                    })
                  }
                  className="px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                >
                  Pay
                </button>
                <button
                  type="button"
                  onClick={() => openEditDebt(debt)}
                  className="px-3 py-1.5 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteDebt(debt.id)}
                  aria-label={`Delete ${debt.name}`}
                  className="p-1.5 text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optional "Money owed to me" section */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <HandCoins className="w-4 h-4 text-[#15803D]" />
              <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Money owed to me
              </h2>
            </div>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Optional tracker for personal IOUs or reimbursements
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddRec(!showAddRec)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add entry
          </button>
        </div>

        {showAddRec && (
          <form
            onSubmit={handleAddReceivable}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3.5 rounded-[16px] bg-[#F7F7FB] dark:bg-[#14151F]"
          >
            <input
              type="text"
              required
              value={recPerson}
              onChange={(e) => setRecPerson(e.target.value)}
              placeholder="Person name"
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
            />
            <input
              type="number"
              step="0.01"
              required
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              placeholder="Amount (KSh)"
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
            />
            <input
              type="date"
              value={recDueDate}
              onChange={(e) => setRecDueDate(e.target.value)}
              className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-white dark:bg-[#1C1D2B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        {state.receivables.length === 0 ? (
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] py-2">
            No one owes you money right now. Use &ldquo;Add entry&rdquo; if you lend someone money and want a reminder.
          </p>
        ) : (
          <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
            {state.receivables.map((rec) => (
              <div
                key={rec.id}
                className="py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    {rec.person}{' '}
                    <span className="font-normal text-[#6A6C7A]">
                      ({rec.status})
                    </span>
                  </p>
                  {rec.dueDate && (
                    <p className="text-[#6A6C7A] dark:text-[#A0A3B5]">
                      Expected {formatDisplayDate(rec.dueDate)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                    {maskCurrency(rec.amount, isMasked)}
                  </span>
                  {rec.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          openAddTransaction('income', {
                            type: 'income',
                            amount: rec.amount,
                            fromReceivableId: rec.id,
                            excludeFromIncome: true,
                            note: `Repayment from ${rec.person}`,
                          })
                        }
                        className="px-2.5 py-1 rounded-full bg-[#EFEBFD] dark:bg-[#28224A] text-[#5B3DF5] dark:text-[#A996FF] font-semibold cursor-pointer"
                      >
                        Record payment
                      </button>
                      <button
                        type="button"
                        onClick={() => updateReceivable({ ...rec, status: 'settled' })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFFCF1] text-[#15803D] font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Settled
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteReceivable(rec.id)}
                    aria-label={`Remove ${rec.person}`}
                    className="p-1 text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Account Add/Edit Modal */}
      {accModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveAccount}
            className="w-full max-w-[460px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {editingAcc ? 'Edit Account' : 'Add Account'}
              </h3>
              <button
                type="button"
                onClick={() => setAccModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]"
              >
                <X className="w-5 h-5 text-[#6A6C7A]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#6A6C7A] mb-1">
                  Account type
                </label>
                <select
                  value={accType}
                  onChange={(e) => setAccType(e.target.value as AccountType)}
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                >
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#6A6C7A] mb-1">
                  Account name
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="e.g. Stima SACCO, M-Shwari Savings"
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Institution / Provider
                  </label>
                  <input
                    type="text"
                    value={accInstitution}
                    onChange={(e) => setAccInstitution(e.target.value)}
                    placeholder="Safaricom, KCB, CIC..."
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Last 4 digits (stored masked)
                  </label>
                  <input
                    type="text"
                    value={accRef}
                    onChange={(e) => setAccRef(e.target.value)}
                    placeholder="e.g. 4109"
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
              </div>

              {accType === 'foreign_currency' ? (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      Currency
                    </label>
                    <input
                      type="text"
                      value={accFxCode}
                      onChange={(e) => setAccFxCode(e.target.value.toUpperCase())}
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      FX Balance
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={accFxAmount}
                      onChange={(e) => setAccFxAmount(e.target.value)}
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      Rate → KSh
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={accFxRate}
                      onChange={(e) => setAccFxRate(e.target.value)}
                      placeholder="129.00"
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={accBalanceSet}
                      onChange={(e) => setAccBalanceSet(e.target.checked)}
                    />
                    <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                      Balance is known &amp; set
                    </span>
                  </label>
                  {accBalanceSet && (
                    <input
                      type="number"
                      step="0.01"
                      value={accBalance}
                      onChange={(e) => setAccBalance(e.target.value)}
                      placeholder="Balance in KSh"
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2.5 text-sm font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAccModalOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#6A6C7A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
              >
                Save account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Debt Add/Edit Modal */}
      {debtModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDebt}
            className="w-full max-w-[460px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {editingDebt ? 'Edit Debt' : 'Add Debt'}
              </h3>
              <button
                type="button"
                onClick={() => setDebtModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]"
              >
                <X className="w-5 h-5 text-[#6A6C7A]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Debt type
                  </label>
                  <select
                    value={debtType}
                    onChange={(e) => setDebtType(e.target.value as DebtType)}
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {DEBT_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Current balance (KSh)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={debtBalance}
                    onChange={(e) => setDebtBalance(e.target.value)}
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Label
                  </label>
                  <input
                    type="text"
                    required
                    value={debtName}
                    onChange={(e) => setDebtName(e.target.value)}
                    placeholder="e.g. HELB loan"
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Lender
                  </label>
                  <input
                    type="text"
                    value={debtLender}
                    onChange={(e) => setDebtLender(e.target.value)}
                    placeholder="HELB, NCBA, KCB..."
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
              </div>

              {(debtType === 'Fuliza' || debtType === 'Credit card') && (
                <div>
                  <label className="block font-semibold text-[#6A6C7A] mb-1">
                    Credit / Fuliza limit (KSh, optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={debtCreditLimit}
                    onChange={(e) => setDebtCreditLimit(e.target.value)}
                    placeholder="e.g. 500.00"
                    className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={debtTrackTerms}
                  onChange={(e) => setDebtTrackTerms(e.target.checked)}
                />
                <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  Track interest rate, monthly repayment &amp; due date
                </span>
              </label>

              {debtTrackTerms && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      Rate (% p.a.)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={debtInterest}
                      onChange={(e) => setDebtInterest(e.target.value)}
                      placeholder="4.0"
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      Monthly (KSh)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={debtMonthly}
                      onChange={(e) => setDebtMonthly(e.target.value)}
                      placeholder="1500"
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#6A6C7A] mb-1">
                      Due date
                    </label>
                    <input
                      type="date"
                      value={debtDueDate}
                      onChange={(e) => setDebtDueDate(e.target.value)}
                      className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#6A6C7A] mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={debtNote}
                  onChange={(e) => setDebtNote(e.target.value)}
                  className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDebtModalOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#6A6C7A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#5B3DF5] text-white text-xs font-bold cursor-pointer"
              >
                Save debt
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
