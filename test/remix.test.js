// Wave 3 Task 44: template remix one-tap start — deep-copy isolation,
// fresh id, title suffix, author cleared, validator PASS with no new
// errors for all 6 templates, unknown-id error, starter metadata hi/en.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startRemix, listRemixStarters, isRemixStarter, REMIX_SUFFIX } from "../src/remix.js";
import { TEMPLATES, getTemplate } from "../src/templates.js";
import { validateGame } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";

const DEVANAGARI = /[\u0900-\u097F]/;

test("listRemixStarters: all 6 templates, hi/en metadata, mutation-safe copies", () => {
  const starters = listRemixStarters();
  assert.equal(starters.length, 6);
  assert.deepEqual(starters.map((s) => s.templateId),
    ["monsoon-gali", "haveli-escape", "bazaar-coin-run", "school-ki-chhat", "mela-ki-raat", "pahadi-rasta"]);
  for (const s of starters) {
    assert.equal(s.id, s.templateId);
    assert.match(s.name.hi, DEVANAGARI, `${s.id} Hindi name`);
    assert.ok(s.name.en?.trim() && s.name.hinglish?.trim(), `${s.id} en/hinglish name`);
    assert.ok(s.description.hi?.trim() && s.description.en?.trim(), `${s.id} description hi/en`);
    assert.match(s.remixLabel.hi, DEVANAGARI);
    assert.match(s.remixLabel.en, /Remix/);
    assert.ok(s.ariaLabel.hi.includes(s.name.hi), "Hindi aria names the game");
    assert.ok(s.ariaLabel.en.includes(s.name.en), "English aria names the game");
    assert.equal(isRemixStarter(s.id), true);
  }
  assert.equal(isRemixStarter("nope"), false);
  assert.equal(isRemixStarter(undefined), false);

  // Mutating returned metadata must not touch the catalogue.
  starters[0].name.hi = "बदला हुआ";
  starters[0].description.en = "changed";
  assert.notEqual(getTemplate("monsoon-gali").name.hi, "बदला हुआ");
  assert.notEqual(listRemixStarters()[0].name.hi, "बदला हुआ");
});

for (const t of TEMPLATES) {
  test(`${t.id}: remix is validator PASS with no new errors, schema-valid`, () => {
    const game = startRemix(t.id);
    assert.equal(validateGame(game).ok, true, JSON.stringify(validateGame(game).errors));
    const before = validateLevel(t.game);
    const after = validateLevel(game);
    assert.equal(after.ok, true, JSON.stringify(after.errors));
    assert.deepEqual(after.errors, []);
    const beforeCodes = new Set(before.errors.map((e) => e.code));
    assert.deepEqual(after.errors.filter((e) => !beforeCodes.has(e.code)), [],
      "no new validator errors versus the template");
    assert.deepEqual(after.unreachable, [], "still fully completable");
    // Same level underneath: layout/entities/rules carried over whole.
    assert.deepEqual(game.layers, t.game.layers);
    assert.deepEqual(game.entities, t.game.entities);
    assert.deepEqual(game.rules, t.game.rules);
    assert.equal(game.width, t.game.width);
    assert.equal(game.height, t.game.height);
  });
}

test("startRemix: fresh id differs from template and from sibling remixes", () => {
  const a = startRemix("monsoon-gali");
  const b = startRemix("monsoon-gali");
  assert.ok(a.id && b.id, "ids present");
  assert.notEqual(a.id, "monsoon-gali", "new id differs from template id");
  assert.notEqual(a.id, b.id, "each remix gets its own id");
  assert.equal(startRemix("monsoon-gali", { newId: "mera-game" }).id, "mera-game");
  assert.equal(startRemix("monsoon-gali", { idGen: () => "gen-1" }).id, "gen-1");
  // A broken idGen (template's own id / empty) still yields a fresh id.
  assert.notEqual(startRemix("monsoon-gali", { idGen: () => "monsoon-gali" }).id, "monsoon-gali");
  assert.ok(startRemix("monsoon-gali", { idGen: () => "" }).id);
});

test("startRemix: title suffix per language, author cleared, name within cap", () => {
  const hindi = startRemix("haveli-escape"); // Hindi-first default
  assert.equal(hindi.name, `${getTemplate("haveli-escape").game.name} (mera version)`);
  assert.ok(hindi.name.endsWith(REMIX_SUFFIX.hi));
  const english = startRemix("haveli-escape", { lang: "en" });
  assert.ok(english.name.endsWith(" (remix)"), english.name);
  const hinglish = startRemix("haveli-escape", { lang: "hinglish" });
  assert.ok(hinglish.name.endsWith(" (mera version)"));
  for (const game of [hindi, english, hinglish]) {
    assert.equal(game.author, "", "author cleared for the new maker");
    assert.ok(game.name.length <= 80, "schema name cap respected");
  }
});

test("deep-copy isolation: editing a remix never mutates the template", () => {
  const snapshot = JSON.stringify(getTemplate("bazaar-coin-run").game);
  const game = startRemix("bazaar-coin-run");
  game.name = "मेरा बाज़ार";
  game.author = "Main";
  game.entities[0].x = 9;
  game.entities.push({ id: "coin-x", type: "coin", x: 2, y: 12 });
  game.layers.solid[0] = 9;
  game.layers.background[5] = 9;
  game.rules[0].then.n = 999;
  game.settings.lives = 1;
  assert.equal(JSON.stringify(getTemplate("bazaar-coin-run").game), snapshot,
    "original template untouched");
  const sibling = startRemix("bazaar-coin-run");
  assert.notEqual(sibling.entities[0].x, 9, "sibling remix untouched");
  assert.equal(sibling.settings.lives, 3);
  assert.equal(sibling.author, "");
});

test("unknown template id throws a named, coded error", () => {
  for (const bad of ["nope", "", undefined, null, 42]) {
    assert.throws(
      () => startRemix(bad),
      (e) => e.code === "UNKNOWN_TEMPLATE" && /unknown template/.test(e.message),
      `startRemix(${JSON.stringify(bad)})`,
    );
  }
});
