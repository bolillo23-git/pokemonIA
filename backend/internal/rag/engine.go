package rag

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"poke-rag/internal/models"
	"poke-rag/internal/ollama"
	"poke-rag/internal/qdrant"
)

type Engine struct {
	ollama *ollama.Client
	qdrant *qdrant.Client
}

func NewEngine(o *ollama.Client, q *qdrant.Client) *Engine {
	return &Engine{
		ollama: o,
		qdrant: q,
	}
}

func (e *Engine) IngestFromFile(filePath string) (int, error) {
	raw, err := os.ReadFile(filePath)
	if err != nil {
		return 0, fmt.Errorf("no se pudo leer %s: %w", filePath, err)
	}

	var tactics []models.Tactic
	if err := json.Unmarshal(raw, &tactics); err != nil {
		return 0, fmt.Errorf("JSON inválido en %s: %w", filePath, err)
	}

	if err := e.qdrant.EnsureCollection(768); err != nil {
		return 0, err
	}

	var points []qdrant.Point
	for _, t := range tactics {
		vec, err := e.ollama.GetEmbedding(t.EmbeddingText)
		if err != nil {
			return 0, fmt.Errorf("error generando embedding para táctica %d: %w", t.ID, err)
		}

		points = append(points, qdrant.Point{
			ID:     t.ID,
			Vector: vec,
			Payload: map[string]any{
				"archetype":           t.Archetype,
				"phase":               t.Phase,
				"key_pokemon":         t.KeyPokemon,
				"trigger_situation":   t.TriggerSituation,
				"recommended_play":    t.RecommendedPlay,
				"opponent_prediction": t.OpponentPrediction,
				"risk_level":          t.RiskLevel,
				"embedding_text":      t.EmbeddingText,
			},
		})
	}

	if err := e.qdrant.UpsertPoints(points); err != nil {
		return 0, err
	}
	return len(points), nil
}

func (e *Engine) AnalyzeBattle(state models.BattleState) (*models.StrategyResponse, error) {
	situation := fmt.Sprintf(
		"Mi Pokémon activo: %s (%d%% HP). Mis movimientos disponibles: %s. Mi banca disponible: %s. Pokémon rival activo: %s (%d%% HP). Estilo rival: %s. Clima: %s. Hazards: %s. Últimos turnos: %s.",
		state.MyPokemon,
		state.MyHP,
		joinOrDefault(state.AvailableMoves, "Ninguno"),
		joinOrDefault(state.MyBench, "Sin cambios disponibles"),
		state.OpponentPokemon,
		state.OpponentHP,
		defaultIfEmpty(state.RivalArchetype, "Desconocido"),
		defaultIfEmpty(state.Weather, "Ninguno"),
		joinOrDefault(state.FieldHazards, "Ninguno"),
		joinOrDefault(state.RecentTurns, "Inicio del combate"),
	)

	queryVector, err := e.ollama.GetEmbedding(situation)
	if err != nil {
		return nil, err
	}

	results, err := e.qdrant.Search(queryVector, 3)
	if err != nil {
		return nil, err
	}

	var contextBuilder strings.Builder
	var sources []string
	for i, r := range results {
		arch, _ := r.Payload["archetype"].(string)
		trig, _ := r.Payload["trigger_situation"].(string)
		play, _ := r.Payload["recommended_play"].(string)
		pred, _ := r.Payload["opponent_prediction"].(string)

		sources = append(sources, fmt.Sprintf("%s (similitud: %.2f)", arch, r.Score))
		contextBuilder.WriteString(fmt.Sprintf(
			"Referencia %d [%s]: Situación: %s | Concepto táctico: %s | Respuesta típica: %s\n",
			i+1, arch, trig, play, pred,
		))
	}

	prompt := fmt.Sprintf(`Eres un estratega experto de combates competitivos Pokémon.
Analiza el ESTADO ACTUAL DEL COMBATE usando las referencias tácticas solo como guía conceptual.

REFERENCIAS TÁCTICAS DE QDRANT (SOLO GUÍA CONCEPTUAL):
%s

ESTADO ACTUAL DEL COMBATE (HECHOS REALES DE ESTE TURNO):
%s

REGLAS ESTRICTAS:
1. PROHIBIDO mencionar nombres de Pokémon que NO estén en "Mi Pokémon activo", "Mi banca disponible" o "Pokémon rival activo". Ignora los nombres propios de las referencias de Qdrant.
2. Respeta la efectividad indicada en "Mis movimientos disponibles" (ej. si dice "Poco eficaz" o "Inútil", NO lo recomiendes como ataque principal).
3. Si el rival ya dice "Quemado", NO recomiendes Fuego Fatuo.
4. El campo "movimiento_o_cambio" debe contener ÚNICAMENTE el nombre exacto de uno de "Mis movimientos disponibles" o de "Mi banca disponible".

Responde ÚNICAMENTE con un objeto JSON válido con estas claves exactas en español:
{
  "jugada_recomendada": "Acción principal resumida en una oración",
  "movimiento_o_cambio": "Nombre exacto del movimiento a usar o del Pokémon de tu banca al que cambiar",
  "patron_detectado": "Patrón táctico identificado",
  "justificacion": "Explicación táctica basada en los tipos reales, efectividad y HP del estado actual",
  "prediccion_rival": "Qué hará el Pokémon rival activo en este turno",
  "nivel_riesgo": "bajo, medio o alto"
}`, contextBuilder.String(), situation)

	rawJSON, err := e.ollama.GenerateJSON(prompt)
	if err != nil {
		return nil, err
	}

	var strategy models.StrategyResponse
	if err := json.Unmarshal([]byte(rawJSON), &strategy); err != nil {
		return nil, fmt.Errorf("llama3.2 devolvió JSON inválido (%w): %s", err, rawJSON)
	}
	strategy.RetrievedSources = sources

	return &strategy, nil
}

