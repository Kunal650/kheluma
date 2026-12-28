// Wave 16 Task 141: jam demo — theme-agnostic practice game for a
// January 2027 jam. Completable evidence = validateLevel PASS (no
// errors, no warnings, nothing unreachable) plus the same naive
// scripted novice bot as templates-wave5/wave8 (hold right, pulsed
// full jump when a hazard/enemy/step is just ahead; the demo's core
// route is a run-right route, key on the main path before its door).
// Also: share-link and single-file HTML export round-trips, theme
// adaptation via adaptJamDemo(), and the honesty note in
// docs/JAM-DEMO.md (practice demo, not a jam entry, 0 users).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JAM_DEMO, adaptJamDemo } from "../tools/jam-demo.mjs";
import { validateGame, MAX_JSON_BYTES, THEME_IDS, MUSIC_IDS } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";
import { validateRules } from "../src/rules.js";
import { createSim, stepSim } from "../src/sim.js";
import { encodeShareLink, decodeShareHash } from "../src/share.js";
import { sanitizeGame } from "../src/transfer.js";
import { buildExportHtml, EXPORT_REQUIRED_MODULES, EXPORT_MAX_BYTES } from "../src/exporter.js";

const game = JAM_DEMO.game;
const ofType = (g, type) => g.entities.filter((e) => e.type === type);
const DEVANAGARI = /[\u0900-\u097F]/;

