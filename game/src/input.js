// Input: mouse + keyboard for the tactics board. Click a lantern to select it,
// click a blue tile to move, click a red-ringed foe to attack, use the ability
// and Wait buttons in the side panel. Tab cycles units, Space ends the turn.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS, CANVAS_W, CANVAS_H, BTN_END_TURN, BTN_ABILITY, BTN_WAIT } from './config.js';
import { reachableTiles, key, manhattan } from './terrain.js';
import { unitAt, living, hasActions } from './units.js';
import { attack, useBulwark, useMend, log } from './combat.js';
import { selectedUnit, endTurn, moveUnit, waitUnit } from './state.js';

function inRect(px, py, b) {
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

export function createInput(canvas, state, onChange) {
  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      px: (e.clientX - r.left) * (CANVAS_W / r.width),
      py: (e.clientY - r.top) * (CANVAS_H / r.height),
    };
  }

  function tileAt(px, py) {
    const x = Math.floor((px - BOARD_X) / TILE);
    const y = Math.floor((py - BOARD_Y) / TILE);
    return { x, y, inBoard: x >= 0 && x < COLS && y >= 0 && y < ROWS };
  }

  function selectNextUnit() {
    const ready = living(state.units).filter((u) => u.side === 'player' && hasActions(u));
    if (ready.length === 0) return;
    const cur = ready.findIndex((u) => u.id === state.selectedId);
    const next = ready[(cur + 1) % ready.length];
    state.selectedId = next.id;
    state.aimTargetId = null;
    onChange();
  }

  function clickAbility(sel) {
    if (sel.acted) return;
    if (sel.ability.key === 'bulwark') {
      useBulwark(state, sel);
    } else if (sel.ability.key === 'piercing') {
      sel.piercing = true;
      state.abilityMode = 'piercing';
      log(state, `${sel.name} nocks a Piercing Shot — cover will not save the target.`);
    } else if (sel.ability.key === 'mend') {
      state.abilityMode = 'mend';
      log(state, `${sel.name} readies Mend — pick an adjacent ally to heal.`);
    } else {
      log(state, `${sel.name}'s ${sel.ability.name} is always on.`);
    }
    onChange();
  }

  function clickTile(t) {
    const sel = selectedUnit(state);
    if (sel === null) {
      const u = unitAt(state.units, t.x, t.y);
      if (u !== null && u.side === 'player' && (!u.moved || !u.acted)) {
        state.selectedId = u.id;
        onChange();
      }
      return;
    }
    if (state.abilityMode === 'mend') {
      const target = unitAt(state.units, t.x, t.y);
      if (target !== null && target.side === 'player' && manhattan(sel.x, sel.y, target.x, target.y) === 1) {
        useMend(state, sel, target);
        state.abilityMode = null;
        state.selectedId = null;
        onChange();
      } else if (target !== null && target.id === sel.id) {
        useMend(state, sel, sel);
        state.abilityMode = null;
        state.selectedId = null;
        onChange();
      }
      return;
    }
    const foe = unitAt(state.units, t.x, t.y);
    if (foe !== null && foe.side === 'enemy' && !sel.acted
      && manhattan(sel.x, sel.y, foe.x, foe.y) <= sel.range) {
      attack(state, sel, foe);
      state.aimTargetId = null;
      state.selectedId = sel.alive ? sel.id : null;
      onChange();
      return;
    }
    const ally = unitAt(state.units, t.x, t.y);
    if (ally !== null && ally.side === 'player' && (!ally.moved || !ally.acted)) {
      state.selectedId = ally.id;
      state.aimTargetId = null;
      onChange();
      return;
    }
    if (!sel.moved) {
      const occupied = new Set(living(state.units).map((u) => key(u.x, u.y)));
      const reach = reachableTiles(state.grid, occupied, sel.x, sel.y, sel.move);
      if (reach.has(key(t.x, t.y))) {
        moveUnit(state, sel, t.x, t.y);
        onChange();
        return;
      }
    }
    state.selectedId = null;
    state.aimTargetId = null;
    onChange();
  }

  function onClick(e) {
    if (state.phase !== 'player') return;
    const { px, py } = toCanvas(e);
    if (inRect(px, py, BTN_END_TURN)) {
      endTurn(state);
      onChange();
      return;
    }
    const sel = selectedUnit(state);
    if (sel !== null && inRect(px, py, BTN_ABILITY)) {
      clickAbility(sel);
      return;
    }
    if (sel !== null && inRect(px, py, BTN_WAIT)) {
      waitUnit(state, sel);
      onChange();
      return;
    }
    const t = tileAt(px, py);
    if (t.inBoard) clickTile(t);
    else {
      state.selectedId = null;
      state.aimTargetId = null;
      onChange();
    }
  }

  function onHover(e) {
    const { px, py } = toCanvas(e);
    const t = tileAt(px, py);
    state.hovered = t.inBoard ? { x: t.x, y: t.y } : null;
    const sel = selectedUnit(state);
    if (sel !== null && !sel.acted && state.abilityMode !== 'mend') {
      const foe = state.hovered === null ? null : unitAt(state.units, state.hovered.x, state.hovered.y);
      state.aimTargetId = foe !== null && foe.side === 'enemy'
        && manhattan(sel.x, sel.y, foe.x, foe.y) <= sel.range ? foe.id : null;
    } else {
      state.aimTargetId = null;
    }
  }

  function onKey(e) {
    if (state.phase !== 'player') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      selectNextUnit();
    } else if (e.key === ' ') {
      e.preventDefault();
      endTurn(state);
      onChange();
    } else if (e.key === 'Escape') {
      state.selectedId = null;
      state.aimTargetId = null;
      state.abilityMode = null;
      onChange();
    } else if (e.key >= '1' && e.key <= '4') {
      const players = living(state.units).filter((u) => u.side === 'player');
      const u = players[Number.parseInt(e.key, 10) - 1];
      if (u !== undefined && (!u.moved || !u.acted)) {
        state.selectedId = u.id;
        state.aimTargetId = null;
        onChange();
      }
    }
  }

  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onHover);
  window.addEventListener('keydown', onKey);
}
