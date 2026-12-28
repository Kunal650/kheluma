// Wave 43 Task 276: rule preview aur — preview/add dangling
// ref, preview sentence correctness aur kinare.
// Wave 42 mein preview dangling par wahi UNKNOWN_TARGET
// bolne laga jo add bolta hai. Yahan uske aage preview aur
// add ka mel har kinare par: checkpoint/door when-dangling,
// wrong-type/case/padded ref, cap (100 rules) par preview,
// clamp hue number/text ka preview = stored rule, aur
// sentence ki sachchai (showText ka sandesh exact quote,
// playSound ka naam picker wali bhasha mein, saare
// event×action×bhasha combo).
//
// Chaar asal bug mile aur fix hue:
// 1. fillPhrase substitution ke BAAD "()" aur whitespace
//    saaf karta tha — showText "( )" preview se poora gayab,
//    "hello () world" ka "()" ud jaata, "a  b" sikud jaata.
//    Sandesh jo khelega wahi preview mein exact dikhe.
// 2. playSound sentence har bhasha mein English id bolta
//    tha — picker mein "सिक्का" chuno, preview "(coin)".
//    Ab picker wala label hi sentence mein hai.
// 3. Cap par (100 rules) preview saaf sentence dikhata tha
//    jabki add TOO_MANY_RULES par rukta tha — preview ab
//    add wali hi baat bolta hai (param error pehle, cap
//    baad mein, add ke kram mein), add/remove par refresh.
// 4. showText 280-char clamp surrogate pair beech se kaat
//    deta tha — stored text mein lone surrogate, preview
//    mein toota akshar. Ab pair poora girta hai.
// Poori jaanch: docs/RULE-PREVIEW-WAVE43.md.
// Real phone: UNTESTED (Node/fake-DOM numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RULE_EVENTS, RULE_ACTIONS, MAX_RULES, coerceRuleParams,
  defaultRuleParams, createRuleDraft, setWhen, setThen,
  updateRuleDraftParams, ruleSentence, ruleCardHTML,
  validateRules,
} from '../src/rules.js';
import { ruleSummary } from '../src/rule-delete.js';
import { ERROR_MESSAGES } from '../src/error-messages.js';
import { boot } from '../src/app.js';

const ENTS = [
  { id: 'door-1', type: 'door', x: 10, y: 6 },
  { id: 'switch-1', type: 'switch', x: 6, y: 6 },
  { id: 'checkpoint-1', type: 'checkpoint', x: 3, y: 6 },
];
const CTX = { entities: ENTS };
const rule = (when, then) => ({ id: 'r-1', when, then });

// --- Sentence sachchai: showText exact quote ------------------------------

test('BUG: showText sandesh preview mein exact — "()" aur whitespace nahi udta', () => {
  for (const text of ['( )', '()', 'hello () world', 'a  b', 'a\tb\nc',
    '{count} {text} $& $$', 'मिले हों (ठीक)']) {
    const r = rule({ event: 'gameStart' },
      { action: 'showText', textHi: text });
    assert.equal(ruleSentence(r, 'hi'),
      `जब खेल शुरू हो तो संदेश दिखे: "${text}"`, JSON.stringify(text));
    // Summary ek-line hai (whitespace sikudta hai) par "()"
    // wahan bhi nahi udta.
    assert.equal(ruleSummary(r, 'hi'),
      ruleSentence(r, 'hi').replace(/\s+/g, ' '));
  }
  // English/Hinglish mein bhi wahi sandesh, apni phrase ke saath.
  const r = rule({ event: 'gameStart' },
    { action: 'showText', textHi: '( )', textEn: '( )' });
  assert.equal(ruleSentence(r, 'en'),
    'When the game starts, show the message: "( )"');
  assert.equal(ruleSentence(r, 'hinglish'),
    'Jab khel shuru ho toh sandesh dikhe: "( )"');
  // Card HTML mein sandesh escaped hai par "()" bacha hai.
  const evil = rule({ event: 'gameStart' },
    { action: 'showText', textHi: '<b>()</b>' });
  assert.ok(ruleCardHTML(evil, 'hi').includes('&lt;b&gt;()&lt;/b&gt;'));
  // Khaali optional id par khaali koshthak ab bhi nahi dikhta.
  assert.equal(
    ruleSentence(rule({ event: 'doorOpened' }, { action: 'winGame' }), 'hi'),
    'जब दरवाज़ा खुले तो खिलाड़ी जीत जाए');
  assert.equal(
    ruleSentence(rule({ event: 'switchPressed' }, { action: 'winGame' }), 'en'),
    'When a switch is pressed, the player wins');
});

test('BUG: playSound sentence picker wala label bolta hai, English id nahi', () => {
  const expected = {
    jump: ['कूद', 'jump', 'kood'], coin: ['सिक्का', 'coin', 'sikka'],
    door: ['दरवाज़ा', 'door', 'darwaza'], win: ['जीत', 'win', 'jeet'],
    lose: ['हार', 'lose', 'haar'], tap: ['टैप', 'tap', 'tap'],
  };
  for (const [name, [hi, en, hinglish]] of Object.entries(expected)) {
    const r = rule({ event: 'gameStart' }, { action: 'playSound', name });
    assert.equal(ruleSentence(r, 'hi'),
      `जब खेल शुरू हो तो आवाज़ बजे (${hi})`, name);
    assert.equal(ruleSentence(r, 'en'),
      `When the game starts, play the ${en} sound`, name);
    assert.equal(ruleSentence(r, 'hinglish'),
      `Jab khel shuru ho toh awaaz baje (${hinglish})`, name);
  }
});

