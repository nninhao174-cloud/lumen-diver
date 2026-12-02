// Lumen Diver — boot, fixed-step loop, screens and HUD.
// The game is a complete arcade game: title, help, play, pause, game over.
import { ARENA_W, ARENA_H, START_LIVES } from './config.js';
import { createWorld, startGame, stepWorld } from './world.js';
import { createInput, clearDash } from './input.js';
import { renderWorld } from './render.js';
import { stageShot } from './shots.js';

const DT = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA_W;
canvas.height = ARENA_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const world = createWorld(seed);
const input = createInput(canvas);

const el = (id) => document.getElementById(id);
const hudWave = el('hud-wave');
const hudScore = el('hud-score');
const hudCombo = el('hud-combo');
const hudLives = el('hud-lives');
const banner = el('banner');
const panelTitle = el('panel-title');
const panelHelp = el('panel-help');
const panelPause = el('panel-pause');
const panelOver = el('panel-over');
const overScore = el('over-score');
const overStats = el('over-stats');
const overDeath = el('over-death');
const bestScoreEl = el('best-score');

let bestScore = 0;
let lastBanner = '';
let shotFrozen = false; // ?shot= scenes are staged frames: render, do not advance.

function showOnly(panel) {
  for (const p of [panelTitle, panelHelp, panelPause, panelOver]) {
    p.hidden = p !== panel;
  }
}

function hearts(lives) {
  let s = '';
  for (let i = 0; i < START_LIVES; i++) {
    s += i < lives ? '♥' : '♡';
  }
  return s;
}

function updateHud() {
  hudWave.textContent = `WAVE ${world.wave}`;
  hudScore.textContent = `${world.score}`;
  hudCombo.textContent = world.combo > 1 ? `COMBO ×${world.combo}` : '';
  hudLives.textContent = hearts(world.lives);
  const quotaText = `PEARLS ${world.collected}/${world.quota}`;
  el('hud-quota').textContent = world.status === 'playing' || world.status === 'paused' ? quotaText : '';
  if (world.banner && world.bannerTimer > 0) {
    banner.textContent = world.banner;
    banner.hidden = false;
    lastBanner = world.banner;
  } else if (lastBanner) {
    banner.hidden = true;
    lastBanner = '';
  }
  // The footer line sits on the canvas bottom edge: show it only on the
  // title screen, so it never crosses the wave-progress bar mid-game.
  el('foot').style.display = world.status === 'title' ? 'block' : 'none';
  // Effect badges under the lives.
  const effects = [];
  if (world.player.shield) effects.push('SHIELD');
  if (world.player.magnet > 0) effects.push(`MAGNET ${Math.ceil(world.player.magnet)}s`);
  if (world.player.slow > 0) effects.push(`SLOW ${Math.ceil(world.player.slow)}s`);
  el('hud-effects').textContent = effects.join('  ·  ');
}

function toTitle() {
  world.status = 'title';
  world.banner = '';
  world.bannerTimer = 0;
  bestScoreEl.textContent = bestScore > 0 ? `BEST ${bestScore}` : '';
  showOnly(panelTitle);
}

function toOver() {
  bestScore = Math.max(bestScore, world.score);
  overScore.textContent = `${world.score}`;
  overStats.textContent = `Waves cleared: ${world.wavesCleared}  ·  Pearls: ${world.pearlsCollected}  ·  Best combo: ×${world.bestCombo}`;
  overDeath.textContent = world.lastDeath === 'mine'
    ? 'Taken out by an ink mine.'
    : world.lastDeath === 'eel'
      ? 'Caught by an eel.'
      : 'The reef got the better of you.';
  showOnly(panelOver);
}

function start() {
  startGame(world);
  showOnly(null);
}

el('btn-start').addEventListener('click', start);
el('btn-help').addEventListener('click', () => showOnly(panelHelp));
el('btn-help-back').addEventListener('click', () => showOnly(panelTitle));
el('btn-resume').addEventListener('click', () => {
  world.status = 'playing';
  showOnly(null);
});
el('btn-restart').addEventListener('click', start);
el('btn-quit').addEventListener('click', toTitle);
el('btn-over-restart').addEventListener('click', start);
el('btn-over-title').addEventListener('click', toTitle);

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (world.status === 'playing') {
      world.status = 'paused';
      showOnly(panelPause);
    } else if (world.status === 'paused') {
      world.status = 'playing';
      showOnly(null);
    }
  }
  if (e.code === 'KeyR') {
    if (world.status === 'playing' || world.status === 'over' || world.status === 'paused') start();
  }
  if (e.code === 'Enter') {
    if (world.status === 'title' || world.status === 'over') start();
  }
});

// Fixed-step loop: the world advances in exact 1/60 s steps.
let last = performance.now();
let acc = 0;
let wasOver = false;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (world.status === 'playing' && !shotFrozen) {
    acc += elapsed;
    let guard = 0;
    while (acc >= DT && guard < 5) {
      stepWorld(world, input, DT);
      clearDash(input);
      acc -= DT;
      guard++;
    }
    if (guard >= 5) acc = 0;
    if (world.status === 'over' && !wasOver) {
      wasOver = true;
      toOver();
    }
  }
  if (world.status === 'playing' || world.status === 'paused' || world.status === 'over') {
    wasOver = world.status === 'over';
  }
  renderWorld(ctx, world);
  updateHud();
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(world, shot);
  shotFrozen = true;
  if (world.status === 'over') {
    toOver();
    wasOver = true;
  } else if (world.status === 'title') {
    showOnly(panelTitle);
  } else {
    showOnly(null);
  }
  renderWorld(ctx, world);
  updateHud();
  window.__shotReady = true;
  // Keep rendering so the staged frame stays painted for the screenshot.
  requestAnimationFrame(frame);
} else {
  toTitle();
  renderWorld(ctx, world);
  updateHud();
  requestAnimationFrame(frame);
}
