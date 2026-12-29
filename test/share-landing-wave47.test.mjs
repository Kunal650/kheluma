// Wave 47 Task 296: share landing gehri jaanch — kharab/galat
// hash, aadha kata link, purana v1 link, remix link, wahi link
// dobara, editor mein unsaved kaam, bhasha badal kar landing,
// bade game ka link. Asal bug mile (probe se saabit):
// 1. Boot par kharab link ka message aakhri draw() mita deta tha
//    — chupchaap demo khul jaata tha, wajah kabhi dikhti nahi thi.
// 2. Copy-paste mein chipka punctuation ('.', ')'), wrap se aaya
//    space/newline (%20/%0A), %2D/%5F aur haath se type kiya
//    'G='/'G1.' poora sahi link tod deta tha; bare '#g' chupchaap
//    edit khol deta tha.
// 3. Save fail (50-game limit/quota) par unsaved kaam hote hue
//    share link khul jaata tha, phir remix draft overwrite karke
//    woh kaam hamesha ke liye mita deta tha — bina koi chetaavni.
// Fix: payload safai (alphabet ke bahar ke akshar hi), boot
// message pendingStatus mein, unsaved-fail par link rok kar card,
// save chalte hue landing faisla save ke baad.
// Sach: real phone/screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { encodeShareLink, decodeShareHash, remixCopy } from '../src/share.js';
import { parseLandingHash, landingRemix } from '../src/landing.js';
import { DRAFT_STORAGE_KEY } from '../src/draft-recovery.js';

const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const shareSrc = readFileSync(new URL('../src/share.js', import.meta.url), 'utf8');
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 8) => { for (let i = 0; i < n; i++) await tick(); };

const HIDDEN = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'share-card-manual',
]);
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this._html = ''; this.width = 1024; this.height = 448;
    this.disabled = false; this._dismiss = null;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this._html = v;
    this.children = [...String(v).matchAll(/data-touch="(\w+)"/g)]
      .map((m) => { const b = new El(); b.dataset.touch = m[1]; return b; });
    this._dismiss = String(v).includes('data-dismiss') ? new El('dismiss') : null;
  }
  get firstChild() { return this.children[0] ?? null; }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    return c;
  }
  replaceChildren(...c) { this.children = [...c]; }
  get options() {
    return [...this._html.matchAll(/<option value="([^"]*)"/g)]
      .map((m) => ({ value: m[1] }));
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  removeAttribute() {}
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children ?? []) {
        if (sel === '[data-touch]' && c.dataset.touch) out.push(c);
        if (sel === '[data-action="template-listen"]'
            && c.dataset.action === 'template-listen') out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector() { return this._dismiss; }
  contains() { return false; }
  scrollIntoView() {}
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} select() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake({ hash = '', seed = {} } = {}) {
  const els = new Map();
  const m = new Map(Object.entries({
    'kheluma-onboarding-seen-v1': 'skipped', ...seed,
  }));
  const storage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash, href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    activeElement: null,
    getElementById(id) {
      if (!els.has(id)) {
        const e = new El(id);
        if (HIDDEN.has(id)) e.hidden = true;
        els.set(id, e);
      }
      return els.get(id);
    },
    createElement() { return new El(); },
    querySelectorAll: () => [], querySelector: () => null,
  });
  doc.getElementById('rule-when').value = 'coinCollected';
  doc.getElementById('rule-then').value = 'openDoor';
  let rafCb = null;
  globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
  const app = boot(doc);
  let now = performance.now();
  const step = () => {
    now += 16.7;
    const cb = rafCb; rafCb = null;
    globalThis.requestAnimationFrame = (c) => { rafCb = c; return 1; };
    cb?.(now);
  };
  return { app, els, doc, view, step, get: (id) => doc.getElementById(id) };
}
function makeGame(name, w = 28, h = 8) {
  const solid = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) solid[(h - 1) * w + x] = 1;
  return {
    version: 1, name, tileSize: 32, width: w, height: h,
    layers: {
      background: new Array(w * h).fill(0), solid,
      foreground: new Array(w * h).fill(0),
    },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: h - 2 },
      { id: 'goal-1', type: 'goal', x: w - 2, y: h - 2 },
    ],
    settings: { lives: 3, timeLimitSec: 90, theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.6 },
    rules: [],
  };
}
const shareHash = (game) => new URL(encodeShareLink(game, 'http://x/').url).hash;
async function setLang(els, lang) {
  els.get('lang').value = lang;
  els.get('lang').fire('change', {});
  await ticks(12);
}
const dumpText = (el) => [el.textContent, ...(el.children ?? []).map(dumpText)].join('|');
function paint(els, tx, ty) {
  const canvas = els.get('game');
  canvas.fire('pointerdown', {
    pointerId: 1, clientX: (tx + 0.5) * 32, clientY: (ty + 0.5) * 32,
    preventDefault() {},
  });
  canvas.fire('pointerup', { pointerId: 1 });
}

