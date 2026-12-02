// Lumen Diver — Canvas 2D drawing. One clear job: paint the world state.
// All art is drawn in code (circles, arcs, gradients); no images, no network.
import { ARENA_W, ARENA_H, COLOURS } from './config.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  g.addColorStop(0, COLOURS.waterTop);
  g.addColorStop(1, COLOURS.waterBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  // Light rays from the surface, bright enough to read at small size.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#bfe9ff';
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 190 + Math.sin(world.time * 0.3 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 46, 0);
    ctx.lineTo(x + 110, ARENA_H);
    ctx.lineTo(x - 20, ARENA_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Reef silhouettes along the floor.
  for (const reef of world.reef) {
    ctx.fillStyle = reef.hue === 0 ? COLOURS.reef : reef.hue === 1 ? COLOURS.reefLight : '#0d4a38';
    ctx.beginPath();
    ctx.moveTo(reef.x - reef.w / 2, ARENA_H);
    ctx.quadraticCurveTo(reef.x, ARENA_H - reef.h * 2, reef.x + reef.w / 2, ARENA_H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a7a5c';
    ctx.beginPath();
    ctx.arc(reef.x - reef.w / 4, ARENA_H - reef.h * 0.9, 4, 0, Math.PI * 2);
    ctx.arc(reef.x + reef.w / 5, ARENA_H - reef.h * 0.7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ink clouds: dark slow patches.
  for (const c of world.clouds) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = COLOURS.cloud;
    circle(ctx, c.x, c.y, c.r);
    ctx.globalAlpha = 0.35;
    circle(ctx, c.x - c.r * 0.4, c.y + c.r * 0.2, c.r * 0.6);
    circle(ctx, c.x + c.r * 0.45, c.y - c.r * 0.15, c.r * 0.55);
    ctx.restore();
  }
}

function drawPearl(ctx, pearl) {
  const bob = Math.sin(pearl.phase) * 2;
  const y = pearl.y + bob;
  const isRisk = pearl.kind === 'risk';
  ctx.save();
  // Wide glow so pearls read as glowing orbs, not grey bubbles.
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = isRisk ? COLOURS.riskPearl : COLOURS.pearl;
  circle(ctx, pearl.x, y, pearl.r + 10);
  ctx.globalAlpha = 1;
  ctx.fillStyle = isRisk ? COLOURS.riskPearl : COLOURS.pearl;
  circle(ctx, pearl.x, y, pearl.r);
  ctx.fillStyle = COLOURS.pearlCore;
  circle(ctx, pearl.x - 2, y - 2, pearl.r * 0.45);
  // Sparkle cross: the pearl's signature, distinct from plain bubbles.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  const s = pearl.r + 5;
  ctx.beginPath();
  ctx.moveTo(pearl.x - s, y);
  ctx.lineTo(pearl.x - pearl.r - 1, y);
  ctx.moveTo(pearl.x + pearl.r + 1, y);
  ctx.lineTo(pearl.x + s, y);
  ctx.moveTo(pearl.x, y - s);
  ctx.lineTo(pearl.x, y - pearl.r - 1);
  ctx.moveTo(pearl.x, y + pearl.r + 1);
  ctx.lineTo(pearl.x, y + s);
  ctx.stroke();
  if (isRisk) {
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pearl.x, y, pearl.r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMine(ctx, mine) {
  const pulse = 1 + Math.sin(mine.pulse) * 0.12;
  ctx.save();
  ctx.translate(mine.x, mine.y);
  // Faint danger ring: the mine reads as danger even shrunk to a thumbnail.
  ctx.globalAlpha = 0.3 + Math.sin(mine.pulse) * 0.1;
  ctx.strokeStyle = COLOURS.mine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, mine.r * 2.0 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLOURS.mine;
  // Spikes.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + mine.pulse * 0.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.r * 0.7, Math.sin(a) * mine.r * 0.7);
    ctx.lineTo(Math.cos(a) * mine.r * 1.5 * pulse, Math.sin(a) * mine.r * 1.5 * pulse);
    ctx.lineTo(Math.cos(a + 0.35) * mine.r * 0.7, Math.sin(a + 0.35) * mine.r * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.mineCore;
  circle(ctx, 0, 0, mine.r * 0.8);
  ctx.fillStyle = '#ff9d9d';
  circle(ctx, -3, -3, 3);
  ctx.restore();
}

function drawEel(ctx, eel) {
  ctx.save();
  // Segmented body: head + two trailing segments from the trail, so the eel
  // reads as a snake at a glance instead of a purple blob like a power-up.
  const segs = [
    { x: eel.x, y: eel.y, r: eel.r },
    { x: eel.trail.length > 5 ? eel.trail[eel.trail.length - 6].x : eel.x, y: eel.trail.length > 5 ? eel.trail[eel.trail.length - 6].y : eel.y, r: eel.r * 0.78 },
    { x: eel.trail.length > 11 ? eel.trail[eel.trail.length - 12].x : eel.x, y: eel.trail.length > 11 ? eel.trail[eel.trail.length - 12].y : eel.y, r: eel.r * 0.55 },
  ];
  for (const s of segs.slice(1)) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = COLOURS.eelBelly;
    circle(ctx, s.x, s.y, s.r);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLOURS.eel;
  circle(ctx, eel.x, eel.y, eel.r);
  ctx.fillStyle = COLOURS.eelBelly;
  circle(ctx, eel.x + Math.cos(eel.angle) * 6, eel.y + Math.sin(eel.angle) * 6, eel.r * 0.55);
  // Eyes look where it swims, bigger than before.
  ctx.fillStyle = '#ffffff';
  const ex = Math.cos(eel.angle);
  const ey = Math.sin(eel.angle);
  circle(ctx, eel.x + ex * 7 - ey * 5, eel.y + ey * 7 + ex * 5, 3.4);
  circle(ctx, eel.x + ex * 7 + ey * 5, eel.y + ey * 7 - ex * 5, 3.4);
  ctx.fillStyle = '#1a0533';
  circle(ctx, eel.x + ex * 8 - ey * 5, eel.y + ey * 8 + ex * 5, 1.7);
  circle(ctx, eel.x + ex * 8 + ey * 5, eel.y + ey * 8 - ex * 5, 1.7);
  ctx.restore();
}

function drawPowerup(ctx, up) {
  const bob = Math.sin(up.phase) * 3;
  const y = up.y + bob;
  const color = up.kind === 'shield' ? COLOURS.shield : up.kind === 'magnet' ? COLOURS.magnet : COLOURS.slow;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = color;
  circle(ctx, up.x, y, 22);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  circle(ctx, up.x, y, 15);
  ctx.fillStyle = '#04141f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(up.kind === 'shield' ? 'S' : up.kind === 'magnet' ? 'M' : 'Z', up.x, y + 0.5);
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0 && world.status === 'playing') {
    ctx.save();
    ctx.globalAlpha = 0.45;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  // Lamp glow: a soft halo so the diver is findable in one glance, even
  // shrunk to a contact-sheet thumbnail.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  glow.addColorStop(0, 'rgba(126,240,212,0.28)');
  glow.addColorStop(1, 'rgba(126,240,212,0)');
  ctx.fillStyle = glow;
  circle(ctx, 0, 0, 58);
  // Fins trail behind the facing direction.
  ctx.fillStyle = COLOURS.playerSuit;
  ctx.beginPath();
  ctx.moveTo(-p.face * 15, -7);
  ctx.lineTo(-p.face * 32, -15);
  ctx.lineTo(-p.face * 30, 0);
  ctx.lineTo(-p.face * 32, 15);
  ctx.lineTo(-p.face * 15, 7);
  ctx.closePath();
  ctx.fill();
  // Body, bigger than before.
  ctx.fillStyle = COLOURS.playerSuit;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Helmet lamp: bright dome facing forward.
  ctx.fillStyle = COLOURS.player;
  circle(ctx, p.face * 10, -2, 10);
  ctx.fillStyle = '#ffffff';
  circle(ctx, p.face * 13, -5, 4);
  // Air tank.
  ctx.fillStyle = '#c9d6de';
  ctx.fillRect(-17, -16, 15, 6);
  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = COLOURS.shield;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0 && world.status === 'playing') {
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    circle(ctx, pt.x, pt.y, pt.size);
    ctx.restore();
  }
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function renderWorld(ctx, world) {
  ctx.clearRect(0, 0, ARENA_W, ARENA_H);
  drawBackground(ctx, world);
  for (const pearl of world.pearls) drawPearl(ctx, pearl);
  for (const up of world.powerups) drawPowerup(ctx, up);
  for (const mine of world.mines) drawMine(ctx, mine);
  for (const eel of world.eels) drawEel(ctx, eel);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  if (world.status !== 'title') drawPlayer(ctx, world);
  // Wave quota progress as a thick, bright bar at the bottom — visible at
  // a glance, labelled by the PEARLS x/y counter in the HUD above it.
  if (world.status === 'playing' || world.status === 'paused') {
    const frac = world.quota > 0 ? world.collected / world.quota : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(234,252,255,0.25)';
    ctx.fillRect(20, ARENA_H - 18, ARENA_W - 40, 10);
    ctx.fillStyle = COLOURS.pearl;
    ctx.fillRect(20, ARENA_H - 18, (ARENA_W - 40) * Math.min(1, frac), 10);
    ctx.restore();
  }
}
