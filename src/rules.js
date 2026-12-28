// Kheluma Jab/Agar/Toh rule cards + whitelist interpreter — Tasks 15+16,
// Wave 2 Task 34 (rule builder param form: param definitions with
// defaults/ranges/targets, coerce/clamp of raw form values, form HTML,
// hinglish sentences). Param-form API is below the builder model; the
// coordinator wires it into app.js/index.html (see ruleParamFormHTML).
// Rules live in game.rules: [{ id, when: { event, ...params },
//                               then: { action, ...params } }]
// Pure logic, no DOM, no dependencies, Hindi-first. There is no dynamic
// code execution anywhere in this file: events and actions are matched
// against the whitelists below and applied by hand-written branches only.
// validateRules() is the gate — schema v1 does not validate game.rules yet,
// so callers must run it (createRuleEngine already does and refuses to
// fire an invalid rule set).

import { escapeHTML } from './signboard.js';

export const MAX_RULES = 100;
export const MAX_RULE_TEXT_CHARS = 280;
export const RULE_SOUNDS = ['jump', 'coin', 'door', 'win', 'lose', 'tap'];

// --- Catalogues (Task 15): the UI renders tap-to-add cards from these. ---
// Each entry: { id, labelHi, labelEn, phraseHi, phraseEn, params } plus
// conditionHi/conditionEn (the 'Agar' clause) where a threshold param
// exists. Phrases may contain {param} placeholders filled from the rule.
// Param spec: { name, type: 'int'|'id'|'text'|'sound', required,
//               min?, max?, options?, labelHi, labelEn }.

export const RULE_EVENTS = [
  {
    id: 'coinCollected',
    labelHi: 'सिक्का मिले',
    labelEn: 'Coin collected',
    phraseHi: 'सिक्का मिले',
    phraseEn: 'a coin is collected',
    conditionHi: 'अगर सिक्के {count} या ज़्यादा हों',
    conditionEn: 'if coins reach {count} or more',
    params: [
      { name: 'count', type: 'int', required: false, min: 1, max: 999, labelHi: 'कुल सिक्के कम से कम', labelEn: 'Total coins at least' },
    ],
  },
  {
    id: 'keyCollected',
    labelHi: 'चाबी मिले',
    labelEn: 'Key collected',
    phraseHi: 'चाबी मिले',
    phraseEn: 'a key is collected',
    params: [],
  },
  {
    id: 'doorOpened',
    labelHi: 'दरवाज़ा खुले',
    labelEn: 'Door opened',
    phraseHi: 'दरवाज़ा खुले ({doorId})',
    phraseEn: 'a door opens ({doorId})',
    params: [
      { name: 'doorId', type: 'id', required: false, labelHi: 'कौन-सा दरवाज़ा (खाली = कोई भी)', labelEn: 'Which door (empty = any)' },
    ],
  },
  {
    id: 'switchPressed',
    labelHi: 'बटन दबे',
    labelEn: 'Switch pressed',
    phraseHi: 'बटन दबे ({switchId})',
    phraseEn: 'a switch is pressed ({switchId})',
    params: [
      { name: 'switchId', type: 'id', required: false, labelHi: 'कौन-सा बटन (खाली = कोई भी)', labelEn: 'Which switch (empty = any)' },
    ],
  },
  {
    id: 'checkpointReached',
    labelHi: 'चेकपॉइंट मिले',
    labelEn: 'Checkpoint reached',
    phraseHi: 'चेकपॉइंट मिले ({checkpointId})',
    phraseEn: 'a checkpoint is reached ({checkpointId})',
    params: [
      { name: 'checkpointId', type: 'id', required: false, labelHi: 'कौन-सा चेकपॉइंट (खाली = कोई भी)', labelEn: 'Which checkpoint (empty = any)' },
    ],
  },
  {
    id: 'enemyStomped',
    labelHi: 'दुश्मन दबे',
    labelEn: 'Enemy stomped',
    phraseHi: 'दुश्मन दबे',
    phraseEn: 'an enemy is stomped',
    conditionHi: 'अगर कुल {count} दुश्मन दबे हों',
    conditionEn: 'if {count} enemies are stomped in total',
    params: [
      { name: 'count', type: 'int', required: false, min: 1, max: 999, labelHi: 'कुल दुश्मन कम से कम', labelEn: 'Total stomps at least' },
    ],
  },
  {
    id: 'timerBelow',
    labelHi: 'समय कम बचे',
    labelEn: 'Timer low',
    phraseHi: 'समय {seconds} सेकंड से कम बचे',
    phraseEn: 'time left drops below {seconds} seconds',
    conditionHi: 'अगर समय {seconds} सेकंड से कम बचे',
    conditionEn: 'if time left is below {seconds} seconds',
    params: [
      { name: 'seconds', type: 'int', required: true, min: 1, max: 3600, labelHi: 'सेकंड', labelEn: 'Seconds' },
    ],
  },
  {
    id: 'scoreAtLeast',
    labelHi: 'अंक पूरे हों',
    labelEn: 'Score reached',
    phraseHi: 'अंक {n} या ज़्यादा हों',
    phraseEn: 'the score reaches {n} or more',
    conditionHi: 'अगर अंक {n} या ज़्यादा हों',
    conditionEn: 'if the score is {n} or more',
    params: [
      { name: 'n', type: 'int', required: true, min: 1, max: 100000, labelHi: 'अंक', labelEn: 'Score' },
    ],
  },
  {
    id: 'gameStart',
    labelHi: 'खेल शुरू हो',
    labelEn: 'Game starts',
    phraseHi: 'खेल शुरू हो',
    phraseEn: 'the game starts',
    params: [],
  },
];

