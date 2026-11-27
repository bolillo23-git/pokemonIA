import type { BattleLog, BattleState, StrategyResponse } from '../types/battle';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export async function analyzeBattle(state: BattleState): Promise<StrategyResponse> {
    const res = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Error al analizar el turno');
    }
    return data;
}

export async function ingestTactics(): Promise<{ message: string; indexed_patterns: number }> {
    const res = await fetch(`${API_URL}/ingest`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Error al indexar tácticas');
    }
    return data;
}

export async function learnBattle(log: BattleLog): Promise<{ message: string; vector_id: number }> {
    const res = await fetch(`${API_URL}/learn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log),
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Error al guardar batalla en Qdrant');
    }
    return data;
}