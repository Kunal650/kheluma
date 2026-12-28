// Task 217: pinch/pan ki aur gehri jaanch.
// Wave 30 Task 212 (canvas-tile-more) ne pinch center drift aur
// resize-pan fix kiya tha; yahan usse aage: pinch zoom limits
// (overshoot + reverse ek hi gesture mein), pan bounds har level
// size x har scale par, do-ungli se ek-ungli transition, zoom ke
// baad paint/erase/entity sahi tile par, aur DPR/rect badalne par.
// Probe se mile asal bug (sab FIXED, neeche pin):
//  M. Pan mode mein pinch ke baad bachi hui ek ungli dead thi —
//     ghisane se view nahi khiskta tha, uthakar dobara chhuna
//     padta tha. Ab pan mode mein wahi ungli pan jaari rakhti hai
//     (paint mode mein dead hi rahegi, jhatka-paint na ho).
//  N. Dono ungliyan ek hi jagah se shuru hon (startDist 0) to
//     poora pinch gesture dead tha; 4px se 40px phailane par
//     ratio 10x karke zoom seedha max par kud jaata tha. Ab
//     denominator par 24 CSS px ka floor hai.
//  O. Pinch ke beech NaN/Infinity coord wala move zoom ko
//     gesture-shuru par reset kar deta tha. Ab aisa pointer
//     down/move ignore hota hai, map mein ghusta hi nahi.
//  P. Pinch pakde hue teesri ungli zoom button dabaye (ya level
//     resize ho) to agla pinch-move purane snapshot par snap-back
//     karke button ka zoom mita deta tha. Ab button/resize ke
//     baad pinch wahi se dobara baseline leta hai.
// DPR sach: canvas backing fixed 1024x448 hai, dataset.dpr sirf
// boot par likha jaata hai aur kahin padha nahi jaata; pointer
// mapping har event par taaza rect se hoti hai, isliye DPR/rect
// badalne (browser zoom, rotation) par tile sahi rehta hai —
// neeche sim se pin hai. Real phone / asal ungli UNTESTED —
// fake-DOM sim hai, users 0, ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/app.js';
import { LEVEL_SIZES } from '../src/editor.js';
import {
  createZoom, clampPan, applyPinch, pinchRatio, panByScreen,
  ZOOM_MIN, ZOOM_MAX,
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
function bootFake(opts = {}) {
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
    devicePixelRatio: opts.dpr ?? 1,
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
  if (opts.rect) canvas.rect = opts.rect;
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
    entityAt: (x, y) => app.editor.game.entities.find((e) => e.x === x && e.y === y),
    resize: (id) => els.get('level-size').fire('change', { target: { value: id } }),
    zoomIn: () => els.get('zoom-in').click(),
    zoomOut: () => els.get('zoom-out').click(),
    zoomReset: () => els.get('zoom-reset').click(),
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

// ------------------------------------------------------ pure: pan bounds
test('pure clampPan: har level size x har scale, dono kinare pin', () => {
  const hard = { // [size, scale, maxPanX, maxPanY] haath se naapa
    'chhota/1': [0, 0], 'chhota/1.5': [0, 85.333], 'chhota/3': [298.667, 234.667],
    'beech/1': [0, 0], 'beech/2.25': [568.889, 248.889], 'beech/3': [682.667, 298.667],
    'bada/1': [512, 64], 'bada/1.5': [853.333, 213.333], 'bada/3': [1194.667, 362.667],
  };
  for (const size of LEVEL_SIZES) {
    const levelW = size.width * 32, levelH = size.height * 32;
    for (const scale of [1, 1.5, 2.25, 3]) {
      const far = clampPan(createZoom({ scale, panX: 1e9, panY: 1e9 }),
        levelW, levelH, 1024, 448);
      assert.equal(far.scale, scale);
      assert.ok(Math.abs(far.panX - Math.max(0, levelW - 1024 / scale)) < 1e-9,
        `${size.id}/${scale} far panX ${far.panX}`);
      assert.ok(Math.abs(far.panY - Math.max(0, levelH - 448 / scale)) < 1e-9,
        `${size.id}/${scale} far panY ${far.panY}`);
      const near = clampPan(createZoom({ scale, panX: -1e9, panY: -1e9 }),
        levelW, levelH, 1024, 448);
      assert.deepEqual([near.panX, near.panY], [0, 0], `${size.id}/${scale} near pin`);
      const key = `${size.id}/${scale}`;
      if (hard[key]) {
        assert.ok(Math.abs(far.panX - hard[key][0]) < 0.001, `${key} panX hard`);
        assert.ok(Math.abs(far.panY - hard[key][1]) < 0.001, `${key} panY hard`);
      }
    }
  }
  // Hostile bounds/pan: crash nahi, scale hamesha 1..3 mein.
  for (const z of [null, undefined, 42, { scale: NaN, panX: Infinity, panY: 'x' }]) {
    const c = clampPan(z, 1024, 448, 1024, 448);
    assert.ok(c.scale >= ZOOM_MIN && c.scale <= ZOOM_MAX);
    assert.ok(Number.isFinite(c.panX) && Number.isFinite(c.panY));
  }
});

test('pure applyPinch/pinchRatio: limits clamp, center anchor, hostile', () => {
  const center = { x: 512, y: 224 };
  const big = applyPinch(createZoom(), 1, 100, center, null);
  assert.equal(big.scale, ZOOM_MAX, 'ratio 100 par bhi 3x se aage nahi');
  // Anchor: center ke neeche wala world point (512,224) wahi rahe.
  assert.ok(Math.abs(big.panX + 512 / big.scale - 512) < 1e-9);
  assert.ok(Math.abs(big.panY + 224 / big.scale - 224) < 1e-9);
  const small = applyPinch(createZoom({ scale: 3, panX: 300, panY: 150 }), 3, 0.001, center, null);
  assert.equal(small.scale, ZOOM_MIN, 'ratio 0.001 par bhi 1x se neeche nahi');
  assert.ok(Math.abs(small.panX + 512 / small.scale - (300 + 512 / 3)) < 1e-9, 'anchor out par bhi');
  // Task 221: ratio 0 / Infinity hostile nahi hain — ungliyan mili
  // to min clamp, bahut phaili to max clamp (pinch-pan-edge dekho).
  for (const r of [NaN, -2, '2']) {
    assert.equal(applyPinch(createZoom({ scale: 2 }), 2, r, center, null).scale, 2,
      `hostile ratio ${r} scale na badle`);
  }
  assert.equal(pinchRatio(0, 100), 1);
  assert.equal(pinchRatio(-5, 100), 1);
  assert.equal(pinchRatio(100, Infinity), Infinity);
  assert.equal(pinchRatio(100, 0), 0, 'ungliyan mili to ratio 0 (clamp 1x karega)');
});

test('pure panByScreen: har size par kinara, scale1 pin, ulta drag turant', () => {
  for (const size of LEVEL_SIZES) {
    const bounds = {
      levelW: size.width * 32, levelH: size.height * 32, viewW: 1024, viewH: 448,
    };
    let z = panByScreen(createZoom(), -99999, -99999, bounds); // content baayein = pan far
    if (size.id === 'bada') assert.deepEqual([z.panX, z.panY], [512, 64], 'bada scale1 far');
    else assert.deepEqual([z.panX, z.panY], [0, 0], `${size.id} scale1 pin`);
    z = panByScreen(z, 96, 0, bounds); // ulta 96px: kinare par atke nahi
    if (size.id === 'bada') assert.equal(z.panX, 416, 'bada ulta drag turant khiske');
    else assert.equal(z.panX, 0);
  }
});

// ------------------------------------------------- FIXED M: 2 -> 1 ungli
test('FIXED M: pan mode mein pinch ke baad bachi ungli pan jaari rakhe', () => {
  const h = bootFake();
  h.zoomIn(); h.zoomIn(); // 2.25x, beech world (512,224)
  h.panToggle();
  h.down(1, 400, 224); h.down(2, 624, 224);
  h.move(1, 352, 224); h.move(2, 672, 224); // pinch -> 3x clamp, pan (341.3,149.3)
  h.up(2, 672, 224);
  h.move(1, 256, 224); // bachi ungli 96px baayein: panX += 96/3 = 32
  h.up(1, 256, 224);
  h.tool('paint');
  assert.deepEqual(h.tapAt(520, 232), [[17, 7]],
    'bachi ungli ke pan ke baad tap tile 17 par (dead hoti to 16)');
});

test('transition: paint mode mein bachi ungli dead, nayi tap sahi tile', () => {
  const h = bootFake();
  h.down(1, 400, 224); h.down(2, 624, 224);
  h.move(1, 288, 224); h.move(2, 736, 224); // pinch 2x, pan (256,112)
  h.up(2, 736, 224);
  const before = h.snapshot();
  h.move(1, 800, 300); // bachi ungli ghisao: paint NA ho
  assert.deepEqual(h.snapshot(), before, 'jhatka-paint nahi');
  h.up(1, 800, 300);
  assert.deepEqual(h.tapAt(520, 232), [[16, 7]], 'nayi tap 2x par sahi tile');
  assert.deepEqual(h.tapAt(584, 232), [[17, 7]], 'agla tile 64px door');
});

test('transition: 1pan->2->1, 3->2->1 aur cancel par bhi pan resume', () => {
  const a = bootFake(); // ek ungli pan se pinch, phir ek bachi
  a.zoomIn(); a.zoomIn(); a.panToggle();
  a.down(1, 352, 224); a.move(1, 300, 224); // pan drag
  a.down(2, 700, 224); a.move(2, 760, 224); // pinch
  a.up(2, 760, 224);
  const snapA = a.snapshot();
  a.move(1, 100, 224); a.up(1, 100, 224); // bachi ungli pan kare, paint nahi
  assert.deepEqual(a.snapshot(), snapA, 'pan resume mein paint nahi');
  a.tool('paint');
  const tapA = a.tapAt(520, 232);
  assert.equal(tapA.length, 1, 'tap lagi');
  assert.ok(tapA[0][0] > 16, `view khiska hua hai, tile ${tapA[0]} (16 hota to dead thi)`);

  const b = bootFake(); // teen ungli -> do -> ek, pan mode
  b.zoomIn(); b.zoomIn(); b.panToggle();
  b.down(1, 400, 224); b.down(2, 624, 224); b.down(3, 512, 100);
  b.move(1, 352, 224); b.move(2, 672, 224); // teesri ke hote pinch band
  b.up(3, 512, 100); // 3->2: pinch wahi se
  b.move(1, 320, 224); b.move(2, 704, 224);
  b.cancel(2, 704, 224); // cancel se ek bachi
  b.move(1, 128, 224); b.up(1, 128, 224);
  b.tool('paint');
  const tapB = b.tapAt(520, 232);
  assert.equal(tapB.length, 1);
  assert.ok(tapB[0][0] > 16, `cancel ke baad bhi pan resume, tile ${tapB[0]}`);
});

test('transition: 2->1->2 dobara pinch mein jhatka nahi', () => {
  const h = bootFake();
  h.down(1, 400, 224); h.down(2, 624, 224);
  h.move(1, 288, 224); h.move(2, 736, 224); // 2x
  h.up(2, 736, 224);
  h.down(2, 736, 224); // nayi dusri ungli wahi jagah
  h.move(2, 744, 224); // halka sa phailao
  h.up(1, 288, 224); h.up(2, 744, 224);
  assert.deepEqual(h.tapAt(552, 232), [[16, 7]], 'view wahi, jhatka nahi');
  assert.deepEqual(h.tapAt(616, 232), [[17, 7]]);
});

// ------------------------------------------------- FIXED N: startDist
test('FIXED N: ek hi jagah se pinch dead nahi, paas se hypersensitive nahi', () => {
  const a = bootFake(); // startDist 0 -> phailao 448: zoom lage (clamp 3x)
  a.down(1, 512, 224); a.down(2, 512, 224);
  a.move(1, 288, 224); a.move(2, 736, 224);
  a.up(1, 288, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(640, 232), [[17, 7]], 'startDist 0 par bhi zoom hua (3x)');

  const b = bootFake(); // startDist 4 -> 40: scale 40/24=1.67, max nahi
  b.down(1, 510, 224); b.down(2, 514, 224);
  b.move(1, 492, 224); b.move(2, 532, 224);
  b.up(1, 492, 224); b.up(2, 532, 224);
  assert.deepEqual(b.tapAt(590, 232), [[17, 7]],
    'paas se shuru pinch 1.67x (3x hota to 16, 1x hota to 18)');

  const c = bootFake(); // aam pinch (224 se) floor se na badle: seedha 2x
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.move(1, 288, 224); c.move(2, 736, 224);
  c.up(1, 288, 224); c.up(2, 736, 224);
  assert.deepEqual(c.tapAt(584, 232), [[17, 7]], 'aam pinch 2x hi raha');
});

// ------------------------------------------------- FIXED O: NaN pointer
test('FIXED O: pinch beech NaN/Infinity move zoom reset na kare', () => {
  const h = bootFake();
  h.down(1, 400, 224); h.down(2, 624, 224);
  h.move(1, 288, 224); h.move(2, 736, 224); // 2x
  h.move(1, NaN, NaN);
  h.move(2, Infinity, 224);
  h.move(1, 288, 224); // sahi move wapas wahi view
  h.up(1, 288, 224); h.up(2, 736, 224);
  assert.deepEqual(h.tapAt(608, 232), [[17, 7]], 'NaN ke baad bhi 2x raha (reset hota to 19)');

  const d = bootFake(); // NaN dusri ungli: paint ruke, zoom reset na ho
  d.down(1, 400, 224); d.down(2, 624, 224);
  d.move(1, 288, 224); d.move(2, 736, 224); // 2x
  d.up(1, 288, 224); d.up(2, 736, 224);
  d.down(1, 400, 224); d.down(2, NaN, NaN); // kharab dusri ungli
  d.move(1, 288, 224); // pinch snapshot kharab na bane, zoom wahi
  d.up(1, 288, 224); d.up(2, 0, 0);
  assert.deepEqual(d.tapAt(608, 232), [[17, 7]], 'NaN dusri ungli ke baad bhi 2x raha');
});

// ------------------------------------------- FIXED P: button/resize beech
test('FIXED P: pinch pakde zoom button/resize, snap-back nahi', () => {
  const a = bootFake(); // pinch 2x, teesri ungli reset dabaye
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 288, 224); a.move(2, 736, 224);
  a.zoomReset();
  a.move(1, 287, 224); // halka move: reset wapas na aaye... matlab 1x hi rahe
  a.up(1, 287, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[19, 7]], 'reset tika raha (snap-back hota to 17)');

  const b = bootFake(); // pinch 2x, button zoom-in -> 3x tika rahe
  b.down(1, 400, 224); b.down(2, 624, 224);
  b.move(1, 288, 224); b.move(2, 736, 224);
  b.zoomIn();
  b.move(1, 287, 224);
  b.up(1, 287, 224); b.up(2, 736, 224);
  assert.deepEqual(b.tapAt(640, 232), [[17, 7]], 'button 3x tika (2x snap-back hota to 18)');

  const c = bootFake(); // pinch beech level chhota
  c.resize('bada'); c.zoomIn(); c.zoomIn(); c.zoomIn();
  c.panToggle(); c.down(1, 900, 400); c.move(1, -9000, -9000); c.up(1, -9000, -9000);
  c.tool('paint');
  c.down(1, 400, 224); c.down(2, 624, 224);
  c.resize('chhota');
  c.move(1, 288, 224); c.move(2, 736, 224);
  c.up(1, 288, 224); c.up(2, 736, 224);
  assert.deepEqual(c.tapAt(520, 232), [[14, 9]], 'resize ke baad tap chhote level ke andar');
});

