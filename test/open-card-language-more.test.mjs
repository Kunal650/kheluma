// Task 246 (Wave 37): khula card bhasha — kinare aur.
// Wave 36 (Task 241) ne khula card bhasha par re-render kiya;
// yahan har card type (validate/help/signboard/rule/tour/update
// banner/share-card) x bhasha jodi (hi->en, en->hinglish,
// hinglish->hi), content/state/focus bacha ya nahi, wahi bhasha
// par shunya write, band karke dobara kholna, tezi se bhasha
// badalna — fake-DOM se pin hai.
// Real phone / screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED.
// Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/app.js';
import { createOnboarding } from '../src/onboarding.js';
import { createUpdatePrompt } from '../src/pwa.js';

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ fake DOM
// Wave 36 wale fake jaisa: innerHTML ke <button> asal stub bante
// hain, har write par naye button (purane listener mar jaate hain).
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = ''; this._buttons = [];
    this.textWrites = []; this.htmlWrites = [];
    this.ownerDoc = null; this.focusCount = 0; this.isConnected = true;
  }
  get textContent() { return this._text; }
  set textContent(v) { this.textWrites.push(String(v)); this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.htmlWrites.push(String(v)); this._html = String(v);
    this.children = [];
    this._buttons = [...String(v).matchAll(/<button\b([^>]*)>/g)].map((m) => {
      const b = new El('card-button');
      b.ownerDoc = this.ownerDoc;
      const action = m[1].match(/data-action="([^"]+)"/);
      if (action) b.dataset.action = action[1];
      if (/\bdata-dismiss\b/.test(m[1])) b.attrs = { 'data-dismiss': '' };
      b.disabled = /\bdisabled\b/.test(m[1]);
      return b;
    });
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  hasAttribute(k) { return !!this.attrs && k in this.attrs; }
  removeAttribute(k) { if (this.attrs) delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  _matchButton(sel) {
    const s = sel.trim();
    if (s === '[data-dismiss]') return this._buttons.find((b) => b.hasAttribute('data-dismiss')) ?? null;
    if (s === '[data-action]') return this._buttons.find((b) => b.dataset.action) ?? null;
    const m = s.match(/^\[data-action="([^"]+)"\]$/);
    if (m) return this._buttons.find((b) => b.dataset.action === m[1]) ?? null;
    return null;
  }
  querySelector(sel) {
    for (const part of String(sel).split(',')) {
      const hit = this._matchButton(part);
      if (hit) return hit;
    }
    return null;
  }
  querySelectorAll(sel) {
    if (sel === '[data-action]') return this._buttons.filter((b) => b.dataset.action);
    if (sel === 'button') return [...this.children, ...this._buttons];
    return [];
  }
  contains(el) { return this.children.includes(el) || this._buttons.includes(el); }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {}
  focus() { this.focusCount += 1; if (this.ownerDoc) this.ownerDoc.activeElement = this; }
  select() {} scrollIntoView() {}
  click() {
    if (this.ownerDoc) this.ownerDoc.activeElement = this;
    this.fire('click', {});
  }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
  clearLogs() { this.textWrites = []; this.htmlWrites = []; }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice',
]);
// Update banner app ke andar registerServiceWorker() (global
// navigator/location) se banta hai — test mein wohi stub karo,
// boot ke baad asal global wapas rakho.
function stubUpdateGlobals() {
  const registration = {
    waiting: { postMessage() {} },
    addEventListener() {},
  };
  const saved = {
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    location: Object.getOwnPropertyDescriptor(globalThis, 'location'),
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      serviceWorker: {
        controller: {},
        addEventListener() {},
        register: async () => registration,
      },
    },
  });
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: { protocol: 'https:', hostname: 'example.test', hash: '', href: 'https://example.test/' },
  });
  return () => {
    for (const [key, desc] of Object.entries(saved)) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete globalThis[key];
    }
  };
}
function bootFake({ tour = false, update = false } = {}) {
  const els = new Map();
  const store = new Map(tour ? [] : [['kheluma-onboarding-seen-v1', 'skipped']]);
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash: '', href: 'http://x/', reload() {} }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(`tool-${tool}`); b.dataset.tool = tool; return b;
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    activeElement: null,
    getElementById(id) {
      if (!els.has(id)) {
        const el = new El(id);
        el.ownerDoc = doc;
        if (HIDDEN_AT_BOOT.has(id)) el.hidden = true;
        els.set(id, el);
      }
      return els.get(id);
    },
    createElement() { const el = new El(); el.ownerDoc = doc; return el; },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  doc.body.ownerDoc = doc;
  let rafCb = null;
  const armRaf = () => { globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; }; };
  armRaf();
  const restoreGlobals = update ? stubUpdateGlobals() : null;
  const app = boot(doc);
  let now = performance.now();
  const stepFrame = (advanceMs = 16.7) => {
    now += advanceMs;
    const cb = rafCb; rafCb = null; armRaf();
    if (cb) cb(now);
  };
  // Asal browser: bhasha select par focus hota hai jab change fire
  // hota hai. setLangKeepFocus programmatic badlaav hai (focus
  // jahan hai wahi), taaki card/banner ke andar ka focus jaancha jaaye.
  const setLang = (code) => {
    const lang = doc.getElementById('lang');
    lang.value = code;
    doc.activeElement = lang;
    lang.fire('change', {});
  };
  const setLangKeepFocus = (code) => {
    const lang = doc.getElementById('lang');
    lang.value = code;
    lang.fire('change', {});
  };
  return {
    app, doc, els, view, store, stepFrame, setLang, setLangKeepFocus,
    restoreGlobals, getEl: (id) => doc.getElementById(id),
  };
}
const walkToSignboard = ({ app, els, stepFrame }) => {
  const card = els.get('card');
  app.input.right = true;
  for (let i = 0; i < 240 && card.hidden; i += 1) stepFrame();
  app.input.right = false;
  return card;
};

