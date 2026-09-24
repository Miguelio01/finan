package handler

import (
	"encoding/json"
	"log"
	"math"
	"sync"
	"time"

	"github.com/finanzsync/backend/internal/domain"
	"github.com/finanzsync/backend/internal/engine"
	"github.com/finanzsync/backend/internal/store"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/websocket/v2"
)

// WSHub handles real-time WebSockets communication
type WSHub struct {
	clients map[*websocket.Conn]bool
	mu      sync.Mutex
}

func NewWSHub() *WSHub {
	return &WSHub{
		clients: make(map[*websocket.Conn]bool),
	}
}

func (h *WSHub) Register(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.clients[conn] = true
	log.Printf("[WebSocket] New client connected: %v (total: %d)", conn.RemoteAddr(), len(h.clients))
}

func (h *WSHub) Unregister(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	delete(h.clients, conn)
	log.Printf("[WebSocket] Client disconnected: %v (remaining: %d)", conn.RemoteAddr(), len(h.clients))
}

func (h *WSHub) Broadcast(messageType string, payload interface{}) {
	h.mu.Lock()
	defer h.mu.Unlock()

	msg := map[string]interface{}{
		"type":      messageType,
		"timestamp": time.Now().Format(time.RFC3339),
		"data":      payload,
	}
	bytes, err := json.Marshal(msg)
	if err != nil {
		log.Printf("[WebSocket] Broadcast marshal error: %v", err)
		return
	}

	for client := range h.clients {
		if err := client.WriteMessage(websocket.TextMessage, bytes); err != nil {
			log.Printf("[WebSocket] Write error to client %v: %v", client.RemoteAddr(), err)
			client.Close()
			delete(h.clients, client)
		}
	}
}

// APIHandler holds dependencies for Fiber routes
type APIHandler struct {
	store      *store.MemoryStore
	debtEngine *engine.DebtEngine
	wsHub      *WSHub
}

func NewAPIHandler(s *store.MemoryStore, e *engine.DebtEngine, hub *WSHub) *APIHandler {
	return &APIHandler{
		store:      s,
		debtEngine: e,
		wsHub:      hub,
	}
}

// RegisterRoutes registers all endpoints
func (h *APIHandler) RegisterRoutes(app *fiber.App) {
	api := app.Group("/api/v1")

	// Dashboard
	api.Get("/dashboard", h.GetDashboard)

	// Incomes
	api.Get("/incomes", h.GetIncomes)
	api.Post("/incomes", h.AddIncome)

	// Subscriptions
	api.Get("/subscriptions", h.GetSubscriptions)
	api.Post("/subscriptions", h.AddSubscription)
	api.Get("/subscriptions/settlement", h.GetSettlement)

	// Debts & Simulator
	api.Get("/debts", h.GetDebts)
	api.Post("/debts", h.AddDebt)
	api.Post("/debts/simulate", h.SimulateDebts)

	// Wallet Sync (Apple Pay & Google Pay)
	api.Post("/sync/apple-wallet-webhook", h.HandleAppleWalletWebhook)
	api.Post("/sync/google-wallet-webhook", h.HandleGoogleWalletWebhook)
	api.Get("/sync/events", h.GetWalletEvents)
	api.Post("/sync/events/:id/confirm", h.ConfirmWalletEvent)

	// WebSocket real-time channel
	app.Get("/ws", websocket.New(h.HandleWebSocket))
}

// GetDashboard returns aggregated overview for the household
func (h *APIHandler) GetDashboard(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	hh, err := h.store.GetHousehold(householdID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": err.Error()})
	}

	members := h.store.GetUsersByHousehold(householdID)
	incomes := h.store.GetIncomes(householdID)
	subscriptions := h.store.GetSubscriptions(householdID)
	debts := h.store.GetDebts(householdID)
	events := h.store.GetWalletEvents(householdID)

	var totalIncome float64
	for _, inc := range incomes {
		totalIncome += inc.Amount
	}

	var totalSubs float64
	for _, sub := range subscriptions {
		if sub.IsActive {
			totalSubs += sub.Amount
		}
	}

	var totalDebtRem float64
	var totalDebtOrig float64
	for _, d := range debts {
		totalDebtRem += d.RemainingBalance
		totalDebtOrig += d.TotalOriginal
	}
	debtPaidSoFar := totalDebtOrig - totalDebtRem
	if debtPaidSoFar < 0 {
		debtPaidSoFar = 0
	}
	var paidPct float64
	if totalDebtOrig > 0 {
		paidPct = math.Round((debtPaidSoFar/totalDebtOrig)*1000) / 10
	}

	settlement := h.debtEngine.CalculateSettlement(householdID, subscriptions, members)

	// Connected wallets: users with walletType != "none"
	var wallets []domain.User
	for _, m := range members {
		if m.WalletType != "none" {
			wallets = append(wallets, m)
		}
	}

	dashboard := domain.DashboardSummary{
		Household:          hh,
		TotalMonthlyIncome: math.Round(totalIncome*100) / 100,
		TotalSubscriptions: math.Round(totalSubs*100) / 100,
		TotalDebtBalance:   math.Round(totalDebtRem*100) / 100,
		DebtPaidSoFar:      math.Round(debtPaidSoFar*100) / 100,
		TotalDebtOriginal:  math.Round(totalDebtOrig*100) / 100,
		DebtPaidPercentage: paidPct,
		Members:            members,
		ConnectedWallets:   wallets,
		RecentTransactions: events,
		Settlement:         settlement,
	}

	return c.JSON(dashboard)
}