// ------------------------------------------------------ pinch limits app
test('pinch limits: overshoot ke baad reverse ek hi gesture mein sahi', () => {
  const a = bootFake(); // max se aage phailao, phir 2x par wapas
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 0, 224); a.move(2, 1024, 224); // ratio 4.57 -> clamp 3x
  a.move(1, 288, 224); a.move(2, 736, 224); // ratio 2 -> scale 2
  a.up(1, 288, 224); a.up(2, 736, 224);
  assert.deepEqual(a.tapAt(608, 232), [[17, 7]], 'overshoot atka nahi, 2x par aaya');

  const b = bootFake(); // min se neeche sikodo, phir 2x par wapas
  b.zoomIn(); b.zoomIn(); b.zoomIn(); // 3x
  b.down(1, 288, 224); b.down(2, 736, 224); // doori 448
  b.move(1, 500, 224); b.move(2, 524, 224); // ratio .05 -> clamp 1x
  b.move(1, 400, 224); b.move(2, 624, 224); // ratio .5 -> scale 1.5
  b.up(1, 400, 224); b.up(2, 624, 224);
  assert.deepEqual(b.tapAt(560, 232), [[17, 7]], 'min overshoot ke baad 1.5x sahi');

  const c = bootFake(); // baar-baar pinch in: max ke aage na badhe
  for (let i = 0; i < 4; i++) {
    c.down(1, 400, 224); c.down(2, 624, 224);
    c.move(1, 288, 224); c.move(2, 736, 224);
    c.up(1, 288, 224); c.up(2, 736, 224);
  }
  assert.deepEqual(c.tapAt(640, 232), [[17, 7]], '4 pinch ke baad bhi 3x hi');
  c.down(1, 288, 224); c.down(2, 736, 224);
  c.move(1, 400, 224); c.move(2, 624, 224); // aadha -> 1.5x
  c.up(1, 400, 224); c.up(2, 624, 224);
  assert.deepEqual(c.tapAt(608, 232), [[18, 7]], 'max se aadha out = 1.5x (17 pehle ranga)');

  const d = bootFake(); // button limits: 5x in = 3x, 5x out = 1x
  for (let i = 0; i < 5; i++) d.zoomIn();
  assert.deepEqual(d.tapAt(640, 232), [[17, 7]], 'button 5 baar = 3x hi');
  for (let i = 0; i < 5; i++) d.zoomOut();
  assert.deepEqual(d.tapAt(608, 232), [[19, 7]], 'button out 5 baar = 1x hi');
});

