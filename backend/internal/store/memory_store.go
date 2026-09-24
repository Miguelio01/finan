package store

import (
	"errors"
	"sync"
	"time"

	"github.com/finanzsync/backend/internal/domain"
	"github.com/google/uuid"
)

// MemoryStore provides thread-safe in-memory storage seeded with couple data
type MemoryStore struct {
	mu            sync.RWMutex
	households    map[string]domain.Household
	users         map[string]domain.User
	incomes       map[string]domain.Income
	subscriptions map[string]domain.Subscription
	debts         map[string]domain.Debt
	walletEvents  []domain.WalletSyncEvent
}

// NewMemoryStore initializes store and populates sample household data
func NewMemoryStore() *MemoryStore {
	s := &MemoryStore{
		households:    make(map[string]domain.Household),
		users:         make(map[string]domain.User),
		incomes:       make(map[string]domain.Income),
		subscriptions: make(map[string]domain.Subscription),
		debts:         make(map[string]domain.Debt),
		walletEvents:  make([]domain.WalletSyncEvent, 0),
	}

	s.seedData()
	return s
}

func (s *MemoryStore) seedData() {
	householdID := "hh-beltran-sofia"
	userBeltranID := "usr-beltran"
	userSofiaID := "usr-sofia"

	// 1. Household
	s.households[householdID] = domain.Household{
		ID:        householdID,
		Name:      "Hogar Beltrán & Sofía",
		MemberIDs: []string{userBeltranID, userSofiaID},
		CreatedAt: time.Now().AddDate(0, -6, 0),
	}

	// 2. Users
	s.users[userBeltranID] = domain.User{
		ID:          userBeltranID,
		Name:        "Beltrán",
		Email:       "beltran@finanzsync.app",
		AvatarColor: "#10B981", // Emerald
		HouseholdID: householdID,
		WalletType:  "apple_pay",
		DeviceName:  "iPhone 15 Pro de Beltrán",
		CardLast4:   "4920",
		BankName:    "Santander Débito",
		CreatedAt:   time.Now().AddDate(0, -6, 0),
	}

	s.users[userSofiaID] = domain.User{
		ID:          userSofiaID,
		Name:        "Sofía",
		Email:       "sofia@finanzsync.app",
		AvatarColor: "#A855F7", // Purple/Indigo
		HouseholdID: householdID,
		WalletType:  "google_pay",
		DeviceName:  "Pixel 8 de Sofía",
		CardLast4:   "8114",
		BankName:    "BBVA Crédito",
		CreatedAt:   time.Now().AddDate(0, -6, 0),
	}

	// 3. Incomes ($2,500 + $2,000 = $4,500 monthly)
	inc1 := domain.Income{
		ID:          "inc-1",
		UserID:      userBeltranID,
		HouseholdID: householdID,
		SourceName:  "Salario Beltrán (Tech)",
		Amount:      2500.0,
		Frequency:   "monthly",
		CreatedAt:   time.Now(),
	}
	inc2 := domain.Income{
		ID:          "inc-2",
		UserID:      userSofiaID,
		HouseholdID: householdID,
		SourceName:  "Salario Sofía (Diseño)",
		Amount:      2000.0,
		Frequency:   "monthly",
		CreatedAt:   time.Now(),
	}
	s.incomes[inc1.ID] = inc1
	s.incomes[inc2.ID] = inc2

	// 4. Subscriptions
	subs := []domain.Subscription{
		{
			ID:              "sub-netflix",
			HouseholdID:     householdID,
			PayerUserID:     userSofiaID,
			Name:            "Netflix 4K Familiar",
			Category:        "streaming",
			Amount:          22.99,
			BillingDay:      15,
			SplitType:       "equal_50_50",
			UserSplitRatio:  50.0,
			PaymentMethod:   "google_pay",
			NextBillingDate: time.Now().AddDate(0, 0, 4),
			IsActive:        true,
		},
		{
			ID:              "sub-spotify",
			HouseholdID:     householdID,
			PayerUserID:     userBeltranID,
			Name:            "Spotify Familiar",
			Category:        "streaming",
			Amount:          16.99,
			BillingDay:      28,
			SplitType:       "equal_50_50",
			UserSplitRatio:  50.0,
			PaymentMethod:   "apple_pay",
			NextBillingDate: time.Now().AddDate(0, 0, 18),
			IsActive:        true,
		},
		{
			ID:              "sub-internet",
			HouseholdID:     householdID,
			PayerUserID:     userBeltranID,
			Name:            "Internet Fibra Óptica 1Gbps",
			Category:        "home_utilities",
			Amount:          65.00,
			BillingDay:      5,
			SplitType:       "proportional",
			UserSplitRatio:  60.0,
			PaymentMethod:   "apple_pay",
			NextBillingDate: time.Now().AddDate(0, 0, 25),
			IsActive:        true,
		},
		{
			ID:              "sub-gym",
			HouseholdID:     householdID,
			PayerUserID:     userSofiaID,
			Name:            "Gimnasio Dúo (SmartFit)",
			Category:        "wellness",
			Amount:          59.90,
			BillingDay:      10,
			SplitType:       "equal_50_50",
			UserSplitRatio:  50.0,
			PaymentMethod:   "google_pay",
			NextBillingDate: time.Now().AddDate(0, 0, 9),
			IsActive:        true,
		},
		{
			ID:              "sub-utilities",
			HouseholdID:     householdID,
			PayerUserID:     userBeltranID,
			Name:            "Electricidad & Agua (Luz y Servicios)",
			Category:        "home_utilities",
			Amount:          115.00,
			BillingDay:      20,
			SplitType:       "equal_50_50",
			UserSplitRatio:  50.0,
			PaymentMethod:   "apple_pay",
			NextBillingDate: time.Now().AddDate(0, 0, 12),
			IsActive:        true,
		},
	}
	for _, sub := range subs {
		s.subscriptions[sub.ID] = sub
	}

	// 5. Debts (Total Remaining: $12,800, Total Original: $19,400 -> 34% paid)
	debts := []domain.Debt{
		{
			ID:               "debt-visa",
			HouseholdID:      householdID,
			OwnerUserID:      userBeltranID,
			Name:             "Tarjeta Visa Oro",
			Category:         "credit_card",
			TotalOriginal:    5000.0,
			RemainingBalance: 3200.0,
			InterestRateAPR:  22.4,
			MinimumPayment:   110.0,
			PriorityOrder:    1,
			EstimatedPayoff:  "Noviembre 2025",
			CreatedAt:        time.Now().AddDate(0, -8, 0),
		},
		{
			ID:               "debt-personal",
			HouseholdID:      householdID,
			OwnerUserID:      userSofiaID,
			Name:             "Crédito de Consumo",
			Category:         "personal_loan",
			TotalOriginal:    4400.0,
			RemainingBalance: 2400.0,
			InterestRateAPR:  14.0,
			MinimumPayment:   95.0,
			PriorityOrder:    2,
			EstimatedPayoff:  "Junio 2026",
			CreatedAt:        time.Now().AddDate(0, -12, 0),
		},
		{
			ID:               "debt-auto",
			HouseholdID:      householdID,
			OwnerUserID:      userBeltranID,
			Name:             "Préstamo Automotriz",
			Category:         "car_loan",
			TotalOriginal:    10000.0,
			RemainingBalance: 7200.0,
			InterestRateAPR:  8.5,
			MinimumPayment:   285.0,
			PriorityOrder:    3,
			EstimatedPayoff:  "Diciembre 2027",
			CreatedAt:        time.Now().AddDate(0, -14, 0),
		},
	}
	for _, d := range debts {
		s.debts[d.ID] = d
	}

	// 6. Recent Wallet Sync Events (Apple Pay / Google Pay live feed)
	events := []domain.WalletSyncEvent{
		{
			ID:                   "evt-1",
			HouseholdID:          householdID,
			DeviceUserID:         userBeltranID,
			UserName:             "Beltrán",
			WalletSource:         "apple_pay",
			DeviceName:           "iPhone 15 Pro de Beltrán",
			CardSummary:          "Santander Débito *4920",
			Merchant:             "Supermercado Mercadona",
			Amount:               68.40,
			Currency:             "USD",
			Timestamp:            time.Now().Add(-4 * time.Minute),
			AISuggestionCategory: "Alimentación del Hogar",
			AISuggestionAction:   "shared_50_50",
			Status:               "pending_review",
			Notes:                "Compra semanal de despensa",
		},
		{
			ID:                   "evt-2",
			HouseholdID:          householdID,
			DeviceUserID:         userSofiaID,
			UserName:             "Sofía",
			WalletSource:         "google_pay",
			DeviceName:           "Pixel 8 de Sofía",
			CardSummary:          "BBVA Crédito *8114",
			Merchant:             "Abono Tarjeta Visa Oro",
			Amount:               250.00,
			Currency:             "USD",
			Timestamp:            time.Now().Add(-2 * time.Hour),
			AISuggestionCategory: "Pago de Deuda",
			AISuggestionAction:   "debt_payoff",
			Status:               "applied_to_debt",
			AssociatedDebtID:     "debt-visa",
			Notes:                "Abono extraordinario al plan Bola de Nieve",
		},
		{
			ID:                   "evt-3",
			HouseholdID:          householdID,
			DeviceUserID:         userBeltranID,
			UserName:             "Beltrán",
			WalletSource:         "apple_pay",
			DeviceName:           "iPhone 15 Pro de Beltrán",
			CardSummary:          "Santander Débito *4920",
			Merchant:             "Restaurante Olivia",
			Amount:               88.50,
			Currency:             "USD",
			Timestamp:            time.Now().AddDate(0, 0, -1),
			AISuggestionCategory: "Cena en Pareja",
			AISuggestionAction:   "shared_50_50",
			Status:               "confirmed_shared",
			Notes:                "Dividido 50/50 ($44.25 c/u)",
		},
	}
	s.walletEvents = append(s.walletEvents, events...)
}

