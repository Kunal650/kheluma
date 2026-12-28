// Kheluma rule delete/edit — Wave 7 Task 85, NOVICE-AUDIT F11 fix.
// "Rule hatane/badlane ka button nahi": नियम जोड़ो tha, list dikhti thi,
// par galat rule delete/edit nahi hota tha. Ye module uska pure-logic
// hissa hai: no DOM, no dependencies beyond src/rules.js (summary ke
// liye ruleSentence reuse hota hai, duplicate sentence logic nahi).
// Coordinator app.js wiring karega — sujhav neeche.
//
// Rules game.rules mein rehte hain:
//   [{ id, when: { event, ...params }, then: { action, ...params } }]
//
// Coordinator wiring sujhav (app.js renderRules, abhi wali list):
//   import { removeRule, replaceRule, ruleSummary, ruleDeleteLabels,
//            ruleDeleteConfirmText } from './rule-delete.js';
//   function renderRules() {
//     const rules = editor.game.rules ?? [];
//     const L = ruleDeleteLabels(lang);
//     rulesList.innerHTML = rules.length
//       ? rules.map((r, i) =>
//           `<li>${escapeHTML(ruleSummary(r, lang))} ` +
//           `<button type="button" data-rule-remove="${i}" ` +
//           `aria-label="${escapeHTML(L.removeAria)}">${escapeHTML(L.remove)}</button></li>`
//         ).join('')
//       : `<li>${escapeHTML(S.noRules)}</li>`;
//   }
//   // Ek hi delegated listener (list har render par banti hai):
//   rulesList?.addEventListener('click', (ev) => {
//     const btn = ev.target.closest?.('[data-rule-remove]');
//     if (!btn) return;
//     const index = Number(btn.dataset.ruleRemove);
//     const rule = (editor.game.rules ?? [])[index];
//     if (!confirm(ruleDeleteConfirmText(rule, lang))) return;
//     const res = removeRule(editor.game, index);
//     if (!res.ok) { status.textContent = '⚠️ ' + res.errors.map((e) => e.code).join(', '); return; }
//     renderRules(); queueAutosave();
//     status.textContent = ruleDeleteLabels(lang).removed; // 'नियम हट गया'
//   });
// Dhyaan: rules editor ke undo stack mein nahi hain (src/editor.js rules
// ko snapshot nahi karta), isliye confirm zaroori hai. removeRule hataaya
// hua rule `removed` mein deta hai — coordinator chahe to status mein
// "वापस लाओ" jodkar use usi index par wapas daal sakta hai.
// Edit ka raasta: list item mein बदलो button draft ko us rule se bhar de
// (when/then select + param form), aur नियम जोड़ो ki jagah save par
// replaceRule(editor.game, index, draftRule) chale — id na diya ho to
// purana id bana rehta hai.

import { ruleSentence, validateRules, normalizeRuleLang } from './rules.js';

/** Button/confirm/status texts, teeno bhasha. Hindi-first. */
export const RULE_DELETE_LABELS = Object.freeze({
  hi: Object.freeze({
    remove: 'हटाओ',
    removeAria: 'नियम हटाओ',
    edit: 'बदलो',
    editAria: 'नियम बदलो',
    confirm: 'ये नियम हटाऊँ?',
    removed: 'नियम हट गया',
    replaced: 'नियम बदल गया',
    unknownRule: 'नियम (समझ नहीं आया)',
  }),
  en: Object.freeze({
    remove: 'Remove',
    removeAria: 'Remove rule',
    edit: 'Edit',
    editAria: 'Edit rule',
    confirm: 'Remove this rule?',
    removed: 'Rule removed',
    replaced: 'Rule updated',
    unknownRule: 'Rule (not understood)',
  }),
  hinglish: Object.freeze({
    remove: 'Hatao',
    removeAria: 'Niyam hatao',
    edit: 'Badlo',
    editAria: 'Niyam badlo',
    confirm: 'Ye niyam hataun?',
    removed: 'Niyam hat gaya',
    replaced: 'Niyam badal gaya',
    unknownRule: 'Niyam (samajh nahi aaya)',
  }),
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
        `index ${index} is outside 0..${rules.length - 1}`)],
    };
  }
  return { rules };
}

/**
 * game.rules[index] hatao. Baaki rules ka order bana rehta hai; game.rules
 * nayi array se badal jaata hai (purani array chhui nahi jaati).
 * Returns { ok, removed?, errors } — kabhi throw nahi karta: galat
 * game/index, frozen game, hostile getter sab { ok: false, errors }
 * ban jaate hain aur game vaisa ka vaisa rehta hai.
 * Jaanboojh kar validateRules nahi chalaya jaata: galat/toota rule hi
 * hatana hai, use validation rokna F11 ko wapas la dega.
 */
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

/**
 * game.rules[index] ko newRule se badlo (edit ka raasta), validation ke
 * saath. newRule mein id na ho to purane rule ka id bana rehta hai, taaki
 * edit par id na badle; id diya ho to wo chalega agar sahi aur baaki
 * rules se takraata na ho. Sirf naya rule validate hota hai (validateRules
 * se) + duplicate-id jaanch — baaki rules mein pehle se galti ho to bhi
 * ek rule theek karna rukta nahi. Galti par game bilkul nahi badalta.
 * Returns { ok, replaced?, rule?, errors } — kabhi throw nahi.
 * `replaced` purana rule hai, `rule` store hua (copy) naya rule.
 */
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

/**
 * Ek line ki summary list mein dikhane ke liye, jaise
 * 'जब सिक्का मिले, अगर सिक्के 3 या ज़्यादा हों, तो 1 जान मिले'.
 * Asal sentence rules.js ke ruleSentence se aata hai (reuse, duplicate
 * nahi). Rule samajh na aaye (unknown event/action, toota/hostile data)
 * to khaali line ki jagah 'नियम (समझ नहीं आया)' jaisa fallback milta hai —
 * taaki galat rule list mein dikhe aur हटाओ dab sake; id sahi-shakal ka
 * ho to wo bhi jud jaata hai. Kabhi throw nahi, hamesha ek line.
 */
export function ruleSummary(rule, lang = 'hi') {
  const labels = ruleDeleteLabels(lang);
  try {
    const sentence = ruleSentence(rule, lang);
    if (sentence) {
      const oneLine = sentence.replace(/\s+/g, ' ').trim();
      return oneLine.length > MAX_SUMMARY_CHARS
        ? `${oneLine.slice(0, MAX_SUMMARY_CHARS - 1).trimEnd()}…`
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
