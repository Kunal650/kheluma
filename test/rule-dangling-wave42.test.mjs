// Wave 42 Task 271: rule dangling kinare aur.
// Wave 41 Task 266 mein picker ka dangling when-ref
// UNKNOWN_TARGET error nigal jaata tha — add rukna fix hua.
// Yahan uske aage: then-side dangling, when+then dono
// dangling, entity delete ke baad bacha rule (remove/erase/
// resize), import/share se aaya dangling, undo/redo ke baad
// dangling, rule edit karke target hataana, duplicate/
// dangling mix.
//
// Teen asal bug mile aur fix hue:
// 1. Preview (src/app.js updateRulePreview) dangling ref
//    chupke se gira deta tha — when-dangling preview "koi bhi
//    switch" jaisa, then-dangling bina darwaze ke "darwaza
//    khule", dono-dangling bilkul saaf dikhta tha, jabki add
//    rukta tha. Ab preview wahi UNKNOWN_TARGET bole jo add
//    bolega (hi/en/hinglish copy pehle se thi).
// 2. Game badalne par (import/share/new/remix — adoptGame)
//    rule picker purane game ke entities dikhata rehta tha;
//    share-link se khula game bhi demo ke door-1/switch-1
//    offer karta tha jo us game mein the hi nahi. Ab
//    adoptGame picker naye game se bharta hai.
// 3. validateRuleParams pattern-galti (129-char/bad charset)
//    par BAD_PARAM + UNKNOWN_TARGET dono deta tha, coerce
//    sirf BAD_PARAM — do virodhi sandesh. Ab ek raay.
// Poori jaanch: docs/RULE-DANGLING-WAVE42.md.
// Real phone: UNTESTED (Node/fake-DOM numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateRules, coerceRuleParams, validateRuleParams,
  createRuleEngine, createRuleDraft, setWhen, setThen,
  updateRuleDraftParams, ruleSentence, MAX_RULES,
} from '../src/rules.js';
import { validateGame } from '../src/schema.js';
import { importGameJSON, exportGameJSON } from '../src/transfer.js';
import { encodeShareLink, decodeShareHash, remixCopy } from '../src/share.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import {
  createEditor, removeEntity, removeEntityAt, placeEntity,
  paintTile, undo, redo, resizeGame, gameHash,
} from '../src/editor.js';
import { replaceRule, removeRule } from '../src/rule-delete.js';
import { ERROR_MESSAGES, formatRulesImportNotice } from '../src/error-messages.js';
import { boot } from '../src/app.js';

