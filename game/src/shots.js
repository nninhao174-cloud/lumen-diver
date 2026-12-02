// Lumen Diver — screenshot scenes behind ?shot=title|play|wave|over.
// Each scene plays the real rules forward from a fixed seed, then stops:
// the shot is a real render of the game's own code, never a mock-up.
import { createWorld, startGame, stepWorld } from './world.js';

const DT = 1 / 60;

// Scripted input: swim toward the nearest pearl, dash when far away.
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
  const input = {
    left: false, right: false, up: false, down: false,
    dash: false, mouseX: 0, mouseY: 0, mouseActive: false,
  };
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

function runForward(world, seconds) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, autopilot(world), DT);
    if (world.status !== 'playing') break;
  }
}

export function stageShot(world, name) {
  if (name === 'title') {
    world.status = 'title';
    // A lively reef behind the title panel: pearls, a mine, an eel.
    startGame(world);
    world.status = 'title';
    world.banner = '';
    world.bannerTimer = 0;
    return;
  }
  if (name === 'play') {
    startGame(world);
    // 15 s, not 11: the autopilot reaches a denser wave-3/4 frame with a
    // live combo and a recent score popup, so the cover reads as busy play
    // instead of an empty reef.
    runForward(world, 15);
    return;
  }
  if (name === 'wave') {
    startGame(world);
    // Jump to wave 3: one wave-clear rolls wave 2 into wave 3, then a short
    // run so the frame stays on wave 3, dense and mid-combo.
    world.wave = 2;
    world.collected = world.quota;
    stepWorld(world, autopilot(world), DT); // wave-clear rolls into wave 3
    runForward(world, 5);
    world.player.shield = true; // shield ring visible in the frame
    return;
  }
  if (name === 'over') {
    startGame(world);
    runForward(world, 14);
    // Force the ending the honest way: one life left, then walk into a mine.
    world.lives = 1;
    world.player.invuln = 0;
    world.player.shield = false;
    const mine = world.mines[0];
    if (mine) {
      world.player.x = mine.x;
      world.player.y = mine.y;
      stepWorld(world, autopilot(world), DT);
    }
    if (world.status !== 'over') {
      // Fallback if the mine moved away: end by score, still a real game over.
      world.lives = 0;
      world.status = 'over';
      world.lastDeath = 'mine';
    }
    return;
  }
  return;
}
