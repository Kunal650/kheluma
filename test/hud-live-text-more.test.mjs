// Task 237 (Wave 35): HUD live-text kinare aur.
// Wave 33-34 ka guard (setLiveText sirf badlaav par) aage jaancha:
// editor play/edit HUD, validate dobara, keyboard announcement,
// jeet/haar, bhasha badalna, ek hi text dobara, khaali text,
// tez badlaav. Fake-DOM write-count hi announcement ka proxy hai.
// Real screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED hai.
// Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, createDemoGame } from '../src/app.js';
import { hudText, endTextFor } from '../src/sim.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ fake DOM
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = '';
    this.textWrites = []; this.htmlWrites = []; this.replaceCount = 0;
    this.appendCount = 0; this._dismiss = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this.textWrites.push(String(v)); this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.htmlWrites.push(String(v)); this._html = String(v);
    this.children = []; // asal DOM innerHTML par purane child hatata hai
    this._dismiss = new El('dismiss');
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  removeAttribute(k) { if (this.attrs) delete this.attrs[k]; }
  appendChild(c) { this.appendCount += 1; this.children.push(c); return c; }
  append(...c) { this.appendCount += 1; this.children.push(...c); }
  replaceChildren(...c) { this.replaceCount += 1; this.children = [...c]; }
  querySelectorAll(sel) { return sel === 'button' ? [...this.children] : []; }
  querySelector() { return this._dismiss; }
  contains() { return false; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} select() {} scrollIntoView() {}
  click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
  clearLogs() {
    this.textWrites = []; this.htmlWrites = [];
    this.replaceCount = 0; this.appendCount = 0;
  }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice',
]);
function bootFake({ seed = {} } = {}) {
  const els = new Map();
  const store = new Map(Object.entries({
    'kheluma-onboarding-seen-v1': 'skipped', ...seed,
  }));
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(`tool-${tool}`); b.dataset.tool = tool; return b;
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    activeElement: null,
    getElementById(id) {
      if (!els.has(id)) {
        const el = new El(id);
        if (HIDDEN_AT_BOOT.has(id)) el.hidden = true;
        els.set(id, el);
      }
      return els.get(id);
    },
    createElement() { return new El(); },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  let rafCb = null;
  const armRaf = () => { globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; }; };
  armRaf();
  const app = boot(doc);
  let now = performance.now();
  const stepFrame = (advanceMs = 16.7) => {
    now += advanceMs;
    const cb = rafCb; rafCb = null; armRaf();
    if (cb) cb(now);
  };
  const setLang = (code) => {
    const lang = doc.getElementById('lang');
    lang.value = code; lang.fire('change', {});
  };
  return { app, els, view, toolBtns, stepFrame, setLang, getEl: (id) => doc.getElementById(id) };
}
const noConsecutiveDup = (writes, label) => {
  for (let i = 1; i < writes.length; i++) {
    assert.notEqual(writes[i], writes[i - 1],
      `${label}: wahi text lagataar do baar: ${JSON.stringify(writes)}`);
  }
};
const draftSeed = () => {
  const game = createDemoGame(); game.name = 'Adhura Game';
  return {
    'kheluma-draft-v1': JSON.stringify({ game, savedAt: 1, projectId: null }),
    'kheluma-session-flag-v1': JSON.stringify({
      state: 'open', sessionId: 'purana', startedAt: 1, heartbeatAt: 1, endedAt: null,
    }),
  };
};

