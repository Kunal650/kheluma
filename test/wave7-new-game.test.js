// Wave 7 Task 81: naya khaali game + naam badalna (NOVICE-AUDIT F6).
// Pure logic test — no DOM. Blank game schema-valid aur khela ja sakne
// wala hona chahiye; rename sanitise/cap/hostile-safe; labels teeno bhasha.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBlankGame,
  renameGame,
  sanitizeGameName,
  NEW_GAME_LABELS,
  DEFAULT_GAME_NAME,
  MAX_GAME_NAME_CHARS,
  BLANK_GAME_WIDTH,
  BLANK_GAME_HEIGHT,
} from "../src/new-game.js";
import { validateGame, TILE } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";

// ------------------------------------------------------------ blank game

test("createBlankGame: validateGame PASS, floor + start + goal", () => {
  const game = createBlankGame("मेरा पहला गेम");
  const result = validateGame(game);
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  assert.equal(game.name, "मेरा पहला गेम");
  assert.equal(game.width, BLANK_GAME_WIDTH);
  assert.equal(game.height, BLANK_GAME_HEIGHT);

  const floorRow = game.height - 1;
  for (let x = 0; x < game.width; x += 1) {
    assert.equal(game.layers.solid[floorRow * game.width + x], TILE.SOLID, `floor x=${x}`);
  }
  const starts = game.entities.filter((e) => e.type === "start");
  const goals = game.entities.filter((e) => e.type === "goal");
  assert.equal(starts.length, 1);
  assert.equal(goals.length, 1);
  // Spawn aur manzil zameen ke theek upar, alag-alag kone par.
  assert.equal(starts[0].y, floorRow - 1);
  assert.equal(goals[0].y, floorRow - 1);
  assert.ok(starts[0].x < goals[0].x);
});

test("createBlankGame: turant khela ja sakta hai (validateLevel ok)", () => {
  const result = validateLevel(createBlankGame());
  assert.equal(result.ok, true, JSON.stringify(result.errors));
});

test("createBlankGame: khaali/galat naam par Hindi default naam", () => {
  for (const bad of [undefined, null, "", "   ", 42, {}, [], "\u0000\u0007\n\t"]) {
    const game = createBlankGame(bad);
    assert.equal(game.name, DEFAULT_GAME_NAME, JSON.stringify(bad));
    assert.equal(validateGame(game).ok, true);
  }
});

test("createBlankGame: naam sanitise — control chars hate, trim, cap 60", () => {
  const game = createBlankGame("  मेरा\u0000 गेम\n\tवाला\u202E  ");
  assert.equal(game.name, "मेरा गेम वाला");

  const long = createBlankGame("क".repeat(200));
  assert.equal([...long.name].length, MAX_GAME_NAME_CHARS);
  assert.equal(validateGame(long).ok, true);

  // Emoji beech se na kate (surrogate pair safe).
  const emoji = createBlankGame("🎮".repeat(100));
  assert.equal([...emoji.name].length, MAX_GAME_NAME_CHARS);
  assert.ok(!emoji.name.includes("\uFFFD"));
});

test("createBlankGame: id — di hui id lagti hai, warna har baar alag", () => {
  assert.equal(createBlankGame("x", { id: "mera-game-1" }).id, "mera-game-1");
  // Gandi id sanitise hoti hai; khaali id par khud banti hai.
  assert.equal(createBlankGame("x", { id: "  a\u0000b  " }).id, "ab");
  assert.ok(createBlankGame("x", { id: "" }).id.length > 0);
  assert.ok(createBlankGame("x", { id: 42 }).id.length > 0);

  const ids = new Set(Array.from({ length: 50 }, () => createBlankGame().id));
  assert.equal(ids.size, 50);
});

test("createBlankGame: hostile options par bhi throw nahi, valid game", () => {
  const hostile = {};
  Object.defineProperty(hostile, "id", {
    get() { throw new Error("boom"); },
  });
  const game = createBlankGame("ठीक है", hostile);
  assert.equal(validateGame(game).ok, true);
  assert.ok(game.id.length > 0);
});

test("do blank games independent hain (shared reference nahi)", () => {
  const a = createBlankGame("A");
  const b = createBlankGame("B");
  assert.notEqual(a, b);
  assert.notEqual(a.layers, b.layers);
  assert.notEqual(a.layers.solid, b.layers.solid);
  assert.notEqual(a.entities, b.entities);
  assert.notEqual(a.entities[0], b.entities[0]);
  assert.notEqual(a.settings, b.settings);
  assert.notEqual(a.id, b.id);

  a.layers.solid[0] = TILE.SOLID;
  a.entities.push({ id: "coin-1", type: "coin", x: 3, y: 12 });
  a.entities[0].x = 9;
  a.settings.lives = 99;
  a.name = "badla hua";

  assert.equal(b.layers.solid[0], TILE.EMPTY);
  assert.equal(b.entities.length, 2);
  assert.equal(b.entities[0].x, 1);
  assert.equal(b.settings.lives, 3);
  assert.equal(b.name, "B");
  assert.equal(validateGame(b).ok, true);
});