func (h *APIHandler) GetIncomes(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	return c.JSON(h.store.GetIncomes(householdID))
}

func (h *APIHandler) AddIncome(c *fiber.Ctx) error {
	var inc domain.Income
	if err := c.BodyParser(&inc); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	created := h.store.AddIncome(inc)
	h.wsHub.Broadcast("income_added", created)
	return c.Status(fiber.StatusCreated).JSON(created)
}

func (h *APIHandler) GetSubscriptions(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	subs := h.store.GetSubscriptions(householdID)
	members := h.store.GetUsersByHousehold(householdID)
	settlement := h.debtEngine.CalculateSettlement(householdID, subs, members)

	return c.JSON(fiber.Map{
		"subscriptions": subs,
		"settlement":    settlement,
	})
}

func (h *APIHandler) AddSubscription(c *fiber.Ctx) error {
	var sub domain.Subscription
	if err := c.BodyParser(&sub); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	created := h.store.AddSubscription(sub)
	h.wsHub.Broadcast("subscription_added", created)
	return c.Status(fiber.StatusCreated).JSON(created)
}

func (h *APIHandler) GetSettlement(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	subs := h.store.GetSubscriptions(householdID)
	members := h.store.GetUsersByHousehold(householdID)
	settlement := h.debtEngine.CalculateSettlement(householdID, subs, members)
	return c.JSON(settlement)
}

func (h *APIHandler) GetDebts(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	return c.JSON(h.store.GetDebts(householdID))
}

func (h *APIHandler) AddDebt(c *fiber.Ctx) error {
	var d domain.Debt
	if err := c.BodyParser(&d); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	created := h.store.AddDebt(d)
	h.wsHub.Broadcast("debt_added", created)
	return c.Status(fiber.StatusCreated).JSON(created)
}

func (h *APIHandler) SimulateDebts(c *fiber.Ctx) error {
	var req domain.SimulationRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	if req.HouseholdID == "" {
		req.HouseholdID = "hh-beltran-sofia"
	}
	if req.Strategy == "" {
		req.Strategy = "snowball"
	}

	debts := h.store.GetDebts(req.HouseholdID)
	incomes := h.store.GetIncomes(req.HouseholdID)
	members := h.store.GetUsersByHousehold(req.HouseholdID)

	result := h.debtEngine.Simulate(debts, req.Strategy, req.ExtraMonthlyContribution, incomes, members)
	return c.JSON(result)
}

// AppleWalletWebhookPayload represents the structure sent by the iOS Shortcut
type AppleWalletWebhookPayload struct {
	Merchant     string  `json:"merchant"`
	Amount       float64 `json:"amount"`
	Currency     string  `json:"currency"`
	HouseholdID  string  `json:"householdId"`
	DeviceUserID string  `json:"deviceUserId"`
	CardLast4    string  `json:"cardLast4"`
	CardSummary  string  `json:"cardSummary"`
	Notes        string  `json:"notes"`
}

func (h *APIHandler) HandleAppleWalletWebhook(c *fiber.Ctx) error {
	var payload AppleWalletWebhookPayload
	if err := c.BodyParser(&payload); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid payload: " + err.Error()})
	}
	if payload.HouseholdID == "" {
		payload.HouseholdID = "hh-beltran-sofia"
	}
	if payload.DeviceUserID == "" {
		payload.DeviceUserID = "usr-beltran"
	}
	if payload.Currency == "" {
		payload.Currency = "USD"
	}
	if payload.CardSummary == "" {
		payload.CardSummary = "Santander Débito *4920"
	}

	// AI heuristic categorization
	category, action := categorizeTransaction(payload.Merchant, payload.Amount)

	event := domain.WalletSyncEvent{
		HouseholdID:          payload.HouseholdID,
		DeviceUserID:         payload.DeviceUserID,
		UserName:             "Beltrán",
		WalletSource:         "apple_pay",
		DeviceName:           "iPhone 15 Pro de Beltrán",
		CardSummary:          payload.CardSummary,
		Merchant:             payload.Merchant,
		Amount:               payload.Amount,
		Currency:             payload.Currency,
		Timestamp:            time.Now(),
		AISuggestionCategory: category,
		AISuggestionAction:   action,
		Status:               "pending_review",
		Notes:                payload.Notes,
	}

	saved := h.store.AddWalletEvent(event)

	// Broadcast live to all connected web / mobile clients
	h.wsHub.Broadcast("new_wallet_transaction", saved)

	log.Printf("[Apple Pay Sync] Ingested $%0.2f at %s from Beltran's Apple Wallet", payload.Amount, payload.Merchant)

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Apple Pay transaction synchronized successfully",
		"event":   saved,
	})
}

