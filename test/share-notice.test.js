// Wave 16 Task 145 tests: share-link notice — link expire nahi hota,
// jiske paas link hai wo khel sakta hai, bheja link wapas/band nahi
// kiya ja sakta. Teeno bhasha, dono context (creator share UI +
// player landing), wahi teen tathya, bina daraye.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SHARE_NOTICES,
  SHARE_NOTICE_LANGS,
  SHARE_NOTICE_CONTEXTS,
  normalizeShareNoticeLang,
  normalizeShareNoticeContext,
  shareNotice,
  shareNoticeText,
  shareNoticeShortText,
  renderShareNotice,
} from '../src/share-notice.js';

// Har bhasha ke teen tathya, shabdon mein: [expiry nahi, link wala
// khel sakta hai, wapas/band nahi]. Full (creator+player) aur short
// dono roopon mein teeno maujood hone chahiye.
const FACTS = {
  hi: [
    /expiry.*नहीं|नहीं.*expiry/,
    /जिसके पास.*लिंक.*खेल स/,
    /वापस.*नहीं|बंद नहीं/,
  ],
  en: [
    /does not expire/,
    /anyone (who has the link|with it) can play/i,
    /cannot (be taken back|take it back)/,
  ],
  hinglish: [
    /expiry.*nahi hai/,
    /[Jj]iske paas.*link.*khel sakega/,
    /wapas.*nahi/,
  ],
};

test('145 exact notice text: creator + player + short, teeno bhasha', () => {
  assert.deepEqual([...SHARE_NOTICE_LANGS], ['hi', 'en', 'hinglish']);
  assert.deepEqual([...SHARE_NOTICE_CONTEXTS], ['creator', 'player']);
  assert.equal(
    SHARE_NOTICES.hi.creator,
    '🔗 इस लिंक की कोई expiry (समय-सीमा) नहीं है — पूरा गेम लिंक के अंदर ही है। जिसके पास ये लिंक होगा, वो गेम खेल सकेगा, और एक बार भेजा गया लिंक वापस या बंद नहीं किया जा सकता। इसलिए लिंक उन्हीं को भेजो जिन्हें तुम ये गेम खिलाना चाहते हो।'
  );
  assert.equal(
    SHARE_NOTICES.hi.player,
    '🔗 ये गेम लिंक के अंदर ही आया है और इस लिंक की कोई expiry (समय-सीमा) नहीं है। जिसके पास ये लिंक होगा, वो गेम खेल सकेगा — तुम इसे आगे भेजोगे तो वो भी खेल सकेगा, और भेजने वाला इसे वापस या बंद नहीं कर सकता।'
  );
  assert.equal(
    SHARE_NOTICES.en.creator,
    '🔗 This link does not expire — the whole game is inside the link itself. Anyone who has the link can play the game, and once you send it, the link cannot be taken back or switched off. So send it to the people you want to play your game.'
  );
  assert.equal(
    SHARE_NOTICES.en.player,
    '🔗 This game arrived inside the link itself, and the link does not expire. Anyone who has the link can play — if you pass it on, they can play too, and the sender cannot take it back or switch it off.'
  );
  assert.equal(
    SHARE_NOTICES.hinglish.creator,
    '🔗 Is link ki koi expiry (samay-seema) nahi hai — poora game link ke andar hi hai. Jiske paas ye link hoga, wo game khel sakega, aur ek baar bheja gaya link wapas ya band nahi kiya ja sakta. Isliye link unhi ko bhejo jinhe tum ye game khilana chahte ho.'
  );
  assert.equal(
    SHARE_NOTICES.hinglish.player,
    '🔗 Ye game link ke andar hi aaya hai aur is link ki koi expiry (samay-seema) nahi hai. Jiske paas ye link hoga, wo game khel sakega — tum ise aage bhejoge to wo bhi khel sakega, aur bhejne wala ise wapas ya band nahi kar sakta.'
  );
  assert.equal(
    SHARE_NOTICES.hi.short,
    '🔗 इस लिंक की expiry नहीं है — जिसके पास लिंक होगा वो खेल सकेगा, और भेजा लिंक वापस नहीं लिया जा सकता।'
  );
  assert.equal(
    SHARE_NOTICES.en.short,
    '🔗 This link does not expire — anyone with it can play, and a sent link cannot be taken back.'
  );
  assert.equal(
    SHARE_NOTICES.hinglish.short,
    '🔗 Is link ki expiry nahi hai — jiske paas link hoga wo khel sakega, aur bheja link wapas nahi liya ja sakta.'
  );
});

