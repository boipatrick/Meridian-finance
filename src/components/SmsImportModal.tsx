import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod, TransactionType } from '../types/finance';
import { formatCurrency, formatDisplayDate } from '../utils/calculations';
import { parseSmsBatch, ParsedTransactionDraft } from '../utils/parsers';
import { PWAInstallButton } from './PWAInstallButton';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Send Money',
  'Paybill',
  'Buy Goods (Till)',
  'Pochi la Biashara',
  'Cash',
];

interface EditableBatchItem {
  id: string;
  selected: boolean;
  isDuplicate: boolean;
  duplicateReason?: string;
  source: ParsedTransactionDraft['source'];
  type: TransactionType;
  amount: string;
  feeAmount: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  paymentMethod: PaymentMethod;
  mpesaCode: string;
  date: string;
  timeStr?: string;
  note: string;
  balanceAfter?: number;
  fundedByFuliza: boolean;
  incomeRelation: 'regular' | 'receivable' | 'borrowed';
  fromReceivableId: string;
  borrowedDebtId: string;
}

function timeToMinutes(timeStr?: string): number {
  if (!timeStr) return -1;
  const m = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return -1;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const ampm = m[3]?.toUpperCase();
  if (ampm === 'PM' && hh < 12) hh += 12;
  if (ampm === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export function SmsImportModal() {
  const {
    state,
    isSmsModalOpen,
    setIsSmsModalOpen,
    sharedSmsDraft,
    setSharedSmsDraft,
    importTransactionsBatch,
    updateAccount,
  } = useFinance();

  const [smsText, setSmsText] = useState('');
  const [items, setItems] = useState<EditableBatchItem[]>([]);
  const [parseError, setParseError] = useState('');
  const [receivedViaShare, setReceivedViaShare] = useState(false);
  const [syncBalanceFromSms, setSyncBalanceFromSms] = useState(true);

  const fulizaDebt = state.debts.find((d) => d.debtType === 'Fuliza');

  const buildEditableItems = useCallback(
    (rawText: string): EditableBatchItem[] => {
      const drafts = parseSmsBatch(rawText, state.transactions, state.categories);
      const kcbAcc =
        state.accounts.find((a) => a.type === 'bank')?.id ||
        state.accounts[0]?.id ||
        '';
      const mpesaAcc =
        state.accounts.find((a) => a.type === 'mpesa_wallet')?.id ||
        state.accounts[0]?.id ||
        '';

      return drafts.map((draft) => {
        const defaultAcc = draft.source === 'kcb_sms' ? kcbAcc : mpesaAcc;
        const otherAcc =
          state.accounts.find((a) => a.id !== defaultAcc)?.id ||
          state.accounts[0]?.id ||
          '';

        return {
          id: draft.id,
          selected: !draft.isDuplicate,
          isDuplicate: draft.isDuplicate,
          duplicateReason: draft.duplicateReason,
          source: draft.source,
          type: draft.type,
          amount: String(draft.amount),
          feeAmount: draft.feeAmount ? String(draft.feeAmount) : '',
          accountId: defaultAcc,
          toAccountId: otherAcc,
          categoryId:
            draft.suggestedCategoryId ||
            state.categories.find(
              (c) => c.type === (draft.type === 'income' ? 'income' : 'expense')
            )?.id ||
            'cat-other',
          paymentMethod: draft.paymentMethod,
          mpesaCode: draft.mpesaCode || '',
          date: draft.date,
          timeStr: draft.timeStr,
          note: draft.note,
          balanceAfter: draft.balanceAfter,
          fundedByFuliza: Boolean(fulizaDebt && draft.likelyFuliza),
          incomeRelation: 'regular',
          fromReceivableId: '',
          borrowedDebtId: '',
        };
      });
    },
    [state.transactions, state.categories, state.accounts, fulizaDebt]
  );

  // Consume Web Share Target draft automatically when modal opens
  useEffect(() => {
    if (!isSmsModalOpen || !sharedSmsDraft) return;
    setSmsText(sharedSmsDraft);
    setReceivedViaShare(true);
    setParseError('');
    const parsed = buildEditableItems(sharedSmsDraft);
    setItems(parsed);
    if (parsed.length === 0) {
      setParseError(
        'Could not detect a KSh amount in the shared text. Edit the message below and tap Extract.'
      );
    } else {
      setSyncBalanceFromSms(parsed.some((p) => p.balanceAfter !== undefined));
    }
    setSharedSmsDraft(null);
  }, [isSmsModalOpen, sharedSmsDraft, buildEditableItems, setSharedSmsDraft]);

  const selectedItems = useMemo(
    () => items.filter((item) => item.selected),
    [items]
  );

  const duplicateCount = useMemo(
    () => items.filter((item) => item.isDuplicate).length,
    [items]
  );

  // Find the chronologically latest selected item with an explicit balanceAfter
  const latestBalanceTarget = useMemo(() => {
    const withBalance = selectedItems.filter(
      (i) => i.balanceAfter !== undefined
    );
    if (withBalance.length === 0) return null;

    const sorted = [...withBalance].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return timeToMinutes(b.timeStr) - timeToMinutes(a.timeStr);
    });
    const top = sorted[0];
    const targetAcc = state.accounts.find((a) => a.id === top.accountId);
    if (!targetAcc || top.balanceAfter === undefined) return null;
    return {
      account: targetAcc,
      balance: top.balanceAfter,
    };
  }, [selectedItems, state.accounts]);

  if (!isSmsModalOpen) return null;

  const handleClose = () => {
    setIsSmsModalOpen(false);
    setSmsText('');
    setItems([]);
    setParseError('');
    setReceivedViaShare(false);
  };

  const handleParse = (overrideText?: string) => {
    const sourceText = overrideText ?? smsText;
    setParseError('');
    const parsed = buildEditableItems(sourceText);
    if (parsed.length === 0) {
      setItems([]);
      setParseError(
        'Could not detect any KSh amounts. Paste one or more full M-Pesa, KCB, or WhatsApp-forwarded SMS messages.'
      );
      return;
    }
    setItems(parsed);
    setSyncBalanceFromSms(parsed.some((p) => p.balanceAfter !== undefined));
  };

  const handlePasteFromClipboard = async () => {
    setParseError('');
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        setParseError('Your clipboard is empty.');
        return;
      }
      setSmsText(clip);
      handleParse(clip);
    } catch {
      setParseError(
        'Clipboard access was blocked by the browser. Long-press inside the box and choose Paste.'
      );
    }
  };

  const updateItem = (
    id: string,
    patch: Partial<EditableBatchItem>
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const validToImport = selectedItems
      .map((item) => {
        const numericAmount = parseFloat(item.amount);
        if (isNaN(numericAmount) || numericAmount <= 0 || !item.accountId) {
          return null;
        }
        const numericFee = parseFloat(item.feeAmount);
        return {
          date: item.date,
          amount: Math.round(numericAmount * 100) / 100,
          type: item.type,
          accountId: item.accountId,
          toAccountId: item.type === 'transfer' ? item.toAccountId : undefined,
          categoryId: item.type === 'transfer' ? 'cat-other' : item.categoryId,
          paymentMethod: item.paymentMethod,
          mpesaCode: item.mpesaCode.trim().toUpperCase() || undefined,
          feeAmount:
            !isNaN(numericFee) && numericFee > 0
              ? Math.round(numericFee * 100) / 100
              : undefined,
          fundedByDebtId:
            item.type === 'expense' && item.fundedByFuliza && fulizaDebt
              ? fulizaDebt.id
              : undefined,
          fromReceivableId:
            item.type === 'income' && item.incomeRelation === 'receivable' && item.fromReceivableId
              ? item.fromReceivableId
              : undefined,
          borrowedDebtId:
            item.type === 'income' && item.incomeRelation === 'borrowed' && item.borrowedDebtId
              ? item.borrowedDebtId
              : undefined,
          excludeFromIncome:
            item.type === 'income' && item.incomeRelation !== 'regular' ? true : undefined,
          note: item.note.trim() || 'SMS entry',
        };
      })
      .filter((tx): tx is NonNullable<typeof tx> => tx !== null);

    if (validToImport.length === 0) return;

    importTransactionsBatch(validToImport);

    if (syncBalanceFromSms && latestBalanceTarget) {
      updateAccount({
        ...latestBalanceTarget.account,
        balance: latestBalanceTarget.balance,
        balanceSet: true,
      });
    }

    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14151F]/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sms-modal-title"
    >
      <div className="w-full sm:max-w-[660px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-white dark:bg-[#1C1D2B] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] shadow-2xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#ECE8FE] dark:bg-[#2E2660] text-[#5B3DF5] dark:text-[#A594FF] flex items-center justify-center shrink-0">
              <ClipboardPaste className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="sms-modal-title"
                className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]"
              >
                Paste or share M-Pesa / KCB SMS
              </h2>
              <p className="text-[13px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                Paste 1 or multiple confirmation SMS or WhatsApp forwards at once
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close SMS import"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {receivedViaShare && (
            <div className="flex items-center gap-2 p-3 rounded-[14px] bg-[#EFEBFD] dark:bg-[#28224A] text-xs font-medium text-[#5B3DF5] dark:text-[#C5B9FF]">
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Received directly from your phone&apos;s Share Sheet</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="sms-paste-input"
                className="block text-[13px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]"
              >
                Messages (single or batch)
              </label>
              <PWAInstallButton variant="compact" />
            </div>
            <textarea
              id="sms-paste-input"
              rows={5}
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              placeholder={`Paste one or multiple M-Pesa / KCB messages or WhatsApp forwards, e.g.\nULA8A4XN55 Confirmed. Ksh100.00 sent to LIPAKITU LIMITED for account 1793 on 10/12/26 at 7:30 AM...\nULA8A4XRLN Confirmed. Ksh50.00 sent to GRACE MUTUNGA on 10/12/26 at 9:02 AM...`}
              className="w-full rounded-[14px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
              <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Parsed locally on your device · Duplicates auto-skipped
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#ECECF4] dark:border-[#2E3044] text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] text-xs font-semibold cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Paste clipboard
                </button>
                <button
                  type="button"
                  onClick={() => handleParse()}
                  disabled={!smsText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5B3DF5] text-white text-xs font-semibold hover:bg-[#4A2CE0] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Extract messages
                </button>
              </div>
            </div>
          </div>

          {parseError && (
            <div className="p-3 rounded-[14px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] text-xs text-[#C2410C] dark:text-[#FCA582]">
              {parseError}
            </div>
          )}

          {items.length > 0 && (
            <form
              onSubmit={handleSave}
              className="space-y-3.5 pt-3 border-t border-[#ECECF4] dark:border-[#27293B]"
            >
              {/* Batch summary & bulk toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                  <span>
                    {items.length} message{items.length === 1 ? '' : 's'} detected ·{' '}
                    {selectedItems.length} selected
                    {duplicateCount > 0 ? ` · ${duplicateCount} duplicate${duplicateCount === 1 ? '' : 's'}` : ''}
                  </span>
                </div>
                {items.length > 1 && (
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((i) => ({ ...i, selected: !i.isDuplicate }))
                        )
                      }
                      className="text-[#5B3DF5] dark:text-[#A996FF] hover:underline cursor-pointer"
                    >
                      Select new
                    </button>
                    <span className="text-[#D2D4DF] dark:text-[#3A3D52]">|</span>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((i) => ({ ...i, selected: false }))
                        )
                      }
                      className="text-[#6A6C7A] dark:text-[#A0A3B5] hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </div>

              {/* Parsed item cards */}
              <div className="space-y-3">
                {items.map((item) => {
                  const filteredCategories = state.categories.filter(
                    (c) => c.type === (item.type === 'income' ? 'income' : 'expense')
                  );
                  const numericAmt = parseFloat(item.amount) || 0;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-[16px] border p-3.5 transition-colors ${
                        item.selected
                          ? 'bg-white dark:bg-[#171823] border-[#D9DCF0] dark:border-[#2F3247]'
                          : 'bg-[#F7F7FB]/60 dark:bg-[#14151F]/60 border-[#ECECF4] dark:border-[#232536] opacity-75'
                      }`}
                    >
                      {/* Card header */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <label className="flex items-start gap-2.5 cursor-pointer min-w-0">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={(e) =>
                              updateItem(item.id, { selected: e.target.checked })
                            }
                            className="mt-0.5 rounded border-[#D2D4DF] text-[#5B3DF5] focus:ring-[#5B3DF5]"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] truncate">
                                {item.note || 'SMS entry'}
                              </span>
                              {item.mpesaCode && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F2F2F8] dark:bg-[#252738] text-[11px] font-mono text-[#6A6C7A] dark:text-[#A0A3B5]">
                                  {item.mpesaCode}
                                </span>
                              )}
                              {item.isDuplicate && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF4EF] dark:bg-[#3A1E15] text-[11px] font-semibold text-[#C2410C] dark:text-[#FCA582]">
                                  <AlertTriangle className="w-3 h-3" />
                                  Duplicate
                                </span>
                              )}
                              {item.fundedByFuliza && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] dark:bg-[#3B2E12] text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                                  Fuliza
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-0.5">
                              {item.source === 'kcb_sms' ? 'KCB SMS' : 'M-Pesa SMS'} ·{' '}
                              {formatDisplayDate(item.date)}
                              {item.timeStr ? ` · ${item.timeStr}` : ''}
                              {item.duplicateReason ? ` — ${item.duplicateReason}` : ''}
                            </p>
                          </div>
                        </label>
                        <span className="text-sm font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8] shrink-0">
                          {formatCurrency(numericAmt)}
                        </span>
                      </div>

                      {item.selected && (
                        <div className="space-y-2.5 pt-2.5 border-t border-[#ECECF4] dark:border-[#25273A]">
                          <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F7F7FB] dark:bg-[#14151F] border border-[#ECECF4] dark:border-[#27293B]">
                            {(['expense', 'income', 'transfer'] as TransactionType[]).map(
                              (t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => {
                                    const nextCats = state.categories.filter(
                                      (c) =>
                                        c.type === (t === 'income' ? 'income' : 'expense')
                                    );
                                    updateItem(item.id, {
                                      type: t,
                                      categoryId: nextCats[0]?.id || item.categoryId,
                                    });
                                  }}
                                  className={`py-1 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                                    item.type === t
                                      ? 'bg-[#5B3DF5] text-white'
                                      : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                                  }`}
                                >
                                  {t}
                                </button>
                              )
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Amount (KSh)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                required
                                value={item.amount}
                                onChange={(e) =>
                                  updateItem(item.id, { amount: e.target.value })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Fee (KSh)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={item.feeAmount}
                                onChange={(e) =>
                                  updateItem(item.id, { feeAmount: e.target.value })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 text-xs tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Account
                              </label>
                              <select
                                value={item.accountId}
                                onChange={(e) =>
                                  updateItem(item.id, { accountId: e.target.value })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                              >
                                {state.accounts.map((acc) => (
                                  <option key={acc.id} value={acc.id}>
                                    {acc.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {item.type === 'transfer' ? (
                              <div>
                                <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                  To Account
                                </label>
                                <select
                                  value={item.toAccountId}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      toAccountId: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                                >
                                  {state.accounts
                                    .filter((a) => a.id !== item.accountId)
                                    .map((acc) => (
                                      <option key={acc.id} value={acc.id}>
                                        {acc.name}
                                      </option>
                                    ))}
                                </select>
                              </div>
                            ) : (
                              <div>
                                <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                  Category
                                </label>
                                <select
                                  value={item.categoryId}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      categoryId: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                                >
                                  {filteredCategories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Note / Counterparty
                              </label>
                              <input
                                type="text"
                                value={item.note}
                                onChange={(e) =>
                                  updateItem(item.id, { note: e.target.value })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2.5 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Method
                              </label>
                              <select
                                value={item.paymentMethod}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    paymentMethod: e.target.value as PaymentMethod,
                                  })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                              >
                                {PAYMENT_METHODS.map((pm) => (
                                  <option key={pm} value={pm}>
                                    {pm}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                Date
                              </label>
                              <input
                                type="date"
                                value={item.date}
                                onChange={(e) =>
                                  updateItem(item.id, { date: e.target.value })
                                }
                                className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                              />
                            </div>
                          </div>

                          {item.type === 'income' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                  Money-in relation
                                </label>
                                <select
                                  value={item.incomeRelation}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      incomeRelation: e.target.value as EditableBatchItem['incomeRelation'],
                                    })
                                  }
                                  className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                                >
                                  <option value="regular">Earned income / transfer</option>
                                  <option value="borrowed">Debt / Loan sent to me (adds to debt)</option>
                                  <option value="receivable">Repayment of money owed to me</option>
                                </select>
                              </div>

                              {item.incomeRelation === 'borrowed' && (
                                <div>
                                  <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                    Debt / Fuliza facility
                                  </label>
                                  <select
                                    value={item.borrowedDebtId}
                                    onChange={(e) =>
                                      updateItem(item.id, { borrowedDebtId: e.target.value })
                                    }
                                    className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                                  >
                                    <option value="">Select debt...</option>
                                    {state.debts.map((d) => (
                                      <option key={d.id} value={d.id}>
                                        {d.name} ({d.debtType})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              {item.incomeRelation === 'receivable' && (
                                <div>
                                  <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                                    Person who owed you
                                  </label>
                                  <select
                                    value={item.fromReceivableId}
                                    onChange={(e) =>
                                      updateItem(item.id, { fromReceivableId: e.target.value })
                                    }
                                    className="w-full rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1.5 text-xs text-[#14151F] dark:text-[#F4F4F8]"
                                  >
                                    <option value="">Select receivable...</option>
                                    {state.receivables
                                      .filter((r) => r.status === 'pending')
                                      .map((r) => (
                                        <option key={r.id} value={r.id}>
                                          {r.person} ({formatCurrency(r.amount)})
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          )}

                          {fulizaDebt && item.type === 'expense' && (
                            <label className="flex items-center gap-2 text-xs text-[#14151F] dark:text-[#F4F4F8] cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={item.fundedByFuliza}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    fundedByFuliza: e.target.checked,
                                  })
                                }
                                className="rounded border-[#ECECF4] text-[#5B3DF5] focus:ring-[#5B3DF5]"
                              />
                              <span>
                                Funded by Fuliza (adds to {fulizaDebt.name}, keeps M-Pesa at KSh 0.00)
                              </span>
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {latestBalanceTarget && (
                <label className="flex items-center gap-2 text-xs text-[#14151F] dark:text-[#F4F4F8] cursor-pointer p-2.5 rounded-[12px] bg-[#F7F7FB] dark:bg-[#14151F]">
                  <input
                    type="checkbox"
                    checked={syncBalanceFromSms}
                    onChange={(e) => setSyncBalanceFromSms(e.target.checked)}
                    className="rounded border-[#ECECF4] text-[#5B3DF5] focus:ring-[#5B3DF5]"
                  />
                  <span>
                    Sync {latestBalanceTarget.account.name} balance from latest SMS to{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(latestBalanceTarget.balance)}
                    </strong>
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedItems.length === 0}
                  className="px-5 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 disabled:opacity-50 cursor-pointer"
                >
                  Save {selectedItems.length === 1 ? 'transaction' : `${selectedItems.length} transactions`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
