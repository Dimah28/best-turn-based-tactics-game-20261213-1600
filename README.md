# Lantern Guard — Turn-Based Tactics

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dimah28/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dimah28/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game for the [make.fun bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600): four lanterns hold Ember Row against six Gloom on a 12×9 grid that ends — defeat every enemy to win, lose every lantern and the night falls.

## How to play

Open `game/index.html` in a browser (or `node serve.ts`, then http://localhost:8080).

- **Click a lantern** (blue ring) to select it. Blue tiles are where it can move; red rings mark foes it can hit.
- **Click a blue tile** to move, **click a red-ringed foe** to attack. Hover a foe first to preview hit chance and damage.
- **Ability button**: Knight braces (Bulwark — damage halved), Archer arms a Piercing Shot (ignores forest cover, +2 damage), Rogue passively deals +3 when an ally stands next to the target (Gang-Up), Warden heals an adjacent ally for 6 (Mend).
- **Wait** ends a unit's turn. **END TURN** runs the enemy phase.
- Keyboard: `Tab` next unit, `Space` end turn, `Esc` cancel, `1–4` select a lantern.

Positioning matters: hills give +10% to hit, forests give foes −15% to be hit, ember ground burns anyone standing on it, and rubble blocks the way.

## File structure

```
game/
  index.html        1280×720 canvas + HUD
  src/
    config.js       tuning, palette, map, unit definitions
    random.js       seeded RNG (mulberry32)
    terrain.js      grid, terrain, BFS move range, paths
    units.js        the four lanterns + three Gloom types
    combat.js       hit chance, damage, abilities, battle log
    ai.js           enemy phase: hunt the nearest lantern
    state.js        phases, turns, victory / defeat
    render.js       board, silhouettes, overlays, panels
    input.js        mouse + keyboard
    shots.js        staged screenshots (?shot=deploy|combat|ability|victory)
    main.js         boot + shot mode
main.ts             hands game/ + screenshots/ in, writes dossier.json
shots.json          the four staged screenshots and their URLs
```

Vanilla JS + canvas, no libraries, no network. Deterministic: `?shot=<name>&seed=1` always stages the same frame.

## Balance notes

- The demo plan (`shots.js`) wins the map in 7 turns with seed 1; a human who focuses fire, braces the Knight against the Brute and keeps the Warden mending wins sooner.
- The Brute (26 HP, 8 damage) is the wall: it takes the whole team's focus for two turns, or a braced Knight plus Gang-Up hits.
- Ember ground punishes camping: −1 HP at the start of your phase for anyone standing on it.
