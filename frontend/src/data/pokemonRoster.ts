export type PokemonType =
    | 'Fuego'
    | 'Agua'
    | 'Planta'
    | 'Eléctrico'
    | 'Tierra'
    | 'Volador'
    | 'Dragón'
    | 'Acero'
    | 'Hielo'
    | 'Lucha'
    | 'Fantasma'
    | 'Siniestro'
    | 'Roca'
    | 'Bicho'
    | 'Normal'
    | 'Veneno';

export type MoveEffect =
    | 'damage'
    | 'burn'
    | 'boost'
    | 'heal'
    | 'hazards'
    | 'pivot'
    | 'rain'
    | 'sand'
    | 'freeze_dry';

export interface PokemonMove {
    name: string;
    type: PokemonType;
    power: number;
    category: 'Físico' | 'Especial' | 'Estado';
    effect: MoveEffect;
    description: string;
}

export interface PokemonTemplate {
    dexId: number;
    name: string;
    types: PokemonType[];
    ability?: string;
    maxHp: number;
    atk: number;
    def: number;
    spe: number;
    moves: PokemonMove[];
}

export interface BattlePokemon extends PokemonTemplate {
    currentHp: number;
    burned: boolean;
    atkStage: number;
}

export const TYPE_COLORS: Record<PokemonType, string> = {
    Fuego: '#f97316',
    Agua: '#3b82f6',
    Planta: '#22c55e',
    Eléctrico: '#eab308',
    Tierra: '#d97706',
    Volador: '#818cf8',
    Dragón: '#6366f1',
    Acero: '#94a3b8',
    Hielo: '#38bdf8',
    Lucha: '#dc2626',
    Fantasma: '#7e22ce',
    Siniestro: '#334155',
    Roca: '#a16207',
    Bicho: '#84cc16',
    Normal: '#a8a29e',
    Veneno: '#a855f7',
};

export function getFrontSprite(dexId: number): string {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexId}.png`;
}

export function getBackSprite(dexId: number): string {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${dexId}.png`;
}

