// Wave 50 Task 313: sim boolean aur. Wave49 ke baad bache kinare:
// input 'false'/1/object dabaa hua maana jaata tha (chalna/kudna),
// platform active 'False'/' 0 '/'off' schema-pass phir bhi chalta
// tha, HUD show*='false'/0 phir bhi dikhta tha, endText/simHash
// won='false' ko jeet maante the, rule coerce count=true/[5] ko
// 1/5 bana deta tha, haar ke baad rule jhoothi jeet de sakta
// tha, switch rang props.active='false' par hara tha. Normal hash
// pin (32c708e1) barkarar. Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, validateGame } from '../src/schema.js';
import { createSim, stepSim, simHash, hudText, endTextFor } from '../src/sim.js';
import { createRuleEngine, validateRules, coerceRuleParams } from '../src/rules.js';
import { validateLevel } from '../src/validator.js';
import { drawGame } from '../src/renderer.js';

function fresh(mut) {
  const g = createEmptyGame({ name: 'A' });
  if (mut) mut(g);
  return createSim(g);
}
function run(s, input, n) {
  for (let i = 0; i < n; i++) stepSim(s, input);
  return s;
}
const KHARAB = ['false', 'true', 1, 0, null, {}, []];

test('normal hash barkarar: mila-jula 180 tick run Wave48/49 pin', () => {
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
  assert.equal(simHash(s), '32c708e1');
});

test('input kharab boolean: sirf asal true dabaa hai', () => {
  for (const v of KHARAB) {
    const s = fresh();
    const x0 = s.player.x;
    run(s, { right: v, left: v }, 30);
    assert.equal(s.player.x, x0, `right=${JSON.stringify(v)}`);
    assert.equal(s.player.vx, 0);
    const s2 = fresh();
    run(s2, {}, 10); // zameen par baitho
    const y0 = s2.player.y;
    run(s2, { jump: v }, 5);
    assert.equal(s2.player.y, y0, `jump=${JSON.stringify(v)}`);
  }
  // Asal true waisa hi chalta/kudta hai.
  const s = fresh();
  run(s, { right: true }, 30);
  assert.ok(s.player.x > 100);
  const s2 = fresh();
  run(s2, {}, 10);
  const y0 = s2.player.y;
  run(s2, { jump: true }, 5);
  assert.ok(s2.player.y < y0);
});

test('platform active band-flag ke roop: sim + validator ek jaisa', () => {
  for (const active of [false, 'false', 'False', 'FALSE', ' false ', 0, '0', 'off', 'OFF', 'no']) {
    const s = fresh((g) => g.entities.push(
      { id: 'p', type: 'movingPlatform', x: 5, y: 8, props: { active } }));
    run(s, {}, 60);
    assert.equal(s.platforms[0].active, false, JSON.stringify(active));
    assert.equal(s.platforms[0].x, 160, JSON.stringify(active)); // origin par ruka
    const g = createEmptyGame({ name: 'A' });
    g.entities.push({ id: 'p', type: 'movingPlatform', x: 5, y: 8, props: { active } });
    assert.ok(validateGame(g).ok, 'schema-pass import band hi rahe');
    const v = validateLevel(g);
    assert.ok([...(v.warnings || []), ...(v.issues || [])]
      .some((w) => w.code === 'MOVING_PLATFORM_NOT_MODELED'), JSON.stringify(active));
  }
  // Baaki kharab maan default (chalta platform) par; switch band kar sakta hai.
  for (const active of [true, 'true', 1, '1', null, {}, [], 'banana', undefined]) {
    const s = fresh((g) => g.entities.push(
      { id: 'p', type: 'movingPlatform', x: 5, y: 8, props: { active } }));
    assert.equal(s.platforms[0].active, true, JSON.stringify(active));
  }
  // State mein kharab active/alive/onGround sirf asal true sach (Wave49 pin aage).
  const s = fresh((g) => g.entities.push(
    { id: 'p', type: 'movingPlatform', x: 5, y: 8 },
    { id: 'e', type: 'enemy', x: 8, y: 10, props: { speed: 0, range: 0 } }));
  s.platforms[0].active = 'false';
  s.enemies[0].alive = 1;
  s.enemies[0].onGround = 'false';
  run(s, {}, 5);
  assert.equal(s.platforms[0].active, false);
  assert.equal(s.enemies[0].alive, false);
  assert.equal(typeof s.enemies[0].onGround, 'boolean');
});