// ------------------------------------------------------ pan bounds app
test('pan bounds app: har size scale1/3x extreme drag, kinara + ulta', () => {
  const farTap = { chhota: [14, 9], beech: [26, 11], bada: [42, 13] }; // 3x far, tap 520,232
  for (const size of LEVEL_SIZES) {
    const h = bootFake(); h.resize(size.id);
    h.panToggle(); h.down(1, 512, 224); h.move(1, -99999, -99999); h.up(1, -99999, -99999);
    h.tool('paint');
    if (size.id === 'bada') {
      assert.deepEqual(h.tapAt(520, 232), [[32, 9]], 'bada scale1 far pan (512,64)');
      h.panToggle(); h.down(1, 512, 224); h.move(1, 544, 224); h.up(1, 544, 224);
      h.tool('paint');
      assert.deepEqual(h.tapAt(520, 232), [[31, 9]], 'kinare se ulta drag turant khiske');
    } else {
      assert.deepEqual(h.tapAt(520, 232), [[16, 7]], `${size.id} scale1 pan pin`);
    }
    const z = bootFake(); z.resize(size.id);
    z.zoomIn(); z.zoomIn(); z.zoomIn(); // 3x
    z.panToggle(); z.down(1, 512, 224); z.move(1, -99999, -99999); z.up(1, -99999, -99999);
    z.tool('paint');
    assert.deepEqual(z.tapAt(520, 232), [farTap[size.id]], `${size.id} 3x far kinara`);
    // Far corner tile screen ke daayein-neeche kone par: wo ground
    // (pehle se 1) hai, isliye erase karke diff se jaancho.
    const corner = { chhota: [19, 11], beech: [31, 13], bada: [47, 15] }[size.id];
    z.tool('erase');
    const beforeCorner = z.snapshot();
    z.down(9, 1000, 430); z.up(9, 1000, 430);
    const W = z.app.editor.game.width;
    assert.deepEqual(z.snapshot()
      .map((v, i) => (v !== beforeCorner[i] ? [i % W, Math.floor(i / W)] : null))
      .filter(Boolean), [corner], `${size.id} far corner tile`);
    z.tool('paint');
    z.panToggle(); z.down(1, 512, 224); z.move(1, 99999, 99999); z.up(1, 99999, 99999);
    z.tool('paint');
    assert.deepEqual(z.tapAt(24, 24), [[0, 0]], `${size.id} near corner wapas`);
  }
});

