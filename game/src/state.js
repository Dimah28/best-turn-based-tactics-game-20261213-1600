// Game state: phases (player / enemy / victory / defeat), turn counter, the
// combat log, selection, and the end-of-turn resolution that runs the enemy AI.
import { parseMap, isEmber } from './terrain.js';
import { createPlayerUnits, createEnemyUnits, living } from './units.js';
import { takeEnemyPhase } from './ai.js';
import { log } from './combat.js';

export function createState(rng) {
  const state = {
    rng,
    grid: parseMap(),
    units: [...createPlayerUnits(), ...createEnemyUnits()],
    turn: 1,
    phase: 'player',
    log: [],
    selectedId: null,
    hovered: null,
    aimTargetId: null,
    abilityMode: null,
    winner: null,
  };
  log(state, 'The lanterns are lit. Defeat every Gloom to win the night.');
  return state;
}

export function selectedUnit(state) {
  return state.units.find((u) => u.id === state.selectedId) || null;
}

/** Player units that can still move or act this turn. */
export function unitsWithActions(state) {
  return living(state.units).filter((u) => u.side === 'player' && (!u.moved || !u.acted));
}

/** Victory when every enemy falls; defeat when every lantern falls. */
export function checkEnd(state) {
  if (state.phase === 'victory' || state.phase === 'defeat') return true;
  const players = living(state.units).filter((u) => u.side === 'player');
  const enemies = living(state.units).filter((u) => u.side === 'enemy');
  if (enemies.length === 0) {
    state.phase = 'victory';
    state.winner = 'player';
    log(state, `VICTORY — every ember is out. The lanterns hold. (${state.turn} turns)`);
    return true;
  }
  if (players.length === 0) {
    state.phase = 'defeat';
    state.winner = 'enemy';
    log(state, 'DEFEAT — the lanterns fall dark.');
    return true;
  }
  return false;
}

/** Ember ground burns any unit standing on it at the start of its side's phase. */
export function applyEmber(state, side) {
  for (const u of living(state.units).filter((x) => x.side === side)) {
    if (!isEmber(state.grid, u.x, u.y)) continue;
    u.hp -= 1;
    log(state, `${u.name} is scorched by the ember ground (−1 HP).`);
    if (u.hp <= 0) {
      u.hp = 0;
      u.alive = false;
      log(state, `${u.name} falls to the embers.`);
    }
  }
}

export function moveUnit(state, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.moved = true;
  log(state, `${unit.name} moves to (${x}, ${y}).`);
}

export function waitUnit(state, unit) {
  unit.moved = true;
  unit.acted = true;
  state.selectedId = null;
  log(state, `${unit.name} holds position.`);
}

/** End the player's turn: enemy phase runs, then turn advances and actions refresh. */
export function endTurn(state) {
  if (state.phase !== 'player') return;
  state.selectedId = null;
  state.aimTargetId = null;
  state.abilityMode = null;
  state.phase = 'enemy';
  applyEmber(state, 'enemy');
  takeEnemyPhase(state);
  if (checkEnd(state)) return;
  state.turn += 1;
  state.phase = 'player';
  for (const u of living(state.units).filter((x) => x.side === 'player')) {
    u.moved = false;
    u.acted = false;
    u.braced = false;
  }
  applyEmber(state, 'player');
  checkEnd(state);
  if (state.phase === 'player') log(state, `— Turn ${state.turn}: your move —`);
}