// ------------------------------------------------------- draft banner
test('draft banner: boot par ek hi render, bhasha badle to ek, wahi bhasha/pageshow par nahi', async () => {
  const { els, view, setLang } = bootFake({ seed: draftSeed() });
  await settle();
  const banner = els.get('draft-banner');
  assert.equal(banner.hidden, false, 'draft banner dikha');
  assert.equal(banner.appendCount, 1,
    `boot par banner ${banner.appendCount} baar render (applyLang dobara na kare)`);
  assert.match(banner.children[0].textContent, /अधूरा काम/);
  banner.clearLogs();
  view.fire('pageshow', { persisted: true });
  assert.equal(banner.appendCount, 0, 'bfcache pageshow par wahi banner dobara nahi');
  setLang('hi'); // wahi bhasha
  assert.equal(banner.appendCount, 0, 'wahi bhasha par banner dobara nahi');
  setLang('en');
  assert.equal(banner.appendCount, 1, 'bhasha badli to ek render');
  assert.match(banner.children[0].textContent, /unfinished work/i);
  banner.clearLogs();
  setLang('en');
  assert.equal(banner.appendCount, 0, 'phir wahi bhasha: koi render nahi');
  // Discard ab bhi kaam kare, uske baad bhasha badalne par banner na jage.
  banner.children[2].click();
  assert.equal(banner.hidden, true, 'discard se band');
  banner.clearLogs();
  setLang('hi');
  assert.equal(banner.hidden, true);
  assert.equal(banner.appendCount, 0, 'band banner bhasha par dobara nahi khulta');
});

test('draft banner nahi hai to boot par khaali innerHTML baar-baar nahi', async () => {
  const { els } = bootFake();
  await settle();
  const banner = els.get('draft-banner');
  assert.equal(banner.hidden, true);
  assert.ok(banner.htmlWrites.length <= 1,
    `chhupa banner ${banner.htmlWrites.length} baar saaf hua: ${JSON.stringify(banner.htmlWrites)}`);
});

// ------------------------------------------------------------ validate
test('validate dobara (card khula, wahi result): card duplicate nahi, status stale "jaanch" nahi', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status'); const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  assert.equal(card.hidden, false);
  status.clearLogs(); card.clearLogs();
  els.get('validate').click(); // card khula hai, wahi result
  await settle(80);
  assert.deepEqual(card.htmlWrites, [], 'wahi result card dobara nahi likha');
  assert.doesNotMatch(status.textContent, /जाँच हो रही है/,
    'jaanch khatm, status par stale "ho rahi hai" nahi');
  assert.match(status.textContent, /✅|❌/,
    'card dobara announce nahi hua to result status mein ek baar aaye');
  noConsecutiveDup(status.textWrites, 'validate dobara');
});

test('validate dobara (card khula, result badla): card update, status stale nahi', async () => {
  const { app, els } = bootFake();
  await settle();
  const status = els.get('status'); const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  app.editor.game.entities = app.editor.game.entities
    .filter((e) => e.type !== 'goal' && e.type !== 'start');
  status.clearLogs(); card.clearLogs();
  els.get('validate').click();
  await settle(80);
  assert.equal(card.htmlWrites.length, 1, 'badla result card mein ek baar');
  assert.match(card.innerHTML, /❌/);
  assert.doesNotMatch(status.textContent, /जाँच हो रही है/,
    'card ne result sunaya, status stale "ho rahi hai" par na atke');
});

test('validate tez double-click: ek hi jaanch, ek hi card write', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status'); const card = els.get('card');
  status.clearLogs(); card.clearLogs();
  els.get('validate').click(); els.get('validate').click(); els.get('validate').click();
  await settle(80);
  assert.equal(status.textWrites.length, 1,
    `"jaanch" ek baar: ${JSON.stringify(status.textWrites)}`);
  assert.equal(card.htmlWrites.length, 1, 'card ek baar');
});

// ------------------------------------------------------------- bhasha
test('bhasha badalna edit mein: status/hint/preview ek-ek write, wahi bhasha par shunya', async () => {
  const { els, setLang } = bootFake();
  await settle();
  els.get('pan-toggle').click(); // pan hint dikhe
  // Fake DOM select value khud nahi bharta: asal option value rakho
  // taaki rule-preview Hindi sentence bane (bhasha par badle).
  els.get('rule-when').value = 'coinCollected';
  els.get('rule-then').value = 'addLife';
  els.get('rule-then-params').fire('input', {});
  const watched = ['status', 'palette-hint', 'pan-hint', 'rule-preview']
    .map((id) => els.get(id));
  for (const el of watched) el.clearLogs();
  setLang('en');
  const [status, paletteHint, panHint, preview] = watched;
  assert.equal(status.textWrites.length, 1, JSON.stringify(status.textWrites));
  assert.match(status.textContent, /Edit/);
  assert.equal(paletteHint.textWrites.length, 1, JSON.stringify(paletteHint.textWrites));
  assert.equal(panHint.textWrites.length, 1, JSON.stringify(panHint.textWrites));
  assert.doesNotMatch(panHint.textContent, /[\u0900-\u097F]/, 'pan hint English mein');
  assert.equal(preview.textWrites.length, 1, JSON.stringify(preview.textWrites));
  for (const el of watched) el.clearLogs();
  setLang('en'); // wahi bhasha dobara
  for (const el of watched) {
    assert.deepEqual(el.textWrites, [], `${el.id} wahi bhasha par dobara likha`);
  }
  setLang('hinglish');
  assert.equal(status.textWrites.length, 1);
  assert.match(status.textContent, /Banao/);
});

