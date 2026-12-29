// Wave 48 Task 303: sim coord seema aur — player/enemy velocity,
// gravity/jump, entity w/h, camera, lives/timer/score, rule param,
// theme/music index. Asal bug: vy=-1e308 (player/enemy) tile-loop
// mein float tx++/ty++ hang karta tha (timeout se saabit); NaN/Inf
// invuln/lives/timer maut band kar deta tha; theme '__proto__'
// toota theme deta tha; huge viewport backdrop loop freeze karta tha.
// Normal hash fix se pehle wala hi (32c708e1 pin neeche).
// Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { cameraFor, drawGame, themeFor, visibleTileRange } from '../src/renderer.js';
import { createSfx, midiToFreq, soundForEvent } from '../src/sfx.js';
import { createRuleEngine } from '../src/rules.js';

function fresh(mut) {
  const g = createEmptyGame({ name: 'A' });
  if (mut) mut(g);
  return createSim(g);
}
function run(s, input, n) {
  for (let i = 0; i < n; i++) stepSim(s, input);
  return s;
}
const enemyGame = (props = {}) => (g) => {
  g.entities.push({ id: 'e1', type: 'enemy', x: 8, y: 10, props });
};

test('normal hash barkarar: mila-jula 180 tick run fix se pehle wala', () => {
  const s = fresh((g) => {
    g.entities.push(
      { id: 'e1', type: 'enemy', x: 8, y: 10, props: { speed: 60, range: 3 } },
      { id: 'p1', type: 'movingPlatform', x: 5, y: 8, props: { wTiles: 3, distance: 2, speed: 60 } },
    );
    g.settings = { lives: 3, timeLimitSec: 60 };
  });
  run(s, { right: true }, 90);
  run(s, { right: true, jump: true }, 30);
  run(s, {}, 60);
  assert.equal(simHash(s), '32c708e1'); // fix se pehle naapa gaya
});

test('player velocity kharab: NaN/huge vy hang/freeze nahi, zameen par', () => {
  for (const vy of [NaN, Infinity, -Infinity, 1e308, -1e308, 'x']) {
    const s = fresh();
    s.player.vy = vy; // pehle -1e308 par hang (timeout), NaN par freeze
    run(s, {}, 120);
    assert.ok(Number.isFinite(s.player.y), String(vy));
    assert.equal(s.player.y, 324, String(vy)); // floor par wapas
    assert.equal(s.dead, false, String(vy));
  }
  // Position/w/h kharab: tile-loop span bandha, hang nahi.
  const s = fresh();
  s.player.x = 1e308; s.player.y = -1e308;
  s.player.w = 1e9; s.player.h = NaN;
  run(s, { right: true }, 120);
  assert.ok(Number.isFinite(s.player.x) && Number.isFinite(s.player.y));
  assert.ok(s.player.w <= 256 && s.player.h <= 256);
  // Gravity/jump game data mein hai hi nahi — kharab settings asar nahi.
  const a = fresh((g) => {
    g.settings = { gravity: NaN, jumpVelocity: Infinity, moveSpeed: 1e308 };
    g.physics = { gravity: -1 };
  });
  const b = fresh();
  run(a, { jump: true }, 30);
  run(b, { jump: true }, 30);
  assert.equal(simHash(a), simHash(b));
});

