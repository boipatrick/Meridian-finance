import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Account, Paycheck, UserSettings } from '../types/finance';
import { formatDisplayDate, maskCurrency } from '../utils/calculations';

interface SalaryIncomeSectionProps {
  pendingPaychecks: Paycheck[];
  activePaycheck?: Paycheck;
  allPaychecks: Paycheck[];
  accounts: Account[];
  settings: UserSettings;
  isMasked: boolean;
  onMarkReceived: (paycheckId: string, payDate?: string, accountId?: string) => void;
  onMarkExpected: (paycheckId: string) => void;
  onUpdateCycleDates: (start: string, end: string, unconfirmed: boolean) => void;
  onUpdatePaycheck: (paycheck: Paycheck) => void;
}

function formatAmountOnly(amount: number, isMasked: boolean): string {
  if (isMasked) return '••••';
  return maskCurrency(amount, false).replace(/^KSh\s+/, '');
}

export function SalaryIncomeSection({
  pendingPaychecks,
  activePaycheck,
  allPaychecks,
  accounts,
  settings,
  isMasked,
  onMarkReceived,
  onMarkExpected,
  onUpdateCycleDates,
  onUpdatePaycheck,
}: SalaryIncomeSectionProps) {
  const [salaryDestMap, setSalaryDestMap] = useState<Record<string, string>>({});
  const [selectedBreakdownId, setSelectedBreakdownId] = useState<string | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  // Optional inline date editor for unconfirmed cycle dates
  const [editingPayId, setEditingPayId] = useState<string | null>(null);
  const [draftStart, setDraftStart] = useState(settings.currentCycleStart);
  const [draftEnd, setDraftEnd] = useState(settings.currentCycleEnd);
  const [draftUnconfirmed, setDraftUnconfirmed] = useState(
    settings.cycleEndUnconfirmed
  );

  const totalPendingNet = pendingPaychecks.reduce((sum, p) => sum + p.netPay, 0);

  // Paycheck shown in the Donut ("Where your pay goes") card
  const breakdownPay =
    (selectedBreakdownId && allPaychecks.find((p) => p.id === selectedBreakdownId)) ||
    activePaycheck ||
    pendingPaychecks[0] ||
    allPaychecks[allPaychecks.length - 1];

  const paydayTarget =
    allPaychecks.find((p) => p.cycleEndUnconfirmed) ||
    allPaychecks.find((p) => p.cycleId === settings.currentCycleId) ||
    allPaychecks[allPaychecks.length - 1];

  const openDateEditor = (pay?: Paycheck) => {
    const target = pay || paydayTarget;
    setDraftStart(target?.cycleStart || settings.currentCycleStart);
    setDraftEnd(target?.cycleEnd || settings.currentCycleEnd);
    setDraftUnconfirmed(
      target?.cycleEndUnconfirmed ?? settings.cycleEndUnconfirmed
    );
    setEditingPayId(target?.id || 'cycle');
  };

  const handleSaveDate = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCycleDates(draftStart, draftEnd, draftUnconfirmed);
    const target = allPaychecks.find((p) => p.id === editingPayId);
    if (target && target.cycleId !== settings.currentCycleId) {
      onUpdatePaycheck({
        ...target,
        cycleStart: draftStart,
        cycleEnd: draftEnd,
        cycleEndUnconfirmed: draftUnconfirmed,
      });
    }
    setEditingPayId(null);
  };

  // Donut calculations for Option C ("Where your pay goes")
  const gross = Math.max(breakdownPay?.grossPay || 0, 1);
  const nssfTotal =
    (breakdownPay?.nssfTier1 || 0) + (breakdownPay?.nssfTier2 || 0);
  const payeAmt = breakdownPay?.paye || 0;
  const shifAmt = breakdownPay?.shif || 0;
  const levyAmt = breakdownPay?.housingLevy || 0;
  const netAmt = breakdownPay?.netPay || 0;
  const totalDeductions = payeAmt + nssfTotal + shifAmt + levyAmt;
  const netPct = (netAmt / gross) * 100;
  const deductionPct = (totalDeductions / gross) * 100;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = [
    {
      id: 'net',
      label: 'Net pay',
      amount: netAmt,
      lightColor: '#5B3DF5',
      swatchClass: 'bg-[#5B3DF5]',
    },
    {
      id: 'paye',
      label: 'PAYE',
      amount: payeAmt,
      lightColor: '#14151F',
      swatchClass: 'bg-[#14151F] dark:bg-[#F4F4F8]',
    },
    {
      id: 'nssf',
      label: 'NSSF',
      hint: breakdownPay
        ? `Tier 1 ${formatAmountOnly(breakdownPay.nssfTier1, isMasked)} + Tier 2 ${formatAmountOnly(breakdownPay.nssfTier2, isMasked)}`
        : undefined,
      amount: nssfTotal,
      lightColor: '#D6F53C',
      swatchClass: 'bg-[#D6F53C]',
    },
    {
      id: 'shif',
      label: 'SHIF',
      amount: shifAmt,
      lightColor: '#C9BDFF',
      swatchClass: 'bg-[#C9BDFF]',
    },
    {
      id: 'levy',
      label: 'Levy',
      hint: 'Affordable Housing Levy',
      amount: levyAmt,
      lightColor: '#FFD3B8',
      swatchClass: 'bg-[#FFD3B8]',
    },
  ];

  let cumulativeLength = 0;
  const arcSegments = donutSegments.map((seg) => {
    const length = (seg.amount / gross) * circumference;
    const offset = -cumulativeLength;
    cumulativeLength += length;
    return { ...seg, length, offset };
  });

  const deductionLegend = arcSegments.filter((s) => s.id !== 'net');

  return (
    <section
      aria-label="Pending income and pay breakdown"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
    >
      {/* OPTION C: PENDING INCOME (Dark switchboard card) */}
      <div className="rounded-[20px] bg-[#14151F] dark:bg-[#0D0E16] text-white border border-transparent dark:border-[#27293B] p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <h3 className="text-sm font-bold text-white">Pending income</h3>
            <span className="text-xs font-extrabold text-[#D6F53C] tabular-nums shrink-0">
              {maskCurrency(totalPendingNet, isMasked)}
            </span>
          </div>

          {allPaychecks.length === 0 ? (
            <p className="py-6 text-xs text-white/60">
              No salary paychecks scheduled yet.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {allPaychecks.map((pay) => {
                const isReceived = pay.status === 'received';
                const chosenAccId =
                  salaryDestMap[pay.id] || pay.destinationAccountId;
                const chosenAcc = accounts.find((a) => a.id === chosenAccId);
                const shortTitle = pay.label.replace(/\s+\d{4}/, '');

                const paydayHint = (() => {
                  if (isReceived) {
                    return `Received${
                      pay.payDate ? ` ${formatDisplayDate(pay.payDate)}` : ''
                    } · +${maskCurrency(pay.netPay, isMasked)}`;
                  }
                  if (pay.cycleEndUnconfirmed) {
                    const opts = settings.cycleEndOptions
                      ? settings.cycleEndOptions
                          .replace(/\s*2026/g, '')
                          .replace(/\s*\(TBC\)/i, '')
                          .trim()
                      : formatDisplayDate(pay.cycleEnd || '');
                    return `Payday ${opts} · +${maskCurrency(pay.netPay, isMasked)}`;
                  }
                  return `Unpaid · +${maskCurrency(pay.netPay, isMasked)}`;
                })();

                return (
                  <div
                    key={pay.id}
                    className="py-3.5 first:pt-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedBreakdownId(pay.id)}
                        className="text-left text-sm font-bold text-white hover:text-[#D6F53C] transition-colors truncate block cursor-pointer"
                        title="View this paycheck in Where your pay goes"
                      >
                        {shortTitle}
                      </button>
                      <p className="mt-0.5 text-xs text-white/60 tabular-nums">
                        {paydayHint}
                      </p>

                      {!isReceived && (
                        <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-white/55">
                          <span>To</span>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <select
                              value={chosenAccId}
                              onChange={(e) =>
                                setSalaryDestMap((prev) => ({
                                  ...prev,
                                  [pay.id]: e.target.value,
                                }))
                              }
                              aria-label={`Destination account for ${pay.label}`}
                              className="appearance-none bg-transparent pr-4 font-semibold text-white/85 hover:text-[#D6F53C] cursor-pointer focus:outline-none"
                            >
                              {accounts.map((acc) => (
                                <option
                                  key={acc.id}
                                  value={acc.id}
                                  className="text-[#14151F] bg-white"
                                >
                                  {acc.name}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="w-3 h-3 text-white/70 pointer-events-none -ml-3.5"
                              aria-hidden="true"
                            />
                          </label>
                        </div>
                      )}

                      {isReceived && chosenAcc && (
                        <p className="mt-1 text-[11px] text-[#D6F53C]/85">
                          Credited to {chosenAcc.name}
                        </p>
                      )}
                    </div>

                    {/* Interactive Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isReceived}
                      aria-label={
                        isReceived
                          ? `Mark ${pay.label} as pending`
                          : `Mark ${pay.label} as received`
                      }
                      onClick={() => {
                        if (isReceived) {
                          onMarkExpected(pay.id);
                        } else {
                          onMarkReceived(pay.id, undefined, chosenAccId);
                        }
                      }}
                      title={
                        isReceived
                          ? `Flip to turn off and mark ${pay.label} pending`
                          : `Flip to mark ${pay.label} received`
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6F53C] ${
                        isReceived
                          ? 'bg-[#D6F53C] hover:bg-[#c8e82e]'
                          : 'bg-white/20 hover:bg-white/30'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full transition-transform duration-150 ${
                          isReceived
                            ? 'translate-x-5.5 bg-[#14151F]'
                            : 'translate-x-1 bg-white'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {editingPayId && (
            <form
              onSubmit={handleSaveDate}
              className="mt-3 rounded-[14px] bg-white/8 border border-white/15 p-3 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-white/65">Cycle start</span>
                  <input
                    type="date"
                    value={draftStart}
                    onChange={(e) => setDraftStart(e.target.value)}
                    required
                    className="w-full rounded-lg border border-white/15 bg-[#1C1D2B] px-2 py-1.5 text-xs text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-white/65">Payday / close</span>
                  <input
                    type="date"
                    value={draftEnd}
                    onChange={(e) => setDraftEnd(e.target.value)}
                    required
                    className="w-full rounded-lg border border-white/15 bg-[#1C1D2B] px-2 py-1.5 text-xs text-white"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftUnconfirmed}
                    onChange={(e) => setDraftUnconfirmed(e.target.checked)}
                    className="rounded accent-[#D6F53C]"
                  />
                  Date to be confirmed
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPayId(null)}
                    className="text-[11px] text-white/65 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-full bg-[#D6F53C] text-[#14151F] text-[11px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
          <p className="text-white/60">
            Flip a switch when the money lands in M-Pesa.
          </p>
          {!editingPayId && (
            <button
              type="button"
              onClick={() => openDateEditor(paydayTarget)}
              className="text-xs font-semibold text-[#D6F53C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Edit date
            </button>
          )}
        </div>
      </div>

      {/* OPTION C: WHERE YOUR PAY GOES (Donut Card) */}
      {breakdownPay && (
        <div className="rounded-[20px] bg-white dark:bg-[#1C1D2B] border border-[#ECECF4] dark:border-[#27293B] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                  Where your pay goes
                </h3>
                <p className="text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5]">
                  {breakdownPay.label}
                </p>
              </div>
              <span className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums shrink-0">
                Gross {maskCurrency(breakdownPay.grossPay, isMasked)}
              </span>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
              {/* SVG Donut */}
              <div className="relative w-[112px] h-[112px] shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 112 112"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Net take-home ${netPct.toFixed(1)}% of gross pay`}
                >
                  <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    className="stroke-[#ECECF4] dark:stroke-[#27293B]"
                    strokeWidth="14"
                  />
                  {arcSegments.map((seg) => {
                    const isDimmed = hoveredSlice !== null && hoveredSlice !== seg.id;
                    return (
                      <circle
                        key={seg.id}
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke={seg.lightColor}
                        strokeWidth="14"
                        strokeDasharray={`${seg.length} ${circumference}`}
                        strokeDashoffset={seg.offset}
                        className={`transition-opacity duration-150 ${
                          seg.id === 'paye' ? 'dark:stroke-[#F4F4F8]' : ''
                        } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
                      >
                        <title>
                          {seg.label}: {maskCurrency(seg.amount, isMasked)} (
                          {((seg.amount / gross) * 100).toFixed(1)}%)
                        </title>
                      </circle>
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Net
                  </span>
                  <span className="text-base font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums leading-tight">
                    {netPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Right Legend List */}
              <div className="flex-1 w-full space-y-2.5 text-xs">
                {deductionLegend.map((item) => (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredSlice(item.id)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    title={item.hint}
                    className="flex items-center justify-between gap-3 cursor-default"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${item.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-[#14151F] dark:text-[#D5D7E4] truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8] tabular-nums shrink-0">
                      {formatAmountOnly(item.amount, isMasked)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Footer */}
          <div className="mt-4 pt-3 border-t border-[#ECECF4] dark:border-[#27293B] space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
              <span>Total deductions · {deductionPct.toFixed(1)}%</span>
              <span className="font-medium text-[#14151F] dark:text-[#D5D7E4] tabular-nums">
                {formatAmountOnly(totalDeductions, isMasked)}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Net pay
              </span>
              <span className="text-base font-extrabold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                {maskCurrency(netAmt, isMasked)}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
