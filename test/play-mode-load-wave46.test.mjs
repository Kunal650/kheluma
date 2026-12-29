// Wave 46 Task 292: play mode ke dauraan load ke aur raaste —
// share-link khulna, template chunna, remix, new game,
// undo/redo, tutorial shuru, draft restore. Wave 45 (Task 287)
// ne adoptGame ko play se bahar laana bandha tha; yahan screen/
// state ke bache stale hisse jaanche. Asal bug mile:
// 1. App khula ho aur wahi tab mein share-link khule to
//    hashchange par kuch nahi hota tha — URL naya game, screen
//    purana khelta rehta tha.
// 2. Load ke baad purane game ke win-share prompt, tutorial
//    panel, share card/link/QR, backup banner aur shared-remix
//    button atke rehte the (remix purana shared game wapas
//    laata tha, win-share naye naam se jeet ka jhooth bolta tha).
// 3. Undo/redo play ke andar editor chupke se badal deta tha,
//    screen/HUD purana game khelta rehta tha.
// 4. Keyboard cursor ke kinare boot demo (32x14) par atke the.
// 5. Edit mein khula card, atka input (load/lang badalne par),
//    template listen button aur remix save-indicator stale the.
// Fix kendriya hai: adoptGame safai karta hai, undo/redo play
// se bahar laata hai, hashchange boot wala hi raasta leta hai.
// Sach: real phone/screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { paintTile } from '../src/editor.js';
import { encodeShareLink } from '../src/share.js';
import { DRAFT_STORAGE_KEY, SESSION_FLAG_KEY } from '../src/draft-recovery.js';

const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 8) => { for (let i = 0; i < n; i++) await tick(); };

const HIDDEN = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'share-card-manual',
]);
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this._html = ''; this.width = 1024; this.height = 448;
    this.disabled = false; this._dismiss = null;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) { // asal DOM: innerHTML bachche badal deta hai
    this._html = v;
    this.children = [...String(v).matchAll(/data-touch="(\w+)"/g)]
      .map((m) => { const b = new El(); b.dataset.touch = m[1]; return b; });
    this._dismiss = String(v).includes('data-dismiss') ? new El('dismiss') : null;
  }
  get options() {
    return [...this._html.matchAll(/<option value="([^"]*)"/g)]
      .map((m) => ({ value: m[1] }));
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  removeAttribute() {}
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children ?? []) {
        if (sel === '[data-touch]' && c.dataset.touch) out.push(c);
        if (sel === '[data-action="template-listen"]'
            && c.dataset.action === 'template-listen') out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector() { return this._dismiss; }
  contains() { return false; }
  scrollIntoView() {}
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} select() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake({ hash = '', promptValue = null, seed = {} } = {}) {
  const els = new Map();
  const m = new Map(Object.entries({
    'kheluma-onboarding-seen-v1': 'skipped', ...seed,
  }));
  const storage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash, href: 'http://x/' }, navigator: {},
    prompt: () => promptValue, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    activeElement: null,
    getElementById(id) {
      if (!els.has(id)) {
        const e = new El(id);
        if (HIDDEN.has(id)) e.hidden = true;
        els.set(id, e);
      }
      return els.get(id);
    },
    createElement() { return new El(); },
    querySelectorAll: () => [], querySelector: () => null,
  });
  doc.getElementById('rule-when').value = 'coinCollected';
  doc.getElementById('rule-then').value = 'openDoor';
  let rafCb = null; let rafCount = 0;
  globalThis.requestAnimationFrame = (cb) => { rafCb = cb; rafCount += 1; return 1; };
  const app = boot(doc);
  let now = performance.now();
  const step = () => {
    now += 16.7;
    const cb = rafCb; rafCb = null;
    globalThis.requestAnimationFrame = (c) => { rafCb = c; rafCount += 1; return 1; };
    cb?.(now);
  };
  return { app, els, doc, view, step, get: (id) => doc.getElementById(id),
    rafCount: () => rafCount };
}
function makeGame(name, w = 28, h = 8) {
  const solid = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) solid[(h - 1) * w + x] = 1;
  return {
    version: 1, name, tileSize: 32, width: w, height: h,
    layers: {
      background: new Array(w * h).fill(0), solid,
      foreground: new Array(w * h).fill(0),
    },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: h - 2 },
      { id: 'goal-1', type: 'goal', x: w - 2, y: h - 2 },
    ],
    settings: { lives: 3, timeLimitSec: 90, theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.6 },
    rules: [],
  };
}
const tplBtns = (els) => els.get('template-list').children.flatMap((c) => c.children);
const tplBtn = (els, action) => tplBtns(els).find((b) => b.dataset.action === action);
async function setLang(els, lang) {
  els.get('lang').value = lang;
  els.get('lang').fire('change', {});
  await ticks(12);
}
const shareHash = (game) => new URL(encodeShareLink(game, 'http://x/').url).hash;

