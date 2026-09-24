import {
  DashboardSummary,
  Debt,
  DebtSimulationResult,
  Subscription,
  SettlementSummary,
  WalletSyncEvent,
} from '../types';

const API_BASE_URL = 'http://localhost:8080/api/v1';
const WS_URL = 'ws://localhost:8080/ws';

export const api = {
  async getDashboard(): Promise<DashboardSummary> {
    try {
      const res = await fetch(`${API_BASE_URL}/dashboard`);
      if (!res.ok) throw new Error('Network response was not ok');
      return await res.json();
    } catch (e) {
      console.warn('Backend not responding, using offline fallback state', e);
      return getOfflineDashboard();
    }
  },

  async getSubscriptions(): Promise<{ subscriptions: Subscription[]; settlement: SettlementSummary }> {
    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions`);
      if (!res.ok) throw new Error('Network response was not ok');
      return await res.json();
    } catch (e) {
      return {
        subscriptions: getOfflineSubscriptions(),
        settlement: getOfflineSettlement(),
      };
    }
  },

  async getDebts(): Promise<Debt[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/debts`);
      if (!res.ok) throw new Error('Network response was not ok');
      return await res.json();
    } catch (e) {
      return getOfflineDebts();
    }
  },

  async simulateDebts(strategy: 'snowball' | 'avalanche', extraMonthlyContribution: number): Promise<DebtSimulationResult> {
    try {
      const res = await fetch(`${API_BASE_URL}/debts/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy,
          extraMonthlyContribution,
          householdId: 'hh-beltran-sofia',
        }),
      });
      if (!res.ok) throw new Error('Network response was not ok');
      return await res.json();
    } catch (e) {
      return getOfflineSimulation(strategy, extraMonthlyContribution);
    }
  },

  async sendApplePayWebhook(merchant: string, amount: number, notes?: string): Promise<WalletSyncEvent> {
    const res = await fetch(`${API_BASE_URL}/sync/apple-wallet-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant,
        amount,
        householdId: 'hh-beltran-sofia',
        deviceUserId: 'usr-beltran',
        cardSummary: 'Santander Débito *4920',
        notes: notes || 'Pago contactless Apple Pay',
      }),
    });
    const data = await res.json();
    return data.event;
  },

  async sendGooglePayWebhook(merchant: string, amount: number, notes?: string): Promise<WalletSyncEvent> {
    const res = await fetch(`${API_BASE_URL}/sync/google-wallet-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant,
        amount,
        householdId: 'hh-beltran-sofia',
        deviceUserId: 'usr-sofia',
        cardSummary: 'BBVA Crédito *8114',
        notes: notes || 'Pago contactless Google Pay',
      }),
    });
    const data = await res.json();
    return data.event;
  },

  async confirmEvent(eventId: string, status: string, associatedDebtId?: string, paymentAmount?: number): Promise<WalletSyncEvent> {
    const res = await fetch(`${API_BASE_URL}/sync/events/${eventId}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        associatedDebtId,
        paymentAmount,
      }),
    });
    return await res.json();
  },

  connectWebSocket(onMessage: (event: { type: string; data: any }) => void): () => void {
    try {
      const ws = new WebSocket(WS_URL);
      ws.onmessage = (e) => {
        try {
          const parsed = JSON.parse(e.data);
          onMessage(parsed);
        } catch (err) {
          console.error('Error parsing WS message', err);
        }
      };
      return () => ws.close();
    } catch (err) {
      console.warn('Could not establish WebSocket connection', err);
      return () => {};
    }
  },
};

