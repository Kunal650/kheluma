// Wave 30 Task 212: canvasTile / tileAtScreen ki aur gehri jaanch.
// Wave 29 Task 208 (editor-drag-gap) ne bada/chhota drag, far-exit
// clip aur NaN pin kiya tha; yahan usse aage: har level size ke
// kinare, CSS size vs backing size, fractional/negative/overflow
// coords, zoom+pan+pinch par tile, devicePixelRatio sim, drag har
// disha mein, aur probe se mile do asal bug (sab FIXED, neeche pin):
//  J. Canvas par 3px border hai; getBoundingClientRect border samet
//     deta hai par drawing content box mein hoti hai. Poora rect
//     mapping mein dene se phone par dikhai tile (0,0) ki tap (1,0)
//     aur (31,12) ki tap (30,12) rangti thi. Ab app.js canvasRect()
//     content-box rect deta hai (pinch/pan delta bhi wahi).
//  K. Bade level par zoom+pan kinare tak karke level chhota karne
//     par pan purani jagah atka rehta tha: view khaali aasmaan,
//     center tap kahin nahi lagti thi. Ab resize / naya game aane
//     par clampZoomToGame() pan ko naye level ke andar kheenchta hai.
//  L. Pinch mein har move par incremental pan lagta tha; ungliyan
//     ek-ek karke move hoti hain, isliye scale badalte hue center
//     drift ho jaata tha (aakhri position wahi, view alag; beech
//     tile (16,7) ki jagah (15,7)). Ab gesture-start snapshot se
//     hisaab hota hai — move ke order se farak nahi padta.
// Real phone / asal ungli UNTESTED — fake-DOM sim hai, users 0, ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/app.js';
import { LEVEL_SIZES } from '../src/editor.js';
import {
  createZoom, tileAtScreen, screenToWorld, worldToScreen,
} from '../src/zoom.js';

globalThis.requestAnimationFrame = () => 0; // frame loop sim mein band

const VIEW = { w: 1024, h: 448 }; // canvas backing (index.html)
const RECT = { left: 0, top: 0, width: 1024, height: 448 };