test('bug: play ke beech share-link khule to naya game chale', async () => {
  const { app, els, view, step, get } = bootFake();
  await ticks(12);
  els.get('mode').click(); // demo play
  app.session.sim.won = true; step();
  assert.equal(get('win-share').hidden, false, 'jeet prompt dikha');
  view.location.hash = shareHash(makeGame('Shared Naya'));
  view.fire('hashchange', {});
  await ticks();
  assert.equal(app.session.mode, 'play', 'share game seedha play mein');
  assert.equal(app.editor.game.name, 'Shared Naya');
  assert.equal(app.session.game.name, 'Shared Naya', 'screen naya game khele');
  assert.equal(app.session.sim.score, 0);
  assert.equal(app.session.sim.timeLeft, 90, 'timer naye game ka');
  assert.equal(get('win-share').hidden, true, 'purana jeet prompt gaya');
  assert.equal(get('remix').hidden, false, 'remix button naye shared ka');
  assert.equal(get('landing-share-notice').hidden, false);
  assert.doesNotMatch(els.get('status').textContent, /बनाओ/);
});

test('bug: kharab share-link play na mitaaye, card se bole', async () => {
  const { app, els, view, step, get } = bootFake();
  await ticks(12);
  els.get('mode').click();
  const sim = app.session.sim;
  view.location.hash = '#g=g1.kharab-payload';
  view.fire('hashchange', {});
  await ticks();
  assert.equal(app.session.mode, 'play');
  assert.equal(app.session.sim, sim, 'wahi session bacha');
  assert.equal(get('card').hidden, false, 'kharab link card dikha');
  assert.match(get('card').innerHTML, /लिंक/);
  get('card').querySelector().click(); // dismiss
  assert.equal(get('card').hidden, true);
  step();
  assert.equal(app.session.mode, 'play', 'card band, session aage');
  // Bina payload wala hash (skip-link #game / khaali) no-op hai.
  for (const h of ['#game', '']) {
    view.location.hash = h;
    view.fire('hashchange', {});
    await ticks();
    assert.equal(app.session.mode, 'play', h);
    assert.equal(app.session.sim, sim, h);
  }
});

test('bug: new game load purani dikhti cheezein saaf kare', async () => {
  const { app, els, step, get } = bootFake({ promptValue: 'Naya Game' });
  await ticks(12);
  tplBtn(els, 'tutorial-use').click();
  await ticks();
  assert.equal(get('tutorial').hidden, false, 'tutorial panel dikha');
  els.get('mode').click();
  app.session.sim.won = true; step();
  assert.equal(get('win-share').hidden, false);
  // Pehle share se bani cheezein + backup banner + atka input.
  get('share-card').hidden = false;
  get('share-link').hidden = false; get('share-link').value = 'PURANA-LINK';
  get('share-qr').hidden = false;
  get('share-qr-zoom').hidden = false;
  get('backup-banner').hidden = false;
  get('backup-banner').innerHTML = 'purana naam';
  app.input.right = true;
  els.get('new-game').click();
  await ticks(12);
  assert.equal(app.session.mode, 'edit');
  assert.equal(app.editor.game.name, 'Naya Game');
  assert.equal(get('win-share').hidden, true, 'jeet prompt naye game par nahi');
  assert.equal(get('tutorial').hidden, true, 'tutorial panel gaya');
  assert.equal(get('tutorial').innerHTML, '');
  assert.equal(get('share-card').hidden, true);
  assert.equal(get('share-link').hidden, true);
  assert.equal(get('share-link').value, '', 'purana link saaf');
  assert.equal(get('share-qr').hidden, true);
  assert.equal(get('share-qr-zoom').hidden, true);
  assert.equal(get('backup-banner').hidden, true, 'purane naam ka banner gaya');
  assert.deepEqual(app.input, { left: false, right: false, jump: false });
  await setLang(els, 'en');
  assert.equal(get('tutorial').hidden, true, 'bhasha par tutorial na jage');
});

