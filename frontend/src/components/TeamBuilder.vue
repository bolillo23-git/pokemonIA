<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  AI_TEAM_PRESETS,
  POKEMON_ROSTER,
  TYPE_COLORS,
  getFrontSprite,
  type PokemonTemplate,
  type PokemonType,
} from '../data/pokemonRoster';

const props = defineProps<{
  initialPlayerTeam: string[];
  initialRivalPresetId: string;
}>();

const emit = defineEmits<{
  (e: 'start-battle', payload: { playerNames: string[]; rivalPresetId: string }): void;
  (e: 'close'): void;
}>();

const myTeamNames = ref<string[]>([...props.initialPlayerTeam]);
const selectedPresetId = ref<string>(props.initialRivalPresetId);
const typeFilter = ref<string>('Todos');
const inspectedMon = ref<PokemonTemplate>(POKEMON_ROSTER[0]);

const allTypes: PokemonType[] = [
  'Fuego', 'Agua', 'Planta', 'Eléctrico', 'Tierra', 'Volador',
  'Dragón', 'Acero', 'Hielo', 'Lucha', 'Fantasma', 'Siniestro', 'Roca', 'Bicho',
];

const filteredRoster = computed(() => {
  if (typeFilter.value === 'Todos') return POKEMON_ROSTER;
  return POKEMON_ROSTER.filter((p) => p.types.includes(typeFilter.value as PokemonType));
});

const myTeamObjects = computed(() =>
  myTeamNames.value
    .map((name) => POKEMON_ROSTER.find((p) => p.name === name))
    .filter((p): p is PokemonTemplate => Boolean(p))
);

function togglePokemon(mon: PokemonTemplate) {
  inspectedMon.value = mon;
  const idx = myTeamNames.value.indexOf(mon.name);
  if (idx !== -1) {
    myTeamNames.value.splice(idx, 1);
  } else if (myTeamNames.value.length < 6) {
    myTeamNames.value.push(mon.name);
  }
}

function removeSlot(index: number) {
  myTeamNames.value.splice(index, 1);
}

function promoteToLead(index: number) {
  if (index <= 0) return;
  const [chosen] = myTeamNames.value.splice(index, 1);
  myTeamNames.value.unshift(chosen);
}

function fillRandomTeam() {
  const shuffled = [...POKEMON_ROSTER].sort(() => Math.random() - 0.5);
  myTeamNames.value = shuffled.slice(0, 4).map((p) => p.name);
}

function confirmAndBattle() {
  if (myTeamNames.value.length === 0) return;
  emit('start-battle', {
    playerNames: [...myTeamNames.value],
    rivalPresetId: selectedPresetId.value,
  });
}
</script>

