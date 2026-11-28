package models

type Tactic struct {
	ID                 int      `json:"id"`
	Archetype          string   `json:"archetype"`
	Phase              string   `json:"phase"`
	KeyPokemon         []string `json:"key_pokemon"`
	TriggerSituation   string   `json:"trigger_situation"`
	RecommendedPlay    string   `json:"recommended_play"`
	OpponentPrediction string   `json:"opponent_prediction"`
	RiskLevel          string   `json:"risk_level"`
	EmbeddingText      string   `json:"embedding_text"`
}

type BattleState struct {
	MyPokemon       string   `json:"my_pokemon"`
	MyHP            int      `json:"my_hp"`
	MyBench         []string `json:"my_bench"`
	AvailableMoves  []string `json:"available_moves"`
	OpponentPokemon string   `json:"opponent_pokemon"`
	OpponentHP      int      `json:"opponent_hp"`
	RivalArchetype  string   `json:"rival_archetype"`
	Weather         string   `json:"weather"`
	FieldHazards    []string `json:"field_hazards"`
	RecentTurns     []string `json:"recent_turns"`
}

type StrategyResponse struct {
	RecommendedAction  string   `json:"jugada_recomendada"`
	MoveOrSwitch       string   `json:"movimiento_o_cambio"`
	DetectedPattern    string   `json:"patron_detectado"`
	Justification      string   `json:"justificacion"`
	OpponentPrediction string   `json:"prediccion_rival"`
	RiskLevel          string   `json:"nivel_riesgo"`
	RetrievedSources   []string `json:"fuentes_rag"`
}

type BattleLog struct {
	Title       string   `json:"title"`
	Archetype   string   `json:"archetype"`
	Winner      string   `json:"winner"`
	KeyPokemon  []string `json:"key_pokemon"`
	TurnSummary []string `json:"turn_summary"`
	Lesson      string   `json:"lesson"`
}
