// Enemy AI: every Gloom unit hunts the nearest lantern. If a lantern is in
// range it attacks; otherwise it walks the shortest path into firing range and
// attacks from there. Same rules as the player, same seeded rolls.
import { manhattan, pathToward, key } from './terrain.js';
import { living } from './units.js';
import { attack, log } from './combat.js';

export function takeEnemyPhase(state) {
  log(state, `— Enemy phase, turn ${state.turn} —`);
  for (const enemy of living(state.units).filter((u) => u.side === 'enemy')) {
    if (!enemy.alive) continue;
    takeEnemyTurn(state, enemy);
    if (state.phase === 'victory' || state.phase === 'defeat') break;
  }
}

function takeEnemyTurn(state, enemy) {
  const players = living(state.units).filter((u) => u.side === 'player');
  if (players.length === 0) return;
  let target = players[0];
  let best = Infinity;
  for (const p of players) {
    const d = manhattan(enemy.x, enemy.y, p.x, p.y);
    if (d < best) {
      best = d;
      target = p;
    }
  }
  if (best <= enemy.range) {
    // Several lanterns in reach: hit the weakest one first.
    const inRange = players
      .filter((p) => manhattan(enemy.x, enemy.y, p.x, p.y) <= enemy.range)
      .sort((a, b) => a.hp - b.hp);
    attack(state, enemy, inRange[0]);
    return;
  }
  const occupied = new Set(
    living(state.units).filter((u) => u.id !== enemy.id).map((u) => key(u.x, u.y)),
  );
  const path = pathToward(state.grid, occupied, enemy.x, enemy.y, enemy.move, target.x, target.y, enemy.range);
  if (path !== null && path.length > 0) {
    const [nx, ny] = path[path.length - 1];
    enemy.x = nx;
    enemy.y = ny;
    log(state, `${enemy.name} stalks to (${nx}, ${ny}).`);
    if (manhattan(enemy.x, enemy.y, target.x, target.y) <= enemy.range) {
      attack(state, enemy, target);
    }
  } else {
    log(state, `${enemy.name} cannot reach a lantern this turn.`);
  }
}
