import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  ChevronRight,
  Globe,
  Landmark,
  Layers,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { AssetClass, Holding } from '../types/finance';
import { formatDisplayDate, maskCurrency } from '../utils/calculations';

const ASSET_CLASSES: AssetClass[] = [
  'NSE Stocks',
  'Money Market Fund',
  'Treasury Bills & Bonds',
  'Unit Trust',
  'SACCO',
  'Pension Scheme',
];

type AllocationBucket =
  | 'Kenyan Stocks'
  | 'International Stocks'
  | 'International ETFs'
  | 'MMF & Bonds'
  | 'SACCO & Pension'
  | 'Cash';

const BUCKET_COLORS: Record<AllocationBucket, string> = {
  'Kenyan Stocks': '#5B3DF5',
  'International Stocks': '#7C3AED',
  'International ETFs': '#16A34A',
  'MMF & Bonds': '#0EA5E9',
  'SACCO & Pension': '#D97706',
  Cash: '#64748B',
};

const TIMEFRAMES = ['1D', '1W', '1M', '3M', 'YTD', '1Y', 'ALL'] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  '1D': '1 Day Gain',
  '1W': '1 Week Gain',
  '1M': '1 Month Gain',
  '3M': '3 Month Gain',
  YTD: 'YTD Gain',
  '1Y': '1 Year Gain',
  ALL: 'All Time Gain',
};

interface DisplayRow {
  id: string;
  name: string;
  ticker: string;
  subtitle: string;
  market: 'Kenya' | 'International';
  bucket: AllocationBucket;
  assetClass: AssetClass;
  provider: string;
  shares: number;
  unitPrice: number;
  costBasis: number;
  currentValue: number;
  changePct: number;
  iconBg: string;
  iconLabel: string;
  isPlaceholder: boolean;
  sourceHolding?: Holding;
}

const KENYA_AND_INTERNATIONAL_PLACEHOLDERS: Omit<DisplayRow, 'isPlaceholder'>[] = [
  {
    id: 'ph-scom',
    name: 'Safaricom PLC',
    ticker: 'SCOM',
    subtitle: 'SCOM · NSE Kenya',
    market: 'Kenya',
    bucket: 'Kenyan Stocks',
    assetClass: 'NSE Stocks',
    provider: 'Nairobi Securities Exchange',
    shares: 12000,
    unitPrice: 18.5,
    costBasis: 207600,
    currentValue: 222000,
    changePct: 6.94,
    iconBg: '#16A34A',
    iconLabel: 'SF',
  },
  {
    id: 'ph-eqty',
    name: 'Equity Group Holdings',
    ticker: 'EQTY',
    subtitle: 'EQTY · NSE Kenya',
    market: 'Kenya',
    bucket: 'Kenyan Stocks',
    assetClass: 'NSE Stocks',
    provider: 'Nairobi Securities Exchange',
    shares: 5000,
    unitPrice: 47.0,
    costBasis: 222500,
    currentValue: 235000,
    changePct: 5.62,
    iconBg: '#0EA5E9',
    iconLabel: 'EQ',
  },
  {
    id: 'ph-aapl',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    subtitle: 'AAPL · NASDAQ',
    market: 'International',
    bucket: 'International Stocks',
    assetClass: 'Unit Trust',
    provider: 'NASDAQ Global',
    shares: 12,
    unitPrice: 28250,
    costBasis: 321600,
    currentValue: 339000,
    changePct: 5.41,
    iconBg: '#14151F',
    iconLabel: 'AA',
  },
  {
    id: 'ph-nvda',
    name: 'NVIDIA Corp.',
    ticker: 'NVDA',
    subtitle: 'NVDA · NASDAQ',
    market: 'International',
    bucket: 'International Stocks',
    assetClass: 'Unit Trust',
    provider: 'NASDAQ Global',
    shares: 18,
    unitPrice: 16333.33,
    costBasis: 267540,
    currentValue: 294000,
    changePct: 9.89,
    iconBg: '#5B3DF5',
    iconLabel: 'NV',
  },
  {
    id: 'ph-voo',
    name: 'Vanguard S&P 500 ETF',
    ticker: 'VOO',
    subtitle: 'VOO · US ETF',
    market: 'International',
    bucket: 'International ETFs',
    assetClass: 'Unit Trust',
    provider: 'Vanguard',
    shares: 9,
    unitPrice: 66420,
    costBasis: 573466,
    currentValue: 597780,
    changePct: 4.24,
    iconBg: '#7C3AED',
    iconLabel: 'V',
  },
  {
    id: 'ph-cic',
    name: 'CIC Money Market Fund',
    ticker: 'CIC-MMF',
    subtitle: 'CIC-MMF · Kenya MMF',
    market: 'Kenya',
    bucket: 'MMF & Bonds',
    assetClass: 'Money Market Fund',
    provider: 'CIC Asset Management',
    shares: 2850,
    unitPrice: 100.0,
    costBasis: 256295,
    currentValue: 285000,
    changePct: 11.2,
    iconBg: '#0284C7',
    iconLabel: 'MM',
  },
  {
    id: 'ph-ifb',
    name: 'CBK Infrastructure Bond',
    ticker: 'IFB1',
    subtitle: 'IFB1/2024 · Kenya T-Bond',
    market: 'Kenya',
    bucket: 'MMF & Bonds',
    assetClass: 'Treasury Bills & Bonds',
    provider: 'Central Bank of Kenya',
    shares: 150,
    unitPrice: 1014.8,
    costBasis: 133410,
    currentValue: 152220,
    changePct: 14.1,
    iconBg: '#D97706',
    iconLabel: 'CBK',
  },
];

