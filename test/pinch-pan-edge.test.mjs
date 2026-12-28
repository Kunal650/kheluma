// Task 221: pinch/pan kinare (edge cases) — Wave 31 Task 217
// (pinch-pan-more, bug M-P) ke aage bache kinare: bahut chhota/
// bada pinch ratio, ek ungli uthte hi dusri se pan continue,
// pinch ke beech level resize/orientation (rect badalna), zoom
// min/max kinare par atka na rahe, teesri/chauthi ungli,
// pointercancel/blur/id-reuse.
// Probe se mile asal bug (sab FIXED, neeche pin):
//  Q. Ungliyan exactly mili hon (doori 0, ratio 0) to zoom min par
//     jaane ke bajaye gesture-shuru par snap-back ho jaata tha
//     (3x se sikodkar ungliyan milao, uthao — zoom 3x hi raha).
//     Ulta kinara bhi: bahut bada ratio (1e308) product overflow
//     hokar Infinity banta tha aur clampScale use ZOOM_MIN maanta
//     tha — zoom max ki jagah min par gir jaata tha. Ab ratio 0 =
//     min clamp, ratio Infinity/overflow = max clamp,
//     clampScale(Infinity) = ZOOM_MAX, -Infinity = ZOOM_MIN.
//  R. Pinch/pan ke beech canvas rect badle (orientation,
//     split-screen, browser chrome) to view kud jaata tha:
//     startDist aur pan ka prevPointer client px mein the, isliye
//     ungliyan wahi relative jagah par hote hue bhi rect aadha
//     hone par pinch 2x se 1x gir jaata tha, rect dugna hone par
//     3x kud jaata tha, aur ek-ungli pan bada jump maarta tha.
//     Ab pointer jagah canvas-internal px mein rakhi jaati hai
//     (24 CSS px floor bhi gesture-shuru ke rect se canvas px
//     mein badla jaata hai) — relative jagah wahi, hisaab wahi.
//  S. Teesri ungli beech-drag mein pan toggle ON dabaye to chalti
//     ungli paint/erase jaari rakhti thi, "rang nahi lagega" hint
//     ke khilaf. Ab ek ungli ho to toggle wahi ungli ko pan par
//     le jaata hai (paint band); OFF karne par ungli dead rehti
//     hai, jhatka-paint nahi. Pinch ke beech toggle ka faisla
//     endPointer hi karta hai (pehle jaisa).
// Baaki kinare (chauthi ungli, hatheli-tap, cancel/blur/id-reuse,
// duplicate pointerdown, resize ke teen roop, overshoot ke kadam)
// pehle se sahi mile — neeche pin hain taaki dobara na tootein.
// Real phone / asal ungli / asal orientation UNTESTED hai —
// fake-DOM sim hai, users 0, ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/app.js';
import {
  createZoom, clampScale, setScale, applyPinch, pinchRatio,
  zoomIn, zoomOut, ZOOM_MIN, ZOOM_MAX,
} from '../src/zoom.js';

globalThis.requestAnimationFrame = () => 0; // frame loop sim mein band

class El extends EventTarget {
  constructor(id = '') {
    super();
    this.id = id; this.children = []; this.dataset = {}; this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.listeners = {}; this.width = 1024; this.height = 448;
    this.hidden = false; this.value = ''; this.textContent = ''; this.innerHTML = '';
    this.rect = { left: 0, top: 0, width: 1024, height: 448 };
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
  getBoundingClientRect() { return this.rect; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of this.listeners[t] ?? []) f(ev); }
}