func (e *Engine) LearnFromBattle(log models.BattleLog, logsDir string) (int, error) {
	if err := e.qdrant.EnsureCollection(768); err != nil {
		return 0, err
	}

	embeddingText := fmt.Sprintf(
		"Batalla aprendida (%s). Pokémon clave: %s. Secuencia de turnos: %s. Lección estratégica: %s. Resultado: %s.",
		log.Archetype,
		strings.Join(log.KeyPokemon, ", "),
		strings.Join(log.TurnSummary, " -> "),
		log.Lesson,
		log.Winner,
	)

	vec, err := e.ollama.GetEmbedding(embeddingText)
	if err != nil {
		return 0, err
	}

	newID := int(time.Now().Unix())
	point := qdrant.Point{
		ID:     newID,
		Vector: vec,
		Payload: map[string]any{
			"archetype":           log.Archetype,
			"phase":               "aprendido",
			"key_pokemon":         log.KeyPokemon,
			"trigger_situation":   strings.Join(log.TurnSummary, " | "),
			"recommended_play":    log.Lesson,
			"opponent_prediction": "Patrón extraído de combate previo: " + log.Title,
			"risk_level":          "medio",
			"embedding_text":      embeddingText,
		},
	}

	if err := e.qdrant.UpsertPoints([]qdrant.Point{point}); err != nil {
		return 0, err
	}

	// Guardar respaldo local en data/battle_logs/
	if err := os.MkdirAll(logsDir, 0755); err == nil {
		fileBytes, _ := json.MarshalIndent(log, "", "  ")
		filename := filepath.Join(logsDir, fmt.Sprintf("battle_%d.json", newID))
		_ = os.WriteFile(filename, fileBytes, 0644)
	}

	return newID, nil
}

func defaultIfEmpty(val, fallback string) string {
	if strings.TrimSpace(val) == "" {
		return fallback
	}
	return val
}

func joinOrDefault(items []string, fallback string) string {
	if len(items) == 0 {
		return fallback
	}
	return strings.Join(items, ", ")
}
