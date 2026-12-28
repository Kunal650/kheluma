// Task 234: entities-cap playtest sim — bada (48x16) level exactly
// MAX_ENTITIES (2000) par: game valid rahe, validateLevel samay,
// sim jeet/haar, share/export size, aur cap ke worst mixes
// (999 enemy + 999 door, 999 platform + 999 door).
//
// Asal bug mila aur fix hua (src/sim.js): closedDoors() har clamp
// call par saare darwaze filter karta tha; 999 enemy x 2 clamp/tick
// x 999 door = ~81-183 ms/tick dev VM par (~12 fps, render se
// pehle hi). Ab darwaze tile-cell index mein hain, clamp ko sirf
// paas wale band darwaze milte hain. Vyavhaar identical hai:
// neeche pin kiye simHash fix se pehle ke hash hain.
// Naap + honest limits: docs/ENTITIES-CAP-PLAYTEST.md.
// Real phone: UNTESTED (Node numbers only, VM throttled/noisy —
// budgets whole-second aur generous hain, order-of-magnitude
// regression pakadne ke liye, millisecond CI flake ke liye nahi).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createEmptyGame,
  validateGame,
  MAX_ENTITIES,
  MAX_JSON_BYTES,
} from '../src/schema.js';
import { validateLevel } from '../src/validator.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { encodeShareLink, decodeShareHash, SHARE_URL_CAP } from '../src/share.js';
import { exportGameJSON } from '../src/transfer.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { createEditor, placeEntity } from '../src/editor.js';
import { drawGame } from '../src/renderer.js';

const W = 48;
const H = 16;

function baseGame() {
  const g = createEmptyGame({ name: 'कैप जाँच', width: W, height: H });
  const idx = (x, y) => y * W + x;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      g.layers.background[idx(x, y)] = 3;
      g.layers.foreground[idx(x, y)] = 4;
      g.layers.solid[idx(x, y)] = 0;
    }
  }
  for (let x = 0; x < W; x++) g.layers.solid[idx(x, 15)] = 1;
  [12, 9, 6, 3].forEach((y, row) => {
    const off = row % 2 ? 6 : 0;
    for (let seg = 0; seg < 4; seg++) {
      for (let x = off + seg * 12; x < Math.min(W, off + seg * 12 + 8); x++) {
        g.layers.solid[idx(x, y)] = x % 5 === 4 ? 2 : 1;
      }
    }
  });
  g.settings = { lives: 99, timeLimitSec: 0, theme: 'mela', music: 'mela-dhun' };
  g.entities = [];
  return g;
}

function maker(g) {
  const counts = {};
  return (type, x, y, props) => {
    counts[type] = (counts[type] || 0) + 1;
    const e = { id: `${type}-${counts[type]}`, type, x, y };
    if (props) e.props = props;
    g.entities.push(e);
    return e;
  };
}

// Cap par khelne layak bada level: zameen ki spine (y=14) saaf hai
// taaki sim sach mein jeete, khatra (enemy/hazard/door) upar ki
// rows par hai. Exactly 2000 entities, har type maujood.
function capPlayable() {
  const g = baseGame();
  const add = maker(g);
  add('start', 1, 14);
  add('goal', 46, 14);
  for (let x = 0; x < W; x++) add('coin', x, 14);
  for (let i = 0; i < 50; i++) {
    add('checkpoint', i % W, 14);
    add('signboard', (i * 7) % W, 14, { textHi: `बोर्ड ${i}`, textEn: `Sign ${i}` });
    add('key', (i * 3) % W, 14);
    add('switch', (i * 5) % W, 14);
  }
  let coins = W;
  let x = 0;
  while (coins < 1100) {
    add('coin', x % W, [11, 8, 5, 2, 0, 13][x % 6]);
    coins++;
    x++;
  }
  for (let i = 0; i < 200; i++) {
    add('enemy', i % W, [11, 8, 5, 2][i % 4], {
      variant: ['flyer', 'flyer', 'normal', 'guardian'][i % 4],
    });
  }
  for (let i = 0; i < 150; i++) add('hazard', i % W, [11, 8, 5, 2][i % 4]);
  for (let i = 0; i < 50; i++) add('door', (i * 11) % W, [11, 8, 5, 2][i % 4]);
  for (let i = 0; i < 98; i++) {
    add('movingPlatform', i % 40, [7, 10, 4, 1][i % 4], {
      wTiles: 3,
      distance: 2,
      active: true,
    });
  }
  x = 0;
  while (g.entities.length < MAX_ENTITIES) {
    add('coin', x % W, 13);
    x++;
  }
  return g;
}

