// Wave 49 Task 308: sim seema aur — gravity/jump/friction, enemy
// speed, platform, rules params ke bache kharab maan. Asal bug:
// kharab boolean/container state (dead='false' freeze, won=1 jhoothi
// jeet, enemies/collected=null har tick crash, onGround=1 hawa mein
// jump, _hazardGrace=1 hazard par amar, alive='false' phir bhi
// maarta), platform active='false'/0 schema-pass phir bhi chalta,
// validateRules huge array poora scan (2 lakh ~1.4s), rule context
// coins=1e308 jhoothi jeet, addLife/addScore baar-baar fire par sim
// seema paar. Normal hash fix se pehle wala hi (32c708e1 pin).
// Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash, PHYSICS } from '../src/sim.js';
import { createRuleEngine, validateRules } from '../src/rules.js';
import { validateLevel } from '../src/validator.js';

function fresh(mut) {
  const g = createEmptyGame({ name: 'A' });
  if (mut) mut(g);
  return createSim(g);
}
function run(s, input, n) {
  for (let i = 0; i < n; i++) stepSim(s, input);
  return s;
}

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
  assert.equal(simHash(s), '32c708e1'); // Wave48 pin, fix se pehle naapa
});

test('gravity/jump/friction kharab settings: PHYSICS frozen, hash control barabar', () => {
  assert.ok(Object.isFrozen(PHYSICS));
  for (const settings of [
    { gravity: 0 }, { gravity: -1800 }, { gravity: NaN },
    { jumpVelocity: 1e308 }, { jumpVelocity: 0 }, { moveSpeed: 0 },
    { friction: NaN }, { friction: -1 }, { gravity: 'x', jumpVelocity: null },
  ]) {
    const a = fresh((g) => { g.settings = settings; });
    const b = fresh();
    run(a, { right: true, jump: true }, 30);
    run(b, { right: true, jump: true }, 30);
    assert.equal(simHash(a), simHash(b), JSON.stringify(settings));
  }
  // Friction hai hi nahi: input chhodte hi vx 0 (fisalna nahi).
  const s = fresh();
  run(s, { right: true }, 10);
  assert.equal(s.player.vx, PHYSICS.moveSpeed);
  stepSim(s, {});
  assert.equal(s.player.vx, 0);
});

test('kharab boolean state: freeze/jhoothi jeet/god-mode nahi', () => {
  // Pehle dead='false' tick freeze, won=1 jhoothi jeet thi.
  const s = fresh();
  s.dead = 'false'; s.won = 1;
  run(s, {}, 5);
  assert.equal(s.tick, 5);
  assert.equal(s.dead, false);
  assert.equal(s.won, false);
  // onGround=1 hawa mein jump deta tha; ab girta hai.
  const s2 = fresh();
  s2.player.y = 100; s2.player.onGround = 1;
  run(s2, { jump: true }, 5);
  assert.ok(s2.player.y > 100, `y=${s2.player.y}`);
  // _hazardGrace=1 hazard par amar karta tha; ab hurt hota hai.
  const s3 = fresh((g) => g.entities.push({ id: 'h', type: 'hazard', x: 1, y: 10 }));
  s3._hazardGrace = 1;
  run(s3, {}, 5);
  assert.equal(s3.lives, 2);
  // Enemy alive='false' phir bhi maarta tha; ab mara hua hai.
  const s4 = fresh((g) => g.entities.push(
    { id: 'e', type: 'enemy', x: 1, y: 10, props: { speed: 0, range: 0 } }));
  s4.enemies[0].alive = 'false';
  run(s4, {}, 10);
  assert.equal(s4.lives, 3);
  assert.equal(s4.enemies[0].alive, false);
});

test('kharab container state: crash nahi, khel chalta hai', () => {
  for (const mut of [
    (s) => { s.enemies = null; },
    (s) => { s.platforms = 42; },
    (s) => { s.enemies = [null, 'x']; },
    (s) => { s.platforms = [null]; },
    (s) => { s.collected = null; },
    (s) => { s.keys = null; },
    (s) => { s.activeSwitches = []; },
    (s) => { s._insideSwitches = null; },
    (s) => { s.player = null; },
    (s) => { s.respawnPoint = null; s.spawn = 'x'; },
  ]) {
    const s = fresh((g) => g.entities.push(
      { id: 'c', type: 'coin', x: 1, y: 10 },
      { id: 'k', type: 'key', x: 1, y: 10 },
      { id: 'h', type: 'hazard', x: 1, y: 10 },
    ));
    mut(s);
    run(s, {}, 5); // pehle TypeError har tick
    assert.equal(s.tick, 5);
    assert.ok(Number.isFinite(s.player.x) && Number.isFinite(s.player.y));
  }
  // openedDoors array aaye to khula darwaza bacha rehta hai.
  const s = fresh((g) => g.entities.push({ id: 'd1', type: 'door', x: 5, y: 10 }));
  s.openedDoors = ['d1'];
  run(s, {}, 5);
  assert.ok(s.openedDoors.has('d1'));
  // Entities array baad mein huge ho jaye to tick freeze nahi.
  const s2 = fresh();
  s2.game.entities = Array.from({ length: 200000 },
    (_, i) => ({ id: `c${i}`, type: 'coin', x: 5, y: 5 }));
  run(s2, {}, 10);
  assert.ok(s2.game.entities.length <= 2000);
  assert.equal(s2.tick, 10);
});