test('saare event×action×bhasha combo: sentence saaf, placeholder nahi bachta', () => {
  let count = 0;
  for (const e of RULE_EVENTS) {
    for (const a of RULE_ACTIONS) {
      const r = rule(
        { event: e.id, ...defaultRuleParams('when', e.id, CTX) },
        { action: a.id, ...defaultRuleParams('then', a.id, CTX) });
      assert.equal(validateRules([r]).ok, true, `${e.id}/${a.id} valid`);
      for (const lang of ['hi', 'en', 'hinglish']) {
        const s = ruleSentence(r, lang);
        count += 1;
        assert.ok(s.length > 5, `${e.id}/${a.id}/${lang}`);
        assert.ok(!/[{}]/.test(s), `${e.id}/${a.id}/${lang}: ${s}`);
        assert.ok(!/undefined|NaN|\(\)| {2}/.test(s),
          `${e.id}/${a.id}/${lang}: ${s}`);
        // Agar sirf count-threshold (coin/enemy default count) par.
        const agar = /अगर|if |agar /.test(s);
        assert.equal(agar,
          e.id === 'coinCollected' || e.id === 'enemyStomped',
          `${e.id}/${a.id}/${lang}: ${s}`);
      }
    }
  }
  assert.equal(count, 9 * 8 * 3);
});

// --- Dangling kinare: preview/add ek raay ---------------------------------

test('dangling kinare: checkpoint/door when, closeDoor then, wrong-type, case', () => {
  const cases = [
    ['when', 'checkpointReached', { checkpointId: 'ghost-cp' }, 'when.checkpointId'],
    ['when', 'doorOpened', { doorId: 'ghost-door' }, 'when.doorId'],
    ['when', 'switchPressed', { switchId: 'door-1' }, 'when.switchId'],
    ['when', 'doorOpened', { doorId: 'switch-1' }, 'when.doorId'],
    ['then', 'closeDoor', { doorId: 'checkpoint-1' }, 'then.doorId'],
    ['then', 'openDoor', { doorId: 'DOOR-1' }, 'then.doorId'],
    ['then', 'openDoor', { doorId: ' door-2 ' }, 'then.doorId'],
  ];
  for (const [side, id, raw, path] of cases) {
    const r = coerceRuleParams(side, id, raw, CTX);
    assert.equal(r.ok, false, `${id} ${JSON.stringify(raw)}`);
    assert.deepEqual(r.errors.map((e) => [e.code, e.path]),
      [['UNKNOWN_TARGET', path]], `${id} ${JSON.stringify(raw)}`);
  }
  // Padded asal ref trim hokar asal banta hai (API kinara);
  // khaali when = koi bhi, jaayaz hai.
  assert.deepEqual(
    coerceRuleParams('then', 'openDoor', { doorId: ' door-1 ' }, CTX).params,
    { doorId: 'door-1' });
  assert.equal(
    coerceRuleParams('when', 'checkpointReached', { checkpointId: '' }, CTX).ok,
    true);
  // Draft par dangling lagao to draft unchanged (preview ka
  // aadhaar wahi draft hai, add bhi wahi rokta hai).
  const draft = setThen(
    setWhen(createRuleDraft(), 'checkpointReached',
      { checkpointId: 'checkpoint-1' }),
    'closeDoor', { doorId: 'door-1' });
  const bad = updateRuleDraftParams(draft, 'when',
    { checkpointId: 'ghost-cp' }, CTX);
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.draft, draft);
});

test('clamp preview = stored: number round/range, text 280, surrogate pair nahi tootta', () => {
  for (const [raw, n] of [['0', 1], ['-5', 1], ['2.5', 3], ['99999', 1000]]) {
    const c = coerceRuleParams('then', 'addScore', { n: raw }, CTX);
    assert.equal(c.ok, true, raw);
    assert.deepEqual(c.params, { n }, raw);
    assert.ok(c.clamped.length >= 1, `${raw} clamp दर्ज hai`);
    assert.ok(ruleSentence(rule({ event: 'gameStart' },
      { action: 'addScore', ...c.params }), 'hi').includes(`तो ${n} अंक`),
    `${raw} preview stored number bole`);
  }
  // Lamba sandesh: stored 280, preview mein wahi exact.
  const long = 'क'.repeat(300);
  const c = coerceRuleParams('then', 'showText', { textHi: long }, CTX);
  assert.equal(c.params.textHi.length, 280);
  assert.ok(ruleSentence(rule({ event: 'gameStart' },
    { action: 'showText', ...c.params }), 'hi')
    .includes(`"${c.params.textHi}"`));
  // BUG: 280vi jagah emoji ka aadha hissa na bache.
  for (const tail of ['😀', '👨‍👩‍👧', '🇮🇳']) {
    const text = `${'a'.repeat(279)}${tail}${'b'.repeat(10)}`;
    const r = coerceRuleParams('then', 'showText', { textHi: text }, CTX);
    assert.equal(r.ok, true);
    assert.ok(r.params.textHi.length <= 280);
    assert.ok(!/[\uD800-\uDBFF]$/.test(r.params.textHi),
      `lone high surrogate: ${JSON.stringify(r.params.textHi.slice(-2))}`);
    assert.ok(!r.params.textHi.includes('\uFFFD'));
    assert.equal(validateRules([rule({ event: 'gameStart' },
      { action: 'showText', ...r.params })]).ok, true);
  }
});