func (s *MemoryStore) GetHousehold(id string) (domain.Household, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	hh, exists := s.households[id]
	if !exists {
		return domain.Household{}, errors.New("household not found")
	}
	return hh, nil
}

func (s *MemoryStore) GetUsersByHousehold(householdID string) []domain.User {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var users []domain.User
	for _, u := range s.users {
		if u.HouseholdID == householdID {
			users = append(users, u)
		}
	}
	return users
}

func (s *MemoryStore) GetIncomes(householdID string) []domain.Income {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var list []domain.Income
	for _, inc := range s.incomes {
		if inc.HouseholdID == householdID {
			list = append(list, inc)
		}
	}
	return list
}

func (s *MemoryStore) AddIncome(inc domain.Income) domain.Income {
	s.mu.Lock()
	defer s.mu.Unlock()
	if inc.ID == "" {
		inc.ID = "inc-" + uuid.New().String()[:8]
	}
	inc.CreatedAt = time.Now()
	s.incomes[inc.ID] = inc
	return inc
}

func (s *MemoryStore) GetSubscriptions(householdID string) []domain.Subscription {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var list []domain.Subscription
	for _, sub := range s.subscriptions {
		if sub.HouseholdID == householdID {
			list = append(list, sub)
		}
	}
	return list
}

