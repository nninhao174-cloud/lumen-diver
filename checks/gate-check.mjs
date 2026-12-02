// Lumen Diver gate replica: the 5 gate rows from the bounty rules plus the
// brief's bans, checked against the built /output. Run after main.ts:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts && node checks/gate-check.mjs
import { readdirSync, statSync, readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const entry = join(here, '..');
const out = join(entry, 'out');
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

function walk(dir, base = '') {
  const outList = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    const st = statSync(p);
    outList.push({ rel, path: p, isDir: st.isDirectory(), size: st.size });
    if (st.isDirectory()) outList.push(...walk(p, rel));
  }
  return outList;
}

// --- game_files ---
{
  const gameDir = join(out, 'game');
  const entries = walk(gameDir);
  const files = entries.filter((e) => !e.isDir);
  const totalBytes = files.reduce((s, f) => s + f.size, 0);
  check('game_files: ≤993 entries', entries.length <= 993, `${entries.length} entries`);
  check('game_files: ≤48 MiB', totalBytes <= 48 * 1024 * 1024, `${totalBytes} bytes`);
  check('game_files: paths ≤1000 bytes', entries.every((e) => Buffer.byteLength(e.rel) <= 1000));
  const index = statSync(join(gameDir, 'index.html'));
  check('game_files: index.html ≤1 MiB', index.size <= 1024 * 1024, `${index.size} bytes`);
}

// --- references: no network refs in index.html or reachable scripts ---
{
  const html = readFileSync(join(out, 'game', 'index.html'), 'utf8');
  const bad = [...html.matchAll(/https?:\/\/|src="\/\//g)];
  check('references: no http(s) URLs in index.html', bad.length === 0, bad.length ? `${bad.length} found` : '');
  const srcs = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  check('references: all page refs are local files', srcs.every((s) => !s.startsWith('http') && !s.startsWith('//') && existsSync(join(out, 'game', s.replace(/^\.\//, '')))),
    srcs.join(', '));
  const jsFiles = walk(join(out, 'game')).filter((e) => !e.isDir && e.rel.endsWith('.js'));
  let jsBad = [];
  for (const f of jsFiles) {
    const src = readFileSync(f.path, 'utf8');
    for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const spec = m[1] || m[2];
      if (spec && !spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('data:')) jsBad.push(`${f.rel}: ${spec}`);
    }
    if (/https?:\/\//.test(src)) jsBad.push(`${f.rel}: contains http(s) URL`);
  }
  check('references: no external imports/URLs in scripts', jsBad.length === 0, jsBad.join('; '));
}

// --- screenshots: 3-4, ≤256 KiB, PNG dims, long ≤1280, short ≥480 ---
function pngDims(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
{
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  check('screenshots: 3-4 files', shots.length >= 3 && shots.length <= 4, shots.join(', '));
  for (const name of shots) {
    const buf = readFileSync(join(out, 'screenshots', name));
    const dims = pngDims(buf);
    check(`screenshots: ${name} ≤256 KiB`, buf.length <= 262144, `${buf.length} bytes`);
    check(`screenshots: ${name} dims ${dims ? `${dims.w}×${dims.h}` : 'not PNG'}`, !!dims
      && Math.max(dims.w, dims.h) <= 1280 && Math.min(dims.w, dims.h) >= 480);
  }
  check('screenshots: first by name is the cover (1-play.png)', shots[0] === '1-play.png', `first: ${shots[0]}`);
}

// --- dossier_matches: main.ts runs twice byte-identical, dossier ≤1.5 MiB ---
{
  execSync('rm -rf out2 && mkdir -p out2 && MAKEFUN_OUTPUT_DIR=out2 node main.ts', { cwd: entry, stdio: 'pipe' });
  const a = readFileSync(join(out, 'dossier.json'));
  const b = readFileSync(join(entry, 'out2', 'dossier.json'));
  check('dossier_matches: two runs byte-identical', a.equals(b), `${a.length} vs ${b.length} bytes`);
  check('dossier_matches: dossier ≤1.5 MiB', a.length <= 1572864, `${a.length} bytes`);
  execSync('rm -rf out2', { cwd: entry, stdio: 'pipe' });
}

// --- js_parses: every .js under game/ parses as an ES module ---
{
  const jsFiles = walk(join(out, 'game')).filter((e) => !e.isDir && e.rel.endsWith('.js'));
  let bad = [];
  for (const f of jsFiles) {
    const tmp = join('/tmp', `lumen-parse-${process.pid}-${f.rel.replaceAll('/', '_')}.mjs`);
    writeFileSync(tmp, readFileSync(f.path));
    try {
      execSync(`node --check ${tmp}`, { stdio: 'pipe' });
    } catch {
      bad.push(f.rel);
    } finally {
      try { unlinkSync(tmp); } catch { /* already gone */ }
    }
  }
  check('js_parses: all game scripts parse as modules', bad.length === 0, bad.join(', '));
}

// --- brief bans ---
{
  const all = walk(join(out, 'game')).filter((e) => !e.isDir);
  const texts = all.map((f) => readFileSync(f.path, 'utf8').replace(/[^\x20-\x7E\n]/g, ''));
  const joined = texts.join('\n');
  check('ban: no localStorage', !/localStorage/.test(joined));
  // \b after the extension: without it, `world.wave` matches `.wav`.
  check('ban: no AudioContext / audio files', !/AudioContext|new Audio|\.mp3\b|\.wav\b|\.ogg\b/.test(joined));
  // Note: Canvas 2D is allowed for this arcade brief (the no-2D-canvas rule
  // belonged to the flight-game bounty, not this one) — no check here.
  check('ban: no external library', !/phaser|three\.js|pixi/i.test(joined));
  check('ban: no fetch/XHR to network', !/fetch\(|XMLHttpRequest/.test(joined));
}

console.log(failures === 0 ? 'GATE: all checks passed' : `GATE: ${failures} check(s) FAILED`);
process.exit(failures === 0 ? 0 : 1);