// Naive scripted player, reused from test/wave8-templates.test.js.
function scriptedRun(g) {
  const sim = createSim(g);
  let jumpHold = 0;
  for (let i = 0; i < 60 * 60 && !sim.won && !sim.dead; i++) {
    const p = sim.player;
    if (jumpHold === 0 && p.onGround) {
      const feetY = Math.floor((p.y + p.h - 1) / 32);
      const edge = p.x + p.w;
      const hazardAhead = g.entities.some((e) =>
        e.type === "hazard" && e.y === feetY &&
        e.x * 32 - edge > -10 && e.x * 32 - edge < 28);
      const enemyAhead = sim.enemies.some((e) =>
        e.alive && Math.abs(e.y - p.y) < 32 &&
        e.x - edge > -10 && e.x - edge < 32);
      let stepAhead = false;
      for (let tx = Math.floor(edge / 32); tx <= Math.floor((edge + 32) / 32); tx++) {
        const tile = g.layers.solid[feetY * g.width + tx];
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

test("metadata: trilingual, adaptation slots cover every signboard", () => {
  assert.equal(JAM_DEMO.id, "jam-demo");
  for (const lang of ["hi", "en", "hinglish"]) {
    assert.ok(JAM_DEMO.name[lang]?.trim(), `name.${lang}`);
    assert.ok(JAM_DEMO.description[lang]?.trim(), `description.${lang}`);
  }
  assert.match(JAM_DEMO.name.hi, DEVANAGARI);
  // The description itself must not oversell: not a jam entry.
  assert.match(JAM_DEMO.description.en, /not a jam entry/i);
  const slots = JAM_DEMO.adaptationSlots;
  assert.ok(slots.length >= 6, "adaptation slots listed");
  for (const s of slots) {
    assert.ok(s.slot?.trim() && s.field?.trim() && s.note?.trim(), `slot ${s.slot}`);
  }
  // One slot per signboard, naming the exact override field.
  const fields = slots.map((s) => s.field);
  for (const sign of ofType(game, "signboard")) {
    assert.ok(fields.includes(`signTexts.${sign.id}`), `slot for ${sign.id}`);
  }
  for (const field of ["name", "theme", "music", "hud.scoreLabel", "endText"]) {
    assert.ok(fields.includes(field), `slot field ${field}`);
  }
});

test("demo game: schema-valid, small, three acts, placeholder theme", () => {
  const schema = validateGame(game);
  assert.equal(schema.ok, true, JSON.stringify(schema.errors));
  const bytes = new TextEncoder().encode(JSON.stringify(game)).length;
  assert.ok(bytes < MAX_JSON_BYTES, `${bytes} < ${MAX_JSON_BYTES}`);
  assert.ok(bytes < 16 * 1024, `demo stays small for sharing: ${bytes} bytes`);

  assert.equal(ofType(game, "start").length, 1);
  assert.equal(ofType(game, "goal").length, 1);
  const signs = ofType(game, "signboard");
  assert.deepEqual(signs.map((s) => s.id), ["sign-act1", "sign-act2", "sign-act3"]);
  for (const s of signs) {
    assert.match(s.props.textHi, DEVANAGARI, `${s.id} Hindi text`);
    assert.ok(s.props.textEn?.trim(), `${s.id} English text`);
    // Placeholder markers stay visible until a theme replaces them.
    assert.match(s.props.textEn, /\[Theme:/, `${s.id} theme placeholder`);
  }
  assert.ok(game.rules.length >= 1, "at least one Jab/Agar/Toh rule");
  assert.equal(validateRules(game.rules).ok, true);
  const ids = game.entities.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, "entity ids unique");

  // Key before its full-height door, checkpoints on both sides.
  const key = ofType(game, "key")[0];
  const door = ofType(game, "door")[0];
  assert.equal(key.props.keyId, door.props.keyId, "key matches door");
  assert.ok(key.x < door.x, "key is before the door");
  for (let y = 0; y < door.y; y++) {
    const tile = game.layers.solid[y * game.width + door.x];
    assert.ok(tile !== 0 && tile !== 2, `door wall solid at y=${y}`);
  }
  assert.ok(ofType(game, "checkpoint").some((c) => c.x < door.x), "checkpoint before door");
  assert.ok(ofType(game, "checkpoint").some((c) => c.x > door.x), "checkpoint after door");

  // Theme-agnostic dressing: valid placeholder ids, music off, no timer.
  assert.ok(THEME_IDS.includes(game.settings.theme), "placeholder theme is a real id");
  assert.equal(game.settings.music, "none");
  assert.equal(game.settings.timeLimitSec, 0);
  assert.ok(game.settings.lives >= 5, "generous lives for a demo");

  // The one platform is active + tile-aligned (validator-modelled).
  const platforms = ofType(game, "movingPlatform");
  assert.equal(platforms.length, 1);
  assert.equal(platforms[0].props.active, true);
  assert.ok(Number.isInteger(platforms[0].x) && Number.isInteger(platforms[0].y));
});

test("validator PASS — no errors, no warnings, nothing unreachable", () => {
  const v = validateLevel(game);
  assert.equal(v.ok, true, JSON.stringify(v.errors));
  assert.deepEqual(v.errors, []);
  assert.deepEqual(v.warnings, [], "no validator warnings (platform is modelled)");
  assert.deepEqual(v.unreachable, [], "every coin/key/checkpoint/goal reachable");
  assert.ok(v.solutionLength > 10, `solution length ${v.solutionLength}`);
  const goal = ofType(game, "goal")[0];
  assert.deepEqual(v.path[v.path.length - 1], { x: goal.x, y: goal.y },
    "solution path ends at the goal");
});

test("scripted novice bot completes it, key and door included, no life lost", () => {
  const sim = scriptedRun(game);
  assert.equal(sim.won, true, `bot won (dead=${sim.dead}, ` +
    `tile=${Math.floor(sim.player.x / 32)},${Math.floor(sim.player.y / 32)})`);
  assert.equal(sim.dead, false, "bot survived");
  assert.equal(sim.lives, game.settings.lives,
    `bot lost no life (${sim.lives}/${game.settings.lives})`);
  assert.ok(sim.elapsed < 30, `bot time ${sim.elapsed.toFixed(1)}s`);
  assert.ok(sim.collected.size >= 3, "bot collected coins on route");
  assert.ok(sim.keys.has("jam-demo"), "bot fetched the key");
  assert.ok(sim.openedDoors.has("door-1"), "bot opened the door");
});

test("share round-trip: link decodes to the same valid, completable game", () => {
  const link = encodeShareLink(game, "https://example.invalid/kheluma/");
  assert.equal(link.ok, true, JSON.stringify(link.errors));
  assert.equal(link.overCap, false, `share link ${link.url.length} chars, under cap`);
  const decoded = decodeShareHash(link.url);
  assert.equal(decoded.ok, true, JSON.stringify(decoded.errors));
  assert.deepEqual(decoded.game, sanitizeGame(game).game);
  assert.equal(validateLevel(decoded.game).ok, true, "decoded game still completable");
});

test("export round-trip: single-file HTML embeds the same game, offline", () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, "sfx"]) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), "utf8");
  }
  const sources = {
    css: readFileSync(new URL("../styles.css", import.meta.url), "utf8"),
    jsModules,
  };
  const out = buildExportHtml(game, sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.equal(out.externalRequests, 0);
  assert.equal(out.overCap, false);
  assert.ok(out.bytes < EXPORT_MAX_BYTES, `export ${out.bytes} bytes`);
  assert.ok(!/https?:\/\//.test(out.html), "no http/https URLs anywhere");
  const script = out.html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  const embedded = JSON.parse(script.match(/const __KHELUMA_GAME__ = (\{.*\});/)[1]);
  assert.deepEqual(embedded, sanitizeGame(game).game);
  assert.equal(validateLevel(embedded).ok, true, "exported game still completable");
  // Deterministic: same game + same sources -> byte-identical html.
  assert.equal(buildExportHtml(game, sources).html, out.html);
});