function makeGame(entities, rules) {
  const width = 28, height = 8;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[7 * width + x] = 1;
  return {
    version: 1, name: 'dangling-fixture', tileSize: 32, width, height,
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
const door = { id: 'door-1', type: 'door', x: 10, y: 6 };
const door2 = { id: 'door-2', type: 'door', x: 12, y: 6 };
const sw = { id: 'switch-1', type: 'switch', x: 6, y: 6, props: { targetId: 'door-1' } };
const cp = { id: 'checkpoint-1', type: 'checkpoint', x: 3, y: 6 };
const ENTS = [start, goal, cp, sw, door, door2];
// Dono side dangling: switch bhi nahi, darwaza bhi nahi.
const BOTH_DANGLING = {
  id: 'r-both',
  when: { event: 'switchPressed', switchId: 'ghost-switch' },
  then: { action: 'openDoor', doorId: 'ghost-door' },
};
const THEN_DANGLING = {
  id: 'r-then',
  when: { event: 'switchPressed', switchId: 'switch-1' },
  then: { action: 'closeDoor', doorId: 'ghost-door' },
};

// --- Dono side dangling: coerce/draft/engine -------------------------------

test('when+then dono dangling: dono error, draft unchanged, engine ghost nahi', () => {
  const ctx = { entities: ENTS };
  const whenBad = coerceRuleParams('when', 'switchPressed', { switchId: 'ghost-switch' }, ctx);
  const thenBad = coerceRuleParams('then', 'openDoor', { doorId: 'ghost-door' }, ctx);
  assert.deepEqual(whenBad.errors.map((e) => [e.code, e.path]),
    [['UNKNOWN_TARGET', 'when.switchId']]);
  assert.deepEqual(thenBad.errors.map((e) => [e.code, e.path]),
    [['UNKNOWN_TARGET', 'then.doorId']]);
  // Draft par ek-ek karke lagao: har baar asal draft unchanged.
  const draft = setThen(
    setWhen(createRuleDraft(), 'switchPressed', { switchId: 'switch-1' }),
    'openDoor', { doorId: 'door-1' });
  for (const [side, raw] of [
    ['when', { switchId: 'ghost-switch' }],
    ['then', { doorId: 'ghost-door' }],
  ]) {
    const r = updateRuleDraftParams(draft, side, raw, ctx);
    assert.equal(r.ok, false);
    assert.deepEqual(r.draft, draft, `${side} error par draft unchanged`);
    assert.ok(r.errors.some((e) => e.code === 'UNKNOWN_TARGET'));
  }
  // Stored dono-dangling rule game mein valid hai (jaan-boojh
  // kar: entity delete par rule chupke se nahi jaata), lekin
  // asal switch dabne par nahi chalta aur ghost darwaza nahi
  // khulta — hash control jaisa pin.
  const game = makeGame(ENTS, [BOTH_DANGLING, THEN_DANGLING]);
  assert.equal(validateGame(game).ok, true);
  const simA = createSim(game);
  const simB = createSim(game);
  const engine = createRuleEngine(game.rules);
  assert.deepEqual(engine.fire('switchPressed', { switchId: 'switch-1' }, simA)
    .map((r) => r.ruleId), ['r-then'], 'sirf asal-switch wala chala');
  assert.equal(simA.openedDoors.size, 0, 'ghost darwaza nahi khula');
  assert.equal(simA._pendingDoorCloses?.size ?? 0, 0, 'ghost pending-close nahi');
  assert.equal(simHash(simA), simHash(simB), 'hash pin barkarar');
});

test('BUG: validateRuleParams pattern-galti par double error nahi deta', () => {
  const ctx = { entities: ENTS };
  // 129-char / bad charset: sirf BAD_PARAM, coerce se ek raay.
  for (const value of ['d'.repeat(129), 'a b', 'a/b', 'é']) {
    assert.deepEqual(
      validateRuleParams('then', 'openDoor', { doorId: value }, ctx)
        .errors.map((e) => e.code),
      ['BAD_PARAM'], JSON.stringify(value));
    assert.deepEqual(
      coerceRuleParams('then', 'openDoor', { doorId: value }, ctx)
        .errors.map((e) => e.code),
      ['BAD_PARAM'], `coerce ${JSON.stringify(value)}`);
  }
  // Pattern sahi par game mein nahi / wrong-type: UNKNOWN_TARGET.
  for (const value of ['ghost-door', 'switch-1', 'checkpoint-1']) {
    assert.deepEqual(
      validateRuleParams('then', 'openDoor', { doorId: value }, ctx)
        .errors.map((e) => e.code),
      ['UNKNOWN_TARGET'], value);
  }
  // Asal target: saaf.
  assert.equal(validateRuleParams('then', 'openDoor', { doorId: 'door-1' }, ctx).ok, true);
});

// --- Entity delete ke baad bacha rule --------------------------------------

test('entity delete (remove/removeAt/resize) ke baad rule dangling bachta hai', () => {
  const rules = [BOTH_DANGLING, {
    id: 'r-real',
    when: { event: 'checkpointReached', checkpointId: 'checkpoint-1' },
    then: { action: 'openDoor', doorId: 'door-1' },
  }];
  const editor = createEditor(makeGame(ENTS, rules));
  assert.equal(removeEntity(editor, 'door-1'), true);
  assert.equal(removeEntityAt(editor, 3, 6), true, 'checkpoint gaya');
  assert.deepEqual(editor.game.rules, rules, 'rule chupke se nahi gaya');
  assert.equal(validateGame(editor.game).ok, true, 'dangling game valid');
  // Naya darwaza rakho: door-2 maujood hai isliye door-3 banta
  // hai — dangling door-1 chupke se naye darwaze par nahi jaata.
  const placed = placeEntity(editor, 'door', 15, 6);
  assert.equal(placed.id, 'door-3');
  const sim = createSim(editor.game);
  createRuleEngine(rules).fire('checkpointReached', { checkpointId: 'checkpoint-1' }, sim);
  assert.equal(sim.openedDoors.size, 0, 'ghost checkpoint event par bhi darwaza nahi');
  // Resize se kinare wala darwaza gire to bhi rule bachta hai.
  const far = { id: 'door-far', type: 'door', x: 26, y: 6 };
  const ed2 = createEditor(makeGame([start, goal, far], [{
    id: 'r-far', when: { event: 'gameStart' },
    then: { action: 'openDoor', doorId: 'door-far' },
  }]));
  const resized = resizeGame(ed2, 'chhota');
  assert.equal(resized.ok, true);
  assert.equal(resized.dropped, 1);
  assert.equal(ed2.game.entities.some((e) => e.id === 'door-far'), false);
  assert.equal(ed2.game.rules[0].then.doorId, 'door-far', 'rule dangling bacha');
  assert.equal(validateGame(ed2.game).ok, true);
  assert.equal(undo(ed2), true);
  assert.equal(ed2.game.entities.some((e) => e.id === 'door-far'), true,
    'undo resize par darwaza wapas, rule phir asal');
});

// --- Undo/redo ke baad dangling --------------------------------------------

test('undo/redo sequence: dangling banta-mitta hai, rule har kadam exact', () => {
  const rules = [{
    id: 'r1', when: { event: 'switchPressed', switchId: 'switch-1' },
    then: { action: 'openDoor', doorId: 'door-1' },
  }];
  const editor = createEditor(makeGame(ENTS, rules));
  const hash0 = gameHash(editor.game);
  removeEntity(editor, 'door-1');
  const hashDoorGone = gameHash(editor.game);
  removeEntity(editor, 'switch-1');
  assert.deepEqual(editor.game.rules, rules, 'dono dangling, rule exact');
  assert.equal(undo(editor), true); // switch wapas
  assert.equal(gameHash(editor.game), hashDoorGone);
  assert.equal(undo(editor), true); // door wapas
  assert.equal(gameHash(editor.game), hash0, 'poora hash exact wapas');
  assert.equal(redo(editor), true);
  assert.equal(gameHash(editor.game), hashDoorGone);
  // Beech mein naya rule jodo (app ki tarah seedha), phir undo:
  // diff-entry sirf entity chhoota hai, naya rule nahi mitta.
  editor.game.rules = [...rules, THEN_DANGLING];
  assert.equal(undo(editor), true);
  assert.deepEqual(editor.game.entities.map((e) => e.id), ENTS.map((e) => e.id),
    'entities asal haalat mein wapas');
  assert.deepEqual(editor.game.rules, [...rules, THEN_DANGLING],
    'undo par joda rule bacha, dangling exact');
  // Undo ke baad naya kaam redo saaf karta hai — dangling
  // haalat redo se chupke se wapas nahi aati.
  assert.equal(paintTile(editor, 'solid', 0, 0, 1), true);
  assert.equal(redo(editor), false);
  assert.equal(editor.game.entities.some((e) => e.id === 'door-1'), true);
});

// --- Import/share se aaya dangling ------------------------------------------

test('import/share/remix/export: dono-dangling exact, bina warning', () => {
  const game = makeGame([start, goal], [BOTH_DANGLING, THEN_DANGLING]);
  assert.equal(validateGame(game).ok, true);
  const imported = importGameJSON(JSON.stringify(game));
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.game.rules, game.rules);
  assert.deepEqual(imported.warnings, [], 'dangling par warning nahi (by design)');
  const exported = exportGameJSON(game);
  assert.equal(exported.ok, true);
  assert.deepEqual(importGameJSON(exported.text).game.rules, game.rules);
  const encoded = encodeShareLink(game);
  assert.equal(encoded.ok, true);
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.game.rules, game.rules);
  assert.deepEqual(remixCopy(decoded.game).rules, game.rules);
  assert.equal(gameHash(decoded.game), gameHash(game), 'hash pin barkarar');
  // Sentence mein ghost id exact dikhta hai, chhupta nahi.
  assert.ok(ruleSentence(BOTH_DANGLING, 'hi').includes('ghost-switch'));
  assert.ok(ruleSentence(BOTH_DANGLING, 'en').includes('ghost-door'));
  assert.ok(ruleSentence(BOTH_DANGLING, 'hinglish').includes('ghost-door'));
});