test('145 key facts: har bhasha, har context, short mein bhi teeno', () => {
  const hiKeys = Object.keys(SHARE_NOTICES.hi).sort();
  assert.deepEqual(hiKeys, ['creator', 'player', 'short']);
  for (const lang of SHARE_NOTICE_LANGS) {
    assert.deepEqual(Object.keys(SHARE_NOTICES[lang]).sort(), hiKeys, lang);
    for (const key of hiKeys) {
      const text = SHARE_NOTICES[lang][key];
      assert.equal(typeof text, 'string', `${lang}.${key}`);
      assert.ok(text.trim().length > 0, `${lang}.${key}`);
      for (const fact of FACTS[lang]) {
        assert.match(text, fact, `${lang}.${key} missing ${fact}: ${text}`);
      }
      // Bina daraye: koi chetaavni/dar wala shabd nahi, kamai ka
      // vaada nahi, "hamesha chalega" jaisa bada daava nahi.
      assert.ok(
        !/⚠|ख़तरा|खतरा|danger|warning|khatra|earn|kamai|कमाई|forever|hamesha chalega|हमेशा चलेगा/i.test(text),
        `${lang}.${key}: ${text}`
      );
    }
    // Creator aur player alag baat kehte hain, ek hi copy nahi.
    assert.notEqual(SHARE_NOTICES[lang].creator, SHARE_NOTICES[lang].player, lang);
    // Short sach mein chhota hai, full padhne layak lambai mein hai.
    assert.ok(SHARE_NOTICES[lang].short.length < SHARE_NOTICES[lang].creator.length, lang);
    assert.ok(SHARE_NOTICES[lang].creator.length <= 320, lang);
    assert.ok(SHARE_NOTICES[lang].player.length <= 320, lang);
  }
  // Creator ko shaant salah (unhi ko bhejo jinhe khilana hai),
  // player ko aage-bhejne ki saaf baat.
  assert.match(SHARE_NOTICES.hi.creator, /उन्हीं को भेजो जिन्हें तुम ये गेम खिलाना चाहते हो/);
  assert.match(SHARE_NOTICES.en.creator, /send it to the people you want to play/);
  assert.match(SHARE_NOTICES.hinglish.creator, /unhi ko bhejo jinhe tum ye game khilana chahte ho/);
  assert.match(SHARE_NOTICES.hi.player, /आगे भेजोगे तो वो भी खेल सकेगा/);
  assert.match(SHARE_NOTICES.en.player, /if you pass it on, they can play too/);
  assert.match(SHARE_NOTICES.hinglish.player, /aage bhejoge to wo bhi khel sakega/);
});

test('145 helpers: default creator, fallback Hindi, fresh object', () => {
  assert.equal(shareNoticeText('hi'), SHARE_NOTICES.hi.creator);
  assert.equal(shareNoticeText('en', 'player'), SHARE_NOTICES.en.player);
  assert.equal(shareNoticeText('hinglish', 'creator'), SHARE_NOTICES.hinglish.creator);
  // Unknown/missing lang -> Hindi; unknown context -> creator.
  for (const lang of [undefined, null, '', 'fr', 42, {}]) {
    assert.equal(normalizeShareNoticeLang(lang), 'hi', JSON.stringify(lang));
    assert.equal(shareNoticeText(lang, 'player'), SHARE_NOTICES.hi.player);
    assert.equal(shareNoticeShortText(lang), SHARE_NOTICES.hi.short);
  }
  for (const context of [undefined, null, '', 'admin', 42]) {
    assert.equal(normalizeShareNoticeContext(context), 'creator', JSON.stringify(context));
  }
  assert.equal(shareNoticeText('en', 'admin'), SHARE_NOTICES.en.creator);
  assert.equal(shareNoticeShortText('en'), SHARE_NOTICES.en.short);
  assert.equal(shareNoticeShortText('hinglish'), SHARE_NOTICES.hinglish.short);

  const notice = shareNotice('hinglish', 'player');
  assert.deepEqual(notice, {
    lang: 'hinglish',
    context: 'player',
    text: SHARE_NOTICES.hinglish.player,
    short: SHARE_NOTICES.hinglish.short,
  });
  // Fresh object har baar; table frozen hai, badla nahi ja sakta.
  notice.text = 'mutated';
  assert.equal(shareNotice('hinglish', 'player').text, SHARE_NOTICES.hinglish.player);
  assert.ok(Object.isFrozen(SHARE_NOTICES));
  for (const lang of SHARE_NOTICE_LANGS) {
    assert.ok(Object.isFrozen(SHARE_NOTICES[lang]), lang);
  }
});

