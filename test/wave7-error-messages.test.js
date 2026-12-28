// Wave 7, Task 86 (NOVICE-AUDIT F12): raw error code ki jagah
// Hindi samjhaya message. Codes sources se enumerate hote hain
// taaki kal koi naya code bina message ke status par na pahunche,
// aur module mein koi invent kiya code na ghuse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ERROR_MESSAGES,
  ERROR_MESSAGE_LANGS,
  errorMessage,
  formatError,
  formatErrors,
} from '../src/error-messages.js';

const src = (name) =>
  readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

// Har woh code jo app.js status line tak pahunch sakta hai:
// schema/rules/share err(), transfer/exporter/qr code:, landing
// landingError(), storage namedError() + STORAGE_ERROR_MESSAGES
// keys + quota ternary, remix e.code. Rules ke do ternary codes
// (UNKNOWN_ACTION / UNKNOWN_EVENT) alag se.
function sourceCodes() {
  const codes = new Set();
  const add = (file, re) => {
    for (const m of src(file).matchAll(re)) codes.add(m[1]);
  };
  for (const f of ['schema.js', 'rules.js', 'share.js']) {
    add(f, /err\(['"]([A-Z][A-Z0-9_]+)['"]/g);
  }
  add('rules.js', /'(UNKNOWN_ACTION|UNKNOWN_EVENT)'/g);
  add('transfer.js', /code: '([A-Z][A-Z0-9_]+)'/g);
  add('landing.js', /landingError\(\s*'([A-Z][A-Z0-9_]+)'/g);
  add('qr.js', /code: '(QR_[A-Z_]+)'/g);
  add('exporter.js', /err\(\s*'([A-Z][A-Z0-9_]+)'/g);
  add('exporter.js', /code: '([A-Z][A-Z0-9_]+)'/g);
  add('storage.js', /namedError\(\s*'([A-Z][A-Z0-9_]+)'/g);
  add('storage.js', /^ {2}([A-Z][A-Z0-9_]+): Object\.freeze/gm);
  add('storage.js', /'(QUOTA_EXCEEDED|STORAGE_UNAVAILABLE)'/g);
  add('remix.js', /e\.code = "([A-Z][A-Z0-9_]+)"/g);
  return codes;
}

// Warning codes status par dikhte hi nahi (EXPORT_OVER_CAP ka
// sizeReport pehle se teeno bhasha mein hai) — jaan-boojhkar bahar.
const WARNING_ONLY = new Set([
  'WARNINGS_TRUNCATED',
  'EXTERNAL_URL_TEXT',
  'EXPORT_OVER_CAP',
]);

const DEVANAGARI = /[ऀ-ॿ]/;
// Fix hint = creator ko agla kadam batane wala shabd.
const HINT_HI = /(करो|रखो|लगाओ|हटाओ|बनाओ|बदलो|चुनो|भरो|देखो|माँगो|खोलो|भेजो|छोटा|हटा|मिटाकर|कॉपी|निकाल|दबाकर|कोशिश)/;
const HINT_EN = /\b(add|move|remove|place|make|choose|fix|erase|check|keep|fill|change|use|try|ask|open|send|copy|delete|press|reload|export)\b/i;
const HINT_HINGLISH = /\b(karo|rakho|lagao|hatao|hata|banao|badlo|chuno|bharo|dekho|maango|kholo|bhejo|chhota|copy|nikaal|dabaakar|koshish)\b/i;

test('coverage: har asal status code ka message hai, koi invent nahi', () => {
  const fromSources = sourceCodes();
  for (const code of fromSources) {
    if (WARNING_ONLY.has(code)) {
      assert.ok(!(code in ERROR_MESSAGES), `${code} warning hai, error table mein nahi hona chahiye`);
    } else {
      assert.ok(code in ERROR_MESSAGES, `${code} ka message missing hai`);
    }
  }
  for (const code of Object.keys(ERROR_MESSAGES)) {
    assert.ok(fromSources.has(code), `${code} kisi source mein nahi mila — invent kiya code?`);
  }
  assert.equal(Object.keys(ERROR_MESSAGES).length, 66);
});

test('har code teeno bhasha mein: ek line, kya galat + kya karein', () => {
  assert.deepEqual([...ERROR_MESSAGE_LANGS], ['hi', 'en', 'hinglish']);
  for (const [code, m] of Object.entries(ERROR_MESSAGES)) {
    assert.deepEqual(Object.keys(m).sort(), ['en', 'hi', 'hinglish'], code);
    for (const lang of ERROR_MESSAGE_LANGS) {
      const text = m[lang];
      assert.equal(typeof text, 'string', `${code}.${lang}`);
      assert.ok(text.trim().length >= 15, `${code}.${lang} bahut chhota: ${text}`);
      assert.ok(!text.includes('\n'), `${code}.${lang} ek line se zyada`);
      assert.ok(!text.includes(code), `${code}.${lang} mein raw code chhapa hai`);
      assert.equal(errorMessage(code, lang), text, `${code}.${lang}`);
    }
    assert.match(m.hi, DEVANAGARI, `${code}.hi Devanagari nahi`);
    assert.match(m.hi, HINT_HI, `${code}.hi mein fix hint nahi: ${m.hi}`);
    assert.match(m.en, HINT_EN, `${code}.en mein fix hint nahi: ${m.en}`);
    assert.match(m.hinglish, HINT_HINGLISH, `${code}.hinglish mein fix hint nahi: ${m.hinglish}`);
    assert.ok(!DEVANAGARI.test(m.en), `${code}.en mein Devanagari`);
    assert.ok(!DEVANAGARI.test(m.hinglish), `${code}.hinglish mein Devanagari`);
  }
});

test('F12 ke khaas codes: QR, quota, share, rule, play-invalid', () => {
  for (const code of [
    'QR_TOO_LARGE', 'QR_EMPTY', 'QUOTA_EXCEEDED', 'SHARE_TOO_LARGE',
    'SHARE_CORRUPT', 'BAD_JSON', 'START_COUNT', 'MISSING_WHEN',
    'MISSING_THEN', 'BAD_PARAM', 'EXPORT_TOO_LARGE',
  ]) {
    assert.match(errorMessage(code, 'hi'), DEVANAGARI, code);
    assert.ok(formatError(code, 'hi').startsWith('⚠️ '), code);
    assert.ok(!formatError(code, 'hi').includes(code), `${code} status mein raw dikha`);
  }
  assert.match(errorMessage('QR_TOO_LARGE', 'hi'), /QR/);
  assert.match(errorMessage('QUOTA_EXCEEDED', 'hi'), /जगह भर गई/);
});

test('lang handling: default Hindi, galat lang par Hindi, code case/space sah leta hai', () => {
  assert.equal(errorMessage('START_COUNT'), ERROR_MESSAGES.START_COUNT.hi);
  assert.equal(errorMessage('START_COUNT', 'fr'), ERROR_MESSAGES.START_COUNT.hi);
  assert.equal(errorMessage('START_COUNT', null), ERROR_MESSAGES.START_COUNT.hi);
  assert.equal(errorMessage(' start_count ', 'en'), ERROR_MESSAGES.START_COUNT.en);
  assert.equal(
    formatError('START_COUNT', 'hinglish'),
    `⚠️ ${ERROR_MESSAGES.START_COUNT.hinglish}`
  );
});

test('unknown code: pehle samjhaya fallback line, code chhota sa peeche', () => {
  const hi = errorMessage('FUTURE_CODE_XYZ', 'hi');
  assert.match(hi, DEVANAGARI);
  assert.ok(hi.indexOf('FUTURE_CODE_XYZ') > 10, 'code pehle nahi, samjhaya line pehle');
  assert.ok(hi.endsWith('(FUTURE_CODE_XYZ)'));
  assert.match(errorMessage('FUTURE_CODE_XYZ', 'en'), /Something went wrong/);
  assert.match(errorMessage('FUTURE_CODE_XYZ', 'hinglish'), /Kuch gadbad/);
  assert.ok(formatError('FUTURE_CODE_XYZ', 'hi').startsWith('⚠️ '));
});

test('hostile input: throw nahi, markup/lamba code vaapas nahi chhapta', () => {
  const hostile = [
    null, undefined, 42, {}, [], '', '   ', '__proto__', 'constructor',
    'toString', '<script>alert(1)</script>', 'A'.repeat(5000),
    'BAD CODE WITH SPACES', 'code\nwith\nnewlines', { toString: () => 'START_COUNT' },
  ];
  for (const input of hostile) {
    for (const lang of ['hi', 'en', 'hinglish', 'xx', null]) {
      const out = errorMessage(input, lang);
      assert.equal(typeof out, 'string', String(input));
      assert.ok(out.length > 0 && out.length < 200, String(input));
      assert.ok(!out.includes('<script>'), String(input));
      assert.ok(!out.includes('\n'), String(input));
    }
    assert.ok(formatError(input, 'hi').startsWith('⚠️ '));
  }
  // Prototype wale naam table se kuch nahi uthate.
  assert.match(errorMessage('__proto__', 'hi'), DEVANAGARI);
  assert.match(errorMessage('constructor', 'hi'), DEVANAGARI);
});

test('table frozen hai — runtime par badli nahi ja sakti', () => {
  assert.ok(Object.isFrozen(ERROR_MESSAGES));
  assert.ok(Object.isFrozen(ERROR_MESSAGES.START_COUNT));
  assert.ok(Object.isFrozen(ERROR_MESSAGE_LANGS));
});

test('formatErrors: list ek status line, duplicate ek baar, khaali par fallback', () => {
  const line = formatErrors(
    [{ code: 'START_COUNT' }, { code: 'START_COUNT' }, { code: 'BAD_PARAM' }],
    'hi'
  );
  assert.ok(line.startsWith('⚠️ '));
  assert.equal(line.split(ERROR_MESSAGES.START_COUNT.hi).length - 1, 1);
  assert.ok(line.includes(ERROR_MESSAGES.BAD_PARAM.hi));
  assert.ok(!line.includes('START_COUNT'));

  // Code strings bhi chalte hain; junk entries fallback nahi todte.
  assert.equal(
    formatErrors(['QR_TOO_LARGE'], 'en'),
    `⚠️ ${ERROR_MESSAGES.QR_TOO_LARGE.en}`
  );
  for (const empty of [[], null, undefined, 'nope', 42]) {
    const out = formatErrors(empty, 'hi');
    assert.ok(out.startsWith('⚠️ '), String(empty));
    assert.match(out, DEVANAGARI, String(empty));
  }
  assert.match(formatErrors([null, {}, { code: 7 }], 'hi'), DEVANAGARI);
});