/** Fake DOM par asal boot; canvas pointer helper client px mein. */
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
    devicePixelRatio: 1,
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
  const ev = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, preventDefault() {} });
  const h = {
    app, els, canvas, view,
    down: (id, x, y) => canvas.fire('pointerdown', ev(id, x, y)),
    move: (id, x, y) => canvas.fire('pointermove', ev(id, x, y)),
    up: (id, x, y) => canvas.fire('pointerup', ev(id, x, y)),
    cancel: (id, x, y) => canvas.fire('pointercancel', ev(id, x, y)),
    viewFire: (t, id = 1) => { for (const f of view.listeners[t] ?? []) f(ev(id, 0, 0)); },
    tool: (name) => toolBtns.find((b) => b.dataset.tool === name).click(),
    tile: (x, y) => app.editor.game.layers.solid[y * app.editor.game.width + x],
    resize: (id) => els.get('level-size').fire('change', { target: { value: id } }),
    zoomIn: () => els.get('zoom-in').click(),
    panToggle: () => els.get('pan-toggle').click(),
    snapshot: () => [...app.editor.game.layers.solid],
    /** Tap karke batao kaunsi tile badli — view kahan hai iska saboot. */
    tapAt(x, y) {
      const before = h.snapshot();
      h.down(9, x, y); h.up(9, x, y);
      const W = app.editor.game.width;
      return h.snapshot()
        .map((v, i) => (v !== before[i] ? [i % W, Math.floor(i / W)] : null))
        .filter(Boolean);
    },
  };
  return h;
}

// ------------------------------------------------- FIXED Q: ratio kinare
test('pure FIXED Q: ratio 0 = min, bada/Infinity ratio = max, anchor tika', () => {
  const center = { x: 512, y: 224 };
  const from3 = createZoom({ scale: 3, panX: 300, panY: 150 });
  const met = applyPinch(from3, 3, 0, center, null);
  assert.equal(met.scale, ZOOM_MIN, 'ungliyan mili to min (snap-back nahi)');
  assert.ok(Math.abs(met.panX + 512 - (300 + 512 / 3)) < 1e-9, 'anchor min par bhi');
  for (const r of [5e-324, 1e-300, 0.0001]) {
    assert.equal(applyPinch(from3, 3, r, center, null).scale, ZOOM_MIN,
      `bahut chhota ratio ${r} min clamp`);
  }
  for (const r of [1e12, 1e308, Number.MAX_VALUE, Infinity]) {
    const z = applyPinch(createZoom(), 3, r, center, null);
    assert.equal(z.scale, ZOOM_MAX, `bahut bada ratio ${r} max clamp (overflow min nahi)`);
    assert.ok(Math.abs(z.panX + 512 / 3 - 512) < 1e-9, 'anchor max par bhi');
  }
  for (const r of [NaN, -1, '2', null, undefined]) {
    assert.equal(applyPinch(createZoom({ scale: 2 }), 2, r, center, null).scale, 2,
      `hostile ratio ${r} scale na badle`);
  }
  assert.equal(clampScale(Infinity), ZOOM_MAX);
  assert.equal(clampScale(-Infinity), ZOOM_MIN);
  assert.equal(clampScale(NaN), ZOOM_MIN);
  assert.equal(clampScale('2'), ZOOM_MIN);
  assert.equal(setScale(createZoom(), Infinity).scale, ZOOM_MAX);
  assert.equal(setScale(createZoom({ scale: 3 }), -Infinity).scale, ZOOM_MIN);
  assert.equal(setScale(createZoom({ scale: 2 }), NaN).scale, 2, 'NaN par current');
  assert.equal(pinchRatio(100, 0), 0);
  assert.equal(pinchRatio(100, Infinity), Infinity);
  assert.equal(pinchRatio(Infinity, 100), 0);
  assert.equal(pinchRatio(Infinity, Infinity), 1);
  assert.equal(pinchRatio(24, 1e308), 1e308 / 24);
});

test('pure kinare atke nahi: max se halka out, min se halka in turant', () => {
  const center = { x: 512, y: 224 };
  assert.ok(applyPinch(createZoom({ scale: 3 }), 3, 0.99, center, null).scale < 3,
    'max par atka nahi');
  assert.ok(applyPinch(createZoom(), 1, 1.01, center, null).scale > 1,
    'min par atka nahi');
  assert.equal(zoomIn(createZoom({ scale: 3 })).scale, 3);
  assert.equal(zoomOut(createZoom({ scale: 3 })).scale, 2, 'max se button out turant');
  assert.equal(zoomOut(createZoom()).scale, 1);
  assert.equal(zoomIn(createZoom()).scale, 1.5, 'min se button in turant');
});

