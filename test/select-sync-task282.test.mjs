// Task 282: select sync ke bache kinare — bhasha badalna,
// theme/music/size, projects, rule-param, template load,
// remix, import. Wave 43 ne adoptGame/undo/redo par
// theme/music/size sync kiya tha; yahan uske aage ke asal
// bug bandhe hain:
// 1. Projects select purana chuna game bolta tha — template/
//    import/new/remix ke baad bhi wahi, autosave ki nayi id
//    kabhi chuni nahi dikhti thi, corrupt/gayab project
//    chunne par select wahi atka rehta tha, purani async
//    list/load naye chunav ko kuchal sakti thi.
// 2. Rule-param entity picker entity rakhne/mitaane/resize/
//    undo par stale tha (naya darwaza gayab, gira darwaza
//    preview mein zinda).
// 3. When/then change par Event keepValues ban jaata tha —
//    addScore n=1000 addLife mein bhi 1000 dikhta tha.
// 4. Import file input reset nahi hota tha — wahi file
//    dobara chunne par change hi nahi aata tha; theme/music/
//    size fail par select jhooth bolta rehta tha; purani
//    dhun naye game ke music-select ke khilaaf bajti rehti thi.
// Sach: real phone/screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { encodeShareLink } from '../src/share.js';
import { ERROR_MESSAGES } from '../src/error-messages.js';

const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 6) => { for (let i = 0; i < n; i++) await tick(); };

class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this.innerHTML = ''; this.width = 1024; this.height = 448;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  get options() {
    return [...this.innerHTML.matchAll(/<option value="([^"]*)"/g)]
      .map((m) => ({ value: m[1] }));
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener() {}
  setAttribute() {} getAttribute() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake({ hash = '', promptValue = null } = {}) {
  const els = new Map(); const m = new Map();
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
  try { return { app: boot(doc), els }; }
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
async function loadProject(els, id) {
  els.get('projects').value = id;
  els.get('projects').fire('change', {});
  await ticks();
}
async function setLang(els, lang) {
  els.get('lang').value = lang;
  els.get('lang').fire('change', {});
  await ticks();
}

test('projects: load/lang/new-game par select asal current bole', async () => {
  const { app, els } = bootFake({ promptValue: 'Naya Game' });
  const a = await app.store.saveProject(makeGame('Game A'));
  await app.store.saveProject(makeGame('Game B'));
  await setLang(els, 'en'); // refresh: demo current hai, koi project nahi
  assert.equal(els.get('projects').value, '');
  assert.match(els.get('projects').innerHTML, /My games/);
  await loadProject(els, a.id);
  assert.equal(app.editor.game.name, 'Game A');
  assert.equal(els.get('projects').value, a.id);
  assert.equal(els.get('theme-select').value, 'haveli');
  assert.equal(els.get('music-select').value, 'pahad-dhun');
  await setLang(els, 'hi'); // bhasha badli, current wahi
  assert.equal(els.get('projects').value, a.id);
  assert.match(els.get('projects').innerHTML, /मेरे गेम/);
  els.get('new-game').click();
  await ticks(10);
  assert.equal(app.editor.game.name, 'Naya Game');
  assert.notEqual(els.get('projects').value, a.id, 'purana Game A chuna nahi');
  assert.ok(els.get('projects').value, 'autosave ki nayi id chuni dikhe');
  assert.match(els.get('projects').innerHTML, /Naya Game/);
});

test('projects: corrupt/gayab chunav select ko asal game par lautaaye', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  await loadProject(els, a.id);
  await loadProject(els, 'ghost-corrupt');
  assert.equal(app.editor.game.name, 'Game A', 'game nahi badla');
  assert.equal(els.get('projects').value, a.id, 'select ghost par atka nahi');
});

test('projects: purani async list/load naye chunav ko na kuchle', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  const b = await app.store.saveProject(makeGame('Game B'));
  await setLang(els, 'en');
  // Load race: A phir B chuna, B pehle aaya, A baad mein.
  const pending = new Map();
  app.store.loadProject = (id) => new Promise((r) => pending.set(id, r));
  els.get('projects').value = a.id; els.get('projects').fire('change', {});
  els.get('projects').value = b.id; els.get('projects').fire('change', {});
  pending.get(b.id)(makeGame('Game B')); await ticks();
  assert.equal(app.editor.game.name, 'Game B');
  pending.get(a.id)(makeGame('Game A')); await ticks();
  assert.equal(app.editor.game.name, 'Game B', 'purani load jeeti nahi');
  assert.equal(els.get('projects').value, b.id);
  // Refresh race: purani list baad mein aakar nayi na mitaaye.
  const lists = [];
  app.store.listProjects = () => new Promise((r) => lists.push(r));
  els.get('lang').value = 'hi'; els.get('lang').fire('change', {});
  els.get('lang').value = 'en'; els.get('lang').fire('change', {});
  lists[1]([{ id: b.id, name: 'Game B' }]); await ticks();
  lists[0]([{ id: a.id, name: 'Purani List' }]); await ticks();
  assert.match(els.get('projects').innerHTML, /Game B/);
  assert.doesNotMatch(els.get('projects').innerHTML, /Purani List/);
  assert.equal(els.get('projects').value, b.id);
});

