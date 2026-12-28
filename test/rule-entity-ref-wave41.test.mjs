// Wave 41 Task 266: rule entity-reference kinare aur.
// Wave 40 Task 261 mein entity-ref param (doorId/switchId/
// checkpointId) ka pattern 64 se 128-char hua tha. Yahan uske
// aage ke kinare: lambai 65/127/128/129 har ref param par,
// charset kinare, dangling/wrong-type ref, duplicate (choice/
// entity/rule id/ref), switch props.targetId + key/door
// props.keyId lambe, aur picker/validation/import/export/
// share/remix/standalone-export/editor/sim sab raaston par
// round-trip.
//
// Ek asal bug mila aur fix hua (src/app.js currentDraft):
// when-side param error (misaal picker mein chuna 128-char
// switch jo ab game mein nahi — dangling) chupke se nigal
// jaata tha kyunki sirf then-side ke errors laute the; rule
// bina switchId ke "koi bhi switch" bankar jud jaata tha.
// Ab dono side ke errors judte hain, rule nahi judta aur
// UNKNOWN_TARGET status dikhta hai. Poori jaanch:
// docs/RULE-ENTITY-REF-WAVE41.md.
// Real phone: UNTESTED (Node/fake-DOM numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateRules, ruleTargetChoices, defaultRuleParams,
  coerceRuleParams, validateRuleParams, createRuleEngine,
  createRuleDraft, setWhen, setThen, draftToRule,
  updateRuleDraftParams, ruleParamFormHTML, ruleSentence,
  ruleCardHTML, MAX_RULES,
} from '../src/rules.js';
import { validateGame, MAX_ENTITY_ID_CHARS } from '../src/schema.js';
import { importGameJSON, exportGameJSON } from '../src/transfer.js';
import { encodeShareLink, decodeShareHash, remixCopy } from '../src/share.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createEditor, removeEntity, undo, redo, gameHash } from '../src/editor.js';
import { validateLevel } from '../src/validator.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { ERROR_MESSAGES } from '../src/error-messages.js';
import { boot } from '../src/app.js';

const ref = (n, ch = 'd') => ch.repeat(n);
const DOOR128 = `door-${'9'.repeat(123)}`;
const SWITCH128 = `switch-${'8'.repeat(121)}`;
const CHECK128 = `checkpoint-${'7'.repeat(117)}`;
const KEY128 = 'k'.repeat(128);

function makeGame(entities, rules) {
  const width = 28, height = 8;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[7 * width + x] = 1;
  return {
    version: 1, name: 'rule-ref-fixture', tileSize: 32, width, height,
    layers: {
      background: new Array(width * height).fill(0), solid,
      foreground: new Array(width * height).fill(0),
    },
    entities, settings: { lives: 99 },
    ...(rules ? { rules } : {}),
  };
}
const start = { id: 'start-1', type: 'start', x: 1, y: 6 };
const goal = { id: 'goal-1', type: 'goal', x: 24, y: 6 };
const LONG_ENTITIES = [
  start, goal,
  { id: CHECK128, type: 'checkpoint', x: 3, y: 6 },
  { id: 'key-1', type: 'key', x: 4, y: 6, props: { keyId: KEY128 } },
  { id: SWITCH128, type: 'switch', x: 6, y: 6, props: { targetId: DOOR128 } },
  { id: DOOR128, type: 'door', x: 10, y: 6, props: { keyId: KEY128 } },
];
const LONG_RULES = [
  { id: 'r1', when: { event: 'switchPressed', switchId: SWITCH128 }, then: { action: 'openDoor', doorId: DOOR128 } },
  { id: 'r2', when: { event: 'doorOpened', doorId: DOOR128 }, then: { action: 'closeDoor', doorId: DOOR128 } },
  { id: 'r3', when: { event: 'checkpointReached', checkpointId: CHECK128 }, then: { action: 'addLife', n: 1 } },
  // Duplicate ref, alag rule id — bilkul jaayaz hai.
  { id: 'r4', when: { event: 'switchPressed', switchId: SWITCH128 }, then: { action: 'openDoor', doorId: DOOR128 } },
];

// --- Lambai kinare har ref param par ------------------------------------

