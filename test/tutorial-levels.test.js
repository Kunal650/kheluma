// Wave 13 Task 126: tutorial level series — 3 small guided levels.
// Schema-valid, validator PASS (0 errors, nothing unreachable), Hindi
// guided steps + signboards, and a deterministic scripted novice bot
// (same naive player as templates-wave5.test.js: hold right, pulsed
// full jump when a hazard/enemy/step is just ahead) wins every level
// without losing a life. Level 3's switch-started platform carries the
// MOVING_PLATFORM_NOT_MODELED warning by design (Bazaar pattern: bonus
// shortcut over an open ground route); levels 1-2 have no warnings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tutorialLevels } from "../src/tutorial-levels.js";
import { validateGame } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";
import { createSim, stepSim } from "../src/sim.js";

const ofType = (game, type) => game.entities.filter((e) => e.type === type);
const DEVANAGARI = /[\u0900-\u097F]/;

// Naive scripted player, copied from templates-wave5.test.js.
function scriptedRun(game) {
  const sim = createSim(game);
  let jumpHold = 0;
  for (let i = 0; i < 60 * 60 && !sim.won && !sim.dead; i++) {
    const p = sim.player;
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
      if (hazardAhead || enemyAhead || stepAhead) jumpHold = 16;
    }
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold -= 1;
    stepSim(sim, { right: true, jump });
  }
  return sim;
}

test("series: exactly 3 levels in order, unique ids, small maps", () => {
  const levels = tutorialLevels();
  assert.equal(levels.length, 3);
  assert.deepEqual(levels.map((l) => l.order), [1, 2, 3]);
  assert.deepEqual(levels.map((l) => l.teaches),
    ["walk-jump", "coin-key-door", "enemy-switch-platform"]);
  assert.equal(new Set(levels.map((l) => l.id)).size, 3);
  for (const l of levels) {
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(l.name[lang]?.trim(), `${l.id} name.${lang}`);
    }
    assert.match(l.name.hi, DEVANAGARI, `${l.id} Hindi name`);
    assert.ok(l.description.hi?.trim() && l.description.en?.trim(), `${l.id} description`);
    // Small guided maps, gentler than the 36-46 wide templates.
    assert.ok(l.game.width <= 32, `${l.id} width ${l.game.width}`);
    assert.equal(l.game.settings.timeLimitSec, 0, `${l.id} no timer pressure`);
    assert.ok(l.game.settings.lives >= 5, `${l.id} generous lives`);
  }
});

test("guided steps: Hindi non-empty (plus en/hinglish) on every level", () => {
  for (const l of tutorialLevels()) {
    assert.ok(l.steps.length >= 3, `${l.id} steps`);
    for (const step of l.steps) {
      assert.ok(step.hi?.trim(), `${l.id} step hi non-empty`);
      assert.match(step.hi, DEVANAGARI, `${l.id} step hi is Hindi`);
      assert.ok(step.en?.trim() && step.hinglish?.trim(), `${l.id} step en/hinglish`);
    }
  }
});

