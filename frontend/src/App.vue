<script setup lang="ts">
import { computed, ref } from 'vue';
import TeamBuilder from './components/TeamBuilder.vue';
import {
  AI_TEAM_PRESETS,
  POKEMON_ROSTER,
  TYPE_COLORS,
  getBackSprite,
  getEffectiveness,
  getFrontSprite,
  type BattlePokemon,
  type PokemonMove,
} from './data/pokemonRoster';
import { analyzeBattle, ingestTactics, learnBattle } from './services/api';
import type { StrategyResponse } from './types/battle';

function createBattleMon(name: string): BattlePokemon {
  const base = POKEMON_ROSTER.find((p) => p.name === name) ?? POKEMON_ROSTER[0];
  return {
    ...base,
    moves: [...base.moves],
    currentHp: base.maxHp,
    burned: false,
    atkStage: 0,
  };
}

function buildRivalTeam(presetId: string): BattlePokemon[] {
  const preset = AI_TEAM_PRESETS.find((p) => p.id === presetId) ?? AI_TEAM_PRESETS[1];
  if (preset.id === 'random' || preset.pokemonNames.length === 0) {
    const shuffled = [...POKEMON_ROSTER].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4).map((p) => createBattleMon(p.name));
  }
  return preset.pokemonNames.map((name) => createBattleMon(name));
}

const currentRivalPresetId = ref('sand');
const playerTeam = ref<BattlePokemon[]>([
  createBattleMon('Rotom-Wash'),
  createBattleMon('Skarmory'),
  createBattleMon('Weavile'),
  createBattleMon('Skeledirge'),
]);
const rivalTeam = ref<BattlePokemon[]>(buildRivalTeam('sand'));

const playerActiveIdx = ref(0);
const rivalActiveIdx = ref(0);

const weather = ref('Ninguno');
const playerHazards = ref<string[]>([]);
const rivalHazards = ref<string[]>([]);

const turnNumber = ref(1);
const turnHistory = ref<string[]>([
  'Turno 1: ¡Rotom-Wash y Garchomp entran al campo de batalla!',
]);
const dialogText = ref('¿Qué debería hacer Rotom-Wash?');
const activeTab = ref<'fight' | 'pokemon'>('fight');
const forceSwitch = ref(false);

const playerAnim = ref('');
const rivalAnim = ref('');
const busyTurn = ref(false);

const ragLoading = ref(false);
const autoRag = ref(false);
const rivalUseRag = ref(true);
const strategy = ref<StrategyResponse | null>(null);
const bannerMsg = ref('');
const errorMsg = ref('');
const showTeamBuilder = ref(false);

const currentRivalPreset = computed(
  () => AI_TEAM_PRESETS.find((p) => p.id === currentRivalPresetId.value) ?? AI_TEAM_PRESETS[1]
);
const myMon = computed(() => playerTeam.value[playerActiveIdx.value]);
const oppMon = computed(() => rivalTeam.value[rivalActiveIdx.value]);

const myHpPct = computed(() => Math.max(0, Math.round((myMon.value.currentHp / myMon.value.maxHp) * 100)));
const oppHpPct = computed(() => Math.max(0, Math.round((oppMon.value.currentHp / oppMon.value.maxHp) * 100)));

const battleWinner = computed<'player' | 'rival' | null>(() => {
  if (rivalTeam.value.every((p) => p.currentHp <= 0)) return 'player';
  if (playerTeam.value.every((p) => p.currentHp <= 0)) return 'rival';
  return null;
});

function hpBarColor(pct: number): string {
  if (pct > 50) return '#22c55e';
  if (pct > 20) return '#eab308';
  return '#ef4444';
}

function handleSpriteError(event: Event, dexId: number) {
  const img = event.target as HTMLImageElement;
  const fallback = getFrontSprite(dexId);
  if (img.src !== fallback) {
    img.src = fallback;
    img.style.transform = 'scaleX(-1)';
  }
}

function handleStartCustomBattle(payload: { playerNames: string[]; rivalPresetId: string }) {
  currentRivalPresetId.value = payload.rivalPresetId;
  playerTeam.value = payload.playerNames.map((n) => createBattleMon(n));
  rivalTeam.value = buildRivalTeam(payload.rivalPresetId);
  resetArenaState();
  showTeamBuilder.value = false;
}

function resetArenaState() {
  playerActiveIdx.value = 0;
  rivalActiveIdx.value = 0;
  weather.value = 'Ninguno';
  playerHazards.value = [];
  rivalHazards.value = [];
  turnNumber.value = 1;
  strategy.value = null;
  forceSwitch.value = false;
  activeTab.value = 'fight';
  turnHistory.value = [
    `Turno 1: ¡${myMon.value.name} y ${oppMon.value.name} inician el combate!`,
  ];
  dialogText.value = `¿Qué debería hacer ${myMon.value.name}?`;
}

function restartMatch() {
  playerTeam.value = playerTeam.value.map((p) => createBattleMon(p.name));
  rivalTeam.value = buildRivalTeam(currentRivalPresetId.value);
  resetArenaState();
}

