import { AssetClass, WatchlistQuestion } from '../types/finance';

export interface InvestmentOptionMeta {
  title: AssetClass;
  shortName: string;
  topBgColor: string;
  iconBgClass: string;
  accentColor: string;
  description: string;
  riskScore: 1 | 2 | 3 | 4 | 5;
  riskLabel: 'Low' | 'Medium' | 'High';
  liquidityScore: 1 | 2 | 3 | 4 | 5;
  liquidityLabel: 'Fast' | 'Medium' | 'Slow';
  compareChips: [string, string, string];
  learnMore: string;
}

export const ASSET_CLASS_META: Record<AssetClass, InvestmentOptionMeta> = {
  'Money Market Fund': {
    title: 'Money Market Fund',
    shortName: 'MMF',
    topBgColor: '#BFF2C4',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#4ADE80',
    description:
      'A regulated collective fund investing in short-term Treasury bills and bank deposits with regular interest.',
    riskScore: 1,
    riskLabel: 'Low',
    liquidityScore: 5,
    liquidityLabel: 'Fast',
    compareChips: ['Net yield', 'Management fees', 'Withdrawal time'],
    learnMore:
      'Money Market Funds pool money from many savers into low-volatility, short-term cash instruments. Typically, returns compound regularly and withdrawals are processed within a few working days, though minimums, fees, and withholding tax rules vary by provider.',
  },
  'Treasury Bills & Bonds': {
    title: 'Treasury Bills & Bonds',
    shortName: 'T-Bills & Bonds',
    topBgColor: '#C9BDFF',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#8B75FF',
    description:
      'Government securities issued by the Central Bank of Kenya over fixed short-term or multi-year periods.',
    riskScore: 1,
    riskLabel: 'Low',
    liquidityScore: 2,
    liquidityLabel: 'Slow',
    compareChips: ['Auction yield', 'Tenor length', 'Tax treatment'],
    learnMore:
      'Treasury bills are shorter-term securities, while Treasury bonds span multiple years with periodic coupon payments. Typically, capital stays committed until maturity unless sold on the secondary market, and minimum entry amounts or tax exemptions depend on the specific issue.',
  },
  SACCO: {
    title: 'SACCO',
    shortName: 'SACCO',
    topBgColor: '#FFD3B8',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#FB923C',
    description:
      'Member-owned cooperative taking regular savings that earn annual dividends and support affordable loans.',
    riskScore: 2,
    riskLabel: 'Low',
    liquidityScore: 2,
    liquidityLabel: 'Slow',
    compareChips: ['SASRA status', 'Dividend history', 'Loan multiplier'],
    learnMore:
      'SACCOs combine long-term BOSA share deposits with accessible FOSA savings accounts. Typically, members earn annual rebates or dividends and qualify for credit multiples of their deposits, subject to each cooperative’s notice rules and SASRA oversight.',
  },
  'Unit Trust': {
    title: 'Unit Trust',
    shortName: 'Unit Trust',
    topBgColor: '#BFE3F2',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#38BDF8',
    description:
      'Professionally managed balanced, bond, or equity funds offering broader diversification beyond cash.',
    riskScore: 3,
    riskLabel: 'Medium',
    liquidityScore: 4,
    liquidityLabel: 'Medium',
    compareChips: ['Asset mix', 'Expense ratio', 'Lock-in rules'],
    learnMore:
      'Unit Trusts let licensed fund managers spread your money across bonds, equities, or balanced portfolios. Unlike Money Market Funds, unit prices can rise or fall with market movements, so compare historical track records and total fees before investing.',
  },
  'NSE Stocks': {
    title: 'NSE Stocks',
    shortName: 'NSE Stocks',
    topBgColor: '#D6F53C',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#D6F53C',
    description:
      'Direct ownership of shares listed on the Nairobi Securities Exchange held through a licensed stockbroker.',
    riskScore: 5,
    riskLabel: 'High',
    liquidityScore: 3,
    liquidityLabel: 'Medium',
    compareChips: ['Dividend record', 'Brokerage fees', 'Fundamentals'],
    learnMore:
      'Buying shares on the Nairobi Securities Exchange makes you a part-owner in public Kenyan companies via a CDSC account. Share prices move daily and dividends are not guaranteed, so review company earnings and transaction costs carefully.',
  },
  'Pension Scheme': {
    title: 'Pension Scheme',
    shortName: 'Pension',
    topBgColor: '#E3DEFA',
    iconBgClass: 'bg-white/80 text-[#14151F]',
    accentColor: '#5B3DF5',
    description:
      'Long-term retirement savings managed through an RBA-regulated employer or Individual Pension Plan.',
    riskScore: 2,
    riskLabel: 'Low',
    liquidityScore: 1,
    liquidityLabel: 'Slow',
    compareChips: ['RBA license', 'Net return', 'Access rules'],
    learnMore:
      'Pension schemes focus on building long-term retirement income under Retirement Benefits Authority oversight. Contributions may offer tax relief up to statutory limits, while funds typically remain preserved until retirement age or qualifying milestones.',
  },
};

export const EXPLORE_OPTION_LIST: InvestmentOptionMeta[] = [
  ASSET_CLASS_META['Money Market Fund'],
  ASSET_CLASS_META['Treasury Bills & Bonds'],
  ASSET_CLASS_META.SACCO,
  ASSET_CLASS_META['Unit Trust'],
  ASSET_CLASS_META['NSE Stocks'],
  ASSET_CLASS_META['Pension Scheme'],
];

export const DEFAULT_WATCHLIST_QUESTIONS: Omit<WatchlistQuestion, 'id'>[] = [
  { text: 'Is it regulated and licensed?', checked: false },
  { text: 'What are all fees?', checked: false },
  { text: 'How long do withdrawals take?', checked: false },
  { text: 'How is interest paid?', checked: false },
];

export function createDefaultQuestions(): WatchlistQuestion[] {
  return DEFAULT_WATCHLIST_QUESTIONS.map((q, idx) => ({
    id: `q-${Date.now()}-${idx}`,
    text: q.text,
    checked: false,
  }));
}

export function isDateOlderThanDays(dateStr?: string, days = 30): boolean {
  if (!dateStr) return false;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  const diffMs = now.getTime() - parsed.getTime();
  return diffMs > days * 24 * 60 * 60 * 1000;
}

export function sanitizeSafeUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}