test('lambai 65/127/128 har ref param par valid, 129 har jagah BAD_PARAM', () => {
  const sides = [
    ['when', 'doorOpened', 'doorId', 'door'],
    ['when', 'switchPressed', 'switchId', 'switch'],
    ['when', 'checkpointReached', 'checkpointId', 'checkpoint'],
    ['then', 'openDoor', 'doorId', 'door'],
    ['then', 'closeDoor', 'doorId', 'door'],
  ];
  for (const [side, entryId, param, type] of sides) {
    for (const n of [1, 64, 65, 127, 128, 129]) {
      const value = ref(n);
      const ok = n <= MAX_ENTITY_ID_CHARS;
      const rule = side === 'when'
        ? { id: 'r', when: { event: entryId, [param]: value }, then: { action: 'addLife', n: 1 } }
        : { id: 'r', when: { event: 'gameStart' }, then: { action: entryId, [param]: value } };
      assert.equal(validateRules([rule]).ok, ok, `${entryId}.${param} ${n} validate`);
      if (!ok) assert.ok(validateRules([rule]).errors.some((e) => e.code === 'BAD_PARAM'));
      const entities = [{ id: value, type, x: 1, y: 1 }];
      assert.equal(
        coerceRuleParams(side, entryId, { [param]: value }, { entities }).ok, ok,
        `${entryId}.${param} ${n} coerce`);
      assert.equal(
        validateRuleParams(side, entryId, { [param]: value }, { entities }).ok, ok,
        `${entryId}.${param} ${n} validateParams`);
      assert.equal(ruleTargetChoices(type, { entities }).length, ok ? 1 : 0,
        `${type} choice ${n}`);
      const html = ruleParamFormHTML(side, entryId, { entities });
      assert.equal(html.includes(`value="${value}"`), ok, `${entryId} form ${n}`);
    }
  }
  // Required default: pehla valid lamba target; invalid pehla chhootta hai.
  assert.deepEqual(
    defaultRuleParams('then', 'openDoor', {
      entities: [{ id: 'bad id', type: 'door' }, { id: DOOR128, type: 'door' }],
    }),
    { doorId: DOOR128 });
  // Optional ref ka default khaali = param gayab ("koi bhi").
  assert.deepEqual(
    defaultRuleParams('when', 'switchPressed', { entities: LONG_ENTITIES }), {});
  // Draft raasta 128 par exact, 129 par draft unchanged + BAD_PARAM.
  let draft = setThen(
    setWhen(createRuleDraft(), 'switchPressed', { switchId: SWITCH128 }),
    'openDoor', { doorId: DOOR128 });
  assert.equal(draftToRule(draft, 'r-long').ok, true);
  const bad = updateRuleDraftParams(
    draft, 'then', { doorId: ref(129) }, { entities: LONG_ENTITIES });
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.draft, draft, 'error par asal draft unchanged');
  assert.ok(bad.errors.some((e) => e.code === 'BAD_PARAM'));
  draft = updateRuleDraftParams(
    draft, 'then', { doorId: DOOR128 }, { entities: LONG_ENTITIES }).draft;
  assert.equal(draft.then.doorId, DOOR128);
});

test('charset kinare: coerce aur validate ek raay, trim sirf form ka hai', () => {
  const good = ['-', '_', '-_-', 'A', '0', '__proto__', 'constructor',
    'prototype', '-'.repeat(128), '_'.repeat(128), 'aB09-_'.repeat(21) + 'ab'];
  const bad = ['a.b', 'a/b', 'a\\b', 'a b', 'a\nb', 'é', '🪙', '"x"', "'x'",
    '<x>', 'a=b', 'a:b', 'a;b', 'a,b', 'a#b', 'a?b', 'a&b', 'a%b', 'a+b',
    'a~b', 'a@b', 'a!b', 'a$b', 'a(b)', 'a[b]', 'a{b}', 'a|b', 'a^b', 'a*b',
    '../etc', 'door-🪙', 'a\u200bb', 'a\u202eb', '_'.repeat(129)];
  const check = (value) => ({
    coerce: coerceRuleParams('then', 'openDoor', { doorId: value }).ok,
    validate: validateRules([{
      id: 'r', when: { event: 'gameStart' },
      then: { action: 'openDoor', doorId: value },
    }]).ok,
  });
  for (const value of good) assert.deepEqual(check(value), { coerce: true, validate: true }, value);
  for (const value of bad) assert.deepEqual(check(value), { coerce: false, validate: false }, JSON.stringify(value));
  // Form trim: kinare space wala 128-char ref coerce mein saaf
  // hokar exact banta hai; stored rule mein wahi space BAD_PARAM.
  const padded = `  ${DOOR128}  `;
  assert.deepEqual(
    coerceRuleParams('then', 'openDoor', { doorId: padded }).params,
    { doorId: DOOR128 });
  assert.equal(check(padded).validate, false);
  assert.equal(
    validateRuleParams('then', 'openDoor', { doorId: padded }).ok, false,
    'strict validateParams trim nahi karta');
  // Non-string / khaali optional: stored mein BAD_PARAM, form
  // mein khaali/null = "koi bhi" (param gayab), baaki BAD_PARAM.
  for (const value of ['', null, 42, true, {}, [], ['door-1']]) {
    const rule = { id: 'r', when: { event: 'doorOpened', doorId: value }, then: { action: 'addLife', n: 1 } };
    assert.ok(validateRules([rule]).errors.some((e) => e.code === 'BAD_PARAM'),
      `stored ${JSON.stringify(value)}`);
    const coerced = coerceRuleParams('when', 'doorOpened', { doorId: value });
    if (value === '' || value === null) {
      assert.equal(coerced.ok, true);
      assert.deepEqual(coerced.params, {});
    } else {
      assert.ok(coerced.errors.some((e) => e.code === 'BAD_PARAM'));
    }
  }
  // __proto__/constructor door asal mein khulta hai, prototype nahi bigadta.
  const game = makeGame([start, goal, { id: '__proto__', type: 'door', x: 10, y: 6 }]);
  const sim = createSim(game);
  createRuleEngine([{
    id: 'r', when: { event: 'gameStart' },
    then: { action: 'openDoor', doorId: '__proto__' },
  }]).fire('gameStart', {}, sim);
  assert.ok(sim.openedDoors.has('__proto__'));
  assert.equal({}.polluted, undefined);
});