test('import: select/theme/music/size naye game ke, file input reset', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  await loadProject(els, a.id);
  const imported = makeGame('Imported Game', { theme: 'mela', music: 'mela-dhun' });
  const input = els.get('import-file');
  input.value = 'game.json';
  input.files = [{ size: 10, text: async () => JSON.stringify(imported) }];
  input.fire('change', {});
  await ticks(10);
  assert.equal(app.editor.game.name, 'Imported Game');
  assert.equal(input.value, '', 'wahi file dobara chun sakte ho');
  assert.equal(els.get('theme-select').value, 'mela');
  assert.equal(els.get('music-select').value, 'mela-dhun');
  assert.match(els.get('level-size').innerHTML, /\(28×8\)/, 'non-standard size sach');
  assert.notEqual(els.get('projects').value, a.id);
  assert.ok(els.get('projects').value, 'import autosave id chuni dikhe');
  assert.match(els.get('projects').innerHTML, /Imported Game/);
});

test('template load: projects select purana game na bole', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  await loadProject(els, a.id);
  await ticks(10); // renderTemplates dynamic import
  const useBtn = els.get('template-list').children
    .flatMap((c) => c.children)
    .find((b) => b.dataset.action === 'template-use');
  assert.ok(useBtn, 'template button mila');
  useBtn.click();
  await ticks(10);
  assert.notEqual(app.editor.game.name, 'Game A');
  assert.notEqual(els.get('projects').value, a.id, 'template ke baad purana chuna nahi');
  assert.ok(els.get('projects').value, 'template autosave id chuni dikhe');
  assert.equal(els.get('theme-select').value, app.editor.game.settings.theme);
  assert.equal(els.get('music-select').value, app.editor.game.settings.music);
});

test('remix: share game placeholder, remix ke baad apni id chuni', async () => {
  const shared = makeGame('Shared Game');
  const encoded = encodeShareLink(shared);
  assert.equal(encoded.ok, true);
  const { app, els } = bootFake({ hash: encoded.hash });
  await ticks();
  assert.equal(app.editor.game.name, 'Shared Game');
  assert.equal(els.get('projects').value, '', 'share game saved project nahi');
  els.get('remix').click();
  await ticks(10);
  assert.match(app.editor.game.name, /रीमिक्स/);
  assert.ok(els.get('projects').value, 'remix id chuni dikhe');
  assert.match(els.get('projects').innerHTML, /रीमिक्स/);
  assert.equal(els.get('theme-select').value, 'haveli');
});

test('bhasha: theme/music/size/rule-param/projects sab sync, choice bachi', async () => {
  const { app, els } = bootFake();
  const a = await app.store.saveProject(makeGame('Game A'));
  await setLang(els, 'en');
  await loadProject(els, a.id);
  els.get('rule-when-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'switchId' }, value: 'switch-1' }];
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'doorId' }, value: 'door-1' }];
  await setLang(els, 'hinglish');
  assert.equal(els.get('lang').value, 'hinglish');
  assert.equal(els.get('theme-select').value, 'haveli');
  assert.equal(els.get('music-select').value, 'pahad-dhun');
  assert.match(els.get('level-size').innerHTML, /\(28×8\)/);
  assert.equal(els.get('projects').value, a.id);
  assert.match(els.get('projects').innerHTML, /Mere game/);
  assert.match(els.get('rule-when-params').innerHTML, /Kaun-sa button/);
  assert.match(els.get('rule-then-params').innerHTML,
    /<option value="door-1" selected>door-1<\/option>/);
  assert.doesNotMatch(els.get('rule-then-params').innerHTML, /[\u0900-\u097F]/);
});