for (const l of tutorialLevels()) {
  test(`${l.id}: schema-valid, Hindi signboards, one start/goal`, () => {
    const schema = validateGame(l.game);
    assert.equal(schema.ok, true, JSON.stringify(schema.errors));
    assert.equal(ofType(l.game, "start").length, 1);
    assert.equal(ofType(l.game, "goal").length, 1);
    const signs = ofType(l.game, "signboard");
    assert.ok(signs.length >= 2, "guided signboards inside the level");
    for (const s of signs) {
      assert.match(s.props.textHi, DEVANAGARI, `${s.id} Hindi text`);
      assert.ok(s.props.textEn?.trim(), `${s.id} English text`);
    }
    const ids = l.game.entities.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, "entity ids unique");
  });

  test(`${l.id}: validator PASS — 0 errors, nothing unreachable`, () => {
    const v = validateLevel(l.game);
    assert.equal(v.ok, true, JSON.stringify(v.errors));
    assert.deepEqual(v.errors, []);
    assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
    assert.ok(v.solutionLength > 10, `solution length ${v.solutionLength}`);
    const goal = ofType(l.game, "goal")[0];
    assert.deepEqual(v.path[v.path.length - 1], { x: goal.x, y: goal.y },
      "solution path ends at the goal");
    if (l.order === 3) {
      // By design: switch-started platform is a bonus shortcut over an
      // open ground route; the validator does not model switch state.
      assert.deepEqual(v.warnings.map((w) => w.code), ["MOVING_PLATFORM_NOT_MODELED"]);
    } else {
      assert.deepEqual(v.warnings, [], `${l.id} has no validator warnings`);
    }
  });

  test(`${l.id}: scripted novice bot wins without losing a life`, () => {
    const sim = scriptedRun(l.game);
    assert.equal(sim.won, true, `${l.id} bot won (dead=${sim.dead}, ` +
      `tile=${Math.floor(sim.player.x / 32)},${Math.floor(sim.player.y / 32)})`);
    assert.equal(sim.dead, false, `${l.id} bot survived`);
    assert.equal(sim.lives, l.game.settings.lives,
      `${l.id} bot lost no life (${sim.lives}/${l.game.settings.lives})`);
    assert.ok(sim.elapsed < 30, `${l.id} bot time ${sim.elapsed.toFixed(1)}s`);
    assert.ok(sim.collected.size >= 3, `${l.id} bot collected coins on route`);
  });
}

test("level 1 teaches walk/jump: hazard to jump, no key/enemy/switch yet", () => {
  const g = tutorialLevels()[0].game;
  assert.equal(ofType(g, "hazard").length, 1, "one puddle to jump");
  assert.equal(ofType(g, "key").length, 0);
  assert.equal(ofType(g, "enemy").length, 0);
  assert.equal(ofType(g, "switch").length, 0);
  assert.ok(ofType(g, "coin").length >= 4);
});

test("level 2 teaches coin+key-door: key before its door, bot opens it", () => {
  const g = tutorialLevels()[1].game;
  const key = ofType(g, "key")[0];
  const door = ofType(g, "door")[0];
  assert.ok(key && door, "key and door exist");
  assert.equal(key.props.keyId, door.props.keyId, "key matches door");
  assert.ok(key.x < door.x, "key is before the door");
  assert.ok(ofType(g, "coin").length >= 5, "coin route present");
  const sim = scriptedRun(g);
  assert.ok(sim.keys.has("tutorial"), "bot fetched the key");
  assert.ok(sim.openedDoors.has("door-1"), "bot opened the door");
});

test("level 3 teaches enemy+switch/platform: bot jumps guard, switch starts platform", () => {
  const g = tutorialLevels()[2].game;
  const enemy = ofType(g, "enemy")[0];
  assert.ok(enemy, "guard exists");
  assert.equal(enemy.props.behaviour, "patrol");
  const platform = ofType(g, "movingPlatform")[0];
  const sw = ofType(g, "switch")[0];
  assert.ok(platform && sw, "platform and switch exist");
  assert.equal(sw.props.targetId, platform.id, "switch targets the platform");
  assert.equal(platform.props.active, false, "platform starts stopped");
  const sim = scriptedRun(g);
  assert.equal(sim.won, true, "bot won");
  assert.equal(sim.platforms.find((p) => p.id === platform.id).active, true,
    "bot pressed the switch and the platform started");
});

test("tutorialLevels(): deep copy — mutating a copy never leaks", () => {
  const a = tutorialLevels();
  const b = tutorialLevels();
  assert.notEqual(a, b);
  assert.notEqual(a[0].game, b[0].game);
  const before = JSON.stringify(b);
  a[0].game.name = "बदला हुआ";
  a[0].game.entities[0].x = 9;
  a[0].game.layers.solid[0] = 9;
  a[0].steps[0].hi = "बदला हुआ";
  a[1].game.entities.push({ id: "coin-x", type: "coin", x: 2, y: 10 });
  assert.equal(JSON.stringify(b), before, "sibling copy untouched");
  assert.equal(JSON.stringify(tutorialLevels()), before, "series untouched");
  // An untouched copy is itself valid and completable.
  const fresh = tutorialLevels();
  for (const l of fresh) {
    assert.equal(validateGame(l.game).ok, true, l.id);
    assert.equal(validateLevel(l.game).ok, true, l.id);
  }
});
