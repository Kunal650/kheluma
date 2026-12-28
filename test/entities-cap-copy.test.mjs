// Wave 33 Task 226: entities cap (MAX_ENTITIES=2000, Wave 32
// Task 224) ki Hindi/en/hinglish copy jaanch.
// Mile bug (FIXED, neeche pin):
//   A. Keyboard raaste par cap ki wajah kabhi dikhti hi nahi thi:
//      draw() ke baad announcement status overwrite kar deta tha,
//      aur announcement hamesha "सिक्का रखा" kehta tha — place
//      mana hone par bhi jhootha "रखा" status/aria-live mein
//      jaata tha (probe: cap par coin Shift+Enter =
//      "सिक्का रखा, कॉलम 1, पंक्ति 1").
//   B. Copy mein seema ka number hi nahi tha ("बहुत ज़्यादा
//      चीज़ें...") — creator ko pata nahi chalta tha seema kitni
//      hai. Ab teeno bhasha mein 2000 likha hai, aur number
//      schema MAX_ENTITIES se bandha pin hai.
// Real phone / asal screen-reader UNTESTED — fake-DOM boot sim +
// index.html ka static aria-live check hai (doc:
// docs/ENTITIES-CAP-COPY-WAVE33.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEditor, placeEntity, removeEntity } from '../src/editor.js';
import { createEmptyGame, validateGame, MAX_ENTITIES } from '../src/schema.js';
import { ERROR_MESSAGES, formatErrors } from '../src/error-messages.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';
import { boot } from '../src/app.js';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI = /[\u0900-\u097F]/;
const capText = (lang) => formatErrors([{ code: 'TOO_MANY_ENTITIES' }], lang);

// ------------------------------------------------------------- copy
test('copy teeno bhasha mein: seema number = MAX_ENTITIES, action saaf', () => {
  assert.equal(MAX_ENTITIES, 2000, 'cap value pin (badle to copy bhi badlo)');
  const action = { hi: /हटाओ/, en: /remove/i, hinglish: /hatao/ };
  const what = { hi: /चीज़ें/, en: /things/, hinglish: /cheezein/ };
  for (const lang of LANGS) {
    const text = ERROR_MESSAGES.TOO_MANY_ENTITIES[lang];
    assert.ok(text.includes(String(MAX_ENTITIES)),
      `${lang} copy mein seema number: ${text}`);
    // Koi doosra number galti se na ghusa ho (galat seema na dikhe).
    assert.deepEqual(text.match(/\d+/g), [String(MAX_ENTITIES)],
      `${lang} copy mein sirf seema number: ${text}`);
    assert.match(text, action[lang], `${lang} action (kya karein): ${text}`);
    assert.match(text, what[lang], `${lang} kya hatayein: ${text}`);
    assert.equal(capText(lang), `⚠️ ${text}`, `${lang} status line roop`);
  }
  assert.match(ERROR_MESSAGES.TOO_MANY_ENTITIES.hi, DEVANAGARI, 'hi Devanagari');
  for (const lang of ['en', 'hinglish']) {
    assert.doesNotMatch(ERROR_MESSAGES.TOO_MANY_ENTITIES[lang], DEVANAGARI,
      `${lang} mein Devanagari nahi`);
  }
  // en aur hinglish ek doosre ki copy nahi, hi bhi alag.
  const texts = LANGS.map((l) => ERROR_MESSAGES.TOO_MANY_ENTITIES[l]);
  assert.equal(new Set(texts).size, 3, 'teeno copy alag');
});

test('validator aur error-messages ki cap copy ek jaisi (drift nahi)', () => {
  assert.deepEqual(VALIDATOR_MESSAGES.TOO_MANY_ENTITIES,
    ERROR_MESSAGES.TOO_MANY_ENTITIES);
});

// --------------------------------------------------- kinare 1999/2000/2001
// Seed seedha array mein: cap tak asal place ka saboot
// editor-memory-leak test mein hai; yahan kinare ka behaviour +
// copy ke saath mel jaanchna hai.
function seeded(n) {
  const ed = createEditor(createEmptyGame({ name: 'cap-copy', width: 48, height: 16 }));
  let i = 0;
  while (ed.game.entities.length < n) {
    ed.game.entities.push({ id: `coin-seed${i}`, type: 'coin', x: i % 48, y: ((i / 48) | 0) % 16 });
    i++;
  }
  return ed;
}
const tooMany = (ed) =>
  validateGame(ed.game).errors.some((e) => e.code === 'TOO_MANY_ENTITIES');

