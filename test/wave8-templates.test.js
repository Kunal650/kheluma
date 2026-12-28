// Wave 8 (Tasks 95-97): three NEW templates — School ki Chhat (easy),
// Mela ki Raat (medium, key-door), Pahadi Rasta (hard, moving platforms).
// Completable evidence = validateLevel PASS (no errors, nothing
// unreachable, no warnings — Pahadi's platforms are active and
// tile-aligned so the validator models the ride, stricter than the
// Bazaar switch-platform warning-by-design) plus the same naive
// scripted player as templates-wave5.test.js: hold right, pulsed full
// jump when a hazard/enemy/step is just ahead. No waypoints: every new
// template's core route is a run-right route, including Mela's key
// (under the stall awning, before the gate) and Pahadi's ground path
// under its bonus platforms.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES, getTemplate, templateCopy } from "../src/templates.js";
import { validateGame, MAX_JSON_BYTES } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";
import { validateRules } from "../src/rules.js";
import { createSim, stepSim, PHYSICS } from "../src/sim.js";

const NEW_IDS = ["school-ki-chhat", "mela-ki-raat", "pahadi-rasta"];
const ofType = (game, type) => game.entities.filter((e) => e.type === type);
const DEVANAGARI = /[\u0900-\u097F]/;

// Naive scripted player, reused from templates-wave5.test.js (no
// waypoints needed for the Wave 8 core routes).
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

test("catalogue: 6 templates, Wave 8 ids/difficulties appended in order", () => {
  assert.equal(TEMPLATES.length, 6);
  assert.deepEqual(
    TEMPLATES.map((t) => t.id),
    ["monsoon-gali", "haveli-escape", "bazaar-coin-run", ...NEW_IDS],
  );
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 6);
  assert.deepEqual(
    TEMPLATES.map((t) => t.difficulty),
    ["easy", "medium", "hard", "easy", "medium", "hard"],
  );
  // Distinct layouts/themes and lives/timer across all six, not reskins.
  const signatures = TEMPLATES.map((t) =>
    JSON.stringify([t.game.width, t.game.layers.background, t.game.layers.solid]));
  assert.equal(new Set(signatures).size, 6);
  const settings = TEMPLATES.map((t) => JSON.stringify(t.game.settings));
  assert.equal(new Set(settings).size, 6, "lives/timer differ per template");
});

for (const id of NEW_IDS) {
  const t = getTemplate(id);

  test(`${id}: trilingual metadata, tutorial steps, labelled estimate`, () => {
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(t.name[lang]?.trim(), `name.${lang}`);
    }
    assert.match(t.name.hi, DEVANAGARI, "Hindi name");
    assert.ok(t.description.hi?.trim() && t.description.en?.trim(), "description hi/en");
    assert.match(t.description.hi, DEVANAGARI);
    assert.ok(t.tutorialSteps.length >= 4, "tutorial steps");
    let sum = 0;
    for (const step of t.tutorialSteps) {
      for (const lang of ["hi", "en", "hinglish"]) {
        assert.ok(step[lang]?.trim(), `step ${lang}`);
      }
      assert.match(step.hi, DEVANAGARI);
      assert.ok(step.minutes > 0, "step minutes");
      sum += step.minutes;
    }
    assert.equal(t.tutorialEstimateMinutes, sum, "estimate = sum of steps");
    assert.match(t.tutorialEstimateNote.en, /estimate/i);
    assert.match(t.tutorialEstimateNote.hi, /अंदाज़ा/);
    assert.match(t.tutorialEstimateNote.hinglish, /estimate/i);
  });

  test(`${id}: schema-valid, small, Hindi signboards, rule, fair settings`, () => {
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
    assert.ok(t.game.settings.lives >= 3, "at least 3 lives");
    assert.ok(t.game.settings.lives >= ofType(t.game, "hazard").length,
      "lives cover the hazards");
    assert.ok(ofType(t.game, "coin").length >= 5, "coin route present");
    const ids = t.game.entities.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, "entity ids unique");
    // Timer fairness: any timer is many times the straight-line run.
    const start = ofType(t.game, "start")[0];
    const goal = ofType(t.game, "goal")[0];
    const straightSec = Math.abs(goal.x - start.x) * 32 / PHYSICS.moveSpeed;
    if (t.game.settings.timeLimitSec > 0) {
      assert.ok(t.game.settings.timeLimitSec >= straightSec * 8,
        `timer ${t.game.settings.timeLimitSec}s vs straight run ${straightSec.toFixed(1)}s`);
    }
    // Enemies: at most one, much slower than the player, leash clear of
    // spawn and checkpoints (no respawn-into-guard).
    const enemies = ofType(t.game, "enemy");
    assert.ok(enemies.length <= 1, "at most one enemy");
    for (const e of enemies) {
      assert.ok(e.props.speed <= PHYSICS.moveSpeed * 0.3,
        `enemy speed ${e.props.speed} vs player ${PHYSICS.moveSpeed}`);
      assert.ok(Math.abs(e.x - start.x) > e.props.range, "leash clear of spawn");
      for (const c of ofType(t.game, "checkpoint")) {
        assert.ok(Math.abs(e.x - c.x) > e.props.range, "leash clear of checkpoint");
      }
    }
  });

  test(`${id}: validator PASS — no errors, no warnings, nothing unreachable`, () => {
    const v = validateLevel(t.game);
    assert.equal(v.ok, true, JSON.stringify(v.errors));
    assert.deepEqual(v.errors, []);
    assert.deepEqual(v.warnings, [], "no validator warnings (Pahadi platforms are modelled)");
    assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
    assert.ok(v.solutionLength > 10, `solution length ${v.solutionLength}`);
    const goal = ofType(t.game, "goal")[0];
    assert.deepEqual(v.path[v.path.length - 1], { x: goal.x, y: goal.y },
      "solution path ends at the goal");
  });

  test(`${id}: scripted novice completes it without dying or losing a life`, () => {
    const sim = scriptedRun(t.game);
    assert.equal(sim.won, true, `bot won (dead=${sim.dead}, ` +
      `tile=${Math.floor(sim.player.x / 32)},${Math.floor(sim.player.y / 32)})`);
    assert.equal(sim.dead, false, "bot survived");
    assert.equal(sim.lives, t.game.settings.lives,
      `bot lost no life (${sim.lives}/${t.game.settings.lives})`);
    assert.ok(sim.elapsed < 30, `bot time ${sim.elapsed.toFixed(1)}s`);
    assert.ok(sim.collected.size >= 3, "bot collected coins on route");
  });
}

