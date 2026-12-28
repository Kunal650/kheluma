// Wave 23 Task 179: template balance re-audit. Every template is
// validated (validateLevel) AND actually played by a deterministic
// scripted bot in the real sim — winnable means the bot reaches the
// goal with zero respawns, not just that a path exists on paper.
// Counts/budgets below are the measured values from the audit
// (docs/TEMPLATE-BALANCE-AUDIT.md); if a template changes on purpose,
// re-measure and update both together.
//
// Bot: run toward the key(s) then the goal, jump when a hazard/enemy
// is `trigger` tiles ahead, a solid step blocks the feet, or the
// waypoint is above; jump is held `hold` ticks. It is not a human —
// trigger <= 1.1 (jumping at the last instant) fails every template,
// which is a bot reaction limit, not a level verdict. The audit
// finding this file guards: in the two easy templates a full-hold
// jump over the first step used to land inside the first puddle's
// edge (monsoon hazard x=10, school x=12); both puddles moved one
// tile right (x=11 / x=13), so easy templates must now win clean at
// every jump-hold from a tap to a full hold.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEMPLATES } from "../src/templates.js";
import { validateLevel, VALIDATOR_MODEL } from "../src/validator.js";
import { createSim, stepSim, PHYSICS } from "../src/sim.js";

const of = (g, t) => g.entities.filter((e) => e.type === t);

function botRun(game, opts) {
  const waypoints = [...of(game, "key").sort((a, b) => a.x - b.x), of(game, "goal")[0]]
    .map((e) => ({ x: e.x, y: e.y }));
  const s = createSim(game);
  const ts = game.tileSize;
  const hazards = of(game, "hazard");
  let wi = 0, jumpHold = 0, stuck = 0, lastX = s.player.x;
  for (let tick = 0; tick < 60 * 240 && !s.won && !s.dead; tick++) {
    const p = s.player, pcx = (p.x + p.w / 2) / ts, pcy = (p.y + p.h / 2) / ts;
    while (wi < waypoints.length - 1) {
      const w = waypoints[wi];
      if (Math.abs(pcx - (w.x + 0.5)) < 0.6 && Math.abs(pcy - (w.y + 0.5)) < 1.2) wi++;
      else break;
    }
    const w = waypoints[wi], dx = (w.x + 0.5) - pcx;
    const dir = dx > 0.15 ? 1 : dx < -0.15 ? -1 : 0;
    let wantJump = false;
    if (p.onGround) {
      for (const h of hazards) {
        const ahead = (h.x + 0.5 - pcx) * (dir || 1);
        if (ahead > 0 && ahead <= opts.trigger && Math.abs(h.y + 0.5 - pcy) < 1.0) wantJump = true;
      }
      for (const e of s.enemies) {
        if (!e.alive) continue;
        const ahead = ((e.x + e.w / 2) / ts - pcx) * (dir || 1);
        if (ahead > 0 && ahead <= opts.trigger && Math.abs((e.y + e.h / 2) / ts - pcy) < 1.0) wantJump = true;
      }
      const footTx = Math.floor(pcx + dir * 0.55), footTy = Math.floor((p.y + p.h - 4) / ts);
      const tile = game.layers.solid[footTy * game.width + footTx];
      if (dir !== 0 && tile !== 0 && tile !== 2) wantJump = true;
      if ((w.y + 0.5) < pcy - 0.8 && Math.abs(dx) < 2.5) wantJump = true;
      if (dir !== 0 && Math.abs(p.x - lastX) < 0.01) { if (++stuck > 8) wantJump = true; } else stuck = 0;
    }
    lastX = p.x;
    if (wantJump && jumpHold === 0) jumpHold = opts.hold;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    stepSim(s, { left: dir < 0, right: dir > 0, jump });
  }
  return { won: s.won, dead: s.dead, sec: s.elapsed, respawns: s.respawnCount,
    coins: s.collected.size, livesLeft: s.lives };
}

