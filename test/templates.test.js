// Tasks 25-27: starter templates — schema, validator solvability,
// tutorial metadata, remix-copy independence, and sim mechanics wiring.
// Completable evidence = validateLevel solution (path + length, nothing
// unreachable); the Bazaar moving platforms are shortcuts over a ground
// route, so its only warning is MOVING_PLATFORM_NOT_MODELED by design.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES, getTemplate, templateCopy } from "../src/templates.js";
import { validateGame, MAX_JSON_BYTES } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";
import { validateRules } from "../src/rules.js";
import { createSim, stepSim } from "../src/sim.js";

const byId = (id) => getTemplate(id);
const ofType = (game, type) => game.entities.filter((e) => e.type === type);
const DEVANAGARI = /[\u0900-\u097F]/;

test("catalogue: 6 templates, unique ids, full trilingual metadata", () => {
  assert.equal(TEMPLATES.length, 6);
  assert.deepEqual(
    TEMPLATES.map((t) => t.id),
    ["monsoon-gali", "haveli-escape", "bazaar-coin-run", "school-ki-chhat", "mela-ki-raat", "pahadi-rasta"],
  );
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 6);
  for (const t of TEMPLATES) {
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(t.name[lang]?.trim(), `${t.id} name.${lang}`);
    }
    assert.match(t.name.hi, DEVANAGARI, `${t.id} Hindi name`);
    assert.ok(t.description.hi?.trim() && t.description.en?.trim(), `${t.id} description`);
    assert.ok(["easy", "medium", "hard", "easy", "medium", "hard"].includes(t.difficulty), `${t.id} difficulty`);
    assert.ok(t.game && typeof t.game === "object", `${t.id} game`);
  }
  assert.deepEqual(TEMPLATES.map((t) => t.difficulty), ["easy", "medium", "hard", "easy", "medium", "hard"]);
});

test("tutorial steps: all languages, minutes sum to the labelled estimate", () => {
  for (const t of TEMPLATES) {
    assert.ok(t.tutorialSteps.length >= 4, `${t.id} steps`);
    let sum = 0;
    for (const step of t.tutorialSteps) {
      for (const lang of ["hi", "en", "hinglish"]) {
        assert.ok(step[lang]?.trim(), `${t.id} step ${lang}`);
      }
      assert.match(step.hi, DEVANAGARI);
      assert.ok(step.minutes > 0, `${t.id} step minutes`);
      sum += step.minutes;
    }
    assert.equal(t.tutorialEstimateMinutes, sum, `${t.id} estimate = sum of steps`);
    // The time claim must be labelled an estimate, never a measurement.
    assert.match(t.tutorialEstimateNote.en, /estimate/i);
    assert.match(t.tutorialEstimateNote.hi, /अंदाज़ा/);
    assert.match(t.tutorialEstimateNote.hinglish, /estimate/i);
  }
  // Task 25 novice remix path: change coin, move goal, add signboard,
  // share — script-estimated under 10 minutes total.
  const monsoon = byId("monsoon-gali");
  assert.ok(monsoon.tutorialEstimateMinutes < 10,
    `monsoon estimate ${monsoon.tutorialEstimateMinutes} < 10`);
  const stepsEn = monsoon.tutorialSteps.map((s) => s.en.toLowerCase()).join(" ");
  for (const keyword of ["coin", "goal", "signboard", "link"]) {
    assert.ok(stepsEn.includes(keyword), `monsoon tutorial covers "${keyword}"`);
  }
});

