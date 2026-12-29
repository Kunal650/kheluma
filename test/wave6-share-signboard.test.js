// Wave 6 Tasks 75+76: shareFlow (native -> copy -> manual, F13) +
// signboard text likhna (set/get/validate, F5). Pure logic, injected
// navigator/clipboard fakes — no DOM, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shareFlow, SHARE_MESSAGES } from '../src/share.js';
import {
  setSignboardText,
  getSignboardText,
  sanitizeSignboardText,
  validateSignboardText,
  SIGNBOARD_LABELS,
  MAX_SIGNBOARD_TEXT_CHARS,
  createTextCard,
  signboardCardHTML,
} from '../src/signboard.js';

const URL1 = 'https://example.test/kheluma/#g=g1.abc';
const board = (props) => ({ id: 'signboard-1', type: 'signboard', x: 3, y: 12, props });

// ------------------------------------------------------------ Task 75

test('SHARE_MESSAGES: hi/en/hinglish, har method ka message', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const method of ['native', 'copy', 'manual', 'cancelled']) {
      assert.equal(typeof SHARE_MESSAGES[lang][method], 'string', `${lang}.${method}`);
      assert.ok(SHARE_MESSAGES[lang][method].length > 0);
    }
  }
  assert.equal(SHARE_MESSAGES.hi.copy, '✅ लिंक कॉपी हो गया — दोस्त को भेजो!');
});

test('shareFlow: native share mile to wahi, payload title/text/url', async () => {
  const calls = [];
  const nav = { share: async (p) => calls.push(p) };
  const res = await shareFlow({
    navigator: nav,
    clipboard: { writeText: async () => { throw new Error('copy nahi hona chahiye'); } },
    url: URL1,
    title: 'मेरा गेम',
    text: 'Mera game khelo!',
  });
  assert.deepEqual(res, { method: 'native', message: SHARE_MESSAGES.hi.native });
  assert.deepEqual(calls, [{ title: 'मेरा गेम', text: 'Mera game khelo!', url: URL1 }]);
});

test('shareFlow: native na ho to clipboard copy, Hindi confirm', async () => {
  const copied = [];
  const res = await shareFlow({
    navigator: {},
    clipboard: { writeText: async (t) => copied.push(t) },
    url: URL1,
  });
  assert.deepEqual(res, { method: 'copy', message: '✅ लिंक कॉपी हो गया — दोस्त को भेजो!' });
  assert.deepEqual(copied, [URL1]);
});

test('shareFlow: clipboard navigator se bhi milta hai, lang en/hinglish', async () => {
  const nav = { clipboard: { writeText: async () => {} } };
  assert.deepEqual(
    await shareFlow({ navigator: nav, url: URL1, lang: 'en' }),
    { method: 'copy', message: SHARE_MESSAGES.en.copy },
  );
  assert.deepEqual(
    await shareFlow({ navigator: nav, url: URL1, lang: 'hinglish' }),
    { method: 'copy', message: SHARE_MESSAGES.hinglish.copy },
  );
  // Ajeeb lang = Hindi default.
  assert.equal((await shareFlow({ navigator: nav, url: URL1, lang: 'fr' })).message, SHARE_MESSAGES.hi.copy);
});

test('shareFlow: user cancel (AbortError) = cancelled, copy fallback nahi, throw nahi', async () => {
  let copied = false;
  const abort = new Error('cancel');
  abort.name = 'AbortError';
  const res = await shareFlow({
    navigator: { share: async () => { throw abort; } },
    clipboard: { writeText: async () => { copied = true; } },
    url: URL1,
  });
  assert.deepEqual(res, { method: 'cancelled', message: SHARE_MESSAGES.hi.cancelled });
  assert.equal(copied, false);
});

test('shareFlow: native fail (Abort ke alawa) to clipboard par girta hai', async () => {
  const res = await shareFlow({
    navigator: { share: async () => { throw new Error('NotAllowedError'); } },
    clipboard: { writeText: async () => {} },
    url: URL1,
  });
  assert.equal(res.method, 'copy');
});

test('shareFlow: canShare false/throw to native chhodkar copy', async () => {
  for (const canShare of [() => false, () => { throw new Error('x'); }]) {
    const res = await shareFlow({
      navigator: { share: async () => { throw new Error('share nahi hona chahiye'); }, canShare },
      clipboard: { writeText: async () => {} },
      url: URL1,
    });
    assert.equal(res.method, 'copy');
  }
});

test('shareFlow: clipboard fail/absent = manual, kabhi throw nahi', async () => {
  const cases = [
    { navigator: {}, clipboard: { writeText: async () => { throw new Error('denied'); } }, url: URL1 },
    { navigator: null, clipboard: null, url: URL1 },
    { navigator: {}, url: URL1 },
    { url: '' },
    {},
    null,
    undefined,
    { navigator: { share: 'nope' }, clipboard: 42, url: URL1 },
  ];
  for (const input of cases) {
    const res = await shareFlow(input);
    assert.equal(res.method, 'manual', JSON.stringify(input));
    assert.equal(res.message, SHARE_MESSAGES.hi.manual);
  }
});

test('shareFlow: sirf text ho to wahi share/copy hota hai', async () => {
  const copied = [];
  const res = await shareFlow({
    navigator: {},
    clipboard: async (t) => copied.push(t),
    text: 'Mera game khelo!',
  });
  assert.equal(res.method, 'copy');
  assert.deepEqual(copied, ['Mera game khelo!']);
});

// ------------------------------------------------------------ Task 76