test('bhasha badalna play HUD mein: HUD ek write nayi bhasha mein, frame spam nahi', async () => {
  const { app, els, setLang, stepFrame } = bootFake();
  await settle();
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  const status = els.get('status');
  status.clearLogs();
  setLang('en');
  assert.equal(status.textWrites.length, 1, JSON.stringify(status.textWrites));
  assert.match(status.textContent, /Coins/, 'HUD English mein');
  status.clearLogs();
  for (let i = 0; i < 30; i++) stepFrame();
  noConsecutiveDup(status.textWrites, 'play HUD bhasha ke baad');
  assert.ok(status.textWrites.length <= 1,
    `30 frame mein ${status.textWrites.length} writes`);
  setLang('en');
  noConsecutiveDup(status.textWrites, 'wahi bhasha play');
});

test('tutorial dikh raha ho to bhasha badalne par steps nayi bhasha mein, ek write', async () => {
  const { els, setLang } = bootFake();
  await settle(120); // renderTemplates async hai
  const list = els.get('template-list');
  const useBtn = list.children
    .flatMap((c) => c.children)
    .find((b) => b.dataset?.action === 'template-use');
  assert.ok(useBtn, 'template-use button mila');
  useBtn.click();
  await settle();
  const tut = els.get('tutorial');
  assert.equal(tut.hidden, false, 'tutorial dikha');
  assert.match(tut.innerHTML, /[\u0900-\u097F]/, 'pehle Hindi steps');
  tut.clearLogs();
  setLang('en');
  assert.equal(tut.htmlWrites.length, 1,
    `bhasha badli to tutorial ek baar: ${tut.htmlWrites.length}`);
  assert.doesNotMatch(tut.innerHTML, /ट्यूटोरियल|कदम/, 'tutorial heading/steps English mein');
  tut.clearLogs();
  setLang('en');
  assert.deepEqual(tut.htmlWrites, [], 'wahi bhasha par tutorial dobara nahi');
});

// ----------------------------------------------------------- jeet/haar
test('jeet: end text ek baar, win-share ek baar, 60 frame mein duplicate nahi', async () => {
  const { app, els, stepFrame, setLang } = bootFake();
  await settle();
  els.get('mode').click();
  const status = els.get('status'); const winShare = els.get('win-share');
  status.clearLogs(); winShare.clearLogs();
  app.session.sim.won = true;
  for (let i = 0; i < 60; i++) stepFrame();
  assert.equal(status.textWrites.length, 1,
    `jeet ek baar: ${JSON.stringify(status.textWrites)}`);
  assert.match(status.textContent, /मंज़िल मिल गई/);
  assert.equal(winShare.hidden, false, 'win-share dikha');
  assert.equal(winShare.appendCount, 1,
    `win-share ${winShare.appendCount} baar render`);
  // Wahi bhasha dobara: win-share/status dobara nahi.
  status.clearLogs(); winShare.clearLogs();
  setLang('hi');
  assert.deepEqual(status.textWrites, [], 'wahi bhasha par jeet dobara nahi');
  assert.equal(winShare.appendCount, 0, 'wahi bhasha par win-share dobara render nahi');
  // Bhasha badli: dono ek-ek baar nayi bhasha mein.
  setLang('en');
  assert.equal(status.textWrites.length, 1, JSON.stringify(status.textWrites));
  assert.match(status.textContent, /reached the goal/);
  assert.equal(winShare.appendCount, 1, 'win-share English mein ek render');
});