export const RULE_ACTIONS = [
  {
    id: 'openDoor',
    labelHi: 'दरवाज़ा खोलो',
    labelEn: 'Open a door',
    phraseHi: 'दरवाज़ा खुले ({doorId})',
    phraseEn: 'open the door ({doorId})',
    params: [
      { name: 'doorId', type: 'id', required: true, labelHi: 'कौन-सा दरवाज़ा', labelEn: 'Which door' },
    ],
  },
  {
    id: 'closeDoor',
    labelHi: 'दरवाज़ा बंद करो',
    labelEn: 'Close a door',
    phraseHi: 'दरवाज़ा बंद हो ({doorId})',
    phraseEn: 'close the door ({doorId})',
    params: [
      { name: 'doorId', type: 'id', required: true, labelHi: 'कौन-सा दरवाज़ा', labelEn: 'Which door' },
    ],
  },
  {
    id: 'addScore',
    labelHi: 'अंक दो',
    labelEn: 'Add score',
    phraseHi: '{n} अंक मिलें',
    phraseEn: 'add {n} points',
    params: [
      { name: 'n', type: 'int', required: true, min: 1, max: 1000, labelHi: 'कितने अंक', labelEn: 'How many points' },
    ],
  },
  {
    id: 'addLife',
    labelHi: 'जान दो',
    labelEn: 'Add a life',
    phraseHi: '{n} जान मिले',
    phraseEn: 'add {n} lives',
    params: [
      { name: 'n', type: 'int', required: true, min: 1, max: 5, labelHi: 'कितनी जान', labelEn: 'How many lives' },
    ],
  },
  {
    id: 'showText',
    labelHi: 'संदेश दिखाओ',
    labelEn: 'Show a message',
    phraseHi: 'संदेश दिखे: "{text}"',
    phraseEn: 'show the message: "{text}"',
    params: [
      { name: 'textHi', type: 'text', required: false, labelHi: 'संदेश (हिन्दी)', labelEn: 'Message (Hindi)' },
      { name: 'textEn', type: 'text', required: false, labelHi: 'संदेश (English)', labelEn: 'Message (English)' },
    ],
  },
  {
    id: 'winGame',
    labelHi: 'खेल जिताओ',
    labelEn: 'Win the game',
    phraseHi: 'खिलाड़ी जीत जाए',
    phraseEn: 'the player wins',
    params: [],
  },
  {
    id: 'loseGame',
    labelHi: 'खेल हराओ',
    labelEn: 'Lose the game',
    phraseHi: 'खिलाड़ी हार जाए',
    phraseEn: 'the player loses',
    params: [],
  },
  {
    id: 'playSound',
    labelHi: 'आवाज़ बजाओ',
    labelEn: 'Play a sound',
    phraseHi: 'आवाज़ बजे ({name})',
    phraseEn: 'play the {name} sound',
    params: [
      { name: 'name', type: 'sound', required: true, options: RULE_SOUNDS, labelHi: 'कौन-सी आवाज़', labelEn: 'Which sound' },
    ],
  },
];

// --- Task 34: hinglish labels/phrases + param-form metadata ---
// Merged into the catalogues above so every entry/param carries:
// labelHinglish (+ phraseHinglish/conditionHinglish on entries) and,
// per param, default/step (int), targetType/allowAny (id target
// choices: door/switch/checkpoint entities), maxLength (text).
// Defaults match the tap-to-add defaults app.js used in Wave 1, so
// wiring the form in changes no existing behaviour.
const HINGLISH_ENTRIES = {
  coinCollected: { label: 'Sikka mile', phrase: 'sikka mile', condition: 'agar sikke {count} ya zyada hon' },
  keyCollected: { label: 'Chaabi mile', phrase: 'chaabi mile' },
  doorOpened: { label: 'Darwaza khule', phrase: 'darwaza khule ({doorId})' },
  switchPressed: { label: 'Button dabe', phrase: 'button dabe ({switchId})' },
  checkpointReached: { label: 'Checkpoint mile', phrase: 'checkpoint mile ({checkpointId})' },
  enemyStomped: { label: 'Dushman dabe', phrase: 'dushman dabe', condition: 'agar kul {count} dushman dabe hon' },
  timerBelow: { label: 'Samay kam bache', phrase: 'samay {seconds} second se kam bache', condition: 'agar samay {seconds} second se kam bache' },
  scoreAtLeast: { label: 'Ank poore hon', phrase: 'ank {n} ya zyada hon', condition: 'agar ank {n} ya zyada hon' },
  gameStart: { label: 'Khel shuru ho', phrase: 'khel shuru ho' },
  openDoor: { label: 'Darwaza kholo', phrase: 'darwaza khule ({doorId})' },
  closeDoor: { label: 'Darwaza band karo', phrase: 'darwaza band ho ({doorId})' },
  addScore: { label: 'Ank do', phrase: '{n} ank milen' },
  addLife: { label: 'Jaan do', phrase: '{n} jaan mile' },
  showText: { label: 'Sandesh dikhao', phrase: 'sandesh dikhe: "{text}"' },
  winGame: { label: 'Khel jitao', phrase: 'khiladi jeet jaye' },
  loseGame: { label: 'Khel harao', phrase: 'khiladi haar jaye' },
  playSound: { label: 'Awaaz bajao', phrase: 'awaaz baje ({name})' },
};
const PARAM_FORM_META = {
  'coinCollected.count': { default: 3, step: 1, labelHinglish: 'Kul sikke kam se kam' },
  'doorOpened.doorId': { default: '', targetType: 'door', allowAny: true, labelHinglish: 'Kaun-sa darwaza (khaali = koi bhi)' },
  'switchPressed.switchId': { default: '', targetType: 'switch', allowAny: true, labelHinglish: 'Kaun-sa button (khaali = koi bhi)' },
  'checkpointReached.checkpointId': { default: '', targetType: 'checkpoint', allowAny: true, labelHinglish: 'Kaun-sa checkpoint (khaali = koi bhi)' },
  'enemyStomped.count': { default: 3, step: 1, labelHinglish: 'Kul dushman kam se kam' },
  'timerBelow.seconds': { default: 10, step: 5, labelHinglish: 'Second' },
  'scoreAtLeast.n': { default: 5, step: 1, labelHinglish: 'Ank' },
  'openDoor.doorId': { default: '', targetType: 'door', allowAny: false, labelHinglish: 'Kaun-sa darwaza' },
  'closeDoor.doorId': { default: '', targetType: 'door', allowAny: false, labelHinglish: 'Kaun-sa darwaza' },
  'addScore.n': { default: 10, step: 5, labelHinglish: 'Kitne ank' },
  'addLife.n': { default: 1, step: 1, labelHinglish: 'Kitni jaan' },
  'showText.textHi': { default: 'शाबाश!', maxLength: MAX_RULE_TEXT_CHARS, labelHinglish: 'Sandesh (Hindi)' },
  'showText.textEn': { default: '', maxLength: MAX_RULE_TEXT_CHARS, labelHinglish: 'Sandesh (English)' },
  'playSound.name': { default: 'coin', labelHinglish: 'Kaun-si awaaz' },
};
for (const entry of [...RULE_EVENTS, ...RULE_ACTIONS]) {
  const hinglish = HINGLISH_ENTRIES[entry.id];
  if (hinglish) {
    entry.labelHinglish = hinglish.label;
    entry.phraseHinglish = hinglish.phrase;
    if (hinglish.condition) entry.conditionHinglish = hinglish.condition;
  }
  for (const param of entry.params) {
    Object.assign(param, PARAM_FORM_META[`${entry.id}.${param.name}`] ?? {});
  }
}