test('FIXED Q app: ungliyan exactly mili to 1x, phir phailao to wapas', () => {
  const a = bootFake(); // 3x se sikodkar exactly milao, uthao
  a.zoomIn(); a.zoomIn(); a.zoomIn();
  a.down(1, 288, 224); a.down(2, 736, 224);
  a.move(1, 512, 224); a.move(2, 512, 224); // doori 0
  a.up(1, 512, 224); a.up(2, 512, 224);
  assert.deepEqual(a.tapAt(608, 232), [[19, 7]], 'mili ungliyon par 1x (3x snap-back nahi)');

  const b = bootFake(); // milne ke baad wahi gesture mein phailao
  b.zoomIn(); b.zoomIn(); b.zoomIn();
  b.down(1, 288, 224); b.down(2, 736, 224);
  b.move(1, 512, 224); b.move(2, 512, 224);
  b.move(1, 400, 224); b.move(2, 624, 224); // ratio 0.5 -> 1.5x
  b.up(1, 400, 224); b.up(2, 624, 224);
  assert.deepEqual(b.tapAt(560, 232), [[17, 7]], 'milne ke baad phailao 1.5x sahi');

  const c = bootFake(); // bada par milao, ek uthi to bachi pan kare (1x)
  c.resize('bada'); c.zoomIn(); c.zoomIn(); c.zoomIn(); c.panToggle();
  c.down(1, 288, 224); c.down(2, 736, 224);
  c.move(1, 512, 224); c.move(2, 512, 224);
  c.up(2, 512, 224); c.move(1, 416, 224); c.up(1, 416, 224); // panX 96
  c.tool('paint');
  assert.deepEqual(c.tapAt(520, 232), [[19, 7]], 'milne+pan ke baad bada 1x view');
  assert.deepEqual(c.tapAt(24, 24), [[3, 0]], 'pan 96 ka saboot kone par');
});

// ------------------------------------------- FIXED R: rect/orientation
test('FIXED R: pinch beech rect aadha/dugna/aspect-swap, zoom na kude', () => {
  const a = bootFake(); // rect aadha, ungliyan wahi relative jagah
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 288, 224); a.move(2, 736, 224); // 2x
  a.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  a.move(1, 144, 112); a.move(2, 368, 112); // relative wahi
  a.up(1, 144, 112); a.up(2, 368, 112);
  assert.deepEqual(a.tapAt(304, 116), [[17, 7]], 'rect aadha: 2x tika (1x gira nahi)');
  assert.deepEqual(a.tapAt(260, 116), [[16, 7]]);

  const b = bootFake(); // rect dugna, relative wahi
  b.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  b.down(1, 200, 112); b.down(2, 312, 112);
  b.move(1, 144, 112); b.move(2, 368, 112); // 2x
  b.canvas.rect = { left: 0, top: 0, width: 1024, height: 448 };
  b.move(1, 288, 224); b.move(2, 736, 224);
  b.up(1, 288, 224); b.up(2, 736, 224);
  assert.deepEqual(b.tapAt(700, 232), [[18, 7]], 'rect dugna: 2x tika (3x kuda nahi)');

  const c = bootFake(); // orientation aspect-swap 1024x448 -> 448x1024
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 288, 224); c.move(2, 736, 224); // 2x
  c.canvas.rect = { left: 0, top: 0, width: 448, height: 1024 };
  c.move(1, 126, 512); c.move(2, 322, 512); // relative wahi
  c.up(1, 126, 512); c.up(2, 322, 512);
  assert.deepEqual(c.tapAt(266, 530), [[17, 7]], 'orientation swap: 2x tika');
  assert.deepEqual(c.tapAt(224, 530), [[16, 7]]);

  const d = bootFake(); // rect khiske, ungliyan canvas ke saath khiskein
  d.down(1, 400, 224); d.down(2, 624, 224);
  d.move(1, 288, 224); d.move(2, 736, 224); // 2x
  d.canvas.rect = { left: 100, top: 50, width: 1024, height: 448 };
  d.move(1, 388, 274); d.move(2, 836, 274);
  d.up(1, 388, 274); d.up(2, 836, 274);
  assert.deepEqual(d.tapAt(708, 282), [[17, 7]], 'rect shift + ungli saath: view wahi');
});