test('pinch-pan scale1: bada khiske, beech pin; kone par pinch anchor', () => {
  const a = bootFake(); a.resize('bada');
  a.down(1, 400, 224); a.down(2, 624, 224);
  a.move(1, 144, 224); a.move(2, 368, 224); // doori wahi, center 512->256
  a.up(1, 144, 224); a.up(2, 368, 224);
  assert.deepEqual(a.tapAt(520, 232), [[24, 7]], 'bada scale1 pinch-pan panX 256');

  const b = bootFake(); // beech scale1: pan pin, view na khiske
  b.down(1, 400, 224); b.down(2, 624, 224);
  b.move(1, 144, 224); b.move(2, 368, 224);
  b.up(1, 144, 224); b.up(2, 368, 224);
  assert.deepEqual(b.tapAt(520, 232), [[16, 7]], 'beech scale1 pinch-pan pin');

  const c = bootFake(); // pinch center canvas kone (0) par, ek ungli bahar
  c.down(1, -100, 224); c.down(2, 100, 224);
  c.move(1, -200, 224); c.move(2, 200, 224); // center 0, ratio 2
  c.up(1, -200, 224); c.up(2, 200, 224);
  assert.deepEqual(c.tapAt(40, 232), [[0, 7]], 'kone wala tile 2x par bhi kone par');
  assert.deepEqual(c.tapAt(104, 232), [[1, 7]], 'agla tile 64px door');

  const d = bootFake(); // rotation: doori/center wahi, view wahi
  d.down(1, 400, 224); d.down(2, 624, 224);
  d.move(1, 512, 112); d.move(2, 512, 336);
  d.up(1, 512, 112); d.up(2, 512, 336);
  assert.deepEqual(d.tapAt(520, 232), [[16, 7]], 'ghumane se zoom/pan nahi badla');
});