/** 'hi' | 'en' | 'hinglish'; anything else falls back to Hindi. */
export function normalizeRuleLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

const EVENT_BY_ID = new Map(RULE_EVENTS.map((entry) => [entry.id, entry]));
const ACTION_BY_ID = new Map(RULE_ACTIONS.map((entry) => [entry.id, entry]));

// Events whose condition is a threshold: they fire at most once per
// playthrough (engine.reset() re-arms them). All other rules fire on
// every matching event. coinCollected/enemyStomped are threshold rules
// only when they carry a count; without count they fire per event.
const ALWAYS_THRESHOLD = new Set(['timerBelow', 'scoreAtLeast']);
const COUNT_THRESHOLD = new Set(['coinCollected', 'enemyStomped']);

function isThresholdRule(rule) {
  if (ALWAYS_THRESHOLD.has(rule.when.event)) return true;
  return COUNT_THRESHOLD.has(rule.when.event) && rule.when.count !== undefined;
}

// --- Validation (Task 16 gate) ---

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DANGEROUS_STRING =
  /<\s*\/?\s*(script|iframe|object|embed|form|svg|math)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(error|click|load|mouseover|mouseout|focus|blur|submit|toggle|animationstart|pointerdown|keydown)\s*=/i;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/;

function err(code, path, message) {
  return { code, path, message };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Deep scan for forbidden keys and dangerous strings anywhere in the
// input, before any shape checks. Depth- and cycle-guarded.
function scanDangerous(value, path, errors, seen, depth) {
  if (depth > 10) {
    errors.push(err('TOO_DEEP', path, 'rule data is nested too deeply'));
    return;
  }
  if (typeof value === 'string') {
    if (DANGEROUS_STRING.test(value)) {
      errors.push(err('DANGEROUS_STRING', path, 'string contains markup or a script-like pattern'));
    }
    return;
  }
  if (!value || typeof value !== 'object') return;
  if (seen.has(value)) {
    errors.push(err('CYCLE', path, 'rule data contains a cycle'));
    return;
  }
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, i) => scanDangerous(item, `${path}[${i}]`, errors, seen, depth + 1));
  } else {
    for (const key of Object.keys(value)) {
      const keyPath = path ? `${path}.${key}` : key;
      if (FORBIDDEN_KEYS.has(key)) {
        errors.push(err('FORBIDDEN_KEY', keyPath, `key "${key}" is not allowed`));
        continue;
      }
      scanDangerous(value[key], keyPath, errors, seen, depth + 1);
    }
  }
  seen.delete(value);
}

function validateParams(holder, entry, kindKey, path, errors) {
  const allowed = new Set([kindKey, ...entry.params.map((param) => param.name)]);
  for (const key of Object.keys(holder)) {
    if (!allowed.has(key)) {
      errors.push(err('UNKNOWN_PARAM', `${path}.${key}`, `unknown parameter "${key}"`));
    }
  }
  for (const param of entry.params) {
    const value = holder[param.name];
    const paramPath = `${path}.${param.name}`;
    if (value === undefined) {
      if (param.required) {
        errors.push(err('MISSING_PARAM', paramPath, `"${param.name}" is required`));
      }
      continue;
    }
    if (param.type === 'int') {
      if (!Number.isInteger(value) || value < param.min || value > param.max) {
        errors.push(err('BAD_PARAM', paramPath, `"${param.name}" must be a whole number ${param.min}..${param.max}`));
      }
    } else if (param.type === 'id') {
      if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
        errors.push(err('BAD_PARAM', paramPath, `"${param.name}" must be an id (letters, digits, - or _)`));
      }
    } else if (param.type === 'sound') {
      if (!RULE_SOUNDS.includes(value)) {
        errors.push(err('BAD_PARAM', paramPath, `"name" must be one of: ${RULE_SOUNDS.join(', ')}`));
      }
    } else if (param.type === 'text') {
      if (typeof value !== 'string') {
        errors.push(err('BAD_PARAM', paramPath, `"${param.name}" must be text`));
      } else if (value.length > MAX_RULE_TEXT_CHARS) {
        errors.push(err('TEXT_TOO_LONG', paramPath, `text is longer than ${MAX_RULE_TEXT_CHARS} characters`));
      } else if (CONTROL_CHARS.test(value)) {
        errors.push(err('BAD_PARAM', paramPath, `"${param.name}" contains control characters`));
      }
    }
  }
  if (entry.id === 'showText') {
    const hasText = ['textHi', 'textEn'].some(
      (field) => typeof holder[field] === 'string' && holder[field].trim(),
    );
    if (!hasText) {
      errors.push(err('MISSING_PARAM', path, 'showText needs textHi or textEn'));
    }
  }
}

/**
 * Validate a game.rules array. Returns { ok, errors: [{code, path, message}] }
 * and never throws. Pass [] for "no rules" — a missing/non-array value is
 * rejected so a malformed save cannot slip through as "no rules".
 */
