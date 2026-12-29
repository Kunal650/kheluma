// Wave 45 Task 287: select sync ke aur kinare — bhasha
// badalna, template/remix load, draft restore, keyboard se
// select badalna, disabled select, value jo options mein
// nahi. Wave 43/44 (Task 277/282) ne adopt/undo/redo,
// projects refresh, current-size, rule-param, theme/music/
// size fail-resync bandhe the. Yahan mile asal bug:
// 1. Play mode mein projects select se game load ya import
//    karne par editor naya game le leta tha par session purana
//    game khelta rehta tha — select naya game, screen purana.
//    Baaki har adopt raasta (template/remix/new/draft) play
//    se bahar laata tha; project/import nahi. Fix adoptGame
//    ke andar kendriya hai.
// 2. rule-when/then ki value options mein na ho (bogus/future
//    mein hata event) to bhasha badalne par asal browser mein
//    select blank (selectedIndex -1) ho jaata tha; fb-return
//    bogus value bhi waisi hi atki rehti thi. Ab dono pehli
//    sahi value par lautein, sahi choice bachi rehti hai.
// Baaki kinare pin hain: draft restore/discard, template-
// remix/tutorial/first-visit remix load, chalti project load
// ke beech template, keyboard par game-keys select ko na
// rokein, koi select disabled nahi aur disabled par bhi sync
// value likhta hai, bogus lang/theme/music lautein.
// Sach: real phone/screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { applyLangTo } from '../src/apply-lang.js';
import { attachKeyboard, createInputState, isFormControlKeyEvent } from '../src/input.js';
import { RULE_EVENTS, RULE_ACTIONS } from '../src/rules.js';
import { DRAFT_STORAGE_KEY, SESSION_FLAG_KEY } from '../src/draft-recovery.js';

const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 6) => { for (let i = 0; i < n; i++) await tick(); };

class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this._innerHTML = ''; this.width = 1024; this.height = 448;
    this.disabled = false;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) { // asal DOM: '' likhne se bachche bhi jaate hain
    this._innerHTML = v;
    if (v === '') this.children = [];
  }
  get options() {
    return [...this.innerHTML.matchAll(/<option value="([^"]*)"/g)]
      .map((m) => ({ value: m[1] }));
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener() {}
  setAttribute() {} getAttribute() { return null; } removeAttribute() {}
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  contains() { return false; }
  scrollIntoView() {}
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake({ hash = '', promptValue = null, seed = {} } = {}) {
  const els = new Map(); const m = new Map(Object.entries(seed));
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
    requestAnimationFrame: () => 0,
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    getElementById(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement() { return new El(); },
    querySelectorAll: () => [], querySelector: () => null,
  });
  doc.getElementById('rule-when').value = 'switchPressed';
  doc.getElementById('rule-then').value = 'openDoor';
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try { return { app: boot(doc), els, doc }; }
  finally { globalThis.requestAnimationFrame = realRaf; }
}
function makeGame(name, settings = {}) {
  const width = 28, height = 8;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[7 * width + x] = 1;
  return {
    version: 1, name, tileSize: 32, width, height,
    layers: {
      background: new Array(width * height).fill(0), solid,
      foreground: new Array(width * height).fill(0),
    },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: 6 },
      { id: 'switch-1', type: 'switch', x: 6, y: 6 },
      { id: 'door-1', type: 'door', x: 10, y: 6 },
      { id: 'goal-1', type: 'goal', x: 24, y: 6 },
    ],
    settings: { lives: 3, theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.6, ...settings },
    rules: [],
  };
}
async function setLang(els, lang) {
  els.get('lang').value = lang;
  els.get('lang').fire('change', {});
  await ticks();
}
function templateButtons(els) {
  return els.get('template-list').children.flatMap((c) => c.children);
}
function draftSeed(game, projectId) {
  return {
    [DRAFT_STORAGE_KEY]: JSON.stringify({ game, savedAt: 1, projectId }),
    [SESSION_FLAG_KEY]: JSON.stringify(
      { state: 'open', sessionId: 'purana', startedAt: 1, heartbeatAt: 1, endedAt: null }),
  };
}