test('bound par pinch out-in ek gesture: clamp atke nahi, wapas far', () => {
  const h = bootFake(); h.resize('bada');
  h.zoomIn(); h.zoomIn(); h.zoomIn();
  h.panToggle(); h.down(1, 900, 400); h.move(1, -9000, -9000); h.up(1, -9000, -9000);
  h.tool('paint');
  h.down(1, 400, 224); h.down(2, 624, 224);
  h.move(1, 456, 224); h.move(2, 568, 224); // ratio .5 -> 1.5x, pan bound par clamp
  h.move(1, 400, 224); h.move(2, 624, 224); // wapas ratio 1 -> 3x far
  h.up(1, 400, 224); h.up(2, 624, 224);
  assert.deepEqual(h.tapAt(520, 232), [[42, 13]], 'bound clamp ke baad wapas far corner view');
  // Alag gesture mein wahi pinch-out bound par rukta hai (1.5x, pan 853,213):
  const k = bootFake(); k.resize('bada');
  k.zoomIn(); k.zoomIn(); k.zoomIn();
  k.panToggle(); k.down(1, 900, 400); k.move(1, -9000, -9000); k.up(1, -9000, -9000);
  k.tool('paint');
  k.down(1, 400, 224); k.down(2, 624, 224);
  k.move(1, 456, 224); k.move(2, 568, 224);
  k.up(1, 456, 224); k.up(2, 568, 224);
  assert.deepEqual(k.tapAt(520, 232), [[37, 11]], 'pinch-out bound clamp par ruka');
});

