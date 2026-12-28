// Kheluma Jab/Agar/Toh rule cards + whitelist interpreter +
// param form (definitions/defaults/targets, coerce/clamp, form

import { escapeHTML } from './signboard.js';
import { tri } from './strings.js';

export const MAX_RULES = 100;
export const MAX_RULE_TEXT_CHARS = 280;
export const RULE_SOUNDS = ['jump', 'coin', 'door', 'win', 'lose', 'tap'];


const param = (name, type, required, labelHi, labelEn, extra = {}) =>
  ({ name, type, required, ...extra, labelHi, labelEn });
const ruleEntry = (id, labelHi, labelEn, phraseHi, phraseEn, params, condition) => ({
  id, labelHi, labelEn, phraseHi, phraseEn,
  ...(condition ? { conditionHi: condition[0], conditionEn: condition[1] } : {}),
  params,
});

export const RULE_EVENTS = [
  ruleEntry("coinCollected", "सिक्का मिले", "Coin collected", "सिक्का मिले", "a coin is collected", [param("count", "int", false, "कुल सिक्के कम से कम", "Total coins at least", { min: 1, max: 999 })], ["अगर सिक्के {count} या ज़्यादा हों", "if coins reach {count} or more"]),
  ruleEntry("keyCollected", "चाबी मिले", "Key collected", "चाबी मिले", "a key is collected", []),
  ruleEntry("doorOpened", "दरवाज़ा खुले", "Door opened", "दरवाज़ा खुले ({doorId})", "a door opens ({doorId})", [param("doorId", "id", false, "कौन-सा दरवाज़ा (खाली = कोई भी)", "Which door (empty = any)")]),
  ruleEntry("switchPressed", "बटन दबे", "Switch pressed", "बटन दबे ({switchId})", "a switch is pressed ({switchId})", [param("switchId", "id", false, "कौन-सा बटन (खाली = कोई भी)", "Which switch (empty = any)")]),
  ruleEntry("checkpointReached", "चेकपॉइंट मिले", "Checkpoint reached", "चेकपॉइंट मिले ({checkpointId})", "a checkpoint is reached ({checkpointId})", [param("checkpointId", "id", false, "कौन-सा चेकपॉइंट (खाली = कोई भी)", "Which checkpoint (empty = any)")]),
  ruleEntry("enemyStomped", "दुश्मन दबे", "Enemy stomped", "दुश्मन दबे", "an enemy is stomped", [param("count", "int", false, "कुल दुश्मन कम से कम", "Total stomps at least", { min: 1, max: 999 })], ["अगर कुल {count} दुश्मन दबे हों", "if {count} enemies are stomped in total"]),
  ruleEntry("timerBelow", "समय कम बचे", "Timer low", "समय {seconds} सेकंड से कम बचे", "time left drops below {seconds} seconds", [param("seconds", "int", true, "सेकंड", "Seconds", { min: 1, max: 3600 })], ["अगर समय {seconds} सेकंड से कम बचे", "if time left is below {seconds} seconds"]),
  ruleEntry("scoreAtLeast", "अंक पूरे हों", "Score reached", "अंक {n} या ज़्यादा हों", "the score reaches {n} or more", [param("n", "int", true, "अंक", "Score", { min: 1, max: 100000 })], ["अगर अंक {n} या ज़्यादा हों", "if the score is {n} or more"]),
  ruleEntry("gameStart", "खेल शुरू हो", "Game starts", "खेल शुरू हो", "the game starts", []),
];

export const RULE_ACTIONS = [
  ruleEntry("openDoor", "दरवाज़ा खोलो", "Open a door", "दरवाज़ा खुले ({doorId})", "open the door ({doorId})", [param("doorId", "id", true, "कौन-सा दरवाज़ा", "Which door")]),
  ruleEntry("closeDoor", "दरवाज़ा बंद करो", "Close a door", "दरवाज़ा बंद हो ({doorId})", "close the door ({doorId})", [param("doorId", "id", true, "कौन-सा दरवाज़ा", "Which door")]),
  ruleEntry("addScore", "अंक दो", "Add score", "{n} अंक मिलें", "add {n} points", [param("n", "int", true, "कितने अंक", "How many points", { min: 1, max: 1000 })]),
  ruleEntry("addLife", "जान दो", "Add a life", "{n} जान मिले", "add {n} lives", [param("n", "int", true, "कितनी जान", "How many lives", { min: 1, max: 5 })]),
  ruleEntry("showText", "संदेश दिखाओ", "Show a message", "संदेश दिखे: \"{text}\"", "show the message: \"{text}\"", [param("textHi", "text", false, "संदेश (हिन्दी)", "Message (Hindi)"), param("textEn", "text", false, "संदेश (English)", "Message (English)")]),
  ruleEntry("winGame", "खेल जिताओ", "Win the game", "खिलाड़ी जीत जाए", "the player wins", []),
  ruleEntry("loseGame", "खेल हराओ", "Lose the game", "खिलाड़ी हार जाए", "the player loses", []),
  ruleEntry("playSound", "आवाज़ बजाओ", "Play a sound", "आवाज़ बजे ({name})", "play the {name} sound", [param("name", "sound", true, "कौन-सी आवाज़", "Which sound", { options: RULE_SOUNDS })]),
];