// Worst-mix fixture: do type aadhe-aadhe, start+goal ke saath cap.
function mix(spec) {
  const g = baseGame();
  const add = maker(g);
  add('start', 1, 14);
  add('goal', 46, 14);
  for (const [type, count, propsFn] of spec) {
    for (let i = 0; i < count; i++) {
      add(type, i % W, [11, 8, 5, 2, 14][i % 5], propsFn ? propsFn(i) : undefined);
    }
  }
  return g;
}

function measure(t, label, budgetMs, fn) {
  const started = performance.now();
  const result = fn();
  const elapsedMs = performance.now() - started;
  t.diagnostic(`${label}: ${elapsedMs.toFixed(1)}ms (budget ${budgetMs}ms)`);
  assert.ok(
    elapsedMs < budgetMs,
    `${label} took ${elapsedMs.toFixed(1)}ms, budget ${budgetMs}ms — ` +
      'order-of-magnitude regression? See docs/ENTITIES-CAP-PLAYTEST.md'
  );
  return result;
}

test('cap fixture: exactly 2000 entities, schema-valid, JSON cap ke andar', () => {
  assert.equal(MAX_ENTITIES, 2000);
  const game = capPlayable();
  assert.equal(game.entities.length, MAX_ENTITIES);
  const counts = {};
  for (const e of game.entities) counts[e.type] = (counts[e.type] || 0) + 1;
  assert.deepEqual(counts, {
    start: 1,
    goal: 1,
    coin: 1300,
    checkpoint: 50,
    signboard: 50,
    key: 50,
    switch: 50,
    enemy: 200,
    hazard: 150,
    door: 50,
    movingPlatform: 98,
  });
  assert.equal(validateGame(game).ok, true);
  const jsonBytes = new TextEncoder().encode(JSON.stringify(game)).length;
  // Measured 112,456 bytes — 512 KiB cap ka ~21%.
  assert.ok(jsonBytes < MAX_JSON_BYTES / 4, `json ${jsonBytes} bytes`);
});

test('cap par validateLevel: ok, solution milta hai, samay budget mein', (t) => {
  const game = capPlayable();
  // Measured 0.2-2.9s (throttled VM, cold/warm). 10s budget sirf
  // several-x regression pakdega.
  const level = measure(t, 'validateLevel cap x1', 10000, () => validateLevel(game));
  assert.equal(level.ok, true);
  assert.equal(level.errors.length, 0);
  assert.equal(level.solutionLength, 45);
  assert.ok(level.reachableTiles > 400, `reachableTiles ${level.reachableTiles}`);
  // Upar stacked coins/platforms unreachable/unmodelled warnings
  // dete hain — cap par bhi warnings gin kar aati hain, crash nahi.
  assert.ok(level.warnings.length > 100, `warnings ${level.warnings.length}`);
  t.diagnostic(
    `warnings=${level.warnings.length} unreachable=${level.unreachable.length} ` +
      `reachable=${level.reachableTiles}`
  );
});

test('cap sim jeet: right dabaye rakho to goal, hash pin (fix se pehle wala)', (t) => {
  const state = createSim(capPlayable());
  measure(t, 'sim win run cap', 10000, () => {
    let n = 0;
    while (!state.won && !state.dead && n < 3600) {
      stepSim(state, { right: true });
      n++;
    }
  });
  assert.equal(state.won, true);
  assert.equal(state.dead, false);
  assert.equal(state.tick, 386);
  assert.equal(state.score, 46);
  assert.equal(state.lives, 99);
  assert.equal(simHash(state), '097e98d4');
});

test('cap sim haar: spine par hazard + 1 jaan to dead, wajah lives', (t) => {
  const game = capPlayable();
  game.settings.lives = 1;
  let swapped = 0;
  for (const e of game.entities) {
    if (e.type === 'coin' && e.y === 14 && e.x >= 10 && e.x < 14) {
      e.type = 'hazard';
      delete e.props;
      swapped++;
    }
  }
  assert.equal(swapped, 4);
  assert.equal(game.entities.length, MAX_ENTITIES);
  assert.equal(validateGame(game).ok, true);
  const state = createSim(game);
  measure(t, 'sim lose run cap', 10000, () => {
    let n = 0;
    while (!state.dead && !state.won && n < 3600) {
      stepSim(state, { right: true });
      n++;
    }
  });
  assert.equal(state.dead, true);
  assert.equal(state.won, false);
  assert.equal(state.tick, 71);
  assert.equal(state.lives, 0);
  assert.equal(state.lostReason, 'lives');
  assert.equal(state.score, 9);
});