test("adaptJamDemo: theme applied to a copy, demo untouched, still PASS", () => {
  const before = JSON.stringify(game);
  const adapted = adaptJamDemo({
    name: "  Ek Nayi Kahani  ",
    theme: "pahad",
    music: "pahad-dhun",
    signTexts: {
      "sign-act1": { hi: "पहाड़ पर सुबह हुई।", en: "Morning came to the hills." },
      "sign-act2": { hi: "रास्ता बंद है, चाबी चाहिए।", en: "The path is shut; a key is needed." },
      "sign-act3": { hi: "चोटी आ गई!", en: "The summit!" },
      "sign-nope": { hi: "नहीं", en: "nope" },
    },
    hud: { scoreLabel: "Taare" },
    endText: { win: "Jeet gaye!", lose: "Phir koshish karo." },
  });
  assert.equal(adapted.name, "Ek Nayi Kahani");
  assert.equal(adapted.settings.theme, "pahad");
  assert.equal(adapted.settings.music, "pahad-dhun");
  assert.equal(adapted.settings.hud.scoreLabel, "Taare");
  assert.equal(adapted.settings.endText.win, "Jeet gaye!");
  const signs = Object.fromEntries(
    ofType(adapted, "signboard").map((s) => [s.id, s.props]));
  assert.equal(signs["sign-act1"].textEn, "Morning came to the hills.");
  assert.equal(signs["sign-act3"].textHi, "चोटी आ गई!");
  for (const s of ofType(adapted, "signboard")) {
    assert.ok(!s.props.textEn.includes("[Theme:"), `${s.id} placeholder replaced`);
  }
  // Geometry untouched, so the adapted copy keeps the validator PASS.
  assert.deepEqual(adapted.layers, game.layers);
  assert.equal(validateGame(adapted).ok, true);
  const v = validateLevel(adapted);
  assert.equal(v.ok, true, JSON.stringify(v.errors));
  assert.deepEqual(v.warnings, []);
  assert.deepEqual(v.unreachable, []);
  // The demo itself never moved.
  assert.equal(JSON.stringify(game), before, "demo untouched by adaptation");
});

test("adaptJamDemo: invalid ids ignored, text capped, bare copy is valid", () => {
  const bare = adaptJamDemo();
  assert.deepEqual(bare, JSON.parse(JSON.stringify(game)), "no overrides = clean copy");
  assert.equal(validateLevel(bare).ok, true);

  const adapted = adaptJamDemo({
    name: "x".repeat(200),
    theme: "not-a-theme",
    music: "not-a-loop",
    signTexts: { "sign-act1": { hi: "अ".repeat(300), en: "   " } },
    hud: { scoreLabel: "y".repeat(60) },
    endText: { win: "z".repeat(300) },
  });
  assert.equal(adapted.name.length, 80, "name capped to schema limit");
  assert.equal(adapted.settings.theme, game.settings.theme, "bad theme ignored");
  assert.equal(adapted.settings.music, game.settings.music, "bad music ignored");
  assert.ok(MUSIC_IDS.includes(adapted.settings.music));
  const act1 = ofType(adapted, "signboard").find((s) => s.id === "sign-act1");
  assert.equal(act1.props.textHi.length, 120, "signboard text capped");
  assert.equal(act1.props.textEn,
    ofType(game, "signboard").find((s) => s.id === "sign-act1").props.textEn,
    "blank English text ignored, placeholder kept");
  assert.equal(adapted.settings.hud.scoreLabel.length, 24, "HUD label capped");
  assert.equal(adapted.settings.endText.win.length, 120, "end text capped");
  assert.equal(validateGame(adapted).ok, true, "capped copy stays schema-valid");
});

test("docs/JAM-DEMO.md keeps the honest framing", () => {
  const doc = readFileSync(new URL("../docs/JAM-DEMO.md", import.meta.url), "utf8");
  assert.match(doc, /0 users/, "users stated as 0");
  assert.match(doc, /₹0/, "revenue stated as ₹0");
  assert.match(doc, /jam entry nahi/i, "not a jam entry");
  assert.match(doc, /organizer/i, "organizer permission gate named");
  assert.match(doc, /theme reveal/i, "theme arrives at reveal");
  assert.match(doc, /adaptJamDemo/, "adaptation helper documented");
  assert.match(doc, /GAME-JAM-JAN-2027-CHECKLIST/, "checklist linked");
});
