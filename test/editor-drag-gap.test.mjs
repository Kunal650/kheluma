// Wave 29 Task 208: editor drag gap ki gehri jaanch.
// Wave 28 (touch-audit-wave28) ne tez seedha/45° drag + tileLine basic
// pin kiya tha; yahan usse aage: ulta/steep/shallow diagonal, disha
// badalna, kinare se bahar jaakar wapas, erase/entity/fill drag, zoom
// par sahi tile, beech-drag dusri ungli, hostile coords.
// Probe se mile asal bug (sab FIXED, neeche pin):
//  G. Bada (48x16) / chhota (20x12) level par drag GALAT tile rangta
//     tha: canvasTile level size se map karta tha, renderer canvas
//     (1024x448) par draw karta hai — center tap bada par dikhai tile
//     (16,7) ki jagah (24,8), chhota par (10,6) rangta tha.
//  H. Kinare se bahut bahar drag (pointer capture, dusri screen) par
//     tileLine cap sirf aakhri tile deta tha — kinare tak gap, wapas
//     aane par bhi gap. Ab tileLineInBounds clip karke line deta hai.
//  I. NaN coord wali move {-1,-1} fallback se kone tak stray line
//     kheench deti thi. Ab galat coord ignore, drag wahi se aage.
// Real phone / asal ungli UNTESTED — fake-DOM sim hai, users 0, ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../src/app.js';
import { tileLine, tileLineInBounds } from '../src/editor.js';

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

/** Fake DOM par asal boot; helper tile coords + raw canvas px dono mein. */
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
  const evPx = (id, cx, cy) => ({ pointerId: id, clientX: cx, clientY: cy, preventDefault() {} });
  const ev = (id, x, y) => evPx(id, x * 32 + 16, y * 32 + 16);
  return {
    app, els,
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
    zoomReset: () => els.get('zoom-reset').click(),
  };
}
const rowTiles = (h, y, x0, x1) =>
  Array.from({ length: x1 - x0 + 1 }, (_, i) => h.tile(x0 + i, y));

// ------------------------------------------------------------- tileLine
test('tileLine property: har disha mein 8-connected, sire sahi, lambai max+1', () => {
  const segs = [
    [0, 0, 9, 3], [9, 3, 0, 0], // shallow + ulta
    [2, 1, 4, 12], [4, 12, 2, 1], // steep + ulta
    [10, 10, 2, 3], [2, 3, 10, 10], // diagonal dono disha
    [5, 12, 5, 1], [12, 5, 1, 5], // seedha ulta (khada/aada)
    [0, 13, 31, 0], [31, 0, 0, 13], // poora map tedha
    [7, 7, 7, 7], // ek tile
  ];
  for (const [x0, y0, x1, y1] of segs) {
    const line = tileLine(x0, y0, x1, y1);
    assert.deepEqual(line[0], { x: x0, y: y0 }, `shuru ${x0},${y0}`);
    assert.deepEqual(line[line.length - 1], { x: x1, y: y1 }, `aakhir ${x1},${y1}`);
    assert.equal(line.length, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 1,
      `lambai ${x0},${y0}->${x1},${y1}`);
    for (let i = 1; i < line.length; i++) {
      const dx = line[i].x - line[i - 1].x, dy = line[i].y - line[i - 1].y;
      assert.ok(Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx || dy),
        `gap/jump ${JSON.stringify(line[i - 1])}->${JSON.stringify(line[i])}`);
      // Disha kabhi ulti nahi: har kadam nishane ki taraf ya seedha.
      assert.ok(dx === 0 || Math.sign(dx) === Math.sign(x1 - x0), 'x disha ulti');
      assert.ok(dy === 0 || Math.sign(dy) === Math.sign(y1 - y0), 'y disha ulti');
    }
  }
});