test('bug: play mode mein projects select load screen bhi badle', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en'); // projects refresh
  els.get('mode').click(); // play: demo session mein
  assert.equal(app.session.mode, 'play');
  els.get('projects').value = a.id;
  els.get('projects').fire('change', {});
  await ticks();
  assert.equal(app.editor.game.name, 'Game A');
  assert.equal(app.session.mode, 'edit',
    'select naya game bole aur screen purana na khele');
  assert.equal(els.get('projects').value, a.id);
  assert.equal(els.get('theme-select').value, 'haveli');
  assert.equal(els.get('music-select').value, 'pahad-dhun');
  assert.match(els.get('level-size').innerHTML, /\(28×8\)/);
});

test('bug: play mode mein import screen bhi badle', async () => {
  const { app, els } = bootFake();
  await ticks();
  els.get('mode').click();
  assert.equal(app.session.mode, 'play');
  const input = els.get('import-file');
  input.files = [{
    size: 10,
    text: async () => JSON.stringify(
      makeGame('Imported Game', { theme: 'mela', music: 'mela-dhun' })),
  }];
  input.fire('change', {});
  await ticks(10);
  assert.equal(app.editor.game.name, 'Imported Game');
  assert.equal(app.session.mode, 'edit');
  assert.equal(els.get('theme-select').value, 'mela');
  assert.equal(els.get('music-select').value, 'mela-dhun');
  assert.ok(els.get('projects').value, 'import autosave id chuni dikhe');
});

test('bug: options mein na hone wali rule/fb value bhasha par laute', async () => {
  const { els } = bootFake();
  await ticks();
  els.get('rule-when').value = 'bogus-event';
  els.get('rule-then').value = 'bogus-action';
  els.get('fb-return').value = 'bogus';
  await setLang(els, 'en');
  assert.equal(els.get('rule-when').value, RULE_EVENTS[0].id,
    'blank select nahi, pehla sahi event');
  assert.equal(els.get('rule-then').value, RULE_ACTIONS[0].id);
  assert.equal(els.get('fb-return').value, '');
  // Sahi choice bhasha badalne par bachi rehti hai.
  els.get('rule-when').value = 'switchPressed';
  els.get('rule-then').value = 'addScore';
  els.get('fb-return').value = 'haan';
  await setLang(els, 'hinglish');
  assert.equal(els.get('rule-when').value, 'switchPressed');
  assert.equal(els.get('rule-then').value, 'addScore');
  assert.equal(els.get('fb-return').value, 'haan');
});

test('bhasha: bogus stored/chuni lang Hindi par laute, select sach bole', async () => {
  const { els, doc } = bootFake({ seed: { 'kheluma-lang': 'xx-bogus' } });
  await ticks();
  assert.equal(els.get('lang').value, 'hi');
  assert.equal(doc.documentElement.lang, 'hi');
  els.get('lang').value = 'bogus';
  els.get('lang').fire('change', {});
  await ticks();
  assert.equal(els.get('lang').value, 'hi');
  assert.equal(doc.documentElement.lang, 'hi');
});

