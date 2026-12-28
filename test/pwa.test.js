// Task 23: PWA — manifest, icon, service worker precache, pwa.js helpers.
// NOTE: real airplane-mode reload cannot be tested in Node; that needs a
// browser check by the coordinator. These tests pin the static contract.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import {
  registerServiceWorker, createInstallPrompt, isSecurePwaContext,
  UPDATE_PROMPT_STRINGS, getUpdatePromptStrings, SKIP_WAITING_MESSAGE,
  buildSkipWaitingMessage, isSkipWaitingMessage, detectWaitingWorker,
  UPDATE_STATES, initialUpdateState, transitionUpdateState,
  createReloadOnceGuard, requestSkipWaiting, createUpdatePrompt,
} from '../src/pwa.js';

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

// ---- Wave 3 Task 48: offline PWA update prompt -----------------------------

test('update strings: hi/en/hinglish identical keys, Hindi-first fallback', () => {
  const keys = Object.keys(UPDATE_PROMPT_STRINGS.hi).sort();
  assert.deepEqual(keys, ['later', 'message', 'title', 'updateNow']);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.deepEqual(Object.keys(UPDATE_PROMPT_STRINGS[lang]).sort(), keys, lang);
    for (const k of keys) assert.ok(UPDATE_PROMPT_STRINGS[lang][k].length > 2, `${lang}.${k}`);
  }
  assert.match(UPDATE_PROMPT_STRINGS.hi.title, DEVANAGARI);
  assert.doesNotMatch(UPDATE_PROMPT_STRINGS.hinglish.title, DEVANAGARI);
  assert.match(UPDATE_PROMPT_STRINGS.hinglish.message, /save kiye game/);
  assert.equal(getUpdatePromptStrings('en-US'), UPDATE_PROMPT_STRINGS.en);
  assert.equal(getUpdatePromptStrings('hi-IN'), UPDATE_PROMPT_STRINGS.hi);
  assert.equal(getUpdatePromptStrings('hinglish'), UPDATE_PROMPT_STRINGS.hinglish);
  assert.equal(getUpdatePromptStrings(undefined), UPDATE_PROMPT_STRINGS.hi);
  assert.equal(getUpdatePromptStrings('fr'), UPDATE_PROMPT_STRINGS.hi);
});

test('skipWaiting message: builder fresh copy, checker exact, request safe', () => {
  const a = buildSkipWaitingMessage();
  assert.deepEqual(a, { type: 'SKIP_WAITING' });
  a.type = 'MUTATED';
  assert.deepEqual(buildSkipWaitingMessage(), { type: 'SKIP_WAITING' });
  assert.equal(SKIP_WAITING_MESSAGE.type, 'SKIP_WAITING');
  assert.equal(isSkipWaitingMessage({ type: 'SKIP_WAITING' }), true);
  for (const bad of [null, undefined, 'SKIP_WAITING', {}, { type: 'skip_waiting' }]) {
    assert.equal(isSkipWaitingMessage(bad), false);
  }
  const sent = [];
  assert.equal(requestSkipWaiting({ postMessage: (m) => sent.push(m) }), true);
  assert.deepEqual(sent, [{ type: 'SKIP_WAITING' }]);
  assert.equal(requestSkipWaiting(null), false);
  assert.equal(requestSkipWaiting({}), false);
  assert.equal(requestSkipWaiting({ postMessage: () => { throw new Error('gone'); } }), false);
});

test('detectWaitingWorker: update vs first-install vs nothing', () => {
  const waiting = { state: 'installed' };
  assert.deepEqual(detectWaitingWorker({ waiting }, {}),
    { hasUpdate: true, worker: waiting, reason: 'waiting-worker' });
  assert.equal(detectWaitingWorker({ waiting }).hasUpdate, true,
    'controller omitted = waiting counts as update');
  const first = detectWaitingWorker({ waiting }, null);
  assert.equal(first.hasUpdate, false);
  assert.equal(first.reason, 'first-install', 'no controller = no prompt');
  assert.equal(detectWaitingWorker({ waiting: null }, {}).reason, 'no-waiting-worker');
  assert.equal(detectWaitingWorker(null, {}).reason, 'no-registration');
  assert.equal(detectWaitingWorker(undefined).hasUpdate, false);
});

test('update state machine: idle->available->dismissed/accepted, no-op invalid', () => {
  assert.deepEqual(UPDATE_STATES, ['idle', 'update-available', 'dismissed', 'accepted']);
  const idle = initialUpdateState();
  assert.deepEqual(idle, { status: 'idle' });
  const avail = transitionUpdateState(idle, 'update-available');
  assert.deepEqual(avail, { status: 'update-available' });
  assert.deepEqual(transitionUpdateState(avail, 'dismiss'), { status: 'dismissed' });
  assert.deepEqual(transitionUpdateState(avail, { type: 'accept' }), { status: 'accepted' });
  // Dismissed can be re-offered by a NEW update; accepted cannot re-prompt.
  assert.deepEqual(transitionUpdateState({ status: 'dismissed' }, 'update-available'),
    { status: 'update-available' });
  const accepted = { status: 'accepted' };
  assert.equal(transitionUpdateState(accepted, 'dismiss'), accepted);
  assert.equal(transitionUpdateState(accepted, 'update-available'), accepted);
  assert.deepEqual(transitionUpdateState(accepted, 'reset'), { status: 'idle' });
  // Invalid events / junk states never crash or jump.
  assert.equal(transitionUpdateState(idle, 'accept'), idle);
  assert.equal(transitionUpdateState(idle, 'nonsense'), idle);
  assert.deepEqual(transitionUpdateState(null, 'update-available'),
    { status: 'update-available' });
});