export function validateRules(rules) {
  const errors = [];
  if (!Array.isArray(rules)) {
    return { ok: false, errors: [err('NOT_ARRAY', 'rules', 'rules must be an array')] };
  }
  if (rules.length > MAX_RULES) {
    errors.push(err('TOO_MANY_RULES', 'rules', `at most ${MAX_RULES} rules are allowed`));
  }
  scanDangerous(rules, 'rules', errors, new Set(), 0);

  const seenIds = new Set();
  rules.forEach((rule, i) => {
    const path = `rules[${i}]`;
    if (!isPlainObject(rule)) {
      errors.push(err('BAD_RULE', path, 'each rule must be an object'));
      return;
    }
    for (const key of Object.keys(rule)) {
      if (!['id', 'when', 'then'].includes(key)) {
        errors.push(err('UNKNOWN_KEY', `${path}.${key}`, `unknown rule key "${key}"`));
      }
    }
    if (typeof rule.id !== 'string' || !ID_PATTERN.test(rule.id)) {
      errors.push(err('BAD_ID', `${path}.id`, 'rule id must be an id (letters, digits, - or _)'));
    } else if (seenIds.has(rule.id)) {
      errors.push(err('DUPLICATE_ID', `${path}.id`, `duplicate rule id "${rule.id}"`));
    } else {
      seenIds.add(rule.id);
    }

    if (!isPlainObject(rule.when)) {
      errors.push(err('BAD_WHEN', `${path}.when`, 'when must be an object like { event: "coinCollected" }'));
    } else if (!EVENT_BY_ID.has(rule.when.event)) {
      errors.push(err('UNKNOWN_EVENT', `${path}.when.event`, `unknown event "${String(rule.when.event)}"`));
    } else {
      validateParams(rule.when, EVENT_BY_ID.get(rule.when.event), 'event', `${path}.when`, errors);
    }

    if (!isPlainObject(rule.then)) {
      errors.push(err('BAD_THEN', `${path}.then`, 'then must be an object like { action: "openDoor", doorId: "door-1" }'));
    } else if (!ACTION_BY_ID.has(rule.then.action)) {
      errors.push(err('UNKNOWN_ACTION', `${path}.then.action`, `unknown action "${String(rule.then.action)}"`));
    } else {
      validateParams(rule.then, ACTION_BY_ID.get(rule.then.action), 'action', `${path}.then`, errors);
    }
  });

  return { ok: errors.length === 0, errors };
}

// --- Builder model (Task 15, pure and UI-agnostic) ---

let draftCounter = 0;

/** An empty Jab/Toh draft: { when: null, then: null }. */
export function createRuleDraft() {
  return { when: null, then: null };
}

/** Return a new draft with the Jab (when) side set. Input is not mutated. */
export function setWhen(draft, event, params = {}) {
  const base = isPlainObject(draft) ? draft : createRuleDraft();
  return { ...base, when: { event, ...(isPlainObject(params) ? params : {}) } };
}

/** Return a new draft with the Toh (then) side set. Input is not mutated. */
export function setThen(draft, action, params = {}) {
  const base = isPlainObject(draft) ? draft : createRuleDraft();
  return { ...base, then: { action, ...(isPlainObject(params) ? params : {}) } };
}

/**
 * Turn a draft into a storable rule. Returns { ok, rule, errors } —
 * rule is null when the draft is incomplete or invalid. An id may be
 * supplied; otherwise one is generated (rule-1, rule-2, ...).
 */
export function draftToRule(draft, id) {
  const errors = [];
  if (!isPlainObject(draft) || !isPlainObject(draft.when)) {
    errors.push(err('MISSING_WHEN', 'when', 'choose a Jab (when) card first'));
  }
  if (!isPlainObject(draft) || !isPlainObject(draft.then)) {
    errors.push(err('MISSING_THEN', 'then', 'choose a Toh (then) card first'));
  }
  if (errors.length) return { ok: false, rule: null, errors };
  const rule = {
    id: typeof id === 'string' && id ? id : `rule-${++draftCounter}`,
    when: { ...draft.when },
    then: { ...draft.then },
  };
  const check = validateRules([rule]);
  if (!check.ok) return { ok: false, rule: null, errors: check.errors };
  return { ok: true, rule, errors: [] };
}

// --- Param form (Task 34): definitions, defaults, targets, coerce ---
// Coordinator wiring (app.js/index.html, not done here):
//   1. On when/then select change, render the form:
//        whenBox.innerHTML = ruleParamFormHTML('when', whenSelect.value,
//          { lang, values: draft.when, entities: editor.game.entities });
//        thenBox.innerHTML = ruleParamFormHTML('then', thenSelect.value,
//          { lang, values: draft.then, entities: editor.game.entities });
//      (add two containers, e.g. #rule-when-params / #rule-then-params,
//      plus a preview line #rule-preview.)
//   2. On 'input'/'change' inside a box, collect + apply + preview:
//        const raw = collectRuleParams(box.querySelectorAll('[data-rule-param]'));
//        const res = updateRuleDraftParams(draft, 'when', raw,
//          { entities: editor.game.entities, lang });
//        if (res.ok) draft = res.draft;
//        preview.textContent = res.sentence; // reflects the params
//        // res.errors / res.clamped: show codes / note adjusted values
//   3. "Add rule" keeps using draftToRule(draft, id) as today; the old
//      hard-coded defaults in app.js can be replaced by
//      defaultRuleParams('when'|'then', id, { entities }) — same values.
// setWhen/setThen stay raw (no clamping) for backward compatibility;
// clamping lives only in coerceRuleParams/updateRuleDraftParams.

function entryFor(kind, id) {
  if (kind === 'when' || kind === 'event') {
    const entry = EVENT_BY_ID.get(id);
    return entry ? { entry, side: 'when', kindKey: 'event' } : null;
  }
  if (kind === 'then' || kind === 'action') {
    const entry = ACTION_BY_ID.get(id);
    return entry ? { entry, side: 'then', kindKey: 'action' } : null;
  }
  return null;
}

