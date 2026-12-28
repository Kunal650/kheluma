// Task 231: rules import ke aur kinare — Wave 33 Task 229
// (docs/EDITOR-RULES-CAP-WAVE33.md) ke baad ki gehri jaanch:
// kharab/duplicate/missing-field rules, cap se zyada, galat type,
// bade payload, notice tri-bhasha.
// Jaanch mein mile asal bug (FIXED, neeche pin): rule chhootna
// teen raaston par chup-chaap tha, import notice nahi aata tha —
//   A. non-object rule (null/string/array/…) DROPPED_VALUE deta
//      tha, notice sirf INVALID_RULE_DROPPED/TRUNCATED par aata
//      hai. Ab INVALID_RULE_DROPPED.
//   B. rules hi galat type ho (string/object/null/…) to saare
//      rule gayab, wahi DROPPED_VALUE wala chup. Ab wahi fix.
//   C. warnings-cap (100) junk keys se pehle bhar jaaye to
//      rule-loss warning record hi nahi hota tha. Ab pehla
//      rule-loss warning har kind ka cap ke baad bhi record
//      hota hai (report phir bhi bounded, zyada se zyada +2).
// Real phone UNTESTED — fake-DOM sim + Node unit hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, validateGame, MAX_JSON_BYTES } from '../src/schema.js';
import { MAX_RULES } from '../src/rules.js';
import {
  importGameJSON, exportGameJSON, MAX_SANITIZE_WARNINGS,
} from '../src/transfer.js';
import { boot } from '../src/app.js';

const rule = (i) => ({ id: `rule-${i}`, when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } });
const rulesN = (n) => Array.from({ length: n }, (_, i) => rule(i + 1));
const gameWith = (rules) => {
  const g = createEmptyGame({ name: 'import-edges' });
  g.rules = rules;
  return g;
};
const imp = (g) => importGameJSON(JSON.stringify(g));
const ruleLoss = (r) => r.warnings.filter((w) =>
  w.code === 'INVALID_RULE_DROPPED' || (w.code === 'TRUNCATED' && w.path === 'rules'));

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
function bootFake({ lang } = {}) {
  const els = new Map();
  const m = new Map(lang ? [['kheluma-lang', lang]] : []);
  const storage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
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
    els.get('rule-when').value = 'keyCollected';
    els.get('rule-then').value = 'addLife';
    els.get('rule-then-params').querySelectorAll =
      () => [{ dataset: { ruleParam: 'n' }, value: '1' }];
    return { app, els };
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
async function importViaUi(els, game) {
  const text = JSON.stringify(game);
  const input = els.get('import-file');
  input.files = [{ size: text.length, text: async () => text }];
  input.fire('change', {});
  await settle();
}
// Wave 35 Task 239: notice ab kitne chhoote ye bhi bolta hai
// (neeche 1 chhoota wala roop); "baaki game theek hai" hata.
const NOTICE = {
  hi: '⚠️ 1 नियम नहीं आया — खराब, दोहरा या 100 की सीमा से बाहर का नियम छूट जाता है। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 1 rule did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 1 niyam nahi aaya — kharab, dohra ya 100 ki seema se bahar ka niyam chhoot jaata hai. Niyamon ki list dekhkar zaroori niyam phir banao.',
};

// ------------------------------------------- galat type: rule entries
test('FIXED A: non-object rule har type ka chhoote + INVALID_RULE_DROPPED (notice code)', () => {
  for (const bad of [null, 'junk', 42, true, [1, 2]]) {
    const r = imp(gameWith([bad, rule(1)]));
    assert.equal(r.ok, true, JSON.stringify(bad));
    assert.deepEqual(r.game.rules.map((x) => x.id), ['rule-1'], 'sahi rule bacha');
    assert.ok(r.warnings.some((w) =>
      w.code === 'INVALID_RULE_DROPPED' && w.path === 'rules[0]'),
    `${JSON.stringify(bad)} par notice wala code, mila: ${JSON.stringify(r.warnings)}`);
    assert.equal(validateGame(r.game).ok, true);
  }
});

test('FIXED B: rules galat type ho to saare chhoote par notice code ke saath', () => {
  for (const bad of ['junk', { a: rule(1) }, null, 42, true]) {
    const r = imp(gameWith(bad));
    assert.equal(r.ok, true, JSON.stringify(bad));
    assert.equal('rules' in r.game, false, 'rules key saaf hata');
    assert.ok(r.warnings.some((w) =>
      w.code === 'INVALID_RULE_DROPPED' && w.path === 'rules'),
    `${JSON.stringify(bad)} chup-chaap nahi gaya`);
  }
});

// ------------------------------------- missing-field / galat param type
test('missing-field aur galat-type rules chhoote, sahi sibling bachta hai', () => {
  const badOnes = {
    noId: { when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } },
    noWhen: { id: 'r1', then: { action: 'addLife', n: 1 } },
    noThen: { id: 'r1', when: { event: 'keyCollected' } },
    emptyObj: {},
    idNum: { id: 7, when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } },
    idHindi: { id: 'नियम-1', when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } },
    id65: { id: 'a'.repeat(65), when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } },
    whenStr: { id: 'r1', when: 'keyCollected', then: { action: 'addLife', n: 1 } },
    thenArr: { id: 'r1', when: { event: 'keyCollected' }, then: ['addLife'] },
    eventNum: { id: 'r1', when: { event: 3 }, then: { action: 'addLife', n: 1 } },
    nStr: { id: 'r1', when: { event: 'keyCollected' }, then: { action: 'addLife', n: '1' } },
    nFloat: { id: 'r1', when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1.5 } },
    nZero: { id: 'r1', when: { event: 'keyCollected' }, then: { action: 'addLife', n: 0 } },
    nBig: { id: 'r1', when: { event: 'keyCollected' }, then: { action: 'addLife', n: 999 } },
    nMissing: { id: 'r1', when: { event: 'keyCollected' }, then: { action: 'addLife' } },
    extraKey: { ...rule(1), hack: true },
    extraParam: { id: 'r1', when: { event: 'keyCollected', x: 1 }, then: { action: 'addLife', n: 1 } },
    text281: { id: 'r1', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'a'.repeat(281) } },
    soundBad: { id: 'r1', when: { event: 'gameStart' }, then: { action: 'playSound', name: 'dhol' } },
  };
  for (const [label, bad] of Object.entries(badOnes)) {
    const r = imp(gameWith([bad, rule(9)]));
    assert.equal(r.ok, true, label);
    assert.deepEqual(r.game.rules.map((x) => x.id), ['rule-9'], `${label} chhoota`);
    assert.ok(ruleLoss(r).length >= 1, `${label} par rule-loss warning`);
  }
  // Kinare ke sahi wale bachte hain: id 64 akshar, text 280.
  const ok = imp(gameWith([
    { id: 'a'.repeat(64), when: { event: 'keyCollected' }, then: { action: 'addLife', n: 1 } },
    { id: 'r2', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'a'.repeat(280) } },
  ]));
  assert.equal(ok.ok, true);
  assert.equal(ok.game.rules.length, 2);
  assert.equal(ruleLoss(ok).length, 0, 'sahi kinare par jhootha notice nahi');
});

