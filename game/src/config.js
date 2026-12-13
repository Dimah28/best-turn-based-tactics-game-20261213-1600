// Lantern Guard — tuning, palette, map and unit definitions.
// One map, 12 wide by 9 tall. Terrain legend:
//   '.' plains (open ground)   'F' forest (cover: -15% to hit a foe hiding here)
//   'H' hill (high ground: +10% to hit from here)   'E' ember (scorched: -1 HP at phase start)
//   'X' rubble (impassable)
export const COLS = 12;
export const ROWS = 9;
export const TILE = 60;
export const BOARD_X = 24;
export const BOARD_Y = 84;
export const PANEL_X = 768;
export const PANEL_W = 488;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const MAP = [
  '............',
  '..FF....H...',
  '..FF..XX....',
  '......XX..E.',
  '.E........E.',
  '....HH..FF..',
  '....HH..FF..',
  '............',
  '............',
];

export const BASE_HIT = 85;
export const FOREST_COVER = 15;
export const HILL_BONUS = 10;
export const EMBER_DAMAGE = 1;
export const GANG_UP_BONUS = 3;
export const PIERCING_BONUS = 2;
export const MEND_HEAL = 6;

// The battle log keeps this many lines; the panel shows the last six.
export const MAX_LOG_LINES = 60;

// Clickable button rectangles, shared by render.js (draws them) and input.js (hits them).
export const BTN_END_TURN = { x: 1096, y: 16, w: 160, h: 40 };
export const BTN_ABILITY = { x: 784, y: 252, w: 220, h: 36 };
export const BTN_WAIT = { x: 1016, y: 252, w: 120, h: 36 };

export const TERRAIN_TIPS = {
  '.': 'Open ground.',
  F: 'Forest — foes hiding here take −15% to be hit.',
  H: 'High ground — attacks from here gain +10% to hit.',
  E: 'Ember ground — a unit here takes −1 HP at the start of its side’s phase.',
  X: 'Rubble — impassable.',
};

export const PLAYER_CLASSES = {
  knight: {
    name: 'Knight', title: 'Bram the Knight', hp: 24, move: 4, range: 1, dmg: 6,
    color: '#e8b64c', glyph: 'knight',
    ability: { key: 'bulwark', name: 'Bulwark', desc: 'Brace: damage taken is halved until your next turn.' },
  },
  archer: {
    name: 'Archer', title: 'Sable the Archer', hp: 16, move: 4, range: 4, dmg: 5,
    color: '#7ec850', glyph: 'archer',
    ability: { key: 'piercing', name: 'Piercing Shot', desc: 'Arm a shot that ignores forest cover and deals +2 damage.' },
  },
  rogue: {
    name: 'Rogue', title: 'Pip the Rogue', hp: 18, move: 5, range: 1, dmg: 5,
    color: '#b48ce8', glyph: 'rogue',
    ability: { key: 'gangup', name: 'Gang-Up', desc: 'Passive: +3 damage when an ally stands next to the target.' },
  },
  warden: {
    name: 'Warden', title: 'Mira the Warden', hp: 18, move: 3, range: 3, dmg: 4,
    color: '#5ec8d8', glyph: 'warden',
    ability: { key: 'mend', name: 'Mend', desc: 'Heal an adjacent ally for 6 HP.' },
  },
};

export const ENEMY_TYPES = {
  husk: { name: 'Gloom Husk', short: 'Husk', hp: 12, move: 3, range: 1, dmg: 4, color: '#8d7fb8', glyph: 'husk' },
  imp: { name: 'Cinder Imp', short: 'Imp', hp: 10, move: 4, range: 2, dmg: 3, color: '#e87e4c', glyph: 'imp' },
  brute: { name: 'Ashen Brute', short: 'Brute', hp: 26, move: 2, range: 1, dmg: 8, color: '#d84c4c', glyph: 'brute' },
};

// Deploy: players hold the west edge, the Gloom holds the east.
export const PLAYER_DEPLOY = [
  { cls: 'knight', x: 1, y: 3 },
  { cls: 'archer', x: 1, y: 2 },
  { cls: 'rogue', x: 2, y: 6 },
  { cls: 'warden', x: 1, y: 6 },
];
export const ENEMY_DEPLOY = [
  { type: 'husk', x: 8, y: 2 },
  { type: 'husk', x: 8, y: 4 },
  { type: 'husk', x: 7, y: 6 },
  { type: 'imp', x: 8, y: 1 },
  { type: 'imp', x: 8, y: 7 },
  { type: 'brute', x: 9, y: 4 },
];