test('FIXED R: rect badalna ungliyon ke beech / pan beech / paint beech', () => {
  const a = bootFake(); // pehli ungli ke baad rect aadha, dusri naye rect mein
  a.zoomIn(); a.zoomIn(); a.panToggle(); // 2.25x
  a.down(1, 512, 224);
  a.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  a.down(2, 312, 112); // canvas 624,224; pinch doori 112 canvas px
  a.move(1, 200, 112); a.move(2, 368, 112); // canvas 400/736, ratio 3 -> clamp 3x
  a.up(1, 200, 112); a.up(2, 368, 112);
  a.tool('paint');
  assert.deepEqual(a.tapAt(304, 116), [[17, 7]], 'beech mein rect badla, pinch hisaab canvas px mein');
  assert.deepEqual(a.tapAt(260, 116), [[16, 7]]);

  const b = bootFake(); // ek-ungli pan beech rect aadha, relative wahi
  b.zoomIn(); b.zoomIn(); b.panToggle(); // 2.25x pan (284.4,124.4)
  b.down(1, 512, 224); b.move(1, 416, 224); // panX 327.1
  b.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  b.move(1, 208, 112); // relative wahi: pan na kude
  b.move(1, 184, 112); // canvas delta -48: panX += 48/2.25 = 348.4
  b.up(1, 184, 112);
  b.tool('paint');
  assert.deepEqual(b.tapAt(260, 116), [[18, 7]], 'pan rect-badal ke baad bhi sahi jagah');

  const c = bootFake(); // paint drag beech rect aadha: line na kude
  c.down(1, 520, 232); c.move(1, 552, 232); // tile 16,17
  c.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  c.move(1, 276, 116); // relative wahi tile 17
  c.move(1, 292, 116); // canvas 584: tile 18
  c.up(1, 292, 116);
  assert.deepEqual([c.tile(16, 7), c.tile(17, 7), c.tile(18, 7), c.tile(19, 7)],
    [1, 1, 1, 0], 'paint rect-badal par bagal tile hi, jump-line nahi');
});

// --------------------------------------------- FIXED S: toggle beech-drag
test('FIXED S: pan toggle beech-drag — paint/erase band, pan shuru; OFF dead', () => {
  const a = bootFake(); // paint drag beech pan ON
  a.zoomIn(); a.zoomIn(); // 2.25x
  a.down(1, 520, 232); // tile 16 ranga
  const before = a.snapshot();
  a.panToggle(); // teesri ungli
  a.move(1, 424, 232); // ab pan: panX += 96/2.25, paint nahi
  a.up(1, 424, 232);
  assert.deepEqual(a.snapshot(), before, 'pan ON ke baad rang nahi laga');
  a.tool('paint');
  assert.deepEqual(a.tapAt(520, 232), [[17, 7]], 'wahi ungli pan kar gayi');

  const b = bootFake(); // erase drag beech pan ON
  b.tapAt(520, 232); b.tapAt(552, 232); // tile 16,17 range
  b.tool('erase');
  b.down(1, 520, 232); // 16 mita
  b.panToggle();
  b.move(1, 552, 232); b.up(1, 552, 232);
  assert.equal(b.tile(17, 7), 1, 'pan ON ke baad erase nahi hua');

  const c = bootFake(); // pan drag beech pan OFF: dead, paint/pan dono nahi
  c.zoomIn(); c.zoomIn(); c.panToggle();
  c.down(1, 512, 224); c.move(1, 416, 224); // panX 327.1
  c.panToggle();
  const snapC = c.snapshot();
  c.move(1, 320, 224); c.move(1, 224, 224); c.up(1, 224, 224);
  assert.deepEqual(c.snapshot(), snapC, 'pan OFF ke baad jhatka-paint nahi');
  assert.deepEqual(c.tapAt(520, 232), [[17, 7]], 'pan OFF ke baad view wahi raha');
});

