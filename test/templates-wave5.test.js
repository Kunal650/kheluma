// Wave 5 (Task 66): template difficulty balance. Validator PASS plus
// difficulty-metric bounds derived from the real PHYSICS constants, and
// a deterministic scripted player as completable evidence. The bot is a
// deliberately naive novice: hold right, pulsed full jump when a
// hazard/enemy/step is just ahead (Haveli also steers to the key balcony
// waypoints, since its route is up-then-right). It is not a human, but
// if this bot dies in a loop at one spot, a first-time touch player
// probably will too — that is how the Monsoon step->puddle trap was
// found and fixed (hazard moved x=8 -> x=10, landing runway x=7..9).
import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES, getTemplate } from "../src/templates.js";
import { validateLevel, VALIDATOR_MODEL } from "../src/validator.js";
import { createSim, stepSim, PHYSICS } from "../src/sim.js";

const ofType = (game, type) => game.entities.filter((e) => e.type === type);

// Naive scripted player. `waypoints` (tile coords the player should
// stand on, in order) only for Haveli's key balcony; other templates
// just run right. Returns the finished sim.
function scriptedRun(game, waypoints = []) {
  const sim = createSim(game);
  let ti = 0;
  let jumpHold = 0;
  for (let i = 0; i < 60 * 60 && !sim.won && !sim.dead; i++) {
    const p = sim.player;
    const cx = (p.x + p.w / 2) / 32;
    const feet = (p.y + p.h) / 32;
    let target = waypoints[ti];
    if (target && p.onGround &&
        Math.abs(cx - (target.x + 0.5)) < 0.6 &&
        Math.abs(feet - (target.y + 1)) < 0.6) {
      ti += 1;
      target = waypoints[ti];
    }
    let left = false;
    let right = true;
    if (target) {
      right = cx < target.x + 0.3;
      left = cx > target.x + 0.7;
    }
    if (jumpHold === 0 && p.onGround) {
      const feetY = Math.floor((p.y + p.h - 1) / 32);
      const edge = p.x + p.w;
      const hazardAhead = game.entities.some((e) =>
        e.type === "hazard" && e.y === feetY &&
        e.x * 32 - edge > -10 && e.x * 32 - edge < 28);
      const enemyAhead = sim.enemies.some((e) =>
        e.alive && Math.abs(e.y - p.y) < 32 &&
        e.x - edge > -10 && e.x - edge < 32);
      let stepAhead = false;
      for (let tx = Math.floor(edge / 32); tx <= Math.floor((edge + 32) / 32); tx++) {
        const tile = game.layers.solid[feetY * game.width + tx];
        if (tile !== 0 && tile !== 2 && tx * 32 - edge > -10) stepAhead = true;
      }
      const needUp = target && target.y + 1 < feet - 0.5 &&
        Math.abs(cx - (target.x + 0.5)) < 2.2;
      if (hazardAhead || enemyAhead || stepAhead || needUp) jumpHold = 16;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold -= 1;
    stepSim(sim, { left, right, jump });
  }
  return sim;
}

for (const t of TEMPLATES) {
  test(`${t.id}: validator PASS after Wave 5 balance (warnings by design only)`, () => {
    const v = validateLevel(t.game);
    assert.equal(v.ok, true, JSON.stringify(v.errors));
    assert.deepEqual(v.errors, []);
    assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
    if (t.id === "bazaar-coin-run") {
      assert.deepEqual(v.warnings.map((w) => w.code), ["MOVING_PLATFORM_NOT_MODELED"]);
    } else {
      assert.deepEqual(v.warnings, []);
    }
  });

  test(`${t.id}: difficulty metrics inside fair bounds`, () => {
    const g = t.game;
    const hazards = ofType(g, "hazard");
    const enemies = ofType(g, "enemy");
    const coins = ofType(g, "coin");
    const start = ofType(g, "start")[0];
    const goal = ofType(g, "goal")[0];

    // Jump physics the bounds are measured against (~3.34 up / ~4.74 across).
    assert.ok(VALIDATOR_MODEL.maxJumpHeightTiles > 3);
    assert.ok(VALIDATOR_MODEL.maxJumpDistanceTiles > 4.5);

    // Hazard density and widest run: a run must be clearable with room
    // to spare, never a near-maximum jump.
    assert.ok(hazards.length / g.width <= 0.1,
      `hazard density ${hazards.length}/${g.width} tiles`);
    const hzX = hazards.map((e) => e.x).sort((a, b) => a - b);
    let run = 0;
    let maxRun = 0;
    let prev = -99;
    for (const x of hzX) {
      run = x === prev + 1 ? run + 1 : 1;
      maxRun = Math.max(maxRun, run);
      prev = x;
    }
    assert.ok(maxRun <= 2, `widest hazard run ${maxRun} tiles`);
    assert.ok(maxRun <= VALIDATOR_MODEL.maxJumpDistanceTiles - 2,
      "hazard run leaves >=2 tiles of jump margin");

    // Enemies: few, and much slower than the player so they can be
    // outrun or jumped; their leash never covers spawn or a checkpoint.
    assert.ok(enemies.length <= 1, "at most one enemy per template");
    for (const e of enemies) {
      assert.ok(e.props.speed <= PHYSICS.moveSpeed * 0.3,
        `enemy speed ${e.props.speed} vs player ${PHYSICS.moveSpeed}`);
      assert.ok(Math.abs(e.x - start.x) > e.props.range, "leash clear of spawn");
      for (const c of ofType(g, "checkpoint")) {
        assert.ok(Math.abs(e.x - c.x) > e.props.range,
          "leash clear of checkpoint (no respawn-into-guard)");
      }
    }

    // Lives cover the hazards; spawn and checkpoints give reaction room
    // before the next hazard.
    assert.ok(g.settings.lives >= 3, "at least 3 lives");
    assert.ok(g.settings.lives >= hazards.length, "lives >= hazard count");
    for (const h of hazards) {
      assert.ok(Math.abs(h.x - start.x) >= 5, "first hazard not at spawn");
    }
    for (const c of ofType(g, "checkpoint")) {
      for (const h of hazards) {
        if (h.x > c.x) {
          assert.ok(h.x - c.x >= 2, "checkpoint gives >=2 tiles before a hazard");
        }
      }
    }

    // Timer fairness: any timer is many times the straight-line run, so
    // coin detours and a death or two still fit comfortably.
    const straightSec = Math.abs(goal.x - start.x) * 32 / PHYSICS.moveSpeed;
    if (g.settings.timeLimitSec > 0) {
      assert.ok(g.settings.timeLimitSec >= straightSec * 8,
        `timer ${g.settings.timeLimitSec}s vs straight run ${straightSec.toFixed(1)}s`);
    }
    assert.ok(coins.length >= 5, "coin route present");
  });
}

test("monsoon (easy): no timer, most lives, puddle clear of the step-jump landing", () => {
  const g = getTemplate("monsoon-gali").game;
  assert.equal(g.settings.timeLimitSec, 0);
  assert.ok(g.settings.lives > getTemplate("haveli-escape").game.settings.lives);
  // Regression guard for the Wave 5 fix: brick step at x=6, first puddle
  // must leave the x=7..9 landing runway open.
  const firstHazard = ofType(g, "hazard").sort((a, b) => a.x - b.x)[0];
  assert.ok(firstHazard.x >= 10, `first puddle at x=${firstHazard.x}, runway kept`);
});

test("bazaar (hard): 90s timer matches its signboard and is generous", () => {
  const g = getTemplate("bazaar-coin-run").game;
  assert.equal(g.settings.timeLimitSec, 90);
  assert.match(ofType(g, "signboard")[0].props.textEn, /90 seconds/);
  // Scripted coin-route run below finishes in seconds, not near 90.
  const sim = scriptedRun(g);
  assert.equal(sim.won, true);
  assert.ok(sim.elapsed < g.settings.timeLimitSec / 4,
    `bot ${sim.elapsed.toFixed(1)}s vs 90s limit`);
});

test("scripted novice completes every template without dying", () => {
  const routes = {
    "monsoon-gali": [],
    // Steps -> key balcony -> key -> goal (door opens on the way).
    "haveli-escape": [
      { x: 7, y: 11 }, { x: 8, y: 10 }, { x: 11, y: 8 },
      { x: 12, y: 8 }, { x: 37, y: 12 },
    ],
    "bazaar-coin-run": [],
  };
  for (const t of TEMPLATES) {
    const sim = scriptedRun(t.game, routes[t.id]);
    assert.equal(sim.won, true, `${t.id} bot won (dead=${sim.dead}, ` +
      `tile=${Math.floor(sim.player.x / 32)},${Math.floor(sim.player.y / 32)})`);
    assert.equal(sim.dead, false, `${t.id} bot survived`);
    assert.equal(sim.lives, t.game.settings.lives,
      `${t.id} bot lost no life (${sim.lives}/${t.game.settings.lives})`);
    assert.ok(sim.elapsed < 30, `${t.id} bot time ${sim.elapsed.toFixed(1)}s`);
    assert.ok(sim.collected.size >= 3, `${t.id} bot collected coins on route`);
  }
  const haveli = scriptedRun(getTemplate("haveli-escape").game, routes["haveli-escape"]);
  assert.ok(haveli.keys.has("haveli"), "haveli bot fetched the key");
  assert.ok(haveli.openedDoors.has("door-1"), "haveli bot opened the door");
});
