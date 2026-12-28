// Task 23: PWA — manifest, icon, service worker precache, pwa.js helpers.
// NOTE: real airplane-mode reload cannot be tested in Node; that needs a
// browser check by the coordinator. These tests pin the static contract.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { registerServiceWorker, createInstallPrompt, isSecurePwaContext } from '../src/pwa.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const DEVANAGARI = /[\u0900-\u097F]/;

test('manifest.webmanifest: valid JSON, required fields, Hindi description', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'Kheluma: make 2D games in your browser');
  assert.equal(m.short_name, 'Kheluma');
  assert.match(m.description, DEVANAGARI, 'Hindi description');
  assert.equal(m.lang, 'hi');
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, '.');
  assert.equal(m.scope, '.');
  assert.match(m.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(m.background_color, /^#[0-9a-f]{6}$/i);
  assert.ok(Array.isArray(m.icons) && m.icons.length >= 1);
  const icon = m.icons.find((i) => i.src === 'icon.svg');
  assert.ok(icon, 'icon.svg referenced');
  assert.equal(icon.type, 'image/svg+xml');
  assert.ok(existsSync(new URL('icon.svg', root)), 'icon.svg exists on disk');
});

test('icon.svg: standalone SVG, viewBox, original shapes, no external refs', () => {
  const svg = read('icon.svg');
  assert.match(svg, /<svg[\s>]/);
  assert.match(svg, /viewBox="0 0 512 512"/);
  assert.match(svg, /<circle/, 'coin/buttons drawn');
  assert.match(svg, /<path/, 'gamepad drawn');
  // xmlns is a namespace identifier (never fetched); strip it, then no URLs.
  const withoutNs = svg.replace('xmlns="http://www.w3.org/2000/svg"', '');
  assert.doesNotMatch(withoutNs, /https?:\/\//);
  assert.doesNotMatch(svg, /href\s*=|url\(|@import|<image|<script/);
});

test('sw.js precache covers app shell + EVERY src/*.js on disk', () => {
  const sw = read('sw.js');
  for (const shell of ['./index.html', './styles.css', './manifest.webmanifest', './icon.svg']) {
    assert.ok(sw.includes(`'${shell}'`), `precache missing ${shell}`);
  }
  const srcFiles = readdirSync(new URL('src/', root)).filter((f) => f.endsWith('.js'));
  assert.ok(srcFiles.length >= 15, `src files: ${srcFiles.length}`);
  for (const file of srcFiles) {
    assert.ok(sw.includes(`'./src/${file}'`), `precache missing ./src/${file} — bump sw.js`);
  }
});

test('sw.js: versioned cache, cleanup, skipWaiting, clients.claim, cache-first', () => {
  const sw = read('sw.js');
  assert.match(sw, /CACHE_VERSION\s*=\s*'v\d+'/);
  assert.match(sw, /kheluma-cache-\$\{CACHE_VERSION\}/);
  assert.match(sw, /cache\.addAll\(PRECACHE_URLS\)/);
  assert.match(sw, /skipWaiting\(\)/);
  assert.match(sw, /clients\.claim\(\)/);
  assert.match(sw, /caches\.delete\(/, 'old cache cleanup');
  assert.match(sw, /caches\.match\(request/, 'cache-first lookup');
  assert.match(sw, /request\.method !== 'GET'/, 'GET only');
  assert.match(sw, /url\.origin !== self\.location\.origin/, 'same-origin only');
  assert.match(sw, /request\.mode === 'navigate'/, 'offline navigation fallback');
});

test('no external URLs in manifest or service worker', () => {
  assert.doesNotMatch(read('manifest.webmanifest'), /https?:\/\//);
  assert.doesNotMatch(read('sw.js'), /https?:\/\//);
});

test('isSecurePwaContext: https + localhost only', () => {
  assert.equal(isSecurePwaContext({ protocol: 'https:', hostname: 'example.com' }), true);
  assert.equal(isSecurePwaContext({ protocol: 'http:', hostname: 'localhost' }), true);
  assert.equal(isSecurePwaContext({ protocol: 'http:', hostname: '127.0.0.1' }), true);
  assert.equal(isSecurePwaContext({ protocol: 'http:', hostname: 'example.com' }), false);
  assert.equal(isSecurePwaContext({ protocol: 'file:', hostname: '' }), false);
  assert.equal(isSecurePwaContext(undefined), false);
});

const fakeNav = (register) => ({ serviceWorker: { register } });
const httpsLoc = { protocol: 'https:', hostname: 'example.com' };

test('registerServiceWorker: unsupported / insecure / error never throw', async () => {
  assert.deepEqual(await registerServiceWorker({ navigator: {}, location: httpsLoc }),
    { ok: false, reason: 'unsupported' });
  assert.deepEqual(await registerServiceWorker({ navigator: null, location: httpsLoc }),
    { ok: false, reason: 'unsupported' });
  const insecure = await registerServiceWorker({
    navigator: fakeNav(async () => ({})), location: { protocol: 'http:', hostname: 'example.com' },
  });
  assert.deepEqual(insecure, { ok: false, reason: 'insecure' });
  const boom = new Error('nope');
  const failed = await registerServiceWorker({
    navigator: fakeNav(async () => { throw boom; }), location: httpsLoc,
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.reason, 'error');
  assert.equal(failed.error, boom);
});

test('registerServiceWorker: registers sw.js on https and localhost', async () => {
  const calls = [];
  const registration = { scope: './' };
  const nav = fakeNav(async (url, opts) => { calls.push([url, opts]); return registration; });
  const a = await registerServiceWorker({ navigator: nav, location: httpsLoc });
  assert.deepEqual(a, { ok: true, registration });
  const b = await registerServiceWorker({
    navigator: nav, location: { protocol: 'http:', hostname: 'localhost' },
  });
  assert.equal(b.ok, true);
  assert.deepEqual(calls, [['sw.js', { scope: './' }], ['sw.js', { scope: './' }]]);
});

function fakeTarget() {
  const handlers = new Map();
  return {
    addEventListener: (type, fn) => handlers.set(type, fn),
    removeEventListener: (type, fn) => { if (handlers.get(type) === fn) handlers.delete(type); },
    fire: (type, event) => handlers.get(type)?.(event),
    has: (type) => handlers.has(type),
  };
}

test('install prompt: capture, prompt once, outcome, appinstalled clears', async () => {
  const target = fakeTarget();
  const seen = [];
  const install = createInstallPrompt(target, { onChange: (can) => seen.push(can) });
  assert.equal(install.canInstall(), false);
  assert.deepEqual(await install.promptInstall(), { ok: false, reason: 'unavailable' });

  let prevented = false;
  let prompted = false;
  target.fire('beforeinstallprompt', {
    preventDefault: () => { prevented = true; },
    prompt: async () => { prompted = true; },
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });
  assert.equal(prevented, true);
  assert.equal(install.canInstall(), true);
  assert.deepEqual(await install.promptInstall(), { ok: true, outcome: 'accepted' });
  assert.equal(prompted, true);
  assert.equal(install.canInstall(), false, 'stashed prompt is single-use');
  assert.deepEqual(seen, [true, false]);

  target.fire('beforeinstallprompt', {
    preventDefault: () => {}, prompt: async () => {},
    userChoice: Promise.resolve({ outcome: 'dismissed' }),
  });
  assert.equal(install.canInstall(), true);
  target.fire('appinstalled', {});
  assert.equal(install.canInstall(), false);

  install.dispose();
  assert.equal(target.has('beforeinstallprompt'), false);
  assert.equal(target.has('appinstalled'), false);
});

test('install prompt: safe with no/unsupported target (Node)', async () => {
  for (const target of [undefined, null, {}, { addEventListener: 'nope' }]) {
    const install = createInstallPrompt(target);
    assert.equal(install.canInstall(), false);
    assert.deepEqual(await install.promptInstall(), { ok: false, reason: 'unavailable' });
    install.dispose();
  }
});
