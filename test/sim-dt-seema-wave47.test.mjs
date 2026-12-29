// Wave 47 Task 297: sim dt seema aur — dt=0/negative/NaN/bahut
// chhota/bada, tab-switch bada dt jump (spiral of death), accumulator,
// timer/lives seema, enemy speed seema, gravity/jump kharab game data
// se. Asal bug: entity coord 1e308 px mein Infinity ban kar tile-loop
// hang karta tha; timer float residual maut 1 tick der karta tha;
// accumulator negative/NaN delta khel freeze kar sakta tha.
// Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { PHYSICS, createSim, stepSim, simHash } from '../src/sim.js';

const RIGHT = { right: true };
function fresh(mut) {
  const g = createEmptyGame({ name: 'A' });
  if (mut) mut(g);
  return createSim(g);
}
function run(s, input, n) {
  for (let i = 0; i < n; i++) stepSim(s, input);
  return s;
}

// ------------------------------------------------------------ dt seema
test('dt kharab/chhota: step nahi ya ek partial step, tick sahi', () => {
  for (const dt of [0, -0, -1, NaN, Infinity, -Infinity, '0.016', null]) {
    const s = fresh();
    stepSim(s, RIGHT, dt);
    assert.equal(s.tick, 0, String(dt));
    assert.equal(s.elapsed, 0, String(dt));
  }
  // EPS (1e-6) tak ka dt remainder samajh kar chhodta hai — pin hai,
  // asal raasta hamesha 1/60 hai; usse bada chhota dt ek partial step.
  for (const dt of [1e-9, 1e-6]) {
    const s = fresh();
    stepSim(s, RIGHT, dt);
    assert.equal(s.tick, 0, String(dt));
  }
  for (const dt of [1 / 240, 1 / 120, 1 / 60]) {
    const s = fresh();
    stepSim(s, RIGHT, dt);
    assert.equal(s.tick, 1, String(dt));
    assert.ok(Math.abs(s.elapsed - dt) < 1e-12, String(dt));
  }
});

test('dt bada: substep barabar, 60s cap, tab-switch jump spiral nahi', () => {
  // 1/30 = do fixed step, 0.1 = chhe, 1 = saath — hash byte-barabar.
  for (const [dt, n] of [[1 / 30, 2], [0.1, 6], [1, 60]]) {
    const a = fresh();
    stepSim(a, RIGHT, dt);
    const b = run(fresh(), RIGHT, n);
    assert.equal(simHash(a), simHash(b), String(dt));
    assert.equal(a.tick, n, String(dt));
  }
  // Ek call mein zyada se zyada 60s game-time (3600 tick); usse bada
  // dt wahi natija — hang/spiral nahi.
  const capped = fresh();
  stepSim(capped, {}, 60);
  assert.equal(capped.tick, 3600);
  for (const dt of [61, 3600, 1e9]) {
    const s = fresh();
    stepSim(s, {}, dt);
    assert.equal(s.tick, 3600, String(dt));
    assert.equal(simHash(s), simHash(capped), String(dt));
  }
});

test('accumulator: 0.1s cap + negative/NaN delta guard (app + exporter)', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const exporter = readFileSync(
    new URL('../src/exporter.js', import.meta.url), 'utf8');
  for (const src of [app, exporter]) {
    assert.match(src, /Math\.min\(0\.1, delta\)/); // tab-switch cap
    assert.match(src, /delta > 0/); // negative delta acc na bigaade
    assert.doesNotMatch(src, /acc \+= Math\.min\(0\.1, \(now - last\)/);
  }
  assert.match(app, /Number\.isFinite\(delta\)/);
  assert.match(exporter, /isFinite\(delta\)/);
  // Model: bada delta bhi ek frame mein zyada se zyada 6 step.
  let acc = Math.min(0.1, 3600);
  let steps = 0;
  while (acc >= 1 / 60) { steps++; acc -= 1 / 60; }
  assert.equal(steps, 6);
  assert.ok(acc >= 0 && acc < 1 / 60);
});

// ------------------------------------------------------- timer / lives
test('timer: seema cap aur expiry exact tick par (float residual nahi)', () => {
  for (const [limit, ticks] of [[0.05, 3], [0.1, 6], [1, 60], [2, 120]]) {
    const s = fresh((g) => { g.settings = { timeLimitSec: limit }; });
    run(s, {}, ticks - 1);
    assert.equal(s.dead, false, String(limit));
    stepSim(s, {});
    assert.equal(s.dead, true, String(limit)); // pehle 0.05 par 4th tick tha
    assert.equal(s.lostReason, 'time');
    assert.equal(s.timeLeft, 0);
  }
  for (const [settings, lives, timeLeft] of [
    [{ lives: 0 }, 1, null], [{ lives: 0.5 }, 1, null],
    [{ lives: 2.9 }, 2, null], [{ lives: -3 }, 1, null],
    [{ lives: '5' }, 3, null], [{ lives: 100 }, 99, null],
    [{ timeLimitSec: 0 }, 3, null], [{ timeLimitSec: -1 }, 3, null],
    [{ timeLimitSec: '60' }, 3, null], [{ timeLimitSec: 3601 }, 3, 3600],
  ]) {
    const s = fresh((g) => { g.settings = settings; });
    assert.equal(s.lives, lives, JSON.stringify(settings));
    assert.equal(s.timeLeft, timeLeft, JSON.stringify(settings));
  }
});