// ------------------------------------------------------------ duplicate
test('duplicate: pehla jeet-ta hai, kharab-pehle ke baad sahi wahi id bachta hai', () => {
  const first = { id: 'rule-1', when: { event: 'keyCollected' }, then: { action: 'addScore', n: 5 } };
  const r = imp(gameWith([first, rule(1), rule(1)]));
  assert.equal(r.ok, true);
  assert.equal(r.game.rules.length, 1);
  assert.equal(r.game.rules[0].then.action, 'addScore', 'pehla wala raha, baad wale chhoote');
  assert.equal(ruleLoss(r).length, 2, 'dono duplicate report hue');

  // Pehla usi id ka kharab ho to sahi dusra bachta hai (id band nahi hota).
  const r2 = imp(gameWith([
    { id: 'rule-1', when: { event: 'nope' }, then: { action: 'addLife', n: 1 } },
    rule(1),
  ]));
  assert.deepEqual(r2.game.rules.map((x) => x.id), ['rule-1']);
  assert.equal(ruleLoss(r2).length, 1);

  // Case alag = id alag, dono bachte hain, notice nahi.
  const r3 = imp(gameWith([rule(1), { ...rule(1), id: 'Rule-1' }]));
  assert.equal(r3.game.rules.length, 2);
  assert.equal(ruleLoss(r3).length, 0);
});

