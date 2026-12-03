export type Difficulty = 'Fácil' | 'Media' | 'Alta';

export type MacroCycleId = 'expansion' | 'boom' | 'inflation' | 'recession';

export interface MacroCycle {
  id: MacroCycleId;
  label: string;
  emoji: string;
  description: string;
  monthsLeft: number;
}

export interface Profession {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  difficulty: Difficulty;
  salary: number;
  fixedExpenses: number;
  startingCash: number;
  startingDebt: number;
  startingDebtPayment: number;
  accent: 'emerald' | 'cyan' | 'violet' | 'amber';
}

export interface StockAsset {
  ticker: string;
  name: string;
  sector: string;
  emoji: string;
  price: number;
  prevPrice: number;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  history: number[];
  volatility: number;
  drift: number;
  monthlyDividendPerShare: number;
  isOpportunityStock?: boolean;
  sharesOwned: number;
  avgBuyPrice: number;
}

export type DealKind = 'real_estate' | 'business';
export type DealRarity = 'common' | 'rare' | 'epic';

export interface MarketDeal {
  id: string;
  templateId: string;
  kind: DealKind;
  title: string;
  subtitle: string;
  emoji: string;
  rarity: DealRarity;
  cost: number;
  downPayment: number;
  mortgage: number;
  monthlyCashflow: number;
  energyCost: number;
  isTrap?: boolean;
}

export interface OwnedAsset {
  id: string;
  kind: DealKind;
  title: string;
  subtitle: string;
  emoji: string;
  purchasePrice: number;
  currentValue: number;
  mortgageRemaining: number;
  monthlyCashflow: number;
  acquiredMonth: number;
  isTrap?: boolean;
}

export interface Loan {
  id: string;
  label: string;
  kind: 'starter' | 'bank' | 'doodad';
  principal: number;
  monthlyPayment: number;
}

export type EventTone = 'positive' | 'negative' | 'neutral' | 'choice';

export interface StockImpact {
  ticker?: string; // undefined = rest of market / all stocks
  pctDelta?: number;
  setPrice?: number;
  splitFactor?: number; // e.g., 2 for 2:1 split (doubles shares, halves price)
}

export interface EventChoice {
  id: string;
  label: string;
  sublabel: string;
  cashDelta?: number;
  healthDelta?: number;
  happinessDelta?: number;
  salaryPctDelta?: number;
  fixedExpenseDelta?: number;
  iqDelta?: number;
  layoffMonths?: number;
  addChild?: boolean;
  addLoan?: {
    label: string;
    principal: number;
    monthlyPayment: number;
  };
  sellAssetOffer?: {
    assetId: string;
    offerPrice: number;
    closingFee?: number;
  };
  stockImpacts?: StockImpact[];
  mentorTip?: string;
  accent: 'emerald' | 'amber' | 'rose' | 'slate';
}

export interface GameEvent {
  id: string;
  kind: 'opportunity' | 'expense' | 'market' | 'life' | 'doodad' | 'buyer_offer' | 'crisis';
  title: string;
  description: string;
  emoji: string;
  tone: EventTone;
  choices: EventChoice[];
}

export interface LifeAction {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  cost: number;
  cashGain?: number;
  energyCost: number;
  healthDelta: number;
  happinessDelta: number;
  salaryGrowthPct?: number;
  iqDelta?: number;
  badge: string;
}

export interface MonthlyLogEntry {
  month: number;
  cash: number;
  passiveIncome: number;
  expenses: number;
  netWorth: number;
  cashflow: number;
}

export interface MonthSummary {
  month: number;
  salary: number;
  assetPassiveIncome: number;
  dividendIncome: number;
  fixedExpenses: number;
  debtPayments: number;
  netCashflow: number;
  burnoutPenalty: number;
  wasLaidOff: boolean;
}

export type GameStatus = 'playing' | 'won' | 'bankrupt';

export interface MissionProgress {
  id: string;
  title: string;
  rewardLabel: string;
  completed: boolean;
}

export interface GameState {
  version: number;
  gameId: string;
  status: GameStatus;
  month: number;
  professionId: string;
  professionName: string;
  professionEmoji: string;
  cash: number;
  salary: number;
  fixedExpenses: number;
  childrenCount: number;
  layoffMonthsRemaining: number;
  financialIQ: number;
  hasLLC: boolean;
  completedMissions: string[];
  macroCycle: MacroCycle;
  health: number;
  happiness: number;
  energy: number;
  maxEnergy: number;
  stocks: StockAsset[];
  availableDeals: MarketDeal[];
  ownedAssets: OwnedAsset[];
  loans: Loan[];
  pendingEvent: GameEvent | null;
  lastMonthSummary: MonthSummary | null;
  lastMentorTip: string | null;
  history: MonthlyLogEntry[];
  dealsClosed: number;
  coursesCompleted: number;
  wonAtMonth?: number;
  bankruptReason?: string;
}

export interface FinancialSummary {
  salary: number;
  effectiveSalary: number;
  assetPassiveIncome: number;
  dividendIncome: number;
  totalPassiveIncome: number;
  passiveTaxRate: number;
  passiveTaxes: number;
  netPassiveIncome: number;
  salaryTaxes: number;
  totalTaxes: number;
  totalIncome: number;
  fixedExpenses: number;
  effectiveFixedExpenses: number;
  debtPayments: number;
  totalExpenses: number;
  monthlyCashflow: number;
  freedomProgress: number;
  emergencyMonths: number;
  iqDiscountPct: number;
  stocksValue: number;
  realAssetsEquity: number;
  totalAssetsValue: number;
  totalDebt: number;
  netWorth: number;
  availableCredit: number;
  bankLoanMonthlyRate: number;
  canFormLLC: boolean;
  llcCost: number;
  missions: MissionProgress[];
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  professionName: string;
  wonAtMonth: number;
  netWorth: number;
  updatedAt: string;
}

export type DailyCategory = 'activo_pasivo' | 'deuda' | 'inversion' | 'impuestos';

export interface DailyOption {
  id: string;
  label: string;
  sublabel?: string;
}

export interface DailyChallenge {
  id: string;
  category: DailyCategory;
  emoji: string;
  title: string;
  scenario: string;
  options: DailyOption[];
  correctOptionId: string;
  explanation: string;
  rewardCash: number;
  rewardIQ: number;
}

export interface DailyChallengePublic {
  id: string;
  dateKey: string;
  category: DailyCategory;
  emoji: string;
  title: string;
  scenario: string;
  options: DailyOption[];
  rewardCash: number;
  rewardIQ: number;
}

export interface DailyProfile {
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  totalXP: number;
  lastPlayedDate: string | null;
  todayAnswered: boolean;
  todayCorrect: boolean | null;
  todaySelectedOptionId: string | null;
  todayCorrectOptionId: string | null;
  todayExplanation: string | null;
}

export interface DailyPulseResponse {
  dateKey: string;
  challenge: DailyChallengePublic;
  profile: DailyProfile;
  appliedCashBonus?: number;
  appliedIQBonus?: number;
}

export interface StreakLeaderEntry {
  userId: string;
  displayName: string;
  currentStreak: number;
  bestStreak: number;
  totalXP: number;
}
