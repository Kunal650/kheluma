// Wave 2 Task 32: verify.html harness logic.
// Node tests drive the logic with fakes; they do NOT prove real-browser
// IndexedDB/PWA behaviour — that stays UNTESTED until verify.html is run
// on a real device, which is exactly what the harness reports.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PASS, FAIL, UNTESTED, CHECKS, VERIFY_DB_NAME, EXPECTED_CACHE_URLS,
  PILOT_FIRST_SESSION_IDS, MIN_TAP_TARGET_PX, FPS_THRESHOLDS,
  summarize, runIdbCheck, runServiceWorkerCheck, runCacheCheck,
  checkManifestIcons, runAutoChecks, checkTapTargets,
  measureFrameTimes, frameTimeResult,
} from '../src/verify.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const DEVANAGARI = /[\u0900-\u097F]/;

// Minimal fake IndexedDB implementing exactly the API surface verify.js uses.
function fakeIdb({ failDelete = false } = {}) {
  const data = new Map();
  const req = (produce) => {
    const r = {};
    queueMicrotask(() => {
      try { r.result = produce(); r.onsuccess?.(); }
      catch (e) { r.error = e; r.onerror?.(); }
    });
    return r;
  };
  const db = {
    objectStoreNames: { contains: (n) => n === 'probe' && db._created },
    _created: false,
    createObjectStore() { db._created = true; },
    close() {},
    transaction: () => ({
      objectStore: () => ({
        put: (v) => req(() => { data.set(v.id, { ...v }); return v.id; }),
        get: (id) => req(() => data.get(id)),
        delete: (id) => req(() => { if (!failDelete) data.delete(id); }),
      }),
    }),
  };
  const opened = [];
  return {
    opened, data,
    open(name) {
      opened.push(name);
      const r = { result: db };
      queueMicrotask(() => { r.onupgradeneeded?.(); r.onsuccess?.(); });
      return r;
    },
  };
}

test('checklist: bilingual, auto + manual, manual can never auto-pass', () => {
  assert.ok(CHECKS.length >= 7);
  for (const c of CHECKS) {
    assert.match(c.hi, DEVANAGARI, `${c.id} Hindi label`);
    assert.ok(c.en.length > 10, `${c.id} English label`);
    assert.ok(['auto', 'manual'].includes(c.kind), c.id);
  }
  assert.ok(CHECKS.some((c) => c.kind === 'manual' && c.id === 'offline-reload'));
});

test('summarize: honest overall — FAIL > UNTESTED > PASS, empty UNTESTED', () => {
  const r = (status) => ({ id: 'x', status });
  assert.equal(summarize([]).overall, UNTESTED);
  assert.equal(summarize([r(PASS), r(PASS)]).overall, PASS);
  assert.equal(summarize([r(PASS), r(UNTESTED)]).overall, UNTESTED);
  assert.equal(summarize([r(PASS), r(FAIL), r(UNTESTED)]).overall, FAIL);
  assert.deepEqual(summarize([r(PASS), r(FAIL)]).counts, { PASS: 1, FAIL: 1, UNTESTED: 0 });
});

test('IDB check: save/load/delete round-trip in its OWN database', async () => {
  const idb = fakeIdb();
  const res = await runIdbCheck({ indexedDB: idb });
  assert.equal(res.status, PASS, res.detail);
  assert.deepEqual(idb.opened, [VERIFY_DB_NAME]);
  assert.notEqual(VERIFY_DB_NAME, 'kheluma', 'never the real projects DB');
  assert.equal(idb.data.size, 0, 'probe record cleaned up');
});

test('IDB check: unavailable = UNTESTED (not PASS), broken delete = FAIL', async () => {
  assert.equal((await runIdbCheck({ indexedDB: undefined })).status, UNTESTED);
  assert.equal((await runIdbCheck({ indexedDB: null })).status, UNTESTED);
  const broken = await runIdbCheck({ indexedDB: fakeIdb({ failDelete: true }) });
  assert.equal(broken.status, FAIL);
  assert.match(broken.detail, /after delete/);
});

test('SW check: unsupported UNTESTED, active worker PASS, error FAIL', async () => {
  assert.equal((await runServiceWorkerCheck({ navigator: {} })).status, UNTESTED);
  const okNav = { serviceWorker: {
    controller: {},
    register: async () => ({ active: { state: 'activated' } }),
  } };
  const ok = await runServiceWorkerCheck({ navigator: okNav });
  assert.equal(ok.status, PASS);
  assert.match(ok.detail, /activated/);
  const noWorker = { serviceWorker: { register: async () => ({}) } };
  assert.equal((await runServiceWorkerCheck({ navigator: noWorker })).status, FAIL);
  const boom = { serviceWorker: { register: async () => { throw new Error('nope'); } } };
  const failed = await runServiceWorkerCheck({ navigator: boom });
  assert.equal(failed.status, FAIL);
  assert.match(failed.detail, /nope/);
});

