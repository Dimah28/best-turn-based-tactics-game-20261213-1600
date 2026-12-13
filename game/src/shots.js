// Staged screenshots behind ?shot=deploy|combat|ability|victory (with &seed=N).
// Every scene plays the REAL rules forward from a fresh state with a scripted
// demo plan — move toward the nearest foe, focus the weakest enemy in range,
// mend the wounded, brace against the Brute — so each frame is what a short
// game really looks like, and the same seed always gives the same frame.
import { createState, endTurn, checkEnd, moveUnit } from './state.js';
import { living } from './units.js';
import { manhattan, pathToward, key, isForest } from './terrain.js';
import { attack, useBulwark, useMend, log } from './combat.js';

function nearestEnemy(state, unit) {
  let target = null;
  let best = Infinity;
  for (const foe of living(state.units).filter((u) => u.side === 'enemy')) {
    const d = manhattan(unit.x, unit.y, foe.x, foe.y);
    if (d < best) {
      best = d;
      target = foe;
    }
  }
  return target;
}

function weakestInRange(state, unit) {
  const foes = living(state.units)
    .filter((u) => u.side === 'enemy' && manhattan(unit.x, unit.y, u.x, u.y) <= unit.range)
    .sort((a, b) => a.hp - b.hp);
  return foes[0] || null;
}

function demoUnit(state, unit) {
  if (!unit.alive) return;
  const enemies = living(state.units).filter((u) => u.side === 'enemy');
  if (enemies.length === 0) return;

  // The Warden's job is keeping the line alive: walk to the most wounded
  // lantern and mend them before shooting anything.
  if (unit.cls === 'warden') {
    const wounded = living(state.units)
      .filter((u) => u.side === 'player' && u.id !== unit.id && u.hp < u.maxHp)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (wounded.length > 0) {
      const ally = wounded[0];
      if (manhattan(unit.x, unit.y, ally.x, ally.y) === 1) {
        if (!unit.acted) useMend(state, unit, ally);
      } else if (!unit.moved) {
        const occupied = new Set(living(state.units).filter((u) => u.id !== unit.id).map((u) => key(u.x, u.y)));
        const path = pathToward(state.grid, occupied, unit.x, unit.y, unit.move, ally.x, ally.y, 1);
        if (path !== null && path.length > 0) {
          const [nx, ny] = path[path.length - 1];
          moveUnit(state, unit, nx, ny);
        }
        if (manhattan(unit.x, unit.y, ally.x, ally.y) === 1 && !unit.acted) useMend(state, unit, ally);
      }
    }
  }

  // The Knight braces instead of swinging when the Brute is beside him and
  // he is already hurting — Bulwark halves what the Brute deals back.
  const bruteBeside = enemies.some((e) => e.cls === 'brute' && manhattan(unit.x, unit.y, e.x, e.y) === 1);
  if (unit.cls === 'knight' && bruteBeside && unit.hp <= 16 && !unit.acted) {
    useBulwark(state, unit);
    return;
  }

  let target = weakestInRange(state, unit);
  if (target === null && !unit.moved) {
    const foe = nearestEnemy(state, unit);
    if (foe !== null) {
      const occupied = new Set(living(state.units).filter((u) => u.id !== unit.id).map((u) => key(u.x, u.y)));
      const path = pathToward(state.grid, occupied, unit.x, unit.y, unit.move, foe.x, foe.y, unit.range);
      if (path !== null && path.length > 0) {
        const [nx, ny] = path[path.length - 1];
        moveUnit(state, unit, nx, ny);
      }
    }
    target = weakestInRange(state, unit);
  }
  if (target !== null && !unit.acted) {
    if (unit.cls === 'archer' && isForest(state.grid, target.x, target.y)) unit.piercing = true;
    attack(state, unit, target);
  }
}

/** One full round: every lantern acts, then the enemy phase resolves. */
function demoTurn(state) {
  for (const unit of living(state.units).filter((u) => u.side === 'player')) {
    demoUnit(state, unit);
    if (checkEnd(state)) return;
  }
  if (state.phase === 'player') endTurn(state);
}

export function stageShot(name, state) {
  if (name === 'deploy') {
    state.selectedId = 'p1';
    return { screen: 'play' };
  }
  if (name === 'victory') {
    let guard = 0;
    while (state.phase === 'player' && guard < 40) {
      demoTurn(state);
      guard += 1;
    }
    return { screen: state.phase === 'victory' ? 'over' : 'play' };
  }
  demoTurn(state);
  if (state.phase === 'player') demoTurn(state);
  // The ability scene plays one round further than combat, so the two frames
  // show different board states instead of the same turn twice.
  if (name === 'ability' && state.phase === 'player') demoTurn(state);
  if (state.phase !== 'player') return { screen: 'over' };

  if (name === 'ability') {
    const archer = state.units.find((u) => u.id === 'p2' && u.alive);
    if (archer !== undefined && !archer.acted) {
      const foes = living(state.units)
        .filter((u) => u.side === 'enemy' && manhattan(archer.x, archer.y, u.x, u.y) <= archer.range)
        .sort((a, b) => (isForest(state.grid, b.x, b.y) ? 1 : 0) - (isForest(state.grid, a.x, a.y) ? 1 : 0));
      if (foes.length > 0) {
        archer.piercing = true;
        state.selectedId = archer.id;
        state.aimTargetId = foes[0].id;
        state.abilityMode = 'piercing';
        log(state, 'Sable nocks a Piercing Shot — cover will not save the target.');
        return { screen: 'play' };
      }
    }
    const warden = state.units.find((u) => u.id === 'p4' && u.alive);
    if (warden !== undefined && !warden.acted) {
      const wounded = living(state.units)
        .filter((u) => u.side === 'player' && u.hp < u.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      if (wounded.length > 0) {
        state.selectedId = warden.id;
        state.abilityMode = 'mend';
        log(state, 'Mira readies Mend — pick an adjacent ally to heal.');
        return { screen: 'play' };
      }
    }
    const knight = state.units.find((u) => u.id === 'p1' && u.alive);
    if (knight !== undefined && !knight.acted) {
      state.selectedId = knight.id;
      useBulwark(state, knight);
      return { screen: 'play' };
    }
    return { screen: 'play' };
  }

  // combat: prefer a melee lantern (Knight, Rogue) so the frame shows the move
  // overlay and a close-quarters fight; fall back to any lantern in range.
  const combatOrder = ['p1', 'p3', 'p2', 'p4'];
  const ordered = living(state.units)
    .filter((u) => u.side === 'player')
    .sort((a, b) => combatOrder.indexOf(a.id) - combatOrder.indexOf(b.id));
  for (const unit of ordered) {
    const foe = weakestInRange(state, unit);
    if (foe !== null && !unit.acted) {
      state.selectedId = unit.id;
      state.aimTargetId = foe.id;
      return { screen: 'play' };
    }
  }
  const unit = living(state.units).find((u) => u.side === 'player');
  if (unit !== undefined) {
    const foe = nearestEnemy(state, unit);
    if (foe !== null && !unit.moved) {
      const occupied = new Set(living(state.units).filter((u) => u.id !== unit.id).map((u) => key(u.x, u.y)));
      const path = pathToward(state.grid, occupied, unit.x, unit.y, unit.move, foe.x, foe.y, unit.range);
      if (path !== null && path.length > 0) {
        const [nx, ny] = path[path.length - 1];
        moveUnit(state, unit, nx, ny);
      }
    }
    state.selectedId = unit.id;
    const inRange = weakestInRange(state, unit);
    if (inRange !== null) state.aimTargetId = inRange.id;
  }
  return { screen: 'play' };
}