// Measured 2026-12-28 (Task 179 audit, after the puddle fix).
// bot = canonical bot run (trigger 1.4; hold 12, haveli hold 20 —
// its balcony climb needs a fuller jump, as a human would hold).
const MEASURED = {
  "monsoon-gali":    { difficulty: "easy",   coins: 8,  coinValue: 8,  enemies: 1, hazards: 2, maxRun: 1, lives: 5, timer: 0,   checkpoints: 1, platforms: 0, warnings: [],                                solution: 37, botSec: 4.87, botCoins: 5 },
  "haveli-escape":   { difficulty: "medium", coins: 7,  coinValue: 7,  enemies: 1, hazards: 1, maxRun: 1, lives: 3, timer: 180, checkpoints: 2, platforms: 0, warnings: [],                                solution: 36, botSec: 5.22, botCoins: 2, botHold: 20 },
  "bazaar-coin-run": { difficulty: "hard",   coins: 12, coinValue: 16, enemies: 0, hazards: 3, maxRun: 2, lives: 3, timer: 90,  checkpoints: 1, platforms: 2, warnings: ["MOVING_PLATFORM_NOT_MODELED"],    solution: 40, botSec: 5.70, botCoins: 6 },
  "school-ki-chhat": { difficulty: "easy",   coins: 6,  coinValue: 6,  enemies: 1, hazards: 2, maxRun: 1, lives: 6, timer: 0,   checkpoints: 1, platforms: 0, warnings: [],                                solution: 39, botSec: 5.02, botCoins: 4 },
  "mela-ki-raat":    { difficulty: "medium", coins: 7,  coinValue: 7,  enemies: 1, hazards: 2, maxRun: 1, lives: 4, timer: 150, checkpoints: 2, platforms: 0, warnings: [],                                solution: 39, botSec: 5.55, botCoins: 6 },
  "pahadi-rasta":    { difficulty: "hard",   coins: 11, coinValue: 15, enemies: 1, hazards: 4, maxRun: 2, lives: 4, timer: 120, checkpoints: 1, platforms: 2, warnings: [],                                solution: 51, botSec: 6.22, botCoins: 7 },
};

test("audit covers exactly the six templates", () => {
  assert.deepEqual(TEMPLATES.map((t) => t.id).sort(), Object.keys(MEASURED).sort());
});

