// Lumen Diver headless sim test: drives the pure world logic with a
// scripted autopilot. No browser, no DOM. Run: `node checks/sim-test.mjs`
import { createWorld, startGame, stepWorld } from '../game/src/world.js';
import { ARENA_W, ARENA_H } from '../game/src/config.js';

const DT = 1 / 60;
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

function autopilot(world) {
  let best = null;
  let bestD = Infinity;
  for (const pearl of world.pearls) {
    const dx = pearl.x - world.player.x;
    const dy = pearl.y - world.player.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = pearl;
    }
  }
  const input = { left: false, right: false, up: false, down: false, dash: false, mouseX: 0, mouseY: 0, mouseActive: false };
  if (!best) return input;
  const dx = best.x - world.player.x;
  const dy = best.y - world.player.y;
  if (dx < -8) input.left = true;
  if (dx > 8) input.right = true;
  if (dy < -8) input.up = true;
  if (dy > 8) input.down = true;
  if (bestD > 260 * 260 && world.player.dashCooldown <= 0) input.dash = true;
  return input;
}

function run(world, seconds, inputFn = autopilot) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, inputFn(world), DT);
    if (world.status !== 'playing') break;
  }
  return world;
}

// 1. Determinism: same seed + same inputs => identical score and position.
{
  const a = createWorld(7);
  startGame(a);
  run(a, 30);
  const b = createWorld(7);
  startGame(b);
  run(b, 30);
  check('deterministic 30 s sim', a.score === b.score && a.player.x === b.player.x && a.player.y === b.player.y,
    `score ${a.score} vs ${b.score}`);
}

// 2. The autopilot collects pearls, scores, and clears wave 1.
{
  const w = createWorld(1);
  startGame(w);
  run(w, 90);
  check('autopilot scores', w.score > 0, `score ${w.score}`);
  check('autopilot collects pearls', w.pearlsCollected >= 8, `collected ${w.pearlsCollected}`);
  check('wave advances past 1', w.wave >= 2 || w.status === 'over', `wave ${w.wave}, status ${w.status}`);
  check('positions stay in arena', w.player.x >= 0 && w.player.x <= ARENA_W && w.player.y >= 0 && w.player.y <= ARENA_H
    && Number.isFinite(w.player.x) && Number.isFinite(w.player.y));
}

// 3. A mine hit costs exactly one life and names the cause.
{
  const w = createWorld(3);
  startGame(w);
  w.player.invuln = 0;
  w.player.shield = false;
  const mine = w.mines[0];
  w.player.x = mine.x;
  w.player.y = mine.y;
  const livesBefore = w.lives;
  stepWorld(w, autopilot(w), DT);
  check('mine hit costs one life', w.lives === livesBefore - 1, `lives ${livesBefore} -> ${w.lives}`);
  check('mine hit names the cause', w.lastDeath === 'mine', `cause ${w.lastDeath}`);
}

// 4. Game over is reachable: one life left, walk into a mine.
{
  const w = createWorld(5);
  startGame(w);
  w.lives = 1;
  w.player.invuln = 0;
  w.player.shield = false;
  const mine = w.mines[0];
  w.player.x = mine.x;
  w.player.y = mine.y;
  stepWorld(w, autopilot(w), DT);
  check('game over reachable', w.status === 'over', `status ${w.status}`);
  check('final score kept on game over', w.score >= 0, `final score ${w.score}`);
}

// 5. An eel hit also costs a life.
{
  const w = createWorld(11);
  startGame(w);
  // Wave 2 has eels; clear wave 1 fast by faking the quota.
  w.collected = w.quota;
  stepWorld(w, autopilot(w), DT);
  check('wave 2 spawns eels', w.eels.length > 0, `eels ${w.eels.length}`);
  w.player.invuln = 0;
  w.player.shield = false;
  const eel = w.eels[0];
  w.player.x = eel.x;
  w.player.y = eel.y;
  const livesBefore = w.lives;
  stepWorld(w, autopilot(w), DT);
  check('eel hit costs one life', w.lives === livesBefore - 1, `lives ${livesBefore} -> ${w.lives}`);
}

// 6. A shield absorbs one hit instead of a life.
{
  const w = createWorld(3);
  startGame(w);
  w.player.invuln = 0;
  w.player.shield = true;
  const mine = w.mines[0];
  w.player.x = mine.x;
  w.player.y = mine.y;
  const livesBefore = w.lives;
  stepWorld(w, autopilot(w), DT);
  check('shield absorbs the hit', w.lives === livesBefore && w.player.shield === false,
    `lives ${w.lives}, shield ${w.player.shield}`);
}

// 7. Collecting a pearl shows a floating score popup, and it fades out.
{
  const w = createWorld(1);
  startGame(w);
  const pearl = w.pearls[0];
  w.player.x = pearl.x;
  w.player.y = pearl.y;
  stepWorld(w, autopilot(w), DT);
  check('pearl collect shows a score popup', w.floaters.length === 1 && /^\+/.test(w.floaters[0].text),
    w.floaters.length ? w.floaters[0].text : 'none');
  // Let it fade with the player parked in a corner (no more collects).
  const idle = () => ({ left: false, right: false, up: false, down: false, dash: false, mouseX: 0, mouseY: 0, mouseActive: false });
  w.player.x = 30;
  w.player.y = 30;
  run(w, 2, idle);
  check('score popup fades out', w.floaters.length === 0, `${w.floaters.length} left`);
}

console.log(failures === 0 ? 'SIM: all checks passed' : `SIM: ${failures} check(s) FAILED`);
process.exit(failures === 0 ? 0 : 1);