// --- App: preview/add mel (fake-DOM) ---------------------------------------

class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this.innerHTML = ''; this.width = 1024; this.height = 448;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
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
function bootFake() {
  const els = new Map();
  const m = new Map();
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
  doc.getElementById('rule-when').value = 'switchPressed';
  doc.getElementById('rule-then').value = 'openDoor';
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    return { app: boot(doc), els };
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
function setForm(els, when, whenParams, then, thenParams) {
  els.get('rule-when').value = when;
  els.get('rule-then').value = then;
  els.get('rule-when-params').querySelectorAll = () =>
    Object.entries(whenParams).map(([k, v]) =>
      ({ dataset: { ruleParam: k }, value: v }));
  els.get('rule-then-params').querySelectorAll = () =>
    Object.entries(thenParams).map(([k, v]) =>
      ({ dataset: { ruleParam: k }, value: v }));
  els.get('rule-when-params').fire('input', {});
}

test('BUG: cap par preview add wali baat bole; add/remove par refresh', () => {
  const { app, els } = bootFake();
  const preview = () => els.get('rule-preview').textContent;
  const capWarn = `⚠️ ${ERROR_MESSAGES.TOO_MANY_RULES.hi}`;
  const targetWarn = `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`;
  const sentence = 'जब बटन दबे (switch-1) तो दरवाज़ा खुले (door-1)';
  app.editor.game.rules = Array.from({ length: MAX_RULES - 1 }, (_, i) => ({
    id: `rule-${i + 1}`, when: { event: 'gameStart' },
    then: { action: 'winGame' },
  }));
  setForm(els, 'switchPressed', { switchId: 'switch-1' },
    'openDoor', { doorId: 'door-1' });
  assert.equal(preview(), sentence, '99 par sentence');
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, MAX_RULES, '100va juda');
  assert.equal(preview(), capWarn, 'cap par preview cap bole, sentence nahi');
  // Dangling + cap: add ka kram param error pehle — preview bhi wahi.
  setForm(els, 'switchPressed', { switchId: 'ghost-switch' },
    'openDoor', { doorId: 'door-1' });
  assert.equal(preview(), targetWarn);
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, MAX_RULES);
  assert.equal(els.get('status').textContent, targetWarn, 'add status wahi');
  // Dangling theek karo to cap wali baat wapas.
  setForm(els, 'switchPressed', { switchId: 'switch-1' },
    'openDoor', { doorId: 'door-1' });
  assert.equal(preview(), capWarn);
  els.get('rule-add').click();
  assert.equal(els.get('status').textContent, capWarn, 'add cap bole');
  // Ek rule hatao to preview sentence par wapas.
  els.get('rules-list').fire('click', {
    target: { closest: () => ({ dataset: { ruleRemove: '0' } }) },
  });
  assert.equal(app.editor.game.rules.length, MAX_RULES - 1);
  assert.equal(preview(), sentence, 'jagah bante hi sentence wapas');
});

test('app preview = stored rule sentence: showText exact, playSound label', () => {
  const { app, els } = bootFake();
  const preview = () => els.get('rule-preview').textContent;
  app.editor.game.rules = [];
  setForm(els, 'gameStart', {}, 'showText',
    { textHi: '( ) a  b', textEn: '' });
  assert.equal(preview(),
    'जब खेल शुरू हो तो संदेश दिखे: "( ) a  b"');
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, 1);
  assert.equal(ruleSentence(app.editor.game.rules[0], 'hi'), preview(),
    'stored rule ka sentence preview jaisa');
  setForm(els, 'gameStart', {}, 'playSound', { name: 'coin' });
  assert.equal(preview(), 'जब खेल शुरू हो तो आवाज़ बजे (सिक्का)');
  els.get('rule-add').click();
  assert.deepEqual(app.editor.game.rules[1].then,
    { action: 'playSound', name: 'coin' }, 'stored id waisa hi');
  // Checkpoint dangling app mein bhi preview/add ek raay.
  setForm(els, 'checkpointReached', { checkpointId: 'ghost-cp' },
    'closeDoor', { doorId: 'door-1' });
  const warn = `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`;
  assert.equal(preview(), warn);
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, 2, 'dangling nahi juda');
  assert.equal(els.get('status').textContent, warn);
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/RULE-PREVIEW-WAVE43.md', import.meta.url), 'utf8');
  assert.match(doc, /Task 276/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