class El extends EventTarget {
  constructor(id = '') {
    super();
    this.id = id; this.children = []; this.dataset = {}; this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.listeners = {}; this.width = 1024; this.height = 448;
    this.hidden = false; this.value = ''; this.textContent = ''; this.innerHTML = '';
    this.rect = { ...RECT };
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

/** Fake DOM par asal boot; rect/border/DPR sim ke options ke saath. */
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
  if (opts.border) { // styles.css: border 3px, border-box
    canvas.clientLeft = 3; canvas.clientTop = 3;
    canvas.clientWidth = opts.rect.width - 6;
    canvas.clientHeight = opts.rect.height - 6;
  }
  const evPx = (id, cx, cy) => ({ pointerId: id, clientX: cx, clientY: cy, preventDefault() {} });
  const ev = (id, x, y) => evPx(id, x * 32 + 16, y * 32 + 16);
  return {
    app, els, canvas,
    down: (id, x, y) => canvas.fire('pointerdown', ev(id, x, y)),
    move: (id, x, y) => canvas.fire('pointermove', ev(id, x, y)),
    up: (id, x, y) => canvas.fire('pointerup', ev(id, x, y)),
    downPx: (id, cx, cy) => canvas.fire('pointerdown', evPx(id, cx, cy)),
    movePx: (id, cx, cy) => canvas.fire('pointermove', evPx(id, cx, cy)),
    upPx: (id, cx, cy) => canvas.fire('pointerup', evPx(id, cx, cy)),
    tool: (name) => toolBtns.find((b) => b.dataset.tool === name).click(),
    tile: (x, y) => app.editor.game.layers.solid[y * app.editor.game.width + x],
    entityAt: (x, y) => app.editor.game.entities.find((e) => e.x === x && e.y === y),
    resize: (id) => els.get('level-size').fire('change', { target: { value: id } }),
    zoomIn: () => els.get('zoom-in').click(),
    panToggle: () => els.get('pan-toggle').click(),
    snapshot: () => [...app.editor.game.layers.solid],
  };
}
const rowTiles = (h, y, x0, x1) =>
  Array.from({ length: x1 - x0 + 1 }, (_, i) => h.tile(x0 + i, y));
/** Canvas-internal px -> client coords, diye gaye rect ke hisaab se. */
const clientOf = (rect, cx, cy) => ({
  x: rect.left + (cx / VIEW.w) * rect.width,
  y: rect.top + (cy / VIEW.h) * rect.height,
});

// ------------------------------------------------- pure: level kinare
test('har level size: dikhai dene wale kone ke tile sahi (phone rect)', () => {
  // Fractional offset wala phone rect: CSS 360x157.5, page par khiska.
  const rect = { left: 12.5, top: 200.25, width: 360, height: 157.5 };
  const corners = {
    chhota: [[0, 0], [19, 0], [0, 11], [19, 11]],
    beech: [[0, 0], [31, 0], [0, 13], [31, 13]],
    // Bada 48x16 canvas se bada hai: scale 1 pan 0 par sirf 32x14
    // dikhta hai; (47,15) pan karke aata hai (neeche app test).
    bada: [[0, 0], [31, 0], [0, 13], [31, 13]],
  };
  for (const size of LEVEL_SIZES) {
    for (const [tx, ty] of corners[size.id]) {
      assert.ok(tx < size.width && ty < size.height, `${size.id} kone level mein`);
      const c = clientOf(rect, tx * 32 + 16, ty * 32 + 16); // tile beech
      assert.deepEqual(tileAtScreen(createZoom(), c, rect, VIEW), { x: tx, y: ty },
        `${size.id} (${tx},${ty})`);
      // Tile ke andar ke chaaro kone ke paas bhi wahi tile.
      for (const [ox, oy] of [[0.01, 0.01], [31.99, 0.01], [0.01, 31.99], [31.99, 31.99]]) {
        const p = clientOf(rect, tx * 32 + ox, ty * 32 + oy);
        assert.deepEqual(tileAtScreen(createZoom(), p, rect, VIEW), { x: tx, y: ty },
          `${size.id} (${tx},${ty}) offset ${ox},${oy}`);
      }
    }
  }
});

test('fractional / negative / overflow coords: floor sahi, wrap nahi', () => {
  const cases = [
    [{ x: 0, y: 0 }, { x: 0, y: 0 }],
    [{ x: 31.999, y: 31.999 }, { x: 0, y: 0 }],
    [{ x: 32, y: 32 }, { x: 1, y: 1 }], // boundary = agla tile
    [{ x: 511.9, y: 223.9 }, { x: 15, y: 6 }],
    [{ x: 512.1, y: 224.1 }, { x: 16, y: 7 }],
    [{ x: 1023.999, y: 447.999 }, { x: 31, y: 13 }],
    [{ x: 1024, y: 448 }, { x: 32, y: 14 }], // canvas ke theek bahar
    [{ x: -0.001, y: -0.001 }, { x: -1, y: -1 }],
    [{ x: -32, y: -32 }, { x: -1, y: -1 }],
    [{ x: -32.001, y: -64 }, { x: -2, y: -2 }],
    [{ x: 1e9, y: 1e9 }, { x: 31250000, y: 31250000 }],
    [{ x: -1e9, y: -1e9 }, { x: -31250000, y: -31250000 }],
  ];
  for (const [p, want] of cases) {
    assert.deepEqual(tileAtScreen(createZoom(), p, RECT, VIEW), want, JSON.stringify(p));
  }
  // Hostile: null, crash nahi (caller ignore karega).
  for (const p of [{ x: NaN, y: 0 }, { x: Infinity, y: 0 }, { x: '5', y: 5 },
    { x: 5 }, null, undefined, 42]) {
    assert.equal(tileAtScreen(createZoom(), p, RECT, VIEW), null, JSON.stringify(p));
  }
  for (const r of [{ ...RECT, width: 0 }, { ...RECT, height: -1 },
    { ...RECT, left: NaN }, null]) {
    assert.equal(tileAtScreen(createZoom(), { x: 1, y: 1 }, r, VIEW), null);
  }
  assert.equal(tileAtScreen(createZoom(), { x: 1, y: 1 }, RECT, { w: 0, h: 448 }), null);
  assert.equal(screenToWorld(createZoom(), { x: 1, y: 1 }, RECT, null), null);
});

test('CSS size vs backing size: relative tap har size par wahi tile', () => {
  const rects = [
    { left: 0, top: 0, width: 360, height: 157.5 }, // phone
    { left: 0, top: 0, width: 512, height: 224 }, // aadha
    { left: 0, top: 0, width: 2048, height: 896 }, // dugna CSS
    { left: 7.75, top: 33.5, width: 333, height: 145.6875 }, // fractional
    { left: 0, top: 0, width: 512, height: 448 }, // x sikuda (non-uniform)
    { left: 0, top: 0, width: 2048, height: 224 }, // y sikuda
  ];
  for (const rect of rects) {
    for (const [cx, cy, tx, ty] of [
      [512, 224, 16, 7], [256, 112, 8, 3], [1008, 432, 31, 13], [16, 16, 0, 0],
    ]) {
      assert.deepEqual(tileAtScreen(createZoom(), clientOf(rect, cx, cy), rect, VIEW),
        { x: tx, y: ty }, `rect ${rect.width}x${rect.height} canvas ${cx},${cy}`);
    }
  }
});

test('zoom+pan pure: bada far corner (47,15), round-trip tile identity', () => {
  // 3x, pan max par: visible window level ke far corner par khatm.
  const z3 = createZoom({ scale: 3, panX: 1536 - 1024 / 3, panY: 512 - 448 / 3 });
  assert.deepEqual(tileAtScreen(z3, { x: 1023, y: 447 }, RECT, VIEW), { x: 47, y: 15 });
  assert.deepEqual(tileAtScreen(z3, { x: 0, y: 0 }, RECT, VIEW),
    { x: Math.floor(z3.panX / 32), y: Math.floor(z3.panY / 32) });
  // Har zoom/pan/CSS combo mein tile-beech ka screen point wapas
  // usi tile par aaye (worldToScreen <-> tileAtScreen ulta-sidha).
  const rect = { left: 12.5, top: 200.25, width: 360, height: 157.5 };
  for (const z of [
    createZoom(),
    createZoom({ scale: 1.5, panX: 170.67, panY: 74.67 }),
    createZoom({ scale: 2.25, panX: 400, panY: 150 }),
    createZoom({ scale: 3, panX: 900, panY: 300 }),
  ]) {
    for (const [tx, ty] of [[0, 0], [16, 7], [31, 13], [47, 15]]) {
      const s = worldToScreen(z, { x: tx * 32 + 16, y: ty * 32 + 16 }, rect, VIEW);
      assert.deepEqual(tileAtScreen(z, s, rect, VIEW), { x: tx, y: ty },
        `scale ${z.scale} tile ${tx},${ty}`);
    }
  }
});

// ------------------------------------------------------- FIXED J: border
test('FIXED J: 3px border ke saath dikhai tile hi range (phone sim)', () => {
  // Asli layout: border-box, CSS width 336 (360 screen - padding),
  // content 330x144.375, ek tile = 10.3125 CSS px.
  const rect = { left: 12, top: 100, width: 336, height: 150.375 };
  const content = { left: 15, top: 103, width: 330, height: 144.375 };
  const tapDisplayed = (h, tx, ty, fx = 0.5, fy = 0.5) => {
    const c = clientOf(content, tx * 32 + 32 * fx, ty * 32 + 32 * fy);
    h.downPx(1, c.x, c.y); h.upPx(1, c.x, c.y);
  };
  const a = bootFake({ rect, border: true });
  tapDisplayed(a, 0, 0, 0.97, 0.5); // tile (0,0) ke daayein kinare ke paas
  assert.equal(a.tile(0, 0), 1, 'dikhai (0,0) range');
  assert.equal(a.tile(1, 0), 0, 'purana border bug: (1,0) rangta tha');

  const b = bootFake({ rect, border: true });
  tapDisplayed(b, 31, 12, 0.03, 0.5); // tile (31,12) ke baayein kinare ke paas
  assert.equal(b.tile(31, 12), 1, 'dikhai (31,12) range');
  assert.equal(b.tile(30, 12), 0, 'purana border bug: (30,12) rangta tha');

  const c = bootFake({ rect, border: true }); // border ke saath drag bhi
  const from = clientOf(content, 16, 16), to = clientOf(content, 3 * 32 + 16, 16);
  c.downPx(1, from.x, from.y); c.movePx(1, to.x, to.y); c.upPx(1, to.x, to.y);
  assert.deepEqual(rowTiles(c, 0, 0, 3), [1, 1, 1, 1], 'border drag 0..3');
  assert.equal(c.tile(4, 0), 0);

  const d = bootFake({ rect, border: true }); // entity tap bhi dikhai tile par
  d.tool('entity'); tapDisplayed(d, 0, 0, 0.97, 0.5);
  assert.equal(d.entityAt(0, 0)?.type, 'coin');
  assert.equal(d.entityAt(1, 0), undefined);

  // Ajeeb DOM (clientWidth rect se bada): purana rect fallback, crash nahi.
  const e = bootFake({ rect });
  e.canvas.clientLeft = 3; e.canvas.clientTop = 3;
  e.canvas.clientWidth = 9999; e.canvas.clientHeight = 9999;
  e.downPx(1, rect.left + rect.width / 2, rect.top + rect.height / 2);
  e.upPx(1, 0, 0);
  assert.equal(e.tile(16, 7), 1, 'fallback par beech tap sahi tile');
});

// ------------------------------------------------- FIXED K: resize + zoom
test('FIXED K: zoom/pan ke baad level chhota — tap phir lagti hai', () => {
  const h = bootFake();
  h.resize('bada'); h.zoomIn(); h.zoomIn(); h.zoomIn(); // 3x
  h.panToggle(); h.downPx(1, 900, 400); h.movePx(1, -9000, -9000); h.upPx(1, -9000, -9000);
  h.tool('paint'); // pan off
  h.resize('chhota'); // pan (1195,363) chhota (640x384) ke bahar tha
  const before = h.snapshot();
  h.downPx(1, 512, 224); h.upPx(1, 512, 224); // beech tap
  const changed = h.snapshot().map((v, i) => (v !== before[i] ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(changed, [9 * 20 + 14], 'beech tap tile (14,9) par, khaali aasmaan nahi');

  const s = bootFake(); // scale 1 pan bhi: bada far pan -> beech wala
  s.resize('bada');
  s.panToggle(); s.downPx(1, 900, 400); s.movePx(1, 388, 336); s.upPx(1, 388, 336);
  s.tool('paint');
  s.resize('beech'); // pan (512,64) beech (1024x448 = view) ke bahar tha
  s.downPx(1, 512, 224); s.upPx(1, 512, 224);
  assert.equal(s.tile(16, 7), 1, 'beech tap (16,7) range');
  assert.equal(s.tile(24, 7), 0, 'purani pan jagah par stray nahi');
});

// ------------------------------------------------------ app: level kinare
test('app: har level ke kone + level ke bahar sky tap kuch na kare', () => {
  const chhota = bootFake(); chhota.resize('chhota');
  chhota.down(1, 19, 0); chhota.up(1, 19, 0);
  chhota.down(1, 0, 0); chhota.up(1, 0, 0);
  chhota.down(1, 19, 10); chhota.up(1, 19, 10);
  assert.equal(chhota.tile(19, 0), 1); assert.equal(chhota.tile(0, 0), 1);
  assert.equal(chhota.tile(19, 10), 1); assert.equal(chhota.tile(18, 0), 0);
  const snap = chhota.snapshot(); // canvas mein dikhai sky (level ke bahar)
  chhota.down(1, 25, 5); chhota.move(1, 28, 5); chhota.up(1, 28, 5);
  assert.deepEqual(chhota.snapshot(), snap, 'sky drag se kuch na range, wrap nahi');

  const beech = bootFake();
  beech.down(1, 31, 0); beech.up(1, 31, 0);
  beech.down(1, 0, 12); beech.up(1, 0, 12);
  assert.equal(beech.tile(31, 0), 1); assert.equal(beech.tile(30, 0), 0);
  assert.equal(beech.tile(0, 12), 1);

  const bada = bootFake(); bada.resize('bada');
  bada.downPx(1, 1008, 176); bada.upPx(1, 1008, 176); // canvas daayein kinara
  assert.equal(bada.tile(31, 5), 1, 'pan 0 par daayein kinara tile 31');
  assert.equal(bada.tile(47, 5), 0, 'tile 47 bina pan ke na range');
  bada.panToggle(); bada.downPx(1, 900, 400); bada.movePx(1, 388, 336); bada.upPx(1, 388, 336);
  bada.tool('paint');
  bada.downPx(1, 1008, 400); bada.upPx(1, 1008, 400); // far corner ke paas
  assert.equal(bada.tile(47, 14), 1, 'pan ke baad far corner (47,14)');
  assert.equal(bada.tile(46, 14), 0);
});

// --------------------------------------------------- app: CSS size + DPR
test('app: CSS size badle to bhi wahi tile (phone/aadha/dugna/fractional)', () => {
  const rects = [
    { left: 0, top: 0, width: 360, height: 157.5 },
    { left: 0, top: 0, width: 512, height: 224 },
    { left: 0, top: 0, width: 2048, height: 896 },
    { left: 7.75, top: 33.5, width: 333, height: 145.6875 },
  ];
  for (const rect of rects) {
    const h = bootFake({ rect });
    const center = clientOf(rect, 512, 224), quarter = clientOf(rect, 256, 112);
    h.downPx(1, center.x, center.y); h.upPx(1, center.x, center.y);
    h.downPx(1, quarter.x, quarter.y); h.upPx(1, quarter.x, quarter.y);
    assert.equal(h.tile(16, 7), 1, `beech rect ${rect.width}`);
    assert.equal(h.tile(8, 3), 1, `quarter rect ${rect.width}`);
    assert.equal(h.tile(17, 7), 2, 'bagal wala platform na range');
    assert.equal(h.tile(9, 3), 0);
  }
});

test('app: devicePixelRatio sim — backing wahi, tile wahi, dpr cap 2', () => {
  for (const dpr of [1, 1.5, 2, 2.625, 3]) {
    const h = bootFake({ dpr });
    assert.equal(h.canvas.width, 1024, `dpr ${dpr} backing width`);
    assert.equal(h.canvas.height, 448, `dpr ${dpr} backing height`);
    assert.ok(Number(h.canvas.dataset.dpr) <= 2, `dpr ${dpr} cap`);
    h.down(1, 2, 8); h.move(1, 6, 8); h.up(1, 6, 8);
    assert.deepEqual(rowTiles(h, 8, 2, 6), [1, 1, 1, 1, 1], `dpr ${dpr} drag`);
    assert.equal(h.tile(7, 8), 0);
  }
});

// ------------------------------------------------------ app: drag disha
test('drag har disha: 8 compass + shallow/steep, ek move, gap-free', () => {
  const ends = [
    [6, 0], [-6, 0], [0, 4], [0, -4], // seedha chaaro disha
    [5, 4], [5, -4], [-5, 4], [-5, -4], // tedha chaaro kone
    [6, 2], [-6, -2], [2, 4], [-2, -4], // shallow / steep ulta bhi
  ];
  for (const [dx, dy] of ends) {
    const h = bootFake();
    const before = h.snapshot();
    h.down(1, 16, 5); h.move(1, 16 + dx, 5 + dy); h.up(1, 16 + dx, 5 + dy);
    const W = h.app.editor.game.width;
    const changed = h.snapshot()
      .map((v, i) => (v !== before[i] ? { x: i % W, y: Math.floor(i / W) } : null))
      .filter(Boolean);
    assert.equal(changed.length, Math.max(Math.abs(dx), Math.abs(dy)) + 1,
      `disha ${dx},${dy} tile ginti`);
    assert.ok(changed.some((t) => t.x === 16 && t.y === 5), 'shuru tile');
    assert.ok(changed.some((t) => t.x === 16 + dx && t.y === 5 + dy), 'aakhri tile');
    // 8-connected chain: shuru se BFS saare changed tile tak pahunche.
    const key = (t) => `${t.x},${t.y}`;
    const set = new Set(changed.map(key));
    const seen = new Set(['16,5']); const queue = [{ x: 16, y: 5 }];
    while (queue.length) {
      const t = queue.pop();
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const n = { x: t.x + ox, y: t.y + oy };
        if (set.has(key(n)) && !seen.has(key(n))) { seen.add(key(n)); queue.push(n); }
      }
    }
    assert.equal(seen.size, changed.length, `disha ${dx},${dy} gap`);
  }
});

test('app: fractional tap + negative se andar drag, wrap nahi', () => {
  const a = bootFake();
  a.downPx(1, 511.9, 223.9); a.upPx(1, 511.9, 223.9);
  assert.equal(a.tile(15, 6), 1, 'boundary se theek pehle tile (15,6)');
  assert.equal(a.tile(16, 7), 2, 'platform na range');
  const b = bootFake();
  b.downPx(1, 512, 224); b.upPx(1, 512, 224);
  assert.equal(b.tile(16, 7), 1, 'boundary par agla tile (16,7)');

  const c = bootFake(); // canvas ke baayein bahar down, andar drag
  c.downPx(1, -16, 272); c.movePx(1, 80, 272); c.upPx(1, 80, 272);
  assert.deepEqual(rowTiles(c, 8, 0, 2), [1, 1, 1], 'kinare se andar line poori');
  assert.equal(c.tile(3, 8), 0);
  assert.equal(c.tile(31, 7), 0, 'x=-1 wrap karke pichhli row na range');
});

// ----------------------------------------------------- app: zoom/pan/pinch
test('app: pan-mode drag ke baad paint khiski hui jagah par', () => {
  const h = bootFake();
  h.zoomIn(); // 1.5x, beech tile (16,7)
  h.panToggle();
  h.downPx(1, 512, 224); h.movePx(1, 464, 224); h.upPx(1, 464, 224); // 48px baayein
  h.tool('paint');
  h.downPx(1, 520, 224); h.upPx(1, 520, 224); // pan ke baad tile 17 ke neeche
  assert.equal(h.tile(17, 7), 1, 'pan ke baad sahi tile');
  assert.equal(h.tile(18, 7), 2, 'bagal wala platform na range');
});

test('FIXED L: pinch zoom 2x — move order jo bhi, beech tile wahi', () => {
  // Ungliyan ek-ek karke move hoti hain; dono order mein aakhri
  // position wahi (288/736, doori 448 = 2x, beech 512) hai, to view
  // bhi wahi hona chahiye. Purana incremental pan ek order mein
  // beech ko tile (15,7) par drift kar deta tha.
  for (const order of [[1, 2], [2, 1]]) {
    const h = bootFake();
    h.downPx(1, 400, 224); h.downPx(2, 624, 224); // do ungli, doori 224
    for (const id of order) h.movePx(id, id === 1 ? 288 : 736, 224);
    h.upPx(1, 288, 224); h.upPx(2, 736, 224);
    h.downPx(1, 512, 224); h.upPx(1, 512, 224); // beech ab bhi tile (16,7)
    assert.equal(h.tile(16, 7), 1, `order ${order} pinch ke baad beech tile`);
    assert.equal(h.tile(15, 7), 2, `order ${order} drift wala tile na range`);
    h.downPx(1, 608, 224); h.upPx(1, 608, 224); // 2x par ek tile = 64px
    assert.equal(h.tile(17, 7), 1, `order ${order} pinch 2x par agla tile`);
    assert.equal(h.tile(18, 7), 2, 'usse agla platform na range');
  }
  // Pinch + saath mein khiskana: beech 512 -> 576, scale 2x.
  // Shuru-beech ke neeche wala tile (16,7) naye beech ke neeche rahe.
  const h = bootFake();
  h.downPx(1, 400, 224); h.downPx(2, 624, 224);
  h.movePx(1, 352, 224); h.movePx(2, 800, 224); // doori 448, beech 576
  h.upPx(1, 352, 224); h.upPx(2, 800, 224);
  h.downPx(1, 584, 224); h.upPx(1, 584, 224);
  assert.equal(h.tile(16, 7), 1, 'pinch+khiskao: beech tile saath chala');
  h.downPx(1, 648, 224); h.upPx(1, 648, 224);
  assert.equal(h.tile(17, 7), 1, 'pinch+khiskao: agla tile');
  assert.equal(h.tile(15, 7), 2, 'pinch+khiskao: peeche wala na range');
});