test('bhasha: fb-return option text badle, chuni value wahi', () => {
  const opts = { '': new El(), haan: new El(), na: new El() };
  const fb = new El('fb-return'); fb.value = 'haan';
  const doc = {
    getElementById: (id) => (id === 'fb-return' ? fb : null),
    querySelector: (sel) => {
      const m = sel.match(/^#fb-return option\[value="(.*)"\]$/);
      return m ? opts[m[1]] : null;
    },
    querySelectorAll: () => [],
  };
  applyLangTo(doc, 'en');
  assert.equal(fb.value, 'haan', 'text binding value na mitaaye');
  assert.ok(opts.haan.textContent && !/[\u0900-\u097F]/.test(opts.haan.textContent));
  applyLangTo(doc, 'hi');
  assert.equal(fb.value, 'haan');
  assert.match(opts.haan.textContent, /[\u0900-\u097F]/);
});

test('draft restore: bhasha ke baad bhi select draft ke, ghost id bache', async () => {
  const draft = makeGame('Draft Game', { theme: 'mela', music: undefined });
  delete draft.settings.music;
  const { app, els } = bootFake({ seed: draftSeed(draft, 'ghost-draft-id') });
  await ticks();
  assert.equal(els.get('draft-banner').hidden, false);
  await setLang(els, 'en'); // banner nayi bhasha mein phir bane
  const restoreBtn = els.get('draft-banner').children[1];
  assert.match(restoreBtn.textContent, /bring it back/i);
  restoreBtn.click();
  await ticks(10);
  assert.equal(app.editor.game.name, 'Draft Game');
  assert.equal(app.session.mode, 'edit');
  assert.equal(els.get('theme-select').value, 'mela');
  assert.equal(els.get('music-select').value, 'none', 'music gayab = none sach');
  assert.match(els.get('level-size').innerHTML, /\(28×8\)/);
  assert.equal(els.get('projects').value, 'ghost-draft-id',
    'draft ki id autosave se list mein aakar chuni dikhe');
  assert.match(els.get('projects').innerHTML, /Draft Game/);
});

test('draft discard/play-restore: select asal game ke hi rahein', async () => {
  const draft = makeGame('Draft Game', { theme: 'mela', music: 'mela-dhun' });
  const one = bootFake({ seed: draftSeed(draft, null) });
  await ticks();
  one.els.get('draft-banner').children[2].click(); // discard
  await ticks();
  assert.notEqual(one.app.editor.game.name, 'Draft Game');
  assert.equal(one.els.get('theme-select').value, 'gali');
  assert.equal(one.els.get('music-select').value, 'gali-dhun');
  assert.equal(one.els.get('level-size').value, 'beech');

  const two = bootFake({ seed: draftSeed(draft, null) });
  await ticks();
  two.els.get('mode').click(); // play demo
  assert.equal(two.app.session.mode, 'play');
  two.els.get('draft-banner').children[1].click(); // restore
  await ticks(10);
  assert.equal(two.app.editor.game.name, 'Draft Game');
  assert.equal(two.app.session.mode, 'edit');
  assert.equal(two.els.get('theme-select').value, 'mela');
  assert.ok(two.els.get('projects').value, 'bina id wala draft nayi id le');
});

test('template-remix/tutorial load: select naye game ke', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  els.get('projects').value = a.id;
  els.get('projects').fire('change', {});
  await ticks(10); // renderTemplates dynamic import
  const remixBtn = templateButtons(els)
    .find((b) => b.dataset.action === 'template-remix');
  assert.ok(remixBtn, 'template-remix button mila');
  remixBtn.click();
  await ticks(10);
  assert.notEqual(app.editor.game.name, 'Game A');
  assert.notEqual(els.get('projects').value, a.id);
  assert.ok(els.get('projects').value, 'remix autosave id chuni dikhe');
  assert.equal(els.get('theme-select').value,
    app.editor.game.settings.theme || 'gali');
  assert.equal(els.get('music-select').value,
    app.editor.game.settings.music || 'none');

  const tutBtn = templateButtons(els)
    .find((b) => b.dataset.action === 'tutorial-use');
  assert.ok(tutBtn, 'tutorial button mila');
  const before = els.get('projects').value;
  tutBtn.click();
  await ticks(10);
  assert.notEqual(els.get('projects').value, before);
  assert.ok(els.get('projects').value, 'tutorial autosave id chuni dikhe');
  assert.equal(els.get('theme-select').value,
    app.editor.game.settings.theme || 'gali');
  assert.equal(els.get('music-select').value,
    app.editor.game.settings.music || 'none');
});

test('first-visit remix: select remix ke, purani id nahi', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  els.get('projects').value = a.id;
  els.get('projects').fire('change', {});
  await ticks();
  els.get('first-visit').fire('click', {
    target: { closest: () => ({ dataset: { action: 'remix' } }) },
  });
  await ticks(10);
  assert.match(app.editor.game.name, /Remix|रीमिक्स|mera version/i);
  assert.notEqual(els.get('projects').value, a.id);
  assert.ok(els.get('projects').value);
  assert.equal(els.get('theme-select').value, 'haveli');
});

