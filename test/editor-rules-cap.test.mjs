// Wave 33 Task 229: editor rules cap (MAX_RULES=100, Wave 32 Task 224
// fix) ki gehri jaanch — kinare 99/100/101, cap par Hindi/en/hinglish
// status, rule hatane ke baad phir jodna, import/share se 100 se
// zyada rules, undo cap ke aas-paas, autosave cap state.
// Jaanch mein mile asal bug (FIXED, neeche pin):
//   A. rule-add ka id `rule-(length+1)` tha — koi beech wala rule
//      hatao (ya import se aaya id waisa ho) to naya id purane se
//      takraata tha: DUPLICATE_ID, game invalid, autosave/draft/
//      export/share/play sab fail, bina wajah dikhe. Ab nextRuleId
//      khaali id dhoondhta hai.
//   B. import sanitize pehle 100 par kaat-ta tha, phir invalid
//      hataata tha — pehla rule kharab ho to sahi 101st bhi jaata
//      tha (99 bachte), aur duplicate id poora import gira deta
//      tha. Ab pehle kharab/duplicate chhootte hain, phir pehle 100
//      sahi unique bachte hain; zyada sahi hon to TRUNCATED warning.
//   C. import mein rule chhootne ki khabar UI par kahin nahi thi —
//      chup-chaap data loss. Ab status mein teeno bhasha mein notice.
// Real phone UNTESTED — fake-DOM sim + Node unit hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, validateGame } from '../src/schema.js';
import { MAX_RULES, validateRules, nextRuleId, createRuleEngine } from '../src/rules.js';
import { createEditor, paintTile, placeEntity, undo, redo, resizeGame, setGameSetting, getTile } from '../src/editor.js';
import { importGameJSON, exportGameJSON } from '../src/transfer.js';
import { encodeShareLink, decodeShareHash, remixCopy } from '../src/share.js';
import { createProjectStore, createAutosaver } from '../src/storage.js';
import { createDraftRecovery, parseDraft, DRAFT_STORAGE_KEY } from '../src/draft-recovery.js';
import { ERROR_MESSAGES } from '../src/error-messages.js';
import { boot } from '../src/app.js';

const rule = (i) => ({ id: `rule-${i}`, when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } });
const rulesN = (n) => Array.from({ length: n }, (_, i) => rule(i + 1));
const gameWith = (n) => {
  const g = createEmptyGame({ name: 'cap-probe' });
  g.rules = rulesN(n);
  return g;
};
const idsUnique = (rules) => new Set(rules.map((r) => r.id)).size === rules.length;

// ------------------------------------------------------------ boot sim
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this.innerHTML = ''; this.width = 1024; this.height = 448;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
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
const fakeStorage = (initial = {}) => {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _map: m,
  };
};
function bootFake({ lang } = {}) {
  const els = new Map();
  const storage = fakeStorage(lang ? { 'kheluma-lang': lang } : {});
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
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
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    const app = boot(doc);
    // Rule form taiyaar: keyCollected -> addLife n=1 (fake param input).
    els.get('rule-when').value = 'keyCollected';
    els.get('rule-then').value = 'addLife';
    els.get('rule-then-params').querySelectorAll =
      () => [{ dataset: { ruleParam: 'n' }, value: '1' }];
    return { app, els, storage, view };
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const addClicks = (els, n) => { for (let i = 0; i < n; i++) els.get('rule-add').click(); };
// Demo game mein 1 rule pehle se hai; cap tak bharo.
const fillToCap = (app, els) => addClicks(els, MAX_RULES - app.editor.game.rules.length);
const deleteRuleAt = (els, index) => els.get('rules-list').fire('click', {
  target: { closest: () => ({ dataset: { ruleRemove: String(index) } }) },
});

// ------------------------------------------------------- kinare 99/100/101
test('kinara: 99 par jod chale, 100 poora, 101st mana + Hindi status', async () => {
  const { app, els } = bootFake();
  await settle();
  assert.equal(app.editor.game.rules.length, 1, 'demo ka 1 rule');
  addClicks(els, 98);
  assert.equal(app.editor.game.rules.length, 99);
  assert.equal(validateGame(app.editor.game).ok, true, '99 valid');
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, MAX_RULES, '100th jod chala');
  assert.equal(validateGame(app.editor.game).ok, true, '100 valid');
  assert.equal(idsUnique(app.editor.game.rules), true);
  // List mein 100 remove button, aakhri index 99.
  const listHtml = els.get('rules-list').innerHTML;
  assert.equal((listHtml.match(/data-rule-remove=/g) ?? []).length, MAX_RULES);
  assert.ok(listHtml.includes('data-rule-remove="99"'));
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, MAX_RULES, '101st nahi juda');
  assert.equal(els.get('status').textContent,
    `⚠️ ${ERROR_MESSAGES.TOO_MANY_RULES.hi}`, 'cap par Hindi wajah');
  addClicks(els, 20);
  assert.equal(app.editor.game.rules.length, MAX_RULES, 'baar-baar dabane par bhi cap');
  assert.equal(validateGame(app.editor.game).ok, true);
});

