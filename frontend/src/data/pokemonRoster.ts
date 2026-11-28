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
    role: string;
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

export interface AITeamPreset {
    id: string;
    name: string;
    archetype: string;
    difficulty: 'Táctico' | 'Ofensivo' | 'Defensivo' | 'Impredecible';
    description: string;
    pokemonNames: string[];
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
        role: 'Pivote / Soporte',
        types: ['Eléctrico', 'Agua'],
        ability: 'Levitación',
        maxHp: 304,
        atk: 105,
        def: 107,
        spe: 86,
        moves: [
            { name: 'Voltiocambio', type: 'Eléctrico', power: 70, category: 'Especial', effect: 'pivot', description: 'Ataca y releva a un aliado' },
            { name: 'Hidrobomba', type: 'Agua', power: 110, category: 'Especial', effect: 'damage', description: 'Potente chorro de agua' },
            { name: 'Fuego Fatuo', type: 'Fuego', power: 0, category: 'Estado', effect: 'burn', description: 'Quema y reduce ataque físico' },
            { name: 'Divide Dolor', type: 'Normal', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera energía en combate' },
        ],
    },
    {
        dexId: 445,
        name: 'Garchomp',
        role: 'Atacante / Hazards',
        types: ['Dragón', 'Tierra'],
        maxHp: 357,
        atk: 130,
        def: 95,
        spe: 102,
        moves: [
            { name: 'Terremoto', type: 'Tierra', power: 100, category: 'Físico', effect: 'damage', description: 'Golpe sísmico devastador' },
            { name: 'Garra Dragón', type: 'Dragón', power: 80, category: 'Físico', effect: 'damage', description: 'Corte dracónico directo' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Aumenta mucho el Ataque' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca Trampa Rocas' },
        ],
    },
    {
        dexId: 227,
        name: 'Skarmory',
        role: 'Muro Físico',
        types: ['Acero', 'Volador'],
        maxHp: 334,
        atk: 80,
        def: 140,
        spe: 70,
        moves: [
            { name: 'Pájaro Osado', type: 'Volador', power: 110, category: 'Físico', effect: 'damage', description: 'Embiste aéreo de alto impacto' },
            { name: 'Plancha Corporal', type: 'Lucha', power: 80, category: 'Físico', effect: 'damage', description: 'Golpea con su defensa' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca Trampa Rocas' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera energía en combate' },
        ],
    },
    {
        dexId: 598,
        name: 'Ferrothorn',
        role: 'Muro Mixto / Hazards',
        types: ['Planta', 'Acero'],
        maxHp: 352,
        atk: 94,
        def: 131,
        spe: 20,
        moves: [
            { name: 'Latigazo', type: 'Planta', power: 110, category: 'Físico', effect: 'damage', description: 'Golpe contundente de Planta' },
            { name: 'Giro Bola', type: 'Acero', power: 90, category: 'Físico', effect: 'damage', description: 'Aprovecha baja velocidad' },
            { name: 'Trampa Rocas', type: 'Roca', power: 0, category: 'Estado', effect: 'hazards', description: 'Coloca Trampa Rocas' },
            { name: 'Drenadoras', type: 'Planta', power: 0, category: 'Estado', effect: 'heal', description: 'Absorbe vitalidad' },
        ],
    },
    {
        dexId: 212,
        name: 'Scizor',
        role: 'Pivote Ofensivo',
        types: ['Bicho', 'Acero'],
        maxHp: 344,
        atk: 130,
        def: 100,
        spe: 65,
        moves: [
            { name: 'Puño Bala', type: 'Acero', power: 65, category: 'Físico', effect: 'damage', description: 'Golpe metálico rápido' },
            { name: 'Ida y Vuelta', type: 'Bicho', power: 70, category: 'Físico', effect: 'pivot', description: 'Ataca y releva a un aliado' },
            { name: 'A Bocajarro', type: 'Lucha', power: 110, category: 'Físico', effect: 'damage', description: 'Asalto cuerpo a cuerpo' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Sube su Ataque' },
        ],
    },
    {
        dexId: 149,
        name: 'Dragonite',
        role: 'Setup Sweeper',
        types: ['Dragón', 'Volador'],
        maxHp: 323,
        atk: 134,
        def: 95,
        spe: 80,
        moves: [
            { name: 'Velocidad Extrema', type: 'Normal', power: 80, category: 'Físico', effect: 'damage', description: 'Golpe de prioridad máxima' },
            { name: 'Terremoto', type: 'Tierra', power: 100, category: 'Físico', effect: 'damage', description: 'Cobertura tipo Tierra' },
            { name: 'Danza Dragón', type: 'Dragón', power: 0, category: 'Estado', effect: 'boost', description: 'Potencia Ataque y Velocidad' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Restaura su HP' },
        ],
    },
    {
        dexId: 279,
        name: 'Pelipper',
        role: 'Invocador de Lluvia',
        types: ['Agua', 'Volador'],
        maxHp: 324,
        atk: 95,
        def: 100,
        spe: 65,
        moves: [
            { name: 'Danza Lluvia', type: 'Agua', power: 0, category: 'Estado', effect: 'rain', description: 'Activa Lluvia en campo' },
            { name: 'Hidrobomba', type: 'Agua', power: 110, category: 'Especial', effect: 'damage', description: 'Potenciado bajo lluvia' },
            { name: 'Vendaval', type: 'Volador', power: 110, category: 'Especial', effect: 'damage', description: 'Tormenta aérea feroz' },
            { name: 'Ida y Vuelta', type: 'Bicho', power: 70, category: 'Físico', effect: 'pivot', description: 'Pivotea a un atacante' },
        ],
    },
    {
        dexId: 847,
        name: 'Barraskewda',
        role: 'Sweeper de Lluvia',
        types: ['Agua'],
        maxHp: 261,
        atk: 123,
        def: 60,
        spe: 136,
        moves: [
            { name: 'Hidroariete', type: 'Agua', power: 85, category: 'Físico', effect: 'damage', description: 'Embiste acuático veloz' },
            { name: 'A Bocajarro', type: 'Lucha', power: 110, category: 'Físico', effect: 'damage', description: 'Cobertura contra tipo Acero' },
            { name: 'Colmillo Hielo', type: 'Hielo', power: 65, category: 'Físico', effect: 'damage', description: 'Frena a tipo Dragón y Planta' },
            { name: 'Viraje', type: 'Agua', power: 60, category: 'Físico', effect: 'pivot', description: 'Golpea y cambia de posición' },
        ],
    },
    {
        dexId: 248,
        name: 'Tyranitar',
        role: 'Invocador de Arena',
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
        role: 'Cazador de Dragones',
        types: ['Siniestro', 'Hielo'],
        maxHp: 281,
        atk: 120,
        def: 75,
        spe: 125,
        moves: [
            { name: 'Liofilización', type: 'Hielo', power: 75, category: 'Especial', effect: 'freeze_dry', description: 'Súper eficaz contra Agua' },
            { name: 'Chuzos', type: 'Hielo', power: 85, category: 'Físico', effect: 'damage', description: 'Lanza carámbanos afilados' },
            { name: 'Desarme', type: 'Siniestro', power: 95, category: 'Físico', effect: 'damage', description: 'Golpe siniestro de alto daño' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Potencia su ataque' },
        ],
    },
    {
        dexId: 911,
        name: 'Skeledirge',
        role: 'Muro Anti-Setup',
        types: ['Fuego', 'Fantasma'],
        ability: 'Ignorante',
        maxHp: 412,
        atk: 110,
        def: 100,
        spe: 66,
        moves: [
            { name: 'Canto Ardiente', type: 'Fuego', power: 80, category: 'Especial', effect: 'damage', description: 'Ataca y sube su potencia' },
            { name: 'Bola Sombra', type: 'Fantasma', power: 80, category: 'Especial', effect: 'damage', description: 'Proyectil espectral' },
            { name: 'Fuego Fatuo', type: 'Fuego', power: 0, category: 'Estado', effect: 'burn', description: 'Inutiliza atacantes físicos' },
            { name: 'Relajo', type: 'Normal', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera vitalidad' },
        ],
    },
    {
        dexId: 983,
        name: 'Kingambit',
        role: 'Rematador Final',
        types: ['Siniestro', 'Acero'],
        maxHp: 404,
        atk: 135,
        def: 120,
        spe: 50,
        moves: [
            { name: 'Genuflexión', type: 'Siniestro', power: 85, category: 'Físico', effect: 'damage', description: 'Corte siniestro infalible' },
            { name: 'Cabeza de Hierro', type: 'Acero', power: 80, category: 'Físico', effect: 'damage', description: 'Impacto metálico pesado' },
            { name: 'Golpe Bajo', type: 'Siniestro', power: 70, category: 'Físico', effect: 'damage', description: 'Ataque con prioridad' },
            { name: 'Danza Espada', type: 'Normal', power: 0, category: 'Estado', effect: 'boost', description: 'Aumenta mucho el Ataque' },
        ],
    },
    {
        dexId: 145,
        name: 'Zapdos',
        role: 'Pivote / Control Aéreo',
        types: ['Eléctrico', 'Volador'],
        maxHp: 384,
        atk: 125,
        def: 85,
        spe: 100,
        moves: [
            { name: 'Voltiocambio', type: 'Eléctrico', power: 70, category: 'Especial', effect: 'pivot', description: 'Ataca y cambia de Pokémon' },
            { name: 'Vendaval', type: 'Volador', power: 110, category: 'Especial', effect: 'damage', description: 'Ráfaga aérea devastadora' },
            { name: 'Onda Ígnea', type: 'Fuego', power: 95, category: 'Especial', effect: 'damage', description: 'Cobertura contra tipo Acero' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Recupera energía' },
        ],
    },
    {
        dexId: 6,
        name: 'Charizard',
        role: 'Atacante Especial',
        types: ['Fuego', 'Volador'],
        maxHp: 297,
        atk: 109,
        def: 85,
        spe: 100,
        moves: [
            { name: 'Lanzallamas', type: 'Fuego', power: 90, category: 'Especial', effect: 'damage', description: 'Ráfaga intensa de fuego' },
            { name: 'Tajo Aéreo', type: 'Volador', power: 75, category: 'Especial', effect: 'damage', description: 'Corte de aire a presión' },
            { name: 'Fuego Fatuo', type: 'Fuego', power: 0, category: 'Estado', effect: 'burn', description: 'Quema al rival' },
            { name: 'Respiro', type: 'Volador', power: 0, category: 'Estado', effect: 'heal', description: 'Aterriza y recupera HP' },
        ],
    },
];

export const AI_TEAM_PRESETS: AITeamPreset[] = [
    {
        id: 'rain',
        name: 'Tormenta Tropical (Rain Team)',
        archetype: 'Climático / Lluvia (Rain)',
        difficulty: 'Ofensivo',
        description: 'Abre con Pelipper para invocar lluvia, pivotea con Ida y Vuelta y barre con Barraskewda y Zapdos.',
        pokemonNames: ['Pelipper', 'Barraskewda', 'Ferrothorn', 'Zapdos'],
    },
    {
        id: 'sand',
        name: 'Desierto Sísmico (Sand Balance)',
        archetype: 'Predicción y Cambio Defensivo',
        difficulty: 'Táctico',
        description: 'Combina Tormenta de Arena con Trampa Rocas y presión terrestre de Garchomp.',
        pokemonNames: ['Garchomp', 'Tyranitar', 'Skarmory', 'Rotom-Wash'],
    },
    {
        id: 'hyper_offense',
        name: 'Asalto Dracónico (Hyper Offense)',
        archetype: 'Freno a Setup Sweeper',
        difficulty: 'Ofensivo',
        description: 'Equipo agresivo centrado en Danza Dragón y Danza Espada para romper defensas.',
        pokemonNames: ['Dragonite', 'Scizor', 'Kingambit', 'Weavile'],
    },
    {
        id: 'bulky_control',
        name: 'Fortaleza Espectral (Bulky Control)',
        archetype: 'Neutralización Física por Quemadura',
        difficulty: 'Defensivo',
        description: 'Desgasta al rival con quemaduras, Trampa Rocas y muros difíciles de derribar.',
        pokemonNames: ['Skeledirge', 'Ferrothorn', 'Rotom-Wash', 'Charizard'],
    },
    {
        id: 'random',
        name: 'Equipo Sorpresa (Aleatorio)',
        archetype: 'Arquetipo Desconocido',
        difficulty: 'Impredecible',
        description: 'La IA elige 4 Pokémon al azar en cada partida para poner a prueba tu adaptación con el RAG.',
        pokemonNames: [],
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
    Normal: { Roca: 0.5, Acero: 0.5, Fantasma: 0 },
    Veneno: { Planta: 2, Veneno: 0.5, Tierra: 0.5, Roca: 0.5, Fantasma: 0.5, Acero: 0 },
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