// Wave 46 Task 294: NaN seema aur — Wave 45 ke baad bache kinare:
// sim dt/settings/props, renderer range/platform, verify summarize/
// frame stamps, pilot epoch, tools contrast/bundle/fps, QR scale,
// validator soft-lock cap, storage delay/updatedAt, board huge claim.
// Kharab seema default par gire, jhootha PASS/NaN number na dikhe,
// crash/hang na ho. Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash, hudText } from '../src/sim.js';
import { drawGame, parallaxOffset, visibleTileRange } from '../src/renderer.js';
import { summarize, measureFrameTimes } from '../src/verify.js';
import {
  normalizeSession, startSession, summaryText, scoreSheetRow,
} from '../src/pilot-time-tracker.js';
import { checkContrast, measureBundle, fpsEstimate } from '../tools/perf.js';
import { qrToSVG } from '../src/qr.js';
import { validateLevel } from '../src/validator.js';
import { createProjectStore, createAutosaver } from '../src/storage.js';
import { checkBoard } from '../tools/check-board.mjs';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { buildExportHtml } from '../src/exporter.js';

const BAD = [NaN, Infinity, -Infinity, -1];

// ---------------------------------------------------------- sim dt/HUD
test('sim dt: Infinity/huge hang nahi, kharab dt par step nahi', () => {
  for (const dt of [...BAD, 0]) {
    const s = createSim(createEmptyGame({ name: 'A' }));
    stepSim(s, {}, dt); // pehle Infinity par infinite loop tha
    assert.equal(s.tick, 0, String(dt));
  }
  const huge = createSim(createEmptyGame({ name: 'A' }));
  stepSim(huge, {}, 1e9);
  assert.ok(huge.tick > 0 && huge.tick <= 3600, `tick ${huge.tick}`);
  // Asal chhota dt waisa hi: 1/30 = do fixed step.
  const a = createSim(createEmptyGame({ name: 'A' }));
  const b = createSim(createEmptyGame({ name: 'A' }));
  stepSim(a, { right: true }, 1 / 30);
  stepSim(b, { right: true }); stepSim(b, { right: true });
  assert.equal(simHash(a), simHash(b));
});

test('sim settings/props: schema seema se bahar cap, HUD NaN nahi', () => {
  const g = createEmptyGame({ name: 'A' });
  g.settings = { lives: 1e21, timeLimitSec: 1e21 };
  const s = createSim(g);
  assert.equal(s.lives, 99); // schema 1..99
  assert.equal(s.timeLeft, 3600); // schema 0..3600
  for (const settings of [{ lives: NaN, timeLimitSec: NaN },
    { lives: Infinity, timeLimitSec: Infinity },
    { lives: -5, timeLimitSec: -5 }]) {
    const st = createSim({ ...createEmptyGame({ name: 'A' }), settings });
    assert.ok(st.lives >= 1 && st.lives <= 99, JSON.stringify(settings));
    assert.equal(st.timeLeft, null);
  }
  // Kharab state seedha HUD mein aaye to bhi NaN/Infinity nahi.
  s.score = NaN; s.lives = Infinity; s.timeLeft = NaN;
  assert.doesNotMatch(hudText(s), /NaN|Infinity/);
  s.score = -5; s.lives = -2; s.timeLeft = -3;
  assert.doesNotMatch(hudText(s), /-\d/);
});

test('sim props huge: platform/enemy/coin overflow nahi', () => {
  const g = createEmptyGame({ name: 'A' });
  g.entities.push(
    { id: 'plat-1', type: 'movingPlatform', x: 5, y: 5,
      props: { wTiles: 1e21, distance: 1e21, speed: 1e21 } },
    { id: 'enemy-1', type: 'enemy', x: 8, y: 10,
      props: { range: 1e21, speed: 1e21 } },
    { id: 'coin-1', type: 'coin', x: 1, y: 10, props: { value: 1e308 } },
    { id: 'coin-2', type: 'coin', x: 1, y: 10, props: { value: 1e308 } },
  );
  const s = createSim(g);
  assert.ok(s.platforms[0].w <= 256 * 32);
  assert.ok(s.platforms[0].distancePx <= 256 * 32);
  assert.ok(s.platforms[0].speed <= 400);
  assert.ok(s.enemies[0].rangePx <= 256 * 32);
  for (let i = 0; i < 120; i++) stepSim(s, {});
  assert.ok(Number.isFinite(s.score), `score ${s.score}`);
  assert.ok(Number.isFinite(s.platforms[0].x));
  assert.doesNotMatch(hudText(s), /NaN|Infinity/);
});