test('kinara 1999: aakhri jagah bhar jaati hai, phir cap', () => {
  const ed = seeded(MAX_ENTITIES - 1);
  assert.ok(placeEntity(ed, 'coin', 1, 1), '1999 par place chale');
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
  assert.equal(tooMany(ed), false, '2000 par game valid');
  assert.equal(placeEntity(ed, 'coin', 2, 2), null, '2000 ke baad mana');
  assert.equal(ed.game.entities.length, MAX_ENTITIES, 'mana place se count wahi');
});

test('kinara 2000: naya coin mana, start badalna chale, hatao to jagah bane', () => {
  const ed = seeded(MAX_ENTITIES);
  const undoBefore = ed.undoStack.length;
  assert.equal(placeEntity(ed, 'coin', 1, 1), null);
  assert.equal(ed.undoStack.length, undoBefore, 'mana place undo history nahi badhata');
  assert.equal(tooMany(ed), false);
  // Start net-count nahi badhata: cap par bhi purane ki jagah aaye.
  assert.ok(placeEntity(ed, 'start', 5, 5), 'cap par start badalna chale');
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
  assert.equal(ed.game.entities.filter((e) => e.type === 'start').length, 1);
  // Copy jo action kehti hai wahi kaam kare: ek hatao, phir rakho.
  const coin = ed.game.entities.find((e) => e.type === 'coin');
  assert.equal(removeEntity(ed, coin.id), true);
  assert.ok(placeEntity(ed, 'coin', 2, 2), 'ek hatane ke baad place phir chale');
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
});

test('kinara 2001: validate fail, coin/start dono mana jab tak ghatao nahi', () => {
  const ed = seeded(MAX_ENTITIES + 1);
  assert.equal(tooMany(ed), true, '2001 par TOO_MANY_ENTITIES');
  assert.equal(placeEntity(ed, 'coin', 1, 1), null);
  // Start badalne se kul 2001 hi rahega (ab bhi invalid), isliye mana.
  assert.equal(placeEntity(ed, 'start', 5, 5), null);
  assert.equal(ed.game.entities.length, MAX_ENTITIES + 1);
  // Do hatao -> 1999, start bhi chale aur validate saaf.
  for (const coin of ed.game.entities.filter((e) => e.type === 'coin').slice(0, 2)) {
    assert.equal(removeEntity(ed, coin.id), true);
  }
  assert.equal(ed.game.entities.length, MAX_ENTITIES - 1);
  assert.ok(placeEntity(ed, 'start', 5, 5));
  assert.equal(tooMany(ed), false);
});