test('FIXED H (unit): tileLineInBounds clip karta hai, bahar wala kata', () => {
  // Map ke andar: tileLine jaisa hi.
  assert.deepEqual(tileLineInBounds(2, 8, 9, 8, 32, 14), tileLine(2, 8, 9, 8));
  // Bahut bahar exit: kinare (31) tak poori line, cap wala gap nahi.
  const exit = tileLineInBounds(2, 8, 312500, 8, 32, 14);
  assert.deepEqual(exit.map((t) => t.x), Array.from({ length: 31 }, (_, i) => i + 2));
  assert.ok(exit.every((t) => t.y === 8));
  // Bahut bahar se wapas: kinare se andar tak poori line.
  const back = tileLineInBounds(312500, 8, 24, 8, 32, 14);
  assert.deepEqual(back.map((t) => t.x), [32, 31, 30, 29, 28, 27, 26, 25, 24]);
  // Dono sire bahar, beech mein map cross: sirf map wala hissa.
  const cross = tileLineInBounds(-100, 5, 100, 5, 32, 14);
  assert.ok(cross.length >= 32 && cross.every((t) => t.y === 5 && t.x >= -1 && t.x <= 32));
  assert.ok(cross.some((t) => t.x === 0) && cross.some((t) => t.x === 31));
  // Poora segment bahar (ek hi taraf): kuch nahi.
  assert.deepEqual(tileLineInBounds(40, 2, 40, 9, 32, 14), []);
  assert.deepEqual(tileLineInBounds(-9, -9, -3, -3, 32, 14), []);
  // Tedha far exit: endpoint kinare ke paas, line chhoti (stray nahi).
  const diag = tileLineInBounds(28, 8, 312500, 1008, 32, 14);
  assert.ok(diag.length <= 6 && diag.every((t) => t.y >= 7 && t.y <= 9),
    `tedha clip ${JSON.stringify(diag)}`);
  // Hostile: crash nahi, khaali.
  for (const args of [[NaN, 0, 3, 0, 32, 14], [0, 0, 3, 0, 0, 14],
    [0, 0, 3, 0, 32, -1], [0.5, 0, 3, 0, 32, 14], [0, 0, 3, 0, 'x', 14]]) {
    assert.deepEqual(tileLineInBounds(...args), []);
  }
});

// ---------------------------------------------------------- paint drag
test('tez ulta diagonal + steep + shallow drag: ek move mein gap nahi', () => {
  const rev = bootFake(); // neeche-daayein se upar-baayein, ek hi move
  rev.down(1, 10, 6); rev.move(1, 4, 0); rev.up(1, 4, 0);
  for (let i = 0; i <= 6; i++) assert.equal(rev.tile(10 - i, 6 - i), 1, `ulta diag ${10 - i},${6 - i}`);
  assert.equal(rev.tile(9, 6), 0, 'line ke bagal wala tile na range');
  assert.equal(rev.tile(10, 5), 0);

  const steep = bootFake(); // khada tedha: har row mein tile, kul 12
  steep.down(1, 4, 1); steep.move(1, 6, 12); steep.up(1, 6, 12);
  let painted = 0;
  for (let y = 1; y <= 12; y++) {
    const inRow = [4, 5, 6].filter((x) => steep.tile(x, y) === 1).length;
    assert.ok(inRow >= 1, `steep row ${y} khaali (gap)`);
    painted += inRow;
  }
  assert.equal(painted, 12, 'steep line ke exactly 12 tile');
  assert.equal(steep.tile(4, 1), 1); assert.equal(steep.tile(6, 12), 1);

  const shallow = bootFake(); // leta tedha: har column mein tile
  shallow.down(1, 2, 4); shallow.move(1, 20, 6); shallow.up(1, 20, 6);
  for (let x = 2; x <= 20; x++) {
    assert.ok([4, 5, 6].some((y) => shallow.tile(x, y) === 1), `shallow column ${x} gap`);
  }
  assert.equal(shallow.tile(2, 4), 1); assert.equal(shallow.tile(20, 6), 1);
  assert.equal(shallow.tile(11, 3), 0, 'line se upar stray nahi');
});