// ------------------------------------------------- enemy speed / physics
test('enemy speed/range seema: negative 0, kharab default, huge cap', () => {
  const cases = [
    [{ speed: -50 }, 0], [{ speed: NaN }, 60], [{ speed: Infinity }, 60],
    [{ speed: 1e308 }, 400], [{ speed: 0 }, 0],
    [{ variant: 'guardian', speed: 1e9 }, 40],
    [{ variant: 'flyer', speed: -1 }, 0],
  ];
  for (const [props, speed] of cases) {
    const s = fresh((g) => g.entities.push(
      { id: 'e1', type: 'enemy', x: 8, y: 10, props }));
    assert.equal(s.enemies[0].speed, speed, JSON.stringify(props));
    run(s, {}, 60);
    assert.ok(Number.isFinite(s.enemies[0].x));
    assert.ok(Number.isFinite(s.enemies[0].y));
  }
  const ranged = fresh((g) => g.entities.push(
    { id: 'e1', type: 'enemy', x: 8, y: 10, props: { range: -1 } }));
  assert.equal(ranged.enemies[0].rangePx, 0);
});

test('gravity/jump kharab game data se nahi badalta: PHYSICS frozen', () => {
  assert.equal(Object.isFrozen(PHYSICS), true);
  const control = run(fresh(), {}, 5);
  const kharab = fresh((g) => {
    g.settings = { gravity: NaN, jumpVelocity: Infinity, moveSpeed: -1,
      physics: { gravity: 0, jumpVelocity: 1e308 } };
  });
  run(kharab, {}, 5);
  stepSim(control, { jump: true });
  stepSim(kharab, { jump: true });
  assert.equal(kharab.player.vy, control.player.vy);
  assert.ok(kharab.player.vy < 0, 'jump phir bhi upar');
  assert.equal(simHash(kharab), simHash(control));
});

// ------------------------------------------- kharab coord / size hang
test('kharab coord/tileSize/size: step hang nahi, position finite', () => {
  const muts = [
    (g) => { g.entities.find((e) => e.type === 'start').x = 1e308; },
    (g) => { g.entities.find((e) => e.type === 'start').y = 1e308; },
    (g) => { const st = g.entities.find((e) => e.type === 'start');
      st.x = NaN; st.y = NaN; },
    (g) => g.entities.push({ id: 'e1', type: 'enemy', x: 1e308, y: 10,
      props: { speed: 60 } }),
    (g) => g.entities.push({ id: 'e1', type: 'enemy', x: 8, y: 1e308,
      props: { speed: 0 } }),
    (g) => g.entities.push({ id: 'e1', type: 'enemy', x: NaN, y: NaN,
      props: { speed: 60 } }),
    (g) => g.entities.push({ id: 'd1', type: 'door', x: 1e308, y: 10 }),
    (g) => g.entities.push({ id: 'p1', type: 'movingPlatform',
      x: 1e308, y: 5, props: {} }),
    (g) => { g.tileSize = Infinity; },
    (g) => { g.tileSize = 1e308; },
    (g) => { g.tileSize = -32; },
    (g) => { g.tileSize = 'x'; },
    (g) => { g.width = Infinity; },
    (g) => { g.height = Infinity; },
    (g) => { g.height = NaN; },
  ];
  for (const mut of muts) {
    const s = fresh(mut); // pehle kai case yahin/step mein hang the
    run(s, RIGHT, 120);
    assert.ok(Number.isFinite(s.player.x), `player.x ${s.player.x}`);
    assert.ok(Number.isFinite(s.player.y), `player.y ${s.player.y}`);
    for (const e of s.enemies) {
      assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
    }
    for (const p of s.platforms) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    }
    assert.doesNotMatch(simHash(s), /NaN|Infinity/);
  }
});

test('normal dt par behaviour byte-identical: simHash pin', () => {
  const s = fresh((g) => {
    g.settings = { timeLimitSec: 60, lives: 3 };
    g.entities.push(
      { id: 'e1', type: 'enemy', x: 8, y: 10, props: { speed: 60, range: 3 } },
      { id: 'p1', type: 'movingPlatform', x: 5, y: 5, props: {} });
  });
  for (let i = 0; i < 180; i++) {
    stepSim(s, { right: i < 90, jump: i === 30 });
  }
  assert.equal(s.tick, 180);
  assert.equal(simHash(s), 'a98f8824'); // fix se pehle wala hash
});