<template>
  <div class="builder-overlay">
    <div class="builder-modal">
      <header class="builder-header">
        <div>
          <h2>Constructor de Equipo y Selección de Rival IA</h2>
          <p>Arma tu escuadrón (1 a 6 Pokémon) y elige contra qué estrategia de la IA combatir</p>
        </div>
        <button class="close-btn" @click="emit('close')">✕</button>
      </header>

      <div class="builder-body">
        <!-- COLUMNA IZQUIERDA: POKÉDEX TÁCTICA -->
        <section class="pokedex-pane">
          <div class="filter-bar">
            <button
              :class="['filter-chip', typeFilter === 'Todos' ? 'active' : '']"
              @click="typeFilter = 'Todos'"
            >
              Todos ({{ POKEMON_ROSTER.length }})
            </button>
            <button
              v-for="t in allTypes"
              :key="t"
              :class="['filter-chip', typeFilter === t ? 'active' : '']"
              :style="typeFilter === t ? { backgroundColor: TYPE_COLORS[t], borderColor: TYPE_COLORS[t] } : {}"
              @click="typeFilter = t"
            >
              {{ t }}
            </button>
          </div>

          <div class="roster-grid">
            <div
              v-for="mon in filteredRoster"
              :key="mon.dexId"
              :class="['dex-card', myTeamNames.includes(mon.name) ? 'selected' : '']"
              @click="togglePokemon(mon)"
              @mouseenter="inspectedMon = mon"
            >
              <span v-if="myTeamNames.includes(mon.name)" class="slot-badge">
                #{{ myTeamNames.indexOf(mon.name) + 1 }}
              </span>
              <img :src="getFrontSprite(mon.dexId)" :alt="mon.name" />
              <strong>{{ mon.name }}</strong>
              <small class="role-label">{{ mon.role }}</small>
              <div class="mini-types">
                <span
                  v-for="t in mon.types"
                  :key="t"
                  :style="{ backgroundColor: TYPE_COLORS[t] }"
                >
                  {{ t }}
                </span>
              </div>
            </div>
          </div>

          <!-- INSPECTOR DE MOVIMIENTOS -->
          <div class="move-inspector">
            <div class="inspector-title">
              <strong>Movimientos de {{ inspectedMon.name }}</strong>
              <span v-if="inspectedMon.ability" class="ability-pill">
                Habilidad: {{ inspectedMon.ability }}
              </span>
            </div>
            <div class="inspector-moves">
              <div v-for="m in inspectedMon.moves" :key="m.name" class="insp-move">
                <span class="dot" :style="{ backgroundColor: TYPE_COLORS[m.type] }" />
                <strong>{{ m.name }}</strong>
                <small>{{ m.type }} • {{ m.description }}</small>
              </div>
            </div>
          </div>
        </section>

        <!-- COLUMNA DERECHA: TU EQUIPO + EQUIPO DE LA IA -->
        <section class="selection-pane">
          <div class="box-section">
            <div class="section-top">
              <h3>Tu Equipo ({{ myTeamNames.length }}/6)</h3>
              <button class="btn-small" @click="fillRandomTeam">Equipo Aleatorio</button>
            </div>
            <p class="hint">El Pokémon #1 entra primero al combate. Haz clic en "Líder" para cambiar el orden.</p>

            <div class="my-slots">
              <div v-for="(mon, idx) in myTeamObjects" :key="mon.name" class="slot-row">
                <img :src="getFrontSprite(mon.dexId)" :alt="mon.name" />
                <div class="slot-meta">
                  <strong>
                    {{ idx === 0 ? '★ ' : '' }}{{ mon.name }}
                  </strong>
                  <small>{{ mon.types.join(' / ') }} • Vel: {{ mon.spe }}</small>
                </div>
                <div class="slot-actions">
                  <button v-if="idx > 0" class="btn-tiny" @click="promoteToLead(idx)">Líder</button>
                  <button class="btn-tiny danger" @click="removeSlot(idx)">Quitar</button>
                </div>
              </div>

              <div v-if="myTeamObjects.length === 0" class="empty-slots">
                Selecciona al menos 1 Pokémon del catálogo de la izquierda.
              </div>
            </div>
          </div>

          <div class="box-section">
            <h3>Equipo del Rival (IA)</h3>
            <div class="ai-presets">
              <div
                v-for="preset in AI_TEAM_PRESETS"
                :key="preset.id"
                :class="['preset-card', selectedPresetId === preset.id ? 'active' : '']"
                @click="selectedPresetId = preset.id"
              >
                <div class="preset-head">
                  <strong>{{ preset.name }}</strong>
                  <span class="diff-tag">{{ preset.difficulty }}</span>
                </div>
                <p>{{ preset.description }}</p>
                <div v-if="preset.pokemonNames.length" class="preset-sprites">
                  <span v-for="pName in preset.pokemonNames" :key="pName" class="mini-chip">
                    {{ pName }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            class="start-battle-btn"
            :disabled="myTeamNames.length === 0"
            @click="confirmAndBattle"
          >
            ¡Iniciar Combate ({{ myTeamNames.length }} vs 4)!
          </button>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.builder-overlay {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 50;
  padding: 1rem;
}
.builder-modal {
  background: #0f172a;
  border: 2px solid #334155;
  border-radius: 14px;
  width: 100%;
  max-width: 1220px;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.builder-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.4rem;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}
.builder-header h2 {
  margin: 0;
  font-size: 1.25rem;
  color: #38bdf8;
}
.builder-header p {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: #94a3b8;
}
.close-btn {
  background: #334155;
  border: none;
  color: #f8fafc;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
}
.builder-body {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 1.2rem;
  padding: 1.2rem;
  overflow-y: auto;
}
@media (max-width: 960px) {
  .builder-body {
    grid-template-columns: 1fr;
  }
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.85rem;
}
.filter-chip {
  background: #1e293b;
  border: 1px solid #334155;
  color: #cbd5e1;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.74rem;
  cursor: pointer;
}
.filter-chip.active {
  background: #0284c7;
  color: white;
  border-color: #38bdf8;
  font-weight: 700;
}
.roster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 0.6rem;
  max-height: 340px;
  overflow-y: auto;
  padding-right: 4px;
}
.dex-card {
  position: relative;
  background: #1e293b;
  border: 2px solid #334155;
  border-radius: 10px;
  padding: 0.55rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.15s ease;
}
.dex-card:hover {
  transform: translateY(-2px);
  border-color: #64748b;
}
.dex-card.selected {
  border-color: #38bdf8;
  background: #172554;
}
.slot-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  background: #38bdf8;
  color: #0f172a;
  font-weight: 800;
  font-size: 0.7rem;
  padding: 1px 6px;
  border-radius: 999px;
}
.dex-card img {
  width: 68px;
  height: 68px;
  image-rendering: pixelated;
}
.dex-card strong {
  font-size: 0.85rem;
}
.role-label {
  font-size: 0.68rem;
  color: #94a3b8;
  margin-bottom: 4px;
}
.mini-types {
  display: flex;
  gap: 3px;
}
.mini-types span {
  font-size: 0.62rem;
  padding: 1px 5px;
  border-radius: 4px;
  color: white;
  font-weight: 600;
}
.move-inspector {
  margin-top: 0.9rem;
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 10px;
  padding: 0.75rem;
}
.inspector-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 0.85rem;
}
.ability-pill {
  background: #0f172a;
  color: #38bdf8;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
}
.inspector-moves {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.45rem;
}
.insp-move {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #0f172a;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  font-size: 0.76rem;
}
.insp-move small {
  color: #94a3b8;
  display: block;
}
.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}
.selection-pane {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.box-section {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 10px;
  padding: 0.85rem;
}
.section-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-top h3, .box-section h3 {
  margin: 0;
  font-size: 0.98rem;
}
.hint {
  margin: 0.25rem 0 0.6rem;
  font-size: 0.75rem;
  color: #94a3b8;
}
.btn-small {
  background: #334155;
  color: #f8fafc;
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.65rem;
  font-size: 0.75rem;
  cursor: pointer;
}
.my-slots {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.slot-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: #0f172a;
  padding: 0.35rem 0.6rem;
  border-radius: 8px;
  border: 1px solid #334155;
}
.slot-row img {
  width: 40px;
  height: 40px;
  image-rendering: pixelated;
}
.slot-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  font-size: 0.8rem;
}
.slot-meta small {
  color: #94a3b8;
  font-size: 0.72rem;
}
.slot-actions {
  display: flex;
  gap: 0.35rem;
}
.btn-tiny {
  background: #1e293b;
  border: 1px solid #475569;
  color: #e2e8f0;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 0.7rem;
  cursor: pointer;
}
.btn-tiny.danger {
  color: #fca5a5;
  border-color: #7f1d1d;
}
.empty-slots {
  text-align: center;
  padding: 1rem;
  color: #94a3b8;
  font-size: 0.8rem;
}
.ai-presets {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.55rem;
  max-height: 220px;
  overflow-y: auto;
}
.preset-card {
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 0.55rem 0.75rem;
  cursor: pointer;
}
.preset-card.active {
  border-color: #38bdf8;
  background: #172554;
}
.preset-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.84rem;
}
.diff-tag {
  background: #334155;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 0.68rem;
}
.preset-card p {
  margin: 0.25rem 0 0.4rem;
  font-size: 0.74rem;
  color: #94a3b8;
}
.preset-sprites {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.mini-chip {
  background: #1e293b;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.68rem;
  color: #cbd5e1;
}
.start-battle-btn {
  background: #0284c7;
  color: white;
  border: none;
  border-radius: 9px;
  padding: 0.8rem;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
}
.start-battle-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>