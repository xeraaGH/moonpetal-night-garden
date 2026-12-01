// Boot and the one loop: input is read as it happens, the renderer paints every frame, and
// the day only moves when the player ends it. ?shot=cover|plant|harvest|moon stages one
// screenshot scene instead of starting a fresh garden, paints it twice and sets
// window.__shotReady for the screenshot driver.
import { createGame } from './state.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

if (shot) {
  const staged = stageShot(shot);
  const game = staged.game;
  window.__game = game;
  if (staged.mouse) renderer.setMouse(staged.mouse.x, staged.mouse.y);
  announce(`Moonpetal screenshot: ${shot}.`);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  let game = createGame();
  window.__game = game;
  createInput(canvas, game, renderer, () => {
    game = createGame();
    window.__game = game;
    announce('A new season. Pick a seed, plant it, water it.');
  });
  announce('Moonpetal, a night garden. Pick a seed, plant it, water it. Enter ends the day.');
  function frame() {
    requestAnimationFrame(frame);
    renderer.draw(game);
  }
  requestAnimationFrame(frame);
}