test('duplicate/dangling/invalid/cap mix import: ginti sach, dangling bachte hain', () => {
  const rules = [];
  for (let i = 0; i < 98; i++) {
    rules.push({
      id: `r${i}`,
      when: { event: 'switchPressed', switchId: 'ghost-switch' },
      then: { action: 'openDoor', doorId: 'ghost-door' },
    });
  }
  rules.push({ id: 'r0', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1 } });
  rules.push({ id: 'bad', when: { event: 'gameStart' }, then: { action: 'openDoor', doorId: 'x'.repeat(129) } });
  rules.push({ id: 'extra', when: { event: 'gameStart' }, then: { action: 'addScore', n: 2 } });
  const imported = importGameJSON(JSON.stringify(makeGame([start, goal], rules)));
  assert.equal(imported.ok, true);
  assert.equal(imported.game.rules.length, 99, '98 dangling + extra bacha');
  assert.equal(imported.game.rules.at(-1).id, 'extra');
  const loss = imported.warnings.filter((w) => w.code === 'INVALID_RULE_DROPPED');
  assert.equal(loss.length, 2, 'duplicate + invalid, dono warning');
  assert.equal(loss[0].count, 2, 'pehle warning par kul ginti');
  assert.match(formatRulesImportNotice(imported.warnings, 'hi'), /2 नियम नहीं आए/);
  assert.match(formatRulesImportNotice(imported.warnings, 'en'), /2 rules did not come in/);
  assert.match(formatRulesImportNotice(imported.warnings, 'hinglish'), /2 niyam nahi aaye/);
  // Cap ke upar dangling: 101 mein 100 bachte, 1 truncated.
  const over = Array.from({ length: MAX_RULES + 1 }, (_, i) => ({
    id: `r${i}`, when: { event: 'gameStart' },
    then: { action: 'openDoor', doorId: 'ghost-door' },
  }));
  const overImported = importGameJSON(JSON.stringify(makeGame([start, goal], over)));
  assert.equal(overImported.game.rules.length, MAX_RULES);
  assert.ok(overImported.warnings.some(
    (w) => w.code === 'TRUNCATED' && w.path === 'rules' && w.count === 1));
  // Duplicate rule id + dangling: share encode reject,
  // validate DUPLICATE_ID — dangling hona chhoot nahi deta.
  const dup = [BOTH_DANGLING, { ...BOTH_DANGLING }];
  assert.ok(validateRules(dup).errors.some((e) => e.code === 'DUPLICATE_ID'));
  assert.equal(encodeShareLink(makeGame(ENTS, dup)).ok, false);
  // Duplicate entity id + dangling rule: import reject.
  const dupEnt = importGameJSON(JSON.stringify(makeGame(
    [start, goal, door, { ...door, x: 12 }], [BOTH_DANGLING])));
  assert.equal(dupEnt.ok, false);
  assert.ok(dupEnt.errors.some((e) => e.code === 'DUPLICATE_ID'));
});