test('disha badalna + backtrack + alag stroke: line jude, stroke na jude', () => {
  const h = bootFake();
  h.down(1, 2, 2); h.move(1, 9, 2); h.move(1, 9, 6); h.move(1, 4, 6); // ┐ phir baayein
  h.move(1, 9, 6); // apni hi line par backtrack
  h.up(1, 9, 6);
  assert.deepEqual(rowTiles(h, 2, 2, 9), Array(8).fill(1));
  assert.deepEqual([3, 4, 5, 6].map((y) => h.tile(9, y)), [1, 1, 1, 1]);
  assert.deepEqual(rowTiles(h, 6, 4, 9), Array(6).fill(1));
  assert.equal(h.tile(5, 4), 0, 'kone ke andar ka hissa khaali rahe');
  // Dusra stroke door se: pehle se jodne wali line NA bane.
  h.down(1, 20, 11); h.move(1, 24, 11); h.up(1, 24, 11);
  assert.deepEqual(rowTiles(h, 11, 20, 24), Array(5).fill(1));
  assert.equal(h.tile(15, 8), 0, 'do stroke ke beech stray line');
  assert.equal(h.tile(14, 9), 0);
});

test('kinare se bahar jaakar wapas: crash nahi, wrap nahi, gap nahi', () => {
  // Daayein bahar, bahar hi neeche, phir wapas andar.
  const r = bootFake();
  r.down(1, 28, 8); r.move(1, 36, 8); r.move(1, 36, 2); r.move(1, 28, 2); r.up(1, 28, 2);
  assert.deepEqual(rowTiles(r, 8, 28, 31), [1, 1, 1, 1], 'daayein kinara poora');
  assert.deepEqual(rowTiles(r, 2, 28, 31), [1, 1, 1, 1], 'wapas aane wali row poori');
  assert.equal(r.tile(0, 9), 0, 'x=32 wrap karke agli row na range');
  assert.equal(r.tile(31, 5), 0, 'bahar ghumne se andar khadi line na bane');

  // Baayein bahar, bahar hi neeche, wapas.
  const l = bootFake();
  l.down(1, 3, 4); l.move(1, -6, 4); l.move(1, -6, 7); l.move(1, 3, 7); l.up(1, 3, 7);
  assert.deepEqual(rowTiles(l, 4, 0, 3), [1, 1, 1, 1]);
  assert.deepEqual(rowTiles(l, 7, 0, 3), [1, 1, 1, 1]);
  assert.equal(l.tile(31, 3), 0, 'x=-1 wrap karke pichhli row na range');
  assert.equal(l.tile(0, 5), 0, 'bahar wali khadi line andar na aaye');

  // Upar bahar, bahar hi daayein, wapas.
  const t = bootFake();
  t.down(1, 20, 2); t.move(1, 20, -6); t.move(1, 24, -6); t.move(1, 24, 2); t.up(1, 24, 2);
  assert.deepEqual([0, 1, 2].map((y) => t.tile(20, y)), [1, 1, 1]);
  assert.deepEqual([0, 1, 2].map((y) => t.tile(24, y)), [1, 1, 1]);
  assert.equal(t.tile(22, 0), 0, 'upar bahar ghumne se top row na range');

  // Neeche bahar, bahar hi daayein, wapas.
  const b = bootFake();
  b.down(1, 5, 11); b.move(1, 5, 20); b.move(1, 9, 20); b.move(1, 9, 11); b.up(1, 9, 11);
  assert.deepEqual([11, 12].map((y) => b.tile(5, y)), [1, 1]);
  assert.deepEqual([11, 12].map((y) => b.tile(9, y)), [1, 1]);
  // Bottom row (13) demo ki zameen pehle se hai; bahar wali aadi line
  // row 12 par shortcut na banaye.
  assert.equal(b.tile(7, 12), 0, 'neeche bahar ghumne se shortcut na bane');
  assert.equal(b.tile(5, 0), 0, 'y=14 wrap karke top na range');
});