/**
 * Param definitions for one event/action, as copies the UI may mutate.
 * kind: 'when'|'event' or 'then'|'action'. Each def:
 * { name, type:'int'|'id'|'text'|'sound', required, labelHi, labelEn,
 *   labelHinglish, default, min?, max?, step?, targetType?, allowAny?,
 *   options? (sound), maxLength? (text) }. [] for unknown kind/id.
 */
export function ruleParamDefs(kind, id) {
  const found = entryFor(kind, id);
  if (!found) return [];
  return found.entry.params.map((param) => ({
    ...param,
    ...(param.options ? { options: [...param.options] } : {}),
  }));
}

function contextEntities(context) {
  if (Array.isArray(context)) return context;
  if (!isPlainObject(context)) return null;
  if (Array.isArray(context.entities)) return context.entities;
  if (isPlainObject(context.game) && Array.isArray(context.game.entities)) {
    return context.game.entities;
  }
  return null;
}

function hasTargetContext(context) {
  return contextEntities(context) !== null ||
    (isPlainObject(context) && isPlainObject(context.targets));
}

/**
 * Target choices [{ value, label }] for a targetType ('door' |
 * 'switch' | 'checkpoint'). Context may be an entities array, a game
 * ({ entities }), { entities }, { game }, or { targets: { door:
 * ['door-1', { value, label }] } }. Invalid/duplicate ids are dropped.
 */
export function ruleTargetChoices(targetType, context) {
  const choices = [];
  const seen = new Set();
  const add = (value, label) => {
    if (typeof value !== 'string' || !ID_PATTERN.test(value) || seen.has(value)) return;
    seen.add(value);
    choices.push({ value, label: typeof label === 'string' && label ? label : value });
  };
  const entities = contextEntities(context);
  if (entities) {
    for (const entity of entities) {
      if (isPlainObject(entity) && entity.type === targetType) add(entity.id);
    }
  } else if (isPlainObject(context) && isPlainObject(context.targets)) {
    const list = context.targets[targetType];
    if (Array.isArray(list)) {
      for (const item of list) {
        if (typeof item === 'string') add(item);
        else if (isPlainObject(item)) add(item.value ?? item.id, item.label);
      }
    }
  }
  return choices;
}

/**
 * Storable default params for one event/action (empty optionals are
 * omitted, so the result can go straight into setWhen/setThen). A
 * required target defaults to the first matching entity in context;
 * with no such entity it is omitted and draftToRule reports it missing.
 */
export function defaultRuleParams(kind, id, context) {
  const params = {};
  for (const param of ruleParamDefs(kind, id)) {
    let value = param.default;
    if (param.targetType && param.required && !value) {
      value = ruleTargetChoices(param.targetType, context)[0]?.value ?? '';
    }
    if (value === '' || value === undefined || value === null) {
      if (!param.required) continue;
      if (value === '') continue; // required but unfilled: omit, don't store ''
    }
    params[param.name] = value;
  }
  return params;
}

/**
 * Coerce raw form values (strings from inputs, or numbers) into
 * storable params. Returns { ok, params, errors, clamped } where
 * clamped lists every adjusted value: { name, from, to, reason:
 * 'range'|'round'|'length' }.
 * - int: parsed, rounded, clamped to min..max (coin count 0->1,
 *   lives 99->5, seconds 99999->3600). Empty optional int is omitted
 *   (coin/enemy count empty = fire every time, no Agar clause);
 *   empty/non-numeric required int is an error, never a silent default.
 * - id target: trimmed; empty optional omitted (= any); when context
 *   supplies entities/targets, a value outside the choices is
 *   UNKNOWN_TARGET. Without context any id-shaped value is accepted.
 * - sound: must be one of RULE_SOUNDS. text: trimmed, truncated to
 *   maxLength (reported in clamped); dangerous/control text errors.
 * - unknown raw keys error (UNKNOWN_PARAM) so wiring bugs surface.
 */
export function coerceRuleParams(kind, id, raw = {}, context) {
  const found = entryFor(kind, id);
  if (!found) {
    const code = kind === 'then' || kind === 'action' ? 'UNKNOWN_ACTION' : 'UNKNOWN_EVENT';
    return { ok: false, params: {}, errors: [err(code, String(kind), `unknown ${String(kind)} "${String(id)}"`)], clamped: [] };
  }
  const { entry, side } = found;
  const errors = [];
  const clamped = [];
  const params = {};
  const input = isPlainObject(raw) ? raw : {};
  if (!isPlainObject(raw)) {
    errors.push(err('BAD_PARAMS', side, 'params must be an object'));
  }
  const known = new Set(entry.params.map((param) => param.name));
  for (const key of Object.keys(input)) {
    if (!known.has(key)) {
      errors.push(err('UNKNOWN_PARAM', `${side}.${key}`, `unknown parameter "${key}"`));
    }
  }
  for (const param of entry.params) {
    const path = `${side}.${param.name}`;
    let value = input[param.name];
    if (typeof value === 'string') value = value.trim();
    const empty = value === undefined || value === null || value === '';
    if (empty) {
      if (param.required) {
        errors.push(err('MISSING_PARAM', path, `"${param.name}" is required`));
      }
      continue;
    }
    if (param.type === 'int') {
      const num = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(num)) {
        errors.push(err('BAD_PARAM', path, `"${param.name}" must be a whole number ${param.min}..${param.max}`));
        continue;
      }
      let coerced = Math.round(num);
      if (coerced !== num) clamped.push({ name: param.name, from: num, to: coerced, reason: 'round' });
      const bounded = Math.min(param.max, Math.max(param.min, coerced));
      if (bounded !== coerced) {
        clamped.push({ name: param.name, from: coerced, to: bounded, reason: 'range' });
        coerced = bounded;
      }
      params[param.name] = coerced;
    } else if (param.type === 'id') {
      if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
        errors.push(err('BAD_PARAM', path, `"${param.name}" must be an id (letters, digits, - or _)`));
        continue;
      }
      if (param.targetType && hasTargetContext(context)) {
        const choices = ruleTargetChoices(param.targetType, context);
        if (!choices.some((choice) => choice.value === value)) {
          errors.push(err('UNKNOWN_TARGET', path, `"${value}" is not a ${param.targetType} in this game`));
          continue;
        }
      }
      params[param.name] = value;
    } else if (param.type === 'sound') {
      if (!RULE_SOUNDS.includes(value)) {
        errors.push(err('BAD_PARAM', path, `"name" must be one of: ${RULE_SOUNDS.join(', ')}`));
        continue;
      }
      params[param.name] = value;
    } else if (param.type === 'text') {
      if (typeof value !== 'string') {
        errors.push(err('BAD_PARAM', path, `"${param.name}" must be text`));
        continue;
      }
      if (CONTROL_CHARS.test(value) || DANGEROUS_STRING.test(value)) {
        errors.push(err('BAD_PARAM', path, `"${param.name}" contains markup or control characters`));
        continue;
      }
      const maxLength = param.maxLength ?? MAX_RULE_TEXT_CHARS;
      if (value.length > maxLength) {
        clamped.push({ name: param.name, from: value.length, to: maxLength, reason: 'length' });
        value = value.slice(0, maxLength).trimEnd();
      }
      if (value) params[param.name] = value;
    }
  }
  if (entry.id === 'showText' && !params.textHi && !params.textEn &&
      !errors.some((e) => e.path.startsWith(`${side}.text`))) {
    errors.push(err('MISSING_PARAM', side, 'showText needs textHi or textEn'));
  }
  return { ok: errors.length === 0, params, errors, clamped };
}