// ------------------------------------------------------------ validate
test('validate card: hi->en->hinglish->hi tez chakkar, har baar ek write, wahi result', async () => {
  const { doc, els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /लेवल पूरा हो सकता है/);
  card.clearLogs();
  // Tezi se, bina ruke: har asal badlaav ek hi write.
  setLang('en'); setLang('hinglish'); setLang('hi'); setLang('en');
  assert.equal(card.htmlWrites.length, 4, `4 badlaav = 4 write: ${card.htmlWrites.length}`);
  assert.match(card.htmlWrites[0], /Level can be finished/);
  assert.match(card.htmlWrites[1], /Level poora ho sakta hai/);
  assert.match(card.htmlWrites[2], /लेवल पूरा हो सकता है/);
  assert.match(card.innerHTML, /Level can be finished/);
  assert.equal(card.hidden, false);
  assert.equal(doc.activeElement, els.get('lang'), 'focus select par hi rahe');
  card.clearLogs();
  setLang('en'); setLang('en');
  assert.deepEqual(card.htmlWrites, [], 'wahi bhasha par shunya write');
  // Band karo: focus kholne wale par; band haal mein bhasha badle
  // to card na jage; dobara kholo to usi (hinglish) bhasha mein.
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, els.get('validate'));
  card.clearLogs();
  setLang('hinglish');
  assert.equal(card.hidden, true);
  assert.deepEqual(card.htmlWrites, []);
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /Level poora ho sakta hai/, 'dobara khula card nayi bhasha mein');
});

test('validate card galtiyon ke saath: line-ginti aur result har bhasha mein wahi', async () => {
  const { app, els, setLang } = bootFake();
  await settle();
  // Goal hatao: jaanch fail ho, error line aaye.
  app.editor.game.entities = app.editor.game.entities.filter((e) => e.type !== 'goal');
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /❌/);
  const lines = (html) => (html.match(/<p>/g) ?? []).length;
  const hiLines = lines(card.innerHTML);
  assert.ok(hiLines >= 2, `error line hai: ${card.innerHTML}`);
  const hiHtml = card.innerHTML;
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.equal(lines(card.innerHTML), hiLines, 'en mein wahi line-ginti (result wahi)');
  assert.notEqual(card.innerHTML, hiHtml, 'sandesh bhasha badla');
  setLang('hinglish');
  assert.equal(lines(card.innerHTML), hiLines, 'hinglish mein wahi line-ginti');
  setLang('hi');
  assert.equal(card.innerHTML, hiHtml, 'hi par wapas bilkul wahi card (dobara jaanch nahi)');
});