const PLACEHOLDER_CASH_KES = 136576.6;

function mapHoldingToBucket(h: Holding): AllocationBucket {
  const providerLower = (h.provider || '').toLowerCase();
  const nameLower = h.name.toLowerCase();
  const isIntl =
    providerLower.includes('nasdaq') ||
    providerLower.includes('nyse') ||
    providerLower.includes('vanguard') ||
    providerLower.includes('ishares') ||
    providerLower.includes('global') ||
    nameLower.includes('etf') ||
    nameLower.includes('s&p');

  if (h.assetClass === 'Unit Trust' && (nameLower.includes('etf') || providerLower.includes('vanguard') || providerLower.includes('ishares'))) {
    return 'International ETFs';
  }
  if (h.assetClass === 'Unit Trust' && isIntl) {
    return 'International Stocks';
  }
  if (h.assetClass === 'NSE Stocks') {
    return isIntl ? 'International Stocks' : 'Kenyan Stocks';
  }
  if (h.assetClass === 'Money Market Fund' || h.assetClass === 'Treasury Bills & Bonds' || h.assetClass === 'Unit Trust') {
    return 'MMF & Bonds';
  }
  return 'SACCO & Pension';
}

function AssetClassIcon({
  assetClass,
  isInternational,
  className = 'w-4 h-4',
}: {
  assetClass: AssetClass | 'Cash';
  isInternational?: boolean;
  className?: string;
}) {
  if (assetClass === 'Cash') {
    return <Banknote className={className} aria-hidden="true" />;
  }
  if (isInternational) {
    return <Globe className={className} aria-hidden="true" />;
  }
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

interface PortfolioPoint {
  dateLabel: string;
  value: number;
}

function buildPlaceholderSeries(endValue: number, timeframe: Timeframe): PortfolioPoint[] {
  const scales: Record<Timeframe, { labels: string[]; factors: number[] }> = {
    '1D': {
      labels: ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', 'Now'],
      factors: [0.994, 0.996, 0.995, 0.998, 0.997, 0.999, 1.0],
    },
    '1W': {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'],
      factors: [0.982, 0.985, 0.984, 0.99, 0.993, 0.996, 1.0],
    },
    '1M': {
      labels: ['Wk 1', 'Wk 1.5', 'Wk 2', 'Wk 2.5', 'Wk 3', 'Wk 3.5', 'Today'],
      factors: [0.964, 0.971, 0.968, 0.979, 0.985, 0.991, 1.0],
    },
    '3M': {
      labels: ['M-3', 'M-2.5', 'M-2', 'M-1.5', 'M-1', 'M-0.5', 'Today'],
      factors: [0.942, 0.953, 0.949, 0.968, 0.977, 0.989, 1.0],
    },
    YTD: {
      labels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'],
      factors: [0.918, 0.935, 0.947, 0.962, 0.958, 0.986, 1.0],
    },
    '1Y': {
      labels: ['Q1', 'Q1+', 'Q2', 'Q2+', 'Q3', 'Q4', 'Now'],
      factors: [0.905, 0.922, 0.94, 0.954, 0.967, 0.984, 1.0],
    },
    ALL: {
      labels: [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ],
      factors: [0.865, 0.878, 0.892, 0.888, 0.914, 0.931, 0.926, 0.948, 0.963, 0.974, 0.988, 1.0],
    },
  };

  const spec = scales[timeframe];
  return spec.labels.map((dateLabel, i) => ({
    dateLabel,
    value: Math.round(endValue * spec.factors[i] * 100) / 100,
  }));
}

function PortfolioGrowthChart({
  points,
  isPositive,
  isMasked,
}: {
  points: PortfolioPoint[];
  isPositive: boolean;
  isMasked: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const strokeColor = isPositive ? '#16A34A' : '#E2552E';

  if (points.length === 0) {
    return (
      <div className="h-[148px] flex items-center justify-center text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
        No chart points available
      </div>
    );
  }

  const width = 460;
  const height = 138;
  const padX = 8;
  const padY = 14;

  const vals = points.map((p) => p.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = maxVal - minVal || Math.max(maxVal * 0.08, 1);

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      maxVal === minVal
        ? height * 0.55
        : height - padY - ((pt.value - minVal) / range) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const linePath = coords.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    return `${acc} L ${pt.x} ${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
  const active = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-[#6A6C7A] dark:text-[#A0A3B5] min-h-[18px]">
        <span>{active.dateLabel}</span>
        <span className="font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
          {maskCurrency(active.value, isMasked)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[138px] overflow-visible"
        role="img"
        aria-label="Portfolio value trend chart"
      >
        <defs>
          <linearGradient id="portfolioAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.26" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#portfolioAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g key={`${pt.dateLabel}-${idx}`}>
              {isHovered && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={4.5}
                  fill={strokeColor}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={14}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>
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
  } = useFinance();

  const isMasked = state.settings.privacyMasked;

  const [timeframe, setTimeframe] = useState<Timeframe>('ALL');
  const [showAllHoldings, setShowAllHoldings] = useState(false);

  // Modal state for adding / editing holdings
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Holding | null>(null);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [ticker, setTicker] = useState('');
  const [assetClass, setAssetClass] = useState<AssetClass>('NSE Stocks');
  const [units, setUnits] = useState('1');
  const [costBasis, setCostBasis] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [currentRate, setCurrentRate] = useState('');

  // Determine whether showing user's real holdings or Kenya + International placeholders
  const hasRealHoldings = state.holdings.length > 0;

  const investmentAccounts = useMemo(
    () =>
      state.accounts.filter((a) =>
        ['investment', 'sacco', 'pension', 'chama'].includes(a.type)
      ),
    [state.accounts]
  );

  const realCashTotal = useMemo(
    () => investmentAccounts.reduce((s, a) => s + Math.max(0, a.balance), 0),
    [investmentAccounts]
  );

  const activeCashTotal = hasRealHoldings
    ? realCashTotal
    : realCashTotal > 0
    ? realCashTotal
    : PLACEHOLDER_CASH_KES;

  const displayRows: DisplayRow[] = useMemo(() => {
    if (!hasRealHoldings) {
      return KENYA_AND_INTERNATIONAL_PLACEHOLDERS.map((p) => ({
        ...p,
        isPlaceholder: true,
      }));
    }

    return state.holdings.map((h) => {
      const shares = h.units > 0 ? h.units : 1;
      const unitPrice = shares > 0 ? h.currentValue / shares : h.currentValue;
      const gain = h.currentValue - h.costBasis;
      const changePct = h.costBasis > 0 ? (gain / h.costBasis) * 100 : 0;
      const bucket = mapHoldingToBucket(h);
      const isInternational =
        bucket === 'International Stocks' || bucket === 'International ETFs';

      return {
        id: h.id,
        name: h.name,
        ticker: h.ticker,
        subtitle: `${h.ticker} · ${h.provider || h.assetClass}`,
        market: isInternational ? 'International' : 'Kenya',
        bucket,
        assetClass: h.assetClass,
        provider: h.provider || '',
        shares,
        unitPrice,
        costBasis: h.costBasis,
        currentValue: h.currentValue,
        changePct,
        iconBg: BUCKET_COLORS[bucket],
        iconLabel: h.ticker.slice(0, 3).toUpperCase(),
        isPlaceholder: false,
        sourceHolding: h,
      };
    });
  }, [hasRealHoldings, state.holdings]);

  const totalHoldingsValue = useMemo(
    () => displayRows.reduce((sum, r) => sum + r.currentValue, 0),
    [displayRows]
  );
  const totalHoldingsCost = useMemo(
    () => displayRows.reduce((sum, r) => sum + r.costBasis, 0),
    [displayRows]
  );

  const totalPortfolioValue =
    Math.round((totalHoldingsValue + activeCashTotal) * 100) / 100;

  const totalGain = Math.round((totalHoldingsValue - totalHoldingsCost) * 100) / 100;
  const totalGainPct =
    totalHoldingsCost > 0 ? (totalGain / totalHoldingsCost) * 100 : 0;

  // Portfolio growth line series
  const growthPoints = useMemo<PortfolioPoint[]>(() => {
    if (!hasRealHoldings) {
      return buildPlaceholderSeries(totalPortfolioValue, timeframe);
    }

    const invAccountIds = new Set(investmentAccounts.map((a) => a.id));
    const now = new Date();
    const daysBackMap: Record<Timeframe, number> = {
      '1D': 1,
      '1W': 7,
      '1M': 30,
      '3M': 90,
      YTD: Math.max(
        1,
        Math.ceil(
          (now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      ),
      '1Y': 365,
      ALL: 3650,
    };

    const cutoffMs = now.getTime() - daysBackMap[timeframe] * 24 * 60 * 60 * 1000;
    const invTxs = state.transactions
      .filter(
        (t) =>
          t.type === 'transfer' &&
          (invAccountIds.has(t.accountId) ||
            (t.toAccountId && invAccountIds.has(t.toAccountId)))
      )
      .sort((a, b) => a.date.localeCompare(b.date));

    const pts: PortfolioPoint[] = [];
    if (invTxs.length > 0) {
      let running = 0;
      invTxs.forEach((tx) => {
        const delta =
          tx.toAccountId && invAccountIds.has(tx.toAccountId)
            ? tx.amount
            : -tx.amount;
        running = Math.max(0, running + delta);
        const txMs = new Date(`${tx.date}T00:00:00`).getTime();
        if (txMs >= cutoffMs || timeframe === 'ALL') {
          pts.push({
            dateLabel: formatDisplayDate(tx.date),
            value: Math.round(running * 100) / 100,
          });
        }
      });
    }

    if (pts.length === 0) {
      const startVal = Math.max(
        0,
        Math.round((totalHoldingsCost + activeCashTotal) * 100) / 100
      );
      pts.push({ dateLabel: 'Invested', value: startVal });
      if (timeframe !== '1D') {
        pts.push({
          dateLabel: 'Mid-period',
          value: Math.round(((startVal + totalPortfolioValue) / 2) * 100) / 100,
        });
      }
      pts.push({ dateLabel: 'Today', value: totalPortfolioValue });
    } else if (pts[pts.length - 1].value !== totalPortfolioValue) {
      pts.push({ dateLabel: 'Today', value: totalPortfolioValue });
    }

    return pts;
  }, [
    hasRealHoldings,
    investmentAccounts,
    state.transactions,
    timeframe,
    totalPortfolioValue,
    totalHoldingsCost,
    activeCashTotal,
  ]);

  // Period delta shown on card 1 when switching timeframe
  const displayedGain = useMemo(() => {
    if (!hasRealHoldings && timeframe !== 'ALL' && growthPoints.length >= 2) {
      const start = growthPoints[0].value;
      const end = growthPoints[growthPoints.length - 1].value;
      const diff = Math.round((end - start) * 100) / 100;
      const pct = start > 0 ? (diff / start) * 100 : 0;
      return { amount: diff, pct };
    }
    return { amount: totalGain, pct: totalGainPct };
  }, [hasRealHoldings, timeframe, growthPoints, totalGain, totalGainPct]);

  // Asset Allocation Donut slices
  const allocationSlices = useMemo(() => {
    const bucketTotals = new Map<AllocationBucket, number>();

    displayRows.forEach((row) => {
      bucketTotals.set(
        row.bucket,
        (bucketTotals.get(row.bucket) || 0) + Math.max(row.currentValue, 0)
      );
    });
    if (activeCashTotal > 0) {
      bucketTotals.set('Cash', activeCashTotal);
    }

    const grandTotal = Array.from(bucketTotals.values()).reduce((a, b) => a + b, 0);
    if (grandTotal <= 0) return [];

    const radius = 62;
    const circumference = 2 * Math.PI * radius;
    let runningOffset = 0;

    return Array.from(bucketTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([bucket, value]) => {
        const length = (value / grandTotal) * circumference;
        const offset = -runningOffset;
        runningOffset += length;
        return {
          label: bucket,
          value,
          pct: (value / grandTotal) * 100,
          color: BUCKET_COLORS[bucket],
          length,
          offset,
          circumference,
        };
      });
  }, [displayRows, activeCashTotal]);

  const visibleRows = showAllHoldings ? displayRows : displayRows.slice(0, 5);
  const hasMoreRows = displayRows.length > 5;

  const openNewHolding = (preset?: DisplayRow) => {
    setEditing(null);
    if (preset) {
      setName(preset.name);
      setProvider(preset.provider);
      setTicker(preset.ticker);
      setAssetClass(preset.assetClass);
      setUnits(String(preset.shares));
      setCostBasis(String(preset.costBasis));
      setCurrentValue(String(preset.currentValue));
      setCurrentRate('');
    } else {
      setName('');
      setProvider('');
      setTicker('');
      setAssetClass('NSE Stocks');
      setUnits('1');
      setCostBasis('');
      setCurrentValue('');
      setCurrentRate('');
    }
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
    };

    if (editing) {
      updateHolding({ ...payload, id: editing.id });
    } else {
      addHolding(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Portfolio Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#14151F] dark:text-[#F4F4F8]">
            Portfolio
          </h2>
          <p className="text-sm text-[#6A6C7A] dark:text-[#A0A3B5]">
            Overview of your investments
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewHolding()}
          title="Add holding"
          aria-label="Add holding"
          className="w-11 h-11 rounded-full bg-[#EFEBFD] dark:bg-[#221E3A] border border-[#D6CEFB] dark:border-[#3B3173] text-[#5B3DF5] dark:text-[#A996FF] hover:bg-[#5B3DF5] hover:text-white dark:hover:bg-[#5B3DF5] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <TrendingUp className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* 1. TOTAL PORTFOLIO VALUE + LINE CHART */}
      <section className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.15fr] gap-6 items-end">
          {/* Left Readout */}
          <div className="space-y-2 self-start">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B3DF5] dark:text-[#A996FF]">
              Total portfolio value
            </p>
            <p className="text-3xl sm:text-[38px] font-extrabold tracking-tight tabular-nums text-[#14151F] dark:text-[#F4F4F8] leading-tight">
              {maskCurrency(totalPortfolioValue, isMasked)}
            </p>

            <div className="space-y-1 pt-0.5">
              <div
                className={`inline-flex items-center gap-1.5 text-sm font-bold tabular-nums ${
                  displayedGain.amount >= 0
                    ? 'text-[#15803D] dark:text-[#22C55E]'
                    : 'text-[#C2410C] dark:text-[#FB7185]'
                }`}
              >
                <span>
                  {displayedGain.amount >= 0 ? '+' : ''}
                  {maskCurrency(displayedGain.amount, isMasked)} (
                  {displayedGain.pct >= 0 ? '+' : ''}
                  {displayedGain.pct.toFixed(2)}%)
                </span>
                {displayedGain.amount >= 0 ? (
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                {TIMEFRAME_LABELS[timeframe]}
              </p>
            </div>
          </div>

          {/* Right Chart + Timeframe Filter */}
          <div className="space-y-3">
            <PortfolioGrowthChart
              points={growthPoints}
              isPositive={displayedGain.amount >= 0}
              isMasked={isMasked}
            />

            <div className="flex items-center justify-end gap-1.5 flex-wrap">
              {TIMEFRAMES.map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#5B3DF5] text-white'
                        : 'text-[#6A6C7A] dark:text-[#A0A3B5] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] hover:text-[#14151F] dark:hover:text-[#F4F4F8]'
                    }`}
                  >
                    {tf}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. ASSET ALLOCATION DONUT + KEY */}
      <section className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 sm:p-7 space-y-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B3DF5] dark:text-[#A996FF]">
          Asset allocation
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-center">
          {/* Donut Chart */}
          <div className="flex items-center justify-center">
            <div className="relative w-[176px] h-[176px] flex items-center justify-center">
              <svg
                viewBox="0 0 168 168"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Asset allocation donut chart"
              >
                <circle
                  cx="84"
                  cy="84"
                  r="62"
                  fill="none"
                  stroke="currentColor"
                  className="text-[#ECECF4] dark:text-[#232536]"
                  strokeWidth="20"
                />
                {allocationSlices.map((slice) => (
                  <circle
                    key={slice.label}
                    cx="84"
                    cy="84"
                    r="62"
                    fill="none"
                    stroke={slice.color}
                    strokeWidth="20"
                    strokeDasharray={`${slice.length} ${slice.circumference}`}
                    strokeDashoffset={slice.offset}
                  >
                    <title>
                      {slice.label}: {maskCurrency(slice.value, isMasked)} (
                      {slice.pct.toFixed(1)}%)
                    </title>
                  </circle>
                ))}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                <span className="text-xl font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  100%
                </span>
                <span className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
                  Allocated
                </span>
              </div>
            </div>
          </div>

          {/* Allocation Key */}
          <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
            {allocationSlices.map((slice) => (
              <div
                key={slice.label}
                className="py-3 first:pt-0 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] truncate">
                    {slice.label}
                  </span>
                </div>

                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-sm font-bold text-[#14151F] dark:text-[#F4F4F8]">
                    {slice.pct.toFixed(1)}%
                  </p>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: slice.color }}
                  >
                    {maskCurrency(slice.value, isMasked)}
                  </p>
                </div>
              </div>
            ))}

            <div className="pt-3 flex items-center justify-between gap-4">
              <span className="text-sm font-bold text-[#6A6C7A] dark:text-[#A0A3B5]">
                Total
              </span>
              <div className="text-right tabular-nums">
                <p className="text-sm font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                  100%
                </p>
                <p className="text-sm font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                  {maskCurrency(totalPortfolioValue, isMasked)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOLDINGS KEY & TABLE */}
      <section className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] overflow-hidden">
        <div className="px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B3DF5] dark:text-[#A996FF]">
            Holdings
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openNewHolding()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D6F53C] text-[#14151F] text-xs font-bold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add holding
            </button>

            {hasMoreRows && (
              <button
                type="button"
                onClick={() => setShowAllHoldings((prev) => !prev)}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B3DF5] dark:text-[#A996FF] hover:underline cursor-pointer whitespace-nowrap"
              >
                {showAllHoldings ? 'Show less' : 'View All'}
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform ${
                    showAllHoldings ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECECF4] dark:border-[#27293B] text-[11px] font-bold uppercase tracking-wider text-[#6A6C7A] dark:text-[#A0A3B5]">
                <th className="py-3 px-6">Asset</th>
                <th className="py-3 px-3 text-right">Shares</th>
                <th className="py-3 px-3 text-right">Price (KES)</th>
                <th className="py-3 px-3 text-right">Value (KES)</th>
                <th className="py-3 px-6 text-right">Change</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#ECECF4] dark:divide-[#27293B] text-sm">
              {visibleRows.map((row) => (
                <tr
                  key={row.id}
                  className="group hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white text-xs font-extrabold shrink-0"
                        style={{ backgroundColor: row.iconBg }}
                      >
                        <AssetClassIcon
                          assetClass={row.assetClass}
                          isInternational={row.market === 'International'}
                          className="w-4 h-4"
                        />
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              row.sourceHolding
                                ? openEditHolding(row.sourceHolding)
                                : openNewHolding(row)
                            }
                            className="font-bold text-[#14151F] dark:text-[#F4F4F8] hover:text-[#5B3DF5] dark:hover:text-[#A996FF] truncate text-left cursor-pointer"
                          >
                            {row.name}
                          </button>
                          {row.sourceHolding && (
                            <span className="inline-flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => openEditHolding(row.sourceHolding!)}
                                aria-label={`Edit ${row.name}`}
                                className="p-1 text-[#6A6C7A] hover:text-[#5B3DF5] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteHolding(row.sourceHolding!.id)}
                                aria-label={`Delete ${row.name}`}
                                className="p-1 text-[#6A6C7A] hover:text-[#E2552E] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] truncate">
                          {row.subtitle}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 text-right font-semibold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                    {row.shares.toLocaleString('en-KE')}
                  </td>

                  <td className="py-3.5 px-3 text-right font-semibold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                    {maskCurrency(row.unitPrice, isMasked)}
                  </td>

                  <td className="py-3.5 px-3 text-right font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                    {maskCurrency(row.currentValue, isMasked)}
                  </td>

                  <td
                    className={`py-3.5 px-6 text-right font-bold tabular-nums ${
                      row.changePct >= 0
                        ? 'text-[#15803D] dark:text-[#22C55E]'
                        : 'text-[#C2410C] dark:text-[#FB7185]'
                    }`}
                  >
                    {row.changePct >= 0 ? '+' : ''}
                    {row.changePct.toFixed(2)}%
                  </td>
                </tr>
              ))}

              {/* Cash Row */}
              <tr className="hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors">
                <td className="py-3.5 px-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: BUCKET_COLORS.Cash }}
                    >
                      <AssetClassIcon assetClass="Cash" className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openAddTransaction('transfer')}
                        className="font-bold text-[#14151F] dark:text-[#F4F4F8] hover:text-[#5B3DF5] dark:hover:text-[#A996FF] cursor-pointer text-left"
                      >
                        Cash
                      </button>
                      <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                        KES
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3 text-right text-[#6A6C7A] dark:text-[#A0A3B5]">
                  —
                </td>
                <td className="py-3.5 px-3 text-right text-[#6A6C7A] dark:text-[#A0A3B5]">
                  —
                </td>
                <td className="py-3.5 px-3 text-right font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  {maskCurrency(activeCashTotal, isMasked)}
                </td>
                <td className="py-3.5 px-6 text-right text-[#6A6C7A] dark:text-[#A0A3B5]">
                  —
                </td>
              </tr>
            </tbody>

            <tfoot>
              <tr className="border-t border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB]/70 dark:bg-[#1D1E2C]">
                <td
                  colSpan={3}
                  className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-[#5B3DF5] dark:text-[#A996FF]"
                >
                  Total portfolio value
                </td>
                <td className="py-4 px-3 text-right text-base font-extrabold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  {maskCurrency(totalPortfolioValue, isMasked)}
                </td>
                <td
                  className={`py-4 px-6 text-right text-xs font-bold tabular-nums whitespace-nowrap ${
                    totalGain >= 0
                      ? 'text-[#15803D] dark:text-[#22C55E]'
                      : 'text-[#C2410C] dark:text-[#FB7185]'
                  }`}
                >
                  {totalGain >= 0 ? '+' : ''}
                  {maskCurrency(totalGain, isMasked)} ({totalGainPct >= 0 ? '+' : ''}
                  {totalGainPct.toFixed(2)}%)
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Quiet Footer Caption */}
      <p className="text-center text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
        {hasRealHoldings
          ? 'Your recorded portfolio · Click any holding to edit or update'
          : 'Sample Kenyan & international placeholders · Click any row or Add holding to record yours'}
      </p>

      {/* HOLDING MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14151F]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Holding' : 'Add Investment Holding'}
        >
          <form
            onSubmit={handleSaveHolding}
            className="w-full max-w-[480px] bg-white dark:bg-[#171823] rounded-[24px] border border-[#ECECF4] dark:border-[#27293B] p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#14151F] dark:text-[#F4F4F8]">
                {editing ? 'Edit holding' : 'Add holding'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] cursor-pointer"
              >
                <X className="w-5 h-5 text-[#6A6C7A] dark:text-[#A0A3B5]" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Asset class
                  </span>
                  <select
                    value={assetClass}
                    onChange={(e) => setAssetClass(e.target.value as AssetClass)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  >
                    {ASSET_CLASSES.map((ac) => (
                      <option key={ac} value={ac}>
                        {ac}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Market / Provider
                  </span>
                  <input
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="e.g. NSE Kenya or Vanguard"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Asset name
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Safaricom PLC or Vanguard S&P 500"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Ticker
                  </span>
                  <input
                    type="text"
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="SCOM / VOO"
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Shares / Units
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={units}
                    onChange={(e) => setUnits(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Invested (KSh)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={costBasis}
                    onChange={(e) => setCostBasis(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                    Current value (KSh)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#ECECF4] dark:border-[#27293B] bg-[#F7F7FB] dark:bg-[#1E202E] px-3 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 min-h-[44px] rounded-full text-sm font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 min-h-[44px] rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-bold cursor-pointer hover:brightness-95"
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
