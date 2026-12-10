import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { Transaction } from '../types/finance';
import { formatCurrency, formatDisplayDate } from '../utils/calculations';
import {
  extractTextFromPdfFile,
  ParsedTransactionDraft,
  parseStatementCsv,
  parseStatementTextLines,
} from '../utils/parsers';

export function StatementImportModal() {
  const {
    state,
    isImportModalOpen,
    setIsImportModalOpen,
    importTransactionsBatch,
  } = useFinance();

  const [source, setSource] = useState<'mpesa_statement' | 'kcb_statement'>('mpesa_statement');
  const [accountId, setAccountId] = useState('acc-mpesa');
  const [defaultExpenseCatId, setDefaultExpenseCatId] = useState('cat-other');
  const [defaultIncomeCatId, setDefaultIncomeCatId] = useState('cat-side');
  const [drafts, setDrafts] = useState<ParsedTransactionDraft[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rowCategories, setRowCategories] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');

  if (!isImportModalOpen) return null;

  const handleClose = () => {
    setIsImportModalOpen(false);
    setDrafts([]);
    setSelectedIds(new Set());
    setRowCategories({});
    setErrorMsg('');
    setFileName('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setErrorMsg('');
    setIsLoading(true);
    setDrafts([]);

    try {
      let parsed: ParsedTransactionDraft[] = [];
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const text = await extractTextFromPdfFile(file);
        parsed = parseStatementTextLines(text, source, state.transactions);
      } else {
        const text = await file.text();
        parsed = parseStatementCsv(text, source, state.transactions);
      }

      if (parsed.length === 0) {
        setErrorMsg(
          'No transactions could be extracted from this file. Check that it is an M-Pesa or KCB CSV/PDF statement.'
        );
      } else {
        setDrafts(parsed);
        const initialSelected = new Set(
          parsed.filter((d) => !d.isDuplicate).map((d) => d.id)
        );
        setSelectedIds(initialSelected);
        const catMap: Record<string, string> = {};
        parsed.forEach((d) => {
          catMap[d.id] = d.type === 'income' ? defaultIncomeCatId : defaultExpenseCatId;
        });
        setRowCategories(catMap);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to read statement file. Try exporting as CSV.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = () => {
    const toImport: Omit<Transaction, 'id'>[] = drafts
      .filter((d) => selectedIds.has(d.id))
      .map((d) => ({
        date: d.date,
        amount: d.amount,
        type: d.type,
        accountId,
        categoryId:
          rowCategories[d.id] ||
          (d.type === 'income' ? defaultIncomeCatId : defaultExpenseCatId),
        paymentMethod: d.paymentMethod,
        mpesaCode: d.mpesaCode,
        feeAmount: d.feeAmount,
        note: d.note,
      }));

    if (toImport.length > 0) {
      importTransactionsBatch(toImport);
    }
    handleClose();
  };

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');
  const incomeCategories = state.categories.filter((c) => c.type === 'income');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14151F]/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full sm:max-w-[760px] max-h-[90dvh] flex flex-col bg-white dark:bg-[#1C1D2B] rounded-t-[24px] sm:rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#ECECF4] dark:border-[#27293B]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#ECE8FE] dark:bg-[#2E2660] text-[#5B3DF5] dark:text-[#A594FF] flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="import-modal-title"
                className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]"
              >
                Import M-Pesa or KCB Statement
              </h2>
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Upload CSV or PDF statement · preview and remove duplicates before saving
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close statement import"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Statement source
              </label>
              <select
                value={source}
                onChange={(e) => {
                  const val = e.target.value as 'mpesa_statement' | 'kcb_statement';
                  setSource(val);
                  if (val === 'kcb_statement') {
                    const kcb = state.accounts.find((a) => a.type === 'bank');
                    if (kcb) setAccountId(kcb.id);
                  } else {
                    const mpesa = state.accounts.find((a) => a.type === 'mpesa_wallet');
                    if (mpesa) setAccountId(mpesa.id);
                  }
                }}
                className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
              >
                <option value="mpesa_statement">M-Pesa Statement (CSV / PDF)</option>
                <option value="kcb_statement">KCB Statement (CSV / PDF)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Target account
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
              >
                {state.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Default expense category
              </label>
              <select
                value={defaultExpenseCatId}
                onChange={(e) => setDefaultExpenseCatId(e.target.value)}
                className="w-full rounded-[12px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
              >
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#D8D9E8] dark:border-[#2E3044] rounded-[18px] p-6 cursor-pointer hover:border-[#5B3DF5] transition-colors bg-[#F7F7FB] dark:bg-[#14151F]">
            <Upload className="w-6 h-6 text-[#5B3DF5]" />
            <span className="text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]">
              {fileName ? fileName : 'Choose CSV or PDF statement file'}
            </span>
            <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              Parsed locally in your browser — files never leave your device
            </span>
            <input
              type="file"
              accept=".csv,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-[#6A6C7A] dark:text-[#A0A3B5]">
              <Loader2 className="w-4 h-4 animate-spin text-[#5B3DF5]" />
              <span>Parsing statement rows...</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-[14px] bg-[#FFF4EF] dark:bg-[#3A1E15] border border-[#FAD4C5] dark:border-[#6B3322] text-xs text-[#C2410C] dark:text-[#FCA582]">
              {errorMsg}
            </div>
          )}

          {drafts.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                  Preview ({selectedIds.size} of {drafts.length} selected)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(new Set(drafts.filter((d) => !d.isDuplicate).map((d) => d.id)))
                    }
                    className="text-[#5B3DF5] dark:text-[#A594FF] font-semibold cursor-pointer"
                  >
                    Select non-duplicates
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-[#6A6C7A] hover:text-[#14151F] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="border border-[#ECECF4] dark:border-[#27293B] rounded-[16px] divide-y divide-[#ECECF4] dark:divide-[#27293B] max-h-[300px] overflow-y-auto">
                {drafts.map((row) => {
                  const checked = selectedIds.has(row.id);
                  const rowCats = row.type === 'income' ? incomeCategories : expenseCategories;
                  return (
                    <div
                      key={row.id}
                      className={`flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 text-xs ${
                        row.isDuplicate ? 'bg-[#FFF9F6] dark:bg-[#261916]' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelect(row.id)}
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                            checked
                              ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                              : 'border-[#D8D9E8] dark:border-[#3A3C52]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8] truncate">
                              {row.note}
                            </span>
                            {row.mpesaCode && (
                              <span className="font-mono text-[10px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                                {row.mpesaCode}
                              </span>
                            )}
                            {row.isDuplicate && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#C2410C] dark:text-[#FCA582]">
                                <AlertTriangle className="w-3 h-3" />
                                Duplicate
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                            {formatDisplayDate(row.date)} · {row.paymentMethod}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-7 sm:pl-0">
                        <select
                          value={rowCategories[row.id] || ''}
                          onChange={(e) =>
                            setRowCategories((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          className="rounded-[10px] border border-[#ECECF4] dark:border-[#2E3044] bg-[#F7F7FB] dark:bg-[#14151F] px-2 py-1 text-[11px] text-[#14151F] dark:text-[#F4F4F8]"
                        >
                          {rowCats.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>

                        <span
                          className={`font-bold tabular-nums whitespace-nowrap ${
                            row.type === 'income'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : 'text-[#14151F] dark:text-[#F4F4F8]'
                          }`}
                        >
                          {row.type === 'income' ? '+' : '-'}
                          {formatCurrency(row.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-[#ECECF4] dark:border-[#27293B]">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-full text-xs font-semibold text-[#6A6C7A] hover:bg-[#F7F7FB] dark:hover:bg-[#27293B] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={handleImport}
            className="px-5 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 disabled:opacity-50 cursor-pointer"
          >
            Import {selectedIds.size} transaction{selectedIds.size === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>
  );
}