for (const t of TEMPLATES) {
  const m = MEASURED[t.id];
  const g = t.game;

  test(`${t.id}: validator PASS, nothing unreachable, warnings only by design`, () => {
    const v = validateLevel(g);
    assert.equal(v.ok, true, JSON.stringify(v.errors));
    assert.deepEqual(v.errors, []);
    assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
    assert.deepEqual(v.warnings.map((w) => w.code), m.warnings);
    assert.equal(v.solutionLength, m.solution, "measured solution length (tiles)");
    assert.ok(v.reachableTiles > 0);
  });

  test(`${t.id}: measured counts inside balance budgets`, () => {
    assert.equal(t.difficulty, m.difficulty);
    const coins = of(g, "coin"), hazards = of(g, "hazard"), enemies = of(g, "enemy");
    assert.equal(coins.length, m.coins);
    assert.equal(coins.reduce((a, c) => a + (c.props?.value ?? 1), 0), m.coinValue);
    assert.equal(enemies.length, m.enemies);
    assert.equal(hazards.length, m.hazards);
    assert.equal(of(g, "checkpoint").length, m.checkpoints);
    assert.equal(of(g, "movingPlatform").length, m.platforms);
    assert.equal(g.settings.lives, m.lives);
    assert.equal(g.settings.timeLimitSec, m.timer);
    // Budgets (measured headroom, not wishes):
    const hzSet = new Set(hazards.map((h) => `${h.x},${h.y}`));
    let maxRun = 0;
    for (const h of hazards) { let r = 1; while (hzSet.has(`${h.x + r},${h.y}`)) r++; maxRun = Math.max(maxRun, r); }
    assert.equal(maxRun, m.maxRun);
    assert.ok(maxRun <= 2, "widest hazard run <= 2 tiles");
    assert.ok(VALIDATOR_MODEL.maxJumpDistanceTiles - maxRun >= 2.5,
      `jump margin ${VALIDATOR_MODEL.maxJumpDistanceTiles} - ${maxRun} tiles`);
    assert.ok(g.settings.lives >= hazards.length, "lives cover hazard count");
    assert.ok(hazards.length / g.width <= 0.1, "hazard density <= 1 per 10 tiles");
    const start = of(g, "start")[0];
    for (const threat of [...hazards, ...enemies]) {
      assert.ok(Math.abs(threat.x - start.x) >= 5, "no threat within 5 tiles of spawn");
    }
    for (const e of enemies) {
      assert.ok(e.props.speed <= PHYSICS.moveSpeed / 4,
        `enemy speed ${e.props.speed} <= 25% of player ${PHYSICS.moveSpeed}`);
    }
    for (const rule of g.rules) {
      if (rule.when.event === "coinCollected" && rule.when.count) {
        assert.ok(rule.when.count <= coins.length,
          `coin rule threshold ${rule.when.count} <= ${coins.length} coins (all reachable)`);
      }
    }
    // Difficulty label vs measured shape:
    if (m.difficulty === "easy") {
      assert.equal(m.timer, 0, "easy: no timer pressure");
      assert.ok(m.lives >= 5, "easy: generous lives");
      assert.equal(m.maxRun, 1, "easy: single-tile hazards only");
    }
    if (m.difficulty === "hard") {
      assert.ok(m.maxRun === 2 && m.platforms === 2, "hard: 2-tile hazard runs + moving platforms");
      assert.ok(m.timer > 0, "hard: a timer exists (slack measured in the bot test)");
    }
  });

  test(`${t.id}: scripted bot wins clean in the real sim (winnable, not just provable)`, () => {
    const bot = botRun(g, { trigger: 1.4, hold: m.botHold ?? 12 });
    assert.equal(bot.won, true, `bot must reach the goal (dead=${bot.dead})`);
    assert.equal(bot.respawns, 0, "zero deaths on the intended route");
    assert.equal(bot.livesLeft, m.lives, "no life lost");
    assert.ok(Math.abs(bot.sec - m.botSec) < 0.5, `bot time ${bot.sec.toFixed(2)}s ~ measured ${m.botSec}s`);
    assert.equal(bot.coins, m.botCoins, "coins on the ground route (rest are optional-route coins)");
    if (m.timer > 0) {
      assert.ok(m.timer / bot.sec >= 10,
        `timer slack ${(m.timer / bot.sec).toFixed(1)}x the direct run — timer is not the binding constraint`);
    }
  });
}

for (const t of TEMPLATES.filter((x) => x.difficulty === "easy")) {
  test(`${t.id} (easy): full-hold jump never lands in the first puddle (Task 179 fix)`, () => {
    // Tap to full hold: every jump-hold a touch player might use.
    for (const hold of [9, 12, 16, 20, 30]) {
      const bot = botRun(t.game, { trigger: 1.4, hold });
      assert.equal(bot.won, true, `hold=${hold} ticks must still win`);
      assert.equal(bot.respawns, 0, `hold=${hold} ticks must not die (first-puddle trap)`);
    }
  });
}

test("audit doc carries the measured table and the honest phone status", () => {
  const doc = readFileSync(new URL("../docs/TEMPLATE-BALANCE-AUDIT.md", import.meta.url), "utf8");
  for (const id of Object.keys(MEASURED)) assert.ok(doc.includes(id), `doc mentions ${id}`);
  assert.match(doc, /UNTESTED/, "real-phone status stated honestly");
  assert.match(doc, /MOVING_PLATFORM_NOT_MODELED/, "bazaar warning not hidden");
});