test('bug: template load ke baad purana remix na jage', async () => {
  const { app, els, get } = bootFake({ hash: shareHash(makeGame('Shared Purana')) });
  await ticks(12);
  assert.equal(app.session.mode, 'play', 'boot share-link play mein');
  assert.equal(get('remix').hidden, false);
  tplBtn(els, 'template-use').click();
  await ticks();
  const tplName = app.editor.game.name;
  assert.equal(app.session.mode, 'edit');
  assert.equal(get('remix').hidden, true, 'purana remix button gaya');
  assert.equal(get('landing-share-notice').hidden, true, 'purana notice gaya');
  get('remix').click(); // chhupa button kisi tarah dab bhi jaaye
  await ticks();
  assert.equal(app.editor.game.name, tplName, 'purana shared game wapas nahi');
});

test('bug: undo/redo play se bahar laaye, screen sach bole', async () => {
  const { app, els, get } = bootFake();
  await ticks(12);
  paintTile(app.editor, 'solid', 5, 5, 2);
  const tile = () => app.editor.game.layers.solid[5 * app.editor.game.width + 5];
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  els.get('validate').click(); // play mein card khula
  await ticks(12);
  assert.equal(get('card').hidden, false);
  els.get('undo').click();
  await ticks();
  assert.equal(tile(), 0, 'undo hua');
  assert.equal(app.session.mode, 'edit', 'undo play se bahar laaye');
  assert.equal(app.session.sim, null);
  assert.equal(get('card').hidden, true, 'purana card gaya');
  assert.match(els.get('status').textContent, /बनाओ/, 'HUD ki jagah edit status');
  els.get('mode').click(); // phir play
  assert.equal(app.session.mode, 'play');
  els.get('redo').click();
  await ticks();
  assert.equal(tile(), 2, 'redo hua');
  assert.equal(app.session.mode, 'edit', 'redo bhi play se bahar laaye');
  // Khaali history par undo play na tode.
  const two = bootFake();
  await ticks(12);
  two.els.get('mode').click();
  two.els.get('undo').click();
  await ticks();
  assert.equal(two.app.session.mode, 'play', 'kuch undo nahi to play bacha');
});

test('bug: keyboard cursor kinare load hue game ke hon', async () => {
  const { app, els } = bootFake();
  await ticks();
  const small = await app.store.saveProject(makeGame('Chhota', 10, 6));
  const big = await app.store.saveProject(makeGame('Bada', 40, 20));
  await setLang(els, 'en'); // projects refresh + English status
  els.get('projects').value = small.id;
  els.get('projects').fire('change', {});
  await ticks();
  assert.equal(app.editor.game.name, 'Chhota');
  const canvas = els.get('game');
  const key = (k) => canvas.fire('keydown', { key: k, code: k, preventDefault() {} });
  key('End');
  assert.match(els.get('status').textContent, /column 10, row 1/);
  for (let i = 0; i < 15; i++) key('ArrowDown');
  assert.match(els.get('status').textContent, /column 10, row 6/,
    'cursor chhote game ke bahar na jaaye');
  els.get('projects').value = big.id;
  els.get('projects').fire('change', {});
  await ticks();
  assert.equal(app.editor.game.name, 'Bada');
  key('End');
  assert.match(els.get('status').textContent, /column 40/,
    'bade game ka dahina kinara mile');
});

