package main

import (
	"log"
	"os"

	"github.com/finanzsync/backend/internal/engine"
	"github.com/finanzsync/backend/internal/handler"
	"github.com/finanzsync/backend/internal/store"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

func main() {
	app := fiber.New(fiber.Config{
		AppName: "FinanzSync API v1.0",
	})

	// Middlewares
	app.Use(logger.New())
	app.Use(recover.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, DELETE, OPTIONS",
	}))

	// Dependencies
	memStore := store.NewMemoryStore()
	debtEngine := engine.NewDebtEngine()
	wsHub := handler.NewWSHub()

	apiHandler := handler.NewAPIHandler(memStore, debtEngine, wsHub)
	apiHandler.RegisterRoutes(app)

	// Health check
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":  "ok",
			"service": "FinanzSync Backend (Go + Fiber)",
			"version": "1.0.0",
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("FinanzSync Backend running on http://localhost:%s", port)
	if err := app.Listen(":" + port); err != nil {
		log.Fatalf("Server startup error: %v", err)
	}
}
