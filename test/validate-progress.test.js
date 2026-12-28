// Wave 21 Task 168: validate progress indicator. Bade map par
// validateLevel sync 1-3s freeze kar sakta hai, isliye tap par turant
// "जाँच हो रही है…" dikhna chahiye aur paint ka mauka milne ke baad hi
// jaanch chalni chahiye. Handler DOM-bound hai, isliye app.js source
// mein order assert karte hain (perf-wave5 wala pattern); strings asli
// import se check hoti hain.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, missingKeys } from '../src/strings.js';

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const start = app.indexOf("const validateBtn = doc.getElementById('validate')");
assert.ok(start >= 0, 'validate handler mila');
const handler = app.slice(start, app.indexOf('// --- Export / import', start));

test('validateRunning string teeno bhasha mein, Hindi pehle', () => {
  assert.equal(STRINGS.hi.validateRunning, '🔍 जाँच हो रही है…');
  assert.equal(STRINGS.en.validateRunning, '🔍 Checking…');
  assert.equal(STRINGS.hinglish.validateRunning, '🔍 Jaanch ho rahi hai…');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.ok(STRINGS[lang].validateRunning.trim().length > 0, lang);
    assert.notEqual(STRINGS[lang].validateRunning, STRINGS[lang].validate, lang);
  }
  assert.deepEqual(missingKeys(), { hi: [], en: [], hinglish: [] },
    'key sets teeno bhasha mein barabar');
});

test('indicator tap par turant: kisi await se pehle button + status', () => {
  const btnLabel = handler.indexOf('validateBtn.textContent = S.validateRunning');
  const statusLabel = handler.indexOf('setStatus(S.validateRunning)');
  const firstAwait = handler.indexOf('await ');
  assert.ok(btnLabel >= 0 && statusLabel >= 0, 'button + status dono par indicator');
  assert.ok(btnLabel < firstAwait && statusLabel < firstAwait,
    'indicator pehle await se pehle set hota hai');
  assert.match(handler, /validateBtn\.disabled = true/, 'button disabled');
  assert.match(handler, /setAttribute\('aria-busy', 'true'\)/, 'aria-busy on');
});

test('paint yield jaanch se pehle: double rAF, setTimeout fallback', () => {
  const yieldAt = handler.indexOf('requestAnimationFrame');
  const runAt = handler.indexOf('validateLevel(editor.game)');
  assert.ok(yieldAt >= 0 && runAt > yieldAt, 'yield ke baad hi validateLevel');
  assert.match(handler,
    /requestAnimationFrame\(\(\) => view\.requestAnimationFrame\(resolve\)\)/,
    'double rAF = indicator paint ho chuka');
  assert.match(handler, /else setTimeout\(resolve, 0\)/, 'rAF na mile to setTimeout yield');
  assert.equal(handler.match(/validateLevel\(editor\.game\)/g).length, 1,
    'validateLevel ek hi baar, semantics waisi ki waisi');
});

test('double-tap guard + finally mein button wapas normal', () => {
  assert.match(handler, /if \(validateRunning\) return;/, 'dusri jaanch nahi');
  const fin = handler.slice(handler.indexOf('finally'));
  assert.match(fin, /validateRunning = false;/);
  assert.match(fin, /validateBtn\.disabled = false;/);
  assert.match(fin, /removeAttribute\('aria-busy'\)/);
  assert.match(fin, /validateBtn\.textContent = S\.validate;/,
    'label wapas "जाँचो" (fail par bhi, finally se)');
});

test('result sirf card sunata hai, load-fail par purana message', () => {
  // Task 232: status mein lines[0] dobara likhne se result do baar
  // sunta tha (status + aria-live card). Ab result sirf card mein;
  // card band hote hi hideCard->draw status ko edit label par le
  // aata hai, "जाँच हो रही है…" stale nahi rehta.
  assert.doesNotMatch(handler, /setStatus\(lines/,
    'status mein result ki duplicate line nahi');
  assert.match(handler, /catch \{ setStatus\(S\.validateFailed\); return; \}/,
    'import fail par validateFailed waisa hi');
  assert.match(handler, /showCard\(/, 'result card waisa hi');
});