// ------------------------------------------------ zoom ke baad paint sahi
test('zoom ke baad paint grid exact: button 3x, diagonal pinch, erase/entity', () => {
  const a = bootFake();
  a.zoomIn(); a.zoomIn(); a.zoomIn(); // 3x pan (341.3,149.3), tile = 96px
  assert.deepEqual(a.tapAt(560, 272), [[16, 7]], 'beech tile ka center');
  assert.deepEqual(a.tapAt(656, 272), [[17, 7]], 'daayein tile');
  assert.deepEqual(a.tapAt(560, 368), [[16, 8]], 'neeche tile');
  assert.deepEqual(a.tapAt(464, 176), [[15, 6]], 'baayein-upar tile');
  assert.equal(a.tile(18, 7), 2, 'bagal platform salamat');
  assert.equal(a.tile(15, 7), 2);

  const b = bootFake(); // diagonal pinch dugna, center wahi
  b.down(1, 400, 160); b.down(2, 624, 288);
  b.move(1, 288, 96); b.move(2, 736, 352);
  b.up(1, 288, 96); b.up(2, 736, 352);
  assert.deepEqual(b.tapAt(584, 296), [[17, 8]], 'diagonal pinch 2x daayein-neeche');
  assert.deepEqual(b.tapAt(456, 168), [[15, 6]], 'diagonal pinch baayein-upar');

  const c = bootFake(); // zoom par entity + erase sahi tile
  c.zoomIn(); c.zoomIn(); c.zoomIn();
  c.tool('entity');
  c.down(1, 656, 272); c.up(1, 656, 272);
  assert.equal(c.entityAt(17, 7)?.type, 'coin', 'entity zoom tile par');
  assert.equal(c.entityAt(16, 7), undefined);
  c.tool('paint');
  assert.deepEqual(c.tapAt(560, 272), [[16, 7]]);
  c.tool('erase');
  c.down(1, 560, 272); c.up(1, 560, 272);
  assert.equal(c.tile(16, 7), 0, 'erase zoom tile par');
  assert.equal(c.tile(17, 7), 2, 'bagal wala na mite');
});