// ---------------------------------------------------------------- help
test('help card: en mein khula, en->hinglish->hi->en, focus dismiss par bacha, Escape band', async () => {
  const { doc, els, setLang, setLangKeepFocus } = bootFake();
  await settle();
  setLang('en');
  const card = els.get('card');
  els.get('game').focus();
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false);
  assert.match(card.innerHTML, /Move the cursor/);
  card.querySelector('[data-dismiss]').focus();
  card.clearLogs();
  setLangKeepFocus('hinglish');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Cursor chalao/);
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'),
    'focus naye dismiss par bacha');
  setLangKeepFocus('hi');
  assert.match(card.innerHTML, /कर्सर चलाओ/);
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
  card.clearLogs();
  setLangKeepFocus('hi');
  assert.deepEqual(card.htmlWrites, [], 'wahi bhasha shunya write');
  // Tez chakkar.
  setLang('en'); setLang('hi'); setLang('hinglish');
  assert.equal(card.htmlWrites.length, 3);
  assert.match(card.innerHTML, /Cursor chalao/);
  // Escape band kare, focus kholne wale (canvas) par jaaye. Wave 56:
  // asal browser mein Escape card tak tabhi pahunchta hai jab focus
  // card ke andar ho; bahar ka focus band par yank nahi hota.
  card.querySelector('[data-dismiss]').focus();
  card.fire('keydown', { key: 'Escape', preventDefault() {} });
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, els.get('game'));
  card.clearLogs();
  setLang('en');
  assert.equal(card.hidden, true);
  assert.deepEqual(card.htmlWrites, [], 'band help bhasha par na jage');
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.match(card.innerHTML, /Move the cursor/, 'dobara khula help nayi bhasha mein');
});

// ------------------------------------------------------------ signboard
test('signboard card: hi->en->hinglish->hi (aakhri shunya write), focus bacha, dobara khula', async () => {
  const ctx = bootFake();
  const { doc, els, setLang, setLangKeepFocus } = ctx;
  await settle();
  const card = els.get('card');
  els.get('mode').click(); // play
  walkToSignboard(ctx);
  assert.equal(card.hidden, false);
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
  assert.match(card.innerHTML, />ठीक है</);
  card.querySelector('[data-action="dismiss-signboard"]').focus();
  card.clearLogs();
  setLangKeepFocus('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Jump for coins, open the door with the key/);
  assert.match(card.innerHTML, />OK</);
  assert.equal(doc.activeElement, card.querySelector('[data-action="dismiss-signboard"]'),
    'focus naye dismiss par bacha');
  // en->hinglish: board mein hinglish text nahi, Hindi text/label
  // wapas (signboard module hi/en jaanta hai — purana vyavhaar).
  setLangKeepFocus('hinglish');
  assert.equal(card.htmlWrites.length, 2);
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
  assert.match(card.innerHTML, />Theek hai</);
  // hinglish->hi: sandesh wahi, dismiss Roman->Devanagari, ek write.
  card.clearLogs();
  setLangKeepFocus('hi');
  assert.equal(card.htmlWrites.length, 1, 'dismiss badla isliye ek write');
  assert.match(card.innerHTML, />ठीक है</);
  assert.equal(doc.activeElement, card.querySelector('[data-action="dismiss-signboard"]'),
    'focus naye dismiss par bacha');
  // Tez chakkar: en, hi, en — teen write, aakhir English.
  setLang('en'); setLang('hi'); setLang('en');
  assert.equal(card.htmlWrites.length, 4);
  assert.match(card.innerHTML, /Jump for coins/);
  // Band karo, bhasha badlo (card band rahe), play dobara shuru
  // karke board tak jao: card hinglish (=Hindi board) mein khule.
  card.querySelector('[data-action="dismiss-signboard"]').click();
  assert.equal(card.hidden, true);
  card.clearLogs();
  setLang('hinglish');
  assert.equal(card.hidden, true);
  assert.deepEqual(card.htmlWrites, []);
  els.get('mode').click(); // edit
  els.get('mode').click(); // play dobara
  walkToSignboard(ctx);
  assert.equal(card.hidden, false, 'board dobara khula');
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
});

test('signboard sirf Hindi text: en mein bhi Hindi sandesh, button/aria English, lang sahi', async () => {
  const ctx = bootFake();
  const { app, els, setLang } = ctx;
  await settle();
  const board = app.editor.game.entities.find((e) => e.type === 'signboard');
  delete board.props.textEn;
  const card = els.get('card');
  els.get('mode').click();
  walkToSignboard(ctx);
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1, 'button/aria badla isliye ek write');
  assert.match(card.innerHTML, /कूदकर सिक्के लो/, 'sandesh Hindi hi (fallback)');
  assert.match(card.innerHTML, />OK</);
  assert.match(card.innerHTML, /aria-label="Signboard message"/);
  assert.match(card.innerHTML, /lang="hi"/, 'text ki bhasha sach likhi hai');
  setLang('hinglish');
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
  assert.match(card.innerHTML, />Theek hai</);
});