// Offline Seed Fallbacks
function getOfflineDashboard(): DashboardSummary {
  return {
    household: {
      id: 'hh-beltran-sofia',
      name: 'Hogar Beltrán & Sofía',
      memberIds: ['usr-beltran', 'usr-sofia'],
    },
    totalMonthlyIncome: 4500,
    totalSubscriptions: 279.88,
    totalDebtBalance: 12800,
    debtPaidSoFar: 6600,
    totalDebtOriginal: 19400,
    debtPaidPercentage: 34.0,
    members: [
      {
        id: 'usr-beltran',
        name: 'Beltrán',
        email: 'beltran@finanzsync.app',
        avatarColor: '#10B981',
        householdId: 'hh-beltran-sofia',
        walletType: 'apple_pay',
        deviceName: 'iPhone 15 Pro de Beltrán',
        cardLast4: '4920',
        bankName: 'Santander Débito',
      },
      {
        id: 'usr-sofia',
        name: 'Sofía',
        email: 'sofia@finanzsync.app',
        avatarColor: '#A855F7',
        householdId: 'hh-beltran-sofia',
        walletType: 'google_pay',
        deviceName: 'Pixel 8 de Sofía',
        cardLast4: '8114',
        bankName: 'BBVA Crédito',
      },
    ],
    connectedWallets: [
      {
        id: 'usr-beltran',
        name: 'Beltrán',
        email: 'beltran@finanzsync.app',
        avatarColor: '#10B981',
        householdId: 'hh-beltran-sofia',
        walletType: 'apple_pay',
        deviceName: 'iPhone 15 Pro de Beltrán',
        cardLast4: '4920',
        bankName: 'Santander Débito',
      },
      {
        id: 'usr-sofia',
        name: 'Sofía',
        email: 'sofia@finanzsync.app',
        avatarColor: '#A855F7',
        householdId: 'hh-beltran-sofia',
        walletType: 'google_pay',
        deviceName: 'Pixel 8 de Sofía',
        cardLast4: '8114',
        bankName: 'BBVA Crédito',
      },
    ],
    recentTransactions: [
      {
        id: 'evt-1',
        householdId: 'hh-beltran-sofia',
        deviceUserId: 'usr-beltran',
        userName: 'Beltrán',
        walletSource: 'apple_pay',
        deviceName: 'iPhone 15 Pro de Beltrán',
        cardSummary: 'Santander Débito *4920',
        merchant: 'Supermercado Mercadona',
        amount: 68.4,
        currency: 'USD',
        timestamp: new Date().toISOString(),
        aiSuggestionCategory: 'Alimentación del Hogar',
        aiSuggestionAction: 'shared_50_50',
        status: 'pending_review',
        notes: 'Compra semanal de despensa',
      },
      {
        id: 'evt-2',
        householdId: 'hh-beltran-sofia',
        deviceUserId: 'usr-sofia',
        userName: 'Sofía',
        walletSource: 'google_pay',
        deviceName: 'Pixel 8 de Sofía',
        cardSummary: 'BBVA Crédito *8114',
        merchant: 'Abono Tarjeta Visa Oro',
        amount: 250.0,
        currency: 'USD',
        timestamp: new Date().toISOString(),
        aiSuggestionCategory: 'Pago de Deuda',
        aiSuggestionAction: 'debt_payoff',
        status: 'applied_to_debt',
        associatedDebtId: 'debt-visa',
        notes: 'Abono extraordinario al plan Bola de Nieve',
      },
    ],
    settlement: getOfflineSettlement(),
  };
}

function getOfflineSubscriptions(): Subscription[] {
  return [
    {
      id: 'sub-netflix',
      householdId: 'hh-beltran-sofia',
      payerUserId: 'usr-sofia',
      name: 'Netflix 4K Familiar',
      category: 'streaming',
      amount: 22.99,
      billingDay: 15,
      splitType: 'equal_50_50',
      userSplitRatio: 50.0,
      paymentMethod: 'google_pay',
      nextBillingDate: '2026-10-15',
      isActive: true,
    },
    {
      id: 'sub-spotify',
      householdId: 'hh-beltran-sofia',
      payerUserId: 'usr-beltran',
      name: 'Spotify Familiar',
      category: 'streaming',
      amount: 16.99,
      billingDay: 28,
      splitType: 'equal_50_50',
      userSplitRatio: 50.0,
      paymentMethod: 'apple_pay',
      nextBillingDate: '2026-10-28',
      isActive: true,
    },
    {
      id: 'sub-internet',
      householdId: 'hh-beltran-sofia',
      payerUserId: 'usr-beltran',
      name: 'Internet Fibra Óptica 1Gbps',
      category: 'home_utilities',
      amount: 65.0,
      billingDay: 5,
      splitType: 'proportional',
      userSplitRatio: 60.0,
      paymentMethod: 'apple_pay',
      nextBillingDate: '2026-10-05',
      isActive: true,
    },
    {
      id: 'sub-gym',
      householdId: 'hh-beltran-sofia',
      payerUserId: 'usr-sofia',
      name: 'Gimnasio Dúo (SmartFit)',
      category: 'wellness',
      amount: 59.9,
      billingDay: 10,
      splitType: 'equal_50_50',
      userSplitRatio: 50.0,
      paymentMethod: 'google_pay',
      nextBillingDate: '2026-10-10',
      isActive: true,
    },
    {
      id: 'sub-utilities',
      householdId: 'hh-beltran-sofia',
      payerUserId: 'usr-beltran',
      name: 'Electricidad & Agua',
      category: 'home_utilities',
      amount: 115.0,
      billingDay: 20,
      splitType: 'equal_50_50',
      userSplitRatio: 50.0,
      paymentMethod: 'apple_pay',
      nextBillingDate: '2026-10-20',
      isActive: true,
    },
  ];
}

