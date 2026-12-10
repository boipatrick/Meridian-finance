import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Columns3,
  Landmark,
  Layers,
  AlertTriangle,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  ResearchNotesSection,
  WatchlistSection,
} from '../components/investments/WatchlistAndNotes';
import {
  ASSET_CLASS_META,
  createDefaultQuestions,
  EXPLORE_OPTION_LIST,
  isDateOlderThanDays,
} from '../data/investmentOptions';
import { useFinance } from '../context/FinanceContext';
import { AssetClass, Holding, WatchlistItem } from '../types/finance';
import { formatDisplayDate, maskCurrency } from '../utils/calculations';

const ASSET_CLASSES: AssetClass[] = [
  'Money Market Fund',
  'Treasury Bills & Bonds',
  'SACCO',
  'Unit Trust',
  'NSE Stocks',
  'Pension Scheme',
];

const GETTING_STARTED_STEPS = [
  { id: 'step-1', number: 1, title: 'Choose a licensed provider' },
  { id: 'step-2', number: 2, title: 'Compare fees and minimums' },
  { id: 'step-3', number: 3, title: 'Open the account' },
  { id: 'step-4', number: 4, title: 'Make your first deposit' },
];

const SECTION_NAV = [
  { id: 'inv-overview', label: 'Overview' },
  { id: 'inv-holdings', label: 'Holdings' },
  { id: 'inv-explore', label: 'Explore' },
  { id: 'inv-watchlist', label: 'Watchlist' },
  { id: 'inv-notes', label: 'Notes' },
];

function AssetClassIcon({
  assetClass,
  className = 'w-6 h-6',
}: {
  assetClass: AssetClass;
  className?: string;
}) {
  switch (assetClass) {
    case 'Money Market Fund':
      return <Wallet className={className} aria-hidden="true" />;
    case 'Treasury Bills & Bonds':
      return <Landmark className={className} aria-hidden="true" />;
    case 'SACCO':
      return <Users className={className} aria-hidden="true" />;
    case 'Unit Trust':
      return <Layers className={className} aria-hidden="true" />;
    case 'NSE Stocks':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'Pension Scheme':
      return <ShieldCheck className={className} aria-hidden="true" />;
  }
}

function DotMeter({
  label,
  score,
  ratingWord,
}: {
  label: string;
  score: 1 | 2 | 3 | 4 | 5;
  ratingWord: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
        {label}
      </span>
      <div className="flex items-center gap-2.5">
        <div
          className="flex items-center gap-1"
          aria-label={`${label}: ${ratingWord} (${score} out of 5)`}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className={`w-2.5 h-2.5 rounded-full ${
                n <= score
                  ? 'bg-[#5B3DF5] dark:bg-[#D6F53C]'
                  : 'bg-[#D9E6DC] dark:bg-[#2C2E3E]'
              }`}
            />
          ))}
        </div>
        <span className="text-[13px] font-bold text-[#14151F] dark:text-[#F4F4F8] min-w-[54px] text-right">
          {ratingWord}
        </span>
      </div>
    </div>
  );
}

