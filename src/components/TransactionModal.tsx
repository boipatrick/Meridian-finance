import { Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod, TransactionType } from '../types/finance';
import { formatCurrency } from '../utils/calculations';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Send Money',
  'Paybill',
  'Buy Goods (Till)',
  'Pochi la Biashara',
  'Cash',
];

type InflowMode = 'regular' | 'receivable' | 'borrowed';

export function TransactionModal() {
  const {
    state,
    txModal,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addDebt,
  } = useFinance();

  const editing = txModal.editingTransaction;

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [transferTarget, setTransferTarget] = useState<string>(''); // "acc:<id>" or "debt:<id>"
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Send Money');
  const [mpesaCode, setMpesaCode] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [fundedByDebtId, setFundedByDebtId] = useState('');
  const [inflowMode, setInflowMode] = useState<InflowMode>('regular');
  const [fromReceivableId, setFromReceivableId] = useState('');
  const [borrowedDebtId, setBorrowedDebtId] = useState('');
  const [newLenderName, setNewLenderName] = useState('');
  const [excludeFromIncome, setExcludeFromIncome] = useState(false);
  const [applyFulizaSweep, setApplyFulizaSweep] = useState(true);
  const [error, setError] = useState('');

  const filteredCategories = useMemo(() => {
    if (type === 'transfer') return [];
    return state.categories.filter((c) => c.type === type);
  }, [state.categories, type]);

  const activeReceivables = useMemo(
    () =>
      state.receivables.filter(
        (r) => r.status === 'pending' || r.id === editing?.fromReceivableId
      ),
    [state.receivables, editing?.fromReceivableId]
  );

  const fulizaDebt = useMemo(
    () => state.debts.find((d) => d.debtType === 'Fuliza' && d.balance > 0),
    [state.debts]
  );

  useEffect(() => {
    if (!txModal.isOpen) return;
    setError('');

    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setAccountId(editing.accountId);
      if (editing.toDebtId) {
        setTransferTarget(`debt:${editing.toDebtId}`);
      } else if (editing.toAccountId) {
        setTransferTarget(`acc:${editing.toAccountId}`);
      } else {
        const second = state.accounts.find((a) => a.id !== editing.accountId);
        setTransferTarget(second ? `acc:${second.id}` : '');
      }
      setCategoryId(editing.categoryId);
      setPaymentMethod(editing.paymentMethod || 'Send Money');
      setMpesaCode(editing.mpesaCode || '');
      setFeeAmount(editing.feeAmount ? String(editing.feeAmount) : '');
      setDate(editing.date);
      setNote(editing.note);
      setFundedByDebtId(editing.fundedByDebtId || '');

      if (editing.borrowedDebtId) {
        setInflowMode('borrowed');
        setBorrowedDebtId(editing.borrowedDebtId);
        setFromReceivableId('');
      } else if (editing.fromReceivableId) {
        setInflowMode('receivable');
        setFromReceivableId(editing.fromReceivableId);
        setBorrowedDebtId('');
      } else {
        setInflowMode('regular');
        setFromReceivableId('');
        setBorrowedDebtId('');
      }
      setNewLenderName('');
      setExcludeFromIncome(Boolean(editing.excludeFromIncome));
      setApplyFulizaSweep(!editing.skipAutoFulizaSweep);
    } else {
      const prefill = txModal.prefill;
      const initialType = prefill?.type || txModal.defaultType;
      setType(initialType);
      setAmount(prefill?.amount ? String(prefill.amount) : '');
      const defaultAcc = prefill?.accountId || state.accounts[0]?.id || '';
      const secondAcc =
        state.accounts.find((a) => a.id !== defaultAcc)?.id ||
        state.accounts[1]?.id ||
        '';
      setAccountId(defaultAcc);
      if (prefill?.toDebtId) {
        setTransferTarget(`debt:${prefill.toDebtId}`);
      } else if (prefill?.toAccountId) {
        setTransferTarget(`acc:${prefill.toAccountId}`);
      } else {
        setTransferTarget(secondAcc ? `acc:${secondAcc}` : '');
      }
      const cats = state.categories.filter(
        (c) => c.type === (initialType === 'income' ? 'income' : 'expense')
      );
      setCategoryId(prefill?.categoryId || cats[0]?.id || '');
      setPaymentMethod(prefill?.paymentMethod || 'Send Money');
      setMpesaCode(prefill?.mpesaCode || '');
      setFeeAmount('');
      setDate(prefill?.date || new Date().toISOString().slice(0, 10));
      setNote(prefill?.note || '');
      setFundedByDebtId(prefill?.fundedByDebtId || '');

      if (prefill?.borrowedDebtId) {
        setInflowMode('borrowed');
        setBorrowedDebtId(prefill.borrowedDebtId);
        setFromReceivableId('');
        setExcludeFromIncome(prefill.excludeFromIncome ?? true);
      } else if (prefill?.fromReceivableId) {
        setInflowMode('receivable');
        setFromReceivableId(prefill.fromReceivableId);
        setBorrowedDebtId('');
        setExcludeFromIncome(prefill.excludeFromIncome ?? true);
      } else {
        setInflowMode('regular');
        setFromReceivableId(activeReceivables[0]?.id || '');
        setBorrowedDebtId(state.debts[0]?.id || '');
        setExcludeFromIncome(Boolean(prefill?.excludeFromIncome));
      }
      setNewLenderName('');
      setApplyFulizaSweep(!prefill?.skipAutoFulizaSweep);
    }
  }, [
    txModal.isOpen,
    txModal.defaultType,
    txModal.prefill,
    editing,
    state.accounts,
    state.categories,
    state.debts,
    activeReceivables,
  ]);

  useEffect(() => {
    if (type === 'transfer') return;
    const valid = filteredCategories.some((c) => c.id === categoryId);
    if (!valid && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, filteredCategories, categoryId]);

  const incomingTargetAccountId =
    type === 'income'
      ? accountId
      : type === 'transfer' && transferTarget.startsWith('acc:')
      ? transferTarget.slice(4)
      : '';
  const incomingTargetAccount = state.accounts.find((a) => a.id === incomingTargetAccountId);
  const numericAmountPreview = parseFloat(amount) || 0;
  const isFulizaAdvance =
    type === 'income' &&
    inflowMode === 'borrowed' &&
    state.debts.find((d) => d.id === borrowedDebtId)?.debtType === 'Fuliza';
  const showFulizaSweepPreview =
    Boolean(fulizaDebt) &&
    incomingTargetAccount?.type === 'mpesa_wallet' &&
    !isFulizaAdvance &&
    numericAmountPreview > 0 &&
    !editing;
  const fulizaSweptAmount =
    showFulizaSweepPreview && applyFulizaSweep && fulizaDebt
      ? Math.round(Math.min(fulizaDebt.balance, numericAmountPreview) * 100) / 100
      : 0;
  const mpesaNetCash =
    Math.round((numericAmountPreview - fulizaSweptAmount) * 100) / 100;

  const handleInflowModeChange = (mode: InflowMode) => {
    setInflowMode(mode);
    if (mode === 'regular') {
      setExcludeFromIncome(false);
    } else if (mode === 'receivable') {
      setExcludeFromIncome(true);
      if (!fromReceivableId && activeReceivables[0]) {
        setFromReceivableId(activeReceivables[0].id);
      }
    } else if (mode === 'borrowed') {
      setExcludeFromIncome(true);
      if (!borrowedDebtId && state.debts[0]) {
        setBorrowedDebtId(state.debts[0].id);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter an amount greater than 0.');
      return;
    }
    if (!accountId) {
      setError('Please select an account.');
      return;
    }

    let toAccountId: string | undefined;
    let toDebtId: string | undefined;
    if (type === 'transfer') {
      if (transferTarget.startsWith('acc:')) {
        toAccountId = transferTarget.slice(4);
        if (toAccountId === accountId) {
          setError('Destination account must differ from source account.');
          return;
        }
      } else if (transferTarget.startsWith('debt:')) {
        toDebtId = transferTarget.slice(5);
      } else {
        setError('Please choose a destination account or debt.');
        return;
      }
    } else if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    let resolvedReceivableId: string | undefined;
    let resolvedBorrowedDebtId: string | undefined;

    if (type === 'income' && inflowMode === 'receivable') {
      if (!fromReceivableId) {
        setError('Please select who is repaying you from your Money owed to me list.');
        return;
      }
      resolvedReceivableId = fromReceivableId;
    }

    if (type === 'income' && inflowMode === 'borrowed') {
      if (borrowedDebtId === '__new__') {
        const cleanLender = newLenderName.trim();
        if (!cleanLender) {
          setError('Enter the lender or person name for this new debt.');
          return;
        }
        const created = addDebt({
          name: `${cleanLender} (loan)`,
          debtType: 'Friends and family',
          lender: cleanLender,
          balance: 0,
          trackTerms: false,
          note: 'Created when recording money sent as a loan',
        });
        resolvedBorrowedDebtId = created.id;
      } else if (!borrowedDebtId) {
        setError('Please select which debt or credit line this money adds to.');
        return;
      } else {
        resolvedBorrowedDebtId = borrowedDebtId;
      }
    }

    const cleanCode = mpesaCode.trim().toUpperCase();
    if (cleanCode && !editing) {
      const duplicate = state.transactions.find(
        (t) => t.mpesaCode && t.mpesaCode.toUpperCase() === cleanCode
      );
      if (duplicate) {
        setError(`Duplicate M-Pesa code ${cleanCode} already recorded on ${duplicate.date}.`);
        return;
      }
    }

    const numericFee = feeAmount ? parseFloat(feeAmount) : 0;
    if (isNaN(numericFee) || numericFee < 0) {
      setError('Transaction fee cannot be negative.');
      return;
    }

    const defaultNote =
      toDebtId
        ? 'Debt repayment'
        : type === 'transfer'
        ? 'Account transfer'
        : resolvedBorrowedDebtId
        ? `Borrowed via ${
            borrowedDebtId === '__new__'
              ? newLenderName.trim()
              : state.debts.find((d) => d.id === resolvedBorrowedDebtId)?.name || 'Debt'
          }`
        : resolvedReceivableId
        ? `Repayment from ${
            state.receivables.find((r) => r.id === resolvedReceivableId)?.person || 'debtor'
          }`
        : 'Transaction';

    const payload = {
      type,
      amount: Math.round(numericAmount * 100) / 100,
      accountId,
      toAccountId,
      toDebtId,
      fundedByDebtId: type === 'expense' && fundedByDebtId ? fundedByDebtId : undefined,
      fromReceivableId: resolvedReceivableId,
      borrowedDebtId: resolvedBorrowedDebtId,
      excludeFromIncome:
        type === 'income' && (inflowMode !== 'regular' ? excludeFromIncome : false)
          ? true
          : undefined,
      skipAutoFulizaSweep:
        (type === 'income' || type === 'transfer') && !applyFulizaSweep
          ? true
          : undefined,
      categoryId: type === 'transfer' ? 'cat-other' : categoryId,
      paymentMethod,
      mpesaCode: cleanCode || undefined,
      feeAmount: numericFee > 0 ? Math.round(numericFee * 100) / 100 : undefined,
      date,
      note: note.trim() || defaultNote,
    };

    if (editing) {
      updateTransaction({ ...payload, id: editing.id });
    } else {
      addTransaction(payload);
    }
    closeTransactionModal();
  };

  const handleDelete = () => {
    if (!editing) return;
    deleteTransaction(editing.id);
    closeTransactionModal();
  };

  return (
    <AnimatePresence>
      {txModal.isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#14151F]/40 dark:bg-black/60 backdrop-blur-[2px]"
            onClick={closeTransactionModal}
          />

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-[520px] bg-white dark:bg-[#171823] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#ECECF4] dark:bg-[#27293B] mx-auto mb-4" />

            <div className="flex items-center justify-between mb-5">
              <h2 id="tx-modal-title" className="text-xl font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {editing ? 'Edit transaction' : 'Add transaction'}
              </h2>
              <button
                type="button"
                onClick={closeTransactionModal}
                aria-label="Close transaction modal"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] dark:text-[#A0A3B5] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Type segmented control */}
              <div
                role="group"
                aria-label="Transaction type"
                className="grid grid-cols-3 gap-1.5 p-1 bg-[#F7F7FB] dark:bg-[#1E202E] rounded-full border border-[#ECECF4] dark:border-[#27293B]"
              >
                {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => {
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`py-2 px-3 rounded-full text-sm font-semibold capitalize transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#5B3DF5] text-white'
                          : 'text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8]'
                      }`}
                    >
                      {t === 'income' ? 'Money in' : t}
                    </button>
                  );
                })}
              </div>

              {/* Amount & Fee */}
              <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-3">
                <div>
                  <label htmlFor="tx-amount" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    Amount (KSh)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6A6C7A] dark:text-[#A0A3B5]">
                      KSh
                    </span>
                    <input
                      id="tx-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] pl-12 pr-3.5 py-2.5 text-lg font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="tx-fee" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    Fee (optional, KSh)
                  </label>
                  <input
                    id="tx-fee"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    disabled={Boolean(editing)}
                    className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#14151F] dark:text-[#F4F4F8] outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              {Number(feeAmount) > 0 && !editing && (
                <p className="text-xs text-[#5B3DF5] dark:text-[#A996FF] bg-[#EFEBFD] dark:bg-[#28224A] rounded-[12px] px-3 py-2">
                  A separate KSh {Number(feeAmount).toFixed(2)} expense will be logged under{' '}
                  <strong>Bank &amp; mobile charges</strong> and linked to this entry.
                </p>
              )}

              {/* Account(s) / Debt repayment */}
              <div className={type === 'transfer' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                <div>
                  <label htmlFor="tx-account" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    {type === 'transfer' ? 'From account' : type === 'income' ? 'Received into account' : 'Account'}
                  </label>
                  <select
                    id="tx-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                  >
                    {state.accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.maskedRef})
                      </option>
                    ))}
                  </select>
                </div>

                {type === 'expense' && state.debts.length > 0 && (
                  <div className="mt-3">
                    <label htmlFor="tx-fuliza-source" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                      Fuliza / Credit funding (optional)
                    </label>
                    <select
                      id="tx-fuliza-source"
                      value={fundedByDebtId}
                      onChange={(e) => setFundedByDebtId(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                    >
                      <option value="">Use account balance directly</option>
                      {state.debts.map((d) => (
                        <option key={d.id} value={d.id}>
                          Funded by {d.name} ({d.debtType}) · adds to debt
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {type === 'transfer' && (
                  <div>
                    <label htmlFor="tx-to" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                      To account or debt
                    </label>
                    <select
                      id="tx-to"
                      value={transferTarget}
                      onChange={(e) => setTransferTarget(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                    >
                      <optgroup label="Your accounts">
                        {state.accounts.map((acc) => (
                          <option key={acc.id} value={`acc:${acc.id}`}>
                            {acc.name}
                          </option>
                        ))}
                      </optgroup>
                      {state.debts.length > 0 && (
                        <optgroup label="Pay off debt (incl. Fuliza)">
                          {state.debts.map((debt) => (
                            <option key={debt.id} value={`debt:${debt.id}`}>
                              Pay {debt.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                )}
              </div>

              {/* Income / Money-in debt & Fuliza options */}
              {type === 'income' && (
                <div className="rounded-[16px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] p-3.5 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                      Is this earned income or debt-related?
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'regular', label: 'Earned income' },
                          { id: 'receivable', label: 'Paid back to me' },
                          { id: 'borrowed', label: 'Debt sent to me' },
                        ] as { id: InflowMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleInflowModeChange(opt.id)}
                          className={`py-2 px-2 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                            inflowMode === opt.id
                              ? 'bg-[#5B3DF5] text-white'
                              : 'bg-white dark:bg-[#171823] text-[#6A6C7A] dark:text-[#A0A3B5] border border-[#ECECF4] dark:border-[#27293B]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inflowMode === 'receivable' && (
                    <div className="space-y-2">
                      <label
                        htmlFor="tx-receivable"
                        className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]"
                      >
                        Select person who owed you
                      </label>
                      {activeReceivables.length === 0 ? (
                        <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                          No pending &ldquo;Money owed to me&rdquo; entries yet. Add one under Accounts → Money owed to me.
                        </p>
                      ) : (
                        <select
                          id="tx-receivable"
                          value={fromReceivableId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setFromReceivableId(nextId);
                            const rec = state.receivables.find((r) => r.id === nextId);
                            if (rec && !amount) setAmount(String(rec.amount));
                            if (rec && !note) setNote(`Repayment from ${rec.person}`);
                          }}
                          className="w-full rounded-[12px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
                        >
                          <option value="">Choose receivable...</option>
                          {activeReceivables.map((rec) => (
                            <option key={rec.id} value={rec.id}>
                              {rec.person} · {formatCurrency(rec.amount)} owed
                            </option>
                          ))}
                        </select>
                      )}
                      <label className="flex items-center gap-2 text-xs text-[#6A6C7A] dark:text-[#A0A3B5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={excludeFromIncome}
                          onChange={(e) => setExcludeFromIncome(e.target.checked)}
                        />
                        <span>Treat as loan recovery (exclude from earned monthly income)</span>
                      </label>
                    </div>
                  )}

                  {inflowMode === 'borrowed' && (
                    <div className="space-y-2.5">
                      <div>
                        <label
                          htmlFor="tx-borrowed-debt"
                          className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1"
                        >
                          Select debt or Fuliza facility
                        </label>
                        <select
                          id="tx-borrowed-debt"
                          value={borrowedDebtId}
                          onChange={(e) => setBorrowedDebtId(e.target.value)}
                          className="w-full rounded-[12px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
                        >
                          <option value="">Choose existing debt...</option>
                          {state.debts.map((debt) => (
                            <option key={debt.id} value={debt.id}>
                              {debt.name} ({debt.debtType}) · Bal {formatCurrency(debt.balance)}
                            </option>
                          ))}
                          <option value="__new__">+ New lender / friend who lent me</option>
                        </select>
                      </div>

                      {borrowedDebtId === '__new__' && (
                        <input
                          type="text"
                          value={newLenderName}
                          onChange={(e) => setNewLenderName(e.target.value)}
                          placeholder="Lender name (e.g. Brian, Chama loan)"
                          className="w-full rounded-[12px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                        />
                      )}

                      <p className="text-[11px] leading-relaxed text-[#6A6C7A] dark:text-[#A0A3B5]">
                        Credits your account balance and adds to your debt balance. Fuliza and borrowed funds are excluded from earned income by default so your savings rate stays accurate.
                      </p>

                      <label className="flex items-center gap-2 text-xs text-[#14151F] dark:text-[#F4F4F8] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={excludeFromIncome}
                          onChange={(e) => setExcludeFromIncome(e.target.checked)}
                        />
                        <span>Exclude borrowed debt / Fuliza from earned income (Recommended)</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Fuliza M-Pesa Auto-Sweep Preview */}
              {showFulizaSweepPreview && fulizaDebt && (
                <div className="rounded-[14px] bg-[#FFFBEB] dark:bg-[#33270E] border border-[#FDE68A] dark:border-[#785314] p-3 text-xs space-y-2">
                  <p className="font-semibold text-[#92400E] dark:text-[#FCD34D]">
                    Fuliza auto-repay preview ({formatCurrency(fulizaDebt.balance)} owed)
                  </p>
                  <p className="text-[#78350F] dark:text-[#FDE68A]/90 tabular-nums">
                    {applyFulizaSweep
                      ? `${formatCurrency(fulizaSweptAmount)} clears Fuliza first · ${formatCurrency(
                          mpesaNetCash
                        )} lands in M-Pesa.`
                      : `Auto-sweep skipped · full ${formatCurrency(
                          numericAmountPreview
                        )} added to M-Pesa.`}
                  </p>
                  <label className="flex items-center gap-2 text-[#78350F] dark:text-[#FDE68A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyFulizaSweep}
                      onChange={(e) => setApplyFulizaSweep(e.target.checked)}
                    />
                    <span>Apply Safaricom Fuliza auto-deduction</span>
                  </label>
                </div>
              )}

              {/* Payment Method & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-method" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    Payment method
                  </label>
                  <select
                    id="tx-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {type !== 'transfer' ? (
                  <div>
                    <label htmlFor="tx-category" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                      Category
                    </label>
                    <select
                      id="tx-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                    >
                      {filteredCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="flex items-center px-3.5 py-2.5 rounded-[14px] bg-[#EFEBFD] dark:bg-[#28224A] text-xs font-medium text-[#5B3DF5] dark:text-[#A996FF]">
                    Transfers &amp; debt payments do not count as income or expense.
                  </div>
                )}
              </div>

              {/* Date & M-Pesa Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-date" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    Date
                  </label>
                  <input
                    id="tx-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="tx-code" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                    M-Pesa code (optional)
                  </label>
                  <input
                    id="tx-code"
                    type="text"
                    maxLength={20}
                    placeholder="e.g. SL48K92X1P"
                    value={mpesaCode}
                    onChange={(e) => setMpesaCode(e.target.value)}
                    className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium uppercase text-[#14151F] dark:text-[#F4F4F8] outline-none"
                  />
                </div>
              </div>

              {/* Note */}
              <div>
                <label htmlFor="tx-note" className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1.5">
                  Note
                </label>
                <input
                  id="tx-note"
                  type="text"
                  placeholder="Merchant, recipient, or description"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] focus:border-[#5B3DF5] px-3.5 py-2.5 text-sm font-medium text-[#14151F] dark:text-[#F4F4F8] outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {editing ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete transaction"
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-[#ECECF4] dark:border-[#27293B] hover:bg-[#FFF5F2] dark:hover:bg-[#2F1A18] text-sm font-semibold text-[#C2410C] dark:text-[#FB923C] cursor-pointer"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={closeTransactionModal}
                    className="px-5 py-3 rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  className="flex-1 sm:flex-initial px-6 py-3 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-sm font-semibold text-[#14151F] transition-colors cursor-pointer"
                >
                  {editing ? 'Save changes' : 'Save transaction'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
