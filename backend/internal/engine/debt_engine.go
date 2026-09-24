package engine

import (
	"fmt"
	"math"
	"sort"
	"time"

	"github.com/finanzsync/backend/internal/domain"
)

// DebtEngine handles debt payoff projections and calculations
type DebtEngine struct{}

// NewDebtEngine creates a new instance of DebtEngine
func NewDebtEngine() *DebtEngine {
	return &DebtEngine{}
}

type simDebt struct {
	id          string
	name        string
	balance     float64
	apr         float64
	minPayment  float64
	paidOffMonth int
}

// Simulate calculates debt payoff according to strategy and extra contribution
func (e *DebtEngine) Simulate(
	debts []domain.Debt,
	strategy string,
	extraContribution float64,
	incomes []domain.Income,
	users []domain.User,
) domain.DebtSimulationResult {
	if len(debts) == 0 {
		return domain.DebtSimulationResult{
			Strategy: strategy,
		}
	}

	// Calculate total initial debt
	var totalDebt float64
	for _, d := range debts {
		totalDebt += d.RemainingBalance
	}

	// Sort debts according to strategy
	sortedDebts := make([]domain.Debt, len(debts))
	copy(sortedDebts, debts)

	if strategy == "avalanche" {
		// Highest interest first
		sort.SliceStable(sortedDebts, func(i, j int) bool {
			return sortedDebts[i].InterestRateAPR > sortedDebts[j].InterestRateAPR
		})
	} else {
		// Snowball (default): Lowest balance first
		strategy = "snowball"
		sort.SliceStable(sortedDebts, func(i, j int) bool {
			return sortedDebts[i].RemainingBalance < sortedDebts[j].RemainingBalance
		})
	}

	for i := range sortedDebts {
		sortedDebts[i].PriorityOrder = i + 1
	}

	// 1. Run baseline simulation (minimum payments only)
	baseMonths, baseInterest, _ := runSimulation(sortedDebts, 0.0)

	// 2. Run accelerated simulation (minimums + extra contribution)
	accMonths, accInterest, schedule := runSimulation(sortedDebts, extraContribution)

	monthsSaved := baseMonths - accMonths
	if monthsSaved < 0 {
		monthsSaved = 0
	}

	interestSaved := baseInterest - accInterest
	if interestSaved < 0 {
		interestSaved = 0
	}

	// Calculate projected completion date
	now := time.Now()
	targetDate := now.AddDate(0, accMonths, 0)
	dateString := targetDate.Format("January 2006")

	// Calculate total monthly payment (sum of all current minimums + extra)
	var totalMonthlyMin float64
	for _, d := range sortedDebts {
		totalMonthlyMin += d.MinimumPayment
	}
	totalMonthlyPayment := totalMonthlyMin + extraContribution

	// Calculate partner allocations based on incomes
	partnerAllocations := calculatePartnerAllocations(totalMonthlyPayment, incomes, users)

	return domain.DebtSimulationResult{
		Strategy:                 strategy,
		ExtraMonthlyContribution: math.Round(extraContribution*100) / 100,
		TotalDebt:                math.Round(totalDebt*100) / 100,
		BaselineMonths:           baseMonths,
		BaselineTotalInterest:    math.Round(baseInterest*100) / 100,
		AcceleratedMonths:        accMonths,
		AcceleratedTotalInterest: math.Round(accInterest*100) / 100,
		MonthsSaved:              monthsSaved,
		InterestSaved:            math.Round(interestSaved*100) / 100,
		ProjectedPayoffDate:      dateString,
		MonthlyPaymentTotal:      math.Round(totalMonthlyPayment*100) / 100,
		PartnerAllocations:       partnerAllocations,
		PrioritizedDebts:         sortedDebts,
		SchedulePreview:          schedule,
	}
}

