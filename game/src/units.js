// Units: the four lanterns (player) and the Gloom (enemy). A unit is one plain
// object; combat, AI and the renderer all read the same fields.
import { PLAYER_CLASSES, ENEMY_TYPES, PLAYER_DEPLOY, ENEMY_DEPLOY } from './config.js';

export function makePlayerUnit(deploy, index) {
  const def = PLAYER_CLASSES[deploy.cls];
  return {
    id: `p${index + 1}`,
    side: 'player',
    cls: deploy.cls,
    name: def.title,
    short: def.name,
    x: deploy.x,
    y: deploy.y,
    hp: def.hp,
    maxHp: def.hp,
    move: def.move,
    range: def.range,
    dmg: def.dmg,
    color: def.color,
    glyph: def.glyph,
    ability: def.ability,
    moved: false,
    acted: false,
    braced: false,
    piercing: false,
    alive: true,
  };
}

export function makeEnemyUnit(deploy, num) {
  const def = ENEMY_TYPES[deploy.type];
  return {
    id: `e${deploy.type}${num}`,
    side: 'enemy',
    cls: deploy.type,
    name: `${def.name} ${num}`,
    short: def.short,
    x: deploy.x,
    y: deploy.y,
    hp: def.hp,
    maxHp: def.hp,
    move: def.move,
    range: def.range,
    dmg: def.dmg,
    color: def.color,
    glyph: def.glyph,
    ability: null,
    moved: false,
    acted: false,
    braced: false,
    piercing: false,
    alive: true,
  };
}

export function createPlayerUnits() {
  return PLAYER_DEPLOY.map((deploy, index) => makePlayerUnit(deploy, index));
}

export function createEnemyUnits() {
  const counts = {};
  return ENEMY_DEPLOY.map((deploy) => {
    counts[deploy.type] = (counts[deploy.type] || 0) + 1;
    return makeEnemyUnit(deploy, counts[deploy.type]);
  });
}

export function living(units) {
  return units.filter((u) => u.alive);
}

/** A unit can still do something this turn: it has its move, its action, or both. */
export function hasActions(unit) {
  return unit.alive && (!unit.moved || !unit.acted);
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function adjacentUnits(units, x, y) {
  return units.filter((u) => u.alive && Math.abs(u.x - x) + Math.abs(u.y - y) === 1);
}
