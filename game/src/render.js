// Renderer: the whole 1280x720 frame — board, units with distinct silhouettes,
// move/attack overlays, turn order, selected-unit card, shot preview, battle log.
import {
  COLS, ROWS, TILE, BOARD_X, BOARD_Y, PANEL_X, PANEL_W, CANVAS_W, CANVAS_H,
  BTN_END_TURN, BTN_ABILITY, BTN_WAIT, TERRAIN_TIPS,
} from './config.js';
import { terrainAt, isForest, isHill, isEmber, reachableTiles, key, manhattan } from './terrain.js';
import { living, unitAt, hasActions } from './units.js';
import { hitChance, damagePreview } from './combat.js';
import { selectedUnit } from './state.js';

const DARK = '#16181f';
const INK = '#dfe5f2';
const MUTED = '#8a93a8';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width <= maxWidth || line === '') line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** Each class gets its own silhouette, drawn in dark ink on the class-coloured token. */
function drawGlyph(ctx, glyph) {
  ctx.fillStyle = DARK;
  ctx.strokeStyle = DARK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  if (glyph === 'knight') {
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, -7); ctx.lineTo(10, 3); ctx.lineTo(0, 13); ctx.lineTo(-10, 3); ctx.lineTo(-10, -7);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.stroke();
  } else if (glyph === 'archer') {
    ctx.beginPath(); ctx.arc(2, 0, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1.7, -11.4); ctx.lineTo(-1.7, 11.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.closePath(); ctx.fill();
  } else if (glyph === 'rogue') {
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-4, 2); ctx.lineTo(4, 2); ctx.closePath(); ctx.fill();
    ctx.fillRect(-6, 2, 12, 4);
    ctx.beginPath(); ctx.arc(0, 9, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'warden') {
    rr(ctx, -7, -9, 14, 18, 4); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -9, 4, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'husk') {
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, 7, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-4, -3, 2, 0, Math.PI * 2); ctx.arc(4, -3, 2, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'imp') {
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(-9, 10); ctx.lineTo(9, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-11, -14); ctx.moveTo(6, -8); ctx.lineTo(11, -14); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-3.5, -1, 1.8, 0, Math.PI * 2); ctx.arc(3.5, -1, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'brute') {
    ctx.fillRect(-11, -8, 22, 18);
    ctx.beginPath(); ctx.arc(0, -10, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-12, 8, 4, 0, Math.PI * 2); ctx.arc(12, 8, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function hpColor(pct) {
  if (pct > 0.5) return '#58c96b';
  if (pct > 0.25) return '#e8b64c';
  return '#e85c4c';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function tileCenter(x, y) {
    return [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];
  }

  function drawTopBar(state) {
    ctx.fillStyle = '#10141f';
    ctx.fillRect(0, 0, CANVAS_W, 72);
    ctx.fillStyle = '#e8b64c';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LANTERN GUARD', 24, 28);
    ctx.fillStyle = MUTED;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Turn-based tactics — defeat every Gloom before the last lantern falls.', 24, 54);
    const phase = state.phase === 'player' ? 'YOUR PHASE' : state.phase === 'enemy' ? 'ENEMY PHASE' : state.phase.toUpperCase();
    ctx.fillStyle = '#1c2438';
    rr(ctx, 560, 14, 300, 44, 8);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TURN ${state.turn}  •  ${phase}`, 710, 37);
    ctx.textAlign = 'left';
    const b = BTN_END_TURN;
    ctx.fillStyle = state.phase === 'player' ? '#c98a2e' : '#3a4152';
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('END TURN', b.x + b.w / 2, b.y + b.h / 2 + 1);
    ctx.textAlign = 'left';
  }

  function drawTiles(state) {
    ctx.fillStyle = '#1a2030';
    rr(ctx, 16, 76, 736, 556, 10);
    ctx.fill();
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const px = BOARD_X + x * TILE;
        const py = BOARD_Y + y * TILE;
        const t = terrainAt(state.grid, x, y);
        ctx.fillStyle = (x + y) % 2 === 0 ? '#252c40' : '#20263a';
        ctx.fillRect(px, py, TILE, TILE);
        if (t === 'F') {
          ctx.fillStyle = '#1e4632';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#2f6b4a';
          ctx.beginPath();
          ctx.moveTo(px + 14, py + 46); ctx.lineTo(px + 30, py + 16); ctx.lineTo(px + 46, py + 46);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#3f8a5f';
          ctx.beginPath();
          ctx.moveTo(px + 22, py + 38); ctx.lineTo(px + 30, py + 24); ctx.lineTo(px + 38, py + 38);
          ctx.closePath(); ctx.fill();
        } else if (t === 'H') {
          ctx.fillStyle = '#4a3d22';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#8a7134';
          ctx.beginPath();
          ctx.moveTo(px + 8, py + 46); ctx.quadraticCurveTo(px + 30, py + 10, px + 52, py + 46);
          ctx.closePath(); ctx.fill();
        } else if (t === 'E') {
          ctx.fillStyle = '#57291c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#ff9a3d';
          ctx.beginPath(); ctx.arc(px + 20, py + 22, 3, 0, Math.PI * 2); ctx.arc(px + 40, py + 38, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff6b3d';
          ctx.beginPath(); ctx.arc(px + 32, py + 30, 2, 0, Math.PI * 2); ctx.fill();
        } else if (t === 'X') {
          ctx.fillStyle = '#232833';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#3a4152';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 8, py + 8); ctx.lineTo(px + 52, py + 52);
          ctx.moveTo(px + 52, py + 8); ctx.lineTo(px + 8, py + 52);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);
      }
    }
  }

  function drawOverlays(state) {
    const sel = selectedUnit(state);
    if (!sel || state.phase !== 'player') return;
    const occupied = new Set(living(state.units).map((u) => key(u.x, u.y)));
    if (!sel.moved) {
      const reach = reachableTiles(state.grid, occupied, sel.x, sel.y, sel.move);
      ctx.fillStyle = 'rgba(80,140,255,0.32)';
      for (const k of reach) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      }
    }
    if (!sel.acted) {
      for (const foe of living(state.units).filter((u) => u.side === 'enemy')) {
        if (manhattan(sel.x, sel.y, foe.x, foe.y) <= sel.range) {
          const [cx, cy] = tileCenter(foe.x, foe.y);
          ctx.fillStyle = 'rgba(255,80,60,0.18)';
          ctx.fillRect(BOARD_X + foe.x * TILE + 2, BOARD_Y + foe.y * TILE + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = '#ff5a4e';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    if (state.abilityMode === 'mend') {
      for (const ally of living(state.units).filter((u) => u.side === 'player' && u.id !== sel.id)) {
        if (manhattan(sel.x, sel.y, ally.x, ally.y) === 1) {
          const [cx, cy] = tileCenter(ally.x, ally.y);
          ctx.strokeStyle = '#58c96b';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    if (state.hovered !== null) {
      const { x, y } = state.hovered;
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.strokeRect(BOARD_X + x * TILE + 1.5, BOARD_Y + y * TILE + 1.5, TILE - 3, TILE - 3);
      }
    }
    const aim = state.units.find((u) => u.id === state.aimTargetId);
    if (aim) {
      const [ax, ay] = tileCenter(sel.x, sel.y);
      const [bx, by] = tileCenter(aim.x, aim.y);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawUnits(state) {
    const sel = selectedUnit(state);
    const ordered = [...living(state.units)].sort((a, b) => a.y - b.y || a.x - b.x);
    for (const u of ordered) {
      const [cx, cy] = tileCenter(u.x, u.y);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = u.color;
      ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = u.id === state.selectedId ? 4 : 3;
      ctx.strokeStyle = u.id === state.selectedId ? '#ffd76a' : u.side === 'player' ? '#7db4ff' : '#ff6b5e';
      ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      drawGlyph(ctx, u.glyph);
      ctx.restore();
      if (u.braced) {
        ctx.strokeStyle = '#9fd8ff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.stroke();
      }
      const pct = u.hp / u.maxHp;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(cx - 22, cy - 33, 44, 5);
      ctx.fillStyle = hpColor(pct);
      ctx.fillRect(cx - 22, cy - 33, 44 * pct, 5);
      if (u.side === 'player' && state.phase === 'player') {
        const ready = !u.moved || !u.acted;
        ctx.fillStyle = ready ? '#ffd76a' : '#555c6e';
        ctx.beginPath(); ctx.arc(cx + 17, cy - 17, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (sel) {
      const [cx, cy] = tileCenter(sel.x, sel.y);
      ctx.strokeStyle = 'rgba(255,215,106,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawPanel(state) {
    ctx.fillStyle = '#1a2030';
    rr(ctx, PANEL_X, 76, PANEL_W, 556, 10);
    ctx.fill();
    const innerX = PANEL_X + 16;
    const innerW = PANEL_W - 32;
    // Turn order
    ctx.fillStyle = MUTED;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('TURN ORDER', innerX, 96);
    const order = state.units;
    const pitch = Math.min(44, innerW / order.length);
    order.forEach((u, i) => {
      const cx = innerX + 16 + i * pitch;
      const cy = 120;
      ctx.globalAlpha = !u.alive ? 0.35 : (u.side === 'player' && !hasActions(u) && state.phase === 'player' ? 0.45 : 1);
      ctx.fillStyle = u.color;
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = u.id === state.selectedId ? 3 : 2;
      ctx.strokeStyle = u.id === state.selectedId ? '#ffd76a' : u.side === 'player' ? '#7db4ff' : '#ff6b5e';
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = DARK;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(u.short[0], cx, cy + 4.5);
      if (!u.alive) {
        ctx.strokeStyle = '#ff5a4e';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx + 8, cy + 8); ctx.moveTo(cx + 8, cy - 8); ctx.lineTo(cx - 8, cy + 8); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    });
    // Selected unit
    ctx.fillStyle = MUTED;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('SELECTED', innerX, 168);
    const sel = selectedUnit(state);
    if (sel) {
      ctx.fillStyle = INK;
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(sel.name, innerX, 192);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(innerX, 202, 200, 8);
      ctx.fillStyle = hpColor(sel.hp / sel.maxHp);
      ctx.fillRect(innerX, 202, 200 * (sel.hp / sel.maxHp), 8);
      ctx.fillStyle = INK;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(`${sel.hp}/${sel.maxHp} HP`, innerX + 210, 210);
      ctx.fillStyle = MUTED;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(`Move ${sel.move}  •  Range ${sel.range}  •  Damage ${sel.dmg}${sel.braced ? '  •  BRACED' : ''}${sel.piercing ? '  •  PIERCING ARMED' : ''}`, innerX, 232);
      const ab = BTN_ABILITY;
      const acted = sel.acted;
      ctx.fillStyle = acted ? '#3a4152' : '#2e5e8a';
      rr(ctx, ab.x, ab.y, ab.w, ab.h, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Ability: ${sel.ability.name}${state.abilityMode === 'piercing' ? ' — ARMED' : ''}`, ab.x + ab.w / 2, ab.y + ab.h / 2 + 5);
      const wb = BTN_WAIT;
      ctx.fillStyle = '#3a4152';
      rr(ctx, wb.x, wb.y, wb.w, wb.h, 7);
      ctx.fill();
      ctx.fillText('Wait', wb.x + wb.w / 2, wb.y + wb.h / 2 + 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = MUTED;
      ctx.font = '12px system-ui, sans-serif';
      const desc = wrapText(ctx, sel.ability.desc, innerW);
      desc.forEach((line, i) => ctx.fillText(line, innerX, 306 + i * 15));
    } else {
      ctx.fillStyle = MUTED;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('Click one of your lanterns (blue rings) to select it.', innerX, 192);
      ctx.fillText('Blue tiles: where it can move. Red rings: foes it can hit.', innerX, 214);
    }
    // Shot preview
    ctx.fillStyle = MUTED;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('SHOT PREVIEW', innerX, 348);
    ctx.font = '13px system-ui, sans-serif';
    let py = 368;
    if (state.abilityMode === 'mend' && sel) {
      ctx.fillStyle = '#58c96b';
      ctx.fillText('Mend — click a green-ringed ally to heal 6 HP.', innerX, py);
    } else {
      const aim = state.units.find((u) => u.id === state.aimTargetId);
      if (aim && sel && !sel.acted) {
        const { chance, mods } = hitChance(sel, aim, state.grid);
        const { dmg, mods: dmgMods } = damagePreview(sel, aim, state.units);
        ctx.fillStyle = INK;
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.fillText(`${sel.short} → ${aim.name}`, innerX, py);
        py += 20;
        ctx.fillStyle = INK;
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(`Hit ${chance}%  •  Damage ${dmg}`, innerX, py);
        py += 18;
        ctx.fillStyle = MUTED;
        for (const m of [...mods, ...dmgMods]) {
          ctx.fillText(`• ${m}`, innerX, py);
          py += 16;
        }
        ctx.fillStyle = '#ffd76a';
        ctx.fillText('Click the foe to attack.', innerX, py);
      } else if (sel) {
        ctx.fillStyle = MUTED;
        ctx.fillText('Hover a red-ringed foe to preview the shot.', innerX, py);
      } else {
        ctx.fillStyle = MUTED;
        ctx.fillText('No unit selected.', innerX, py);
      }
    }
    // Battle log
    ctx.fillStyle = MUTED;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('BATTLE LOG', innerX, 448);
    ctx.font = '12px system-ui, sans-serif';
    const tail = state.log.slice(-6);
    tail.forEach((line, i) => {
      if (line.startsWith('VICTORY')) ctx.fillStyle = '#ffd76a';
      else if (line.startsWith('MISS')) ctx.fillStyle = '#e8b64c';
      else if (line.includes('falls')) ctx.fillStyle = '#ff9a8a';
      else if (line.startsWith('HIT')) ctx.fillStyle = '#bfe8c0';
      else if (line.startsWith('—')) ctx.fillStyle = MUTED;
      else ctx.fillStyle = '#cfd6e4';
      const short = line.length > 62 ? `${line.slice(0, 59)}…` : line;
      ctx.fillText(short, innerX, 468 + i * 16);
    });
  }

  function drawHints(state) {
    ctx.fillStyle = MUTED;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    let hint = 'Click a lantern to select  •  Click a blue tile to move  •  Click a red-ringed foe to attack  •  Tab next unit  •  Space end turn  •  Esc cancel';
    if (state.hovered !== null) {
      const { x, y } = state.hovered;
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
        const t = terrainAt(state.grid, x, y);
        hint = `Tile (${x}, ${y}) — ${TERRAIN_TIPS[t]}`;
      }
    }
    ctx.fillText(hint, CANVAS_W / 2, 662);
    ctx.fillText('Lantern Guard — a turn-based tactics game. Defeat all six Gloom to win.', CANVAS_W / 2, 688);
    ctx.textAlign = 'left';
  }

  function drawEndOverlay(state) {
    if (state.phase !== 'victory' && state.phase !== 'defeat') return;
    ctx.fillStyle = 'rgba(5,7,12,0.62)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const win = state.phase === 'victory';
    ctx.fillStyle = '#1a2030';
    rr(ctx, 340, 250, 600, 210, 14);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = win ? '#e8b64c' : '#d84c4c';
    rr(ctx, 340, 250, 600, 210, 14);
    ctx.stroke();
    ctx.fillStyle = win ? '#ffd76a' : '#ff8a7a';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(win ? 'VICTORY' : 'DEFEAT', 640, 320);
    ctx.fillStyle = INK;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(
      win ? `Every ember is out. The lanterns hold — won in ${state.turn} turns.` : 'The lanterns fall dark. The Gloom takes Ember Row.',
      640, 360,
    );
    ctx.fillStyle = MUTED;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Refresh the page to play again.', 640, 400);
    ctx.textAlign = 'left';
  }

  function draw(state, screen) {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#141824');
    grad.addColorStop(1, '#0d1017');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawTopBar(state);
    drawTiles(state);
    drawOverlays(state);
    drawUnits(state);
    drawPanel(state);
    drawHints(state);
    drawEndOverlay(state);
  }

  return { draw };
}