// --- Rule edit karke target hataana -----------------------------------------

test('rule edit: then target hatao to rukta hai, when hatao to "koi bhi", dangling fix hota hai', () => {
  const game = makeGame(ENTS, [
    { id: 'r1', when: { event: 'switchPressed', switchId: 'switch-1' }, then: { action: 'openDoor', doorId: 'door-1' } },
    { id: 'r2', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1 } },
  ]);
  const before = JSON.parse(JSON.stringify(game.rules));
  // Then-side required target hataana: MISSING_PARAM, game unchanged.
  const noTarget = replaceRule(game, 0, {
    when: { event: 'switchPressed', switchId: 'switch-1' },
    then: { action: 'openDoor' },
  });
  assert.equal(noTarget.ok, false);
  assert.deepEqual(noTarget.errors.map((e) => e.code), ['MISSING_PARAM']);
  assert.deepEqual(game.rules, before, 'galti par game bilkul nahi badla');
  // When-side optional target hataana: "koi bhi switch" jaayaz.
  const anySwitch = replaceRule(game, 0, {
    when: { event: 'switchPressed' },
    then: { action: 'openDoor', doorId: 'door-1' },
  });
  assert.equal(anySwitch.ok, true);
  assert.deepEqual(game.rules[0].when, { event: 'switchPressed' });
  assert.equal(game.rules[0].id, 'r1', 'purana id bana raha');
  // Edit karke dono dangling karna stored roop mein jaayaz hai
  // (import jaisa), phir edit karke theek bhi hota hai.
  assert.equal(replaceRule(game, 0, {
    when: { event: 'doorOpened', doorId: 'ghost-door' },
    then: { action: 'closeDoor', doorId: 'ghost-door' },
  }).ok, true);
  assert.equal(validateGame(game).ok, true);
  assert.equal(replaceRule(game, 0, {
    when: { event: 'doorOpened', doorId: 'door-1' },
    then: { action: 'closeDoor', doorId: 'door-1' },
  }).ok, true);
  // Duplicate id par edit rukta hai, dangling ho ya na ho.
  const dupEdit = replaceRule(game, 0, {
    id: 'r2', when: { event: 'gameStart' },
    then: { action: 'openDoor', doorId: 'ghost-door' },
  });
  assert.equal(dupEdit.ok, false);
  assert.deepEqual(dupEdit.errors.map((e) => e.code), ['DUPLICATE_ID']);
  // Dangling rule hatana: baaki exact bachte hain.
  game.rules = [BOTH_DANGLING, game.rules[1]];
  const removed = removeRule(game, 0);
  assert.equal(removed.ok, true);
  assert.deepEqual(removed.removed, BOTH_DANGLING);
  assert.deepEqual(game.rules.map((r) => r.id), ['r2']);
});