// ------------------------------------------------------- cap ke kinare
test('cap interplay: kharab beech mein ho to jagah sahi ko milti hai', () => {
  // 99 sahi + 1 kharab + 1 sahi = poore 100, TRUNCATED nahi.
  const r = imp(gameWith([...rulesN(99), null, rule(100)]));
  assert.equal(r.game.rules.length, MAX_RULES);
  assert.ok(!r.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'));
  assert.equal(ruleLoss(r).length, 1, 'sirf kharab wala report');

  // 100 sahi ke baad kharab bhi aaye to scan rukta hai + TRUNCATED.
  const r2 = imp(gameWith([...rulesN(100), null]));
  assert.equal(r2.game.rules.length, MAX_RULES);
  assert.ok(r2.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'));

  // 100 sahi + 5000 kharab: bounded warnings, crash nahi, ek TRUNCATED.
  const r3 = imp(gameWith([...rulesN(100), ...Array.from({ length: 5000 }, () => null)]));
  assert.equal(r3.ok, true);
  assert.equal(r3.game.rules.length, MAX_RULES);
  assert.ok(r3.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `warnings bounded: ${r3.warnings.length}`);
  assert.equal(r3.warnings.filter((w) => w.code === 'TRUNCATED' && w.path === 'rules').length, 1);
});

// ------------------------------------------------------- warnings baadh
test('FIXED C: junk keys ki baadh rule-loss warning nahi daba sakti', () => {
  const flood = (game, n) => { for (let i = 0; i < n; i++) game[`junk${i}`] = i; return game; };

  const r1 = imp(flood(gameWith([null, rule(1)]), 150));
  assert.equal(r1.ok, true);
  assert.ok(r1.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'),
    'baadh ke baad bhi kharab rule report hua');
  assert.ok(r1.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `report bounded: ${r1.warnings.length}`);

  const r2 = imp(flood(gameWith(rulesN(101)), 150));
  assert.equal(r2.game.rules.length, MAX_RULES);
  assert.ok(r2.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'),
    'baadh ke baad bhi truncation report hua');
  assert.ok(r2.warnings.length <= MAX_SANITIZE_WARNINGS + 3);

  // Theek cap bhar junk, phir kharab rule — phir bhi report.
  const r3 = imp(flood(gameWith([null, rule(1)]), MAX_SANITIZE_WARNINGS));
  assert.ok(r3.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));

  // Dono kind ek saath baadh ke baad: kharab + cap-truncation.
  const r4 = imp(flood(gameWith([null, ...rulesN(101)]), 150));
  assert.equal(r4.game.rules.length, MAX_RULES);
  assert.ok(r4.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));
  assert.ok(r4.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'));
  assert.ok(r4.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `dono kind ke saath bhi bounded: ${r4.warnings.length}`);
});

// --------------------------------------------------------- bade payload
test('bada payload: theek cap par import, cap+1 aur Hindi-bytes par TOO_LARGE', () => {
  const base = JSON.stringify(gameWith([rule(1)]));
  const exact = base + ' '.repeat(MAX_JSON_BYTES - base.length);
  assert.equal(exact.length, MAX_JSON_BYTES);
  const rExact = importGameJSON(exact);
  assert.equal(rExact.ok, true, 'theek 512KB chala');
  assert.equal(rExact.game.rules.length, 1);

  const over = importGameJSON(`${exact} `);
  assert.equal(over.ok, false);
  assert.equal(over.game, null);
  assert.deepEqual(over.errors.map((e) => e.code), ['TOO_LARGE']);

  // Akshar cap se kam, par UTF-8 bytes cap se zyada (क = 3 bytes).
  const hindi = gameWith([{
    id: 'r1', when: { event: 'gameStart' },
    then: { action: 'showText', textHi: 'क'.repeat(200000) },
  }]);
  const hindiText = JSON.stringify(hindi);
  assert.ok(hindiText.length < MAX_JSON_BYTES, 'akshar cap ke andar');
  assert.ok(new TextEncoder().encode(hindiText).length > MAX_JSON_BYTES, 'bytes cap ke paar');
  const rHindi = importGameJSON(hindiText);
  assert.equal(rHindi.ok, false);
  assert.deepEqual(rHindi.errors.map((e) => e.code), ['TOO_LARGE']);
});

test('bade/hostile rule andar: lamba text, bahut keys, gehri nesting, __proto__', () => {
  // Cap ke andar bada text wala rule chhoote, sibling bache.
  const r1 = imp(gameWith([
    { id: 'r1', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'a'.repeat(400000) } },
    rule(2),
  ]));
  assert.equal(r1.ok, true);
  assert.deepEqual(r1.game.rules.map((x) => x.id), ['rule-2']);
  assert.ok(ruleLoss(r1).length >= 1);

  // 150 junk keys wala rule (id/when/then pehle ya baad mein) chhoote.
  for (const make of [
    () => { const o = { ...rule(1) }; for (let i = 0; i < 150; i++) o[`k${i}`] = i; return o; },
    () => { const o = {}; for (let i = 0; i < 150; i++) o[`k${i}`] = i; return Object.assign(o, rule(1)); },
  ]) {
    const r = imp(gameWith([make(), rule(2)]));
    assert.deepEqual(r.game.rules.map((x) => x.id), ['rule-2']);
    assert.ok(ruleLoss(r).length >= 1);
  }

  // Gehri nesting extra key mein: rule chhoote, crash nahi.
  let deep = {}; let cur = deep;
  for (let i = 0; i < 50; i++) { cur.a = {}; cur = cur.a; }
  const r2 = imp(gameWith([{ ...rule(1), deep }, rule(2)]));
  assert.deepEqual(r2.game.rules.map((x) => x.id), ['rule-2']);

  // __proto__ rule ke andar: key drop, rule bachta hai, pollution nahi.
  const protoText = JSON.stringify(gameWith([rule(1)]))
    .replace('"id":"rule-1"', '"id":"rule-1","__proto__":{"polluted":1}');
  const r3 = importGameJSON(protoText);
  assert.equal(r3.ok, true);
  assert.equal(r3.game.rules.length, 1);
  assert.equal({}.polluted, undefined);
  assert.ok(r3.warnings.some((w) => w.code === 'HOSTILE_KEY'));
  assert.equal(ruleLoss(r3).length, 0, 'rule bacha to jhootha rule-loss nahi');

  // n=1e999 (Infinity banta hai): rule chhoote, notice code ke saath.
  const infText = JSON.stringify(gameWith([rule(1)])).replace('"n":1', '"n":1e999');
  const r4 = importGameJSON(infText);
  assert.equal(r4.ok, true);
  assert.equal(r4.game.rules.length, 0);
  assert.ok(ruleLoss(r4).length >= 1);
});