test('cache check: full shell PASS, missing entries FAIL, no API UNTESTED', async () => {
  assert.equal((await runCacheCheck({ caches: undefined })).status, UNTESTED);
  const full = {
    keys: async () => ['kheluma-cache-v3'],
    match: async (url) => (EXPECTED_CACHE_URLS.includes(url) ? {} : undefined),
  };
  assert.equal((await runCacheCheck({ caches: full })).status, PASS);
  const partial = { keys: async () => ['kheluma-cache-v3'], match: async () => undefined };
  const res = await runCacheCheck({ caches: partial });
  assert.equal(res.status, FAIL);
  assert.match(res.detail, /icon-512\.png/);
  const none = { keys: async () => [], match: async () => ({}) };
  assert.equal((await runCacheCheck({ caches: none })).status, FAIL);
});

test('manifest icon check: real manifest PASS, gaps FAIL', () => {
  assert.equal(checkManifestIcons(JSON.parse(read('manifest.webmanifest'))).status, PASS);
  assert.equal(checkManifestIcons({ icons: [] }).status, FAIL);
  assert.equal(checkManifestIcons(null).status, FAIL);
  const noMaskable = { icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  ] };
  const res = checkManifestIcons(noMaskable);
  assert.equal(res.status, FAIL);
  assert.match(res.detail, /maskable/);
});

test('runAutoChecks: all auto PASS still overall UNTESTED (manual pending)', async () => {
  const env = {
    indexedDB: fakeIdb(),
    navigator: { serviceWorker: {
      controller: {}, register: async () => ({ active: { state: 'activated' } }) } },
    caches: {
      keys: async () => ['kheluma-cache-v3'],
      match: async () => ({}),
    },
    fetchFn: async () => ({ ok: true, json: async () => JSON.parse(read('manifest.webmanifest')) }),
  };
  const results = await runAutoChecks(env);
  assert.equal(results.length, CHECKS.length);
  for (const c of CHECKS.filter((x) => x.kind === 'auto')) {
    assert.equal(results.find((r) => r.id === c.id).status, PASS, c.id);
  }
  for (const c of CHECKS.filter((x) => x.kind === 'manual')) {
    assert.equal(results.find((r) => r.id === c.id).status, UNTESTED, c.id);
  }
  assert.equal(summarize(results).overall, UNTESTED,
    'no device manual steps = no overall PASS, honestly');
});

test('runAutoChecks in bare Node: nothing falsely PASSes', async () => {
  // null = explicitly absent (undefined would mean "use browser globals").
  const results = await runAutoChecks({
    indexedDB: null, navigator: null, caches: null, fetchFn: null,
  });
  assert.ok(results.every((r) => r.status !== PASS));
  assert.equal(summarize(results).overall, UNTESTED);
});

// ---- Wave 3 Task 42: pilot first-session phone-check -----------------------

test('pilot first session: all steps present, manual, bilingual, unique ids', () => {
  const expected = ['pilot-touch-48', 'pilot-share-link', 'pilot-qr-scan',
    'pilot-export-download', 'pilot-hindi-readable', 'pilot-lowend-fps',
    'offline-reload'];
  assert.deepEqual([...PILOT_FIRST_SESSION_IDS].sort(), [...expected].sort());
  assert.equal(new Set(CHECKS.map((c) => c.id)).size, CHECKS.length, 'ids unique');
  for (const id of expected) {
    const c = CHECKS.find((x) => x.id === id);
    assert.equal(c.kind, 'manual', `${id} can never auto-pass`);
    assert.match(c.hi, DEVANAGARI, `${id} Hindi`);
    assert.ok(c.en.length > 20, `${id} English`);
  }
  const byId = Object.fromEntries(CHECKS.map((c) => [c.id, c]));
  assert.match(byId['pilot-touch-48'].en, /48px/);
  assert.match(byId['pilot-qr-scan'].en, /another phone/);
  assert.match(byId['offline-reload'].en, /airplane mode on and reload/i);
});

test('tap targets: >=48px PASS, any smaller FAIL, unmeasured UNTESTED', () => {
  assert.equal(MIN_TAP_TARGET_PX, 48);
  assert.equal(checkTapTargets([]).status, UNTESTED);
  assert.equal(checkTapTargets(undefined).status, UNTESTED);
  assert.equal(checkTapTargets([{ id: 'jump', width: 'big', height: 64 }]).status, UNTESTED);
  const ok = checkTapTargets([
    { id: 'left', width: 48, height: 64 }, { id: 'jump', width: 120, height: 64 }, 48]);
  assert.equal(ok.status, PASS, ok.detail);
  const small = checkTapTargets([{ id: 'left', width: 47, height: 64 }, 48]);
  assert.equal(small.status, FAIL);
  assert.match(small.detail, /left 47x64/);
});

