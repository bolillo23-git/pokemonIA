export interface BattleState {
    my_pokemon: string;
    my_hp: number;
    my_bench: string[];
    available_moves: string[];
    opponent_pokemon: string;
    opponent_hp: number;
    rival_archetype: string;
    weather: string;
    field_hazards: string[];
    recent_turns: string[];
}

export interface StrategyResponse {
    jugada_recomendada: string;
    movimiento_o_cambio: string;
    patron_detectado: string;
    justificacion: string;
    prediccion_rival: string;
    nivel_riesgo: 'bajo' | 'medio' | 'alto' | string;
    fuentes_rag: string[];
}

export interface BattleLog {
    title: string;
    archetype: string;
    winner: string;
    key_pokemon: string[];
    turn_summary: string[];
    lesson: string;
}