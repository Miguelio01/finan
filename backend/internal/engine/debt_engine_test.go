package engine

import (
	"testing"

	"github.com/finanzsync/backend/internal/domain"
)

func TestSnowballVsAvalanche(t *testing.T) {
	eng := NewDebtEngine()

	debts := []domain.Debt{
		{
			ID:               "debt-1",
			Name:             "Card A",
			RemainingBalance: 3000,
			InterestRateAPR:  24.0,
			MinimumPayment:   100,
		},
		{
			ID:               "debt-2",
			Name:             "Loan B",
			RemainingBalance: 1500,
			InterestRateAPR:  12.0,
			MinimumPayment:   60,
		},
	}

	incomes := []domain.Income{
		{UserID: "u1", Amount: 2000},
		{UserID: "u2", Amount: 2000},
	}
	users := []domain.User{
		{ID: "u1", Name: "User 1"},
		{ID: "u2", Name: "User 2"},
	}

	// 1. Snowball simulation with $100 extra
	snowballRes := eng.Simulate(debts, "snowball", 100, incomes, users)
	if snowballRes.Strategy != "snowball" {
		t.Fatalf("expected snowball, got %s", snowballRes.Strategy)
	}
	if len(snowballRes.PrioritizedDebts) != 2 {
		t.Fatalf("expected 2 prioritized debts, got %d", len(snowballRes.PrioritizedDebts))
	}
	// In snowball, Loan B ($1500) should be Priority 1
	if snowballRes.PrioritizedDebts[0].ID != "debt-2" {
		t.Errorf("expected Loan B (debt-2) to be priority 1 in snowball, got %s", snowballRes.PrioritizedDebts[0].ID)
	}

	// 2. Avalanche simulation with $100 extra
	avalancheRes := eng.Simulate(debts, "avalanche", 100, incomes, users)
	if avalancheRes.Strategy != "avalanche" {
		t.Fatalf("expected avalanche, got %s", avalancheRes.Strategy)
	}
	// In avalanche, Card A (24% APR) should be Priority 1
	if avalancheRes.PrioritizedDebts[0].ID != "debt-1" {
		t.Errorf("expected Card A (debt-1) to be priority 1 in avalanche, got %s", avalancheRes.PrioritizedDebts[0].ID)
	}

	// Both accelerated scenarios should save months compared to baseline
	if snowballRes.MonthsSaved <= 0 {
		t.Errorf("expected months saved > 0, got %d", snowballRes.MonthsSaved)
	}
	if snowballRes.InterestSaved <= 0 {
		t.Errorf("expected interest saved > 0, got %f", snowballRes.InterestSaved)
	}
}

func TestSettlementCalculation(t *testing.T) {
	eng := NewDebtEngine()

	users := []domain.User{
		{ID: "u1", Name: "Beltrán"},
		{ID: "u2", Name: "Sofía"},
	}

	// Beltrán pays $80, Sofía pays $20 -> Total $100. Each owes $50. Sofía owes Beltrán $30.
	subs := []domain.Subscription{
		{ID: "s1", PayerUserID: "u1", Amount: 80, IsActive: true},
		{ID: "s2", PayerUserID: "u2", Amount: 20, IsActive: true},
	}

	res := eng.CalculateSettlement("hh-1", subs, users)
	if res.OwedByUserID != "u2" {
		t.Errorf("expected u2 to owe, got %s", res.OwedByUserID)
	}
	if res.OwedToUserID != "u1" {
		t.Errorf("expected u1 to receive, got %s", res.OwedToUserID)
	}
	if res.NetDifference != 30.0 {
		t.Errorf("expected net difference 30.0, got %f", res.NetDifference)
	}
}