test('chalti project load ke beech template: purani load na jeete', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  await ticks(10);
  let resolveLoad;
  app.store.loadProject = () => new Promise((r) => { resolveLoad = r; });
  els.get('projects').value = a.id;
  els.get('projects').fire('change', {});
  const useBtn = templateButtons(els)
    .find((b) => b.dataset.action === 'template-use');
  assert.ok(useBtn);
  useBtn.click();
  await ticks(10);
  const templateName = app.editor.game.name;
  assert.notEqual(templateName, 'Game A');
  resolveLoad(makeGame('Game A'));
  await ticks();
  assert.equal(app.editor.game.name, templateName, 'stale load template na kuchle');
  assert.notEqual(els.get('projects').value, a.id);
});

test('keyboard: game keys select ko na rokein, change sync kare', async () => {
  for (const code of ['ArrowDown', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW']) {
    assert.equal(isFormControlKeyEvent(
      { code, target: { tagName: 'SELECT' } }), true, code);
  }
  const listeners = {};
  const target = {
    addEventListener: (t, f) => { listeners[t] = f; },
    removeEventListener: () => {},
  };
  const state = createInputState();
  attachKeyboard(target, state);
  let prevented = 0;
  const ev = (code, tagName) => ({
    code, target: { tagName }, preventDefault: () => { prevented += 1; },
  });
  listeners.keydown(ev('ArrowRight', 'SELECT'));
  listeners.keydown(ev('Space', 'SELECT'));
  assert.equal(prevented, 0, 'select par arrow/space browser ke');
  assert.deepEqual(state, { left: false, right: false, jump: false });
  listeners.keydown(ev('ArrowRight', 'CANVAS'));
  assert.equal(prevented, 1);
  assert.equal(state.right, true);
  listeners.keyup(ev('ArrowRight', 'SELECT')); // focus badla, key atke nahi
  assert.equal(state.right, false);
  // Keyboard arrow asal browser mein change bhejta hai; wahi
  // raasta yahan: value badli + change = setting + select sync.
  const { app, els } = bootFake();
  await ticks();
  els.get('theme-select').value = 'pahad';
  els.get('theme-select').fire('change', { target: els.get('theme-select') });
  assert.equal(app.editor.game.settings.theme, 'pahad');
  assert.equal(els.get('theme-select').value, 'pahad');
});

test('disabled: koi select disabled nahi, sync phir bhi value likhe', async () => {
  for (const m of indexHtml.matchAll(/<select id="([^"]+)"([^>]*)>/g)) {
    assert.doesNotMatch(m[2], /\bdisabled\b/, m[1]);
  }
  assert.doesNotMatch(appSrc,
    /(?:theme-select|music-select|level-size|projects|rule-when|rule-then|fb-return|lang)'\)\?\.disabled\s*=/);
  assert.doesNotMatch(appSrc, /<option[^>]*\bdisabled\b/);
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  els.get('theme-select').disabled = true;
  els.get('projects').disabled = true;
  els.get('projects').value = a.id;
  els.get('projects').fire('change', {});
  await ticks();
  assert.equal(els.get('theme-select').value, 'haveli',
    'disabled select ki value bhi asal game bole');
  assert.equal(els.get('projects').value, a.id);
});

test('value options mein nahi: bogus theme/music bhasha par lautein', async () => {
  const { app, els } = bootFake();
  await ticks();
  els.get('theme-select').value = 'bogus-theme';
  els.get('music-select').value = 'bogus-music';
  els.get('projects').value = 'bogus-project';
  await setLang(els, 'en');
  assert.equal(els.get('theme-select').value, app.editor.game.settings.theme);
  assert.equal(els.get('music-select').value, app.editor.game.settings.music);
  assert.equal(els.get('projects').value, '', 'demo koi saved project nahi');
});

test('source pin: adoptGame kendriya play-exit kare', () => {
  const adopt = appSrc.match(/function adoptGame[\s\S]*?\n  \}/)[0];
  assert.match(adopt, /if \(session\.mode === 'play'\) \{ exitToEdit\(session\); hideCard\(false\); \}/);
});