func runSimulation(debts []domain.Debt, extraContribution float64) (int, float64, []domain.MonthlySchedulePoint) {
	// Deep copy debt states
	working := make([]*simDebt, len(debts))
	for i, d := range debts {
		working[i] = &simDebt{
			id:         d.ID,
			name:       d.Name,
			balance:    d.RemainingBalance,
			apr:        d.InterestRateAPR,
			minPayment: d.MinimumPayment,
		}
	}

	var totalInterestPaid float64
	var schedule []domain.MonthlySchedulePoint
	month := 0
	maxMonths := 360 // 30 year safety cap

	now := time.Now()

	for month < maxMonths {
		month++

		// Check if all debts are paid off
		allPaid := true
		for _, d := range working {
			if d.balance > 0.01 {
				allPaid = false
				break
			}
		}
		if allPaid {
			month-- // Previous month was the last
			break
		}

		// 1. Accrue monthly interest on active balances
		var monthInterest float64
		for _, d := range working {
			if d.balance > 0.01 {
				monthlyRate := (d.apr / 100.0) / 12.0
				interest := d.balance * monthlyRate
				d.balance += interest
				monthInterest += interest
			}
		}
		totalInterestPaid += monthInterest

		// 2. Pay minimums and accumulate rollover amount
		rollover := extraContribution
		var monthPrincipal float64

		for _, d := range working {
			if d.balance > 0.01 {
				payment := d.minPayment
				if payment > d.balance {
					payment = d.balance
					// Leftover from min payment can also roll over
					rollover += (d.minPayment - payment)
				}
				d.balance -= payment
				monthPrincipal += payment
			} else {
				// Debt already paid off: its minimum payment rolls over into the snowball!
				rollover += d.minPayment
			}
		}

		// 3. Apply rollover / extra payment to the top active priority debt
		var paidOffThisMonth []string
		for _, d := range working {
			if d.balance > 0.01 && rollover > 0 {
				if rollover >= d.balance {
					monthPrincipal += d.balance
					rollover -= d.balance
					d.balance = 0
					d.paidOffMonth = month
					paidOffThisMonth = append(paidOffThisMonth, d.name)
				} else {
					d.balance -= rollover
					monthPrincipal += rollover
					rollover = 0
				}
			}
		}

		// Calculate total remaining balance
		var remainingTotal float64
		activeCount := 0
		for _, d := range working {
			if d.balance > 0.01 {
				remainingTotal += d.balance
				activeCount++
			}
		}

		// Keep checkpoints for schedule (first 6 months, every 6 months, and final)
		if month <= 6 || month%6 == 0 || activeCount == 0 {
			labelDate := now.AddDate(0, month, 0)
			schedule = append(schedule, domain.MonthlySchedulePoint{
				MonthIndex:       month,
				DateLabel:        labelDate.Format("Jan 2006"),
				TotalBalance:     math.Round(remainingTotal*100) / 100,
				PrincipalPaid:    math.Round(monthPrincipal*100) / 100,
				InterestPaid:     math.Round(monthInterest*100) / 100,
				DebtsActiveCount: activeCount,
				PaidOffDebtNames: paidOffThisMonth,
			})
		}
	}

	return month, totalInterestPaid, schedule
}

func calculatePartnerAllocations(
	totalPayment float64,
	incomes []domain.Income,
	users []domain.User,
) []domain.PartnerDebtAllocation {
	userIncomeMap := make(map[string]float64)
	var grandTotalIncome float64

	for _, inc := range incomes {
		userIncomeMap[inc.UserID] += inc.Amount
		grandTotalIncome += inc.Amount
	}

	var allocations []domain.PartnerDebtAllocation
	for _, u := range users {
		userIncome := userIncomeMap[u.ID]
		var ratio float64
		if grandTotalIncome > 0 {
			ratio = userIncome / grandTotalIncome
		} else {
			ratio = 1.0 / float64(len(users))
		}

		allocations = append(allocations, domain.PartnerDebtAllocation{
			UserID:       u.ID,
			UserName:     u.Name,
			MonthlyShare: math.Round(totalPayment*ratio*100) / 100,
			Percentage:   math.Round(ratio*1000) / 10, // e.g. 57.1%
			AvatarColor:  u.AvatarColor,
		})
	}

	return allocations
}

// CalculateSettlement computes how much partners owe each other for shared subscriptions
func (e *DebtEngine) CalculateSettlement(
	householdID string,
	subscriptions []domain.Subscription,
	users []domain.User,
) domain.SettlementSummary {
	if len(users) < 2 {
		return domain.SettlementSummary{
			HouseholdID:    householdID,
			SettlementText: "Se requieren al menos 2 miembros para liquidar cuentas.",
		}
	}

	userA := users[0]
	userB := users[1]

	var totalPaidByA float64
	var totalPaidByB float64

	for _, sub := range subscriptions {
		if !sub.IsActive {
			continue
		}
		if sub.PayerUserID == userA.ID {
			totalPaidByA += sub.Amount
		} else if sub.PayerUserID == userB.ID {
			totalPaidByB += sub.Amount
		}
	}

	// Assuming 50/50 split target for shared household subscriptions
	totalHouseholdSubs := totalPaidByA + totalPaidByB
	fairShareEach := totalHouseholdSubs / 2.0

	// Difference: User A paid totalPaidByA. If totalPaidByA > fairShareEach, User B owes User A (totalPaidByA - fairShareEach)
	diff := totalPaidByA - fairShareEach

	summary := domain.SettlementSummary{
		HouseholdID:    householdID,
		UserAPaidTotal: math.Round(totalPaidByA*100) / 100,
		UserBPaidTotal: math.Round(totalPaidByB*100) / 100,
		NetDifference:  math.Round(math.Abs(diff)*100) / 100,
	}

	if diff > 0.5 {
		// B owes A
		summary.OwedByUserID = userB.ID
		summary.OwedByUserName = userB.Name
		summary.OwedToUserID = userA.ID
		summary.OwedToUserName = userA.Name
		summary.SettlementText = fmt.Sprintf("%s le debe a %s $%.2f para quedar al día este mes.", userB.Name, userA.Name, math.Abs(diff))
	} else if diff < -0.5 {
		// A owes B
		summary.OwedByUserID = userA.ID
		summary.OwedByUserName = userA.Name
		summary.OwedToUserID = userB.ID
		summary.OwedToUserName = userB.Name
		summary.SettlementText = fmt.Sprintf("%s le debe a %s $%.2f para quedar al día este mes.", userA.Name, userB.Name, math.Abs(diff))
	} else {
		summary.SettlementText = "Las cuentas están completamente equilibradas (al día)."
	}

	return summary
}
