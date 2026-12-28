// Wave 28 Task 203: editor touch dobara jaanch.
// Fake-DOM boot se asal app.js pointer handler chalta hai (probe pehle,
// fix baad mein). Miley asal bug (sab probe se confirm, ab FIXED):
//  A. Teesri ungli canvas par paint kar deti thi (pointers.size 3
//     paint wale raaste par gir jaata tha).
//  B. Tez paint-drag mein beech ke tile chhoot jaate the
//     (row "10000001") — sirf event wala tile rangta tha.
//  C. Canvas ke bahar release par pointer map mein atka rehta tha;
//     agli tap galat pinch ban kar kha jaati thi (paint nahi hota tha).
//  D. Erase-drag entity nahi hatata tha (tap hatata tha, drag nahi).
//  E. Boot crash: teen jagah `const el = el(id)` TDZ — applyLang/
//     syncZoomLabels chalte hi ReferenceError, editor khulta hi nahi.
//  F. Tap target: verify checkbox label ~24px, inline link ~21px.
// Real phone / asal ungli UNTESTED — ye code + fake-DOM sim hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { tileLine } from '../src/editor.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
globalThis.requestAnimationFrame = () => 0; // frame loop sim mein band

class El extends EventTarget {
  constructor(id = '') {
    super();
    this.id = id; this.children = []; this.dataset = {}; this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.listeners = {}; this.width = 1024; this.height = 448;
    this.hidden = false; this.value = ''; this.textContent = ''; this.innerHTML = '';
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener() {}
  setAttribute() {} getAttribute() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of this.listeners[t] ?? []) f(ev); }
}

/** Fake DOM par asal boot; canvas pointer helper tile coords mein. */
function bootFake() {
  const els = new Map();
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(); b.dataset.tool = tool; return b;
  });
  const view = Object.assign(new EventTarget(), {
    listeners: {},
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => false,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
  });
  const doc = {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    getElementById(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement() { return new El(); },
    querySelectorAll(sel) { return sel === '[data-tool]' ? toolBtns : []; },
    querySelector() { return null; }, addEventListener() {},
  };
  const app = boot(doc);
  const canvas = els.get('game');
  const ev = (id, x, y) => ({
    pointerId: id, clientX: x * 32 + 16, clientY: y * 32 + 16, preventDefault() {},
  });
  return {
    app, els, view,
    down: (id, x, y) => canvas.fire('pointerdown', ev(id, x, y)),
    move: (id, x, y) => canvas.fire('pointermove', ev(id, x, y)),
    up: (id, x, y) => canvas.fire('pointerup', ev(id, x, y)),
    cancel: (id, x, y) => canvas.fire('pointercancel', ev(id, x, y)),
    viewFire: (t, id = 1) => { for (const f of view.listeners[t] ?? []) f(ev(id, 0, 0)); },
    tool: (name) => toolBtns.find((b) => b.dataset.tool === name).click(),
    tile: (x, y) => app.editor.game.layers.solid[y * app.editor.game.width + x],
    entityAt: (x, y) => app.editor.game.entities.find((e) => e.x === x && e.y === y),
  };
}

// ------------------------------------------------------------------ E
test('FIXED E: boot crash nahi — TDZ `const el = el(id)` gaya, labels lage', () => {
  assert.doesNotMatch(read('src/app.js'), /const el = el\(/,
    'TDZ pattern wapas aaya to editor boot par girega');
  const h = bootFake(); // pehle yahin ReferenceError aata tha
  assert.ok(h.els.get('zoom-in').textContent.length > 0, 'syncZoomLabels chala');
  assert.ok(h.els.get('landing-title').textContent.length > 0, 'applyLang chala');
});

// ------------------------------------------------------------------ A
test('FIXED A: teesri ungli paint nahi karti; 3->2 pinch, phir tap saaf', () => {
  const h = bootFake();
  h.down(1, 2, 2); h.down(2, 5, 2); // pinch shuru
  assert.equal(h.tile(10, 5), 0);
  h.down(3, 10, 5); // teesri ungli
  assert.equal(h.tile(10, 5), 0, 'teesri ungli ne paint kiya (bug A)');
  h.move(3, 11, 5);
  assert.equal(h.tile(11, 5), 0, 'teesri ungli drag bhi paint na kare');
  h.up(3, 11, 5); h.up(2, 5, 2); h.up(1, 2, 2);
  h.down(1, 10, 5); h.up(1, 10, 5);
  assert.equal(h.tile(10, 5), 1, 'sab uthne ke baad tap paint kare');
});

test('pinch: do ungli move paint nahi; ek uthi to bachi ungli dead, nayi tap paint', () => {
  const h = bootFake();
  h.down(1, 4, 4); h.down(2, 8, 4);
  h.move(2, 12, 4); h.move(1, 2, 4); // pinch phaila
  assert.equal(h.tile(12, 4), 0, 'pinch move paint na kare');
  h.up(2, 12, 4);
  h.move(1, 14, 6); // bachi hui ungli: paint dobara shuru NA ho (jhatka-paint)
  assert.equal(h.tile(14, 6), 0);
  h.up(1, 14, 6);
  h.down(1, 14, 6); h.up(1, 14, 6);
  // Zoom badla hua hai, isliye wahi tile mile ye zaroori nahi — bas
  // koi tile ranga ho (tap khaayi nahi gayi).
  const painted = h.app.editor.game.layers.solid.filter((v) => v === 1).length;
  assert.ok(painted > 0, 'pinch ke baad tap paint kare');
});

// ------------------------------------------------------------------ B
test('FIXED B: tez drag gap nahi chhodta (seedha + tedha)', () => {
  const h = bootFake();
  h.down(1, 2, 8); h.move(1, 9, 8); h.up(1, 9, 8);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9].map((x) => h.tile(x, 8)),
    [1, 1, 1, 1, 1, 1, 1, 1], 'beech ke tile chhoote (bug B)');
  const d = bootFake();
  d.down(1, 2, 2); d.move(1, 6, 6); d.up(1, 6, 6);
  for (let i = 2; i <= 6; i++) assert.equal(d.tile(i, i), 1, `diag (${i},${i})`);
});