// ---------------------------------------------------------- DPR badalna
test('DPR/rect badalne par: tile wahi, pinch/pan naye rect mein sahi', () => {
  const h = bootFake({ dpr: 1 });
  assert.deepEqual(h.tapAt(520, 232), [[16, 7]], 'DPR1 beech tap');
  // Browser zoom / rotation sim: DPR 2.625, CSS rect aadha.
  h.view.devicePixelRatio = 2.625;
  h.canvas.rect = { left: 0, top: 0, width: 512, height: 224 };
  assert.equal(h.canvas.width, 1024, 'backing fixed raha');
  assert.deepEqual(h.tapAt(292, 116), [[18, 7]], 'aadhe rect mein wahi relative tile');
  // Naye rect mein pinch: client 200/312 (doori 112) -> 144/368 (224) = 2x
  h.down(1, 200, 112); h.down(2, 312, 112);
  h.move(1, 144, 112); h.move(2, 368, 112);
  h.up(1, 144, 112); h.up(2, 368, 112);
  assert.deepEqual(h.tapAt(304, 116), [[17, 7]], 'rect badalne ke baad pinch 2x sahi');
  // Naye rect mein pan drag: 24 client px = 48 canvas px, 2x par panX += 24
  h.panToggle(); h.down(1, 256, 112); h.move(1, 232, 112); h.up(1, 232, 112);
  h.tool('paint');
  assert.deepEqual(h.tapAt(328, 116), [[19, 7]], 'pan ke baad tap do tile aage (18 pehle ranga tha)');

  const d = bootFake({ dpr: 3 }); // boot DPR cap + backing (sach pin)
  assert.equal(d.canvas.dataset.dpr, '2', 'dataset.dpr cap 2 (boot-time, padha nahi jaata)');
  assert.deepEqual([d.canvas.width, d.canvas.height], [1024, 448]);
  assert.deepEqual(d.tapAt(520, 232), [[16, 7]], 'DPR3 boot par bhi tile wahi');
});