test('reload-once guard: first call only, even if reload throws', () => {
  let calls = 0;
  const guard = createReloadOnceGuard(() => { calls += 1; });
  assert.equal(guard.hasReloaded(), false);
  assert.equal(guard.tryReload(), true);
  assert.equal(guard.tryReload(), false);
  assert.equal(guard.tryReload(), false);
  assert.equal(calls, 1);
  assert.equal(guard.hasReloaded(), true);
  guard.reset();
  assert.equal(guard.tryReload(), true);
  assert.equal(calls, 2);

  const boom = createReloadOnceGuard(() => { throw new Error('nope'); });
  assert.throws(() => boom.tryReload(), /nope/);
  assert.equal(boom.tryReload(), false, 'throwing reload is never retried into a loop');
  assert.equal(createReloadOnceGuard(undefined).tryReload(), true);
});

function fakeRegistration(waiting) {
  const handlers = new Map();
  return {
    waiting, installing: null,
    addEventListener: (t, fn) => handlers.set(t, fn),
    removeEventListener: (t, fn) => { if (handlers.get(t) === fn) handlers.delete(t); },
    fire: (t, e) => handlers.get(t)?.(e),
    has: (t) => handlers.has(t),
  };
}

test('update prompt flow: check -> dismiss -> re-offer -> accept -> reload once', () => {
  const sent = [];
  const worker = { state: 'installed', postMessage: (m) => sent.push(m) };
  const registration = fakeRegistration(worker);
  const container = fakeTarget();
  container.controller = {};
  let reloads = 0;
  const seen = [];
  const update = createUpdatePrompt({
    registration, serviceWorker: container, lang: 'hinglish',
    reload: () => { reloads += 1; },
    onChange: (s, strings) => seen.push([s.status, strings.title]),
  });
  assert.equal(update.state().status, 'idle');
  assert.equal(update.strings(), UPDATE_PROMPT_STRINGS.hinglish);
  assert.deepEqual(update.accept(), { ok: false, reason: 'not-available' });
  assert.equal(sent.length, 0, 'no skipWaiting before a prompt exists');

  assert.equal(update.watch(), true);
  assert.equal(update.state().status, 'update-available');
  container.fire('controllerchange', {});
  assert.equal(reloads, 0, 'controllerchange before accept never reloads');

  assert.deepEqual(update.dismiss(), { ok: true, outcome: 'dismissed' });
  assert.equal(sent.length, 0, 'dismiss posts nothing');
  assert.equal(update.check(), true, 'still-waiting worker can be re-offered');
  assert.deepEqual(update.accept(), { ok: true, outcome: 'accepted' });
  assert.deepEqual(sent, [{ type: 'SKIP_WAITING' }]);
  assert.deepEqual(update.accept(), { ok: false, reason: 'not-available' },
    'double-tap cannot post twice');
  assert.equal(sent.length, 1);

  container.fire('controllerchange', {});
  container.fire('controllerchange', {});
  assert.equal(reloads, 1, 'reload exactly once');
  assert.equal(update.hasReloaded(), true);
  assert.deepEqual(seen.map(([s]) => s),
    ['update-available', 'dismissed', 'update-available', 'accepted']);
  update.dispose();
  assert.equal(registration.has('updatefound'), false);
  assert.equal(container.has('controllerchange'), false);
});

test('update prompt: first install and missing pieces never prompt/reload', () => {
  const worker = { state: 'installed', postMessage: () => {} };
  const firstInstall = createUpdatePrompt({
    registration: fakeRegistration(worker),
    serviceWorker: { controller: null, addEventListener: () => {} },
    reload: () => { throw new Error('must not reload'); },
  });
  assert.equal(firstInstall.check(), false);
  assert.equal(firstInstall.state().status, 'idle');
  firstInstall.handleControllerChange(); // first-install claim: no yank

  for (const opts of [{}, { registration: null, serviceWorker: null },
    { registration: fakeRegistration(null), serviceWorker: { controller: {} } }]) {
    const u = createUpdatePrompt({ ...opts, reload: () => {} });
    assert.equal(u.watch(), false);
    assert.equal(u.state().status, 'idle');
    assert.deepEqual(u.dismiss(), { ok: false, reason: 'not-available' });
    u.dispose();
  }
});

test('update prompt: updatefound installing worker offers when installed', () => {
  const registration = fakeRegistration(null);
  const container = fakeTarget();
  container.controller = {};
  const update = createUpdatePrompt({
    registration, serviceWorker: container, reload: () => {},
  });
  assert.equal(update.watch(), false, 'nothing waiting yet');
  const installing = fakeTarget();
  installing.state = 'installing';
  installing.postMessage = () => {};
  registration.installing = installing;
  registration.fire('updatefound', {});
  installing.fire('statechange', {});
  assert.equal(update.state().status, 'idle', 'not installed yet = no prompt');
  installing.state = 'installed';
  installing.fire('statechange', {});
  assert.equal(update.state().status, 'update-available');
  update.dispose();
});

test('sw.js: SKIP_WAITING message handler, no install skipWaiting, v4+', () => {
  const sw = read('sw.js');
  assert.match(sw, /addEventListener\('message'/);
  assert.match(sw, /event\.data\.type === 'SKIP_WAITING'/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  const installBlock = sw.slice(sw.indexOf("addEventListener('install'"),
    sw.indexOf("addEventListener('message'"));
  assert.doesNotMatch(installBlock, /skipWaiting\(\)/,
    'updates must wait for the prompt answer');
  const version = Number(sw.match(/CACHE_VERSION\s*=\s*'v(\d+)'/)[1]);
  assert.ok(version >= 4, `cache version v${version} (bumped for Task 48)`);
});