test('haar: end text ek baar, win-share nahi, edit wapas par HUD saaf', async () => {
  const { app, els, stepFrame } = bootFake();
  await settle();
  els.get('mode').click();
  const status = els.get('status');
  status.clearLogs();
  app.session.sim.dead = true;
  for (let i = 0; i < 60; i++) stepFrame();
  assert.equal(status.textWrites.length, 1,
    `haar ek baar: ${JSON.stringify(status.textWrites)}`);
  assert.match(status.textContent, /फिर कोशिश/);
  assert.equal(els.get('win-share').hidden, true, 'haar par win-share nahi');
  els.get('mode').click(); // edit wapas
  assert.match(status.textContent, /बनाओ/, 'edit-label wapas, haar text stale nahi');
});

test('khaali/space end-text aur HUD label: default text aaye, space-only announcement nahi', () => {
  const won = { won: true, dead: false, score: 0, lives: 3, timeLeft: 9,
    game: { settings: { endText: { win: '   ', lose: '' },
      hud: { scoreLabel: '  ', livesLabel: ' ', timerLabel: '\t' } } } };
  assert.equal(endTextFor(won, { won: 'WON', dead: 'DEAD' }), 'WON',
    'space-only jeet text default par gire');
  assert.equal(endTextFor({ ...won, won: false, dead: true },
    { won: 'WON', dead: 'DEAD' }), 'DEAD', 'khaali haar text default par gire');
  const hud = hudText(won, { score: 'Coins' });
  assert.match(hud, /Coins: 0/, 'space-only score label default par gire');
  assert.match(hud, /❤️ 3/, 'space-only lives label default par gire');
  assert.match(hud, /⏱ 9/, 'space-only timer label default par gire');
  // Asli custom text waisa hi rahe (trim sirf jaanch ke liye).
  const custom = { ...won, game: { settings: { endText: { win: ' शाबाश! ' } } } };
  assert.equal(endTextFor(custom, { won: 'WON' }), ' शाबाश! ');
});

test('HUD sab band (khaali HUD): status ek baar khaali, jeet phir bhi sunaye', async () => {
  const { app, els, stepFrame } = bootFake();
  await settle();
  app.editor.game.settings = { ...app.editor.game.settings,
    hud: { showScore: false, showLives: false, showTimer: false },
    endText: { win: '   ', lose: '' } };
  const status = els.get('status');
  status.clearLogs();
  els.get('mode').click(); // play, HUD khaali
  assert.deepEqual(status.textWrites, [''],
    `khaali HUD ek baar: ${JSON.stringify(status.textWrites)}`);
  for (let i = 0; i < 30; i++) stepFrame();
  assert.deepEqual(status.textWrites, [''], 'khaali HUD frame-frame nahi likhta');
  app.session.sim.won = true;
  stepFrame();
  assert.match(status.textContent, /मंज़िल मिल गई/,
    'space-only custom jeet text ke badle default jeet sunaye');
});

// ------------------------------------------------------------- keyboard
test('keyboard tez badlaav: har key ek write, duplicate nahi; wahi undo dobara chup, beech mein key ho to phir sunaye', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status'); const canvas = els.get('game');
  const key = (k, extra = {}) => canvas.fire('keydown',
    { key: k, preventDefault() {}, ...extra });
  status.clearLogs();
  for (let i = 0; i < 20; i++) { key('ArrowRight'); key('ArrowLeft'); }
  assert.equal(status.textWrites.length, 40,
    `40 key = 40 write: ${status.textWrites.length}`);
  noConsecutiveDup(status.textWrites, 'keyboard tez');
  key('z', { ctrlKey: true });
  assert.match(status.textContent, /वापस किया/);
  const n = status.textWrites.length;
  key('z', { ctrlKey: true }); key('z', { ctrlKey: true });
  assert.equal(status.textWrites.length, n,
    'wahi "वापस किया" lagataar dobara nahi (ek hi text dobara wala niyam)');
  key('ArrowRight');
  key('z', { ctrlKey: true });
  assert.match(status.textContent, /वापस किया/,
    'beech mein doosri announcement ke baad undo phir sunaye');
});