// --- Dangling / wrong-type / duplicate -----------------------------------

test('dangling/wrong-type ref: picker-coerce UNKNOWN_TARGET, stored rule jaayaz, ghost nahi khulta', () => {
  const entities = LONG_ENTITIES;
  // 127-char prefix dangling hai, 128-char switch door ki jagah wrong-type.
  for (const [side, entryId, param, value] of [
    ['then', 'openDoor', 'doorId', DOOR128.slice(0, 127)],
    ['then', 'openDoor', 'doorId', SWITCH128],
    ['when', 'switchPressed', 'switchId', DOOR128],
    ['when', 'checkpointReached', 'checkpointId', ref(128, 'x')],
  ]) {
    const coerced = coerceRuleParams(side, entryId, { [param]: value }, { entities });
    assert.equal(coerced.ok, false, `${entryId}.${param}`);
    assert.ok(coerced.errors.some((e) => e.code === 'UNKNOWN_TARGET'));
    assert.ok(validateRuleParams(side, entryId, { [param]: value }, { entities })
      .errors.some((e) => e.code === 'UNKNOWN_TARGET'));
    // Context na ho to sirf pattern jaanch hai — dangling chalega.
    assert.equal(coerceRuleParams(side, entryId, { [param]: value }).ok, true);
  }
  // Stored dangling rules poori game mein valid rehte hain
  // (darwaza delete, rule reh gaya — import/share bhi rakhte hain).
  const danglingGame = makeGame([start, goal], LONG_RULES);
  assert.equal(validateGame(danglingGame).ok, true);
  const imported = importGameJSON(JSON.stringify(danglingGame));
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.game.rules, LONG_RULES);
  assert.deepEqual(imported.warnings, []);
  const decoded = decodeShareHash(encodeShareLink(danglingGame).hash);
  assert.deepEqual(decoded.game.rules, LONG_RULES);
  // Engine: dangling 128-char door ghost nahi banta, hash control jaisa.
  const ghost = { id: 'g', when: { event: 'gameStart' }, then: { action: 'openDoor', doorId: ref(128, 'g') } };
  const simA = createSim(danglingGame);
  const simB = createSim(danglingGame);
  createRuleEngine([ghost]).fire('gameStart', {}, simA);
  assert.equal(simA.openedDoors.size, 0);
  assert.equal(simHash(simA), simHash(simB), 'hash pin barkarar');
  // Form mein dangling current value selected option bankar
  // dikhta hai (chupke se gayab nahi), taaki coerce use pakde.
  const html = ruleParamFormHTML('then', 'openDoor', {
    entities, values: { doorId: ref(127, 'x') },
  });
  assert.ok(html.includes(`<option value="${ref(127, 'x')}" selected>`));
  assert.ok(html.includes(`<option value="${DOOR128}">`));
});