// ---------------------------------------------------------- renderer
test('renderer: visible range/parallax kharab maan par finite', () => {
  const game = { width: 20, height: 12, tileSize: 32 };
  for (const [cam, vp, ts] of [
    [{ x: 0, y: 0 }, { w: Infinity, h: Infinity }, Infinity],
    [{ x: NaN, y: -Infinity }, { w: NaN, h: -1 }, NaN],
    [{ x: -100, y: -100 }, { w: 100, h: 100 }, -32],
    [{ x: 1e21, y: 1e21 }, { w: 1e21, h: 1e21 }, 32],
  ]) {
    const r = visibleTileRange(cam, vp, ts, game);
    for (const v of Object.values(r)) assert.ok(Number.isInteger(v));
    assert.ok(r.x0 >= 0 && r.x1 <= 20 && r.y0 >= 0 && r.y1 <= 12);
    assert.ok(r.x1 >= r.x0 && r.y1 >= r.y0);
  }
  const p = parallaxOffset({ x: Infinity, y: 1e308 }, 1e308);
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  assert.deepEqual(parallaxOffset({ x: 100, y: 50 }, 0.5), { x: 50, y: 25 });
});

test('renderer: wTiles huge par draw loop phansa nahi', () => {
  const g = createEmptyGame({ name: 'A' });
  g.entities.push({ id: 'plat-1', type: 'movingPlatform', x: 5, y: 5,
    props: { wTiles: 1e9 } });
  let arcs = 0;
  const ctx = { fillRect() {}, beginPath() {}, arc() { arcs++; },
    fill() {}, moveTo() {}, lineTo() {}, closePath() {} };
  const stats = drawGame(ctx, g, null, { w: 640, h: 384 }, { edit: true });
  assert.equal(stats.entitiesDrawn, 3); // start + goal + platform
  assert.ok(arcs < 1000, `arcs ${arcs}`); // pehle 1e9 circle bante the
});

// ---------------------------------------------------------- verify
test('verify summarize: anjaan/NaN status jhootha PASS nahi', () => {
  assert.equal(summarize([{ status: 'PASS' }]).overall, 'PASS');
  assert.equal(summarize([]).overall, 'UNTESTED');
  for (const status of [NaN, undefined, 'MAYBE', -1, Infinity]) {
    const r = summarize([{ status: 'PASS' }, { status }]);
    assert.equal(r.overall, 'UNTESTED', String(status));
    assert.equal(r.counts.UNTESTED, 1);
    assert.deepEqual(Object.keys(r.counts).sort(),
      ['FAIL', 'PASS', 'UNTESTED']);
  }
  assert.equal(summarize([{ status: 'FAIL' }, {}]).overall, 'FAIL');
});

test('verify frame stamps: huge delta Infinity detail nahi', () => {
  const m = measureFrameTimes([-1e308, 1e308, 1e308]);
  assert.equal(m.status, 'UNTESTED');
  assert.equal(m.frames, 0);
  assert.equal(m.dropped, 2);
  const wide = measureFrameTimes(
    [-1.7e308, -0.85e308, 0, 0.85e308, 1.7e308]);
  assert.ok(Number.isFinite(wide.avgFrameMs));
  assert.ok(Number.isFinite(wide.medianFrameMs));
  assert.doesNotMatch(wide.detail, /NaN|Infinity/);
});

