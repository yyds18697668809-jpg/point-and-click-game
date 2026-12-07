// Wick & Tide — the boot and the loop. One requestAnimationFrame,
// one update, one paint. The game runs at the canvas's own size and
// scales the 1280x720 view to fit the window, so a screenshot at
// 1280x720 is exactly what a player sees.

import { VIEW_W, VIEW_H, FLOOR_Y, WALK_SPEED } from './config.js';
import { newGame } from './world.js';
import { render } from './render.js';
import { attachInput, arriveAtDestination } from './input.js';
import { newParticles, updateParticles } from './particles.js';
import { ensureAudio, startSea, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const game = newGame(seed);
game.particles = newParticles(seed);
game.audioMuted = false;
// A debug handle for playtesting (read-only from the console): the
// entry never uses it, and it changes nothing about the game.
window.__game = game;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

const input = attachInput(canvas, game, {
  startGame() {
    game.screen = 'play';
    game.startedAt = performance.now();
    game.pip.x = 640;
    ensureAudio();
    startSea();
    sfx.click();
    statusEl.textContent = 'The keeper’s cottage. Find oil, matches, and a clean lens — and relight the lamp.';
  },
  restart() {
    const fresh = newGame(seed);
    fresh.particles = game.particles;
    Object.keys(game).forEach((k) => delete game[k]);
    Object.assign(game, fresh);
    game.screen = 'play';
    game.startedAt = performance.now();
    sfx.click();
  },
});

// A staged screenshot (?shot=...) is built by the real rules, then
// the page reports itself ready for capture.
let shotReadyWhen = null;
if (shotName) {
  shotReadyWhen = stageShot(game, shotName);
  window.__shotReady = false;
}

let last = performance.now();
let stepAccum = 0;

function update(dt) {
  updateParticles(game.particles, dt);

  // Pip walks: ease toward his target, then do the pending thing.
  const p = game.pip;
  if (p.targetX !== null && p.targetX !== undefined) {
    const dx = p.targetX - p.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      p.x = p.targetX;
      p.targetX = null;
      p.walking = false;
      arriveAtDestination(game);
    } else {
      p.x += Math.sign(dx) * step;
      p.facing = Math.sign(dx);
      p.walking = true;
      stepAccum += dt;
      if (stepAccum > 0.34) {
        stepAccum = 0;
        sfx.step();
      }
    }
  } else {
    p.walking = false;
  }

  // The victory panel waits for the last line to clear.
  if (game.screen === 'won-pending' && !game.dialogueLine && game.dialogue.length === 0) {
    game.screen = 'won';
    game.wonShownAt = performance.now();
    sfx.win();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, game);
  if (shotReadyWhen && !window.__shotReady && shotReadyWhen(game)) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