// -------------------------------------- ek ungli uthi, dusri pan jaari
test('transition kinare: pehli uthi, na-hili bachi, 2->1->2->1 pan exact', () => {
  const a = bootFake(); // pehli ungli uthi, dusri pan kare
  a.zoomIn(); a.zoomIn(); a.panToggle();
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 352, 224); a.move(2, 672, 224); // 3x pan (341.3,149.3)
  a.up(1, 352, 224); a.move(2, 576, 224); // panX += 32
  a.up(2, 576, 224);
  a.tool('paint');
  assert.deepEqual(a.tapAt(520, 232), [[17, 7]], 'pehli uthne par dusri pan jaari');

  const b = bootFake(); // bachi ungli pinch mein hili hi nahi thi
  b.zoomIn(); b.zoomIn(); b.panToggle();
  b.down(1, 400, 224); b.down(2, 624, 224);
  b.move(2, 848, 224); // saara pinch dusri ungli se, 3x panX 304
  b.up(2, 848, 224); b.move(1, 304, 224); // panX += 32 -> 336
  b.up(1, 304, 224);
  b.tool('paint');
  assert.deepEqual(b.tapAt(520, 232), [[15, 7]], 'na-hili bachi ungli se pan, jhatka nahi');
  assert.deepEqual(b.tapAt(616, 232), [[16, 7]]);

  const c = bootFake(); // 2->1 pan ->2 pinch ->1 pan, har kadam exact
  c.zoomIn(); c.zoomIn(); c.panToggle();
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 352, 224); c.move(2, 672, 224); // 3x panX 341.3
  c.up(2, 672, 224); c.move(1, 256, 224); // panX 373.3
  c.down(2, 480, 224); c.move(2, 576, 224); // pinch, panX 357.3
  c.up(2, 576, 224); c.move(1, 160, 224); // panX 389.3
  c.up(1, 160, 224);
  c.tool('paint');
  assert.deepEqual(c.tapAt(520, 232), [[17, 7]], 'doosri baar bachi ungli bhi pan jaari');
});

// ------------------------------------------ teesri/chauthi ungli, hatheli
test('teesri/chauthi ungli: paint nahi, hatheli-tap ke baad pinch wahi se', () => {
  const a = bootFake(); // chaar ungli, sab hilein, phir 4->2
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 288, 224); a.move(2, 736, 224); // 2x
  a.down(3, 512, 100); a.down(4, 512, 350);
  const before = a.snapshot();
  a.move(3, 100, 100); a.move(4, 900, 350); a.move(1, 200, 224);
  assert.deepEqual(a.snapshot(), before, 'chaar ungliyon mein paint nahi');
  a.up(4, 900, 350); a.up(3, 100, 100); // 4->2 rebaseline
  a.move(1, 200, 224); a.up(1, 200, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[17, 7]], '4->2 par view jhatka nahi');
  assert.deepEqual(a.tapAt(520, 232), [[16, 7]]);

  const b = bootFake(); // hatheli baar-baar chhue, pinch phir jaari
  b.down(1, 400, 224); b.down(2, 624, 224);
  b.move(1, 344, 224); b.move(2, 680, 224); // 1.5x
  for (let i = 0; i < 3; i++) { b.down(3, 512, 80); b.move(3, 520, 90); b.up(3, 520, 90); }
  b.move(1, 288, 224); b.move(2, 736, 224); // rebaseline se 2x
  b.up(1, 288, 224); b.up(2, 736, 224);
  assert.deepEqual(b.tapAt(608, 232), [[17, 7]], 'hatheli-tap ke baad pinch 2x par pahuncha');
});