for (const t of TEMPLATES) {
  test(`${t.id}: schema-valid, size-capped, Hindi signboards, rule, settings`, () => {
    const schema = validateGame(t.game);
    assert.equal(schema.ok, true, JSON.stringify(schema.errors));
    const bytes = new TextEncoder().encode(JSON.stringify(t.game)).length;
    assert.ok(bytes < MAX_JSON_BYTES, `${bytes} < ${MAX_JSON_BYTES}`);
    assert.ok(bytes < 16 * 1024, `template stays small for sharing: ${bytes} bytes`);

    assert.equal(ofType(t.game, "start").length, 1);
    assert.equal(ofType(t.game, "goal").length, 1);
    const signs = ofType(t.game, "signboard");
    assert.ok(signs.length >= 2, "at least two signboards");
    for (const s of signs) {
      assert.match(s.props.textHi, DEVANAGARI, `${s.id} Hindi text`);
      assert.ok(s.props.textEn?.trim(), `${s.id} English text`);
    }
    assert.ok(t.game.rules.length >= 1, "at least one Jab/Agar/Toh rule");
    assert.equal(validateRules(t.game.rules).ok, true);
    assert.ok(Number.isInteger(t.game.settings.lives), "lives setting");
    assert.equal(typeof t.game.settings.timeLimitSec, "number", "timer setting");
    // Entity ids unique inside the game too.
    const ids = t.game.entities.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  test(`${t.id}: validator PASS — completable, nothing unreachable`, () => {
    const v = validateLevel(t.game);
    assert.equal(v.ok, true, JSON.stringify(v.errors));
    assert.deepEqual(v.errors, []);
    assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
    assert.ok(v.solutionLength > 10, `solution length ${v.solutionLength}`);
    assert.ok(v.path.length >= 2, "solution path present");
    const goal = ofType(t.game, "goal")[0];
    assert.deepEqual(v.path[v.path.length - 1], { x: goal.x, y: goal.y },
      "solution path ends at the goal");
    if (t.id === "bazaar-coin-run") {
      // By design: platforms are shortcuts over a walkable ground route.
      assert.deepEqual(v.warnings.map((w) => w.code), ["MOVING_PLATFORM_NOT_MODELED"]);
    } else {
      assert.deepEqual(v.warnings, [], `${t.id} has no validator warnings`);
    }
  });
}

test("templates are distinct layouts/themes, not reskins", () => {
  const signatures = TEMPLATES.map((t) =>
    JSON.stringify([t.game.width, t.game.layers.background, t.game.layers.solid]));
  assert.equal(new Set(signatures).size, 6);
  const settings = TEMPLATES.map((t) => JSON.stringify(t.game.settings));
  assert.equal(new Set(settings).size, 6, "lives/timer differ per template");
});

test("haveli: key before door, checkpoint before door, chasing guard", () => {
  const game = byId("haveli-escape").game;
  const key = ofType(game, "key")[0];
  const door = ofType(game, "door")[0];
  assert.ok(key && door, "key and door exist");
  assert.equal(key.props.keyId, door.props.keyId, "key matches door");
  assert.ok(key.x < door.x, "key is before the door");
  assert.ok(ofType(game, "checkpoint").some((c) => c.x < door.x),
    "a checkpoint sits before the door");
  const guard = ofType(game, "enemy")[0];
  assert.equal(guard.props.behaviour, "chase");
  assert.ok(guard.x < door.x, "guard patrols the escape route");
});

test("bazaar: moving platforms, switch wired to one, coin route, timer", () => {
  const game = byId("bazaar-coin-run").game;
  const platforms = ofType(game, "movingPlatform");
  assert.ok(platforms.length >= 2, "at least two moving platforms");
  const sw = ofType(game, "switch")[0];
  assert.ok(sw, "switch exists");
  assert.ok(platforms.some((p) => p.id === sw.props.targetId),
    "switch targets a real platform");
  assert.ok(ofType(game, "coin").length >= 10, "coin route of 10+");
  assert.ok(game.settings.timeLimitSec > 0, "timer is on");
  assert.ok(ofType(game, "checkpoint").length >= 1);
});

test("monsoon: gentle first game — extra lives, no timer", () => {
  const game = byId("monsoon-gali").game;
  assert.ok(game.settings.lives >= 5);
  assert.equal(game.settings.timeLimitSec, 0);
  assert.ok(ofType(game, "coin").length >= 5, "enough coins for its rule");
});

test("getTemplate / templateCopy: lookup, fresh ids, deep independence", () => {
  assert.equal(getTemplate("nope"), null);
  assert.equal(templateCopy("nope"), null);

  const a = templateCopy("monsoon-gali");
  const b = templateCopy("monsoon-gali");
  assert.ok(a.id && b.id && a.id !== b.id, "each remix gets a fresh id");
  assert.match(a.id, /^monsoon-gali-remix-\d+$/);
  assert.equal(templateCopy("monsoon-gali", "my-game").id, "my-game");

  // Mutating a copy must not leak into the template or other copies.
  const before = JSON.stringify(byId("monsoon-gali").game);
  a.name = "बदला हुआ";
  a.entities[0].x = 9;
  a.entities.push({ id: "coin-x", type: "coin", x: 2, y: 12 });
  a.layers.solid[0] = 9;
  a.rules[0].then.n = 5;
  a.settings.lives = 1;
  assert.equal(JSON.stringify(byId("monsoon-gali").game), before, "template untouched");
  assert.notEqual(b.entities[0].x, 9, "sibling copy untouched");
  assert.equal(b.settings.lives, 5);

  // An untouched copy is itself a valid, completable game.
  const copy = templateCopy("haveli-escape");
  assert.equal(validateGame(copy).ok, true);
  assert.equal(validateLevel(copy).ok, true);
});

test("sim smoke: every template spawns and the player can move right", () => {
  for (const t of TEMPLATES) {
    const sim = createSim(t.game);
    const startX = sim.player.x;
    for (let i = 0; i < 60; i++) stepSim(sim, { right: true });
    assert.ok(sim.player.x > startX + 32, `${t.id} player moved`);
    assert.equal(sim.dead, false, `${t.id} not dead after 1s`);
    assert.ok(sim.score >= 1, `${t.id} first coin collected on the route`);
  }
});

test("sim mechanics: haveli key opens its door; bazaar switch starts platform", () => {
  const place = (sim, tx, ty) => {
    sim.player.x = tx * 32 + 4;
    sim.player.y = ty * 32 + 4;
    sim.player.vx = 0;
    sim.player.vy = 0;
  };

  const haveli = createSim(byId("haveli-escape").game);
  const key = ofType(haveli.game, "key")[0];
  place(haveli, key.x, key.y);
  stepSim(haveli, {});
  assert.ok(haveli.keys.has("haveli"), "key collected");
  const door = ofType(haveli.game, "door")[0];
  place(haveli, door.x - 1, door.y);
  stepSim(haveli, {});
  assert.ok(haveli.openedDoors.has(door.id), "door opened with the key");

  const bazaar = createSim(byId("bazaar-coin-run").game);
  const platform = bazaar.platforms.find((p) => p.id === "platform-1");
  assert.equal(platform.active, false, "platform starts stopped");
  const sw = ofType(bazaar.game, "switch")[0];
  place(bazaar, sw.x, sw.y);
  stepSim(bazaar, {});
  assert.equal(platform.active, true, "switch started the platform");
});