test("school-ki-chhat (easy): most lives, no timer, single-tile puddles", () => {
  const g = getTemplate("school-ki-chhat").game;
  assert.equal(g.settings.timeLimitSec, 0);
  assert.ok(g.settings.lives >= 6);
  const hzX = ofType(g, "hazard").map((e) => e.x).sort((a, b) => a - b);
  for (let i = 1; i < hzX.length; i++) {
    assert.ok(hzX[i] > hzX[i - 1] + 1, "puddles are single tiles, never a run");
  }
  assert.ok(ofType(g, "checkpoint").length >= 1);
});

test("mela-ki-raat (medium): key before a full-height gate, checkpoints both sides", () => {
  const g = getTemplate("mela-ki-raat").game;
  const key = ofType(g, "key")[0];
  const door = ofType(g, "door")[0];
  assert.ok(key && door, "key and door exist");
  assert.equal(key.props.keyId, door.props.keyId, "key matches door");
  assert.ok(key.x < door.x, "key is before the door (validator phase-provable)");
  // The gate wall is full height above the door tile: no way over/around,
  // so the key-door path is required, not optional.
  for (let y = 0; y < door.y; y++) {
    const tile = g.layers.solid[y * g.width + door.x];
    assert.ok(tile !== 0 && tile !== 2, `gate wall solid at y=${y}`);
  }
  assert.ok(ofType(g, "checkpoint").some((c) => c.x < door.x),
    "a checkpoint sits before the door");
  assert.ok(ofType(g, "checkpoint").some((c) => c.x > door.x),
    "a checkpoint sits after the door");
  const guard = ofType(g, "enemy")[0];
  assert.ok(guard && guard.x > key.x && guard.x < door.x,
    "guard patrols between key and gate");
  // Bot evidence: it really fetches the key and opens the gate.
  const sim = scriptedRun(g);
  assert.ok(sim.keys.has("mela"), "bot fetched the key");
  assert.ok(sim.openedDoors.has("door-1"), "bot opened the gate");
  assert.equal(sim.won, true);
});

test("pahadi-rasta (hard): modelled platforms, 2-tile rockfall runs, timer", () => {
  const g = getTemplate("pahadi-rasta").game;
  const platforms = ofType(g, "movingPlatform");
  assert.ok(platforms.length >= 2, "at least two moving platforms");
  for (const p of platforms) {
    // Active + tile-aligned is what makes the validator model the ride
    // instead of warning MOVING_PLATFORM_NOT_MODELED.
    assert.equal(p.props.active, true, `${p.id} active from the start`);
    assert.ok(Number.isInteger(p.x) && Number.isInteger(p.y), `${p.id} tile-aligned`);
    assert.ok(Number.isInteger(p.props.wTiles), `${p.id} whole-tile width`);
    assert.ok(Number.isInteger(p.props.distance * 2), `${p.id} half-tile distance`);
  }
  // Hard but fair: widest hazard run is 2 tiles, leaving >=2 tiles of
  // margin against the ~4.74-tile jump distance.
  const hzX = ofType(g, "hazard").map((e) => e.x).sort((a, b) => a - b);
  let run = 0;
  let maxRun = 0;
  let prev = -99;
  for (const x of hzX) {
    run = x === prev + 1 ? run + 1 : 1;
    maxRun = Math.max(maxRun, run);
    prev = x;
  }
  assert.equal(maxRun, 2, "rockfall runs are 2 tiles (hard, still fair)");
  assert.ok(g.settings.timeLimitSec > 0, "timer is on");
  assert.ok(ofType(g, "checkpoint").length >= 1);
  // Core-route evidence: the run-right bot finishes on the ground path
  // under the platforms; validator unreachable=[] above proves the
  // deck coins are reachable by riding.
  const sim = scriptedRun(g);
  assert.equal(sim.won, true, "bot completes the core route");
  assert.ok(sim.elapsed < g.settings.timeLimitSec / 4,
    `bot ${sim.elapsed.toFixed(1)}s vs ${g.settings.timeLimitSec}s limit`);
});

test("templateCopy: Wave 8 remixes get fresh ids and stay independent", () => {
  for (const id of NEW_IDS) {
    const before = JSON.stringify(getTemplate(id).game);
    const copy = templateCopy(id);
    assert.match(copy.id, new RegExp(`^${id}-remix-\\d+$`));
    copy.entities[0].x = 9;
    copy.layers.solid[0] = 9;
    assert.equal(JSON.stringify(getTemplate(id).game), before, `${id} template untouched`);
    const clean = templateCopy(id);
    assert.equal(validateGame(clean).ok, true, `${id} copy schema-valid`);
    assert.equal(validateLevel(clean).ok, true, `${id} copy completable`);
  }
});