test('cap status teeno bhasha mein; galat lang par Hindi fallback', async () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const { app, els } = bootFake({ lang });
    await settle();
    fillToCap(app, els);
    addClicks(els, 1);
    assert.equal(app.editor.game.rules.length, MAX_RULES, lang);
    assert.equal(els.get('status').textContent,
      `⚠️ ${ERROR_MESSAGES.TOO_MANY_RULES[lang]}`, `${lang} status`);
  }
  const { app, els } = bootFake({ lang: 'fr' });
  await settle();
  fillToCap(app, els);
  addClicks(els, 1);
  assert.equal(els.get('status').textContent,
    `⚠️ ${ERROR_MESSAGES.TOO_MANY_RULES.hi}`, 'anjaan lang = Hindi');
});

test('validate kinara: 99/100 ok, 101 TOO_MANY_RULES, vishaal list par error bounded', () => {
  for (const n of [99, 100]) {
    assert.equal(validateRules(rulesN(n)).ok, true, `${n} rules ok`);
    assert.equal(validateGame(gameWith(n)).ok, true, `${n} game ok`);
  }
  const v101 = validateGame(gameWith(101));
  assert.equal(v101.ok, false);
  assert.deepEqual(v101.errors.map((e) => e.code), ['TOO_MANY_RULES']);
  assert.equal(validateRules(rulesN(101)).ok, false);
  // Schema detail jaanch 100 par kaat-ti hai: 10000 rules par bhi
  // error list phulti nahi, crash nahi.
  const vBig = validateGame(gameWith(10000));
  assert.equal(vBig.ok, false);
  assert.ok(vBig.errors.length <= 2, `errors bounded: ${vBig.errors.length}`);
  // Engine: cap par chalta hai, cap ke paar band (crash nahi).
  assert.equal(createRuleEngine(rulesN(100)).ok, true);
  const over = createRuleEngine(rulesN(101));
  assert.equal(over.ok, false);
  assert.deepEqual(over.fire('keyCollected', {}, { lives: 3 }), []);
});

// ------------------------------------------- hatane ke baad phir jodna
test('FIXED A: cap par rule hatao to phir jod sakte hain, id takraata nahi', async () => {
  const { app, els } = bootFake();
  await settle();
  fillToCap(app, els);
  addClicks(els, 1); // mana
  deleteRuleAt(els, 0); // rule-1 hatao (confirm true)
  assert.equal(app.editor.game.rules.length, 99);
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, MAX_RULES, 'hatane ke baad jagah bani');
  assert.equal(idsUnique(app.editor.game.rules), true,
    `id duplicate: ${app.editor.game.rules.map((r) => r.id).slice(-3)}`);
  assert.equal(validateGame(app.editor.game).ok, true,
    'game valid — autosave/export/play band nahi');
  // Beech wala hatao, phir jodo — phir bhi unique.
  deleteRuleAt(els, 50);
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, MAX_RULES);
  assert.equal(idsUnique(app.editor.game.rules), true);
  assert.equal(validateGame(app.editor.game).ok, true);
});