export const POKEMON_ROSTER: PokemonTemplate[] = [
    {
        dexId: 10009,
        name: 'Rotom-Wash',
        types: ['Eléctrico', 'Agua'],
        ability: 'Levitación',
        maxHp: 304,
        atk: 105,
        def: 107,
        spe: 86,
        moves: [
            { name: 'Voltiocambio', type: 'Eléctrico', power: 70, category: 'Especial', effect: 'pivot', description: 'Ataca y cambia de Pokémon' },
            { name: 'Hidrobomba', type: 'Agua', power: 110, category: 'Especial', effect: 'damage', description: 'Potente chorro de agua' },
            { name: 'Fuego Fatuo', type: 'Fuego', power: 0, category: 'Estado', effect: 'burn', description: 'Quema y baja el Ataque rival' },
            { name: 'Divide Dolor', type: 'Normal', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera energía en combate' },
        ],
    },
    {
        dexId: 445,
        name: 'Garchomp',
        types: ['Dragón', 'Tierra'],
        maxHp: 357,
        atk: 130,
        def: 95,
        spe: 102,
        moves: [
            { name: 'Terremoto', type: 'Tierra', power: 100, category: 'Físico', effect: 'damage', description: 'Golpea con fuerza sísmica' },
            { name: 'Garra Dragón', type: 'Dragón', power: 80, category: 'Físico', effect: 'damage', description: 'Corte dracónico directo' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Aumenta mucho el Ataque' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca rocas que dañan al cambiar' },
        ],
    },
    {
        dexId: 227,
        name: 'Skarmory',
        types: ['Acero', 'Volador'],
        maxHp: 334,
        atk: 80,
        def: 140,
        spe: 70,
        moves: [
            { name: 'Pájaro Osado', type: 'Volador', power: 110, category: 'Físico', effect: 'damage', description: 'Embiste aéreo de alto impacto' },
            { name: 'Plancha Corporal', type: 'Lucha', power: 80, category: 'Físico', effect: 'damage', description: 'Golpea usando su defensa' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca Trampa Rocas en campo rival' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera 50% de HP' },
        ],
    },
    {
        dexId: 598,
        name: 'Ferrothorn',
        types: ['Planta', 'Acero'],
        maxHp: 352,
        atk: 94,
        def: 131,
        spe: 20,
        moves: [
            { name: 'Latigazo', type: 'Planta', power: 110, category: 'Físico', effect: 'damage', description: 'Golpe contundente de tipo Planta' },
            { name: 'Giro Bola', type: 'Acero', power: 90, category: 'Físico', effect: 'damage', description: 'Aprovecha su baja velocidad' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca Trampa Rocas' },
            { name: 'Drenadoras', type: 'Planta', power: 0, category: 'Estado', effect: 'heal', description: 'Absorbe vitalidad del rival' },
        ],
    },
    {
        dexId: 212,
        name: 'Scizor',
        types: ['Bicho', 'Acero'],
        maxHp: 344,
        atk: 130,
        def: 100,
        spe: 65,
        moves: [
            { name: 'Puño Bala', type: 'Acero', power: 65, category: 'Físico', effect: 'damage', description: 'Golpe metálico rápido' },
            { name: 'Ida y Vuelta', type: 'Bicho', power: 70, category: 'Físico', effect: 'pivot', description: 'Ataca y releva a un aliado' },
            { name: 'A Bocajarro', type: 'Lucha', power: 110, category: 'Físico', effect: 'damage', description: 'Asalto cuerpo a cuerpo total' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Duplica su potencial ofensivo' },
        ],
    },
    {
        dexId: 149,
        name: 'Dragonite',
        types: ['Dragón', 'Volador'],
        maxHp: 323,
        atk: 134,
        def: 95,
        spe: 80,
        moves: [
            { name: 'Velocidad Extrema', type: 'Normal', power: 80, category: 'Físico', effect: 'damage', description: 'Prioridad máxima en combate' },
            { name: 'Terremoto', type: 'Tierra', power: 100, category: 'Físico', effect: 'damage', description: 'Cobertura contra tipo Acero/Roca' },
            { name: 'Danza Dragón', type: 'Dragón', power: 0, category: 'Estado', effect: 'boost', description: 'Sube Ataque y Velocidad' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Restaura mitad de su HP' },
        ],
    },
    {
        dexId: 279,
        name: 'Pelipper',
        types: ['Agua', 'Volador'],
        maxHp: 324,
        atk: 95,
        def: 100,
        spe: 65,
        moves: [
            { name: 'Danza Lluvia', type: 'Agua', power: 0, category: 'Estado', effect: 'rain', description: 'Invoca Lluvia por 5 turnos' },
            { name: 'Hidrobomba', type: 'Agua', power: 110, category: 'Especial', effect: 'damage', description: 'Potenciado bajo la lluvia' },
            { name: 'Vendaval', type: 'Volador', power: 110, category: 'Especial', effect: 'damage', description: 'Tormenta de viento feroz' },
            { name: 'Ida y Vuelta', type: 'Bicho', power: 70, category: 'Físico', effect: 'pivot', description: 'Pivote lento para meter sweeper' },
        ],
    },
    {
        dexId: 248,
        name: 'Tyranitar',
        types: ['Roca', 'Siniestro'],
        maxHp: 404,
        atk: 134,
        def: 110,
        spe: 61,
        moves: [
            { name: 'Roca Afilada', type: 'Roca', power: 100, category: 'Físico', effect: 'damage', description: 'Golpe crítico de rocas' },
            { name: 'Triturar', type: 'Siniestro', power: 80, category: 'Físico', effect: 'damage', description: 'Mordisco siniestro potente' },
            { name: 'Tormenta Arena', type: 'Roca', power: 0, category: 'Estado', effect: 'sand', description: 'Cambia el clima a Arena' },
            { name: 'Terremoto', type: 'Tierra', power: 100, category: 'Físico', effect: 'damage', description: 'Cobertura de tipo Tierra' },
        ],
    },
    {
        dexId: 461,
        name: 'Weavile',
        types: ['Siniestro', 'Hielo'],
        maxHp: 281,
        atk: 120,
        def: 75,
        spe: 125,
        moves: [
            { name: 'Liofilización', type: 'Hielo', power: 75, category: 'Especial', effect: 'freeze_dry', description: 'Súper eficaz contra tipo Agua' },
            { name: 'Chuzos', type: 'Hielo', power: 85, category: 'Físico', effect: 'damage', description: 'Lanza carámbanos afilados' },
            { name: 'Desarme', type: 'Siniestro', power: 95, category: 'Físico', effect: 'damage', description: 'Golpe siniestro de alto daño' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Potencia su ataque físico' },
        ],
    },
    {
        dexId: 6,
        name: 'Charizard',
        types: ['Fuego', 'Volador'],
        maxHp: 297,
        atk: 109,
        def: 85,
        spe: 100,
        moves: [
            { name: 'Lanzallamas', type: 'Fuego', power: 90, category: 'Especial', effect: 'damage', description: 'Ráfaga intensa de fuego' },
            { name: 'Tajo Aéreo', type: 'Volador', power: 75, category: 'Especial', effect: 'damage', description: 'Corte de aire a presión' },
            { name: 'Fuego Fatuo', type: 'Fuego', power: 0, category: 'Estado', effect: 'burn', description: 'Quema al atacante rival' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Aterriza y recupera HP' },
        ],
    },
];

const TYPE_CHART: Partial<Record<PokemonType, Partial<Record<PokemonType, number>>>> = {
    Fuego: { Planta: 2, Hielo: 2, Bicho: 2, Acero: 2, Fuego: 0.5, Agua: 0.5, Roca: 0.5, Dragón: 0.5 },
    Agua: { Fuego: 2, Tierra: 2, Roca: 2, Agua: 0.5, Planta: 0.5, Dragón: 0.5 },
    Planta: { Agua: 2, Tierra: 2, Roca: 2, Fuego: 0.5, Planta: 0.5, Veneno: 0.5, Volador: 0.5, Bicho: 0.5, Dragón: 0.5, Acero: 0.5 },
    Eléctrico: { Agua: 2, Volador: 2, Planta: 0.5, Eléctrico: 0.5, Dragón: 0.5, Tierra: 0 },
    Tierra: { Fuego: 2, Eléctrico: 2, Veneno: 2, Roca: 2, Acero: 2, Planta: 0.5, Bicho: 0.5, Volador: 0 },
    Volador: { Planta: 2, Lucha: 2, Bicho: 2, Eléctrico: 0.5, Roca: 0.5, Acero: 0.5 },
    Dragón: { Dragón: 2, Acero: 0.5 },
    Acero: { Hielo: 2, Roca: 2, Fuego: 0.5, Agua: 0.5, Eléctrico: 0.5, Acero: 0.5 },
    Hielo: { Planta: 2, Tierra: 2, Volador: 2, Dragón: 2, Fuego: 0.5, Agua: 0.5, Hielo: 0.5, Acero: 0.5 },
    Lucha: { Normal: 2, Hielo: 2, Roca: 2, Siniestro: 2, Acero: 2, Veneno: 0.5, Volador: 0.5, Bicho: 0.5, Fantasma: 0 },
    Fantasma: { Fantasma: 2, Siniestro: 0.5, Normal: 0 },
    Siniestro: { Fantasma: 2, Lucha: 0.5, Siniestro: 0.5 },
    Roca: { Fuego: 2, Hielo: 2, Volador: 2, Bicho: 2, Lucha: 0.5, Tierra: 0.5, Acero: 0.5 },
    Bicho: { Planta: 2, Siniestro: 2, Fuego: 0.5, Lucha: 0.5, Veneno: 0.5, Volador: 0.5, Fantasma: 0.5, Acero: 0.5 },
};

export function getEffectiveness(move: PokemonMove, defender: BattlePokemon): number {
    if (move.type === 'Tierra' && defender.ability === 'Levitación') {
        return 0;
    }

    let mult = 1;
    for (const defType of defender.types) {
        if (move.effect === 'freeze_dry' && defType === 'Agua') {
            mult *= 2;
            continue;
        }
        const factor = TYPE_CHART[move.type]?.[defType];
        if (factor !== undefined) {
            mult *= factor;
        }
    }
    return mult;
}