test('worst mix 999 enemy + 999 door: door index banta hai, tick budget mein, hash pin', (t) => {
  const game = mix([
    ['enemy', 999, (i) => ({ variant: ['normal', 'flyer', 'guardian'][i % 3] })],
    ['door', 999],
  ]);
  assert.equal(game.entities.length, MAX_ENTITIES);
  assert.equal(validateGame(game).ok, true);

  // Deterministic guard (timing se pehle): pehle tick ke baad door
  // cell-index maujood hai aur har darwaza apne cells mein hai
  // (integer tile pos = 2x2 cells, far-edge samet). Index hata kar
  // purana full-filter wapas laane par ye fail hoga, tez machine
  // par bhi.
  const probe = createSim(game);
  stepSim(probe, { right: true });
  assert.equal(probe._doorRects.length, 999);
  assert.ok(probe._doorIndex instanceof Map, 'door cell index bana');
  // Wave 35 Task 236: index mein har geometry ka ek representative
  // hai (ids list ke saath), isliye ginti ids se hai — har darwaza
  // apne 2x2 cells mein phir bhi maujood hai.
  let indexed = 0;
  for (const cell of probe._doorIndex.values()) {
    for (const rep of cell) indexed += rep.ids.length;
  }
  assert.equal(indexed, 999 * 4);

  // Timing guard: min-of-2 batches, 150 ticks each. Fix se pehle
  // 150 ticks ~12-27s the (81-183 ms/tick); fix ke baad ~0.7-0.9s
  // throttled VM par. 6s budget dono ke beech saaf hai.
  let bestMs = Infinity;
  let lastState;
  for (let batch = 0; batch < 2; batch++) {
    const state = createSim(game);
    const started = performance.now();
    for (let i = 0; i < 150; i++) stepSim(state, { right: true });
    bestMs = Math.min(bestMs, performance.now() - started);
    lastState = state;
  }
  t.diagnostic(
    `sim 150 ticks 999enemy+999door: min-of-2 ${bestMs.toFixed(1)}ms ` +
      `(${(bestMs / 150).toFixed(2)}ms/tick, budget 6000ms)`
  );
  assert.ok(bestMs < 6000, `150 ticks min-of-2 ${bestMs.toFixed(1)}ms over 6000ms`);
  assert.equal(lastState.tick, 150);
  assert.equal(lastState.lives, 96);
  // Fix se pehle ka hash — index vyavhaar nahi badalta.
  assert.equal(simHash(lastState), '88802f21');
});

test('worst mix 999 platform + 999 door: 300 ticks, hash pin', (t) => {
  const game = mix([
    ['movingPlatform', 999, () => ({ wTiles: 3, distance: 2, active: true })],
    ['door', 999],
  ]);
  assert.equal(game.entities.length, MAX_ENTITIES);
  assert.equal(validateGame(game).ok, true);
  const state = createSim(game);
  measure(t, 'sim 300 ticks 999platform+999door', 10000, () => {
    for (let i = 0; i < 300; i++) stepSim(state, { right: true });
  });
  assert.equal(state.tick, 300);
  assert.equal(state.dead, false);
  assert.equal(simHash(state), '45b06edb');
});

test('fractional door positions par bhi index exact hai (hash pin)', () => {
  // Schema fractional x/y maanta hai; door rect 2-3 cells mein
  // phailta hai. Key se khulne wala + aadha-tile darwaza + enemy.
  const g = baseGame();
  const add = maker(g);
  add('start', 1, 14);
  add('goal', 20, 14);
  add('key', 3, 14);
  add('door', 8.5, 14);
  add('door', 12.25, 13.5);
  add('enemy', 15, 14, { variant: 'normal' });
  add('movingPlatform', 5, 10, { wTiles: 3, distance: 2, active: true });
  assert.equal(validateGame(g).ok, true);
  const state = createSim(g);
  for (let i = 0; i < 600 && !state.won && !state.dead; i++) {
    stepSim(state, { right: true });
  }
  assert.equal(state.tick, 600);
  assert.equal(state.lives, 94);
  assert.equal(simHash(state), '3af0bf68');
});