const HINGLISH_ENTRIES = { // [label, phrase, condition?]
  coinCollected: ["Sikka mile", "sikka mile", "agar sikke {count} ya zyada hon"],
  keyCollected: ["Chaabi mile", "chaabi mile"],
  doorOpened: ["Darwaza khule", "darwaza khule ({doorId})"],
  switchPressed: ["Button dabe", "button dabe ({switchId})"],
  checkpointReached: ["Checkpoint mile", "checkpoint mile ({checkpointId})"],
  enemyStomped: ["Dushman dabe", "dushman dabe", "agar kul {count} dushman dabe hon"],
  timerBelow: ["Samay kam bache", "samay {seconds} second se kam bache", "agar samay {seconds} second se kam bache"],
  scoreAtLeast: ["Ank poore hon", "ank {n} ya zyada hon", "agar ank {n} ya zyada hon"],
  gameStart: ["Khel shuru ho", "khel shuru ho"],
  openDoor: ["Darwaza kholo", "darwaza khule ({doorId})"],
  closeDoor: ["Darwaza band karo", "darwaza band ho ({doorId})"],
  addScore: ["Ank do", "{n} ank milen"],
  addLife: ["Jaan do", "{n} jaan mile"],
  showText: ["Sandesh dikhao", "sandesh dikhe: \"{text}\""],
  winGame: ["Khel jitao", "khiladi jeet jaye"],
  loseGame: ["Khel harao", "khiladi haar jaye"],
  playSound: ["Awaaz bajao", "awaaz baje ({name})"],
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
    entry.labelHinglish = hinglish[0];
    entry.phraseHinglish = hinglish[1];
    if (hinglish[2]) entry.conditionHinglish = hinglish[2];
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

const ALWAYS_THRESHOLD = new Set(['timerBelow', 'scoreAtLeast']);
const COUNT_THRESHOLD = new Set(['coinCollected', 'enemyStomped']);

function isThresholdRule(rule) {
  if (ALWAYS_THRESHOLD.has(rule.when.event)) return true;
  return COUNT_THRESHOLD.has(rule.when.event) && rule.when.count !== undefined;
}


const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
// Wave 40 Task 261: entity-reference param (doorId/switchId/
// checkpointId) entity id ki taraf ishara hai, rule id nahi.
// Entity id cap schema mein 128 hai aur editor import ki lambi
// suffix ke baad 65..128-char id khud mint kar sakta hai —
// pehle ye param bhi 64 par rukta tha, isliye editor ka banaya
// darwaza rule target ban hi nahi sakta tha: picker khaali,
// game+rule invalid, share encode fail, import rule chupke se
// drop. Charset waisa hi hai (../etc ab bhi BAD_PARAM), sirf
// lambai entity cap tak hai. Rule ki apni id 64 hi rehti hai.
const ENTITY_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DANGEROUS_STRING =
  /<\s*\/?\s*(script|iframe|object|embed|form|svg|math)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(error|click|load|mouseover|mouseout|focus|blur|submit|toggle|animationstart|pointerdown|keydown)\s*=/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/;

function err(code, path, message) {
  return { code, path, message };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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
      if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value)) {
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

/** game.rules validate karo: {ok, errors:[{code,path,message}]},
 * throw kabhi nahi. "No rules" ke liye [] do — missing/non-array
 * reject, taaki kharab save "no rules" bankar na fisle. */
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

/** Maujooda rules se na takraane wala naya id (`rule-N`).
 * Wave 33 Task 229: app pehle `rule-(length+1)` deta tha — beech
 * wala rule hatao (ya import se aaya id waisa ho) to naya id
 * purane se takraata, DUPLICATE_ID se poora game invalid ho
 * jaata aur autosave/draft/export/share/play sab band. Yahan
 * length+1 se shuru karke khaali number tak badhte hain; kadam
 * maujooda ids se zyada nahi ho sakte. Hostile list par bhi
 * throw nahi. */
export function nextRuleId(rules) {
  const taken = new Set();
  if (Array.isArray(rules)) {
    for (const rule of rules) {
      if (isPlainObject(rule) && typeof rule.id === 'string') taken.add(rule.id);
    }
  }
  let n = (Array.isArray(rules) ? rules.length : 0) + 1;
  while (taken.has(`rule-${n}`)) n += 1;
  return `rule-${n}`;
}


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

/** Ek event/action ki param definitions (copies). kind
 * 'when'|'event' ya 'then'|'action'; def {name,type,required,
 * labels,default,min?,max?,step?,targetType?,allowAny?,options?,
 * maxLength?}. Unknown kind/id par []. */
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

/** targetType ('door'|'switch'|'checkpoint') ke choices
 * [{value,label}]; context entities/game/{entities}/{targets}
 * ho sakta hai. Invalid/duplicate ids drop. */
export function ruleTargetChoices(targetType, context) {
  const choices = [];
  const seen = new Set();
  const add = (value, label) => {
    if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value) || seen.has(value)) return;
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

/** Storable default params (khaali optional gayab). Required
 * target pehle matching entity par default; entity na ho to
 * omitted, draftToRule missing report karta hai. */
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

/* Coerce raw form values (strings from inputs, or numbers) into (Wave 25 comment shrink; poori jaankari docs/ mein) */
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
      if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value)) {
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

/** Raw form values draft ke ek side par lagao (immutable):
 * {ok,draft,errors,clamped,sentence}; error par asal draft
 * unchanged, sentence Jab/Agar/Toh preview (lang default hi). */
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

/** Form controls se raw values plain object mein: dataset.
 * ruleParam + value wale elements, {name,value} objects, ya
 * pehle se plain params object — teeno chalte hain. */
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
  jump: tri('कूद', 'Jump', 'Kood'),
  coin: tri('सिक्का', 'Coin', 'Sikka'),
  door: tri('दरवाज़ा', 'Door', 'Darwaza'),
  win: tri('जीत', 'Win', 'Jeet'),
  lose: tri('हार', 'Lose', 'Haar'),
  tap: tri('टैप', 'Tap', 'Tap'),
};
const FORM_TEXT = {
  any: tri('कोई भी', 'Any', 'Koi bhi'),
  choose: tri('— चुनो —', '— choose —', '— chuno —'),
  emptyEveryTime: tri('खाली = हर बार', 'empty = every time', 'khaali = har baar'),
};