test('bug: copy-paste mein bigda sahi link phir bhi khule', () => {
  const hash = shareHash(makeGame('Copy Wala'));
  const mangled = [
    hash + '.', hash + ')', hash + ',', hash + '...', hash + '।'.replace('।', '…'),
    hash.slice(0, 60) + '\n' + hash.slice(60),
    hash.slice(0, 60) + ' ' + hash.slice(60),
    hash.slice(0, 60) + '%20' + hash.slice(60),
    hash.slice(0, 60) + '%0A' + hash.slice(60),
    hash.replace(/-/g, '%2D').replace(/_/g, '%5F'),
    '#G=' + hash.slice(3),
    '#g=G1.' + hash.slice(6),
    '#LANG=en&' + hash.slice(1),
  ];
  for (const h of mangled) {
    const p = parseLandingHash(h, { lang: 'hi' });
    assert.equal(p.mode, 'play', h.slice(0, 40));
    assert.equal(p.game.name, 'Copy Wala', h.slice(0, 40));
  }
  // Task 302 mein badla: ';'/'?' ke baad ka param hissa game
  // ka hissa nahi banta, '&utm=' ki tarah alag ho jaata hai —
  // payload CRC se jaancha jaata hai, isliye khulna surakshit.
  for (const h of [hash + ';lang=en', hash + '?x=1']) {
    assert.equal(parseLandingHash(h, { lang: 'hi' }).mode, 'play', h.slice(-12));
  }
});

test('kata/badla link kabhi na khule, share-jaisa khaali hash bole', () => {
  const hash = shareHash(makeGame('Kata Wala'));
  for (let i = 10; i < hash.length; i++) {
    assert.equal(decodeShareHash(hash.slice(0, i)).ok, false, `kata ${i}`);
  }
  for (let i = 6; i < hash.length; i += 7) {
    const f = hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
    assert.equal(decodeShareHash(f).ok, false, `badla ${i}`);
  }
  assert.equal(decodeShareHash(hash + 'A').ok, false, 'appended akshar');
  const bare = parseLandingHash('#g', { lang: 'hi' });
  assert.equal(bare.mode, 'invalid', 'bare #g chupchaap edit na khole');
  assert.equal(bare.errors[0].code, 'SHARE_EMPTY');
  assert.equal(parseLandingHash('#g=', { lang: 'hi' }).mode, 'invalid');
  // Task 312 pin badla: wahi game do baar ho to ek hi game
  // CRC se sabit hai, woh khulta hai; do alag sahi game hon
  // to duplicate wajah (Wave 50 test mein pin hai).
  assert.equal(parseLandingHash(hash + '&' + hash.slice(1), { lang: 'hi' }).mode,
    'play', 'wahi game do baar khule');
  // mode=edit maangne par bhi shared game play-first hi khulta hai.
  const forced = parseLandingHash(hash + '&mode=edit', { lang: 'hi' });
  assert.equal(forced.mode, 'play');
  assert.equal(forced.requestedMode, 'edit');
  assert.equal(parseLandingHash(hash + '&utm_source=whatsapp', { lang: 'hi' }).mode,
    'play', 'extra param link na tode');
});

/** Hand-craft a frame around raw payload bytes (legacy v1 tests). */
function craftFrame(version, method, original, payload) {
  const header = [0x4b, version, method];
  let v = original.length;
  do {
    let b = v & 0x7f;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    header.push(b);
  } while (v > 0);
  let crc = -1;
  for (const byte of original) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  crc = (crc ^ -1) >>> 0;
  header.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  const frame = Buffer.concat([Buffer.from(header), Buffer.from(payload)]);
  return '#g=g1.' + frame.toString('base64url');
}