// ------------------------------------------------------- boot sim
class CountingEl {
  constructor() { this.listeners = {}; this.hidden = true; this.dataset = {}; }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? [];
    const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute() {}
  focus() {}
}
class El extends CountingEl {
  constructor(id = '') {
    super();
    this.id = id; this.children = []; this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.width = 1024; this.height = 448;
    this.hidden = false; this.value = ''; this.textContent = ''; this.innerHTML = '';
  }
  setAttribute() {} getAttribute() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake(lang = 'hi') {
  const els = new Map();
  const store = new Map([['kheluma-lang', lang]]);
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(); b.dataset.tool = tool; return b;
  });
  const view = new CountingEl();
  Object.assign(view, {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => false,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0,
  });
  const doc = new CountingEl();
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    getElementById(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement() { return new El(); },
    querySelectorAll(sel) { return sel === '[data-tool]' ? toolBtns : []; },
    querySelector() { return null; },
  });
  const app = boot(doc);
  return { app, els, toolBtns };
}
const settle = () => new Promise((r) => setTimeout(r, 30));
function fillTo(app, n) {
  let i = 0;
  while (app.editor.game.entities.length < n) {
    app.editor.game.entities.push({ id: `coin-fill${i}`, type: 'coin', x: i % 30, y: ((i / 30) | 0) % 14 });
    i++;
  }
}
async function withBoot(lang, fn) {
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    const ctx = bootFake(lang);
    await settle();
    await fn(ctx);
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
const tapEntity = (els, x = 48, y = 48) => {
  const canvas = els.get('game');
  canvas.fire('pointerdown', { pointerId: 1, clientX: x, clientY: y, preventDefault() {} });
  canvas.fire('pointerup', { pointerId: 1, clientX: x, clientY: y, preventDefault() {} });
};

test('pointer cap: teeno bhasha mein status wahi copy, count wahi', async () => {
  for (const lang of LANGS) {
    await withBoot(lang, async ({ app, els, toolBtns }) => {
      fillTo(app, MAX_ENTITIES);
      toolBtns.find((b) => b.dataset.tool === 'entity').click();
      tapEntity(els);
      assert.equal(els.get('status').textContent, capText(lang),
        `${lang} pointer cap status`);
      assert.equal(app.editor.game.entities.length, MAX_ENTITIES);
      // Dobara tap: wahi wajah phir status mein (gayab nahi hoti).
      tapEntity(els, 80, 48);
      assert.equal(els.get('status').textContent, capText(lang),
        `${lang} dobara tap par bhi cap wajah`);
      assert.equal(app.editor.game.entities.length, MAX_ENTITIES);
    });
  }
});

test('pointer kinara: 1999 par aakhri place safal (cap copy nahi), agla mana', async () => {
  await withBoot('hi', async ({ app, els, toolBtns }) => {
    fillTo(app, MAX_ENTITIES - 1);
    toolBtns.find((b) => b.dataset.tool === 'entity').click();
    tapEntity(els);
    assert.equal(app.editor.game.entities.length, MAX_ENTITIES, 'aakhri jagah bhari');
    assert.notEqual(els.get('status').textContent, capText('hi'),
      'safal place par cap copy nahi');
    tapEntity(els, 80, 48);
    assert.equal(els.get('status').textContent, capText('hi'), 'agla place mana + wajah');
    assert.equal(app.editor.game.entities.length, MAX_ENTITIES);
  });
});

test('FIXED A: keyboard cap par wajah status mein, jhootha "रखा" nahi', async () => {
  for (const lang of LANGS) {
    await withBoot(lang, async ({ app, els }) => {
      fillTo(app, MAX_ENTITIES);
      const canvas = els.get('game');
      // } se coin chuno (default start cap par badal sakta hai).
      canvas.fire('keydown', { key: '}', shiftKey: true, preventDefault() {} });
      canvas.fire('keydown', { key: 'Enter', shiftKey: true, preventDefault() {} });
      assert.equal(els.get('status').textContent, capText(lang),
        `${lang} keyboard cap status wajah hi ho`);
      assert.doesNotMatch(els.get('status').textContent, /रखा|Placed|rakha/,
        `${lang} mana place par "rakha" announcement nahi`);
      assert.equal(app.editor.game.entities.length, MAX_ENTITIES);
    });
  }
});

test('keyboard kinara: cap par start badalna safal, 2001 par start bhi mana + wajah', async () => {
  await withBoot('hi', async ({ app, els }) => {
    fillTo(app, MAX_ENTITIES);
    const canvas = els.get('game');
    // Default chuni cheez start hai: cap par badalna asal mein hota
    // hai, isliye "रखा" announcement yahan sach hai.
    canvas.fire('keydown', { key: 'Enter', shiftKey: true, preventDefault() {} });
    assert.match(els.get('status').textContent, /शुरुआत रखा/);
    assert.equal(app.editor.game.entities.length, MAX_ENTITIES);
    assert.equal(app.editor.game.entities.filter((e) => e.type === 'start').length, 1);
    // 2001 par start bhi mana: wajah dikhe, "रखा" nahi.
    fillTo(app, MAX_ENTITIES + 1);
    canvas.fire('keydown', { key: 'Enter', shiftKey: true, preventDefault() {} });
    assert.equal(els.get('status').textContent, capText('hi'));
    assert.equal(app.editor.game.entities.length, MAX_ENTITIES + 1);
  });
});

test('status live region: #status role=status aria-live=polite (SR announcement raasta)', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /<p id="status" role="status" aria-live="polite"><\/p>/,
    'cap copy jis element mein jaati hai woh live region hai');
});