function getOfflineSettlement(): SettlementSummary {
  return {
    householdId: 'hh-beltran-sofia',
    userAPaidTotal: 196.99,
    userBPaidTotal: 82.89,
    netDifference: 57.05,
    owedByUserId: 'usr-sofia',
    owedByUserName: 'Sofía',
    owedToUserId: 'usr-beltran',
    owedToUserName: 'Beltrán',
    settlementText: 'Sofía le debe a Beltrán $57.05 para quedar al día este mes.',
  };
}

function getOfflineDebts(): Debt[] {
  return [
    {
      id: 'debt-visa',
      householdId: 'hh-beltran-sofia',
      ownerUserId: 'usr-beltran',
      name: 'Tarjeta Visa Oro',
      category: 'credit_card',
      totalOriginal: 5000,
      remainingBalance: 3200,
      interestRateApr: 22.4,
      minimumPayment: 110,
      priorityOrder: 1,
      estimatedPayoff: 'Noviembre 2025',
    },
    {
      id: 'debt-personal',
      householdId: 'hh-beltran-sofia',
      ownerUserId: 'usr-sofia',
      name: 'Crédito de Consumo',
      category: 'personal_loan',
      totalOriginal: 4400,
      remainingBalance: 2400,
      interestRateApr: 14.0,
      minimumPayment: 95,
      priorityOrder: 2,
      estimatedPayoff: 'Junio 2026',
    },
    {
      id: 'debt-auto',
      householdId: 'hh-beltran-sofia',
      ownerUserId: 'usr-beltran',
      name: 'Préstamo Automotriz',
      category: 'car_loan',
      totalOriginal: 10000,
      remainingBalance: 7200,
      interestRateApr: 8.5,
      minimumPayment: 285,
      priorityOrder: 3,
      estimatedPayoff: 'Diciembre 2027',
    },
  ];
}

function getOfflineSimulation(strategy: 'snowball' | 'avalanche', extra: number): DebtSimulationResult {
  const baseMonths = 48;
  const accMonths = Math.max(12, Math.round(baseMonths - (extra / 250) * 14));
  return {
    strategy,
    extraMonthlyContribution: extra,
    totalDebt: 12800,
    baselineMonths: baseMonths,
    baselineTotalInterest: 4210,
    acceleratedMonths: accMonths,
    acceleratedTotalInterest: Math.max(800, Math.round(4210 - (extra / 250) * 1840)),
    monthsSaved: baseMonths - accMonths,
    interestSaved: Math.round((extra / 250) * 1840),
    projectedPayoffDate: 'Octubre 2027',
    monthlyPaymentTotal: 490 + extra,
    partnerAllocations: [
      {
        userId: 'usr-beltran',
        userName: 'Beltrán',
        monthlyShare: Math.round((490 + extra) * 0.57),
        percentage: 57,
        avatarColor: '#10B981',
      },
      {
        userId: 'usr-sofia',
        userName: 'Sofía',
        monthlyShare: Math.round((490 + extra) * 0.43),
        percentage: 43,
        avatarColor: '#A855F7',
      },
    ],
    prioritizedDebts: getOfflineDebts(),
    schedulePreview: [
      { monthIndex: 1, dateLabel: 'Nov 2026', totalBalance: 12100, principalPaid: 700, interestPaid: 140, debtsActiveCount: 3 },
      { monthIndex: 6, dateLabel: 'Abr 2027', totalBalance: 8600, principalPaid: 720, interestPaid: 105, debtsActiveCount: 2, paidOffDebtNames: ['Tarjeta Visa Oro'] },
      { monthIndex: 12, dateLabel: 'Oct 2027', totalBalance: 3200, principalPaid: 740, interestPaid: 45, debtsActiveCount: 1, paidOffDebtNames: ['Crédito de Consumo'] },
    ],
  };
}
