// Wave 25 Task 189 tests: jeet par share prompt — ek session mein
// ek baar, "बाद में" dismiss ke baad band, hi/en/hinglish, jeet nahi
// to prompt nahi, koi prize/cash claim nahi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WIN_SHARE_LABELS,
  normalizeWinShareLang,
  winShareLabels,
  winShareText,
  createWinSharePrompt,
  offerWinSharePrompt,
  dismissWinSharePrompt,
  noteWinShareShared,
  renderWinSharePrompt,
} from '../src/win-share-prompt.js';

const won = () => ({ won: true, dead: false });

test('189 labels: teeno bhasha, Hindi default, exact jeet wala sawaal', () => {
  assert.equal(WIN_SHARE_LABELS.hi.title, '🎉 तुम जीत गए! ये गेम दोस्तों को भेजो?');
  assert.equal(WIN_SHARE_LABELS.hi.later, 'बाद में');
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['title', 'share', 'later', 'aria']) {
      assert.ok(WIN_SHARE_LABELS[lang][key]?.trim(), `${lang}.${key}`);
    }
    assert.match(WIN_SHARE_LABELS[lang].title, /🎉/);
  }
  assert.match(WIN_SHARE_LABELS.en.title, /You won!/);
  assert.match(WIN_SHARE_LABELS.hinglish.title, /Tum jeet gaye!/);
  assert.equal(normalizeWinShareLang('en'), 'en');
  assert.equal(normalizeWinShareLang('hinglish'), 'hinglish');
  for (const bad of ['hi', 'fr', '', null, undefined, 42, {}]) {
    assert.equal(normalizeWinShareLang(bad), 'hi', String(bad));
  }
  assert.equal(winShareLabels('nope'), WIN_SHARE_LABELS.hi);
});

test('189 koi prize/cash/play-and-earn claim kahin nahi', () => {
  const banned = /prize|cash|earn|paise|paisa|inaam|इनाम|पैसे|कमाओ|जीतो\s*₹|₹/i;
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const value of Object.values(WIN_SHARE_LABELS[lang])) {
      assert.doesNotMatch(value, banned, `${lang}: ${value}`);
    }
    assert.doesNotMatch(winShareText(lang, 'मेरी गली'), banned, lang);
    assert.doesNotMatch(winShareText(lang), banned, lang);
  }
});

test('189 winShareText: naam ke saath/bina, saaf naam, teeno bhasha', () => {
  assert.equal(winShareText('hi', 'बारिश वाली गली'),
    '🎉 मैंने “बारिश वाली गली” जीत लिया! तुम भी खेलो');
  assert.equal(winShareText('en', 'Rain Lane'), '🎉 I just beat “Rain Lane”! Play it too');
  assert.equal(winShareText('hinglish', 'Baarish Gali'),
    '🎉 Maine “Baarish Gali” jeet liya! Tum bhi khelo');
  assert.equal(winShareText('hi'), '🎉 मैंने ये गेम जीत लिया! तुम भी खेलो');
  assert.equal(winShareText('xx', ''), winShareText('hi'));
  assert.equal(winShareText('hi', '   '), winShareText('hi'));
  assert.equal(winShareText('hi', 42), winShareText('hi'));
  // Control chars/newline saaf, 80 cap (schema name cap jaisa).
  const messy = winShareText('hi', 'a\nb\u0000c');
  assert.doesNotMatch(messy, /[\u0000-\u001f]/);
  assert.match(messy, /a b c/);
  assert.ok(winShareText('en', 'x'.repeat(200)).length < 130);
});

test('189 jeet par ek baar: offer labels deta hai, dobara null (nag nahi)', () => {
  const state = createWinSharePrompt();
  assert.deepEqual(state, { shown: false, dismissed: false, shared: false });
  const first = offerWinSharePrompt(state, won(), 'hi');
  assert.equal(first.lang, 'hi');
  assert.equal(first.title, WIN_SHARE_LABELS.hi.title);
  assert.equal(first.share, WIN_SHARE_LABELS.hi.share);
  assert.equal(first.later, 'बाद में');
  assert.equal(state.shown, true);
  // Agle frames / dobara jeet (naya sim) — phir bhi null.
  for (let i = 0; i < 5; i++) assert.equal(offerWinSharePrompt(state, won(), 'hi'), null);
});

test('189 jeet nahi to prompt nahi (aur jeet ka mauka kharab nahi hota)', () => {
  const state = createWinSharePrompt();
  for (const sim of [
    null, undefined, {}, { won: false, dead: false }, { won: false, dead: true },
    { won: true, dead: true }, { won: 1 }, { won: 'yes' }, true, 'won', 42, [],
  ]) {
    assert.equal(offerWinSharePrompt(state, sim, 'hi'), null, JSON.stringify(sim));
  }
  assert.equal(state.shown, false, 'galat sim par shown mark nahi');
  assert.ok(offerWinSharePrompt(state, won(), 'hi'), 'asli jeet par ab bhi milega');
});

test('189 dismiss ("बाद में") ke baad band — dikhne se pehle bhi, baad bhi', () => {
  const before = createWinSharePrompt();
  assert.equal(dismissWinSharePrompt(before), true);
  assert.equal(offerWinSharePrompt(before, won(), 'hi'), null);

  const after = createWinSharePrompt();
  assert.ok(offerWinSharePrompt(after, won(), 'hi'));
  assert.equal(dismissWinSharePrompt(after), true);
  assert.equal(offerWinSharePrompt(after, won(), 'hi'), null);
});