test('FIXED H: bahut bahar drag + wapas — kinare tak gap-free, stray nahi', () => {
  const h = bootFake();
  h.down(1, 2, 8); h.movePx(1, 10000000, 272); // dusri screen tak
  assert.deepEqual(rowTiles(h, 8, 2, 31), Array(30).fill(1),
    'cap wala gap: kinare tak ke tile chhoote');
  h.move(1, 24, 8); h.up(1, 24, 8); // wapas andar, pehle se ranga hai
  assert.deepEqual(rowTiles(h, 8, 24, 31), Array(8).fill(1));

  const back = bootFake(); // bahar jaakar dusri jagah se re-enter
  back.down(1, 28, 8); back.movePx(1, 10000000, 272);
  back.move(1, 24, 10); back.up(1, 24, 10);
  assert.equal(back.tile(31, 8), 1);
  assert.equal(back.tile(24, 10), 1, 're-entry wala tile range');
  assert.ok([8, 9, 10].some((y) => back.tile(27, y) === 1), 're-entry line mein gap');

  const diag = bootFake(); // tedha bahut bahar: kinare wali row hi range
  diag.down(1, 28, 8); diag.movePx(1, 10000000, 272 + 32000); diag.upPx(1, 10000000, 32272);
  assert.deepEqual(rowTiles(diag, 8, 28, 31), [1, 1, 1, 1]);
  assert.deepEqual(rowTiles(diag, 9, 28, 31), [0, 0, 0, 0], 'tedhe clip se stray row');
  assert.equal(diag.tile(20, 8), 0);
});

test('FIXED I: NaN/Infinity coord wali move stray line nahi, drag aage badhe', () => {
  const h = bootFake();
  h.down(1, 20, 2); h.movePx(1, NaN, NaN); h.movePx(1, Infinity, 80);
  h.move(1, 22, 2); h.up(1, 22, 2);
  assert.deepEqual(rowTiles(h, 2, 20, 22), [1, 1, 1], 'drag wahi se aage, gap nahi');
  assert.equal(h.tile(0, 0), 0, 'kone tak stray line (purana {-1,-1} bug)');
  assert.equal(h.tile(10, 1), 0);
  assert.equal(h.tile(3, 0), 0);

  const d = bootFake(); // galat coord par down, phir sahi move
  d.downPx(1, NaN, NaN); d.move(1, 6, 4); d.move(1, 9, 4); d.up(1, 9, 4);
  assert.deepEqual(rowTiles(d, 4, 6, 9), [1, 1, 1, 1]);
  assert.equal(d.tile(0, 0), 0);
  assert.equal(d.tile(3, 2), 0, 'galat down se line na jude');
});

// ---------------------------------------------------------- erase drag
test('erase-drag tez ulta: beech ke sikke + tile sab hate, gap nahi', () => {
  const h = bootFake();
  h.down(1, 3, 4); h.move(1, 9, 4); h.up(1, 9, 4); // tile row banao
  h.tool('entity');
  for (const x of [5, 6, 7]) { h.down(1, x, 4); h.up(1, x, 4); } // sikke beech mein
  h.tool('erase');
  h.down(1, 9, 4); h.move(1, 3, 4); h.up(1, 3, 4); // ek tez ulta drag
  for (const x of [5, 6, 7]) assert.equal(h.entityAt(x, 4), undefined, `sikka ${x} bacha`);
  assert.deepEqual([3, 4, 8, 9].map((x) => h.tile(x, 4)), [0, 0, 0, 0], 'tile gap-free mite');
  // Tap wala niyam pin: sikke ke neeche ki tile pehle drag mein bachi,
  // dusra drag use bhi mita de.
  assert.deepEqual([5, 6, 7].map((x) => h.tile(x, 4)), [1, 1, 1]);
  h.down(1, 3, 4); h.move(1, 9, 4); h.up(1, 9, 4);
  assert.deepEqual(rowTiles(h, 4, 3, 9), Array(7).fill(0));
});

test('erase-drag protected goal ke paar bhi jaaye, goal bacha rahe', () => {
  const h = bootFake();
  assert.equal(h.entityAt(30, 12)?.type, 'goal');
  h.down(1, 26, 12); h.move(1, 31, 12); h.up(1, 31, 12); // goal ke neeche tile row
  h.tool('erase');
  h.down(1, 26, 12); h.move(1, 31, 12); h.up(1, 31, 12);
  assert.deepEqual([26, 27, 28].map((x) => h.tile(x, 12)), [0, 0, 0]);
  assert.equal(h.entityAt(29, 12), undefined, 'darwaza hata');
  assert.equal(h.entityAt(30, 12)?.type, 'goal', 'aakhri goal protected');
  assert.equal(h.tile(31, 12), 0, 'goal ke paar wali tile bhi mite (line na ruke)');
});