// --- renderShareNotice: fake DOM (wave6-tour wala pattern) ----------
class FakeElement {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.className = '';
    this.dataset = {};
    this.attributes = new Map();
    this._textContent = '';
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  get firstChild() { return this.children[0] ?? null; }
  removeChild(child) {
    this.children = this.children.filter((c) => c !== child);
    return child;
  }
  set textContent(value) { this._textContent = String(value); this.children = []; }
  get textContent() { return this._textContent; }
}
class FakeDocument {
  createElement(tagName) { return new FakeElement(tagName, this); }
}

test('145 render: creator notice p.share-notice mein, textContent se', () => {
  const doc = new FakeDocument();
  const host = doc.createElement('div');
  const p = renderShareNotice(host, 'hi', 'creator', doc);
  assert.ok(p);
  assert.equal(p.tagName, 'P');
  assert.equal(p.className, 'share-notice');
  assert.equal(p.getAttribute('lang'), 'hi');
  assert.equal(p.getAttribute('data-lang'), 'hi');
  assert.equal(p.getAttribute('data-context'), 'creator');
  assert.equal(p.dataset.context, 'creator');
  assert.equal(p.textContent, SHARE_NOTICES.hi.creator);
  assert.deepEqual(host.children, [p]);
});

test('145 render: player context, bhasha badalne par replace (do nahi)', () => {
  const doc = new FakeDocument();
  const host = doc.createElement('div');
  renderShareNotice(host, 'hi', 'player', doc);
  // Bina doc: el.ownerDocument use hota hai.
  const p = renderShareNotice(host, 'hinglish', 'player');
  assert.equal(host.children.length, 1, 'replaced, not appended twice');
  assert.deepEqual(host.children, [p]);
  assert.equal(p.getAttribute('lang'), 'hi-Latn');
  assert.equal(p.getAttribute('data-lang'), 'hinglish');
  assert.equal(p.getAttribute('data-context'), 'player');
  assert.equal(p.textContent, SHARE_NOTICES.hinglish.player);
  const enP = renderShareNotice(host, 'en', 'player', doc);
  assert.equal(host.children.length, 1);
  assert.equal(enP.textContent, SHARE_NOTICES.en.player);
  // Context chhod kar doc teesri jagah: creator default.
  const creatorP = renderShareNotice(host, 'en', doc);
  assert.equal(creatorP.getAttribute('data-context'), 'creator');
  assert.equal(creatorP.textContent, SHARE_NOTICES.en.creator);
  // Galat bhasha -> Hindi notice, kabhi khaali nahi.
  const hiP = renderShareNotice(host, 'fr', 'player', doc);
  assert.equal(hiP.getAttribute('data-lang'), 'hi');
  assert.equal(hiP.textContent, SHARE_NOTICES.hi.player);
});

test('145 render: missing element/document safe hai, throw nahi', () => {
  const doc = new FakeDocument();
  assert.equal(renderShareNotice(null, 'hi', 'creator', doc), false);
  assert.equal(renderShareNotice(undefined, 'hi', 'creator', doc), false);
  assert.equal(renderShareNotice({}, 'hi', 'creator', doc), false);
  const orphan = new FakeElement('div', null); // no ownerDocument
  assert.equal(renderShareNotice(orphan, 'hi', 'creator'), false);
  assert.equal(renderShareNotice(orphan, 'hi', 'creator', {}), false);
  assert.equal(orphan.children.length, 0);
});

test('145 module: koi markup/network/code-eval surface nahi', () => {
  const source = readFileSync(new URL('../src/share-notice.js', import.meta.url), 'utf8');
  assert.ok(!/innerHTML/.test(source), 'no HTML injection surface');
  assert.ok(!/\beval\s*\(/.test(source), 'no eval call');
  assert.ok(!/\bFunction\s*\(/.test(source), 'no Function constructor');
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(source), 'no network');
});