test('purana v1 link aur remix link landing par play mein khulein', async () => {
  const game = makeGame('Purana V1');
  const jsonBytes = new TextEncoder().encode(JSON.stringify(game));
  const v1Raw = craftFrame(1, 0, jsonBytes, jsonBytes);
  const lzPayload = [];
  for (let i = 0; i < jsonBytes.length; i += 8) {
    const chunk = jsonBytes.slice(i, i + 8);
    lzPayload.push((1 << chunk.length) - 1, ...chunk);
  }
  for (const h of [v1Raw, craftFrame(1, 1, jsonBytes, lzPayload)]) {
    const p = parseLandingHash(h, { lang: 'hi' });
    assert.equal(p.mode, 'play', 'v1 link landing');
    assert.equal(p.game.name, 'Purana V1');
  }
  const { app, get } = bootFake({ hash: v1Raw });
  await ticks(12);
  assert.equal(app.session.mode, 'play', 'v1 boot seedha play');
  assert.equal(get('remix').hidden, false);

  // Remix ka share link: naam suffix samet khule, phir remix ho sake.
  const remix = remixCopy(makeGame('Asli'), { lang: 'hi' });
  const p2 = parseLandingHash(shareHash(remix), { lang: 'hi' });
  assert.equal(p2.mode, 'play');
  assert.match(p2.game.name, /रीमिक्स/);
  const again = landingRemix(p2, { lang: 'en' });
  assert.equal(again.ok, true);
  assert.match(again.game.name, /Remix/);
  assert.notEqual(again.game.id, remix.id, 'remix ki nayi pehchan');
});

test('bug: boot par kharab link ki wajah dikhe, demo chupchaap na khule', async () => {
  const { app, els, get } = bootFake({ hash: '#g=g1.kharab-payload' });
  await ticks(12);
  assert.equal(app.session.mode, 'edit');
  assert.match(els.get('status').textContent, /लिंक अधूरा या खराब/,
    'boot message draw se na mite');
  assert.equal(get('card').hidden, true, 'edit mein status hi kaafi hai');
  // Hashchange par bhi edit mein wahi message.
  const two = bootFake();
  await ticks(12);
  two.view.location.hash = '#g=g1.kharab';
  two.view.fire('hashchange', {});
  await ticks();
  assert.match(two.els.get('status').textContent, /लिंक अधूरा या खराब/);
  assert.notEqual(two.app.editor.game.name, undefined);
});

test('unsaved kaam: save chalte hue share link aaye to kaam bacha rahe', async () => {
  const { app, els, view } = bootFake();
  await ticks(12);
  paint(els, 5, 5); // demo par paint, autosave abhi chal raha hai
  view.location.hash = shareHash(makeGame('Dost Ka Game'));
  view.fire('hashchange', {}); // save settle hone se pehle
  await ticks(20);
  assert.equal(app.editor.game.name, 'Dost Ka Game', 'link khula');
  assert.equal(app.session.mode, 'play');
  const list = await app.store.listProjects();
  const mine = list.find((p) => p.name === 'बारिश वाली गली');
  assert.ok(mine, 'purana kaam project list mein bacha');
  const saved = await app.store.loadProject(mine.id);
  assert.equal(saved.layers.solid[5 * saved.width + 5], 1, 'paint bacha');
});

test('bug: save fail par unsaved kaam ho to share link ruke, kaam na gume', async () => {
  const { app, els, view, get } = bootFake();
  await ticks(12);
  for (let i = 0; i < 50; i++) await app.store.saveProject(makeGame('Purana ' + i));
  paint(els, 5, 5);
  await ticks(12);
  assert.match(get('save-status').textContent, /सीमा पूरी/, 'save fail dikha');
  view.location.hash = shareHash(makeGame('Dost Ka'));
  view.fire('hashchange', {});
  await ticks(12);
  assert.equal(app.editor.game.name, 'बारिश वाली गली', 'editor ka kaam waisa hi');
  assert.equal(app.session.mode, 'edit');
  assert.equal(get('remix').hidden, true, 'shared game khula hi nahi');
  assert.equal(get('card').hidden, false, 'rokne ki wajah card se');
  assert.match(get('card').innerHTML, /सेव नहीं हो पाया/);
  const draft = JSON.parse(view.localStorage.getItem(DRAFT_STORAGE_KEY));
  assert.equal(draft.game.name, 'बारिश वाली गली', 'draft bhi bacha');
  assert.equal(draft.game.layers.solid[5 * draft.game.width + 5], 1);
  await setLang(els, 'en');
  assert.match(get('card').innerHTML, /could not be saved/,
    'card bhasha badalne par nayi bhasha bole');
  get('card').querySelector().click();
  assert.equal(get('card').hidden, true, 'card band ho');
  assert.equal(app.editor.game.name, 'बारिश वाली गली', 'kaam ab bhi yahin');
});