test('HUD show* aur endText/simHash: kharab boolean jeet/dikhawa nahi', () => {
  for (const v of [false, 'false', 'False', 0, '0', 'off']) {
    const s = fresh((g) => {
      g.settings = { hud: { showScore: v, showLives: v, showTimer: v } };
    });
    s.timeLeft = 60;
    assert.equal(hudText(s), '', JSON.stringify(v));
  }
  for (const v of [true, 'true', 1, null, {}, [], undefined]) {
    const s = fresh((g) => {
      g.settings = { hud: { showScore: v, showLives: v, showTimer: v } };
    });
    s.timeLeft = 60;
    assert.ok(hudText(s).includes('60'), JSON.stringify(v)); // default dikhta hai
  }
  for (const v of KHARAB) {
    assert.equal(endTextFor({ won: v, dead: false, game: { settings: {} } }), null,
      `won=${JSON.stringify(v)}`);
    assert.equal(endTextFor({ won: false, dead: v, game: { settings: {} } }), null,
      `dead=${JSON.stringify(v)}`);
  }
  assert.ok(endTextFor({ won: true, dead: false, game: { settings: {} } }));
  assert.ok(endTextFor({ won: false, dead: true, game: { settings: {} } }));
  // Schema raaste par settings boolean strict hai (music/hud).
  for (const settings of [
    { music: 'false' }, { music: 0 }, { music: {} },
    { hud: { showScore: 'false' } }, { hud: { showTimer: 1 } },
  ]) {
    const g = createEmptyGame({ name: 'A' });
    g.settings = settings;
    assert.equal(validateGame(g).ok, false, JSON.stringify(settings));
  }
  const gOk = createEmptyGame({ name: 'A' });
  gOk.settings = { music: false, hud: { showScore: false } };
  assert.equal(validateGame(gOk).ok, true);
  const a = fresh();
  const b = fresh();
  b.won = 'false'; b.dead = 1;
  assert.equal(simHash(b), simHash(a)); // hash mein bhi jeet/haar nahi
});

test('door/switch/checkpoint kharab flag props: default band/off/nahi-pahuncha', () => {
  // Door props open/opened khula nahi karta; player rukta hai.
  const s = fresh((g) => g.entities.push(
    { id: 'd', type: 'door', x: 3, y: 10, props: { open: true, opened: 'true', closed: false } }));
  run(s, { right: true }, 60);
  assert.equal(s.openedDoors.has('d'), false);
  assert.ok(s.player.x < 3 * 32);
  // Kharab set contents asal door/switch nahi kholte.
  const s2 = fresh((g) => g.entities.push({ id: 'd1', type: 'door', x: 3, y: 10 }));
  s2.openedDoors = new Set([true, 1, 'false', {}, []]);
  s2.activeSwitches = new Set([true, 'false']);
  run(s2, { right: true }, 60);
  assert.equal(s2.openedDoors.has('d1'), false);
  assert.ok(s2.player.x < 3 * 32);
  // Switch props on/active platform shuru nahi karta.
  const s3 = fresh((g) => g.entities.push(
    { id: 'sw', type: 'switch', x: 5, y: 10, props: { targetId: 'p', on: true, active: 'true' } },
    { id: 'p', type: 'movingPlatform', x: 8, y: 8, props: { active: false } }));
  run(s3, {}, 30);
  assert.equal(s3.platforms[0].active, false);
  assert.equal(s3.activeSwitches.size, 0);
  // Checkpoint reached flag respawn nahi badalta; kharab checkpointId null par.
  const s4 = fresh((g) => g.entities.push(
    { id: 'cp', type: 'checkpoint', x: 15, y: 10, props: { reached: true } }));
  s4.checkpointId = {};
  s4.lostReason = true;
  run(s4, {}, 30);
  assert.equal(s4.checkpointId, null);
  assert.equal(s4.lostReason, null);
});