test('tileLine: sire samet, ulta bhi, hostile par crash nahi', () => {
  assert.deepEqual(tileLine(0, 0, 3, 0),
    [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }]);
  assert.deepEqual(tileLine(3, 3, 3, 3), [{ x: 3, y: 3 }]);
  assert.equal(tileLine(6, 6, 2, 2).length, 5);
  assert.deepEqual(tileLine(0.5, 0, 3, 0), []);
  assert.deepEqual(tileLine(NaN, 0, 3, 0), []);
  assert.deepEqual(tileLine(0, 0, 99999, 0), [{ x: 99999, y: 0 }], 'lambi line cap');
});

// ------------------------------------------------------------------ C
test('FIXED C: bahar release (view pointerup) ke baad agli tap paint karti hai', () => {
  const h = bootFake();
  h.down(1, 3, 10);
  h.viewFire('pointerup', 1); // canvas ke bahar chhoda
  h.down(2, 15, 10); h.up(2, 15, 10);
  assert.equal(h.tile(15, 10), 1, 'atke pointer ne tap ko pinch banaya (bug C)');
});

test('FIXED C2: view pointercancel + blur bhi atka pointer saaf karte hain', () => {
  const h = bootFake();
  h.down(1, 3, 10);
  h.viewFire('pointercancel', 1);
  h.down(2, 15, 10); h.up(2, 15, 10);
  assert.equal(h.tile(15, 10), 1, 'cancel ke baad tap paint kare');

  const b = bootFake();
  b.down(1, 3, 10);
  b.viewFire('blur');
  b.move(1, 20, 10); // blur ke baad purani ungli paint na kare
  assert.equal(b.tile(20, 10), 0);
  b.down(1, 15, 10); b.up(1, 15, 10);
  assert.equal(b.tile(15, 10), 1, 'blur ke baad nayi tap paint kare');
});

test('canvas pointercancel drag band karta hai, agli tap saaf', () => {
  const h = bootFake();
  h.down(1, 2, 8); h.cancel(1, 2, 8);
  h.move(1, 9, 8);
  assert.equal(h.tile(9, 8), 0, 'cancel ke baad drag paint na kare');
  h.down(1, 9, 8); h.up(1, 9, 8);
  assert.equal(h.tile(9, 8), 1);
});

// ------------------------------------------------------------------ D
test('FIXED D: erase-drag entity hatata hai, start/aakhri goal bacha rehta hai', () => {
  const h = bootFake();
  assert.equal(h.entityAt(6, 10)?.type, 'coin');
  h.tool('erase');
  h.down(1, 4, 10); h.move(1, 6, 10); h.up(1, 6, 10); // sikke ke upar drag
  assert.equal(h.entityAt(6, 10), undefined, 'erase-drag ne sikka nahi hataya (bug D)');
  // Start (1,12) ke upar drag: protected, na hate.
  h.down(1, 0, 12); h.move(1, 2, 12); h.up(1, 2, 12);
  assert.equal(h.entityAt(1, 12)?.type, 'start', 'start erase-drag se bacha rahe');
  assert.equal(h.entityAt(3, 12)?.type, 'signboard', 'line se bahar ki cheez salamat');
});

// ------------------------------------------------------------------ F
test('FIXED F: tap target 48px — verify label, inline link, baaki chrome', () => {
  const css = read('styles.css');
  assert.match(css, /#verify-list label \{[^}]*min-height: 48px/,
    'verify checkbox label 48px target (glyph 24px rahe)');
  assert.match(css, /p a, footer a \{[^}]*padding-block: 14px/,
    'inline link ungli ke layak uncha');
  for (const re of [/^button \{([^}]*)\}/m, /^select \{([^}]*)\}/m,
    /^\.touch-btn \{([^}]*)\}/m,
    /\.help-details > summary, \.feedback-details > summary \{([^}]*)\}/,
    /^input\[type="range"\] \{([^}]*)\}/m]) {
    const m = css.match(re)?.[1].match(/min-height:\s*(\d+)px/);
    assert.ok(m && Number(m[1]) >= 48, `${re} min-height >= 48`);
  }
  // Scroll vs paint: canvas par drag page scroll na kare (paint jeete),
  // play mein touch bar sticky-bottom rahe.
  assert.match(css, /canvas#game \{[^}]*touch-action: none/);
  assert.match(css, /body\.playing #touch \{\s*position: sticky;/);
  assert.match(css, /\.touch-btn \{[^}]*touch-action: none/);
});