/** Ek side ke param form ka escaped HTML (inline handler nahi).
 * options {lang,values,entities|game|targets,idPrefix}; controls
 * par data-rule-side/data-rule-param. Unknown/params-na-ho to ''. */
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


function fillPhrase(template, values) {
  return template
    .replace(/\{(\w+)\}/g, (match, name) =>
      values[name] === undefined || values[name] === null ? '' : String(values[name]),
    )
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Wave 38 Task 254: count=1 par ekvachan, addLife 2+ par
// bahuvachan kriya (doc: docs/HINDI-ANK-COPY-WAVE38.md).
// Entry phrase aam (bahuvachan) roop hai; yahan sirf woh shabd
// badalte hain jahan sankhya se kriya/sangya badalni chahiye.
// अंक/सेकंड/second jaise aparivartit shabd waise hi rehte hain.
const SINGULAR = {
  सिक्के: 'सिक्का', 'दबे हों': 'दबा हो', मिलें: 'मिले', हों: 'हो',
  sikke: 'sikka', 'dabe hon': 'daba ho', milen: 'mile', hon: 'ho',
  'enemies are': 'enemy is', points: 'point', lives: 'life',
  seconds: 'second',
};
const countForm = (phrase, v, isThen) => (v === 1
  ? phrase.replace(
    /सिक्के|दबे हों|मिलें|हों|sikke|dabe hon|milen|hon|enemies are|points|lives|seconds/g,
    (m) => SINGULAR[m])
  : phrase.replace(/(मिले|mile)$/,
    (m) => (isThen && v > 1 ? (m === 'मिले' ? 'मिलें' : 'milen') : m)));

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

  const whenV = Number(rule.when.count ?? rule.when.n ?? rule.when.seconds);
  const whenPhrase = countForm(fillPhrase(pick(eventEntry, 'phrase'), whenValues), whenV);
  const thenPhrase = countForm(fillPhrase(pick(actionEntry, 'phrase'), thenValues), Number(rule.then.n), rule.then.action === 'addLife');

  let agar = null;
  const condition = pick(eventEntry, 'condition');
  if (condition && COUNT_THRESHOLD.has(rule.when.event) && rule.when.count !== undefined) {
    agar = countForm(fillPhrase(condition, whenValues), whenV);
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

function playerOverlapsDoor(simState, doorId) {
  const p = simState.player;
  const entities = simState.game && simState.game.entities;
  if (!p || !Array.isArray(entities)) return false;
  const door = entities.find((e) => e && e.id === doorId && e.type === 'door');
  if (!door) return false;
  const ts =
    typeof simState.tileSize === 'number' && simState.tileSize > 0
      ? simState.tileSize
      : 32;
  return (
    p.x < door.x * ts + ts &&
    p.x + p.w > door.x * ts &&
    p.y < door.y * ts + ts &&
    p.y + p.h > door.y * ts
  );
}

function applyAction(rule, simState) {
  const then = rule.then;
  const applied = { ruleId: rule.id, action: then.action };
  switch (then.action) {
    case 'openDoor': {
      applied.doorId = then.doorId;
      // Wave 37 Task 247: ghost id mat kholo. Rule kisi aise
      // darwaze ki ore ishara kar sakta hai jo game mein hai hi
      // nahi (darwaza delete, rule reh gaya; import bhi aisa
      // dangling rule validateGame se nikal jata hai) ya jo id
      // kisi coin/switch ki hai. Pehle woh id openedDoors mein
      // hamesha ke liye ghost ban jati thi — simHash control se
      // alag, aur wahi id ka darwaza baad mein aaye to bina
      // chaabi khula resurrect. Game entities pata hon to sirf
      // asal door entity khulegi; plain state (bina game) par
      // purana vyavhaar waisa hi hai. Pending ghost har haal
      // mein saaf hota hai.
      const entities =
        simState.game && Array.isArray(simState.game.entities)
          ? simState.game.entities
          : null;
      const doorExists =
        !entities ||
        entities.some((e) => e && e.id === then.doorId && e.type === 'door');
      if (doorExists) {
        if (simState.openedDoors instanceof Set) simState.openedDoors.add(then.doorId);
        else if (Array.isArray(simState.openedDoors)) {
          if (!simState.openedDoors.includes(then.doorId)) simState.openedDoors.push(then.doorId);
        } else simState.openedDoors = new Set([then.doorId]);
      } else {
        // Wave 38 Task 251: ghost id par pehle se ghusa stale
        // opened id bhi saaf karo (pending ki tarah). Darwaza
        // khula tha, hata, tick se pehle dangling rule fire hua
        // to purana opened id reh jata tha aur wahi id ka
        // darwaza turant re-add hone par khula resurrect hota
        // tha. closeDoor ghost pehle se yahi saaf karta tha.
        if (simState.openedDoors instanceof Set) simState.openedDoors.delete(then.doorId);
        else if (Array.isArray(simState.openedDoors)) {
          simState.openedDoors = simState.openedDoors.filter((id) => id !== then.doorId);
        }
      }
      if (simState._pendingDoorCloses instanceof Set) {
        simState._pendingDoorCloses.delete(then.doorId);
      }
      break;
    }
    case 'closeDoor': {
      applied.doorId = then.doorId;
      // Wave 36 Task 242: pending-hold sirf khule darwaze ke liye
      // hai. Pehle already-closed darwaze par player overlap ho
      // (spawn stack / mid-sim add) to closeDoor use khol deta
      // tha — player doorway mein gir jata tha. Band darwaza band
      // hi rahega, pending bhi nahi banega.
      const overlaps = playerOverlapsDoor(simState, then.doorId);
      const isOpen =
        simState.openedDoors instanceof Set
          ? simState.openedDoors.has(then.doorId)
          : Array.isArray(simState.openedDoors)
            ? simState.openedDoors.includes(then.doorId)
            : false;
      if (overlaps && isOpen) {
        if (simState.openedDoors instanceof Set) simState.openedDoors.add(then.doorId);
        else if (Array.isArray(simState.openedDoors)) {
          if (!simState.openedDoors.includes(then.doorId)) simState.openedDoors.push(then.doorId);
        } else simState.openedDoors = new Set([then.doorId]);
        if (!(simState._pendingDoorCloses instanceof Set)) {
          simState._pendingDoorCloses = new Set();
        }
        simState._pendingDoorCloses.add(then.doorId);
      } else if (overlaps) {
        // Already closed + player overlap: kuch mat karo, sirf
        // stale pending saaf karo (band darwaza khulna nahi chahiye).
        if (simState._pendingDoorCloses instanceof Set) {
          simState._pendingDoorCloses.delete(then.doorId);
        }
      } else {
        if (simState.openedDoors instanceof Set) simState.openedDoors.delete(then.doorId);
        else if (Array.isArray(simState.openedDoors)) {
          simState.openedDoors = simState.openedDoors.filter((id) => id !== then.doorId);
        }
        if (simState._pendingDoorCloses instanceof Set) {
          simState._pendingDoorCloses.delete(then.doorId);
        }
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

/* Build an interpreter for a rule set. (Wave 25 comment shrink; poori jaankari docs/ mein) */
export function createRuleEngine(rules) {
  const check = validateRules(rules);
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