// ----------------------------------------------------------------- rule
test('rule card: hi->en->hinglish->hi signboard jaisa (hinglish=hi), focus bacha, dobara khula', async () => {
  const { app, doc, els, setLang, setLangKeepFocus, stepFrame } = bootFake();
  await settle();
  const card = els.get('card');
  app.editor.game.rules = [{
    id: 'r1', when: { event: 'gameStart' },
    then: { action: 'showText', textHi: 'शाबाश दोस्त!', textEn: 'Well done friend!' },
  }];
  els.get('mode').click(); // play: gameStart rule
  stepFrame();
  assert.equal(card.hidden, false);
  assert.match(card.innerHTML, /शाबाश दोस्त/);
  card.querySelector('[data-action="dismiss-signboard"]').focus();
  card.clearLogs();
  setLangKeepFocus('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Well done friend/);
  assert.match(card.innerHTML, />OK</);
  assert.equal(doc.activeElement, card.querySelector('[data-action="dismiss-signboard"]'));
  // en->hinglish: rule sandesh mein hinglish field nahi; signboard
  // aur exporter ki tarah Hindi sandesh + Hindi button (English
  // sandesh par lang="hi" jhooth hota tha).
  setLangKeepFocus('hinglish');
  assert.equal(card.htmlWrites.length, 2);
  assert.match(card.innerHTML, /शाबाश दोस्त/, 'hinglish mein Hindi sandesh');
  assert.doesNotMatch(card.innerHTML, /Well done/);
  assert.match(card.innerHTML, />Theek hai</);
  card.clearLogs();
  setLangKeepFocus('hi');
  assert.equal(card.htmlWrites.length, 1, 'hinglish->hi dismiss badla, ek write');
  assert.match(card.innerHTML, />ठीक है</);
  // Tez chakkar aur band/dobara: en mein band, hinglish mein
  // play dobara shuru to rule card Hindi sandesh se khule.
  setLang('en'); setLang('hi'); setLang('en');
  assert.equal(card.htmlWrites.length, 4);
  card.querySelector('[data-action="dismiss-signboard"]').click();
  assert.equal(card.hidden, true);
  card.clearLogs();
  setLang('hinglish');
  assert.deepEqual(card.htmlWrites, [], 'band rule card na jage');
  els.get('mode').click(); // edit
  els.get('mode').click(); // play: gameStart phir fire
  stepFrame();
  assert.equal(card.hidden, false, 'rule card dobara khula');
  assert.match(card.innerHTML, /शाबाश दोस्त/);
});

test('rule card ek-tarfa text: sirf textEn hi mein, sirf textHi en mein (fallback wahi)', async () => {
  for (const [then, shown] of [
    [{ action: 'showText', textEn: 'Only English!' }, /Only English/],
    [{ action: 'showText', textHi: 'सिर्फ़ हिंदी!' }, /सिर्फ़ हिंदी/],
  ]) {
    const { app, els, setLang, stepFrame } = bootFake();
    await settle();
    const card = els.get('card');
    app.editor.game.rules = [{ id: 'r1', when: { event: 'gameStart' }, then }];
    els.get('mode').click();
    stepFrame();
    assert.equal(card.hidden, false);
    assert.match(card.innerHTML, shown);
    for (const code of ['en', 'hinglish', 'hi']) {
      setLang(code);
      assert.equal(card.hidden, false, `${code} mein card khula rahe`);
      assert.match(card.innerHTML, shown, `${code} mein wahi sandesh (fallback)`);
    }
  }
});

// ----------------------------------------------------------------- tour
test('tour: step 2 par en->hinglish->hi tez chakkar, focus next par, aakhri step finish', async () => {
  const { doc, els, store, setLang, setLangKeepFocus } = bootFake({ tour: true });
  await settle();
  const card = els.get('card');
  assert.equal(card.hidden, false);
  card.querySelector('[data-action="next"]').click(); // step 2
  assert.match(card.innerHTML, /कदम 2 \/ 6/);
  card.querySelector('[data-action="next"]').focus();
  card.clearLogs();
  setLangKeepFocus('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Step 2 of 6/);
  assert.equal(doc.activeElement, card.querySelector('[data-action="next"]'),
    'focus naye next par bacha');
  setLangKeepFocus('hinglish');
  assert.match(card.innerHTML, /Kadam 2 \/ 6/);
  assert.match(card.innerHTML, /Taiyaar game se shuru karo/);
  setLangKeepFocus('hi');
  assert.match(card.innerHTML, /कदम 2 \/ 6/);
  card.clearLogs();
  setLangKeepFocus('hi');
  assert.deepEqual(card.htmlWrites, [], 'wahi bhasha shunya write');
  setLang('en'); setLang('hinglish'); setLang('en');
  assert.equal(card.htmlWrites.length, 3, 'tez chakkar teen write');
  assert.match(card.innerHTML, /Step 2 of 6/, 'step ab bhi 2');
  // Aakhri step tak jao (English mein), finish par focus, bhasha
  // badlo: wahi step, focus naye finish par; finish band kare.
  for (let i = 0; i < 4; i += 1) card.querySelector('[data-action="next"]').click();
  assert.match(card.innerHTML, /Step 6 of 6/);
  card.querySelector('[data-action="finish"]').focus();
  setLangKeepFocus('hinglish');
  assert.match(card.innerHTML, /Kadam 6 \/ 6/);
  assert.equal(doc.activeElement, card.querySelector('[data-action="finish"]'),
    'focus naye finish par bacha');
  card.querySelector('[data-action="finish"]').click();
  assert.equal(card.hidden, true);
  assert.equal(store.get('kheluma-onboarding-seen-v1'), 'finished');
  card.clearLogs();
  setLang('hi');
  assert.equal(card.hidden, true, 'khatm tour bhasha par na jage');
  assert.deepEqual(card.htmlWrites, []);
});

test('onboarding setLang tez chakkar: index/status/seen wahi, skip ke baad render khaali', () => {
  const seen = new Map();
  const storage = {
    getItem: (k) => seen.get(k) ?? null,
    setItem: (k, v) => seen.set(k, String(v)),
    removeItem: (k) => seen.delete(k),
  };
  const tour = createOnboarding({ storage, lang: 'hi' });
  tour.start();
  tour.next(); tour.next();
  for (const code of ['en', 'hinglish', 'hi', 'en', 'en', 'hinglish']) tour.setLang(code);
  assert.equal(tour.lang, 'hinglish');
  assert.equal(tour.index, 2, 'step nahi hila');
  assert.equal(tour.status, 'active');
  assert.match(tour.renderHTML(), /Kadam 3 \/ 6/);
  tour.skip();
  assert.equal(seen.get('kheluma-onboarding-seen-v1'), 'skipped');
  tour.setLang('en');
  assert.equal(tour.renderHTML(), '', 'skip ke baad bhasha card nahi jagati');
  assert.equal(tour.status, 'skipped');
});

// ---------------------------------------------------------- update banner
test('update banner app mein: bhasha chakkar mein wahi button node, focus bacha, band rahe', async () => {
  const ctx = bootFake({ update: true });
  const { doc, els, setLang, setLangKeepFocus, restoreGlobals } = ctx;
  try {
    await settle(80);
    const banner = els.get('update-banner');
    assert.equal(banner.hidden, false, 'update banner dikha');
    assert.equal(banner.children.length, 3, 'sandesh + 2 button');
    const [msg, nowBtn, laterBtn] = banner.children;
    assert.match(msg.textContent, /नया वर्शन/);
    assert.equal(nowBtn.textContent, 'अभी अपडेट करो');
    assert.equal(laterBtn.textContent, 'बाद में');
    // Focus "baad mein" par, programmatic bhasha badlaav.
    laterBtn.focus();
    setLangKeepFocus('en');
    assert.equal(banner.children[1], nowBtn, 'update button wahi node (dobara nahi bana)');
    assert.equal(banner.children[2], laterBtn, 'later button wahi node');
    assert.equal(doc.activeElement, laterBtn, 'focus banner button par bacha');
    assert.equal(nowBtn.textContent, 'Update now');
    assert.equal(laterBtn.textContent, 'Later');
    assert.match(msg.textContent, /new version/);
    setLangKeepFocus('hinglish');
    assert.equal(nowBtn.textContent, 'Abhi update karo');
    assert.equal(doc.activeElement, laterBtn);
    setLangKeepFocus('hi');
    assert.equal(nowBtn.textContent, 'अभी अपडेट करो');
    // Wahi bhasha: koi text write nahi.
    for (const node of banner.children) node.clearLogs();
    setLangKeepFocus('hi');
    for (const node of banner.children) {
      assert.deepEqual(node.textWrites, [], 'wahi bhasha par banner dobara nahi likha');
    }
    // Tez chakkar, aakhir English, node wahi.
    setLang('en'); setLang('hinglish'); setLang('en');
    assert.equal(nowBtn.textContent, 'Update now');
    assert.equal(banner.children[2], laterBtn);
    // Later dabao: banner band; bhasha badle to band hi rahe.
    laterBtn.click();
    assert.equal(banner.hidden, true);
    for (const node of banner.children) node.clearLogs();
    setLang('hi');
    assert.equal(banner.hidden, true, 'band banner bhasha par na khule');
    for (const node of banner.children) assert.deepEqual(node.textWrites, []);
  } finally {
    restoreGlobals();
  }
});

test('update prompt: dismiss ke baad bhasha, phir naya offer nayi bhasha mein; accepted chup', () => {
  const seen = [];
  const registration = { waiting: { postMessage() {} }, addEventListener() {} };
  const prompt = createUpdatePrompt({
    registration,
    serviceWorker: { controller: {}, addEventListener() {} },
    lang: 'hi',
    reload() {},
    onChange: (state, strings) => seen.push([state.status, strings.updateNow]),
  });
  prompt.watch();
  assert.deepEqual(seen.at(-1), ['update-available', 'अभी अपडेट करो']);
  prompt.setLang('en');
  prompt.setLang('hinglish');
  prompt.setLang('hi');
  assert.deepEqual(seen.slice(1), [
    ['update-available', 'Update now'],
    ['update-available', 'Abhi update karo'],
    ['update-available', 'अभी अपडेट करो'],
  ], 'har jodi ek notify, state wahi');
  prompt.dismiss();
  const n = seen.length;
  prompt.setLang('en'); // band haal mein bhasha yaad rahe, notify nahi
  assert.equal(seen.length, n);
  assert.equal(prompt.check(), true, 'naya offer phir aaya');
  assert.deepEqual(seen.at(-1), ['update-available', 'Update now'],
    'dobara khula banner nayi bhasha mein');
  assert.equal(prompt.accept().ok, true);
  const m = seen.length;
  prompt.setLang('hinglish');
  assert.equal(seen.length, m, 'accepted ke baad bhasha notify nahi karti');
  assert.equal(prompt.state().status, 'accepted');
});

// ------------------------------------------------------------ share-card
test('share-card panel: caption bhasha chakkar, focus bacha, band ke baad dobara khula', async () => {
  const { doc, els, getEl, setLang, setLangKeepFocus } = bootFake();
  await settle();
  // Asal canvas ki jagah fake: thumbnailCard global document se
  // canvas maangta hai; ctx ke saare method no-op.
  const ctxStub = new Proxy({}, { get: () => () => {}, set: () => true });
  const savedDoc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => ctxStub,
        toDataURL: () => 'data:image/png;base64,AAAA',
      }),
    },
  });
  const panel = getEl('share-card');
  const caption = getEl('share-card-caption');
  try {
    els.get('share').click();
    await settle(120);
    assert.equal(panel.hidden, false, 'share-card panel khula');
    assert.match(caption.textContent, /बारिश वाली गली • गली/, `caption hi: ${caption.textContent}`);
    const downloadBtn = els.get('share-card-download');
    downloadBtn.focus();
    caption.clearLogs();
    setLangKeepFocus('en');
    assert.deepEqual(caption.textWrites.length, 1, 'caption ek write');
    assert.match(caption.textContent, /बारिश वाली गली • Lane/, 'naam wahi, theme English');
    assert.equal(doc.activeElement, downloadBtn, 'focus panel button par bacha');
    assert.equal(panel.hidden, false);
    setLangKeepFocus('hinglish');
    assert.match(caption.textContent, /• Gali/, 'hinglish mein theme Hinglish label (Wave 42)');
    caption.clearLogs();
    setLangKeepFocus('hi');
    assert.deepEqual(caption.textWrites.length, 1, 'hinglish->hi caption Gali->गली, ek write');
    caption.clearLogs();
    setLangKeepFocus('hi');
    assert.deepEqual(caption.textWrites, [], 'wahi bhasha shunya write');
    // Tez chakkar.
    setLang('en'); setLang('hi'); setLang('en');
    assert.equal(caption.textWrites.length, 3);
    assert.match(caption.textContent, /• Lane/);
    // Theme badalne se panel band (hideShareCard); bhasha badle
    // to caption na likha jaaye, panel band rahe.
    const themeSel = els.get('theme-select');
    themeSel.value = 'haveli';
    themeSel.fire('change', { target: themeSel });
    assert.equal(panel.hidden, true, 'theme badlaav par panel band');
    caption.clearLogs();
    setLang('hi');
    assert.equal(panel.hidden, true);
    assert.deepEqual(caption.textWrites, [], 'band panel ka caption nahi likha');
    // Dobara share: panel nayi theme + maujooda bhasha mein khule.
    els.get('share').click();
    await settle(120);
    assert.equal(panel.hidden, false, 'panel dobara khula');
    assert.match(caption.textContent, /• हवेली/, `nayi theme Hindi caption: ${caption.textContent}`);
  } finally {
    if (savedDoc) Object.defineProperty(globalThis, 'document', savedDoc);
    else delete globalThis.document;
  }
});

// ------------------------------------------------------- card badlaav
test('khula card doosre card se badle: bhasha naye card par lage, purana na jage', async () => {
  const { doc, els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /लेवल पूरा/);
  // Help validate ki jagah le.
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.match(card.innerHTML, /कर्सर चलाओ/);
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Move the cursor/, 'help English hua');
  assert.doesNotMatch(card.innerHTML, /Level can be finished/, 'purana validate na jaga');
  // Validate help ki jagah le (English mein), phir hinglish.
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /Level can be finished/);
  setLang('hinglish');
  assert.match(card.innerHTML, /Level poora ho sakta hai/);
  assert.doesNotMatch(card.innerHTML, /Cursor chalao/);
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, els.get('validate'),
    'band karne par focus aakhri kholne wale par');
});