test('theme/music/size fail par select asal value par laute', async () => {
  const { app, els } = bootFake();
  await ticks();
  for (const [id, want] of [
    ['theme-select', app.editor.game.settings.theme],
    ['music-select', app.editor.game.settings.music],
    ['level-size', 'beech'],
  ]) {
    els.get(id).value = 'bogus';
    els.get(id).fire('change', { target: { value: 'bogus' } });
    assert.equal(els.get(id).value, want, id);
  }
});

test('rule-param: naya darwaza picker mein, undo/redo sync', async () => {
  const { app, els } = bootFake();
  await ticks();
  assert.doesNotMatch(els.get('rule-then-params').innerHTML, /door-2/);
  const doorBtn = els.get('palette').children
    .find((b) => b.dataset.entityType === 'door');
  doorBtn.click();
  els.get('game').fire('pointerdown', {
    pointerId: 1, clientX: 5 * 32 + 1, clientY: 12 * 32 + 1,
    preventDefault() {},
  });
  assert.ok(app.editor.game.entities.some((e) => e.id === 'door-2'));
  assert.match(els.get('rule-then-params').innerHTML, /value="door-2"/,
    'bina when/then toggle kiye naya darwaza dikhe');
  els.get('undo').click();
  assert.doesNotMatch(els.get('rule-then-params').innerHTML, /door-2/,
    'undo ke baad gira darwaza picker se gaya');
  els.get('redo').click();
  assert.match(els.get('rule-then-params').innerHTML, /value="door-2"/);
});

test('rule-param: resize se gira darwaza preview mein dangling bole', async () => {
  const { els } = bootFake();
  await ticks();
  // Asal DOM mein chune switch/door form mein hote hain.
  els.get('rule-when-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'switchId' }, value: 'switch-1' }];
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'doorId' }, value: 'door-1' }];
  els.get('level-size').value = 'chhota';
  els.get('level-size').fire('change', { target: { value: 'chhota' } });
  assert.equal(els.get('level-size').value, 'chhota');
  assert.equal(els.get('rule-preview').textContent,
    `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`,
    'purani preview sentence zinda nahi');
  assert.match(els.get('rule-then-params').innerHTML,
    /<option value="door-1" selected>door-1<\/option>/,
    'gira chuna darwaza ghost bankar dikhe, chupke se gayab nahi');
});

test('rule-param: when/then badalne par badli side default, dusri bachi', async () => {
  const { els } = bootFake();
  await ticks();
  els.get('rule-when').value = 'coinCollected';
  els.get('rule-then').value = 'addScore';
  els.get('rule-when-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'count' }, value: '7' }];
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'n' }, value: '1000' }];
  els.get('rule-then').value = 'addLife';
  els.get('rule-then').fire('change', { target: els.get('rule-then') });
  assert.match(els.get('rule-then-params').innerHTML, /value="1"/,
    'addLife default 1, addScore ka 1000 nahi');
  assert.doesNotMatch(els.get('rule-then-params').innerHTML, /value="1000"/);
  assert.match(els.get('rule-when-params').innerHTML, /value="7"/,
    'when side ki choice bachi');
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'n' }, value: '1' }];
  els.get('rule-when').value = 'enemyStomped';
  els.get('rule-when').fire('change', { target: els.get('rule-when') });
  assert.match(els.get('rule-when-params').innerHTML, /value="3"/,
    'enemyStomped default 3, coin ka 7 nahi');
  assert.match(els.get('rule-then-params').innerHTML, /value="1"/);
});

test('source pin: adopt dhun band kare, entity-sync saare raaston par', () => {
  const adopt = appSrc.match(/function adoptGame[\s\S]*?\n  \}/)[0];
  assert.match(adopt, /sfx\.stopMusic\(\);/);
  assert.match(adopt, /syncProjectSelect\(projectId\); refreshProjects\(\);/);
  assert.ok((appSrc.match(/syncRuleParamEntities\(\)/g) || []).length >= 7,
    'undo/redo/canvas/drag/blur/size/keyboard');
  assert.match(appSrc, /importInput\.value = '';/);
  assert.match(appSrc, /if \(seq !== adoptSeq\) return;/);
});