// ------------------------------------------------ pointercancel / blur
test('pointercancel kinare: bachi pan, dono cancel+stale+id-reuse, blur', () => {
  const a = bootFake(); // pehli cancel, dusri pan jaari
  a.zoomIn(); a.zoomIn(); a.panToggle();
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 352, 224); a.move(2, 672, 224); // 3x
  a.cancel(1, 352, 224); a.move(2, 576, 224); a.up(2, 576, 224);
  a.tool('paint');
  assert.deepEqual(a.tapAt(520, 232), [[17, 7]], 'cancel ke baad bachi ungli pan');

  const b = bootFake(); // view par pointercancel (canvas ke bahar)
  b.zoomIn(); b.zoomIn(); b.panToggle();
  b.down(1, 400, 224); b.down(2, 624, 224);
  b.move(1, 352, 224); b.move(2, 672, 224);
  b.viewFire('pointercancel', 2);
  b.move(1, 256, 224); b.up(1, 256, 224);
  b.tool('paint');
  assert.deepEqual(b.tapAt(520, 232), [[17, 7]], 'view-cancel ke baad bhi pan jaari');

  const c = bootFake(); // dono cancel, stale move, wahi id dobara pinch
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 288, 224); c.move(2, 736, 224); // 2x
  c.cancel(1, 288, 224); c.cancel(2, 736, 224);
  const before = c.snapshot();
  c.move(1, 100, 100); c.move(2, 900, 300); // stale: kuch nahi
  assert.deepEqual(c.snapshot(), before, 'cancel ke baad stale move paint nahi');
  c.down(1, 288, 224); c.down(2, 736, 224);
  c.move(1, 400, 224); c.move(2, 624, 224); // ratio 0.5 -> 1x
  c.up(1, 400, 224); c.up(2, 624, 224);
  assert.deepEqual(c.tapAt(608, 232), [[19, 7]], 'id-reuse pinch saaf 1x par');

  const d = bootFake(); // blur beech-pinch, stale move/up, nayi tap
  d.down(1, 400, 224); d.down(2, 624, 224);
  d.move(1, 288, 224); d.move(2, 736, 224); // 2x
  d.viewFire('blur');
  const snapD = d.snapshot();
  d.move(1, 100, 100); d.up(1, 100, 100); d.up(2, 736, 224);
  assert.deepEqual(d.snapshot(), snapD, 'blur ke baad stale pointer paint nahi');
  assert.deepEqual(d.tapAt(608, 232), [[17, 7]], 'blur ke baad tap 2x par sahi');
});

// ------------------------------------------- resize beech-pinch ke roop
test('level resize beech-pinch: bada karo, 3-ungli par, galat size', () => {
  const a = bootFake(); // pinch beech level bada
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 288, 224); a.move(2, 736, 224); // 2x
  a.resize('bada');
  a.move(1, 287, 224); a.up(1, 287, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[17, 7]], 'resize-bada ke baad 2x tika, snap-back nahi');

  const b = bootFake(); // teen ungliyon par resize chhota, phir pinch
  b.resize('bada'); b.zoomIn(); b.zoomIn(); b.zoomIn(); b.panToggle();
  b.down(1, 900, 400); b.move(1, -9000, -9000); b.up(1, -9000, -9000);
  b.tool('paint');
  b.down(1, 400, 224); b.down(2, 624, 224); b.down(3, 512, 100);
  b.resize('chhota');
  b.up(3, 512, 100);
  b.move(1, 288, 224); b.move(2, 736, 224);
  b.up(1, 288, 224); b.up(2, 736, 224);
  assert.deepEqual(b.tapAt(520, 232), [[14, 9]], '3-ungli resize ke baad tap chhote level mein');

  const c = bootFake(); // galat size resize: kuch na badle
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 288, 224); c.move(2, 736, 224); // 2x
  c.resize('bogus');
  c.move(1, 287, 224); c.up(1, 287, 224); c.up(2, 736, 224);
  assert.deepEqual(c.tapAt(608, 232), [[17, 7]], 'galat resize par pinch view wahi');
});

