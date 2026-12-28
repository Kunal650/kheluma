// Kheluma rule delete/edit: pure logic, no DOM, sirf rules.js dep

import { ruleSentence, validateRules, normalizeRuleLang, truncateGraphemes } from './rules.js';
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Button/confirm/status texts, teeno bhasha. Hindi-first. */
export const RULE_DELETE_LABELS = triTable({
  remove: ["हटाओ", "Remove", "Hatao"],
  removeAria: ["नियम हटाओ", "Remove rule", "Niyam hatao"],
  edit: ["बदलो", "Edit", "Badlo"],
  editAria: ["नियम बदलो", "Edit rule", "Niyam badlo"],
  confirm: ["ये नियम हटाऊँ?", "Remove this rule?", "Ye niyam hataun?"],
  removed: ["नियम हट गया", "Rule removed", "Niyam hat gaya"],
  replaced: ["नियम बदल गया", "Rule updated", "Niyam badal gaya"],
  unknownRule: ["नियम (समझ नहीं आया)", "Rule (not understood)", "Niyam (samajh nahi aaya)"],
});

/** Labels for a lang ('hi' | 'en' | 'hinglish'; unknown -> Hindi). */
export function ruleDeleteLabels(lang) {
  return RULE_DELETE_LABELS[normalizeRuleLang(lang)];
}

function err(code, path, message) {
  return { code, path, message };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// game + index ki jaanch. { rules } ya { errors } deta hai; kabhi throw nahi
// (hostile getter bhi caller ke try/catch mein pakda jaata hai).
function checkGameAndIndex(game, index) {
  if (!isPlainObject(game)) {
    return { errors: [err('BAD_GAME', 'game', 'game must be an object with a rules array')] };
  }
  const rules = game.rules;
  if (!Array.isArray(rules)) {
    return { errors: [err('NOT_ARRAY', 'rules', 'rules must be an array')] };
  }
  if (!Number.isInteger(index)) {
    return { errors: [err('BAD_INDEX', 'index', 'index must be a whole number')] };
  }
  if (index < 0 || index >= rules.length) {
    return {
      errors: [err('INDEX_OUT_OF_RANGE', 'index',
        // Wave 43 Task 279: khaali rules par "0..-1" jhoothi range
        // nahi; 1+ par purana range roop byte-barkarar.
        rules.length === 0
          ? `index ${index} is outside: there are no rules`
          : `index ${index} is outside 0..${rules.length - 1}`)],
    };
  }
  return { rules };
}

/** game.rules[index] hatao: baaki order bana rehta hai, nayi
 * array lagti hai (purani achhooti). {ok,removed?,errors}, throw
 * kabhi nahi — galat/frozen/hostile sab ok:false, game waisa hi.
 * validateRules jaanboojh kar nahi chalta: toota rule hi hatana
 * hai, validation use rokna dikkat wapas la dega. */
export function removeRule(game, index) {
  try {
    const check = checkGameAndIndex(game, index);
    if (check.errors) return { ok: false, errors: check.errors };
    const removed = check.rules[index];
    const next = check.rules.filter((_, i) => i !== index);
    game.rules = next; // frozen game par ye throw karega -> neeche pakda
    if (game.rules !== next) {
      return { ok: false, errors: [err('READ_ONLY', 'rules', 'rules could not be changed')] };
    }
    return { ok: true, removed, errors: [] };
  } catch {
    return { ok: false, errors: [err('READ_ONLY', 'rules', 'rules could not be changed')] };
  }
}

/** game.rules[index] newRule se badlo, validation ke saath. Id
 * na ho to purana bana rehta hai; diya id sahi aur bina takraav
 * ho to chalta hai. Sirf naya rule validate hota hai + duplicate
 * jaanch — baaki rules ki purani galti ek rule theek karna nahi
 * rokti. Galti par game bilkul nahi badalta. {ok,replaced?,rule?,
 * errors}, throw kabhi nahi. */
export function replaceRule(game, index, newRule) {
  try {
    const check = checkGameAndIndex(game, index);
    if (check.errors) return { ok: false, errors: check.errors };
    if (!isPlainObject(newRule)) {
      return { ok: false, errors: [err('BAD_RULE', `rules[${index}]`, 'new rule must be an object')] };
    }
    const replaced = check.rules[index];
    // Spread hostile keys (__proto__ waghera) ko own property banakar
    // laata hai, jise validateRules FORBIDDEN_KEY se pakad leta hai.
    const candidate = { ...newRule };
    if (candidate.id === undefined && isPlainObject(replaced)) {
      candidate.id = replaced.id;
    }
    const validation = validateRules([candidate]);
    if (!validation.ok) {
      // Path rules[0]... ko asal index par le aao.
      const errors = validation.errors.map((e) => ({
        ...e,
        path: e.path.replace(/^rules\[0\]/, `rules[${index}]`),
      }));
      return { ok: false, errors };
    }
    const duplicate = check.rules.some(
      (rule, i) => i !== index && isPlainObject(rule) && rule.id === candidate.id,
    );
    if (duplicate) {
      return {
        ok: false,
        errors: [err('DUPLICATE_ID', `rules[${index}].id`,
          `duplicate rule id "${candidate.id}"`)],
      };
    }
    // Validated rule ki copy store karo: baad mein caller ke object ko
    // badalne se game ka rule chupke se na badle.
    const stored = JSON.parse(JSON.stringify(candidate));
    const next = check.rules.map((rule, i) => (i === index ? stored : rule));
    game.rules = next;
    if (game.rules !== next) {
      return { ok: false, errors: [err('READ_ONLY', 'rules', 'rules could not be changed')] };
    }
    return { ok: true, replaced, rule: stored, errors: [] };
  } catch {
    return { ok: false, errors: [err('READ_ONLY', 'rules', 'rules could not be changed')] };
  }
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_SUMMARY_CHARS = 320;

/** List ke liye ek-line summary (sentence rules.js ruleSentence
 * se, reuse). Samajh na aaye to 'नियम (समझ नहीं आया)' fallback —
 * galat rule list mein dikhe aur हटाओ dab sake. Hamesha ek line,
 * throw kabhi nahi. */
export function ruleSummary(rule, lang = 'hi') {
  const labels = ruleDeleteLabels(lang);
  try {
    const sentence = ruleSentence(rule, lang);
    if (sentence) {
      const oneLine = sentence.replace(/\s+/g, ' ').trim();
      // Task 281: 319 wali kaat grapheme-safe — seema par ZWJ
      // family/flag/skin-tone/conjunct/combining aadha na kate
      // (pehle lone surrogate tak bach jaata tha).
      return oneLine.length > MAX_SUMMARY_CHARS
        ? `${truncateGraphemes(oneLine, MAX_SUMMARY_CHARS - 1).trimEnd()}…`
        : oneLine;
    }
  } catch {
    // Hostile getter/toString — fallback neeche.
  }
  try {
    const id = isPlainObject(rule) ? rule.id : undefined;
    if (typeof id === 'string' && SAFE_ID.test(id)) {
      return `${labels.unknownRule} (${id})`;
    }
  } catch {
    // id getter bhi hostile ho sakta hai.
  }
  return labels.unknownRule;
}

/** Confirm dialog ka text: sawaal + rule ki summary, do line mein. */
export function ruleDeleteConfirmText(rule, lang = 'hi') {
  return `${ruleDeleteLabels(lang).confirm}\n${ruleSummary(rule, lang)}`;
}