// --- Duplicate ref dangling engine/sim ---------------------------------------

test('duplicate dangling ref: record banta hai, ghost state nahi, hash control jaisa', () => {
  const game = makeGame(ENTS, [
    { id: 'a', when: { event: 'gameStart' }, then: { action: 'openDoor', doorId: 'ghost-door' } },
    { id: 'b', when: { event: 'gameStart' }, then: { action: 'openDoor', doorId: 'ghost-door' } },
    { id: 'c', when: { event: 'gameStart' }, then: { action: 'closeDoor', doorId: 'ghost-door' } },
  ]);
  const simA = createSim(game);
  const simB = createSim(game);
  const applied = createRuleEngine(game.rules).fire('gameStart', {}, simA);
  assert.deepEqual(applied.map((r) => r.ruleId), ['a', 'b', 'c']);
  assert.equal(simA.openedDoors.size, 0);
  assert.equal(simHash(simA), simHash(simB), 'hash pin barkarar');
  // Sim mein asal switch dabne par dangling-switch rule nahi,
  // "koi bhi" wala haan — score se saabit.
  const simGame = makeGame(ENTS, [
    { id: 'ghost', when: { event: 'switchPressed', switchId: 'ghost-switch' }, then: { action: 'addScore', n: 100 } },
    { id: 'any', when: { event: 'switchPressed' }, then: { action: 'addScore', n: 5 } },
  ]);
  const sim = createSim(simGame);
  const engine = createRuleEngine(simGame.rules);
  for (let i = 0; i < 600 && sim.score === 0; i++) {
    stepSim(sim, { right: true });
    for (const ev of sim.events ?? []) {
      if (ev.type === 'switch') engine.fire('switchPressed', { switchId: ev.id }, sim);
    }
  }
  assert.equal(sim.score, 5, 'sirf koi-bhi wala chala, dangling nahi');
});

