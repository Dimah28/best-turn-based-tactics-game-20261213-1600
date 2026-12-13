// Combat: hit chance, damage, abilities and the battle log. Every shot is a
// seeded roll, and the log always says WHY a shot missed, in plain words.
import { BASE_HIT, FOREST_COVER, HILL_BONUS, GANG_UP_BONUS, PIERCING_BONUS, MEND_HEAL } from './config.js';
import { isForest, isHill } from './terrain.js';

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

/** Hit chance for `att` shooting `def`: 85% base, +10% from a hill, −15% into forest cover. */
export function hitChance(att, def, grid) {
  let chance = BASE_HIT;
  const mods = [];
  if (isHill(grid, att.x, att.y)) {
    chance += HILL_BONUS;
    mods.push(`high ground +${HILL_BONUS}%`);
  }
  if (!att.piercing && isForest(grid, def.x, def.y)) {
    chance -= FOREST_COVER;
    mods.push(`forest cover −${FOREST_COVER}%`);
  }
  if (att.piercing) mods.push('Piercing Shot ignores cover');
  chance = Math.max(5, Math.min(100, chance));
  return { chance, mods };
}

/** Damage for `att` hitting `def`: base, Rogue gang-up, Piercing Shot, Bulwark. */
export function damagePreview(att, def, units) {
  let dmg = att.dmg;
  const mods = [];
  if (att.cls === 'rogue') {
    const allyBeside = units.some(
      (u) => u.alive && u.side === 'player' && u.id !== att.id
        && Math.abs(u.x - def.x) + Math.abs(u.y - def.y) === 1,
    );
    if (allyBeside) {
      dmg += GANG_UP_BONUS;
      mods.push(`Gang-Up +${GANG_UP_BONUS} (ally beside target)`);
    }
  }
  if (att.piercing) {
    dmg += PIERCING_BONUS;
    mods.push(`Piercing Shot +${PIERCING_BONUS}`);
  }
  if (def.braced) {
    dmg = Math.max(1, Math.floor(dmg / 2));
    mods.push('Bulwark halves damage');
  }
  return { dmg, mods };
}

function missReason(att, def, grid, roll, chance) {
  if (!att.piercing && isForest(grid, def.x, def.y)) {
    return `${att.name} fires into the trees — ${def.name} is screened by forest (cover −${FOREST_COVER}%, roll ${roll} vs ${chance}%)`;
  }
  if (isHill(grid, def.x, def.y)) {
    return `${att.name} shoots uphill and wide — ${def.name} holds the high ground (roll ${roll} vs ${chance}%)`;
  }
  return `${att.name} misses ${def.name} (roll ${roll} vs ${chance}%)`;
}

/** One attack: roll, apply damage, write the outcome to the log. */
export function attack(state, att, def) {
  const { chance, mods } = hitChance(att, def, state.grid);
  const roll = state.rng.roll100();
  const hit = roll <= chance;
  let dmg = 0;
  if (hit) {
    const preview = damagePreview(att, def, state.units);
    dmg = preview.dmg;
    def.hp -= dmg;
    if (def.hp <= 0) {
      def.hp = 0;
      def.alive = false;
    }
  }
  att.acted = true;
  att.piercing = false;
  if (hit) {
    const extra = mods.length > 0 ? ` (${mods.join(', ')})` : '';
    log(state, `HIT — ${att.name} strikes ${def.name} for ${dmg} (roll ${roll} vs ${chance}%)${extra}`);
    if (!def.alive) log(state, `${def.name} falls.`);
  } else {
    log(state, `MISS — ${missReason(att, def, state.grid, roll, chance)}`);
  }
  return { hit, dmg, roll, chance };
}

/** Knight's Bulwark: brace, halving damage taken until your next turn. */
export function useBulwark(state, unit) {
  unit.braced = true;
  unit.acted = true;
  log(state, `${unit.name} braces — Bulwark: damage taken halved until next turn.`);
}

/** Warden's Mend: heal an adjacent ally for 6 HP. Already-full allies are not healed. */
export function useMend(state, unit, target) {
  if (target.hp >= target.maxHp) {
    log(state, `${target.name} is already at full health — Mend not spent.`);
    return;
  }
  const healed = Math.min(MEND_HEAL, target.maxHp - target.hp);
  target.hp += healed;
  unit.acted = true;
  log(state, `${unit.name} mends ${target.name} for ${healed} HP.`);
}