// ------------------------------------- overshoot kadam, extreme, duplicate
test('kinare atke nahi app: overshoot kadam, gradual, min se wapas', () => {
  const a = bootFake(); // max se aage, kadam-kadam wapas 2x
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 0, 224); a.move(2, 1024, 224); // ratio 4.57 clamp 3x
  a.move(1, 100, 224); a.move(2, 924, 224); // ratio 3.68 ab bhi 3x
  a.move(1, 176, 224); a.move(2, 848, 224); // ratio 3 theek 3x
  a.move(1, 288, 224); a.move(2, 736, 224); // ratio 2
  a.up(1, 288, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[17, 7]], 'overshoot kadamon ke baad 2x exact');

  const b = bootFake(); // max se 10 chhote kadam out -> 1.5x
  b.zoomIn(); b.zoomIn(); b.zoomIn();
  b.down(1, 288, 224); b.down(2, 736, 224);
  for (let i = 1; i <= 10; i++) {
    b.move(1, 288 + i * 11.2, 224); b.move(2, 736 - i * 11.2, 224);
  }
  b.up(1, 400, 224); b.up(2, 624, 224);
  assert.deepEqual(b.tapAt(560, 232), [[17, 7]], 'gradual pinch-out 1.5x, atka nahi');

  const c = bootFake(); // min se neeche sikodo, wahi gesture mein 1.5x
  c.down(1, 288, 224); c.down(2, 736, 224);
  c.move(1, 456, 224); c.move(2, 568, 224); // ratio 0.25 clamp 1x
  c.move(1, 176, 224); c.move(2, 848, 224); // ratio 1.5
  c.up(1, 176, 224); c.up(2, 848, 224);
  assert.deepEqual(c.tapAt(560, 232), [[17, 7]], 'min overshoot ke baad 1.5x exact');
});

test('extreme coords + duplicate pointerdown: crash/jhatka nahi', () => {
  const a = bootFake(); // bahut door phailao, wahi gesture mein wapas
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, -100000, 224); a.move(2, 100000, 224);
  a.move(1, 288, 224); a.move(2, 736, 224); // 2x
  a.up(1, 288, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[17, 7]], 'extreme ke baad wapas 2x exact');

  const b = bootFake(); // bahut door se shuru, aam doori par sikodo
  b.down(1, -5000, -5000); b.down(2, 5000, 5000);
  b.move(1, 400, 224); b.move(2, 624, 224); // ratio bahut chhota -> 1x
  b.up(1, 400, 224); b.up(2, 624, 224);
  assert.deepEqual(b.tapAt(520, 232), [[16, 7]], 'huge start, tiny ratio: 1x beech');

  const c = bootFake(); // duplicate down wahi id, jagah badli hui
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 288, 224); c.move(2, 736, 224); // 2x
  c.down(2, 100, 224); // duplicate: rebaseline, jhatka nahi
  c.move(2, 104, 224);
  c.up(1, 288, 224); c.up(2, 104, 224);
  assert.deepEqual(c.tapAt(608, 232), [[17, 7]], 'duplicate down par view jhatka nahi');
  assert.deepEqual(c.tapAt(520, 232), [[16, 7]]);
});

test('dusri ungli paint stroke roke: bachi ungli line na kheenche', () => {
  const h = bootFake();
  h.down(1, 520, 232); h.move(1, 552, 232); // tile 16,17
  h.down(2, 700, 224); h.move(2, 760, 224); h.up(2, 760, 224);
  const before = h.snapshot();
  h.move(1, 900, 232); h.up(1, 900, 232); // bachi ungli dead (paint mode)
  assert.deepEqual(h.snapshot(), before, 'stroke wahi ruka, jump-line nahi');
});