test('bug: edit mein khula card load par band ho', async () => {
  const { app, els, get } = bootFake();
  await ticks(12);
  els.get('validate').click();
  await ticks(12);
  assert.equal(get('card').hidden, false, 'validate card khula');
  tplBtn(els, 'template-use').click();
  await ticks();
  assert.equal(get('card').hidden, true, 'purane game ka card gaya');
  assert.equal(app.session.mode, 'edit');
  // Template apna tutorial panel adopt ke baad lagata hai — woh bache.
  assert.equal(get('tutorial').hidden, false, 'template tutorial dikha');
  assert.match(get('tutorial').innerHTML, /सीखो/);
});

test('bug: template listen button load ke baad sach bole', async () => {
  const { els } = bootFake();
  await ticks(12);
  const listen = tplBtn(els, 'template-listen');
  assert.ok(listen, 'listen button mila');
  listen.click();
  await ticks();
  assert.equal(listen.getAttribute('aria-pressed'), 'true');
  assert.match(listen.textContent, /⏹/);
  tplBtn(els, 'template-use').click(); // adopt dhun band karta hai
  await ticks();
  assert.equal(listen.getAttribute('aria-pressed'), 'false',
    'dhun band to button bhi band bole');
  assert.match(listen.textContent, /🎵/);
  assert.doesNotMatch(listen.getAttribute('aria-label'), /बंद/);
});

test('draft restore play se bahar, discard play na tode', async () => {
  const draft = makeGame('Draft Game');
  const seed = {
    [DRAFT_STORAGE_KEY]: JSON.stringify({ game: draft, savedAt: 1, projectId: null }),
    [SESSION_FLAG_KEY]: JSON.stringify(
      { state: 'open', sessionId: 'purana', startedAt: 1, heartbeatAt: 1, endedAt: null }),
  };
  const one = bootFake({ seed });
  await ticks(12);
  one.els.get('mode').click();
  assert.equal(one.app.session.mode, 'play');
  one.get('draft-banner').children[1].click(); // restore
  await ticks(12);
  assert.equal(one.app.editor.game.name, 'Draft Game');
  assert.equal(one.app.session.mode, 'edit');
  assert.equal(one.app.session.sim, null);
  assert.equal(one.get('draft-banner').hidden, true);
  assert.doesNotMatch(one.els.get('status').textContent, /सिक्के/,
    'HUD ki jagah restore status');

  const two = bootFake({ seed });
  await ticks(12);
  two.els.get('mode').click();
  two.get('draft-banner').children[2].click(); // discard
  await ticks();
  assert.equal(two.app.session.mode, 'play', 'discard play na tode');
  assert.notEqual(two.app.editor.game.name, 'Draft Game');
});

test('tutorial/template-remix/first-visit remix play se bahar laayein', async () => {
  const { app, els, get } = bootFake();
  await ticks(12);
  els.get('mode').click();
  tplBtn(els, 'tutorial-use').click();
  await ticks();
  assert.equal(app.session.mode, 'edit', 'tutorial shuru play se bahar');
  assert.equal(get('tutorial').hidden, false, 'tutorial panel naya');
  const tutName = app.editor.game.name;
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  tplBtn(els, 'template-remix').click();
  await ticks(12);
  assert.equal(app.session.mode, 'edit', 'template-remix play se bahar');
  assert.notEqual(app.editor.game.name, tutName);
  assert.equal(get('tutorial').hidden, true,
    'remix par purana tutorial panel nahi');
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  els.get('first-visit').fire('click', {
    target: { closest: () => ({ dataset: { action: 'remix' } }) },
  });
  await ticks(12);
  assert.equal(app.session.mode, 'edit', 'first-visit remix play se bahar');
  assert.match(app.editor.game.name, /Remix|रीमिक्स|mera version/i);
});