test('189 share ke baad band; kharab state par kabhi throw nahi', () => {
  const state = createWinSharePrompt();
  assert.ok(offerWinSharePrompt(state, won(), 'en'));
  assert.equal(noteWinShareShared(state), true);
  assert.equal(offerWinSharePrompt(state, won(), 'en'), null);

  for (const bad of [null, undefined, 42, 'x', []]) {
    assert.equal(offerWinSharePrompt(bad, won(), 'hi'), null);
    assert.equal(dismissWinSharePrompt(bad), false);
    assert.equal(noteWinShareShared(bad), false);
  }
  const frozen = Object.freeze(createWinSharePrompt());
  assert.equal(offerWinSharePrompt(frozen, won(), 'hi'), null);
  assert.equal(dismissWinSharePrompt(frozen), false);
});

test('189 offer bhasha: en/hinglish labels, unknown par Hindi', () => {
  const en = offerWinSharePrompt(createWinSharePrompt(), won(), 'en');
  assert.equal(en.lang, 'en');
  assert.match(en.title, /You won!/);
  assert.equal(en.later, 'Later');
  const hg = offerWinSharePrompt(createWinSharePrompt(), won(), 'hinglish');
  assert.equal(hg.lang, 'hinglish');
  assert.equal(hg.later, 'Baad me');
  const fallback = offerWinSharePrompt(createWinSharePrompt(), won(), 'fr');
  assert.equal(fallback.lang, 'hi');
  assert.equal(fallback.title, WIN_SHARE_LABELS.hi.title);
});

// Minimal fake DOM (share-notice tests jaisa pattern).
function fakeEl(tag) {
  return {
    tag, children: [], className: '', textContent: '', hidden: false,
    attrs: {}, listeners: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    click() { this.listeners.click?.(); },
  };
}
const fakeDoc = () => ({ createElement: (tag) => fakeEl(tag) });
function fakeHost(doc) {
  const host = fakeEl('div');
  host.ownerDocument = doc;
  host.hidden = true;
  // textContent = '' par children saaf (asli DOM jaisa).
  let text = '';
  Object.defineProperty(host, 'textContent', {
    get: () => text,
    set: (v) => { text = v; if (v === '') host.children = []; },
  });
  return host;
}

test('189 render: title + do button, share click host chhupa kar onShare', () => {
  const doc = fakeDoc();
  const host = fakeHost(doc);
  host.hidden = false;
  let shared = 0; let later = 0;
  const root = renderWinSharePrompt(host, {
    lang: 'hi', onShare: () => { shared++; }, onLater: () => { later++; },
  }, doc);
  assert.equal(root.className, 'win-share-prompt');
  assert.equal(root.attrs.role, 'group');
  assert.equal(root.attrs['aria-label'], WIN_SHARE_LABELS.hi.aria);
  assert.equal(root.attrs.lang, 'hi');
  assert.equal(host.children[0], root);
  const [title, shareBtn, laterBtn] = root.children;
  assert.equal(title.textContent, WIN_SHARE_LABELS.hi.title);
  assert.equal(shareBtn.textContent, WIN_SHARE_LABELS.hi.share);
  assert.equal(shareBtn.attrs['data-action'], 'win-share');
  assert.equal(shareBtn.type, 'button');
  assert.equal(laterBtn.textContent, 'बाद में');
  assert.equal(laterBtn.attrs['data-action'], 'win-share-later');
  shareBtn.click();
  assert.equal(shared, 1);
  assert.equal(later, 0);
  assert.equal(host.hidden, true, 'share ke baad prompt band');
  assert.equal(host.children.length, 0);
});

test('189 render: "बाद में" click onLater + band; dobara render = ek hi prompt', () => {
  const doc = fakeDoc();
  const host = fakeHost(doc);
  let later = 0;
  renderWinSharePrompt(host, { lang: 'hinglish', onLater: () => { later++; } }, doc);
  const root = renderWinSharePrompt(host, { lang: 'en', onLater: () => { later++; } }, doc);
  assert.equal(host.children.length, 1, 'bhasha badal par doosra prompt nahi');
  assert.equal(root.attrs.lang, 'en');
  assert.equal(root.children[0].textContent, WIN_SHARE_LABELS.en.title);
  root.children[2].click();
  assert.equal(later, 1);
  assert.equal(host.hidden, true);
});

test('189 render kharab input par false, throw nahi', () => {
  const doc = fakeDoc();
  assert.equal(renderWinSharePrompt(null, { lang: 'hi' }, doc), false);
  assert.equal(renderWinSharePrompt({}, { lang: 'hi' }, doc), false);
  assert.equal(renderWinSharePrompt(fakeHost(doc), { lang: 'hi' }, {}), false);
  // Bina handler ke bhi render + click safe hai.
  const host = fakeHost(doc);
  const root = renderWinSharePrompt(host, {}, doc);
  assert.ok(root);
  assert.equal(root.children[0].textContent, WIN_SHARE_LABELS.hi.title);
  root.children[1].click();
  assert.equal(host.hidden, true);
});