test('SIGNBOARD_LABELS: prompt sawaal teeno bhashaon mein', () => {
  assert.equal(SIGNBOARD_LABELS.hi, 'बोर्ड पर क्या लिखना है?');
  assert.equal(SIGNBOARD_LABELS.en, 'What should the board say?');
  assert.equal(SIGNBOARD_LABELS.hinglish, 'Board par kya likhna hai?');
});

test('setSignboardText + getSignboardText round-trip, har bhasha mein wahi', () => {
  const entity = board(undefined);
  const res = setSignboardText(entity, '  आगे ख़तरा है!  ');
  assert.deepEqual(res, { ok: true, text: 'आगे ख़तरा है!', truncated: false, cleaned: false, errors: [] }); // Task 299: kata/saaf sach bhi
  assert.equal(entity.props.text, 'आगे ख़तरा है!');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.equal(getSignboardText(entity, lang), 'आगे ख़तरा है!');
  }
  // Khelte samay card bhi yahi dikhayega.
  assert.equal(createTextCard(entity, 'hi').text, 'आगे ख़तरा है!');
});

test('setSignboardText sanitise: trim, control, <>, zyada space, 120 cap', () => {
  const entity = board({});
  setSignboardText(entity, '\u0000<script>alert(1)</script>\n  आगे\tबढ़ो\u001B[31m');
  assert.equal(getSignboardText(entity), 'scriptalert(1)/script आगे बढ़ो [31m');
  assert.ok(!getSignboardText(entity).includes('<'));
  assert.ok(!getSignboardText(entity).includes('>'));

  const long = board({});
  const res = setSignboardText(long, 'अ'.repeat(300));
  assert.equal(res.text.length, MAX_SIGNBOARD_TEXT_CHARS);
  assert.equal(MAX_SIGNBOARD_TEXT_CHARS, 120);
  assert.equal(getSignboardText(long).length, 120);
});

test('sanitizeSignboardText: non-string khaali, emoji boundary par aadha pair nahi', () => {
  assert.equal(sanitizeSignboardText(null), '');
  assert.equal(sanitizeSignboardText(42), '');
  assert.equal(sanitizeSignboardText('   '), '');
  const emoji = sanitizeSignboardText('क'.repeat(119) + '🎮🎮');
  assert.ok(emoji.length <= 120);
  assert.ok(!/[\uD800-\uDBFF]$/.test(emoji));
});

test('setSignboardText: purana textHi/textEn hat-ta hai, khaali string mitati hai', () => {
  const entity = board({ textHi: 'पुराना', textEn: 'Old', value: 5 });
  setSignboardText(entity, 'नया संदेश');
  assert.deepEqual(entity.props, { value: 5, text: 'नया संदेश' });
  assert.equal(getSignboardText(entity, 'en'), 'नया संदेश');

  assert.deepEqual(setSignboardText(entity, '   '), { ok: true, text: '', truncated: false, cleaned: false, errors: [] });
  assert.equal(getSignboardText(entity), '');
  assert.equal(createTextCard(entity), null);
});

test('setSignboardText: prompt cancel (null) purana sandesh nahi mitata', () => {
  const entity = board({ text: 'रहने दो' });
  const res = setSignboardText(entity, null);
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].code, 'SIGNBOARD_NOT_TEXT');
  assert.equal(getSignboardText(entity), 'रहने दो');
  assert.equal(setSignboardText(null, 'x').errors[0].code, 'SIGNBOARD_BAD_ENTITY');
  assert.equal(setSignboardText('board', 'x').ok, false);
});

test('getSignboardText: template board ka purana textHi/textEn bhi milta hai', () => {
  const entity = board({ textHi: 'कूदकर सिक्के लो!', textEn: 'Jump for coins!' });
  assert.equal(getSignboardText(entity), 'कूदकर सिक्के लो!');
  assert.equal(getSignboardText(entity, 'en'), 'Jump for coins!');
  assert.equal(getSignboardText(null), '');
});

test('validateSignboardText: ok / khaali / non-string / truncated', () => {
  assert.deepEqual(validateSignboardText('  चलो! '), {
    ok: true, text: 'चलो!', truncated: false, cleaned: false, errors: [],
  });
  const empty = validateSignboardText('  <>  ');
  assert.equal(empty.ok, false);
  assert.equal(empty.errors[0].code, 'SIGNBOARD_EMPTY');
  assert.ok(empty.errors[0].messageHi && empty.errors[0].messageEn && empty.errors[0].messageHinglish);
  assert.equal(validateSignboardText(null).errors[0].code, 'SIGNBOARD_NOT_TEXT');
  const long = validateSignboardText('अ'.repeat(200));
  assert.equal(long.ok, true);
  assert.equal(long.truncated, true);
  assert.equal(long.text.length, 120);
});

test('board text HTML mein inert rehta hai (set ke baad bhi)', () => {
  const entity = board({});
  setSignboardText(entity, '<img src=x onerror=alert(1)>');
  const html = signboardCardHTML(createTextCard(entity), 'hi');
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('onerror=alert(1)>'));
});

test('guide sach hai: board rakhte hi text, share sheet/copy', () => {
  const guide = readFileSync(new URL('../docs/CREATOR-GUIDE.md', import.meta.url), 'utf8');
  assert.ok(guide.includes('board rakhte hi text likh sakte ho'));
  assert.ok(!guide.includes('no UI yet to write text on a new signboard'));
  assert.ok(!guide.includes('writing on a new\n  signboard'));
  assert.ok(guide.includes('share\n  wali sheet khulegi') || guide.includes('share sheet'));
});