test('duplicate kinare: choice dedup, entity dup reject, rule id dup drop, ref dup jaayaz', () => {
  assert.deepEqual(
    ruleTargetChoices('door', {
      entities: [
        { id: DOOR128, type: 'door' }, { id: DOOR128, type: 'door' },
        { id: DOOR128, type: 'switch' }, { id: ref(129), type: 'door' },
        { id: 'bad id', type: 'door' }, null, { type: 'door' },
      ],
    }).map((c) => c.value),
    [DOOR128]);
  // {targets} context bhi wahi kinare maanta hai.
  assert.deepEqual(
    ruleTargetChoices('door', {
      targets: { door: [DOOR128, { value: ref(127), label: 'L' }, ref(129), 'bad id', 42, null] },
    }).map((c) => c.value),
    [DOOR128, ref(127)]);
  // Duplicate lambi entity id: import/share reject.
  const dupGame = makeGame([
    start, goal,
    { id: DOOR128, type: 'door', x: 9, y: 6 },
    { id: DOOR128, type: 'switch', x: 10, y: 6 },
  ], LONG_RULES);
  const dupImport = importGameJSON(JSON.stringify(dupGame));
  assert.equal(dupImport.ok, false);
  assert.ok(dupImport.errors.some((e) => e.code === 'DUPLICATE_ID'));
  assert.equal(encodeShareLink(dupGame).ok, false);
  // Duplicate rule id (ref lambe): validate DUPLICATE_ID,
  // import dusra drop + warning, pehla exact bachta hai.
  const dupRules = [LONG_RULES[0], { ...LONG_RULES[0] }];
  assert.ok(validateRules(dupRules).errors.some((e) => e.code === 'DUPLICATE_ID'));
  const dupRuleImport = importGameJSON(
    JSON.stringify(makeGame(LONG_ENTITIES, dupRules)));
  assert.equal(dupRuleImport.ok, true);
  assert.deepEqual(dupRuleImport.game.rules, [LONG_RULES[0]]);
  assert.ok(dupRuleImport.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));
  // 100 rules, sab 128-char ref: cap par round-trip exact.
  const hundred = Array.from({ length: MAX_RULES }, (_, i) => ({
    id: `rule-${i + 1}`,
    when: { event: 'switchPressed', switchId: SWITCH128 },
    then: { action: 'openDoor', doorId: DOOR128 },
  }));
  const capGame = makeGame(LONG_ENTITIES, hundred);
  assert.equal(validateGame(capGame).ok, true);
  assert.deepEqual(
    importGameJSON(exportGameJSON(capGame).text).game.rules, hundred);
  assert.deepEqual(
    decodeShareHash(encodeShareLink(capGame).hash).game.rules, hundred);
});

// --- Round-trip: import/export/share/remix/standalone ---------------------

test('round-trip: 128-char door/switch/checkpoint/key ref import/export/share/remix exact', () => {
  const game = makeGame(LONG_ENTITIES, LONG_RULES);
  assert.equal(validateGame(game).ok, true);
  assert.equal(validateLevel(game).ok, true);

  const exported = exportGameJSON(game);
  assert.equal(exported.ok, true);
  assert.deepEqual(exported.warnings, []);
  const reimported = importGameJSON(exported.text);
  assert.equal(reimported.ok, true);
  assert.deepEqual(reimported.game.rules, LONG_RULES);
  assert.deepEqual(reimported.game.entities, LONG_ENTITIES);
  assert.equal(gameHash(reimported.game), gameHash(game));

  const encoded = encodeShareLink(game);
  assert.equal(encoded.ok, true);
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.game.rules, LONG_RULES);
  assert.deepEqual(decoded.game.entities, LONG_ENTITIES);
  assert.deepEqual(remixCopy(decoded.game).rules, LONG_RULES);
  assert.equal(validateGame(remixCopy(decoded.game)).ok, true);

  // Sentence/card mein lamba ref exact, escape barkarar.
  assert.ok(ruleSentence(LONG_RULES[0], 'en').includes(SWITCH128));
  assert.ok(ruleCardHTML(LONG_RULES[0], 'en').includes(DOOR128));

  // Standalone export HTML mein saare lambe ref exact ghuse hain.
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`../src/${name}.js`);
  }
  const built = buildExportHtml(game, { css: read('../styles.css'), jsModules });
  assert.equal(built.ok, true, JSON.stringify(built.errors));
  for (const id of [DOOR128, SWITCH128, CHECK128, KEY128]) {
    assert.ok(built.html.includes(id), `export mein ${id.slice(0, 12)}… exact`);
  }
});

test('129-char ref: export/share reject, import rule drop + warning, baaki bachta hai', () => {
  const badRule = {
    id: 'bad', when: { event: 'gameStart' },
    then: { action: 'openDoor', doorId: ref(129) },
  };
  const game = makeGame(LONG_ENTITIES, [LONG_RULES[0], badRule]);
  assert.equal(validateGame(game).ok, false);
  assert.ok(validateGame(game).errors.some((e) => e.code === 'BAD_PARAM'));
  assert.equal(exportGameJSON(game).ok, false);
  assert.equal(encodeShareLink(game).ok, false);
  const imported = importGameJSON(JSON.stringify(game));
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.game.rules, [LONG_RULES[0]], 'sahi rule bacha');
  assert.ok(imported.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));
});