test('play mein editor keyboard announcement nahi ghusta', async () => {
  const { app, els } = bootFake();
  await settle();
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  const status = els.get('status');
  status.clearLogs();
  els.get('game').fire('keydown', { key: 'ArrowRight', preventDefault() {} });
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.deepEqual(status.textWrites, [], 'play mein cursor announcement nahi');
  assert.equal(els.get('card').hidden, true, 'play mein help card nahi khula');
});

// ------------------------------------------------------ khaali / tez HUD
test('pan hint khaali hona: band ek baar khaali, dobara band chup, phir on wahi hint phir sunaye', async () => {
  const { els, setLang } = bootFake();
  await settle();
  const panHint = els.get('pan-hint');
  els.get('pan-toggle').click();
  const hint = panHint.textContent;
  assert.notEqual(hint, '');
  panHint.clearLogs();
  els.get('pan-toggle').click(); // band
  assert.deepEqual(panHint.textWrites, [''], 'khaali ek baar');
  setLang('hi'); // wahi bhasha, pan band hi hai
  assert.deepEqual(panHint.textWrites, [''], 'khaali dobara nahi likha');
  els.get('pan-toggle').click(); // phir on
  assert.deepEqual(panHint.textWrites, ['', hint],
    'khaali ke baad wahi hint phir announce ho');
});

test('tez HUD badlaav: score/timer har asal badlaav ek write, wahi value par shunya', async () => {
  const { app, els, stepFrame } = bootFake();
  await settle();
  els.get('mode').click();
  const status = els.get('status');
  const sim = app.session.sim;
  sim.timeLeft = 100; sim.score = 0;
  stepFrame();
  status.clearLogs();
  for (let i = 0; i < 10; i++) stepFrame(1); // wahi second, chhote frame
  assert.deepEqual(status.textWrites, [],
    `wahi HUD value par writes: ${JSON.stringify(status.textWrites)}`);
  for (let s = 1; s <= 5; s++) { sim.score = s * 10; stepFrame(1); }
  assert.equal(status.textWrites.length, 5,
    `score ke 5 badlaav = 5 write: ${JSON.stringify(status.textWrites)}`);
  noConsecutiveDup(status.textWrites, 'tez score');
  assert.match(status.textContent, /50/);
  status.clearLogs();
  for (const t of [98.4, 97.4, 96.4]) { sim.timeLeft = t; stepFrame(1); }
  assert.equal(status.textWrites.length, 3,
    `timer ke 3 second-badlaav = 3 write: ${JSON.stringify(status.textWrites)}`);
  noConsecutiveDup(status.textWrites, 'tez timer');
});

test('backup banner: wahi bhasha par dobara render nahi, bhasha badle to ek', async () => {
  const { els, setLang } = bootFake();
  await settle();
  const canvas = els.get('game');
  canvas.fire('pointerdown', { pointerId: 1, clientX: 100, clientY: 100, preventDefault() {} });
  canvas.fire('pointerup', { pointerId: 1 });
  await settle();
  els.get('mode').click(); els.get('mode').click(); // session-end reminder
  await settle(80);
  const banner = els.get('backup-banner');
  assert.equal(banner.hidden, false, 'backup banner dikha');
  banner.clearLogs();
  setLang('hi');
  await settle(80);
  assert.equal(banner.replaceCount, 0, 'wahi bhasha par backup banner dobara nahi');
  setLang('en');
  await settle(80);
  assert.equal(banner.replaceCount, 1, 'bhasha badli to backup banner ek render');
});

// ---------------------------------------------------------- source audit
test('source: exporter card guard + setLiveText khaali/undefined suraksha', () => {
  const exporter = read('src/exporter.js');
  assert.match(exporter, /cardOpen && !cardEl\.hidden && cardEl\.innerHTML === /,
    'export showCard wahi card dobara nahi likhe (app jaisa guard)');
  assert.match(exporter, /if \(cardEl\.innerHTML !== ''\) cardEl\.innerHTML = '';/,
    'export hideCard khaali card baar-baar saaf na kare (restart spam)');
  const app = read('src/app.js');
  assert.match(app, /text \?\? ''/,
    'setLiveText undefined/null ko "undefined" announce na kare');
});
