export type AccountType =
  | 'mpesa_wallet'
  | 'bank'
  | 'mobile_bank'
  | 'investment'
  | 'sacco'
  | 'chama'
  | 'pension'
  | 'cash'
  | 'foreign_currency';

export type PaymentMethod =
  | 'Send Money'
  | 'Paybill'
  | 'Buy Goods (Till)'
  | 'Pochi la Biashara'
  | 'Cash';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type CategoryType = 'expense' | 'income';

export type LifeAspect =
  | 'overview'
  | 'tasks'
  | 'finance'
  | 'health'
  | 'nutrition'
  | 'fitness'
  | 'learning'
  | 'habits'
  | 'profile';

export type LifePillarAspect = 'health' | 'nutrition' | 'fitness' | 'learning' | 'habits';
export type LifeTaskAspect = 'general' | 'finance' | LifePillarAspect;
export type LifeTaskPriority = 'low' | 'medium' | 'high';

export interface PersonalProfile {
  fullName: string;
  preferredName: string;
  tagline: string;
  location: string;
  phone: string;
  birthday: string;
  bloodGroup: string;
  emergencyContact: string;
  vision: string;
}

export interface LifeTask {
  id: string;
  title: string;
  aspect: LifeTaskAspect;
  priority: LifeTaskPriority;
  dueDate?: string;
  completed: boolean;
  note?: string;
}

export interface LifePillarItem {
  id: string;
  label: string;
  detail: string;
  done: boolean;
}

export interface LifePillar {
  id: LifePillarAspect;
  aspect: LifePillarAspect;
  metricLabel: string;
  metricValue: number;
  metricTarget: number;
  metricUnit: string;
  secondaryText: string;
  items: LifePillarItem[];
  notes: string;
}

export type NavPage =
  | 'dashboard'
  | 'history'
  | 'budget'
  | 'accounts'
  | 'investments'
  | 'goals'
  | 'tax'
  | 'advisor';

export type DebtType =
  | 'M-Shwari'
  | 'KCB M-Pesa'
  | 'Fuliza'
  | 'HELB'
  | 'SACCO loan'
  | 'Bank loan'
  | 'Credit card'
  | 'Friends and family';

export type AssetClass =
  | 'Money Market Fund'
  | 'Treasury Bills & Bonds'
  | 'SACCO'
  | 'Unit Trust'
  | 'NSE Stocks'
  | 'Pension Scheme';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  subtype?: string;
  institution: string;
  balance: number; // Stored in KSh (for foreign_currency, converted KSh value)
  balanceSet: boolean;
  maskedRef: string;
  currencyCode?: string;
  fxRateToKes?: number;
  userRateNote?: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  type: TransactionType;
  accountId: string;
  toAccountId?: string;
  toDebtId?: string;
  fundedByDebtId?: string;
  fromReceivableId?: string;
  borrowedDebtId?: string;
  excludeFromIncome?: boolean;
  skipAutoFulizaSweep?: boolean;
  autoFulizaRepaid?: number;
  autoFulizaDebtId?: string;
  categoryId: string;
  paymentMethod: PaymentMethod;
  mpesaCode?: string;
  feeAmount?: number;
  linkedParentTxId?: string;
  isFeeEntry?: boolean;
  note: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  cycleId: string;
  plannedAmount: number;
  cadence: 'cycle' | 'daily_workday';
  dailyAmount?: number;
  workdaysCount?: number;
  label?: string;
  autoAdjustedByFriday?: boolean;
  previousPlannedAmount?: number;
  fridayAdjustmentReason?: string;
}

export interface Debt {
  id: string;
  name: string;
  debtType: DebtType;
  lender: string;
  balance: number;
  creditLimit?: number;
  trackTerms: boolean;
  interestRate?: number;
  monthlyRepayment?: number;
  dueDate?: string; // YYYY-MM-DD
  note?: string;
}

export interface Receivable {
  id: string;
  person: string;
  amount: number;
  dueDate?: string;
  note?: string;
  status: 'pending' | 'settled';
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  hasDeadline: boolean;
  deadline?: string; // YYYY-MM-DD
  isEmergencyFund?: boolean;
  paceLabel?: string;
}

export interface Holding {
  id: string;
  name: string;
  provider?: string;
  ticker: string;
  assetClass: AssetClass;
  units: number;
  costBasis: number;
  currentValue: number;
  currentRate?: number;
  rateSource?: string;
  rateDate?: string;
}

export type WatchlistStatus = 'Researching' | 'Shortlisted' | 'Rejected' | 'Invested';

export interface WatchlistQuestion {
  id: string;
  text: string;
  checked: boolean;
}