// --- Sim / editor ----------------------------------------------------------

test('sim: 128-char checkpoint/key/switch/door poori game jeet-ti hai, engine exact-match', () => {
  const game = makeGame(LONG_ENTITIES, LONG_RULES);
  const sim = createSim(game);
  for (let i = 0; i < 900 && !sim.won; i++) stepSim(sim, { right: true });
  assert.equal(sim.won, true);
  assert.ok(sim.keys.has(KEY128));
  assert.ok(sim.openedDoors.has(DOOR128));
  assert.equal(sim.checkpointId, CHECK128);

  // Engine ref exact string hai: 127-prefix ya bade akshar nahi chalte.
  const engine = createRuleEngine([{
    id: 'r', when: { event: 'switchPressed', switchId: SWITCH128 },
    then: { action: 'addScore', n: 5 },
  }]);
  const s2 = createSim(game);
  assert.equal(engine.fire('switchPressed', { switchId: SWITCH128.slice(0, 127) }, s2).length, 0);
  assert.equal(engine.fire('switchPressed', { switchId: SWITCH128.toUpperCase() }, s2).length, 0);
  assert.equal(s2.score, 0);
  assert.equal(engine.fire('switchPressed', { switchId: SWITCH128 }, s2).length, 1);
  assert.equal(s2.score, 5);
  // closeDoor 128-char par bhi exact.
  s2.openedDoors.add(DOOR128);
  createRuleEngine([{
    id: 'c', when: { event: 'gameStart' },
    then: { action: 'closeDoor', doorId: DOOR128 },
  }]).fire('gameStart', {}, s2);
  assert.equal(s2.openedDoors.has(DOOR128), false);
});

test('editor: lamba darwaza hatao to rule dangling bachta hai, undo exact wapas', () => {
  const game = makeGame(LONG_ENTITIES, LONG_RULES);
  const editor = createEditor(game);
  const before = gameHash(editor.game);
  assert.equal(removeEntity(editor, DOOR128), true);
  assert.deepEqual(editor.game.rules, LONG_RULES, 'rule chupke se nahi gaya');
  assert.equal(validateGame(editor.game).ok, true, 'dangling game valid');
  assert.equal(undo(editor), true);
  assert.equal(gameHash(editor.game), before);
  assert.equal(redo(editor), true);
  assert.equal(editor.game.entities.some((e) => e.id === DOOR128), false);
});

// --- Asal bug: app currentDraft when-side error nigalta tha ----------------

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
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    return { app: boot(doc), els };
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
function setRuleForm(els, switchId, doorId) {
  els.get('rule-when').value = 'switchPressed';
  els.get('rule-then').value = 'openDoor';
  els.get('rule-when-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'switchId' }, value: switchId }];
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'doorId' }, value: doorId }];
}

test('BUG: picker ka dangling 128-char switch rule ko "koi bhi" nahi banata', () => {
  const { app, els } = bootFake();
  const before = app.editor.game.rules.length;
  // Chuna hua switch game mein nahi (hata diya gaya / dangling),
  // then-side bilkul sahi hai. Pehle when error nigal jaata tha
  // aur rule bina switchId jud jaata tha.
  setRuleForm(els, SWITCH128, 'door-1');
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, before, 'rule nahi juda');
  assert.equal(els.get('status').textContent,
    `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`);
  // Then-side dangling bhi waisa hi rukta hai (purana vyavhaar pin).
  setRuleForm(els, 'switch-1', DOOR128);
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, before);
  assert.equal(els.get('status').textContent,
    `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`);
  // Asal 128-char switch maujood ho to rule exact judta hai.
  app.editor.game.entities.push(
    { id: SWITCH128, type: 'switch', x: 5, y: 12 });
  setRuleForm(els, SWITCH128, 'door-1');
  els.get('rule-add').click();
  assert.equal(app.editor.game.rules.length, before + 1);
  assert.deepEqual(app.editor.game.rules.at(-1).when,
    { event: 'switchPressed', switchId: SWITCH128 });
  assert.deepEqual(app.editor.game.rules.at(-1).then,
    { action: 'openDoor', doorId: 'door-1' });
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/RULE-ENTITY-REF-WAVE41.md', import.meta.url), 'utf8');
  assert.match(doc, /Task 266/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