function calculateDamage(attacker: BattlePokemon, defender: BattlePokemon, move: PokemonMove): { dmg: number; mult: number } {
  if (move.category === 'Estado' || move.power === 0) return { dmg: 0, mult: 1 };

  const mult = getEffectiveness(move, defender);
  if (mult === 0) return { dmg: 0, mult: 0 };

  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const stageMult = 1 + attacker.atkStage * 0.4;
  const burnPenalty = move.category === 'Físico' && attacker.burned ? 0.5 : 1;

  let weatherMult = 1;
  if (weather.value === 'Lluvia (Rain)' && move.type === 'Agua') weatherMult = 1.4;
  if (weather.value === 'Lluvia (Rain)' && move.type === 'Fuego') weatherMult = 0.6;

  const raw =
    (((2 * 50) / 5 + 2) * move.power * (attacker.atk * stageMult) / defender.def / 50 + 2) *
    stab *
    mult *
    burnPenalty *
    weatherMult;

  return { dmg: Math.max(12, Math.round(raw * 1.45)), mult };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatMovesForRag(attacker: BattlePokemon, defender: BattlePokemon): string[] {
  const statusDescriptions: Record<string, string> = {
    burn: 'Quema al rival',
    boost: 'Aumenta el ataque',
    heal: 'Recupera 45% de HP',
    hazards: 'Coloca Trampa Rocas en campo rival',
    rain: 'Activa Lluvia',
    sand: 'Activa Tormenta de Arena',
  };

  return attacker.moves.map((m) => {
    if (m.effect === 'burn' && (defender.burned || defender.types.includes('Fuego'))) {
      return `${m.name} (${m.type}, Inútil: el rival ya está quemado o es inmune)`;
    }
    if (m.category === 'Estado') {
      const desc = (m as any).description ?? (m.effect ? statusDescriptions[m.effect] : 'Movimiento de estado');
      return `${m.name} (${m.type}, Estado: ${desc})`;
    }
    const mult = getEffectiveness(m, defender);
    const effLabel =
      mult === 0
        ? 'Inmune x0'
        : mult > 1
        ? `Súper eficaz x${mult}`
        : mult < 1
        ? `Poco eficaz x${mult}`
        : 'Daño normal x1';
    const pivotTag = m.effect === 'pivot' ? ', permite relevo' : '';
    return `${m.name} (${m.type}, Potencia ${m.power}, ${effLabel}${pivotTag})`;
  });
}

async function executeMoveEffect(
  user: BattlePokemon,
  target: BattlePokemon,
  move: PokemonMove,
  isPlayer: boolean
): Promise<boolean> {
  if (isPlayer) {
    playerAnim.value = 'lunge-right';
  } else {
    rivalAnim.value = 'lunge-left';
  }
  await sleep(280);
  playerAnim.value = '';
  rivalAnim.value = '';

  const logPrefix = `Turno ${turnNumber.value}: ${isPlayer ? 'Mi' : 'Rival'} ${user.name} usó ${move.name}`;

  if (move.category === 'Estado') {
    if (move.effect === 'burn') {
      if (target.types.includes('Fuego') || target.burned) {
        dialogText.value = `${user.name} usó ${move.name}, ¡pero no tuvo efecto!`;
      } else {
        target.burned = true;
        dialogText.value = `¡${target.name} sufrió quemaduras graves!`;
      }
    } else if (move.effect === 'boost') {
      user.atkStage = Math.min(3, user.atkStage + 1);
      dialogText.value = `¡El ataque de ${user.name} subió drásticamente!`;
    } else if (move.effect === 'heal') {
      const healed = Math.round(user.maxHp * 0.45);
      user.currentHp = Math.min(user.maxHp, user.currentHp + healed);
      dialogText.value = `¡${user.name} recuperó energía!`;
    } else if (move.effect === 'hazards') {
      const targetHazards = isPlayer ? rivalHazards.value : playerHazards.value;
      if (!targetHazards.includes('Trampa Rocas')) {
        targetHazards.push('Trampa Rocas');
        dialogText.value = `¡Rocas puntiagudas flotan alrededor del equipo ${isPlayer ? 'rival' : 'aliado'}!`;
      } else {
        dialogText.value = `¡Ya hay Trampa Rocas en ese lado!`;
      }
    } else if (move.effect === 'rain') {
      weather.value = 'Lluvia (Rain)';
      dialogText.value = `¡Empezó a llover fuertemente en la arena!`;
    } else if (move.effect === 'sand') {
      weather.value = 'Tormenta de Arena (Sandstorm)';
      dialogText.value = `¡Se desató una Tormenta de Arena!`;
    }
    turnHistory.value.push(`${logPrefix} (${dialogText.value})`);
    await sleep(850);
    return false;
  }

  const { dmg, mult } = calculateDamage(user, target, move);
  if (mult === 0) {
    dialogText.value = `${user.name} usó ${move.name}... ¡No afecta a ${target.name}!`;
    turnHistory.value.push(`${logPrefix} (Inmune)`);
    await sleep(850);
    return false;
  }

  if (isPlayer) {
    rivalAnim.value = 'hit-shake';
  } else {
    playerAnim.value = 'hit-shake';
  }
  target.currentHp = Math.max(0, target.currentHp - dmg);

  let effText = '';
  if (mult > 1) effText = ' ¡Es súper eficaz!';
  if (mult < 1) effText = ' No es muy eficaz...';

  dialogText.value = `¡${user.name} usó ${move.name}!${effText}`;
  turnHistory.value.push(`${logPrefix}.${effText}`);
  await sleep(600);
  playerAnim.value = '';
  rivalAnim.value = '';

  if (target.currentHp <= 0) {
    dialogText.value = `¡${target.name} se debilitó!`;
    turnHistory.value.push(`¡${target.name} quedó fuera de combate!`);
    await sleep(750);
    return true;
  }

  if (move.effect === 'pivot') {
    if (isPlayer && playerTeam.value.some((p, i) => i !== playerActiveIdx.value && p.currentHp > 0)) {
      dialogText.value = `¡${user.name} regresa para dar relevo! Elige un Pokémon.`;
      forceSwitch.value = true;
      activeTab.value = 'pokemon';
    } else if (!isPlayer && getBestRivalBenchIndex() !== -1) {
      await sleep(500);
      bringNextRivalPokemon();
    }
  }
  return false;
}

function chooseRivalMove(): PokemonMove {
  let bestMove = oppMon.value.moves[0];
  let bestScore = -1;
  for (const m of oppMon.value.moves) {
    const mult = getEffectiveness(m, myMon.value);
    let score = m.power * mult;
    if (m.effect === 'rain' && weather.value !== 'Lluvia (Rain)') score += 95;
    if (m.effect === 'sand' && !weather.value.includes('Arena')) score += 90;
    if (m.effect === 'hazards' && !playerHazards.value.includes('Trampa Rocas')) score += 85;
    if (m.effect === 'boost' && oppMon.value.currentHp > oppMon.value.maxHp * 0.65) score += 75;
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}

function getBestRivalBenchIndex(): number {
  let bestIdx = -1;
  let bestScore = -1;

  rivalTeam.value.forEach((candidate, idx) => {
    if (idx === rivalActiveIdx.value || candidate.currentHp <= 0) return;

    const offensiveMult = Math.max(...candidate.moves.map((m) => getEffectiveness(m, myMon.value)));
    const incomingMult = Math.max(...myMon.value.moves.map((m) => getEffectiveness(m, candidate)));
    const score = offensiveMult * 2 - incomingMult;

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

function shouldRivalVoluntarySwitch(): number {
  const bestBenchIdx = getBestRivalBenchIndex();
  if (bestBenchIdx === -1) return -1;

  const myBestThreat = Math.max(...myMon.value.moves.map((m) => getEffectiveness(m, oppMon.value)));
  const oppBestAnswer = Math.max(...oppMon.value.moves.map((m) => getEffectiveness(m, myMon.value)));

  const candidate = rivalTeam.value[bestBenchIdx];
  const candidateThreat = Math.max(...candidate.moves.map((m) => getEffectiveness(m, myMon.value)));
  const candidateIncoming = Math.max(...myMon.value.moves.map((m) => getEffectiveness(m, candidate)));

  const inBadMatchup = (myBestThreat >= 2 && oppBestAnswer <= 1) || oppBestAnswer === 0;
  const benchIsMuchBetter = candidateThreat >= 2 && candidateIncoming <= 1;

  if (inBadMatchup && benchIsMuchBetter && Math.random() < 0.65) {
    return bestBenchIdx;
  }
  return -1;
}

async function getRivalRagDecision(): Promise<{ switchIdx: number; move: PokemonMove }> {
  const fallbackSwitch = shouldRivalVoluntarySwitch();
  const fallbackMove = chooseRivalMove();

  if (!rivalUseRag.value) {
    return { switchIdx: fallbackSwitch, move: fallbackMove };
  }

  try {
    dialogText.value = `${oppMon.value.name} rival está analizando la jugada con Qdrant + IA...`;

    const invertedHazards = [
      ...rivalHazards.value.map((h) => `${h} (en mi campo)`),
      ...playerHazards.value.map((h) => `${h} (en campo rival)`),
    ];

    const rivalBenchList = rivalTeam.value
      .filter((p, idx) => idx !== rivalActiveIdx.value && p.currentHp > 0)
      .map((p) => `${p.name} (${p.types.join('/')}, ${Math.round((p.currentHp / p.maxHp) * 100)}% HP)`);

    const aiResponse = await analyzeBattle({
      my_pokemon: `${oppMon.value.name} (${oppMon.value.types.join('/')}${oppMon.value.burned ? ', Quemado' : ''})`,
      my_hp: oppHpPct.value,
      my_bench: rivalBenchList,
      available_moves: formatMovesForRag(oppMon.value, myMon.value),
      opponent_pokemon: `${myMon.value.name} (${myMon.value.types.join('/')}${myMon.value.burned ? ', Quemado' : ''})`,
      opponent_hp: myHpPct.value,
      rival_archetype: 'Equipo Competitivo del Jugador',
      weather: weather.value,
      field_hazards: invertedHazards.length ? invertedHazards : ['Ninguno'],
      recent_turns: turnHistory.value.slice(-5),
    });

    const rawChoice = aiResponse.movimiento_o_cambio.trim().toLowerCase();

    // 1. Verificar si la IA decidió cambiar a un Pokémon de su banca
    const benchIdx = rivalTeam.value.findIndex(
      (p, idx) =>
        idx !== rivalActiveIdx.value &&
        p.currentHp > 0 &&
        (rawChoice === p.name.toLowerCase() || rawChoice.includes(p.name.toLowerCase()))
    );
    if (benchIdx !== -1) {
      return { switchIdx: benchIdx, move: fallbackMove };
    }

    // 2. Verificar si la IA eligió uno de los 4 movimientos disponibles
    const chosenMove = oppMon.value.moves.find(
      (m) => rawChoice === m.name.toLowerCase() || rawChoice.includes(m.name.toLowerCase())
    );
    if (chosenMove) {
      return { switchIdx: -1, move: chosenMove };
    }

    // Fallback si el LLM devolvió texto no mapeable
    return { switchIdx: fallbackSwitch, move: fallbackMove };
  } catch {
    return { switchIdx: fallbackSwitch, move: fallbackMove };
  }
}

function bringNextRivalPokemon(forcedIdx?: number) {
  const nextIdx = forcedIdx !== undefined ? forcedIdx : getBestRivalBenchIndex();
  if (nextIdx !== -1) {
    const prevName = oppMon.value.name;
    rivalActiveIdx.value = nextIdx;
    let hazardDmgText = '';
    if (rivalHazards.value.includes('Trampa Rocas')) {
      const rockDmg = Math.round(oppMon.value.maxHp * 0.125);
      oppMon.value.currentHp = Math.max(1, oppMon.value.currentHp - rockDmg);
      hazardDmgText = ' (dañado por Trampa Rocas)';
    }
    dialogText.value = `¡El rival retiró a ${prevName} y envió a ${oppMon.value.name}${hazardDmgText}!`;
    turnHistory.value.push(`Rival cambió a ${oppMon.value.name}${hazardDmgText}.`);
  }
}

async function handlePlayerMove(move: PokemonMove) {
  if (busyTurn.value || battleWinner.value) return;
  busyTurn.value = true;

  // 1. La IA rival consulta RAG (o heurística) para decidir si cambia o qué ataque usar
  const rivalDecision = await getRivalRagDecision();

  if (rivalDecision.switchIdx !== -1) {
    bringNextRivalPokemon(rivalDecision.switchIdx);
    await sleep(850);

    const oppFainted = await executeMoveEffect(myMon.value, oppMon.value, move, true);
    if (oppFainted) {
      bringNextRivalPokemon();
    }

    turnNumber.value++;
    if (!forceSwitch.value && !battleWinner.value) {
      dialogText.value = `¿Qué debería hacer ${myMon.value.name}?`;
    }
    busyTurn.value = false;
    if (autoRag.value && !battleWinner.value) await askRagCoach();
    return;
  }

  // 2. Si no cambia, ambos atacan según su velocidad
  const rivalMove = rivalDecision.move;
  const playerFirst = myMon.value.spe >= oppMon.value.spe;

  if (playerFirst) {
    const oppFainted = await executeMoveEffect(myMon.value, oppMon.value, move, true);
    if (oppFainted) {
      bringNextRivalPokemon();
    } else if (!forceSwitch.value) {
      const myFainted = await executeMoveEffect(oppMon.value, myMon.value, rivalMove, false);
      if (myFainted && !battleWinner.value) {
        forceSwitch.value = true;
        activeTab.value = 'pokemon';
        dialogText.value = `¡${myMon.value.name} cayó! Elige tu siguiente Pokémon.`;
      }
    }
  } else {
    const myFainted = await executeMoveEffect(oppMon.value, myMon.value, rivalMove, false);
    if (myFainted) {
      if (!battleWinner.value) {
        forceSwitch.value = true;
        activeTab.value = 'pokemon';
        dialogText.value = `¡${myMon.value.name} cayó! Elige tu siguiente Pokémon.`;
      }
    } else {
      const oppFainted = await executeMoveEffect(myMon.value, oppMon.value, move, true);
      if (oppFainted) {
        bringNextRivalPokemon();
      }
    }
  }

  turnNumber.value++;
  if (!forceSwitch.value && !battleWinner.value) {
    dialogText.value = `¿Qué debería hacer ${myMon.value.name}?`;
  }
  busyTurn.value = false;

  if (autoRag.value && !battleWinner.value) {
    await askRagCoach();
  }
}

async function handleSwitchPokemon(index: number) {
  if (busyTurn.value || index === playerActiveIdx.value || playerTeam.value[index].currentHp <= 0) return;
  busyTurn.value = true;

  const wasForced = forceSwitch.value;
  const oldName = myMon.value.name;
  playerActiveIdx.value = index;
  forceSwitch.value = false;
  activeTab.value = 'fight';

  let hazardNote = '';
  if (playerHazards.value.includes('Trampa Rocas')) {
    const rockDmg = Math.round(myMon.value.maxHp * 0.125);
    myMon.value.currentHp = Math.max(1, myMon.value.currentHp - rockDmg);
    hazardNote = ' (dañado por Trampa Rocas)';
  }

  dialogText.value = `¡Retiraste a ${oldName} y entró ${myMon.value.name}${hazardNote}!`;
  turnHistory.value.push(`Turno ${turnNumber.value}: Cambié de ${oldName} a ${myMon.value.name}${hazardNote}.`);
  await sleep(750);

  if (!wasForced) {
    const rivalDecision = await getRivalRagDecision();
    if (rivalDecision.switchIdx !== -1) {
      bringNextRivalPokemon(rivalDecision.switchIdx);
      await sleep(750);
    } else {
      const myFainted = await executeMoveEffect(oppMon.value, myMon.value, rivalDecision.move, false);
      if (myFainted && !battleWinner.value) {
        forceSwitch.value = true;
        activeTab.value = 'pokemon';
        dialogText.value = `¡${myMon.value.name} cayó al entrar! Elige otro Pokémon.`;
      }
    }
  }

  turnNumber.value++;
  if (!forceSwitch.value && !battleWinner.value) {
    dialogText.value = `¿Qué debería hacer ${myMon.value.name}?`;
  }
  busyTurn.value = false;

  if (autoRag.value && !battleWinner.value) {
    await askRagCoach();
  }
}

async function askRagCoach() {
  ragLoading.value = true;
  errorMsg.value = '';
  try {
    const activeHazards = [
      ...playerHazards.value.map((h) => `${h} (en mi campo)`),
      ...rivalHazards.value.map((h) => `${h} (en campo rival)`),
    ];

    const benchList = playerTeam.value
      .filter((p, idx) => idx !== playerActiveIdx.value && p.currentHp > 0)
      .map((p) => `${p.name} (${p.types.join('/')}, ${Math.round((p.currentHp / p.maxHp) * 100)}% HP)`);

    strategy.value = await analyzeBattle({
      my_pokemon: `${myMon.value.name} (${myMon.value.types.join('/')}${myMon.value.burned ? ', Quemado' : ''})`,
      my_hp: myHpPct.value,
      my_bench: benchList,
      available_moves: formatMovesForRag(myMon.value, oppMon.value),
      opponent_pokemon: `${oppMon.value.name} (${oppMon.value.types.join('/')}${oppMon.value.burned ? ', Quemado' : ''})`,
      opponent_hp: oppHpPct.value,
      rival_archetype: currentRivalPreset.value.archetype,
      weather: weather.value,
      field_hazards: activeHazards.length ? activeHazards : ['Ninguno'],
      recent_turns: turnHistory.value.slice(-5),
    });
  } catch (err: any) {
    errorMsg.value = err.message;
  } finally {
    ragLoading.value = false;
  }
}

async function handleSaveBattleToRag() {
  ragLoading.value = true;
  errorMsg.value = '';
  try {
    const res = await learnBattle({
      title: `Combate contra ${currentRivalPreset.value.name}`,
      archetype: currentRivalPreset.value.archetype,
      winner: battleWinner.value === 'player' ? 'Victoria del Jugador' : 'Victoria del Rival',
      key_pokemon: [...playerTeam.value.map((p) => p.name), ...rivalTeam.value.map((p) => p.name)],
      turn_summary: turnHistory.value,
      lesson:
        strategy.value?.justificacion ||
        `Combate contra ${currentRivalPreset.value.name} resuelto en ${turnNumber.value} turnos.`,
    });
    bannerMsg.value = `¡Combate vectorizado y guardado en Qdrant! (ID: ${res.vector_id})`;
  } catch (err: any) {
    errorMsg.value = err.message;
  } finally {
    ragLoading.value = false;
  }
}

async function handleReingest() {
  ragLoading.value = true;
  try {
    const res = await ingestTactics();
    bannerMsg.value = `${res.message} (${res.indexed_patterns} patrones).`;
  } catch (err: any) {
    errorMsg.value = err.message;
  } finally {
    ragLoading.value = false;
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div>
        <h1>PokéRAG Battle Arena</h1>
        <p class="subtitle">
          Rival actual: <strong>{{ currentRivalPreset.name }}</strong> ({{ currentRivalPreset.difficulty }})
        </p>
      </div>
      <div class="topbar-btns">
        <label class="rival-rag-toggle">
          <input v-model="rivalUseRag" type="checkbox" />
          Rival IA usa Qdrant RAG
        </label>
        <button class="btn primary" @click="showTeamBuilder = true">
          Armar Equipo y Elegir Rival IA
        </button>
        <button class="btn secondary" :disabled="ragLoading" @click="handleReingest">
          Re-indexar Qdrant
        </button>
      </div>
    </header>

    <div v-if="bannerMsg" class="alert success">{{ bannerMsg }}</div>
    <div v-if="errorMsg" class="alert error">{{ errorMsg }}</div>

    <TeamBuilder
      v-if="showTeamBuilder"
      :initial-player-team="playerTeam.map((p) => p.name)"
      :initial-rival-preset-id="currentRivalPresetId"
      @start-battle="handleStartCustomBattle"
      @close="showTeamBuilder = false"
    />

    <main class="arena-layout">
      <!-- IZQUIERDA: PANTALLA GRÁFICA DE COMBATE -->
      <section class="battle-console">
        <div :class="['battle-stage', weather === 'Lluvia (Rain)' ? 'rain-bg' : weather.includes('Arena') ? 'sand-bg' : '']">
          <div class="stage-badges">
            <span v-if="rivalUseRag" class="pill rag-badge">Rival: Qdrant RAG</span>
            <span class="pill">Turno {{ turnNumber }}</span>
            <span v-if="weather !== 'Ninguno'" class="pill weather">{{ weather }}</span>
            <span v-if="rivalHazards.length" class="pill hazard">Rocas Rival</span>
            <span v-if="playerHazards.length" class="pill hazard">Rocas Mías</span>
          </div>

          <!-- HUD RIVAL -->
          <div class="hud-box rival-hud">
            <div class="hud-header">
              <strong>{{ oppMon.name }}</strong>
              <span v-if="oppMon.burned" class="status-burn">QUEM</span>
              <span>Nv.100</span>
            </div>
            <div class="type-row">
              <span
                v-for="t in oppMon.types"
                :key="t"
                class="type-tag"
                :style="{ backgroundColor: TYPE_COLORS[t] }"
              >
                {{ t }}
              </span>
            </div>
            <div class="hp-track">
              <div
                class="hp-fill"
                :style="{ width: oppHpPct + '%', backgroundColor: hpBarColor(oppHpPct) }"
              />
            </div>
            <div class="hud-footer">
              <span>{{ oppHpPct }}% HP</span>
              <div class="pokeballs">
                <span
                  v-for="(p, i) in rivalTeam"
                  :key="i"
                  :class="['ball', p.currentHp > 0 ? 'alive' : 'fainted']"
                />
              </div>
            </div>
          </div>

          <!-- SPRITE RIVAL -->
          <div class="sprite-zone rival-zone">
            <div class="platform" />
            <img
              :src="getFrontSprite(oppMon.dexId)"
              :alt="oppMon.name"
              :class="['poke-sprite rival-sprite', rivalAnim, oppMon.currentHp <= 0 ? 'fainted-anim' : '']"
            />
          </div>

          <!-- SPRITE JUGADOR -->
          <div class="sprite-zone player-zone">
            <div class="platform" />
            <img
              :src="getBackSprite(myMon.dexId)"
              :alt="myMon.name"
              :class="['poke-sprite player-sprite', playerAnim, myMon.currentHp <= 0 ? 'fainted-anim' : '']"
              @error="(e) => handleSpriteError(e, myMon.dexId)"
            />
          </div>

          <!-- HUD JUGADOR -->
          <div class="hud-box player-hud">
            <div class="hud-header">
              <strong>{{ myMon.name }}</strong>
              <span v-if="myMon.burned" class="status-burn">QUEM</span>
              <span>Nv.100</span>
            </div>
            <div class="type-row">
              <span
                v-for="t in myMon.types"
                :key="t"
                class="type-tag"
                :style="{ backgroundColor: TYPE_COLORS[t] }"
              >
                {{ t }}
              </span>
            </div>
            <div class="hp-track">
              <div
                class="hp-fill"
                :style="{ width: myHpPct + '%', backgroundColor: hpBarColor(myHpPct) }"
              />
            </div>
            <div class="hud-footer">
              <span>{{ myMon.currentHp }} / {{ myMon.maxHp }} ({{ myHpPct }}%)</span>
              <div class="pokeballs">
                <span
                  v-for="(p, i) in playerTeam"
                  :key="i"
                  :class="['ball', p.currentHp > 0 ? 'alive' : 'fainted']"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="dialog-box">
          <p>{{ dialogText }}</p>
        </div>

        <div v-if="battleWinner" class="victory-panel">
          <h3>{{ battleWinner === 'player' ? '¡Has ganado el combate!' : 'Tu equipo ha sido derrotado' }}</h3>
          <div class="victory-actions">
            <button class="btn primary" :disabled="ragLoading" @click="handleSaveBattleToRag">
              Guardar esta Batalla en Qdrant (Aprender Patrón)
            </button>
            <button class="btn secondary" @click="restartMatch">Revancha</button>
            <button class="btn secondary" @click="showTeamBuilder = true">Cambiar Equipos</button>
          </div>
        </div>

        <div v-else class="controls-wrapper">
          <div class="tab-bar">
            <button
              :class="['tab-btn', activeTab === 'fight' ? 'active' : '']"
              :disabled="forceSwitch"
              @click="activeTab = 'fight'"
            >
              LUCHAR
            </button>
            <button
              :class="['tab-btn', activeTab === 'pokemon' ? 'active' : '']"
              @click="activeTab = 'pokemon'"
            >
              POKÉMON ({{ playerTeam.filter((p) => p.currentHp > 0).length }}/{{ playerTeam.length }})
            </button>
          </div>

          <div v-if="activeTab === 'fight'" class="moves-grid">
            <button
              v-for="move in myMon.moves"
              :key="move.name"
              class="move-btn"
              :disabled="busyTurn"
              :style="{ borderLeft: `6px solid ${TYPE_COLORS[move.type]}` }"
              @click="handlePlayerMove(move)"
            >
              <div class="move-top">
                <strong>{{ move.name }}</strong>
                <span class="move-type" :style="{ backgroundColor: TYPE_COLORS[move.type] }">
                  {{ move.type }}
                </span>
              </div>
              <div class="move-bottom">
                <span>{{ move.category }} {{ move.power > 0 ? `• Pot: ${move.power}` : '' }}</span>
                <span v-if="move.power > 0" class="eff-hint">
                  {{
                    getEffectiveness(move, oppMon) === 0
                      ? 'Inmune (x0)'
                      : getEffectiveness(move, oppMon) > 1
                      ? `Súper eficaz (x${getEffectiveness(move, oppMon)})`
                      : getEffectiveness(move, oppMon) < 1
                      ? 'Poco eficaz'
                      : 'Normal'
                  }}
                </span>
              </div>
            </button>
          </div>

          <div v-else class="party-grid">
            <button
              v-for="(poke, idx) in playerTeam"
              :key="poke.name + idx"
              :class="['party-btn', idx === playerActiveIdx ? 'current' : '']"
              :disabled="busyTurn || idx === playerActiveIdx || poke.currentHp <= 0"
              @click="handleSwitchPokemon(idx)"
            >
              <img :src="getFrontSprite(poke.dexId)" :alt="poke.name" class="mini-sprite" />
              <div class="party-info">
                <strong>{{ poke.name }}</strong>
                <small>{{ poke.types.join(' / ') }}</small>
                <span>HP: {{ poke.currentHp }} / {{ poke.maxHp }}</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- DERECHA: ASISTENTE TÁCTICO RAG -->
      <aside class="card rag-sidebar">
        <div class="rag-header">
          <h2>Estratega IA (RAG)</h2>
          <label class="auto-check">
            <input v-model="autoRag" type="checkbox" />
            Auto-analizar turno
          </label>
        </div>

        <button class="btn primary full" :disabled="ragLoading" @click="askRagCoach">
          {{ ragLoading ? 'Consultando Qdrant + llama3.2:3b...' : 'Analizar Situación Actual con IA' }}
        </button>

        <div v-if="strategy" class="rag-result">
          <div class="badges-row">
            <span class="badge pattern">{{ strategy.patron_detectado }}</span>
            <span :class="['badge risk', strategy.nivel_riesgo.toLowerCase()]">
              Riesgo: {{ strategy.nivel_riesgo }}
            </span>
          </div>

          <div class="advice-box">
            <small>RECOMENDACIÓN ÓPTIMA</small>
            <h3>{{ strategy.jugada_recomendada }}</h3>
            <p><strong>Acción:</strong> {{ strategy.movimiento_o_cambio }}</p>
          </div>

          <div class="rag-section">
            <h4>Por qué funciona</h4>
            <p>{{ strategy.justificacion }}</p>
          </div>

          <div class="rag-section">
            <h4>Predicción del Rival</h4>
            <p>{{ strategy.prediccion_rival }}</p>
          </div>

          <div class="rag-section">
            <h4>Patrones Similares en Qdrant</h4>
            <ul>
              <li v-for="src in strategy.fuentes_rag" :key="src">{{ src }}</li>
            </ul>
          </div>
        </div>

        <div v-else class="rag-placeholder">
          El asistente analizará tu Pokémon activo, <strong>los Pokémon que tienes en banca</strong> y el estilo del equipo rival usando los vectores de Qdrant.
        </div>

        <div class="mini-log">
          <h4>Historial del Combate</h4>
          <ul>
            <li v-for="(entry, i) in [...turnHistory].reverse()" :key="i">{{ entry }}</li>
          </ul>
        </div>
      </aside>
    </main>
  </div>
</template>

<style>
:root {
  font-family: Inter, system-ui, sans-serif;
  background: #0b1120;
  color: #f1f5f9;
}
body {
  margin: 0;
}
.app-shell {
  max-width: 1320px;
  margin: 0 auto;
  padding: 1rem 1.5rem;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  border-bottom: 1px solid #1e293b;
  padding-bottom: 0.85rem;
  margin-bottom: 1rem;
}
.topbar h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #38bdf8;
}
.subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.84rem;
  color: #94a3b8;
}
.topbar-btns {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.rival-rag-toggle {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  background: #1e293b;
  border: 1px solid #334155;
  padding: 0.45rem 0.75rem;
  border-radius: 7px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #93c5fd;
  cursor: pointer;
}
.arena-layout {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 1.25rem;
}
@media (max-width: 980px) {
  .arena-layout {
    grid-template-columns: 1fr;
  }
}
.battle-console {
  background: #1e293b;
  border: 2px solid #334155;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.battle-stage {
  position: relative;
  height: 360px;
  background: linear-gradient(180deg, #38bdf8 0%, #bae6fd 48%, #4ade80 49%, #166534 100%);
  overflow: hidden;
  user-select: none;
}
.battle-stage.rain-bg {
  background: linear-gradient(180deg, #1e3a8a 0%, #475569 48%, #15803d 49%, #052e16 100%);
}
.battle-stage.sand-bg {
  background: linear-gradient(180deg, #b45309 0%, #fde68a 48%, #ca8a04 49%, #713f12 100%);
}
.stage-badges {
  position: absolute;
  top: 10px;
  right: 12px;
  display: flex;
  gap: 6px;
  z-index: 5;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.pill {
  background: rgba(15, 23, 42, 0.8);
  color: #f8fafc;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.pill.rag-badge {
  background: #4f46e5;
  border: 1px solid #818cf8;
}
.pill.weather {
  background: #0284c7;
}
.pill.hazard {
  background: #b45309;
}
.hud-box {
  position: absolute;
  width: 245px;
  background: rgba(15, 23, 42, 0.92);
  border: 2px solid #cbd5e1;
  border-radius: 10px;
  padding: 8px 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  z-index: 4;
}
.rival-hud {
  top: 16px;
  left: 16px;
}
.player-hud {
  bottom: 16px;
  right: 16px;
}
.hud-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.95rem;
}
.status-burn {
  background: #dc2626;
  color: white;
  font-size: 0.65rem;
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 700;
}
.type-row {
  display: flex;
  gap: 4px;
  margin: 4px 0 6px;
}
.type-tag {
  font-size: 0.68rem;
  padding: 1px 6px;
  border-radius: 4px;
  color: white;
  font-weight: 600;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.5);
}
.hp-track {
  width: 100%;
  height: 10px;
  background: #334155;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid #0f172a;
}
.hp-fill {
  height: 100%;
  transition: width 0.4s ease, background-color 0.3s ease;
}
.hud-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 5px;
  font-size: 0.78rem;
  color: #cbd5e1;
}
.pokeballs {
  display: flex;
  gap: 4px;
}
.ball {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid #fff;
}
.ball.alive {
  background: #ef4444;
}
.ball.fainted {
  background: #475569;
  opacity: 0.5;
}
.sprite-zone {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.rival-zone {
  top: 68px;
  right: 52px;
}
.player-zone {
  bottom: 12px;
  left: 42px;
}
.platform {
  position: absolute;
  bottom: 6px;
  width: 165px;
  height: 42px;
  background: rgba(0, 0, 0, 0.28);
  border-radius: 50%;
  z-index: 1;
}
.poke-sprite {
  position: relative;
  z-index: 2;
  image-rendering: pixelated;
  animation: idleFloat 2.2s ease-in-out infinite;
  transition: transform 0.25s ease, opacity 0.4s ease;
}
.rival-sprite {
  width: 145px;
  height: 145px;
}
.player-sprite {
  width: 175px;
  height: 175px;
}
.lunge-right {
  transform: translate(35px, -15px) !important;
}
.lunge-left {
  transform: translate(-35px, 15px) !important;
}
.hit-shake {
  animation: shakeHit 0.35s ease !important;
  filter: brightness(2) sepia(1) hue-rotate(-50deg) saturate(5);
}
.fainted-anim {
  opacity: 0;
  transform: translateY(40px);
}
@keyframes idleFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}
@keyframes shakeHit {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}
.dialog-box {
  background: #0f172a;
  border-top: 3px solid #475569;
  border-bottom: 2px solid #334155;
  padding: 0.85rem 1.1rem;
  min-height: 46px;
  display: flex;
  align-items: center;
}
.dialog-box p {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #f8fafc;
}
.controls-wrapper {
  padding: 0.9rem;
}
.tab-bar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.tab-btn {
  flex: 1;
  padding: 0.55rem;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #0f172a;
  color: #cbd5e1;
  font-weight: 700;
  cursor: pointer;
}
.tab-btn.active {
  background: #0284c7;
  color: white;
  border-color: #38bdf8;
}
.moves-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.65rem;
}
.move-btn {
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 0.65rem 0.8rem;
  color: #f8fafc;
  text-align: left;
  cursor: pointer;
  transition: transform 0.1s ease, background 0.15s ease;
}
.move-btn:hover:not(:disabled) {
  background: #1e293b;
  transform: translateY(-1px);
}
.move-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.move-type {
  font-size: 0.68rem;
  padding: 2px 6px;
  border-radius: 4px;
  color: white;
  font-weight: 700;
}
.move-bottom {
  display: flex;
  justify-content: space-between;
  font-size: 0.76rem;
  color: #94a3b8;
}
.eff-hint {
  color: #38bdf8;
  font-weight: 600;
}
.party-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.6rem;
}
.party-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 0.5rem;
  color: #f8fafc;
  cursor: pointer;
  text-align: left;
}
.party-btn.current {
  border-color: #38bdf8;
}
.party-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.mini-sprite {
  width: 48px;
  height: 48px;
  image-rendering: pixelated;
}
.party-info {
  display: flex;
  flex-direction: column;
  font-size: 0.78rem;
}
.victory-panel {
  padding: 1.25rem;
  text-align: center;
}
.victory-actions {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
  flex-wrap: wrap;
}
.card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 1.1rem;
}
.rag-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}
.rag-header h2 {
  margin: 0;
  font-size: 1.1rem;
}
.auto-check {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  color: #cbd5e1;
  cursor: pointer;
}
.rag-result {
  margin-top: 1rem;
}
.badges-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}
.badge {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
}
.badge.pattern {
  background: #1e3a8a;
  color: #93c5fd;
}
.badge.risk.bajo {
  background: #064e3b;
  color: #6ee7b7;
}
.badge.risk.medio {
  background: #78350f;
  color: #fcd34d;
}
.badge.risk.alto {
  background: #7f1d1d;
  color: #fca5a5;
}
.advice-box {
  background: #0f172a;
  border-left: 4px solid #38bdf8;
  padding: 0.8rem;
  border-radius: 6px;
  margin-bottom: 0.85rem;
}
.advice-box small {
  color: #38bdf8;
  font-weight: 700;
  font-size: 0.7rem;
}
.advice-box h3 {
  margin: 0.25rem 0;
  font-size: 1rem;
}
.advice-box p {
  margin: 0;
  font-size: 0.85rem;
  color: #cbd5e1;
}
.rag-section {
  margin-bottom: 0.75rem;
}
.rag-section h4 {
  margin: 0 0 0.2rem;
  font-size: 0.82rem;
  color: #94a3b8;
}
.rag-section p, .rag-section ul {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.4;
}
.rag-placeholder {
  margin-top: 1rem;
  padding: 1rem;
  background: #0f172a;
  border-radius: 8px;
  font-size: 0.85rem;
  color: #94a3b8;
  line-height: 1.45;
}
.mini-log {
  margin-top: 1rem;
  border-top: 1px solid #334155;
  padding-top: 0.75rem;
}
.mini-log h4 {
  margin: 0 0 0.4rem;
  font-size: 0.82rem;
  color: #94a3b8;
}
.mini-log ul {
  margin: 0;
  padding-left: 1.1rem;
  max-height: 110px;
  overflow-y: auto;
  font-size: 0.78rem;
  color: #cbd5e1;
}
.btn {
  border: none;
  border-radius: 7px;
  padding: 0.55rem 0.9rem;
  font-weight: 600;
  cursor: pointer;
  font-size: 0.85rem;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn.primary {
  background: #0284c7;
  color: white;
}
.btn.secondary {
  background: #334155;
  color: #f1f5f9;
}
.btn.full {
  width: 100%;
  padding: 0.75rem;
}
.alert {
  padding: 0.65rem 1rem;
  border-radius: 6px;
  margin-bottom: 0.85rem;
  font-size: 0.85rem;
}
.alert.success {
  background: #064e3b;
  border: 1px solid #10b981;
  color: #a7f3d0;
}
.alert.error {
  background: #7f1d1d;
  border: 1px solid #ef4444;
  color: #fecaca;
}
</style>