test('cap share/export size: link lamba (warning), roundtrip poora, HTML cap ke andar', (t) => {
  const game = capPlayable();

  const share = measure(t, 'encodeShareLink cap x1', 5000, () =>
    encodeShareLink(game, 'https://example.invalid/kheluma/')
  );
  assert.equal(share.ok, true);
  // Measured 19,269 chars: 8,000 warn cap se upar, QR mein nahi
  // aayega — vyavhaar ye hai ki warning 'long' aati hai, link
  // phir bhi banta aur khulta hai (neeche roundtrip).
  assert.ok(share.url.length > SHARE_URL_CAP, `share url ${share.url.length}`);
  assert.ok(share.url.length < 24000, `share url ${share.url.length}`);
  assert.equal(share.overCap, true);
  assert.equal(share.qrFits, false);
  assert.equal(share.warning.level, 'long');
  t.diagnostic(`share url ${share.url.length} chars`);

  const decoded = measure(t, 'decodeShareHash cap x1', 5000, () =>
    decodeShareHash(share.hash)
  );
  assert.equal(decoded.ok, true);
  assert.equal(decoded.game.entities.length, MAX_ENTITIES);

  const exported = exportGameJSON(game);
  assert.equal(exported.ok, true);
  const exportBytes = new TextEncoder().encode(exported.text).length;
  // Measured 223,774 bytes (pretty-printed JSON), 512 KiB ke andar.
  assert.ok(exportBytes < MAX_JSON_BYTES, `export ${exportBytes} bytes`);
  t.diagnostic(`export JSON ${exportBytes} bytes`);

  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8');
  }
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const html = measure(t, 'buildExportHtml cap x1', 10000, () =>
    buildExportHtml(game, { jsModules, css })
  );
  assert.equal(html.ok, true);
  const htmlBytes = new TextEncoder().encode(html.html).length;
  // Measured ~203 KB, 2 MiB export cap ka ~10%.
  assert.ok(htmlBytes < 512 * 1024, `html ${htmlBytes} bytes`);
  t.diagnostic(`export HTML ${htmlBytes} bytes`);
});

test('cap ke paar vyavhaar: 2001 invalid, editor place mana, lambe signboard TOO_LARGE', () => {
  const game = capPlayable();
  const over = structuredClone(game);
  over.entities.push({ id: 'coin-extra', type: 'coin', x: 0, y: 0 });
  const overResult = validateGame(over);
  assert.equal(overResult.ok, false);
  assert.deepEqual(overResult.errors.map((e) => e.code), ['TOO_MANY_ENTITIES']);

  const ed = createEditor(game);
  assert.equal(placeEntity(ed, 'coin', 0, 0), null);
  assert.equal(ed.game.entities.length, MAX_ENTITIES);

  // Entities cap ke andar hote hue bhi 512 KiB JSON cap paar ho
  // sakta hai: 1998 signboard lambe text ke saath (editor text cap
  // 120 char/lang hai, ye text usse chhota hai) = TOO_LARGE, aur
  // share bhi wahi code dekar rukta hai — chupchaap kata nahi.
  const boards = mix([
    [
      'signboard',
      1998,
      (i) => ({
        textHi: `यह बोर्ड नंबर ${i} है — आगे ख़तरा है, संभलकर चलो, गड्ढा है!`,
        textEn: `Signboard ${i}: danger ahead, walk carefully, pit ahead!`,
      }),
    ],
  ]);
  assert.equal(boards.entities.length, MAX_ENTITIES);
  const boardResult = validateGame(boards);
  assert.equal(boardResult.ok, false);
  assert.deepEqual(boardResult.errors.map((e) => e.code), ['TOO_LARGE']);
  const share = encodeShareLink(boards, 'https://example.invalid/kheluma/');
  assert.equal(share.ok, false);
  assert.deepEqual(share.errors.map((e) => e.code), ['TOO_LARGE']);
});

test('cap drawGame: viewport culling ke saath frame budget mein (fake ctx)', (t) => {
  const game = capPlayable();
  const state = createSim(game);
  for (let i = 0; i < 60; i++) stepSim(state, { right: true });
  const noop = () => {};
  const fakeCtx = () =>
    new Proxy(
      {
        canvas: { width: 800, height: 450 },
        measureText: () => ({ width: 10 }),
        createLinearGradient: () => ({ addColorStop: noop }),
      },
      { get: (o, k) => (k in o ? o[k] : noop), set: () => true }
    );
  // JS-side cost only (asli canvas paint phone par UNTESTED).
  // Measured ~9.5-14 ms/frame fake ctx ke saath, 1,137 entities
  // drawn (stacked hain, viewport bada hissa dikhata hai).
  const drawn = measure(t, 'drawGame x60 cap', 10000, () => {
    let r;
    for (let i = 0; i < 60; i++) r = drawGame(fakeCtx(), game, state, { w: 800, h: 450 });
    return r;
  });
  assert.ok(drawn.entitiesDrawn > 1000, `entitiesDrawn ${drawn.entitiesDrawn}`);
  assert.ok(drawn.entitiesDrawn < MAX_ENTITIES, 'kuch cull bhi hue');
  assert.ok(drawn.tilesDrawn > 0);
});

test('doc naap ke saath hai aur UNTESTED saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/ENTITIES-CAP-PLAYTEST.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 234/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /2000/);
});