export function InvestmentsPage() {
  const {
    state,
    openAddTransaction,
    addHolding,
    updateHolding,
    deleteHolding,
    addWatchlistItem,
    updateWatchlistItem,
    deleteWatchlistItem,
    addResearchNote,
    updateResearchNote,
    deleteResearchNote,
    toggleInvestmentStepperStep,
    updateSettings,
  } = useFinance();

  const isMasked = state.settings.privacyMasked;
  const cicAccount = state.accounts.find((a) => a.id === 'acc-cic');

  // Section Navigation active state
  const [activeNav, setActiveNav] = useState('inv-overview');

  // Explore states
  const [expandedExplore, setExpandedExplore] = useState<Record<string, boolean>>({});
  const [compareSelection, setCompareSelection] = useState<AssetClass[]>([]);
  const [compareMessage, setCompareMessage] = useState('');

  // Holding Modal states (rates & dates always start blank — never auto-filled)
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Holding | null>(null);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [ticker, setTicker] = useState('');
  const [assetClass, setAssetClass] = useState<AssetClass>('Money Market Fund');
  const [units, setUnits] = useState('1');
  const [costBasis, setCostBasis] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [currentRate, setCurrentRate] = useState('');
  const [rateSource, setRateSource] = useState('');
  const [rateDate, setRateDate] = useState('');

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    const el = document.getElementById(id);
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  // Hero & Stat totals
  const totalHoldingsValue = state.holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalHoldingsCost = state.holdings.reduce((s, h) => s + h.costBasis, 0);

  const lastRateCheckedDate = useMemo(() => {
    const dates: string[] = [];
    state.holdings.forEach((h) => {
      if (h.rateDate) dates.push(h.rateDate);
    });
    state.watchlist.forEach((w) => {
      if (w.dateChecked) dates.push(w.dateChecked);
    });
    if (dates.length === 0) return null;
    return dates.sort((a, b) => b.localeCompare(a))[0];
  }, [state.holdings, state.watchlist]);

  // Donut allocation grouped by AssetClass
  const allocationSlices = useMemo(() => {
    const totalsByClass = new Map<AssetClass, number>();
    state.holdings.forEach((h) => {
      totalsByClass.set(
        h.assetClass,
        (totalsByClass.get(h.assetClass) || 0) + Math.max(h.currentValue, 0)
      );
    });
    const grandTotal = Array.from(totalsByClass.values()).reduce((a, b) => a + b, 0);
    if (grandTotal <= 0) return [];
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let runningOffset = 0;

    return Array.from(totalsByClass.entries()).map(([ac, val]) => {
      const length = (val / grandTotal) * circumference;
      const offset = -runningOffset;
      runningOffset += length;
      return {
        assetClass: ac,
        value: val,
        pct: (val / grandTotal) * 100,
        color: ASSET_CLASS_META[ac].topBgColor,
        length,
        offset,
        circumference,
      };
    });
  }, [state.holdings]);

  // Stepper visibility & current step
  const completedStepIds = state.settings.investmentStepperSteps || [];
  const showStepper = (cicAccount?.balance ?? 0) <= 0 && state.holdings.length === 0;
  const currentStepId =
    GETTING_STARTED_STEPS.find((s) => !completedStepIds.includes(s.id))?.id || null;

  // Open Holding modal helpers
  const openNewHolding = (presetClass: AssetClass = 'Money Market Fund', presetProvider = '') => {
    setEditing(null);
    setName('');
    setProvider(presetProvider);
    setTicker('');
    setAssetClass(presetClass);
    setUnits('1');
    setCostBasis('');
    setCurrentValue('');
    setCurrentRate('');
    setRateSource('');
    setRateDate('');
    setModalOpen(true);
  };

  const openEditHolding = (h: Holding) => {
    setEditing(h);
    setName(h.name);
    setProvider(h.provider || '');
    setTicker(h.ticker);
    setAssetClass(h.assetClass);
    setUnits(String(h.units));
    setCostBasis(String(h.costBasis));
    setCurrentValue(String(h.currentValue));
    setCurrentRate(h.currentRate !== undefined ? String(h.currentRate) : '');
    setRateSource(h.rateSource || '');
    setRateDate(h.rateDate || '');
    setModalOpen(true);
  };

  const handleSaveHolding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cost = parseFloat(costBasis) || 0;
    const val = parseFloat(currentValue) || cost;
    const rateNum = parseFloat(currentRate);

    const payload: Omit<Holding, 'id'> = {
      name: name.trim(),
      provider: provider.trim() || undefined,
      ticker: ticker.trim().toUpperCase() || 'KES',
      assetClass,
      units: parseFloat(units) || 1,
      costBasis: Math.round(cost * 100) / 100,
      currentValue: Math.round(val * 100) / 100,
      currentRate: !Number.isNaN(rateNum) && rateNum > 0 ? rateNum : undefined,
      rateSource: rateSource.trim() || undefined,
      rateDate: rateDate || undefined,
    };

    if (editing) {
      updateHolding({ ...payload, id: editing.id });
    } else {
      addHolding(payload);
    }
    setModalOpen(false);
  };

  const handleAddToWatchlist = (ac: AssetClass) => {
    addWatchlistItem({
      assetClass: ac,
      providerName: '',
      status: 'Researching',
      questions: createDefaultQuestions(),
    });
    scrollToSection('inv-watchlist');
  };

  const handleRecordFromWatchlist = (item: WatchlistItem) => {
    setEditing(null);
    setName('');
    setProvider(item.providerName);
    setTicker('');
    setAssetClass(item.assetClass);
    setUnits('1');
    setCostBasis('');
    setCurrentValue('');
    setCurrentRate(item.rate !== undefined ? String(item.rate) : '');
    setRateSource(item.source || '');
    setRateDate(item.dateChecked || '');
    setModalOpen(true);
  };

  const toggleCompareOption = (ac: AssetClass) => {
    setCompareMessage('');
    setCompareSelection((prev) => {
      if (prev.includes(ac)) {
        return prev.filter((item) => item !== ac);
      }
      if (prev.length >= 3) {
        setCompareMessage('You can compare up to 3 options at a time.');
        return prev;
      }
      return [...prev, ac];
    });
  };

  return (
    <div className="space-y-8 pb-6">
      {/* Section Navigation */}
      <nav
        aria-label="Investments sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {SECTION_NAV.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`px-4 min-h-[44px] rounded-full text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#5B3DF5] text-white'
                  : 'bg-white dark:bg-[#1D1F2B] text-[#14151F] dark:text-[#F4F4F8] border border-[#D9E6DC] dark:border-[#2C2E3E] hover:border-[#5B3DF5]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* 1. HERO CARD + THREE STAT CARDS */}
      <section id="inv-overview" className="scroll-mt-6 space-y-5">
        <div className="rounded-[24px] bg-gradient-to-br from-[#5B3DF5] via-[#5133E6] to-[#3B21C4] text-white p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
            {/* Left Content */}
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-wider text-white/85">
                Primary investment account
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {cicAccount?.name || 'CIC Money Market Fund'}
              </h2>
              <p className="mt-3 text-3xl sm:text-4xl font-extrabold tabular-nums">
                {maskCurrency(cicAccount?.balance ?? 0, isMasked)}
              </p>
              <p className="mt-2.5 text-sm text-white/90">
                Transfer from M-Pesa or KCB. Transfers are not counted as expenses.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => openAddTransaction('transfer')}
                  className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold hover:brightness-95 transition-all cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
                  Add your first deposit
                </button>
                <button
                  type="button"
                  onClick={() => openNewHolding('Money Market Fund', 'CIC Asset Management')}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Record holding
                </button>
              </div>
            </div>

            {/* Right Donut Allocation Ring */}
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="relative w-[156px] h-[156px] flex items-center justify-center">
                <svg viewBox="0 0 148 148" className="w-full h-full -rotate-90" role="img" aria-label="Investment allocation ring">
                  {allocationSlices.length === 0 ? (
                    <circle
                      cx="74"
                      cy="74"
                      r="56"
                      fill="none"
                      stroke="rgba(255,255,255,0.42)"
                      strokeWidth="14"
                      strokeDasharray="7 7"
                    />
                  ) : (
                    <>
                      <circle
                        cx="74"
                        cy="74"
                        r="56"
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="14"
                      />
                      {allocationSlices.map((slice) => (
                        <circle
                          key={slice.assetClass}
                          cx="74"
                          cy="74"
                          r="56"
                          fill="none"
                          stroke={slice.color}
                          strokeWidth="14"
                          strokeDasharray={`${slice.length} ${slice.circumference}`}
                          strokeDashoffset={slice.offset}
                        >
                          <title>
                            {slice.assetClass}: {maskCurrency(slice.value, isMasked)} (
                            {slice.pct.toFixed(1)}%)
                          </title>
                        </circle>
                      ))}
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center pointer-events-none">
                  {allocationSlices.length === 0 ? (
                    <span className="text-[13px] font-semibold text-white/90 leading-snug">
                      Nothing invested yet
                    </span>
                  ) : (
                    <>
                      <span className="text-[13px] font-medium text-white/80">
                        Holdings
                      </span>
                      <span className="text-sm font-extrabold text-white tabular-nums mt-0.5">
                        {maskCurrency(totalHoldingsValue, isMasked)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {allocationSlices.length > 0 && (
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[13px] text-white/90">
                  {allocationSlices.map((slice) => (
                    <span key={slice.assetClass} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span>
                        {ASSET_CLASS_META[slice.assetClass].shortName} ({slice.pct.toFixed(0)}%)
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Three Small Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[20px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
            <p className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
              Total invested
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
              {state.holdings.length > 0 ? maskCurrency(totalHoldingsCost, isMasked) : '—'}
            </p>
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
            <p className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
              Holdings count
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
              {state.holdings.length > 0 ? state.holdings.length : '—'}
            </p>
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
            <p className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
              Last rate checked
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
              {lastRateCheckedDate ? formatDisplayDate(lastRateCheckedDate) : '—'}
            </p>
          </div>
        </div>

        {/* 2. GETTING STARTED STEPPER (shown until first deposit) */}
        {showStepper && (
          <div className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 sm:p-6 space-y-4 transition-all duration-200 hover:shadow-md">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                  Getting started
                </h3>
                <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8]">
                  Four simple steps before your first deposit. Check off each step as you go.
                </p>
              </div>
              <span className="text-[13px] font-bold text-[#5B3DF5] dark:text-[#A996FF] tabular-nums">
                {completedStepIds.length} of {GETTING_STARTED_STEPS.length} complete
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {GETTING_STARTED_STEPS.map((step) => {
                const isDone = completedStepIds.includes(step.id);
                const isCurrent = currentStepId === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleInvestmentStepperStep(step.id)}
                    aria-pressed={isDone}
                    className={`min-h-[60px] p-4 rounded-[18px] border text-left flex items-center gap-3 transition-all duration-200 cursor-pointer ${
                      isDone
                        ? 'bg-[#BFF2C4]/35 dark:bg-[#BFF2C4]/10 border-[#86EFAC] dark:border-[#2E5A3E]'
                        : isCurrent
                        ? 'bg-[#E3DEFA]/60 dark:bg-[#5B3DF5]/20 border-[#5B3DF5] dark:border-[#8B75FF]'
                        : 'bg-[#EDF4EE]/50 dark:bg-[#14151F] border-[#D9E6DC] dark:border-[#2C2E3E] hover:border-[#5B3DF5]/50'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0 transition-colors ${
                        isDone
                          ? 'bg-[#15803D] text-white'
                          : isCurrent
                          ? 'bg-[#5B3DF5] text-white'
                          : 'bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] text-[#14151F] dark:text-[#F4F4F8]'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : step.number}
                    </span>
                    <span
                      className={`text-sm font-semibold leading-snug ${
                        isDone
                          ? 'line-through text-[#4A525D] dark:text-[#B4B8C8]'
                          : 'text-[#14151F] dark:text-[#F4F4F8]'
                      }`}
                    >
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. RECORDED HOLDINGS AND RATES */}
      <section id="inv-holdings" className="scroll-mt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
              Recorded holdings &amp; rates
            </h2>
            <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8]">
              All yields, sources, and dates are entered by you — Meridian never invents rates.
            </p>
          </div>
          {state.holdings.length > 0 && (
            <button
              type="button"
              onClick={() => openNewHolding()}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold hover:brightness-95 cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add holding
            </button>
          )}
        </div>

        {state.holdings.length === 0 ? (
          <div className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-8 sm:p-10 text-center space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
            <div className="w-16 h-16 rounded-full bg-[#D6F53C] text-[#14151F] flex items-center justify-center mx-auto">
              <TrendingUp className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                No holdings yet
              </h3>
              <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8] max-w-md mx-auto">
                Record your CIC MMF units, Treasury bills, SACCO shares, or NSE stocks along with the rate you verified.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewHolding()}
              className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-full bg-[#5B3DF5] text-white text-sm font-bold hover:brightness-110 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add holding
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {state.holdings.map((h) => {
              const meta = ASSET_CLASS_META[h.assetClass];
              const gain = h.currentValue - h.costBasis;
              const stale = isDateOlderThanDays(h.rateDate, 30);

              return (
                <div
                  key={h.id}
                  className="rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 sm:p-6 space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className="w-12 h-12 rounded-full flex items-center justify-center text-[#14151F] shrink-0"
                        style={{ backgroundColor: meta.topBgColor }}
                      >
                        <AssetClassIcon assetClass={h.assetClass} className="w-6 h-6" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-[#14151F] dark:text-[#F4F4F8] truncate">
                          {h.name}
                        </h3>
                        <p className="text-[13px] font-medium text-[#4A525D] dark:text-[#B4B8C8] truncate">
                          {h.provider || h.assetClass} · {h.ticker}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditHolding(h)}
                        className="px-4 min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHolding(h.id)}
                        aria-label={`Delete ${h.name}`}
                        className="w-11 h-11 rounded-full flex items-center justify-center text-[#4A525D] dark:text-[#B4B8C8] hover:text-[#C2410C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Numbers Grid */}
                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#D9E6DC] dark:border-[#2C2E3E]">
                    <div>
                      <p className="text-[13px] text-[#4A525D] dark:text-[#B4B8C8]">Invested</p>
                      <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] tabular-nums mt-0.5">
                        {maskCurrency(h.costBasis, isMasked)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[13px] text-[#4A525D] dark:text-[#B4B8C8]">Current</p>
                      <p className="text-sm font-extrabold text-[#14151F] dark:text-[#F4F4F8] tabular-nums mt-0.5">
                        {maskCurrency(h.currentValue, isMasked)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[13px] text-[#4A525D] dark:text-[#B4B8C8]">Gain / loss</p>
                      <p
                        className={`text-sm font-extrabold tabular-nums mt-0.5 ${
                          gain >= 0
                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                            : 'text-[#C2410C] dark:text-[#FB7185]'
                        }`}
                      >
                        {gain >= 0 ? '+' : ''}
                        {maskCurrency(gain, isMasked)}
                      </p>
                    </div>
                  </div>

                  {/* User-Entered Rate & Date Provenance */}
                  <div className="pt-3 border-t border-[#D9E6DC] dark:border-[#2C2E3E] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#5B3DF5] dark:text-[#A996FF] tabular-nums">
                        {h.currentRate !== undefined
                          ? `User-entered rate: ${h.currentRate}% p.a.`
                          : 'Rate not entered yet'}
                      </span>

                      {stale && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 px-3 py-1 text-[13px] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          Rate may be outdated
                        </span>
                      )}
                    </div>

                    {(h.rateDate || h.rateSource) && (
                      <p className="text-[13px] text-[#4A525D] dark:text-[#B4B8C8]">
                        Rate checked on {h.rateDate ? formatDisplayDate(h.rateDate) : 'date not set'} · Source:{' '}
                        {h.rateSource || 'Not specified'}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. EXPLORE KENYAN INVESTMENT OPTIONS */}
      <section id="inv-explore" className="scroll-mt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
              Explore Kenyan investment options
            </h2>
            <p className="text-sm text-[#4A525D] dark:text-[#B4B8C8]">
              General descriptions only — select 2–3 cards to compare side by side, or verify live terms with a provider.
            </p>
          </div>
          {compareMessage && (
            <p className="text-[13px] font-semibold text-[#C2410C] dark:text-[#FCA582]">
              {compareMessage}
            </p>
          )}
        </div>

        {/* Responsive Grid (3 cols desktop, 2 cols tablet, horizontal swipe carousel on mobile) */}
        <div className="flex overflow-x-auto overscroll-x-contain snap-x snap-mandatory gap-4 pb-2 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-5 md:overflow-visible md:pb-0">
          {EXPLORE_OPTION_LIST.map((opt) => {
            const isExpanded = Boolean(expandedExplore[opt.title]);
            const isCompared = compareSelection.includes(opt.title);

            return (
              <div
                key={opt.title}
                className={`min-w-[85%] sm:min-w-[65%] md:min-w-0 snap-start rounded-[24px] bg-white dark:bg-[#1D1F2B] border overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 ${
                  isCompared
                    ? 'border-[#5B3DF5] ring-2 ring-[#5B3DF5]/30'
                    : 'border-[#D9E6DC] dark:border-[#2C2E3E]'
                }`}
              >
                <div>
                  {/* Colored Top Area */}
                  <div
                    className="p-5 flex items-start justify-between gap-3"
                    style={{ backgroundColor: opt.topBgColor }}
                  >
                    <div
                      className={`w-13 h-13 rounded-full flex items-center justify-center shrink-0 ${opt.iconBgClass}`}
                    >
                      <AssetClassIcon assetClass={opt.title} className="w-6 h-6" />
                    </div>

                    <label className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full bg-white/85 text-[#14151F] text-[13px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCompared}
                        onChange={() => toggleCompareOption(opt.title)}
                        className="w-4 h-4 accent-[#5B3DF5]"
                      />
                      Compare
                    </label>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                        {opt.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#4A525D] dark:text-[#B4B8C8] leading-relaxed">
                        {opt.description}
                      </p>
                    </div>

                    {/* Risk & Liquidity Meters */}
                    <div className="space-y-2.5 pt-2 border-t border-[#D9E6DC] dark:border-[#2C2E3E]">
                      <DotMeter
                        label="Risk"
                        score={opt.riskScore}
                        ratingWord={opt.riskLabel}
                      />
                      <DotMeter
                        label="Liquidity"
                        score={opt.liquidityScore}
                        ratingWord={opt.liquidityLabel}
                      />
                    </div>

                    {/* What to compare chips */}
                    <div className="space-y-2">
                      <p className="text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                        What to compare
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {opt.compareChips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full bg-[#EDF4EE] dark:bg-[#14151F] border border-[#D9E6DC] dark:border-[#2C2E3E] px-3 py-1 text-[13px] font-semibold text-[#14151F] dark:text-[#F4F4F8]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Typical / Verify Note + Learn More Expander */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExplore((prev) => ({
                            ...prev,
                            [opt.title]: !prev[opt.title],
                          }))
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-bold text-[#5B3DF5] dark:text-[#A996FF] hover:underline cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            Hide details
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            Learn more
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="space-y-2 text-sm text-[#4A525D] dark:text-[#B4B8C8] leading-relaxed pb-1">
                          <p>{opt.learnMore}</p>
                        </div>
                      )}

                      <p className="text-[13px] font-medium text-[#4A525D] dark:text-[#B4B8C8]">
                        Typical characteristics shown · Verify with the provider.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAddToWatchlist(opt.title)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-full border border-[#D9E6DC] dark:border-[#2C2E3E] text-sm font-bold text-[#14151F] dark:text-[#F4F4F8] hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] transition-colors cursor-pointer"
                  >
                    <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                    Add to watchlist
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewHolding(opt.title)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold hover:brightness-95 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Record holding
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Compare Bar (appears when 2-3 options are selected) */}
        {compareSelection.length >= 2 && (
          <div className="sticky bottom-20 min-[960px]:bottom-4 z-30 rounded-[20px] bg-[#14151F] text-white border border-[#2C2E3E] p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Columns3 className="w-5 h-5 text-[#D6F53C] shrink-0" aria-hidden="true" />
              <p className="text-sm font-bold">
                Comparing {compareSelection.length}: {compareSelection.join(' · ')}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCompareSelection([])}
                className="px-4 min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('inv-compare-table');
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="px-5 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer"
              >
                View comparison
              </button>
            </div>
          </div>
        )}

        {/* Side-by-Side Comparison Table */}
        {compareSelection.length >= 2 && (
          <div
            id="inv-compare-table"
            className="scroll-mt-6 rounded-[24px] bg-white dark:bg-[#1D1F2B] border border-[#D9E6DC] dark:border-[#2C2E3E] p-5 sm:p-6 overflow-x-auto"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                Side-by-side comparison
              </h3>
              <button
                type="button"
                onClick={() => setCompareSelection([])}
                className="px-4 min-h-[44px] rounded-full text-sm font-semibold text-[#4A525D] dark:text-[#B4B8C8] hover:text-[#14151F] dark:hover:text-white cursor-pointer"
              >
                Close comparison
              </button>
            </div>

            <table className="w-full min-w-[540px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D9E6DC] dark:border-[#2C2E3E]">
                  <th className="py-3 pr-4 font-bold text-[#4A525D] dark:text-[#B4B8C8]">
                    Criteria
                  </th>
                  {compareSelection.map((ac) => (
                    <th
                      key={ac}
                      className="py-3 px-4 font-extrabold text-[#14151F] dark:text-[#F4F4F8]"
                    >
                      {ac}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E6DC] dark:divide-[#2C2E3E]">
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Risk
                  </td>
                  {compareSelection.map((ac) => {
                    const meta = ASSET_CLASS_META[ac];
                    return (
                      <td key={ac} className="py-3.5 px-4 font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                        {meta.riskLabel} ({meta.riskScore}/5)
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Liquidity
                  </td>
                  {compareSelection.map((ac) => {
                    const meta = ASSET_CLASS_META[ac];
                    return (
                      <td key={ac} className="py-3.5 px-4 font-semibold text-[#14151F] dark:text-[#F4F4F8]">
                        {meta.liquidityLabel} ({meta.liquidityScore}/5)
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    What to compare
                  </td>
                  {compareSelection.map((ac) => {
                    const meta = ASSET_CLASS_META[ac];
                    return (
                      <td key={ac} className="py-3.5 px-4 text-[#14151F] dark:text-[#F4F4F8]">
                        {meta.compareChips.join(' · ')}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Your recorded rates
                  </td>
                  {compareSelection.map((ac) => {
                    const matchingRates = [
                      ...state.holdings
                        .filter((h) => h.assetClass === ac && h.currentRate !== undefined)
                        .map((h) => `${h.provider || h.name}: ${h.currentRate}%`),
                      ...state.watchlist
                        .filter((w) => w.assetClass === ac && w.rate !== undefined)
                        .map((w) => `${w.providerName || 'Watchlist'}: ${w.rate}%`),
                    ];
                    return (
                      <td key={ac} className="py-3.5 px-4 text-[#14151F] dark:text-[#F4F4F8]">
                        {matchingRates.length > 0 ? matchingRates.join('; ') : 'None entered yet'}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Your notes
                  </td>
                  {compareSelection.map((ac) => {
                    const count = state.researchNotes.filter(
                      (n) => n.linkedOption === ac
                    ).length;
                    return (
                      <td key={ac} className="py-3.5 px-4 text-[#14151F] dark:text-[#F4F4F8]">
                        {count > 0 ? `${count} saved ${count === 1 ? 'note' : 'notes'}` : 'No notes yet'}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. WATCHLIST */}
      <WatchlistSection
        watchlist={state.watchlist}
        onAddWatchlist={addWatchlistItem}
        onUpdateWatchlist={updateWatchlistItem}
        onDeleteWatchlist={deleteWatchlistItem}
        onRecordHoldingFromWatchlist={handleRecordFromWatchlist}
        onJumpToExplore={() => scrollToSection('inv-explore')}
      />

      {/* 6. RESEARCH NOTES */}
      <ResearchNotesSection
        notes={state.researchNotes}
        legacyNoteText={state.settings.mpesaResearchNotes}
        onAddNote={addResearchNote}
        onUpdateNote={updateResearchNote}
        onDeleteNote={deleteResearchNote}
        onClearLegacyNote={() => updateSettings({ mpesaResearchNotes: '' })}
      />

      {/* HOLDING MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Holding' : 'Record Investment Holding'}
        >
          <form
            onSubmit={handleSaveHolding}
            className="w-full max-w-[480px] bg-white dark:bg-[#1D1F2B] rounded-[24px] border border-[#D9E6DC] dark:border-[#2C2E3E] p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                {editing ? 'Edit holding' : 'Record holding'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#EDF4EE] dark:hover:bg-[#14151F] cursor-pointer"
              >
                <X className="w-5 h-5 text-[#4A525D] dark:text-[#B4B8C8]" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Asset class
                  </span>
                  <select
                    value={assetClass}
                    onChange={(e) => setAssetClass(e.target.value as AssetClass)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {ASSET_CLASSES.map((ac) => (
                      <option key={ac} value={ac}>
                        {ac}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Provider
                  </span>
                  <input
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="e.g. CIC Asset Management"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Holding name
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. CIC Money Market Fund"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Ticker / Ref
                  </span>
                  <input
                    type="text"
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="CIC-MMF"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Units
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={units}
                    onChange={(e) => setUnits(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Invested (KSh)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={costBasis}
                    onChange={(e) => setCostBasis(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Current (KSh)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Rate (% p.a.)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={currentRate}
                    onChange={(e) => setCurrentRate(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Source
                  </span>
                  <input
                    type="text"
                    value={rateSource}
                    onChange={(e) => setRateSource(e.target.value)}
                    placeholder="e.g. CIC sheet"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-[13px] font-semibold text-[#4A525D] dark:text-[#B4B8C8]">
                    Rate date
                  </span>
                  <input
                    type="date"
                    value={rateDate}
                    onChange={(e) => setRateDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#D9E6DC] dark:border-[#2C2E3E] bg-[#EDF4EE]/50 dark:bg-[#14151F] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 min-h-[44px] rounded-full text-sm font-semibold text-[#4A525D] dark:text-[#B4B8C8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer"
              >
                Save holding
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