// ---------------------------------------------------------- pilot
test('pilot epoch: Date-seema se bahar NaN ghadi nahi', () => {
  const cap = 4102444800000; // 2100-01-01, pilot-backup wali seema
  assert.equal(normalizeSession(
    { creatorCode: 'C-01', startedAt: cap }).startedAt, cap);
  for (const v of [cap + 1, 1e21, Infinity, NaN, -1]) {
    const s = normalizeSession(
      { creatorCode: 'C-01', startedAt: v, stoppedAt: v });
    assert.equal(s.startedAt, null, String(v));
    assert.doesNotMatch(summaryText(s, v), /NaN/);
    assert.doesNotMatch(scoreSheetRow(s, v).join(','), /NaN/);
    assert.equal(startSession(s, v).ok, false, String(v));
  }
});

// ---------------------------------------------------------- tools perf
test('tools contrast: kharab threshold default, jhootha PASS nahi', () => {
  for (const minRatio of [...BAD, 0]) {
    const r = checkContrast([{ fg: '#ffffff', bg: '#ffffff' }], { minRatio });
    assert.equal(r.ok, false, String(minRatio));
    assert.equal(r.rows[0].required, 4.5);
  }
  const large = checkContrast(
    [{ fg: '#ffffff', bg: '#ffffff', large: true }], { largeMinRatio: NaN });
  assert.equal(large.rows[0].required, 3);
  assert.equal(checkContrast([{ fg: '#000', bg: '#fff' }]).ok, true);
});

test('tools bundle/fps: overflow par NaN/Infinity number nahi', () => {
  assert.throws(
    () => measureBundle([{ name: 'a', bytes: 1e308 },
      { name: 'b', bytes: 1e308 }]),
    TypeError);
  const f = fpsEstimate([1e308, 1e308]);
  assert.ok(Number.isFinite(f.meanMs) && Number.isFinite(f.medianMs));
  assert.ok(f.fps > 0);
  assert.equal(fpsEstimate([16.7, 16.7]).frames, 2);
});

// ---------------------------------------------------------- QR
test('qr svg: scale/border kharab ho to default, NaN dim nahi', () => {
  for (const opts of [{ scale: NaN }, { scale: Infinity }, { scale: -4 },
    { scale: 0 }, { border: NaN }, { border: Infinity }, { border: -10 }]) {
    const r = qrToSVG('x', opts);
    assert.equal(r.ok, true, JSON.stringify(opts));
    assert.doesNotMatch(r.svg, /NaN|Infinity|width="-/);
    assert.match(r.svg, /width="232"/); // (21 + 4*2) * 8 default
  }
  assert.match(qrToSVG('x', { scale: 4, border: 4 }).svg, /width="116"/);
});

// ---------------------------------------------------------- validator
test('validator: maxSoftLockReports kharab ho to default cap', () => {
  const game = createEmptyGame({ name: 'Gaddha', width: 20, height: 14 });
  game.entities = [
    { id: 'start-1', type: 'start', x: 1, y: 8 },
    { id: 'goal-1', type: 'goal', x: 18, y: 8 },
  ];
  const set = (x, y, t) => { game.layers.solid[y * 20 + x] = t; };
  for (let x = 0; x < 20; x++) { set(x, 9, 1); set(x, 11, 1); set(x, 12, 1); }
  for (const y of [9, 10, 11, 12]) for (const x of [8, 9]) set(x, y, 0);
  const soft = (opts) => validateLevel(game, opts).errors
    .filter((e) => e.code === 'SOFT_LOCK').length;
  assert.equal(soft({}), 1);
  for (const v of [NaN, Infinity, -1]) {
    assert.equal(soft({ maxSoftLockReports: v }), 1, String(v));
  }
  assert.equal(soft({ maxSoftLockReports: 0 }), 0); // asal cap waisa hi
  assert.equal(soft({ maxSoftLockReports: 1 }), 1);
});

// ---------------------------------------------------------- storage
test('storage: autosave delay aur updatedAt kharab maan par default', async () => {
  const game = createEmptyGame({ name: 'A' });
  for (const delayMs of [...BAD, 0]) {
    let seen = null;
    const saver = createAutosaver(
      { saveProject: async () => ({ id: 'p1' }) },
      { delayMs, setTimeoutFn: (fn, ms) => { seen = ms; return 1; },
        clearTimeoutFn() {} });
    saver.schedule(game);
    assert.equal(seen, 800, String(delayMs)); // DEFAULT_AUTOSAVE_DELAY_MS
    saver.cancel();
  }
  const store = createProjectStore({ indexedDB: null, now: () => 1e21 });
  const saved = await store.saveProject(game);
  assert.ok(saved.updatedAt > 0 && saved.updatedAt <= 8.64e15);
  const backing = new Map([['p-old',
    { id: 'p-old', name: 'A', updatedAt: 1e21, game }]]);
  const list = await createProjectStore(
    { indexedDB: null, backing }).listProjects();
  assert.equal(list[0].updatedAt, 0);
});

// ---------------------------------------------------------- board tool
test('check-board: huge users claim Infinity PASS nahi', () => {
  const huge = '9'.repeat(400);
  const files = {
    'README.md': `| Users | ${huge} |\n| Revenue | ₹0 |\n| Cost | ₹0 |\n`
      + '| Ledger | 0/100,000 PASS |',
    'docs/BOARD.md': `| Users | ${huge} |\n| Revenue | ₹0 |\n| Cost | ₹0 |\n`
      + '| Ledger | 0/100,000 PASS |',
    'index.html': `Users ${huge} · Revenue ₹0 · Cost ₹0 · Ledger 0/100,000 PASS`,
    'docs/LEDGER.md': `**Board: 0 / 100,000 PASS · Users ${huge} · Revenue ₹0 · Cost ₹0**`,
  };
  const r = checkBoard(files);
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => /Users/.test(p)), r.problems.join('; '));
  assert.notEqual(r.summary.users, Infinity);
});

