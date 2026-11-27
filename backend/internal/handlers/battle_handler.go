package handlers

import (
	"os"

	"github.com/gofiber/fiber/v3"

	"poke-rag/internal/models"
	"poke-rag/internal/rag"
)

type BattleHandler struct {
	engine *rag.Engine
}

func NewBattleHandler(engine *rag.Engine) *BattleHandler {
	return &BattleHandler{engine: engine}
}

func (h *BattleHandler) Health(c fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status":  "ok",
		"service": "poke-rag-api",
	})
}

func (h *BattleHandler) Ingest(c fiber.Ctx) error {
	tacticsPath := "../data/tactics.json"
	if _, err := os.Stat(tacticsPath); os.IsNotExist(err) {
		tacticsPath = "./data/tactics.json"
	}

	count, err := h.engine.IngestFromFile(tacticsPath)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.JSON(fiber.Map{
		"message":          "Tácticas vectorizadas e indexadas en Qdrant correctamente",
		"indexed_patterns": count,
	})
}

func (h *BattleHandler) Analyze(c fiber.Ctx) error {
	var state models.BattleState
	if err := c.Bind().Body(&state); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Formato de estado de combate inválido: " + err.Error(),
		})
	}

	if state.MyPokemon == "" || state.OpponentPokemon == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Debes especificar my_pokemon y opponent_pokemon",
		})
	}

	strategy, err := h.engine.AnalyzeBattle(state)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.JSON(strategy)
}

func (h *BattleHandler) Learn(c fiber.Ctx) error {
	var log models.BattleLog
	if err := c.Bind().Body(&log); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Formato de registro de batalla inválido: " + err.Error(),
		})
	}

	logsDir := "../data/battle_logs"
	if _, err := os.Stat("../data"); os.IsNotExist(err) {
		logsDir = "./data/battle_logs"
	}

	id, err := h.engine.LearnFromBattle(log, logsDir)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.JSON(fiber.Map{
		"message":   "Batalla vectorizada y añadida a la memoria del RAG",
		"vector_id": id,
	})
}