// ----------------------------------------------------- entity/fill drag
test('entity drag tap-only hai (guide jaisa): drag se cheezein na bikhrein', () => {
  const h = bootFake();
  const before = h.app.editor.game.entities.length;
  h.tool('entity'); // default sikka
  h.down(1, 4, 4); h.move(1, 12, 4); h.move(1, 12, 7); h.up(1, 12, 7);
  assert.equal(h.app.editor.game.entities.length, before + 1, 'sirf ek sikka');
  assert.equal(h.entityAt(4, 4)?.type, 'coin', 'down wale tile par sikka');
  assert.equal(h.entityAt(8, 4), undefined, 'beech mein sikka nahi');
  assert.equal(h.entityAt(12, 7), undefined, 'drag ke aakhir par sikka nahi');
  h.down(1, 12, 7); h.up(1, 12, 7); // nayi tap phir kaam kare
  assert.equal(h.entityAt(12, 7)?.type, 'coin');
});

test('fill drag tap-only: deewaar ke paar drag se fill na jaaye', () => {
  const h = bootFake();
  h.down(1, 10, 0); h.move(1, 10, 13); h.up(1, 10, 13); // khadi deewaar, gap-free
  for (let y = 0; y <= 13; y++) assert.equal(h.tile(10, y), 1, `deewaar row ${y} gap`);
  h.tool('fill');
  h.down(1, 5, 4); h.move(1, 20, 4); h.up(1, 20, 4); // baayein fill, drag daayein
  assert.equal(h.tile(5, 4), 1, 'tap wali jagah bhari');
  assert.equal(h.tile(0, 0), 1, 'baayein hissa bhara');
  assert.equal(h.tile(20, 4), 0, 'drag se daayein hissa na bhare');
  assert.equal(h.tile(31, 0), 0);
});

// ---------------------------------------------------------------- zoom
test('zoom 1.5x/2.25x/3x par drag sahi tile par, gap-free; reset par wapas', () => {
  // Zoom button center ko sthir rakhta hai: canvas beech (512,224)
  // har zoom par tile (16,7) ke neeche hai. Ek tile = 32*scale px.
  const cases = [
    { clicks: 1, tilePx: 48, endTile: 20 }, // 1.5x
    { clicks: 2, tilePx: 72, endTile: 19 }, // 2.25x
    { clicks: 3, tilePx: 96, endTile: 18 }, // 3x (clamp)
  ];
  for (const { clicks, tilePx, endTile } of cases) {
    const h = bootFake();
    for (let i = 0; i < clicks; i++) h.zoomIn();
    h.downPx(1, 512, 224);
    h.movePx(1, 512 + tilePx * (endTile - 16), 224); // ek tez move
    h.upPx(1, 512 + tilePx * (endTile - 16), 224);
    assert.deepEqual(rowTiles(h, 7, 16, endTile), Array(endTile - 15).fill(1),
      `${clicks} zoom-click drag 16..${endTile}`);
    assert.equal(h.tile(15, 7), 2, 'bagal wala purana platform na range');
    assert.equal(h.tile(endTile + 1, 7), 0, 'aakhir se aage na range');
  }
  const h = bootFake(); // reset ke baad 1x mapping wapas
  h.zoomIn(); h.zoomIn(); h.zoomReset();
  h.down(1, 2, 8); h.move(1, 6, 8); h.up(1, 6, 8);
  assert.deepEqual(rowTiles(h, 8, 2, 6), Array(5).fill(1));
});

test('zoom par kinare se bahar drag: map kinare tak gap-free', () => {
  const h = bootFake();
  h.zoomIn(); h.zoomIn(); h.zoomIn(); // 3x, beech tile (16,7)
  h.downPx(1, 512, 224); h.movePx(1, 4000, 224); h.upPx(1, 4000, 224);
  assert.deepEqual(rowTiles(h, 7, 16, 31), Array(16).fill(1),
    '3x par bahar drag kinare tak poora');
  assert.equal(h.tile(15, 7), 2);
});

