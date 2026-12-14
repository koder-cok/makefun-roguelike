// main.js — boot: seed from ?seed=, build world, wire render + input.
import { makeRng } from './rng.js';
import { rollQuest } from './quest.js';
import { buildWorld } from './world.js';
import { newRun, planIntents, buildChoices } from './combat.js';
import { buildFrame, drawFrame } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const quest = rollQuest(rng);
  const regions = buildWorld(rng, quest);
  const s = newRun(seed, rng, quest, regions);
  s.rng = rng;
  planIntents(s); buildChoices(s);
  return s;
}

if (typeof document !== 'undefined') {
  const params = new URLSearchParams(location.search);
  let state = createGame(params.get('seed') || 'mountain-1');
  if (params.get('shot')) applyShot(state, params.get('shot'));
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  function redraw() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    drawFrame(ctx, buildFrame(state), canvas.width, canvas.height);
    status.textContent = state.log[state.log.length - 1] || '';
  }
  bindInput(() => state, (seed) => { state = createGame(seed); redraw(); }, redraw);
  addEventListener('resize', redraw);
  redraw();
}
