import { useMemo, useState } from 'react';
import {
  ClipboardPaste,
  FileSpreadsheet,
  Plus,
  Search,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod, Transaction, TransactionType } from '../types/finance';
import {
  formatDisplayDate,
  isDateInCycle,
  maskCurrency,
} from '../utils/calculations';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Send Money',
  'Paybill',
  'Buy Goods (Till)',
  'Pochi la Biashara',
  'Cash',
];

export function HistoryPage() {
  const {
    state,
    selectedCycleId,
    activeCycleBounds,
    openAddTransaction,
    openEditTransaction,
    setIsSmsModalOpen,
    setIsImportModalOpen,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;

  const [searchQuery, setSearchQuery] = useState('');
  const [cycleScope, setCycleScope] = useState<'cycle' | 'all'>('cycle');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(100);

  const filtered = useMemo(() => {
    return state.transactions
      .filter((tx) => {
        if (
          cycleScope === 'cycle' &&
          !isDateInCycle(tx.date, activeCycleBounds.start, activeCycleBounds.end)
        ) {
          return false;
        }
        if (
          accountFilter !== 'all' &&
          tx.accountId !== accountFilter &&
          tx.toAccountId !== accountFilter
        ) {
          return false;
        }
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) {
          return false;
        }
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (methodFilter !== 'all' && tx.paymentMethod !== methodFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const catName =
            state.categories.find((c) => c.id === tx.categoryId)?.name.toLowerCase() || '';
          const accName =
            state.accounts.find((a) => a.id === tx.accountId)?.name.toLowerCase() || '';
          return (
            tx.note.toLowerCase().includes(q) ||
            (tx.mpesaCode || '').toLowerCase().includes(q) ||
            catName.includes(q) ||
            accName.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [
    state.transactions,
    state.categories,
    state.accounts,
    cycleScope,
    activeCycleBounds,
    accountFilter,
    categoryFilter,
    typeFilter,
    methodFilter,
    searchQuery,
  ]);

  const visibleTransactions = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of visibleTransactions) {
      const list = map.get(tx.date) || [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries());
  }, [visibleTransactions]);

  return (
    <div className="space-y-5">
      {/* Top action bar */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Transaction History
            </h2>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Click any entry to edit, or import directly from M-Pesa / KCB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSmsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:border-[#5B3DF5] cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#5B3DF5]" />
              Paste SMS
            </button>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#2E3044] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:border-[#5B3DF5] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#5B3DF5]" />
              Import statement
            </button>
            <button
              type="button"
              onClick={() => openAddTransaction('expense')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add transaction
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#6A6C7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search note, M-Pesa code, category..."
              className="w-full rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] pl-9 pr-4 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
          </div>

          <select
            value={cycleScope}
            onChange={(e) => setCycleScope(e.target.value as 'cycle' | 'all')}
            aria-label="Date scope"
            className="rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
          >
            <option value="cycle">Selected cycle ({selectedCycleId})</option>
            <option value="all">All dates</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TransactionType | 'all')}
            aria-label="Filter by type"
            className="rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
          >
            <option value="all">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
            <option value="transfer">Transfers &amp; Debt Pay</option>
          </select>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            aria-label="Filter by account"
            className="rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
          >
            <option value="all">All accounts</option>
            {state.accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as PaymentMethod | 'all')}
            aria-label="Filter by payment method"
            className="rounded-full border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-xs font-medium text-[#14151F] dark:text-[#F4F4F8]"
          >
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Category quick filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#5B3DF5] text-white'
                : 'bg-[#F7F7FB] dark:bg-[#14151F] text-[#6A6C7A] dark:text-[#A0A3B5]'
            }`}
          >
            All categories
          </button>
          {state.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-[#5B3DF5] text-white'
                  : 'bg-[#F7F7FB] dark:bg-[#14151F] text-[#6A6C7A] dark:text-[#A0A3B5]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Transaction List */}
      {grouped.length === 0 ? (
        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
            {state.transactions.length === 0
              ? 'No transactions yet'
              : 'No transactions match your filters'}
          </p>
          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] max-w-md mx-auto">
            {state.transactions.length === 0
              ? 'Record your first spend, paste an M-Pesa/KCB SMS, or upload a CSV/PDF statement.'
              : 'Try switching to All dates or clearing a category/search filter.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => openAddTransaction('expense')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add transaction
            </button>
            <button
              type="button"
              onClick={() => setIsSmsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Paste SMS
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, items]) => (
            <div
              key={dateKey}
              className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] overflow-hidden"
            >
              <div className="px-5 py-3 bg-[#F7F7FB] dark:bg-[#14151F] border-b border-[#ECECF4] dark:border-[#27293B] flex items-center justify-between text-xs font-bold text-[#6A6C7A] dark:text-[#A0A3B5]">
                <span>{formatDisplayDate(dateKey)}</span>
                <span>{items.length} entr{items.length === 1 ? 'y' : 'ies'}</span>
              </div>

              <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
                {items.map((tx) => {
                  const cat = state.categories.find((c) => c.id === tx.categoryId);
                  const acc = state.accounts.find((a) => a.id === tx.accountId);
                  const toAcc = tx.toAccountId
                    ? state.accounts.find((a) => a.id === tx.toAccountId)
                    : undefined;
                  const toDebt = tx.toDebtId
                    ? state.debts.find((d) => d.id === tx.toDebtId)
                    : undefined;

                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => openEditTransaction(tx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#F7F7FB] dark:hover:bg-[#14151F] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[#14151F] shrink-0"
                          style={{ backgroundColor: cat?.color || '#ECECF4' }}
                        >
                          <CategoryIcon icon={cat?.icon || 'tag'} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                              {tx.note}
                            </p>
                            {tx.mpesaCode && (
                              <span className="font-mono text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                                {tx.mpesaCode}
                              </span>
                            )}
                            {tx.isFeeEntry && (
                              <span className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FCA582]">
                                Auto-fee
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] truncate">
                            {tx.type === 'transfer'
                              ? `${acc?.name || 'Account'} → ${
                                  toAcc?.name || toDebt?.name || 'Transfer'
                                }`
                              : `${cat?.name || 'Category'} · ${acc?.name || 'Account'}`}{' '}
                            · {tx.paymentMethod}
                            {tx.fundedByDebtId ? ' · Fuliza' : ''}
                            {tx.borrowedDebtId ? ' · Debt sent to me (excluded from income)' : ''}
                            {tx.fromReceivableId ? ' · Receivable repaid' : ''}
                            {tx.autoFulizaRepaid && tx.autoFulizaRepaid > 0
                              ? ` · Auto-cleared ${maskCurrency(tx.autoFulizaRepaid, isMasked)} Fuliza`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-extrabold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : tx.type === 'transfer'
                              ? 'text-[#5B3DF5] dark:text-[#A594FF]'
                              : 'text-[#14151F] dark:text-[#F4F4F8]'
                          }`}
                        >
                          {tx.type === 'income'
                            ? '+'
                            : tx.type === 'expense'
                            ? '-'
                            : ''}
                          {maskCurrency(tx.amount, isMasked)}
                        </span>
                        {tx.feeAmount && tx.feeAmount > 0 && (
                          <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
                            Fee {maskCurrency(tx.feeAmount, isMasked)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {filtered.length > visibleCount && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 100)}
                className="px-5 py-2.5 rounded-full bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] hover:border-[#5B3DF5] text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8] cursor-pointer"
              >
                Show 100 more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
