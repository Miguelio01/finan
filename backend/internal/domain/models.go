package domain

import (
	"time"
)

// User represents an account holder in the system
type User struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Email       string    `json:"email"`
	AvatarColor string    `json:"avatarColor"`
	HouseholdID string    `json:"householdId"`
	WalletType  string    `json:"walletType"` // "apple_pay", "google_pay", "none"
	DeviceName  string    `json:"deviceName"`
	CardLast4   string    `json:"cardLast4"`
	BankName    string    `json:"bankName"`
	CreatedAt   time.Time `json:"createdAt"`
}

// Household represents a joint couple/family space
type Household struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	MemberIDs []string  `json:"memberIds"`
	CreatedAt time.Time `json:"createdAt"`
}

// Income represents regular or additional income
type Income struct {
	ID          string    `json:"id"`
	UserID      string    `json:"userId"`
	HouseholdID string    `json:"householdId"`
	SourceName  string    `json:"sourceName"`
	Amount      float64   `json:"amount"`
	Frequency   string    `json:"frequency"` // "monthly", "biweekly", etc.
	CreatedAt   time.Time `json:"createdAt"`
}

// Subscription represents recurring expenses
type Subscription struct {
	ID               string    `json:"id"`
	HouseholdID      string    `json:"householdId"`
	PayerUserID      string    `json:"payerUserId"`
	Name             string    `json:"name"`
	Category         string    `json:"category"` // "streaming", "home_utilities", "wellness", "other"
	Amount           float64   `json:"amount"`
	BillingDay       int       `json:"billingDay"`
	SplitType        string    `json:"splitType"` // "equal_50_50", "proportional", "custom"
	UserSplitRatio   float64   `json:"userSplitRatio"` // e.g. 50.0 for 50%
	PaymentMethod    string    `json:"paymentMethod"`  // "apple_pay", "google_pay", "direct_debit"
	NextBillingDate  time.Time `json:"nextBillingDate"`
	IsActive         bool      `json:"isActive"`
}

// Debt represents liabilities like credit cards, car loans, personal loans
type Debt struct {
	ID               string    `json:"id"`
	HouseholdID      string    `json:"householdId"`
	OwnerUserID      string    `json:"ownerUserId"`
	Name             string    `json:"name"`
	Category         string    `json:"category"` // "credit_card", "personal_loan", "car_loan", "mortgage"
	TotalOriginal    float64   `json:"totalOriginal"`
	RemainingBalance float64   `json:"remainingBalance"`
	InterestRateAPR  float64   `json:"interestRateApr"` // Annual percentage rate, e.g. 22.4 for 22.4%
	MinimumPayment   float64   `json:"minimumPayment"`
	PriorityOrder    int       `json:"priorityOrder"`
	EstimatedPayoff  string    `json:"estimatedPayoff"`
	CreatedAt        time.Time `json:"createdAt"`
}

// SimulationRequest specifies parameters to calculate a payoff plan
type SimulationRequest struct {
	HouseholdID              string  `json:"householdId"`
	Strategy                 string  `json:"strategy"` // "snowball" (lowest balance first) or "avalanche" (highest APR first)
	ExtraMonthlyContribution float64 `json:"extraMonthlyContribution"`
}

// MonthlySchedulePoint represents a milestone month in the payoff plan
type MonthlySchedulePoint struct {
	MonthIndex        int                `json:"monthIndex"`
	DateLabel         string             `json:"dateLabel"` // e.g. "Oct 2026"
	TotalBalance      float64            `json:"totalBalance"`
	PrincipalPaid     float64            `json:"principalPaid"`
	InterestPaid      float64            `json:"interestPaid"`
	DebtsActiveCount  int                `json:"debtsActiveCount"`
	PaidOffDebtNames  []string           `json:"paidOffDebtNames,omitempty"`
}