test('FIXED A: import-jaisi id (rule-2 akela) par jod duplicate nahi banata', async () => {
  const { app, els } = bootFake();
  await settle();
  app.editor.game.rules = [rule(2)]; // import se aaya game jaisa
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, 2);
  assert.equal(idsUnique(app.editor.game.rules), true);
  assert.equal(validateGame(app.editor.game).ok, true);
});

test('nextRuleId: khaali id dhoondhta hai, hostile list par bhi safe', () => {
  assert.equal(nextRuleId([]), 'rule-1');
  assert.equal(nextRuleId(undefined), 'rule-1');
  assert.equal(nextRuleId('junk'), 'rule-1');
  assert.equal(nextRuleId([rule(1), rule(2)]), 'rule-3');
  assert.equal(nextRuleId([rule(2)]), 'rule-3', 'length+1 wala takraav nahi');
  assert.equal(nextRuleId([rule(1), rule(3)]), 'rule-4');
  const taken = new Set(rulesN(100).map((r) => r.id));
  assert.ok(!taken.has(nextRuleId(rulesN(100))));
  assert.equal(nextRuleId([null, 42, {}, { id: 7 }, rule(1)]), 'rule-6');
  assert.match(nextRuleId([{ id: 'rule-999999999999999999' }]), /^[A-Za-z0-9_-]{1,64}$/);
});

// ------------------------------------------------ import/share >100
test('import 101/1000 rules: crash/invalid nahi, pehle 100 bachte hain + warning', () => {
  for (const n of [101, 1000]) {
    const r = importGameJSON(JSON.stringify(gameWith(n)));
    assert.equal(r.ok, true, `${n} import ok`);
    assert.equal(r.game.rules.length, MAX_RULES);
    assert.equal(r.game.rules[0].id, 'rule-1');
    assert.equal(r.game.rules.at(-1).id, 'rule-100');
    assert.ok(r.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'));
    assert.equal(validateGame(r.game).ok, true);
    assert.equal(exportGameJSON(r.game).ok, true, 'import ke baad export chale');
  }
  for (const n of [99, 100]) {
    const r = importGameJSON(JSON.stringify(gameWith(n)));
    assert.equal(r.ok, true);
    assert.equal(r.game.rules.length, n);
    assert.ok(!r.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'),
      `${n} par truncation warning nahi`);
  }
});

test('FIXED B: import mein kharab/duplicate rule chhoote, sahi 101st bachta hai', () => {
  // Pehla rule kharab, kul 101: pehle 99 bachte the, ab poore 100.
  const g1 = gameWith(101);
  g1.rules[0] = { id: 'bad', when: { event: 'nope' }, then: { action: 'addLife', n: 1 } };
  const r1 = importGameJSON(JSON.stringify(g1));
  assert.equal(r1.ok, true);
  assert.equal(r1.game.rules.length, MAX_RULES);
  assert.ok(r1.game.rules.some((r) => r.id === 'rule-101'), 'sahi 101st bacha');
  assert.ok(r1.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));
  assert.equal(validateGame(r1.game).ok, true);

  // Duplicate id pehle 100 ke andar + ek extra: pehle poora import
  // DUPLICATE_ID se girta tha, ab duplicate chhoot-ta hai.
  const g2 = gameWith(101);
  g2.rules[1] = rule(1);
  const r2 = importGameJSON(JSON.stringify(g2));
  assert.equal(r2.ok, true, `duplicate par import na gire: ${JSON.stringify(r2.errors)}`);
  assert.equal(r2.game.rules.length, MAX_RULES);
  assert.equal(idsUnique(r2.game.rules), true);
  assert.ok(r2.game.rules.some((r) => r.id === 'rule-101'));
  assert.equal(validateGame(r2.game).ok, true);
});

