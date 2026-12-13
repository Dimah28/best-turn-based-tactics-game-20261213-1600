// The 12x9 board: terrain lookup, movement (BFS) and attack range (Manhattan).
import { COLS, ROWS, MAP } from './config.js';

export function parseMap() {
  return MAP.map((row) => row.split(''));
}

export function inBounds(x, y) {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

export function terrainAt(grid, x, y) {
  return inBounds(x, y) ? grid[y][x] : 'X';
}

export function isPassable(grid, x, y) {
  return terrainAt(grid, x, y) !== 'X';
}

export function isForest(grid, x, y) {
  return terrainAt(grid, x, y) === 'F';
}

export function isHill(grid, x, y) {
  return terrainAt(grid, x, y) === 'H';
}

export function isEmber(grid, x, y) {
  return terrainAt(grid, x, y) === 'E';
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function key(x, y) {
  return `${x},${y}`;
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Every tile a unit can reach within `movePts` steps, avoiding rubble and tiles
 * occupied by another unit. The start tile itself is not in the set.
 */
export function reachableTiles(grid, occupied, sx, sy, movePts) {
  const seen = new Map();
  const queue = [[sx, sy, 0]];
  seen.set(key(sx, sy), 0);
  const out = new Set();
  while (queue.length > 0) {
    const [x, y, d] = queue.shift();
    if (d > 0) out.add(key(x, y));
    if (d === movePts) continue;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!isPassable(grid, nx, ny)) continue;
      const k = key(nx, ny);
      if (occupied.has(k) || seen.has(k)) continue;
      seen.set(k, d + 1);
      queue.push([nx, ny, d + 1]);
    }
  }
  return out;
}

/**
 * Shortest path (BFS) from (sx, sy) to the nearest tile within `range` of
 * (tx, ty), in at most `movePts` steps. When no firing tile can be reached
 * this turn, the path instead ends on the reachable tile closest to the
 * target, so a slow unit still advances instead of standing still.
 * Returns the steps (excluding the start) or null when the unit cannot move
 * any closer.
 */
export function pathToward(grid, occupied, sx, sy, movePts, tx, ty, range) {
  const prev = new Map();
  const start = key(sx, sy);
  prev.set(start, null);
  const queue = [[sx, sy, 0]];
  let goal = null;
  let best = null;
  let bestDist = manhattan(sx, sy, tx, ty);
  while (queue.length > 0) {
    const [x, y, d] = queue.shift();
    const dist = manhattan(x, y, tx, ty);
    if (d > 0 && dist < bestDist) {
      bestDist = dist;
      best = key(x, y);
    }
    if (d > 0 && dist <= range) {
      goal = key(x, y);
      break;
    }
    if (d === movePts) continue;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!isPassable(grid, nx, ny)) continue;
      const k = key(nx, ny);
      if (occupied.has(k) || prev.has(k)) continue;
      prev.set(k, key(x, y));
      queue.push([nx, ny, d + 1]);
    }
  }
  const dest = goal ?? best;
  if (dest === null) return null;
  const path = [];
  let cur = dest;
  while (cur !== start) {
    const [x, y] = cur.split(',').map(Number);
    path.unshift([x, y]);
    cur = prev.get(cur);
  }
  return path;
}