// ------------------------------------------------------------ rename

test("renameGame: sahi naam lagta hai, {ok,name,errors} shape", () => {
  const game = createBlankGame("पुराना नाम");
  const result = renameGame(game, "नया नाम");
  assert.deepEqual(result, { ok: true, name: "नया नाम", errors: [] });
  assert.equal(game.name, "नया नाम");
  assert.equal(validateGame(game).ok, true);
});

test("renameGame: sanitise + cap, naam game par bhi wahi", () => {
  const game = createBlankGame();
  const result = renameGame(game, "  दौड़\u0007 वाला\n गेम  ");
  assert.equal(result.ok, true);
  assert.equal(result.name, "दौड़ वाला गेम");
  assert.equal(game.name, "दौड़ वाला गेम");

  const capped = renameGame(game, "x".repeat(500));
  assert.equal(capped.ok, true);
  assert.equal(capped.name.length, MAX_GAME_NAME_CHARS);
  assert.equal(game.name.length, MAX_GAME_NAME_CHARS);
});

test("renameGame: khaali naam = EMPTY_NAME, purana naam safe", () => {
  const game = createBlankGame("पुराना नाम");
  for (const bad of ["", "   ", null, undefined, 42, {}, "\u0000\n"]) {
    const result = renameGame(game, bad);
    assert.equal(result.ok, false, JSON.stringify(bad));
    assert.equal(result.name, "पुराना नाम");
    assert.equal(result.errors[0].code, "EMPTY_NAME");
    assert.equal(game.name, "पुराना नाम");
  }
});

test("renameGame: hostile game par throw nahi", () => {
  for (const bad of [null, undefined, 42, "game", [], true]) {
    const result = renameGame(bad, "नाम");
    assert.equal(result.ok, false);
    assert.equal(result.errors[0].code, "BAD_GAME");
  }

  // Frozen game: naam likha nahi ja sakta, par crash bhi nahi.
  const frozen = Object.freeze(createBlankGame("जमा हुआ"));
  const frozenResult = renameGame(frozen, "नया");
  assert.equal(frozenResult.ok, false);
  assert.equal(frozenResult.errors[0].code, "RENAME_FAILED");
  assert.equal(frozenResult.name, "जमा हुआ");
  assert.equal(frozen.name, "जमा हुआ");

  // Throwing getter wala game.
  const hostile = {};
  Object.defineProperty(hostile, "name", {
    get() { throw new Error("boom"); },
    set() { throw new Error("boom"); },
  });
  const hostileResult = renameGame(hostile, "नया");
  assert.equal(hostileResult.ok, false);
  assert.equal(hostileResult.errors[0].code, "RENAME_FAILED");
});

// ------------------------------------------------------------ sanitize + labels

test("sanitizeGameName: seedha istemal", () => {
  assert.equal(sanitizeGameName("  hello   world "), "hello world");
  assert.equal(sanitizeGameName(null), "");
  assert.equal(sanitizeGameName(123), "");
  assert.equal(sanitizeGameName("a\u200Bb\uFEFFc"), "a b c");
});

test("NEW_GAME_LABELS: hi/en/hinglish, ek jaise keys, sab bhare hue", () => {
  const langs = ["hi", "en", "hinglish"];
  const keys = Object.keys(NEW_GAME_LABELS.hi).sort();
  assert.ok(keys.includes("newGameButton"));
  assert.ok(keys.includes("namePrompt"));
  assert.ok(keys.includes("confirmNewGame"));
  assert.ok(keys.includes("renameButton"));
  assert.ok(keys.includes("renamePrompt"));
  for (const lang of langs) {
    assert.deepEqual(Object.keys(NEW_GAME_LABELS[lang]).sort(), keys, lang);
    for (const key of keys) {
      assert.equal(typeof NEW_GAME_LABELS[lang][key], "string", `${lang}.${key}`);
      assert.ok(NEW_GAME_LABELS[lang][key].trim().length > 0, `${lang}.${key}`);
    }
  }
  // Confirm mein jhootha "purana safe rahega" daava nahi — sirf alag game.
  assert.ok(!NEW_GAME_LABELS.hi.confirmNewGame.includes("safe"));
  assert.ok(NEW_GAME_LABELS.hi.confirmNewGame.includes("अलग"));
});
