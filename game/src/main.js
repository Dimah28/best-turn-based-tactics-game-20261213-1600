// Boot: ?shot=deploy|combat|ability|victory (with &seed=N) stages that scene
// and sets window.__shotReady for a screenshot; otherwise the live game runs.
import { createRandom } from './random.js';
import { createState } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, state, () => {
    if (state.phase === 'victory') status.textContent = 'Victory — every Gloom is defeated.';
    else if (state.phase === 'defeat') status.textContent = 'Defeat — the lanterns fall dark.';
    else status.textContent = `Turn ${state.turn}. Your phase.`;
  });
  status.textContent = 'Lantern Guard. Click a lantern to select it.';
  let lastPhase = state.phase;
  function frame() {
    requestAnimationFrame(frame);
    if (state.phase !== lastPhase) {
      lastPhase = state.phase;
      if (state.phase === 'victory') status.textContent = 'Victory — every Gloom is defeated.';
      else if (state.phase === 'defeat') status.textContent = 'Defeat — the lanterns fall dark.';
    }
    renderer.draw(state, state.phase === 'victory' || state.phase === 'defeat' ? 'over' : 'play');
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