test('enemy/platform kharab field seema par, control jaisa vyavhaar', () => {
  for (const mut of [
    (e) => { e.vy = -1e308; }, // pehle hang
    (e) => { e.x = NaN; e.y = Infinity; },
    (e) => { e.speed = 1e308; e.rangePx = Infinity; e.dir = NaN; },
    (e) => { e.w = 1e9; e.h = 1e9; },
    (e) => { e.hp = NaN; },
    (e) => { e.variant = 'flyer'; e.phase = NaN; },
  ]) {
    const s = fresh(enemyGame());
    mut(s.enemies[0]);
    run(s, {}, 120);
    const e = s.enemies[0];
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
    assert.ok(e.w <= 256 && e.h <= 256 && e.speed <= 400);
    assert.ok(e.dir === 1 || e.dir === -1);
    assert.ok(Number.isInteger(e.hp) && e.hp >= 1);
  }
  // Platform offset/speed/distance/dir kharab: control ke barabar.
  const control = fresh((g) => g.entities.push(
    { id: 'p1', type: 'movingPlatform', x: 5, y: 8, props: {} }));
  run(control, {}, 120);
  for (const mut of [
    (p) => { p.offset = NaN; },
    (p) => { p.speed = Infinity; },
    (p) => { p.distancePx = Infinity; },
    (p) => { p.x = NaN; p.y = NaN; },
    (p) => { p.w = 1e308; p.h = NaN; },
  ]) {
    const s = fresh((g) => g.entities.push(
      { id: 'p1', type: 'movingPlatform', x: 5, y: 8, props: {} }));
    mut(s.platforms[0]);
    run(s, {}, 120);
    assert.ok(Number.isFinite(s.platforms[0].x));
    assert.equal(s.platforms[0].x, control.platforms[0].x);
  }
  // Entity props mein w/h/vx/vy import se aaye to ignore — constant size.
  const s = fresh((g) => g.entities.push({
    id: 'e1', type: 'enemy', x: 8, y: 10, w: 1e308, h: 1e308,
    props: { w: 1e308, h: 1e308, vx: 1e308, vy: NaN },
  }));
  run(s, {}, 60);
  assert.equal(s.enemies[0].w, 28);
  assert.equal(s.enemies[0].h, 28);
});

test('lives/timer/score/invuln kharab: maut band nahi, jhoothi jeet nahi', () => {
  // Invuln NaN/Inf pehle hamesha ke liye god-mode tha.
  for (const v of [NaN, Infinity]) {
    const s = fresh((g) => g.entities.push(
      { id: 'e1', type: 'enemy', x: 1, y: 10, props: { speed: 0, range: 0 } }));
    s.player.invuln = v;
    run(s, {}, 10);
    assert.equal(s.lives, 2, String(v));
  }
  const sInv = fresh((g) => g.entities.push(
    { id: 'e1', type: 'enemy', x: 1, y: 10, props: { speed: 0, range: 0 } }));
  sInv.player.invuln = 1e308; // seema 10s — uske baad hurt hoga
  run(sInv, {}, 700);
  assert.ok(sInv.lives < 3);
  // Lives NaN/Inf: hazard par respawn hota hai, amar nahi.
  for (const v of [NaN, Infinity, 1e308]) {
    const s = fresh((g) => g.entities.push({ id: 'h1', type: 'hazard', x: 1, y: 10 }));
    s.lives = v;
    run(s, {}, 5);
    assert.ok(Number.isFinite(s.lives) && s.lives <= 99999, String(v));
    assert.equal(s.respawnCount, 1, String(v));
  }
  // Timer NaN/Inf: kharab timer hata (settings wala default), huge cap.
  for (const v of [NaN, Infinity, -Infinity]) {
    const s = fresh();
    s.timeLeft = v;
    run(s, {}, 10);
    assert.equal(s.timeLeft, null, String(v));
    assert.equal(s.dead, false, String(v));
  }
  const sT = fresh();
  sT.timeLeft = 1e308;
  stepSim(sT, {});
  assert.ok(sT.timeLeft <= 3600);
  // Score NaN coin se theek, Infinity score se rule jeet nahi.
  const sC = fresh((g) => g.entities.push(
    { id: 'c1', type: 'coin', x: 1, y: 10, props: { value: 5 } }));
  sC.score = NaN;
  run(sC, {}, 5);
  assert.equal(sC.score, 5);
  const sW = fresh();
  sW.score = Infinity;
  const eng = createRuleEngine([
    { id: 'r1', when: { event: 'scoreAtLeast', n: 5 }, then: { action: 'winGame' } },
  ]);
  eng.fire('scoreAtLeast', { score: sW.score }, sW);
  assert.equal(sW.won, false);
  stepSim(sW, {});
  assert.equal(sW.score, 0);
});

test('rule param sankhya kharab: engine band, koi jeet/score nahi', () => {
  for (const rule of [
    { id: 'r1', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1e308 } },
    { id: 'r1', when: { event: 'gameStart' }, then: { action: 'addLife', n: Infinity } },
    { id: 'r1', when: { event: 'scoreAtLeast', n: NaN }, then: { action: 'winGame' } },
    { id: 'r1', when: { event: 'timerBelow', seconds: -5 }, then: { action: 'winGame' } },
    { id: 'r1', when: { event: 'coinCollected', count: 1e9 }, then: { action: 'winGame' } },
  ]) {
    const eng = createRuleEngine([rule]);
    assert.equal(eng.ok, false, JSON.stringify(rule));
    const s = fresh();
    eng.fire(rule.when.event, { score: 999999, timeLeft: 0, coins: 999999 }, s);
    assert.equal(s.won, false);
    assert.equal(s.score, 0);
    assert.equal(s.lives, 3);
  }
});