// ------------------------------------------------------------ saaf raaste
test('saare kharab = khaali rules par valid game; khaali rules = koi warning nahi', () => {
  const r = imp(gameWith([null, 'x', {}]));
  assert.equal(r.ok, true);
  assert.deepEqual(r.game.rules, []);
  assert.equal(validateGame(r.game).ok, true);
  assert.equal(exportGameJSON(r.game).ok, true, 'saaf hua game export chale');
  assert.equal(ruleLoss(r).length, 3, 'teeno chhootna report hua');

  const clean = imp(gameWith([]));
  assert.equal(clean.ok, true);
  assert.deepEqual(clean.warnings, []);
});

test('import ke baad round-trip saaf: dobara import par rule-loss nahi', () => {
  const r1 = imp(gameWith([null, rule(1), rule(1), ...rulesN(150).slice(1)]));
  assert.equal(r1.ok, true);
  assert.equal(r1.game.rules.length, MAX_RULES);
  const exported = exportGameJSON(r1.game);
  assert.equal(exported.ok, true);
  const r2 = importGameJSON(exported.text);
  assert.equal(r2.ok, true);
  assert.equal(r2.game.rules.length, MAX_RULES);
  assert.equal(ruleLoss(r2).length, 0, 'saaf file par notice nahi aana chahiye');
});

// ------------------------------------------------- notice tri-bhasha (UI)
test('notice tri-bhasha: non-object rule chhoote to exact status teeno bhasha mein', async () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const { app, els } = bootFake({ lang });
    await settle();
    await importViaUi(els, gameWith([null, rule(1)]));
    assert.equal(app.editor.game.rules.length, 1, lang);
    assert.equal(els.get('status').textContent, NOTICE[lang], `${lang} notice`);
  }
});

test('notice: rules galat type aur warnings-baadh par bhi aata hai', async () => {
  const en = bootFake({ lang: 'en' });
  await settle();
  await importViaUi(en.els, gameWith('junk'));
  // Wave 35 Task 239: sankhya jaanna mumkin nahi, alag line.
  assert.equal(en.els.get('status').textContent,
    '⚠️ The rules did not come in — the rules in the file could not be read. Check the rules list and make any rules you still need again.',
    'rules:"junk" par notice');

  const hg = bootFake({ lang: 'hinglish' });
  await settle();
  const flooded = gameWith(rulesN(101));
  for (let i = 0; i < 150; i++) flooded[`junk${i}`] = i;
  await importViaUi(hg.els, flooded);
  assert.equal(hg.app.editor.game.rules.length, MAX_RULES);
  assert.equal(hg.els.get('status').textContent, NOTICE.hinglish, 'baadh ke baad bhi notice');
});

test('saaf import par notice nahi (en/hinglish bhi)', async () => {
  for (const lang of ['en', 'hinglish']) {
    const { app, els } = bootFake({ lang });
    await settle();
    await importViaUi(els, gameWith(rulesN(2)));
    assert.equal(app.editor.game.rules.length, 2, lang);
    assert.notEqual(els.get('status').textContent, NOTICE[lang], `${lang} saaf = notice nahi`);
  }
});