test('share/export/remix cap: 100 chale, 101 saaf mana ya 100 par kata', () => {
  const enc100 = encodeShareLink(gameWith(100), 'https://x/');
  assert.equal(enc100.ok, true, '100 rules share link bane');
  const dec = decodeShareHash(enc100.hash);
  assert.equal(dec.ok, true);
  assert.equal(dec.game.rules.length, MAX_RULES, 'decode par 100 ke 100');

  const enc101 = encodeShareLink(gameWith(101), 'https://x/');
  assert.equal(enc101.ok, false, '101 share encode mana (crash nahi)');
  assert.deepEqual(enc101.errors.map((e) => e.code), ['TOO_MANY_RULES']);

  assert.equal(exportGameJSON(gameWith(100)).ok, true);
  const exp101 = exportGameJSON(gameWith(101));
  assert.equal(exp101.ok, false);
  assert.deepEqual(exp101.errors.map((e) => e.code), ['TOO_MANY_RULES']);

  // Remix sanitize se guzarta hai: 101 -> 100, valid copy.
  const rem = remixCopy(gameWith(101));
  assert.equal(rem.rules.length, MAX_RULES);
  assert.equal(validateGame(rem).ok, true);
});

test('FIXED C: import mein rule chhoote to status mein notice, saaf import par nahi', async () => {
  const { app, els } = bootFake();
  await settle();
  const text = JSON.stringify(gameWith(101));
  const input = els.get('import-file');
  input.files = [{ size: text.length, text: async () => text }];
  input.fire('change', {});
  await settle();
  assert.equal(app.editor.game.rules.length, MAX_RULES, 'import 100 par kata');
  assert.match(els.get('status').textContent, /कुछ नियम नहीं आए/,
    `chup-chaap loss nahi, notice dikhe: ${els.get('status').textContent}`);

  const clean = JSON.stringify(gameWith(2));
  input.files = [{ size: clean.length, text: async () => clean }];
  input.fire('change', {});
  await settle();
  assert.equal(app.editor.game.rules.length, 2);
  assert.doesNotMatch(els.get('status').textContent, /कुछ नियम नहीं आए/);
});

// ------------------------------------------------------------ undo
test('undo cap ke aas-paas: tile/entity/resize/setting undo se rules nahi hilte', () => {
  const ed = createEditor(gameWith(100));
  paintTile(ed, 'solid', 2, 2, 1);
  assert.equal(undo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);
  assert.equal(redo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);
  assert.equal(idsUnique(ed.game.rules), true);

  placeEntity(ed, 'coin', 3, 3);
  assert.equal(undo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);
  assert.equal(redo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);

  setGameSetting(ed, 'musicVolume', 0.3);
  assert.equal(undo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);

  resizeGame(ed, 'bada');
  assert.equal(ed.game.rules.length, MAX_RULES, 'resize par rules saath');
  assert.equal(undo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES, 'resize undo par bhi 100');
  assert.equal(redo(ed), true);
  assert.equal(ed.game.rules.length, MAX_RULES);
  assert.equal(validateGame(ed.game).ok, true);
});