const stamps = (frameMs, frames) =>
  Array.from({ length: frames + 1 }, (_, i) => i * frameMs);

test('FPS helper: smooth/ok/janky verdicts from avg + p95 thresholds', () => {
  const smooth = measureFrameTimes(stamps(1000 / 60, 120));
  assert.equal(smooth.status, PASS);
  assert.equal(smooth.verdict, 'smooth');
  assert.ok(Math.abs(smooth.avgFps - 60) < 0.01, smooth.detail);
  assert.ok(Math.abs(smooth.p95FrameMs - 1000 / 60) < 0.01);

  const ok = measureFrameTimes(stamps(1000 / 30, 90)); // exactly at pass bar
  assert.equal(ok.status, PASS, ok.detail);
  assert.equal(ok.verdict, 'ok');

  const janky = measureFrameTimes(stamps(50, 90)); // 20 FPS average
  assert.equal(janky.status, FAIL);
  assert.equal(janky.verdict, 'janky');
  assert.equal(janky.jankFrames, 90);

  // Good average, terrible tail: p95 alone must fail it (honest low-end).
  const tail = [...stamps(10, 100)];
  for (let i = 0; i < 10; i += 1) tail.push(tail[tail.length - 1] + 120);
  const tailed = measureFrameTimes(tail);
  assert.ok(tailed.avgFps >= FPS_THRESHOLDS.passAvgFps, tailed.detail);
  assert.ok(tailed.p95FrameMs > FPS_THRESHOLDS.passP95Ms, tailed.detail);
  assert.equal(tailed.status, FAIL);
});

test('FPS helper: too few / junk timestamps = UNTESTED, never PASS', () => {
  for (const input of [[], [0], stamps(16, 5), null, undefined, 'fast',
    [0, Number.NaN, 'x', 16]]) {
    const m = measureFrameTimes(input);
    assert.equal(m.status, UNTESTED, JSON.stringify(input));
    assert.equal(m.verdict, 'untested');
  }
  // Duplicate/backwards stamps are dropped, not averaged into a fake FPS.
  const messy = measureFrameTimes([0, 16, 16, 8, 32, 48]);
  assert.equal(messy.frames, 3);
  assert.equal(messy.dropped, 2);
  assert.equal(messy.status, UNTESTED, 'below minFrames, however fast');
  assert.equal(frameTimeResult(stamps(16, 60)).id, 'pilot-lowend-fps');
  assert.equal(frameTimeResult([]).status, UNTESTED);
});

test('runAutoChecks: pilot items stay UNTESTED even when every auto PASSes', async () => {
  const results = await runAutoChecks({
    indexedDB: fakeIdb(),
    navigator: { serviceWorker: {
      controller: {}, register: async () => ({ active: { state: 'activated' } }) } },
    caches: { keys: async () => ['kheluma-cache-v4'], match: async () => ({}) },
    fetchFn: async () => ({ ok: true, json: async () => JSON.parse(read('manifest.webmanifest')) }),
  });
  for (const id of PILOT_FIRST_SESSION_IDS) {
    assert.equal(results.find((r) => r.id === id).status, UNTESTED, id);
  }
  assert.equal(summarize(results).overall, UNTESTED,
    'real phone not run = overall UNTESTED, honestly');
});

test('verify.html: pilot section + FPS button wired, still UNTESTED-honest', () => {
  const html = read('verify.html');
  assert.match(html, /Pilot first session/);
  assert.match(html, /48px/);
  assert.match(html, /id="verify-fps-run"/);
  assert.match(html, /id="verify-fps-result"[^>]*aria-live="polite"/);
  assert.match(html, /FPS: UNTESTED/);
  assert.match(html, /another phone/);
  const js = read('src/verify.js');
  assert.match(js, /requestAnimationFrame/);
  assert.match(js, /frameTimeResult\(stamps\)/, 'measured stamps judged by pure helper');
  assert.match(js, /no manual tick/, 'FPS item has no tick-box shortcut');
});

test('verify.html: Hindi/English, UNTESTED honesty, wired, no external URLs', () => {
  const html = read('verify.html');
  assert.match(html, /lang="hi"/);
  assert.match(html, DEVANAGARI);
  assert.match(html, /UNTESTED/);
  assert.match(html, /id="verify-run"/);
  assert.match(html, /id="verify-list"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /src\/verify\.js/);
  assert.match(html, /styles\.css/);
  assert.doesNotMatch(html, /https?:\/\//);
  const sw = read('sw.js');
  assert.ok(sw.includes("'./verify.html'") && sw.includes("'./src/verify.js'"),
    'harness precached for offline use');
});