// ---------------------------------------------------------- share/export pin
test('share decode + exporter: huge props/settings jhootha pass nahi', () => {
  const g = createEmptyGame({ name: 'A' });
  g.entities.push({ id: 'plat-1', type: 'movingPlatform', x: 5, y: 5,
    props: { wTiles: 1e9, distance: 1e21, speed: 1e21 } });
  const link = encodeShareLink(g, 'https://example.com/');
  assert.equal(link.ok, true);
  const decoded = decodeShareHash(link.url);
  assert.equal(decoded.ok, true);
  const s = createSim(decoded.game); // decode ke baad bhi cap lage
  assert.ok(s.platforms[0].w <= 256 * 32);
  const bad = createEmptyGame({ name: 'A' });
  bad.settings = { lives: 1e21, timeLimitSec: Infinity };
  const out = buildExportHtml(bad, {});
  assert.equal(out.ok, false);
  assert.ok(out.errors.some((e) => e.code === 'BAD_SETTINGS'));
});

test('draft heartbeat/sfx: Infinity timer flood nahi', async () => {
  const { createDraftRecovery, HEARTBEAT_MS } =
    await import('../src/draft-recovery.js');
  const { midiToFreq, loopDurationSec } = await import('../src/sfx.js');
  for (const [heartbeatMs, expected] of
    [[Infinity, HEARTBEAT_MS], [1, 250], [1e21, 60000], [5000, 5000]]) {
    let seen = null;
    const r = createDraftRecovery({ storage: new Map(), heartbeatMs,
      setIntervalFn: (fn, ms) => { seen = ms; return 1; },
      clearIntervalFn() {} });
    r.begin();
    assert.equal(seen, expected, String(heartbeatMs));
    r.markCleanExit?.({ hasUnsaved: false });
  }
  assert.equal(midiToFreq(69), 440);
  assert.equal(midiToFreq(NaN), 440);
  assert.equal(loopDurationSec({ bpm: NaN, notes: [[69, 1]] }), 0);
  assert.equal(loopDurationSec({ bpm: 60, notes: [[69, Infinity]] }), 0);
});