// --- App: preview + picker (fake-DOM) ----------------------------------------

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
function bootFake({ hash = '', promptValue = null } = {}) {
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
  // Asal browser mein select ka value pehla option hota hai.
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
function setRuleForm(els, switchId, doorId) {
  els.get('rule-when').value = 'switchPressed';
  els.get('rule-then').value = 'openDoor';
  els.get('rule-when-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'switchId' }, value: switchId }];
  els.get('rule-then-params').querySelectorAll =
    () => [{ dataset: { ruleParam: 'doorId' }, value: doorId }];
}

test('BUG: preview dangling ref nahi girata — when/then/dono par UNKNOWN_TARGET', () => {
  const { app, els } = bootFake();
  const preview = () => els.get('rule-preview').textContent;
  const warn = `⚠️ ${ERROR_MESSAGES.UNKNOWN_TARGET.hi}`;
  for (const [switchId, doorId, label] of [
    ['ghost-switch', 'door-1', 'when dangling'],
    ['switch-1', 'ghost-door', 'then dangling'],
    ['ghost-switch', 'ghost-door', 'dono dangling'],
  ]) {
    setRuleForm(els, switchId, doorId);
    els.get('rule-when-params').fire('input', {});
    assert.equal(preview(), warn, label);
    const before = app.editor.game.rules.length;
    els.get('rule-add').click();
    assert.equal(app.editor.game.rules.length, before, `${label}: rule nahi juda`);
    assert.equal(els.get('status').textContent, warn, `${label}: status wahi`);
  }
  // Asal dono: preview sentence exact, rule judta hai.
  setRuleForm(els, 'switch-1', 'door-1');
  els.get('rule-when-params').fire('input', {});
  assert.equal(preview(), 'जब बटन दबे (switch-1) तो दरवाज़ा खुले (door-1)');
  // Khaali when = "koi bhi": sentence dangling se alag saaf hai.
  setRuleForm(els, '', 'door-1');
  els.get('rule-when-params').fire('input', {});
  assert.equal(preview(), 'जब बटन दबे तो दरवाज़ा खुले (door-1)');
  // Teeno bhasha copy maujood hai (preview usi ko dikhata hai).
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.ok(ERROR_MESSAGES.UNKNOWN_TARGET[lang].length > 10, lang);
  }
});

test('BUG: share-link game khulne par picker usi game ke entities dikhata hai', () => {
  const shared = makeGame(
    [start, goal, { id: 'darwaza-9', type: 'door', x: 10, y: 6 },
      { id: 'button-9', type: 'switch', x: 6, y: 6 }],
    [BOTH_DANGLING]);
  const encoded = encodeShareLink(shared);
  assert.equal(encoded.ok, true);
  const { app, els } = bootFake({ hash: encoded.hash });
  assert.deepEqual(app.editor.game.rules, [BOTH_DANGLING],
    'share se aaya dangling rule exact bacha');
  const thenHtml = els.get('rule-then-params').innerHTML;
  const whenHtml = els.get('rule-when-params').innerHTML;
  assert.ok(thenHtml.includes('value="darwaza-9"'), 'naye game ka darwaza picker mein');
  assert.ok(!thenHtml.includes('value="door-1"'), 'demo ka dangling door-1 nahi');
  assert.ok(whenHtml.includes('value="button-9"'), 'naye game ka button picker mein');
  assert.ok(!whenHtml.includes('value="switch-1"'), 'demo ka dangling switch-1 nahi');
});

test('BUG: naya game banne par picker purane dangling choice nahi rakhta', async () => {
  const { app, els } = bootFake({ promptValue: 'Naya Game' });
  assert.ok(els.get('rule-then-params').innerHTML.includes('value="door-1"'),
    'demo game mein door-1 picker mein hai');
  els.get('new-game').click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(app.editor.game.name, 'Naya Game');
  assert.ok(!els.get('rule-then-params').innerHTML.includes('value="door-1"'),
    'blank game mein purana door-1 dangling choice nahi');
  assert.ok(!els.get('rule-when-params').innerHTML.includes('value="switch-1"'),
    'blank game mein purana switch-1 dangling choice nahi');
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/RULE-DANGLING-WAVE42.md', import.meta.url), 'utf8');
  assert.match(doc, /Task 271/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