test('wahi link dobara: fresh shared khule, edited copy list mein bache', async () => {
  const h = shareHash(makeGame('Shared Dobara'));
  const { app, els, view } = bootFake({ hash: h });
  await ticks(12);
  assert.equal(app.session.mode, 'play');
  els.get('mode').click(); // edit
  paint(els, 3, 3);
  await ticks(12);
  view.location.hash = '#game';
  view.fire('hashchange', {});
  await ticks();
  assert.equal(app.session.mode, 'edit', 'bina payload hash no-op');
  view.location.hash = h;
  view.fire('hashchange', {});
  await ticks(12);
  assert.equal(app.session.mode, 'play', 'wahi link phir play mein');
  assert.equal(app.editor.game.layers.solid[3 * app.editor.game.width + 3], 0,
    'fresh shared copy, purana edit uspar nahi');
  const list = await app.store.listProjects();
  assert.ok(list.some((p) => p.name === 'Shared Dobara'),
    'edited copy project list mein bachi');
});

test('bhasha badal kar landing: notice/remix nayi bhasha, play bacha', async () => {
  const { app, els, get } = bootFake({ hash: shareHash(makeGame('Shared Lang')) });
  await ticks(12);
  assert.match(dumpText(get('landing-share-notice')), /ये गेम लिंक के अंदर/);
  assert.match(get('remix').textContent, /अपना वर्शन बनाओ/);
  await setLang(els, 'en');
  assert.equal(app.session.mode, 'play', 'bhasha play na tode');
  assert.match(dumpText(get('landing-share-notice')), /This game arrived inside the link/);
  assert.equal(get('landing-share-notice').children.length, 1,
    'notice dohra na ho');
  assert.match(get('remix').textContent, /Remix/);
  assert.equal(get('remix').hidden, false);
  await setLang(els, 'hinglish');
  assert.match(dumpText(get('landing-share-notice')), /Ye game link ke andar/);
  get('remix').click();
  await ticks(12);
  assert.equal(app.session.mode, 'edit', 'remix edit mein laaye');
  assert.match(app.editor.game.name, /Shared Lang/);
});

test('bade game ka link: warning ke saath bane, landing play mein khule', async () => {
  const big = makeGame('Bada Game', 256, 256);
  let seed = 7;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return (seed >>> 0) % 4;
  };
  for (const l of ['background', 'solid', 'foreground']) {
    big.layers[l] = big.layers[l].map(() => rand());
  }
  for (let i = 0; i < 500; i++) {
    big.entities.push({ id: 'coin-' + i, type: 'coin', x: i % 256, y: 200 + (i % 50) });
  }
  const link = encodeShareLink(big, 'http://x/');
  assert.equal(link.ok, true);
  assert.ok(link.hash.length > 8000, `bada hash ${link.hash.length}`);
  assert.equal(link.warning.level, 'long', 'lamba link warning bole');
  const p = parseLandingHash(link.hash, { lang: 'hi' });
  assert.equal(p.mode, 'play', 'bada link landing khule');
  assert.equal(p.game.width, 256);
  assert.equal(p.game.entities.length, big.entities.length);
  const { app, els } = bootFake({ hash: link.hash });
  await ticks(12);
  assert.equal(app.editor.game.name, 'Bada Game');
  assert.equal(app.session.mode, 'play', 'bada game seedha play');
  assert.match(els.get('status').textContent, /⏱/, 'HUD naye game ka');
});

test('draft banner baaki ho to share boot + remix draft na mitaaye', async () => {
  const seed = {
    [DRAFT_STORAGE_KEY]: JSON.stringify(
      { game: makeGame('Draft Purana'), savedAt: 1, projectId: null }),
    'kheluma-session-flag-v1': JSON.stringify(
      { state: 'open', sessionId: 'purana', startedAt: 1, heartbeatAt: 1, endedAt: null }),
  };
  const { app, view, get } = bootFake({ hash: shareHash(makeGame('Shared Draft')), seed });
  await ticks(12);
  assert.equal(app.editor.game.name, 'Shared Draft');
  assert.equal(app.session.mode, 'play');
  assert.equal(get('draft-banner').hidden, false, 'draft chunav baaki dikhe');
  get('remix').click();
  await ticks(12);
  assert.match(app.editor.game.name, /Shared Draft/);
  const draft = JSON.parse(view.localStorage.getItem(DRAFT_STORAGE_KEY));
  assert.equal(draft.game.name, 'Draft Purana', 'crash draft overwrite nahi hua');
  assert.equal(get('draft-banner').hidden, false, 'chunav ab bhi baaki');
});

test('source pin: safai, boot message, unsaved rok', () => {
  assert.match(shareSrc, /function cleanPayload\(payload\)/);
  assert.match(shareSrc, /function normalizeSharePaste\(input\)/); // Task 302
  assert.match(appSrc, /pendingStatus = pendingStatus \? `\$\{pendingStatus\} \$\{msg\}` : msg;/);
  assert.match(appSrc, /if \(autosaver\.lastError\) \{/);
  assert.match(appSrc, /if \(autosaveInFlight > 0\) \{/);
});