// PartnerDebtAllocation describes how much each partner contributes
type PartnerDebtAllocation struct {
	UserID         string  `json:"userId"`
	UserName       string  `json:"userName"`
	MonthlyShare   float64 `json:"monthlyShare"`
	Percentage     float64 `json:"percentage"`
	AvatarColor    string  `json:"avatarColor"`
}

// DebtSimulationResult contains the detailed projection
type DebtSimulationResult struct {
	Strategy                 string                  `json:"strategy"`
	ExtraMonthlyContribution float64                 `json:"extraMonthlyContribution"`
	TotalDebt                float64                 `json:"totalDebt"`
	BaselineMonths           int                     `json:"baselineMonths"`
	BaselineTotalInterest    float64                 `json:"baselineTotalInterest"`
	AcceleratedMonths        int                     `json:"acceleratedMonths"`
	AcceleratedTotalInterest float64                 `json:"acceleratedTotalInterest"`
	MonthsSaved              int                     `json:"monthsSaved"`
	InterestSaved            float64                 `json:"interestSaved"`
	ProjectedPayoffDate      string                  `json:"projectedPayoffDate"`
	MonthlyPaymentTotal      float64                 `json:"monthlyPaymentTotal"`
	PartnerAllocations       []PartnerDebtAllocation `json:"partnerAllocations"`
	PrioritizedDebts         []Debt                  `json:"prioritizedDebts"`
	SchedulePreview          []MonthlySchedulePoint  `json:"schedulePreview"`
}

// WalletSyncEvent models an incoming live transaction from Apple Pay / Google Pay
type WalletSyncEvent struct {
	ID                    string    `json:"id"`
	HouseholdID           string    `json:"householdId"`
	DeviceUserID          string    `json:"deviceUserId"`
	UserName              string    `json:"userName"`
	WalletSource          string    `json:"walletSource"` // "apple_pay", "google_pay"
	DeviceName            string    `json:"deviceName"`
	CardSummary           string    `json:"cardSummary"`  // e.g. "Santander Débito *4920"
	Merchant              string    `json:"merchant"`
	Amount                float64   `json:"amount"`
	Currency              string    `json:"currency"`
	Timestamp             time.Time `json:"timestamp"`
	AISuggestionCategory  string    `json:"aiSuggestionCategory"`
	AISuggestionAction    string    `json:"aiSuggestionAction"` // "shared_50_50", "personal", "debt_payoff"
	Status                string    `json:"status"`             // "pending_review", "confirmed_shared", "confirmed_personal", "applied_to_debt"
	AssociatedDebtID      string    `json:"associatedDebtId,omitempty"`
	Notes                 string    `json:"notes,omitempty"`
}

// SettlementSummary represents the balance between partners for the current month
type SettlementSummary struct {
	HouseholdID     string  `json:"householdId"`
	UserAPaidTotal  float64 `json:"userAPaidTotal"`
	UserBPaidTotal  float64 `json:"userBPaidTotal"`
	NetDifference   float64 `json:"netDifference"`
	OwedByUserID    string  `json:"owedByUserId"`
	OwedByUserName  string  `json:"owedByUserName"`
	OwedToUserID    string  `json:"owedToUserId"`
	OwedToUserName  string  `json:"owedToUserName"`
	SettlementText  string  `json:"settlementText"`
}

// DashboardSummary aggregates high level metrics
type DashboardSummary struct {
	Household           Household            `json:"household"`
	TotalMonthlyIncome  float64              `json:"totalMonthlyIncome"`
	TotalSubscriptions  float64              `json:"totalSubscriptions"`
	TotalDebtBalance    float64              `json:"totalDebtBalance"`
	DebtPaidSoFar       float64              `json:"debtPaidSoFar"`
	TotalDebtOriginal   float64              `json:"totalDebtOriginal"`
	DebtPaidPercentage  float64              `json:"debtPaidPercentage"`
	Members             []User               `json:"members"`
	ConnectedWallets    []User               `json:"connectedWallets"`
	RecentTransactions  []WalletSyncEvent    `json:"recentTransactions"`
	Settlement          SettlementSummary    `json:"settlement"`
}