export interface WatchlistItem {
  id: string;
  assetClass: AssetClass;
  providerName: string;
  rate?: number;
  dateChecked?: string;
  source?: string;
  minimumDeposit?: string;
  fees?: string;
  status: WatchlistStatus;
  questions: WatchlistQuestion[];
}

export interface ResearchNote {
  id: string;
  title: string;
  linkedOption: AssetClass | 'General';
  date: string;
  sourceUrl?: string;
  tags: string[];
  body: string;
  pinned: boolean;
}

export interface Paycheck {
  id: string;
  cycleId: string; // e.g. 2026-11 or 2026-12
  label: string; // e.g. November 2026 Salary
  grossPay: number;
  paye: number;
  nssfTier1: number;
  nssfTier2: number;
  shif: number;
  housingLevy: number;
  netPay: number;
  status: 'expected' | 'received';
  destinationAccountId: string;
  plannedAccountNote?: string;
  payDate?: string; // YYYY-MM-DD
  cycleStart?: string; // YYYY-MM-DD
  cycleEnd?: string; // YYYY-MM-DD
  cycleEndUnconfirmed?: boolean;
}

export interface RecurringRule {
  id: string;
  name: string;
  type: 'expense' | 'income';
  amount: number;
  cadence: 'monthly' | 'workday';
  categoryId: string;
  accountId: string;
  paymentMethod: PaymentMethod;
  nextDate?: string;
  active: boolean;
}

export interface InsurancePolicy {
  id: string;
  name: string;
  policyType: string;
  memberNumberMasked?: string;
  status: 'Active' | 'Pending' | 'Inactive';
  monthlyContribution: number;
  note?: string;
}

export interface ActivityLog {
  id: string;
  eventType: 'sign_in' | 'unlock' | 'lock' | 'export_csv' | 'sign_out_all' | 'pin_change';
  detail: string;
  deviceLabel: string;
  timestamp: string; // ISO string
}

export interface UserSettings {
  theme: 'light' | 'dark';
  privacyMasked: boolean;
  kraPinMasked: string;
  taxReliefInsurance: number;
  taxReliefPension: number;
  emergencyTargetOverride?: number;
  mpesaResearchNotes: string;
  currentCycleId: string;
  currentCycleStart: string; // YYYY-MM-DD
  currentCycleEnd: string; // YYYY-MM-DD
  cycleEndUnconfirmed: boolean;
  cycleEndOptions: string;
  pinHash?: string;
  pinSalt?: string;
  totpEnabled: boolean;
  totpSecret?: string;
  webauthnCredentialId?: string;
  revokedBefore?: number;
  inactivityLockMinutes?: number;
  lockOnBackground?: boolean;
  fulizaDec10Applied?: boolean;
  investmentStepperSteps?: string[];
  fridayAutoBudgetEnabled?: boolean;
  fridayAutoInsightsEnabled?: boolean;
}

export interface FridaySavingsHighlight {
  title: string;
  categoryOrItem: string;
  currentMonthlyKes: number;
  potentialMonthlySavingKes: number;
  actionText: string;
}

export interface FridayGoalSuggestion {
  name: string;
  targetAmountKes: number;
  suggestedMonthlyKes: number;
  timelineLabel: string;
  lifestyleReason: string;
  paceLabel: string;
}

export interface FridayExpenseForecast {
  title: string;
  categoryId: string;
  categoryName: string;
  expectedDate: string;
  estimatedAmountKes: number;
  confidence: 'high' | 'medium' | 'low';
  basis: string;
}

export interface FridayBudgetAdjustment {
  categoryId: string;
  categoryName: string;
  currentPlannedKes: number;
  recommendedPlannedKes: number;
  reason: string;
}

export interface FridayDealRecommendation {
  itemName: string;
  itemType: 'insurance' | 'subscription' | 'utility_fee';
  currentCostKes: number;
  alternativeTitle: string;
  estimatedMonthlyCostKes: number;
  monthlySavingsKes: number;
  summary: string;
}

export interface FridayBriefing {
  greetingHeadline: string;
  plainLanguageSpending: string;
  savingsHighlights: FridaySavingsHighlight[];
  personalizedGoals: FridayGoalSuggestion[];
  upcomingForecasts: FridayExpenseForecast[];
  budgetAdjustments: FridayBudgetAdjustment[];
  betterDeals: FridayDealRecommendation[];
}

export interface FridayLiveDealsResponse {
  summary: string;
  sources: { title: string; uri: string }[];
  updatedAt: string;
}

export interface FinanceState {
  settings: UserSettings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  receivables: Receivable[];
  goals: Goal[];
  holdings: Holding[];
  watchlist: WatchlistItem[];
  researchNotes: ResearchNote[];
  paychecks: Paycheck[];
  recurring: RecurringRule[];
  insurance: InsurancePolicy[];
  activityLogs: ActivityLog[];
}