// GoogleWalletWebhookPayload represents the structure sent by Android Notification Listener
type GoogleWalletWebhookPayload struct {
	Merchant     string  `json:"merchant"`
	Amount       float64 `json:"amount"`
	Currency     string  `json:"currency"`
	HouseholdID  string  `json:"householdId"`
	DeviceUserID string  `json:"deviceUserId"`
	CardSummary  string  `json:"cardSummary"`
	Notes        string  `json:"notes"`
}

func (h *APIHandler) HandleGoogleWalletWebhook(c *fiber.Ctx) error {
	var payload GoogleWalletWebhookPayload
	if err := c.BodyParser(&payload); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid payload: " + err.Error()})
	}
	if payload.HouseholdID == "" {
		payload.HouseholdID = "hh-beltran-sofia"
	}
	if payload.DeviceUserID == "" {
		payload.DeviceUserID = "usr-sofia"
	}
	if payload.Currency == "" {
		payload.Currency = "USD"
	}
	if payload.CardSummary == "" {
		payload.CardSummary = "BBVA Crédito *8114"
	}

	category, action := categorizeTransaction(payload.Merchant, payload.Amount)

	event := domain.WalletSyncEvent{
		HouseholdID:          payload.HouseholdID,
		DeviceUserID:         payload.DeviceUserID,
		UserName:             "Sofía",
		WalletSource:         "google_pay",
		DeviceName:           "Pixel 8 de Sofía",
		CardSummary:          payload.CardSummary,
		Merchant:             payload.Merchant,
		Amount:               payload.Amount,
		Currency:             payload.Currency,
		Timestamp:            time.Now(),
		AISuggestionCategory: category,
		AISuggestionAction:   action,
		Status:               "pending_review",
		Notes:                payload.Notes,
	}

	saved := h.store.AddWalletEvent(event)
	h.wsHub.Broadcast("new_wallet_transaction", saved)

	log.Printf("[Google Pay Sync] Ingested $%0.2f at %s from Sofia's Google Wallet", payload.Amount, payload.Merchant)

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Google Pay transaction synchronized successfully",
		"event":   saved,
	})
}

func (h *APIHandler) GetWalletEvents(c *fiber.Ctx) error {
	householdID := c.Query("householdId", "hh-beltran-sofia")
	return c.JSON(h.store.GetWalletEvents(householdID))
}

type ConfirmEventRequest struct {
	Status           string  `json:"status"` // "confirmed_shared", "confirmed_personal", "applied_to_debt"
	AssociatedDebtID string  `json:"associatedDebtId,omitempty"`
	PaymentAmount    float64 `json:"paymentAmount,omitempty"`
}

func (h *APIHandler) ConfirmWalletEvent(c *fiber.Ctx) error {
	eventID := c.Params("id")
	var req ConfirmEventRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	evt, err := h.store.UpdateWalletEventStatus(eventID, req.Status, req.AssociatedDebtID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": err.Error()})
	}

	// If applied to debt, automatically decrement the debt balance!
	if req.Status == "applied_to_debt" && req.AssociatedDebtID != "" {
		amount := req.PaymentAmount
		if amount <= 0 {
			amount = evt.Amount
		}
		updatedDebt, err := h.store.ApplyPaymentToDebt(req.AssociatedDebtID, amount)
		if err == nil {
			h.wsHub.Broadcast("debt_updated", updatedDebt)
		}
	}

	h.wsHub.Broadcast("wallet_event_updated", evt)
	return c.JSON(evt)
}

func (h *APIHandler) HandleWebSocket(c *websocket.Conn) {
	h.wsHub.Register(c)
	defer h.wsHub.Unregister(c)

	for {
		_, _, err := c.ReadMessage()
		if err != nil {
			break
		}
	}
}

// Simple rule-based AI merchant classifier
func categorizeTransaction(merchant string, amount float64) (string, string) {
	lower := merchant
	if contains(lower, "mercadona", "carrefour", "walmart", "supermercado", "luz", "agua", "internet") {
		return "Gastos Básicos del Hogar", "shared_50_50"
	}
	if contains(lower, "visa", "tarjeta", "prestamo", "banco", "abono", "credito") {
		return "Pago de Deuda", "debt_payoff"
	}
	if contains(lower, "uber", "didi", "cabify", "restaurante", "cine", "cafe", "starbucks") {
		return "Ocio Compartido", "shared_50_50"
	}
	return "Gasto General", "personal"
}

func contains(s string, keywords ...string) bool {
	for _, kw := range keywords {
		if len(s) >= len(kw) {
			for i := 0; i <= len(s)-len(kw); i++ {
				match := true
				for j := 0; j < len(kw); j++ {
					c1 := s[i+j]
					c2 := kw[j]
					if c1 >= 'A' && c1 <= 'Z' {
						c1 += 32
					}
					if c2 >= 'A' && c2 <= 'Z' {
						c2 += 32
					}
					if c1 != c2 {
						match = false
						break
					}
				}
				if match {
					return true
				}
			}
		}
	}
	return false
}