test('undo boot mein: cap bharne ke baad undo/redo, rule-add redo nahi mitaata', async () => {
  const { app, els } = bootFake();
  await settle();
  paintTile(app.editor, 'solid', 2, 2, 1);
  fillToCap(app, els);
  els.get('undo').click();
  assert.equal(getTile(app.editor, 'solid', 2, 2), 0, 'paint undo hua');
  assert.equal(app.editor.game.rules.length, MAX_RULES, 'undo se rule nahi gaya');
  els.get('redo').click();
  assert.equal(getTile(app.editor, 'solid', 2, 2), 1, 'paint redo hua');
  assert.equal(app.editor.game.rules.length, MAX_RULES);

  // Rule hatana undo stack mein nahi hai (confirm isiliye hai):
  // paint undo karne se hata rule wapas nahi aata.
  deleteRuleAt(els, 0);
  assert.equal(app.editor.game.rules.length, 99);
  els.get('undo').click(); // paint undo
  assert.equal(app.editor.game.rules.length, 99, 'hata rule undo se wapas nahi');
  // Rule jodne se redo stack saaf nahi hota.
  addClicks(els, 1);
  assert.equal(app.editor.game.rules.length, MAX_RULES);
  els.get('redo').click();
  assert.equal(getTile(app.editor, 'solid', 2, 2), 1, 'rule-add ke baad redo chala');
  assert.equal(app.editor.game.rules.length, MAX_RULES);
  assert.equal(validateGame(app.editor.game).ok, true);
});

// ---------------------------------------------------------- autosave
test('autosave cap state boot mein: 100 save, mana 101st par draft/save saaf', async () => {
  const { app, els, storage } = bootFake();
  await settle();
  fillToCap(app, els);
  await settle(120);
  const draft1 = JSON.parse(storage.getItem(DRAFT_STORAGE_KEY));
  assert.equal(draft1.game.rules.length, MAX_RULES, 'draft mein 100 rules');
  assert.match(els.get('save-status').textContent, /सेव हो गया/,
    `cap par save safal: ${els.get('save-status').textContent}`);

  addClicks(els, 5); // sab mana
  await settle(120);
  const draft2 = JSON.parse(storage.getItem(DRAFT_STORAGE_KEY));
  assert.equal(draft2.game.rules.length, MAX_RULES, 'mana jod se draft nahi bigda');
  assert.doesNotMatch(els.get('save-status').textContent, /सेव नहीं हुआ|सेव हो रहा/,
    `save indicator atka/error nahi: ${els.get('save-status').textContent}`);
  assert.equal(validateGame(app.editor.game).ok, true);

  // Hatao + phir jodo: autosave phir 100 unique rules ke saath.
  deleteRuleAt(els, 0);
  addClicks(els, 1);
  await settle(120);
  const draft3 = JSON.parse(storage.getItem(DRAFT_STORAGE_KEY));
  assert.equal(draft3.game.rules.length, MAX_RULES);
  assert.equal(idsUnique(draft3.game.rules), true, 'draft mein duplicate id nahi');
  assert.match(els.get('save-status').textContent, /सेव हो गया/);
});

test('storage/draft cap: 100 save+restore, 101 saaf mana (crash nahi)', async () => {
  const store = createProjectStore({ indexedDB: null });
  const saved = await store.saveProject(gameWith(100));
  const loaded = await store.loadProject(saved.id);
  assert.equal(loaded.rules.length, MAX_RULES, 'save/load par 100 ke 100');
  await assert.rejects(() => store.saveProject(gameWith(101)),
    (e) => e.code === 'INVALID_GAME');

  const saver = createAutosaver(store, { delayMs: 1 });
  saver.schedule(gameWith(100));
  const flushed = await saver.flush();
  assert.ok(flushed.id, 'autosaver cap state save kare');
  assert.equal(saver.lastError, null);

  const storage = fakeStorage();
  const recovery = createDraftRecovery({ storage });
  recovery.begin();
  assert.equal(recovery.noteDraft(gameWith(100)), true, 'draft 100 likha');
  assert.equal(recovery.readDraft().game.rules.length, MAX_RULES);
  assert.equal(recovery.noteDraft(gameWith(101)), false, 'draft 101 mana');
  assert.equal(recovery.readDraft().game.rules.length, MAX_RULES,
    'mana draft purane sahi draft ko nahi mitaata');
  recovery.stop();
  // Planted kharab draft (101 rules) parse par null, crash nahi.
  const planted = JSON.stringify({ game: gameWith(101), savedAt: 1, projectId: null });
  assert.equal(parseDraft(planted), null);
});