func (s *MemoryStore) AddSubscription(sub domain.Subscription) domain.Subscription {
	s.mu.Lock()
	defer s.mu.Unlock()
	if sub.ID == "" {
		sub.ID = "sub-" + uuid.New().String()[:8]
	}
	sub.IsActive = true
	s.subscriptions[sub.ID] = sub
	return sub
}

func (s *MemoryStore) GetDebts(householdID string) []domain.Debt {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var list []domain.Debt
	for _, d := range s.debts {
		if d.HouseholdID == householdID {
			list = append(list, d)
		}
	}
	return list
}

func (s *MemoryStore) AddDebt(d domain.Debt) domain.Debt {
	s.mu.Lock()
	defer s.mu.Unlock()
	if d.ID == "" {
		d.ID = "debt-" + uuid.New().String()[:8]
	}
	if d.TotalOriginal == 0 {
		d.TotalOriginal = d.RemainingBalance
	}
	d.CreatedAt = time.Now()
	s.debts[d.ID] = d
	return d
}

func (s *MemoryStore) ApplyPaymentToDebt(debtID string, amount float64) (*domain.Debt, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	d, exists := s.debts[debtID]
	if !exists {
		return nil, errors.New("debt not found")
	}

	d.RemainingBalance -= amount
	if d.RemainingBalance < 0 {
		d.RemainingBalance = 0
	}
	s.debts[debtID] = d
	return &d, nil
}

func (s *MemoryStore) AddWalletEvent(evt domain.WalletSyncEvent) domain.WalletSyncEvent {
	s.mu.Lock()
	defer s.mu.Unlock()
	if evt.ID == "" {
		evt.ID = "evt-" + uuid.New().String()[:8]
	}
	if evt.Timestamp.IsZero() {
		evt.Timestamp = time.Now()
	}
	if evt.Status == "" {
		evt.Status = "pending_review"
	}

	// Prepend to show most recent first
	s.walletEvents = append([]domain.WalletSyncEvent{evt}, s.walletEvents...)
	return evt
}

func (s *MemoryStore) GetWalletEvents(householdID string) []domain.WalletSyncEvent {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var list []domain.WalletSyncEvent
	for _, evt := range s.walletEvents {
		if evt.HouseholdID == householdID {
			list = append(list, evt)
		}
	}
	return list
}

func (s *MemoryStore) UpdateWalletEventStatus(eventID string, status string, associatedDebtID string) (*domain.WalletSyncEvent, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, evt := range s.walletEvents {
		if evt.ID == eventID {
			s.walletEvents[i].Status = status
			if associatedDebtID != "" {
				s.walletEvents[i].AssociatedDebtID = associatedDebtID
			}
			res := s.walletEvents[i]
			return &res, nil
		}
	}
	return nil, errors.New("event not found")
}