test('enemy speed/range kharab props seema par, hang/god nahi', () => {
  for (const props of [
    { speed: 1e308, range: 1e308 }, { speed: -50, range: -1 },
    { speed: '400', range: 'x', dir: '-1' }, { speed: NaN, range: Infinity },
    { behaviour: 'chase', speed: 400, range: 1e308 },
    { variant: 'guardian', speed: 1e308, range: 1e308 },
  ]) {
    const s = fresh((g) => g.entities.push({ id: 'e', type: 'enemy', x: 8, y: 10, props }));
    run(s, {}, 120);
    const e = s.enemies[0];
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), JSON.stringify(props));
    assert.ok(e.speed >= 0 && e.speed <= 400, JSON.stringify(props));
    assert.ok(e.rangePx >= 0 && e.rangePx <= 256 * 32, JSON.stringify(props));
  }
});

test('platform kharab props: active=false-string band, baaki seema par', () => {
  // Pehle active='false'/0 schema-pass tha phir bhi platform chalta tha.
  for (const active of [false, 'false', 0]) {
    const s = fresh((g) => g.entities.push(
      { id: 'p', type: 'movingPlatform', x: 5, y: 8, props: { active } }));
    run(s, {}, 60);
    assert.equal(s.platforms[0].active, false, String(active));
    assert.equal(s.platforms[0].x, 160, String(active)); // origin par ruka
  }
  // Validator bhi band platform ko model nahi karta (jhootha PASS nahi).
  const g = createEmptyGame({ name: 'A' });
  g.entities.push({ id: 'p', type: 'movingPlatform', x: 5, y: 8, props: { active: 'false' } });
  const v = validateLevel(g);
  assert.ok([...(v.warnings || []), ...(v.issues || [])]
    .some((w) => w.code === 'MOVING_PLATFORM_NOT_MODELED'));
  for (const props of [
    { speed: 1e308, distance: 1e308, wTiles: 1e308 },
    { speed: -50, distance: -5, wTiles: 0.001 },
    { speed: '400', distance: 'x', wTiles: '5', axis: 'z' },
  ]) {
    const s = fresh((g2) => g2.entities.push(
      { id: 'p', type: 'movingPlatform', x: 5, y: 8, props }));
    run(s, {}, 120);
    const p = s.platforms[0];
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    assert.ok(p.speed <= 400 && p.distancePx <= 256 * 32 && p.w <= 256 * 32);
  }
});

test('rules params/context kharab: jhoothi jeet nahi, seema paar nahi', () => {
  // Context coins/score huge pehle jhoothi jeet deta tha.
  const eng = createRuleEngine([
    { id: 'r', when: { event: 'coinCollected', count: 3 }, then: { action: 'winGame' } },
  ]);
  for (const coins of [1e308, Infinity, NaN, '99', -5]) {
    const s = fresh();
    eng.reset();
    eng.fire('coinCollected', { coins }, s);
    assert.equal(s.won, false, String(coins));
  }
  const sWin = fresh();
  eng.reset();
  eng.fire('coinCollected', { coins: 3 }, sWin);
  assert.equal(sWin.won, true); // asal maan waisa hi
  const engScore = createRuleEngine([
    { id: 'r', when: { event: 'scoreAtLeast', n: 5 }, then: { action: 'winGame' } },
  ]);
  const sScore = fresh();
  engScore.fire('scoreAtLeast', { score: 1e308 }, sScore);
  assert.equal(sScore.won, false);
  // timerBelow kharab context pin.
  const engTimer = createRuleEngine([
    { id: 'r', when: { event: 'timerBelow', seconds: 10 }, then: { action: 'winGame' } },
  ]);
  for (const timeLeft of [1e308, -5, NaN, Infinity, '5']) {
    const s = fresh();
    engTimer.reset();
    engTimer.fire('timerBelow', { timeLeft }, s);
    assert.equal(s.won, false, String(timeLeft));
  }
  // addLife/addScore baar-baar fire par sim seema paar nahi.
  const engLife = createRuleEngine([
    { id: 'r', when: { event: 'gameStart' }, then: { action: 'addLife', n: 5 } },
  ]);
  const sLife = fresh();
  sLife.lives = 99999;
  for (let i = 0; i < 100; i++) engLife.fire('gameStart', {}, sLife);
  assert.equal(sLife.lives, 99999);
  const engAdd = createRuleEngine([
    { id: 'r', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1000 } },
  ]);
  const sAdd = fresh();
  sAdd.score = 1e12;
  for (let i = 0; i < 100; i++) engAdd.fire('gameStart', {}, sAdd);
  assert.equal(sAdd.score, 1e12);
  // Param seema ke asal kinare valid hain.
  assert.ok(validateRules([
    { id: 'r', when: { event: 'scoreAtLeast', n: 100000 }, then: { action: 'addScore', n: 1000 } },
  ]).ok);
  assert.ok(validateRules([
    { id: 'r', when: { event: 'timerBelow', seconds: 3600 }, then: { action: 'addLife', n: 5 } },
  ]).ok);
});

test('validateRules huge array: hang nahi, TOO_MANY_RULES', () => {
  const rules = Array.from({ length: 1000000 },
    (_, i) => ({ id: `r${i}`, when: { event: 'gameStart' }, then: { action: 'winGame' } }));
  const t0 = Date.now();
  const v = validateRules(rules); // pehle 2 lakh par hi ~1.4s
  assert.ok(Date.now() - t0 < 2000, `${Date.now() - t0}ms`);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.code === 'TOO_MANY_RULES'));
  const eng = createRuleEngine(rules);
  assert.equal(eng.ok, false);
  const s = fresh();
  eng.fire('gameStart', {}, s);
  assert.equal(s.won, false);
});