test('FIXED G: bada/chhota level par drag dikhai dene wale tile par', () => {
  const bada = bootFake();
  bada.resize('bada'); // 48x16; canvas beech par dikhai tile (16,7)
  bada.downPx(1, 512, 224); bada.movePx(1, 640, 224); bada.upPx(1, 640, 224);
  assert.deepEqual(rowTiles(bada, 7, 16, 20), Array(5).fill(1), 'bada: 16..20 range');
  assert.equal(bada.tile(24, 8), 0, 'purana galat tile (24,8) na range');
  assert.equal(bada.tile(21, 7), 0);

  const chhota = bootFake();
  chhota.resize('chhota'); // 20x12; beech tile (16,7), daayein kinara 19
  chhota.downPx(1, 512, 224); chhota.movePx(1, 640, 224); chhota.upPx(1, 640, 224);
  assert.deepEqual(rowTiles(chhota, 7, 16, 19), Array(4).fill(1), 'chhota: 16..19 range');
  assert.equal(chhota.tile(10, 6), 0, 'purana galat tile (10,6) na range');

  const badaZoom = bootFake(); // bada + 1.5x zoom bhi sahi tile
  badaZoom.resize('bada'); badaZoom.zoomIn();
  badaZoom.downPx(1, 512, 224); badaZoom.movePx(1, 512 + 48 * 4, 224);
  badaZoom.upPx(1, 704, 224);
  assert.deepEqual(rowTiles(badaZoom, 7, 16, 20), Array(5).fill(1));
  assert.equal(badaZoom.tile(24, 8), 0);
});

test('zoom par entity tap sahi tile par, drag se na bikhre', () => {
  const h = bootFake();
  h.zoomIn(); // 1.5x, beech tile (16,7)
  h.tool('entity');
  h.downPx(1, 512, 224); h.movePx(1, 512 + 48 * 4, 224); h.upPx(1, 704, 224);
  assert.equal(h.entityAt(16, 7)?.type, 'coin', 'zoom par sikka sahi tile par');
  assert.equal(h.entityAt(20, 7), undefined, 'drag ke aakhir par sikka nahi');
  assert.equal(h.entityAt(24, 8), undefined);
});

// ---------------------------------------------------------- multi-touch
test('beech-drag dusri ungli: pehla drag kharab nahi, stray line nahi', () => {
  const h = bootFake();
  h.down(1, 2, 8); h.move(1, 5, 8); // pehla drag 2..5
  assert.deepEqual(rowTiles(h, 8, 2, 5), [1, 1, 1, 1]);
  h.down(2, 20, 3); // dusri ungli beech mein (pinch banta hai)
  h.move(1, 15, 8); h.move(2, 24, 3); // dono ghumein
  assert.deepEqual(rowTiles(h, 8, 2, 5), [1, 1, 1, 1], 'pehla drag salamat');
  assert.deepEqual(rowTiles(h, 8, 6, 15), Array(10).fill(0),
    'pinch move se paint line na bane');
  assert.equal(h.tile(20, 3), 0, 'dusri ungli paint na kare');
  assert.equal(h.tile(24, 3), 0);
  h.up(2, 24, 3); // dusri uthi, pehli abhi neeche (dead, jhatka-paint nahi)
  h.move(1, 18, 8);
  assert.deepEqual(rowTiles(h, 8, 6, 18), Array(13).fill(0),
    'bachi ungli khud paint dobara shuru na kare');
  h.up(1, 18, 8);
  h.down(1, 18, 8); h.move(1, 21, 8); h.up(1, 21, 8); // naya drag saaf
  assert.deepEqual(rowTiles(h, 8, 18, 21), [1, 1, 1, 1], 'naya drag gap-free');
  assert.deepEqual(rowTiles(h, 8, 2, 5), [1, 1, 1, 1], 'purana drag ab bhi salamat');
});