/**
 * Strict validation of already-typed params (no clamping): out-of-range
 * values error instead of adjusting. Same target-context rule as
 * coerceRuleParams. Returns { ok, errors }.
 */
export function validateRuleParams(kind, id, params, context) {
  const found = entryFor(kind, id);
  if (!found) {
    const code = kind === 'then' || kind === 'action' ? 'UNKNOWN_ACTION' : 'UNKNOWN_EVENT';
    return { ok: false, errors: [err(code, String(kind), `unknown ${String(kind)} "${String(id)}"`)] };
  }
  if (!isPlainObject(params)) {
    return { ok: false, errors: [err('BAD_PARAMS', found.side, 'params must be an object')] };
  }
  const errors = [];
  validateParams(
    { [found.kindKey]: id, ...params }, found.entry, found.kindKey, found.side, errors,
  );
  if (hasTargetContext(context)) {
    for (const param of found.entry.params) {
      const value = params[param.name];
      if (!param.targetType || typeof value !== 'string' || !value) continue;
      const choices = ruleTargetChoices(param.targetType, context);
      if (!choices.some((choice) => choice.value === value)) {
        errors.push(err('UNKNOWN_TARGET', `${found.side}.${param.name}`,
          `"${value}" is not a ${param.targetType} in this game`));
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Apply raw form values to one side of a draft (immutable).
 * Returns { ok, draft, errors, clamped, sentence } — on error the
 * original draft is returned unchanged; sentence is the Jab/Agar/Toh
 * preview in context.lang (default hi) reflecting the new params.
 */
export function updateRuleDraftParams(draft, side, raw, context) {
  const lang = isPlainObject(context) ? context.lang : undefined;
  const base = isPlainObject(draft) ? draft : createRuleDraft();
  const holder = side === 'when' ? base.when : side === 'then' ? base.then : null;
  if (!isPlainObject(holder)) {
    const code = side === 'then' ? 'MISSING_THEN' : 'MISSING_WHEN';
    return {
      ok: false, draft: base, clamped: [],
      errors: [err(code, String(side), `choose a ${side === 'then' ? 'Toh' : 'Jab'} card first`)],
      sentence: draftSentence(base, lang),
    };
  }
  const id = side === 'when' ? holder.event : holder.action;
  const result = coerceRuleParams(side, id, raw, context);
  if (!result.ok) {
    return { ok: false, draft: base, errors: result.errors, clamped: result.clamped, sentence: draftSentence(base, lang) };
  }
  const next = side === 'when'
    ? { ...base, when: { event: id, ...result.params } }
    : { ...base, then: { action: id, ...result.params } };
  return { ok: true, draft: next, errors: [], clamped: result.clamped, sentence: draftSentence(next, lang) };
}

/** updateRuleDraftParams for the Jab side. Same return shape. */
export function setWhenParams(draft, raw, context) {
  return updateRuleDraftParams(draft, 'when', raw, context);
}

/** updateRuleDraftParams for the Toh side. Same return shape. */
export function setThenParams(draft, raw, context) {
  return updateRuleDraftParams(draft, 'then', raw, context);
}

/**
 * Collect raw values from form controls into a plain object for
 * coerceRuleParams. Accepts an iterable/array of elements with
 * dataset.ruleParam + value (what ruleParamFormHTML emits), plain
 * { name, value } objects, or an already-plain params object.
 */
export function collectRuleParams(inputs) {
  const raw = {};
  if (!inputs) return raw;
  if (isPlainObject(inputs) && typeof inputs[Symbol.iterator] !== 'function') {
    return { ...inputs };
  }
  for (const input of inputs) {
    if (!input || typeof input !== 'object') continue;
    const name = input.dataset?.ruleParam ?? input.name;
    if (typeof name === 'string' && name) raw[name] = input.value;
  }
  return raw;
}

const SOUND_LABELS = {
  jump: { hi: 'कूद', en: 'Jump', hinglish: 'Kood' },
  coin: { hi: 'सिक्का', en: 'Coin', hinglish: 'Sikka' },
  door: { hi: 'दरवाज़ा', en: 'Door', hinglish: 'Darwaza' },
  win: { hi: 'जीत', en: 'Win', hinglish: 'Jeet' },
  lose: { hi: 'हार', en: 'Lose', hinglish: 'Haar' },
  tap: { hi: 'टैप', en: 'Tap', hinglish: 'Tap' },
};
const FORM_TEXT = {
  any: { hi: 'कोई भी', en: 'Any', hinglish: 'Koi bhi' },
  choose: { hi: '— चुनो —', en: '— choose —', hinglish: '— chuno —' },
  emptyEveryTime: { hi: 'खाली = हर बार', en: 'empty = every time', hinglish: 'khaali = har baar' },
};

/**
 * Escaped HTML for one side's param form (no inline handlers).
 * options: { lang, values, entities | game | targets, idPrefix }.
 * Controls carry data-rule-side + data-rule-param for collectRuleParams;
 * number inputs carry min/max/step, targets/sounds are <select>s,
 * text inputs carry maxlength. '' for unknown kind/id or no params.
 */
export function ruleParamFormHTML(kind, id, options = {}) {
  const found = entryFor(kind, id);
  if (!found || found.entry.params.length === 0) return '';
  const opts = isPlainObject(options) ? options : {};
  const lang = normalizeRuleLang(opts.lang);
  const values = isPlainObject(opts.values) ? opts.values : {};
  const idPrefix = typeof opts.idPrefix === 'string' && opts.idPrefix
    ? opts.idPrefix : `rule-${found.side}-param`;
  const labelOf = (param) =>
    (lang === 'en' ? param.labelEn : lang === 'hinglish' ? param.labelHinglish : param.labelHi) ??
    param.labelHi;
  const fields = found.entry.params.map((param) => {
    const fieldId = `${idPrefix}-${param.name}`;
    const current = values[param.name] ?? param.default ?? '';
    const attrs = `id="${escapeHTML(fieldId)}" data-rule-side="${found.side}" ` +
      `data-rule-param="${escapeHTML(param.name)}"${param.required ? ' required' : ''}`;
    let control;
    let hint = '';
    if (param.type === 'int') {
      control = `<input type="number" inputmode="numeric" ${attrs} ` +
        `min="${param.min}" max="${param.max}" step="${param.step ?? 1}" ` +
        `value="${escapeHTML(current)}" aria-describedby="${escapeHTML(fieldId)}-hint">`;
      hint = `${param.min}–${param.max}` +
        (param.required ? '' : ` · ${FORM_TEXT.emptyEveryTime[lang]}`);
    } else if (param.type === 'id' || param.type === 'sound') {
      const choices = param.type === 'sound'
        ? RULE_SOUNDS.map((name) => ({ value: name, label: SOUND_LABELS[name][lang] }))
        : ruleTargetChoices(param.targetType, opts);
      const optionsHtml = [];
      if (param.allowAny) {
        optionsHtml.push(`<option value=""${current === '' ? ' selected' : ''}>${escapeHTML(FORM_TEXT.any[lang])}</option>`);
      } else if (!current) {
        optionsHtml.push(`<option value="" selected>${escapeHTML(FORM_TEXT.choose[lang])}</option>`);
      }
      if (current && !choices.some((choice) => choice.value === current)) {
        optionsHtml.push(`<option value="${escapeHTML(current)}" selected>${escapeHTML(current)}</option>`);
      }
      for (const choice of choices) {
        optionsHtml.push(
          `<option value="${escapeHTML(choice.value)}"${choice.value === current ? ' selected' : ''}>${escapeHTML(choice.label)}</option>`,
        );
      }
      control = `<select ${attrs}>${optionsHtml.join('')}</select>`;
    } else {
      control = `<input type="text" ${attrs} maxlength="${param.maxLength ?? MAX_RULE_TEXT_CHARS}" ` +
        `value="${escapeHTML(current)}">`;
    }
    return `<div class="rule-param">` +
      `<label for="${escapeHTML(fieldId)}">${escapeHTML(labelOf(param))}</label>` +
      control +
      (hint ? `<span class="rule-param-hint" id="${escapeHTML(fieldId)}-hint">${escapeHTML(hint)}</span>` : '') +
      `</div>`;
  });
  return `<div class="rule-params" data-rule-side="${found.side}">${fields.join('')}</div>`;
}

// --- Sentences and cards ---

function fillPhrase(template, values) {
  return template
    .replace(/\{(\w+)\}/g, (match, name) =>
      values[name] === undefined || values[name] === null ? '' : String(values[name]),
    )
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sentenceParts(rule, lang) {
  if (!isPlainObject(rule) || !isPlainObject(rule.when) || !isPlainObject(rule.then)) return null;
  const eventEntry = EVENT_BY_ID.get(rule.when.event);
  const actionEntry = ACTION_BY_ID.get(rule.then.action);
  if (!eventEntry || !actionEntry) return null;
  const L = normalizeRuleLang(lang);
  const pick = (entry, base) =>
    entry[base + (L === 'en' ? 'En' : L === 'hinglish' ? 'Hinglish' : 'Hi')] ??
    entry[base + 'Hi'];

  const whenValues = { ...rule.when };
  const thenValues = { ...rule.then };
  if (rule.then.action === 'showText') {
    thenValues.text = L === 'en'
      ? rule.then.textEn || rule.then.textHi || ''
      : rule.then.textHi || rule.then.textEn || '';
  }

  const whenPhrase = fillPhrase(pick(eventEntry, 'phrase'), whenValues);
  const thenPhrase = fillPhrase(pick(actionEntry, 'phrase'), thenValues);

  // The Agar clause appears when an optional threshold is set. Required
  // thresholds (timerBelow/scoreAtLeast) are already inside the phrase.
  let agar = null;
  const condition = pick(eventEntry, 'condition');
  if (condition && COUNT_THRESHOLD.has(rule.when.event) && rule.when.count !== undefined) {
    agar = fillPhrase(condition, whenValues);
  }

  if (L === 'en') return { jab: `When ${whenPhrase}`, agar, toh: thenPhrase };
  if (L === 'hinglish') return { jab: `Jab ${whenPhrase}`, agar, toh: `toh ${thenPhrase}` };
  return { jab: `जब ${whenPhrase}`, agar, toh: `तो ${thenPhrase}` };
}

/**
 * Plain-text Jab/Agar/Toh sentence, e.g. hi:
 * 'जब सिक्का मिले तो दरवाज़ा खुले (door-1)'.
 * Returns '' for a rule with an unknown event/action.
 */
export function ruleSentence(rule, lang = 'hi') {
  const parts = sentenceParts(rule, lang);
  if (!parts) return '';
  return parts.agar
    ? `${parts.jab}, ${parts.agar}, ${parts.toh}`
    : normalizeRuleLang(lang) === 'en'
      ? `${parts.jab}, ${parts.toh}`
      : `${parts.jab} ${parts.toh}`;
}

/** Sentence preview for a builder draft; '' until both sides are chosen. */
export function draftSentence(draft, lang = 'hi') {
  if (!isPlainObject(draft) || !isPlainObject(draft.when) || !isPlainObject(draft.then)) {
    return '';
  }
  return ruleSentence({ when: draft.when, then: draft.then }, lang);
}

/** Escaped HTML card showing the Jab/Agar/Toh sentence. '' if invalid. */
export function ruleCardHTML(rule, lang = 'hi') {
  const parts = sentenceParts(rule, lang);
  if (!parts) return '';
  const idAttr =
    typeof rule.id === 'string' && rule.id ? ` data-rule-id="${escapeHTML(rule.id)}"` : '';
  const agar = parts.agar
    ? `<span class="rule-agar">${escapeHTML(parts.agar)}</span> `
    : '';
  return (
    `<div class="rule-card"${idAttr}>` +
    `<span class="rule-jab">${escapeHTML(parts.jab)}</span> ` +
    agar +
    `<span class="rule-toh">${escapeHTML(parts.toh)}</span>` +
    `</div>`
  );
}

// --- Interpreter (Task 16) ---

function numberOr(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function ruleMatches(rule, context, simState) {
  const when = rule.when;
  switch (when.event) {
    case 'coinCollected':
      return when.count === undefined ||
        numberOr(context.coins ?? context.count, 0) >= when.count;
    case 'enemyStomped':
      return when.count === undefined ||
        numberOr(context.stomps ?? context.count, 0) >= when.count;
    case 'doorOpened':
      return when.doorId === undefined || context.doorId === when.doorId;
    case 'switchPressed':
      return when.switchId === undefined || context.switchId === when.switchId;
    case 'checkpointReached':
      return when.checkpointId === undefined || context.checkpointId === when.checkpointId;
    case 'timerBelow': {
      const timeLeft = numberOr(context.timeLeft, null);
      return timeLeft !== null && timeLeft >= 0 && timeLeft < when.seconds;
    }
    case 'scoreAtLeast':
      return numberOr(context.score ?? simState.score, 0) >= when.n;
    case 'keyCollected':
    case 'gameStart':
      return true;
    default:
      return false;
  }
}

// Apply one whitelisted action to the sim state. Only these fields are
// ever touched: score, lives, openedDoors, won, dead, pendingText,
// pendingSound. Returns the applied-action record for the caller.
function applyAction(rule, simState) {
  const then = rule.then;
  const applied = { ruleId: rule.id, action: then.action };
  switch (then.action) {
    case 'openDoor': {
      applied.doorId = then.doorId;
      if (simState.openedDoors instanceof Set) simState.openedDoors.add(then.doorId);
      else if (Array.isArray(simState.openedDoors)) {
        if (!simState.openedDoors.includes(then.doorId)) simState.openedDoors.push(then.doorId);
      } else simState.openedDoors = new Set([then.doorId]);
      break;
    }
    case 'closeDoor': {
      applied.doorId = then.doorId;
      if (simState.openedDoors instanceof Set) simState.openedDoors.delete(then.doorId);
      else if (Array.isArray(simState.openedDoors)) {
        simState.openedDoors = simState.openedDoors.filter((id) => id !== then.doorId);
      }
      break;
    }
    case 'addScore':
      applied.n = then.n;
      simState.score = numberOr(simState.score, 0) + then.n;
      break;
    case 'addLife':
      applied.n = then.n;
      simState.lives = numberOr(simState.lives, 0) + then.n;
      break;
    case 'showText': {
      const pending = {};
      if (then.textHi) pending.textHi = then.textHi;
      if (then.textEn) pending.textEn = then.textEn;
      applied.textHi = pending.textHi;
      applied.textEn = pending.textEn;
      simState.pendingText = pending;
      break;
    }
    case 'winGame':
      simState.won = true;
      break;
    case 'loseGame':
      simState.dead = true;
      break;
    case 'playSound':
      applied.name = then.name;
      simState.pendingSound = then.name;
      break;
    default:
      return null;
  }
  return applied;
}

/**
 * Build an interpreter for a rule set.
 * Returns { ok, errors, fire, reset }.
 * - Invalid rule set: ok is false and fire() is a no-op returning [] —
 *   unknown or malicious rules never execute.
 * - fire(eventName, context, simState): context carries counts
 *   ({ coins, stomps, score, timeLeft, doorId, switchId, checkpointId });
 *   simState is { score, lives, openedDoors: Set, won, dead,
 *   pendingText, pendingSound }. Matching rules apply their action to
 *   simState; the list of applied actions is returned.
 * - Threshold rules (timerBelow, scoreAtLeast, and coinCollected /
 *   enemyStomped with a count) fire at most once until reset() is called
 *   (call reset() on a new playthrough). Other rules fire on every
 *   matching event. The caller fires threshold checks as values change,
 *   e.g. fire('timerBelow', { timeLeft }, state) each tick.
 */
export function createRuleEngine(rules) {
  const check = validateRules(rules);
  // Deep-copy validated rules so later mutation of the input cannot
  // smuggle in unvalidated behaviour.
  const safeRules = check.ok ? JSON.parse(JSON.stringify(rules)) : [];
  const firedThresholdIds = new Set();

  return {
    ok: check.ok,
    errors: check.errors,
    reset() {
      firedThresholdIds.clear();
    },
    fire(eventName, context, simState) {
      if (!check.ok || !isPlainObject(simState)) return [];
      const ctx = isPlainObject(context) ? context : {};
      const applied = [];
      for (const rule of safeRules) {
        if (rule.when.event !== eventName) continue;
        const threshold = isThresholdRule(rule);
        if (threshold && firedThresholdIds.has(rule.id)) continue;
        if (!ruleMatches(rule, ctx, simState)) continue;
        const record = applyAction(rule, simState);
        if (record) {
          applied.push(record);
          if (threshold) firedThresholdIds.add(rule.id);
        }
      }
      return applied;
    },
  };
}
