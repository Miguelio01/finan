export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  householdId: string;
  walletType: 'apple_pay' | 'google_pay' | 'none';
  deviceName: string;
  cardLast4: string;
  bankName: string;
}

export interface Household {
  id: string;
  name: string;
  memberIds: string[];
}

export interface Income {
  id: string;
  userId: string;
  householdId: string;
  sourceName: string;
  amount: number;
  frequency: string;
}

export interface Subscription {
  id: string;
  householdId: string;
  payerUserId: string;
  name: string;
  category: 'streaming' | 'home_utilities' | 'wellness' | 'other';
  amount: number;
  billingDay: number;
  splitType: 'equal_50_50' | 'proportional' | 'custom';
  userSplitRatio: number;
  paymentMethod: 'apple_pay' | 'google_pay' | 'direct_debit';
  nextBillingDate: string;
  isActive: boolean;
}

export interface Debt {
  id: string;
  householdId: string;
  ownerUserId: string;
  name: string;
  category: 'credit_card' | 'personal_loan' | 'car_loan' | 'mortgage';
  totalOriginal: number;
  remainingBalance: number;
  interestRateApr: number;
  minimumPayment: number;
  priorityOrder: number;
  estimatedPayoff: string;
}

export interface PartnerDebtAllocation {
  userId: string;
  userName: string;
  monthlyShare: number;
  percentage: number;
  avatarColor: string;
}

export interface MonthlySchedulePoint {
  monthIndex: number;
  dateLabel: string;
  totalBalance: number;
  principalPaid: number;
  interestPaid: number;
  debtsActiveCount: number;
  paidOffDebtNames?: string[];
}

export interface DebtSimulationResult {
  strategy: 'snowball' | 'avalanche';
  extraMonthlyContribution: number;
  totalDebt: number;
  baselineMonths: number;
  baselineTotalInterest: number;
  acceleratedMonths: number;
  acceleratedTotalInterest: number;
  monthsSaved: number;
  interestSaved: number;
  projectedPayoffDate: string;
  monthlyPaymentTotal: number;
  partnerAllocations: PartnerDebtAllocation[];
  prioritizedDebts: Debt[];
  schedulePreview: MonthlySchedulePoint[];
}

export interface WalletSyncEvent {
  id: string;
  householdId: string;
  deviceUserId: string;
  userName: string;
  walletSource: 'apple_pay' | 'google_pay';
  deviceName: string;
  cardSummary: string;
  merchant: string;
  amount: number;
  currency: string;
  timestamp: string;
  aiSuggestionCategory: string;
  aiSuggestionAction: string;
  status: 'pending_review' | 'confirmed_shared' | 'confirmed_personal' | 'applied_to_debt';
  associatedDebtId?: string;
  notes?: string;
}

export interface SettlementSummary {
  householdId: string;
  userAPaidTotal: number;
  userBPaidTotal: number;
  netDifference: number;
  owedByUserId: string;
  owedByUserName: string;
  owedToUserId: string;
  owedToUserName: string;
  settlementText: string;
}

export interface DashboardSummary {
  household: Household;
  totalMonthlyIncome: number;
  totalSubscriptions: number;
  totalDebtBalance: number;
  debtPaidSoFar: number;
  totalDebtOriginal: number;
  debtPaidPercentage: number;
  members: User[];
  connectedWallets: User[];
  recentTransactions: WalletSyncEvent[];
  settlement: SettlementSummary;
}
