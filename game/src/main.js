// LANTERN TIDE — boot. Normal play, or a staged screenshot scene
// when the page is opened with ?shot=cover|title|victory|defeat.

import { createGame } from './game.js';
import { drawFrame } from './render.js';
import { SHOTS } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261218) || 20261218;

function fitCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}

if (shot && SHOTS[shot]) {
  const run = SHOTS[shot](seed);
  const ui = {
    selectedHand: shot === 'cover' ? 1 : null,
    selectedCard: shot === 'cover' ? run.duel.player.hand[1] : null,
    attackLane: null, hoverHand: null, hoverDraft: null,
    help: false, hint: shot === 'cover' ? 'Choose a lane — A/S/D or click.' : '',
    floaters: [], busy: false,
  };
  fitCanvas();
  addEventListener('resize', fitCanvas);
  // One still frame at a fixed clock: re-captures are byte-identical.
  drawFrame(canvas.getContext('2d'), run, ui, 2.5);
  window.__lanternTide = { run, ui, shot };
} else {
  fitCanvas();
  addEventListener('resize', fitCanvas);
  window.__lanternTide = createGame(canvas, seed);
}