test('timer/HUD/RAF: load ke baad purana timer na chale', async () => {
  const { app, els, step, get, rafCount } = bootFake();
  await ticks(12);
  els.get('mode').click();
  const before = rafCount();
  for (let i = 0; i < 70; i++) step();
  assert.equal(rafCount() - before, 70, 'har frame ek hi RAF, dohra loop nahi');
  assert.ok(app.session.sim.timeLeft < 120, 'timer chal raha tha');
  assert.match(els.get('status').textContent, /⏱/);
  tplBtn(els, 'template-use').click();
  await ticks();
  assert.equal(app.session.mode, 'edit');
  assert.equal(app.session.sim, null, 'purana sim/timer gaya');
  const statusAfterLoad = els.get('status').textContent;
  assert.doesNotMatch(statusAfterLoad, /⏱/, 'HUD gaya, edit status aaya');
  for (let i = 0; i < 70; i++) step();
  assert.equal(els.get('status').textContent, statusAfterLoad,
    'edit frame purana HUD/timer na likhe');
  assert.equal(get('win-share').hidden, true);
  els.get('mode').click(); // naya play taaza shuru
  assert.equal(app.session.sim.score, 0);
  assert.equal(app.session.sim.won, false);
  // Pehle template ka timeLimitSec 0 hai — timer hi nahi, purana
  // 119 wala timer bhi nahi.
  assert.equal(app.editor.game.settings.timeLimitSec, 0);
  assert.equal(app.session.sim.timeLeft, null, 'timer naye game ka (koi nahi)');
});

test('bug: bhasha badalne par daba touch button input na atkaaye', async () => {
  const { app, els, get } = bootFake();
  await ticks(12);
  const rightBtn = get('touch').children.find((b) => b.dataset.touch === 'right');
  assert.ok(rightBtn, 'touch right button mila');
  rightBtn.fire('pointerdown', { pointerId: 1, preventDefault() {} });
  assert.equal(app.input.right, true, 'button daba');
  await setLang(els, 'en'); // touch button dobara bante hain
  assert.equal(app.input.right, false, 'purana daba button input chhode');
});

test('remix: save indicator sach bole, notice/button jaayein', async () => {
  const { app, els, get } = bootFake({ hash: shareHash(makeGame('Shared X')) });
  await ticks(12);
  assert.equal(app.session.mode, 'play');
  get('save-status').textContent = 'PURANA ERROR';
  get('remix').click();
  await ticks(12);
  assert.equal(app.session.mode, 'edit', 'remix play se bahar');
  assert.match(app.editor.game.name, /Shared X/);
  assert.notEqual(get('save-status').textContent, 'PURANA ERROR',
    'indicator purana error na atkaaye');
  assert.match(get('save-status').textContent, /सेव|saved/i);
  assert.ok(els.get('projects').value, 'remix project chuna dikhe');
  assert.equal(get('remix').hidden, true);
  assert.equal(get('landing-share-notice').hidden, true);
});

test('source pin: kendriya safai, hashchange, ek hi RAF loop', () => {
  const adopt = appSrc.match(/function adoptGame[\s\S]*?\n  \}/)[0];
  assert.match(adopt, /tutorialView = null;/);
  assert.match(adopt, /winShareEl\.hidden = true/);
  assert.match(adopt, /hideShareCard\(\); hideBackup\(\);/);
  assert.match(adopt, /sharedGame = null;/);
  assert.match(adopt, /input\.left = false; input\.right = false; input\.jump = false;/);
  assert.match(adopt, /syncKeysToGame\(\);/);
  assert.match(adopt, /else hideCard\(false\);/);
  assert.match(appSrc, /addEventListener\('hashchange'/);
  assert.match(appSrc, /function openShareLanding\(landing\)/);
  assert.match(appSrc, /historyTopUsable\(editor\.undoStack\)\) exitPlayForEdit\(\)/);
  assert.match(appSrc, /historyTopUsable\(editor\.redoStack\)\) exitPlayForEdit\(\)/);
  assert.equal((appSrc.match(/requestAnimationFrame\(frame\)/g) ?? []).length, 2,
    'frame ke andar ek + boot par ek, dohra loop nahi');
  assert.doesNotMatch(appSrc, /setInterval\(/, 'timer RAF se hi chalta hai');
});