test('invulnerable/gravity-flip kharab flag: amar ya ulti gravity nahi', () => {
  for (const v of KHARAB) {
    const s = fresh((g) => g.entities.push({ id: 'h', type: 'hazard', x: 1, y: 10 }));
    s.player.invuln = v;
    s.player.invulnerable = v;
    run(s, {}, 5);
    assert.equal(s.lives, 2, `invuln=${JSON.stringify(v)}`); // hurt hua, amar nahi
  }
  const s = fresh((g) => {
    g.settings = { invulnerable: true, gravityFlip: true, flipGravity: 'true', gravity: -1800 };
    g.entities.push({ id: 'e', type: 'enemy', x: 8, y: 10, props: { alive: false, invulnerable: true } });
  });
  const c = fresh((g) => g.entities.push({ id: 'e', type: 'enemy', x: 8, y: 10 }));
  run(s, {}, 30);
  run(c, {}, 30);
  assert.equal(s.enemies[0].alive, true); // props.alive=false dushman nahi maarta
  assert.equal(simHash(s), simHash(c)); // gravity flip jaisa kuch nahi
  const lost = fresh();
  lost.lost = true;
  run(lost, {}, 5);
  assert.equal(lost.tick, 5); // lost flag freeze nahi karta
  assert.equal(lost.dead, false);
});

test('rules boolean: param/coerce/context kharab, terminal ke baad jeet nahi', () => {
  // Param mein boolean/extra enabled/once rule invalid, engine band.
  for (const rules of [
    [{ id: 'r', when: { event: 'coinCollected', count: true }, then: { action: 'winGame' } }],
    [{ id: 'r', enabled: false, when: { event: 'gameStart' }, then: { action: 'winGame' } }],
    [{ id: 'r', when: { event: 'gameStart', once: true }, then: { action: 'winGame' } }],
    [{ id: 'r', when: { event: 'doorOpened', doorId: true }, then: { action: 'winGame' } }],
  ]) {
    assert.equal(validateRules(rules).ok, false);
    const s = fresh();
    createRuleEngine(rules).fire('gameStart', {}, s);
    assert.equal(s.won, false);
  }
  // Coerce: boolean/array ank nahi banta; ank-string/number waisa hi.
  for (const v of [true, false, [], [5], {}]) {
    assert.equal(coerceRuleParams('when', 'coinCollected', { count: v }).ok, false,
      JSON.stringify(v));
  }
  assert.deepEqual(coerceRuleParams('when', 'coinCollected', { count: '5' }).params, { count: 5 });
  assert.deepEqual(coerceRuleParams('when', 'coinCollected', { count: 5 }).params, { count: 5 });
  // Context id boolean asal door/switch/checkpoint se match nahi.
  const eng = createRuleEngine([
    { id: 'r', when: { event: 'doorOpened', doorId: 'd1' }, then: { action: 'winGame' } },
  ]);
  const s = fresh();
  eng.fire('doorOpened', { doorId: true }, s);
  assert.equal(s.won, false);
  eng.fire('doorOpened', { doorId: 'd1' }, s);
  assert.equal(s.won, true);
  // Haar ke baad winGame jhoothi jeet nahi deta.
  const engWin = createRuleEngine([
    { id: 'r', when: { event: 'gameStart' }, then: { action: 'winGame' } },
  ]);
  const dead = fresh();
  dead.dead = true;
  assert.deepEqual(engWin.fire('gameStart', {}, dead), []);
  assert.equal(dead.won, false);
});

test('switch rang: props.active sirf asal true hara', () => {
  const colorsFor = (active) => {
    const g = createEmptyGame({ name: 'A' });
    g.entities = [{ id: 'sw', type: 'switch', x: 2, y: 10, props: { active } }];
    const fills = [];
    const ctx = new Proxy({}, {
      get: (_t, k) => (k === 'fillStyle' ? fills[fills.length - 1] : () => {}),
      set: (_t, k, v) => { if (k === 'fillStyle') fills.push(v); return true; },
    });
    drawGame(ctx, g, null, { w: 640, h: 384 }, { edit: true });
    return fills;
  };
  assert.ok(colorsFor(true).includes('#2e9e5b'));
  for (const v of ['false', 1, {}, [], null, undefined]) {
    const fills = colorsFor(v);
    assert.ok(!fills.includes('#2e9e5b'), JSON.stringify(v));
    assert.ok(fills.includes('#e0483e'), JSON.stringify(v));
  }
});