test('baaki entity coord kharab: jeet/score/maut jhoothi nahi, hang nahi', () => {
  for (const type of ['goal', 'coin', 'hazard', 'key', 'switch', 'signboard', 'checkpoint']) {
    const s = fresh((g) => g.entities.push(
      { id: 'x1', type, x: 1e308, y: NaN, props: {} }));
    run(s, {}, 60);
    assert.equal(s.won, false, type);
    assert.equal(s.score, 0, type);
    assert.equal(s.lives, 3, type);
    assert.ok(Number.isFinite(s.player.x), type);
  }
  // Entities cap (schema 2000) seedha data par bhi — tick freeze nahi.
  const s = fresh((g) => {
    for (let i = 0; i < 5000; i++) {
      g.entities.push({ id: `c${i}`, type: 'coin', x: 5, y: 5, props: {} });
    }
  });
  assert.ok(s.game.entities.length <= 2000);
  run(s, {}, 10);
  assert.equal(s.tick, 10);
});

test('camera/viewport kharab: seema mein, backdrop loop hang nahi', () => {
  const g = createEmptyGame({ name: 'A' });
  for (const [p, v, gg] of [
    [{ x: 1e308, y: NaN, w: 24, h: 28 }, { w: 800, h: 600 }, g],
    [{ x: 100, y: 100, w: 1e308, h: 1e308 }, { w: 800, h: 600 }, g],
    [{ x: 100, y: 100 }, { w: 1e308, h: Infinity }, g],
    [{ x: Infinity, y: -Infinity }, { w: 800, h: 600 }, g],
    [{ x: 100, y: 100 }, { w: 800, h: 600 }, { ...g, tileSize: 1e308, width: 1e308, height: NaN }],
  ]) {
    const cam = cameraFor(p, v, gg);
    assert.ok(Number.isFinite(cam.x) && Number.isFinite(cam.y));
    assert.ok(cam.x >= 0 && cam.y >= 0);
  }
  // Negative viewport pehle camera map se bahar le jaata tha.
  assert.deepEqual(cameraFor({ x: 100, y: 100, w: 24, h: 28 }, { w: -800, h: -600 }, g),
    { x: 112, y: 114 });
  const range = visibleTileRange({ x: 1e308, y: 1e308 }, { w: 1e308, h: 1e308 }, 1e-308,
    { ...g, width: 1e308, height: 1e308 });
  assert.ok(range.x1 - range.x0 <= 256 && range.y1 - range.y0 <= 256);
  const ctx = {
    fillRect() {}, beginPath() {}, arc() {}, fill() {},
    moveTo() {}, lineTo() {}, closePath() {}, stroke() {},
  };
  const stats = drawGame(ctx, g, null, { w: 1e12, h: 1e12 }, { edit: true });
  assert.ok(Number.isFinite(stats.tilesDrawn));
  const stats2 = drawGame(ctx, { ...g, tileSize: 1e308 }, null,
    { w: 640, h: 384 }, { edit: true, camera: { x: NaN, y: Infinity } });
  assert.ok(Number.isFinite(stats2.entitiesDrawn));
});

test('theme/music index kharab: prototype naam default par', () => {
  for (const t of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 1e308, NaN, null]) {
    const theme = themeFor({ settings: { theme: t } });
    assert.equal(theme.id, 'gali', String(t));
    assert.ok(theme.sky && theme.labelHi, String(t));
  }
  assert.equal(themeFor({ settings: { theme: 'mela' } }).id, 'mela');
  const sfx = createSfx({ storage: null });
  for (const name of ['__proto__', 'constructor', 'toString']) {
    assert.equal(soundForEvent(name), null, name);
    assert.equal(sfx.play(name), false, name);
    assert.equal(sfx.startMusic(name), false, name);
    assert.equal(sfx.musicPlaying(), null, name);
  }
  assert.equal(soundForEvent('coin'), 'coin');
  assert.ok(Number.isFinite(midiToFreq(1e308)));
  assert.ok(Number.isFinite(midiToFreq(-1e308)));
  assert.equal(midiToFreq(69), 440);
});
