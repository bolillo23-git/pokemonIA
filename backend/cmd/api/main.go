package main

import (
	"log"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"

	"poke-rag/internal/config"
	"poke-rag/internal/handlers"
	"poke-rag/internal/ollama"
	"poke-rag/internal/qdrant"
	"poke-rag/internal/rag"
)

func main() {
	cfg := config.Load()

	ollamaClient := ollama.NewClient(cfg.OllamaURL, cfg.EmbedModel, cfg.ChatModel)
	qdrantClient := qdrant.NewClient(cfg.QdrantURL, cfg.QdrantCollection)
	ragEngine := rag.NewEngine(ollamaClient, qdrantClient)
	battleHandler := handlers.NewBattleHandler(ragEngine)

	app := fiber.New()
	app.Use(cors.New())

	api := app.Group("/api")
	api.Get("/health", battleHandler.Health)
	api.Post("/ingest", battleHandler.Ingest)
	api.Post("/analyze", battleHandler.Analyze)
	api.Post("/learn", battleHandler.Learn)

	log.Printf("Servidor Pokémon RAG escuchando en http://localhost:%s", cfg.Port)
	log.Fatal(app.Listen(":" + cfg.Port))
}
