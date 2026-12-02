// Lumen Diver screenshots: serves game/ locally, then takes real headless
// Chrome renders of each ?shot= scene at 1280x800.
// Run: `node checks/shot.mjs` (starts its own server on port 8091).
import { spawn, execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const entry = join(here, '..');
const CHROME = '/home/hatch/workspace/makefun-token-radar/chrome/extract/opt/google/chrome/chrome';
const PORT = 8091;
const shots = JSON.parse(readFileSync(join(entry, 'shots.json'), 'utf8'));

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`);
      if (res.ok) return true;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  return false;
}

const server = spawn('node', ['serve.ts'], {
  cwd: entry,
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'pipe',
});
try {
  if (!(await waitForServer())) throw new Error('dev server did not start');
  for (const shot of shots) {
    const out = join(entry, 'screenshots', shot.name);
    const url = `http://localhost:${PORT}/${shot.query}`;
    execSync(
      `"${CHROME}" --headless --disable-gpu --no-sandbox --hide-scrollbars `
      + `--use-angle=swiftshader --enable-unsafe-swiftshader `
      + `--window-size=1280,800 --virtual-time-budget=6000 `
      + `--screenshot="${out}" "${url}"`,
      { stdio: 'pipe', timeout: 120000 },
    );
    const size = existsSync(out) ? readFileSync(out).length : -1;
    console.log(`${shot.name}: ${size} bytes`);
  }
} finally {
  server.kill();
}
console.log('SHOT: done');
