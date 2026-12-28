// Kheluma Jab/Agar/Toh rule cards + whitelist interpreter — Tasks 15+16.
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
      { name: 'textHi', type: 'text', required: false, labelHi: 'संदेश (हिंदी)', labelEn: 'Message (Hindi)' },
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
  const hi = lang !== 'en';

  const whenValues = { ...rule.when };
  const thenValues = { ...rule.then };
  if (rule.then.action === 'showText') {
    thenValues.text = hi
      ? rule.then.textHi || rule.then.textEn || ''
      : rule.then.textEn || rule.then.textHi || '';
  }

  const whenPhrase = fillPhrase(hi ? eventEntry.phraseHi : eventEntry.phraseEn, whenValues);
  const thenPhrase = fillPhrase(hi ? actionEntry.phraseHi : actionEntry.phraseEn, thenValues);

  // The Agar clause appears when an optional threshold is set. Required
  // thresholds (timerBelow/scoreAtLeast) are already inside the phrase.
  let agar = null;
  const condition = hi ? eventEntry.conditionHi : eventEntry.conditionEn;
  if (condition && COUNT_THRESHOLD.has(rule.when.event) && rule.when.count !== undefined) {
    agar = fillPhrase(condition, whenValues);
  }

  return hi
    ? { jab: `जब ${whenPhrase}`, agar, toh: `तो ${thenPhrase}` }
    : { jab: `When ${whenPhrase}`, agar, toh: thenPhrase };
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
    : lang === 'en'
      ? `${parts.jab}, ${parts.toh}`
      : `${parts.jab} ${parts.toh}`;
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
