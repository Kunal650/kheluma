// Wave 27 Task 199: editor mein emoji wala game naam.
// Task 194 ne schema validation/safai jaanchi thi; yahan kami wala
// hissa hai — editor rename (60 cap) ke kinare, aur rename ke baad
// save (storage/autosave/draft) -> share -> export -> import ka
// poora round-trip, family ZWJ / flag / skin-tone / Devanagari+emoji
// mix / subdivision flag ke saath, 80 cap ke kinare samet.
// Truncate kahin bhi grapheme aadha nahi todega.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  validateGame,
  cleanGameName,
  truncateGameName,
  gameNameProblem,
  MAX_NAME_CHARS,
} from "../src/schema.js";
import { createBlankGame, renameGame, MAX_GAME_NAME_CHARS } from "../src/new-game.js";
import { createEditor } from "../src/editor.js";
import { createProjectStore, createAutosaver } from "../src/storage.js";
import { parseDraft } from "../src/draft-recovery.js";
import { encodeShareLink, decodeShareHash, remixCopy } from "../src/share.js";
import { exportGameJSON, importGameJSON } from "../src/transfer.js";
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from "../src/exporter.js";
import { sanitizeThumbnailName } from "../src/thumbnail.js";
import { tabConflictWarning } from "../src/tab-conflict.js";

const FAMILY = "👨‍👩‍👧‍👦"; // 7 code points, 1 grapheme
const FLAG_IN = "🇮🇳"; // 2 regional indicators
const SKIN = "👍🏽"; // base + skin-tone modifier
const TECH = "👩🏽‍💻"; // skin-tone + ZWJ sequence, 4 code points
const ENGLAND = "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}";
const SCOTLAND = "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}";
const WALES = "\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}";

const cp = (s) => [...s].length;
const gameWith = (name) => ({ ...createBlankGame("x"), name });
const hasLoneSurrogate = (s) =>
  [...s].some((ch) => {
    const c = ch.codePointAt(0);
    return c >= 0xd800 && c <= 0xdfff;
  });
// Naam aadhe grapheme par khatm nahi hona chahiye: latka joiner,
// akela regional indicator, ya kata tag-sequence nahi.
function assertWholeGraphemes(s, label = "") {
  assert.ok(!hasLoneSurrogate(s), `${label} lone surrogate: ${JSON.stringify(s)}`);
  assert.ok(!/[\u200C\u200D]$/.test(s), `${label} latka ZWJ/ZWNJ`);
  assert.ok(!/[\u{E0020}-\u{E007F}]$/u.test(s.replaceAll(ENGLAND, "").replaceAll(SCOTLAND, "").replaceAll(WALES, "")), `${label} kata tag`);
  const ri = s.match(/[\u{1F1E6}-\u{1F1FF}]+$/u);
  assert.ok(!ri || cp(ri[0]) % 2 === 0, `${label} aadha jhanda`);
}

const EMOJI_NAMES = [
  `${FAMILY} परिवार`,
  `${FLAG_IN} भारत की दौड़`,
  `${SKIN}${TECH} खेल`,
  "क्षत्रिय का ख़ज़ाना 🎮🇮🇳",
  "क्‍षत्रिय क्‌ष 🏳️‍🌈",
  "1️⃣ नंबर ❤️ ✏️",
  "🫱🏻‍🫲🏿 दोस्ती 🏴‍☠️",
  `${ENGLAND} England खेल`,
  `${SCOTLAND}${WALES} झंडे`,
];

test("199 editor rename: emoji naam jaise ka taisa, editor copy par bhi", () => {
  for (const name of EMOJI_NAMES) {
    const editor = createEditor(createBlankGame("पुराना नाम"));
    const r = renameGame(editor.game, name);
    assert.equal(r.ok, true, JSON.stringify(name));
    assert.equal(editor.game.name, name);
    assert.equal(r.name, name);
    assert.equal(validateGame(editor.game).ok, true, JSON.stringify(name));
  }
});

test("199 rename 60 cap kinara: exact fit bache, ek zyada par poora grapheme kate", () => {
  assert.equal(MAX_GAME_NAME_CHARS, 60);
  const cases = [
    // [pad, grapheme, exact-fit par bachega?]
    [53, FAMILY, true], [54, FAMILY, false],
    [58, FLAG_IN, true], [59, FLAG_IN, false],
    [58, SKIN, true], [59, SKIN, false],
    [56, TECH, true], [57, TECH, false],
    [57, "क्ष", true], [58, "क्ष", false],
    [53, ENGLAND, true], [54, ENGLAND, false],
  ];
  for (const [pad, grapheme, fits] of cases) {
    const game = createBlankGame("पुराना");
    const r = renameGame(game, "क".repeat(pad) + grapheme);
    assert.equal(r.ok, true);
    assert.equal(
      game.name,
      "क".repeat(pad) + (fits ? grapheme : ""),
      `pad=${pad} grapheme=${JSON.stringify(grapheme)}`
    );
    assert.ok(cp(game.name) <= MAX_GAME_NAME_CHARS);
    assertWholeGraphemes(game.name, "rename-cap");
    assert.equal(validateGame(game).ok, true);
  }
  // 80 code-point wala naam editor rename par 60 par grapheme-safe
  // katega (schema cap 80 alag hai; bina rename ke woh poora bachta
  // hai — agla test). Aadha emoji kabhi nahi.
  const game = createBlankGame("पुराना");
  renameGame(game, FAMILY.repeat(12)); // 84 cp
  assert.equal(game.name, FAMILY.repeat(8)); // 56 cp, 9vi family fit nahi
  renameGame(game, "🎮".repeat(80));
  assert.equal(game.name, "🎮".repeat(60));
});

test("199 round-trip: rename -> autosave/storage reload -> share -> export/import -> HTML", async () => {
  const jsModules = {};
  for (const name of EXPORT_REQUIRED_MODULES) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), "utf8");
  }
  for (const name of EMOJI_NAMES) {
    const editor = createEditor(createBlankGame("पुराना नाम"));
    assert.equal(renameGame(editor.game, name).ok, true, JSON.stringify(name));

    // Autosave -> naya store, wahi backing (reload jaisa).
    const backing = new Map();
    const store = createProjectStore({ indexedDB: null, backing });
    const saver = createAutosaver(store, { delayMs: 1 });
    saver.schedule(editor.game);
    const saved = await saver.flush();
    assert.equal(saved.name, name);
    const reloaded = createProjectStore({ indexedDB: null, backing });
    assert.equal((await reloaded.loadProject(saved.id)).name, name);
    assert.equal((await reloaded.listProjects())[0].name, name);

    // Draft recovery bhi naam jaise ka taisa laaye.
    const draft = parseDraft(
      JSON.stringify({ game: editor.game, savedAt: 1, projectId: saved.id })
    );
    assert.equal(draft.game.name, name);

    // Share link round-trip.
    const link = encodeShareLink(editor.game, "https://example.com/");
    assert.equal(link.ok, true, JSON.stringify(link.errors));
    const shared = decodeShareHash(link.url);
    assert.equal(shared.ok, true);
    assert.equal(shared.game.name, name);

    // JSON export -> import round-trip, bina NAME_CLEANED/TRUNCATED.
    const out = exportGameJSON(shared.game);
    assert.equal(out.ok, true, JSON.stringify(out.errors));
    const back = importGameJSON(out.text);
    assert.equal(back.ok, true);
    assert.equal(back.game.name, name);
    assert.ok(!back.warnings.some((w) => w.path === "name"), JSON.stringify(back.warnings));

    // HTML export: title/h1 mein poora emoji naam.
    const html = buildExportHtml(back.game, { jsModules });
    assert.equal(html.ok, true, JSON.stringify(html.errors));
    assert.ok(new RegExp(`<h1 lang="(hi|en|hi-Latn)">${name}</h1>`).test(html.html), JSON.stringify(name));

    // Remix suffix ke saath bhi naam valid + grapheme poora.
    const remix = remixCopy(back.game);
    assert.ok(remix.name.endsWith("(रीमिक्स)"));
    assert.ok(cp(remix.name) <= MAX_NAME_CHARS);
    assertWholeGraphemes(remix.name.replace(" (रीमिक्स)", ""), "remix");
    assert.equal(validateGame(remix).ok, true);
  }
});

test("199 80 cap kinara bina rename: save/share/export/import poora bache", async () => {
  const exact80 = [
    "🎮".repeat(80),
    FLAG_IN.repeat(40),
    SKIN.repeat(40),
    "x".repeat(73) + FAMILY, // 73+7=80
    "x".repeat(73) + ENGLAND, // 73+7=80
    "क".repeat(77) + "क्ष", // 77+3=80
    TECH.repeat(20), // 80
  ];
  const backing = new Map();
  const store = createProjectStore({ indexedDB: null, backing });
  for (const name of exact80) {
    assert.equal(cp(name), 80, JSON.stringify(name));
    assert.equal(gameNameProblem(name), null);
    const game = gameWith(name);
    const saved = await store.saveProject(game);
    assert.equal(saved.name, name);
    assert.equal((await store.loadProject(saved.id)).name, name);
    assert.equal(
      (await store.listProjects()).find((p) => p.id === saved.id).name,
      name
    );
    const link = encodeShareLink(game, "https://example.com/");
    assert.equal(decodeShareHash(link.url).game.name, name);
    const out = exportGameJSON(game);
    assert.equal(out.ok, true);
    assert.equal(importGameJSON(out.text).game.name, name);
  }
});

test("199 import lambaa emoji naam: 80 par poora grapheme kate, warning mile", () => {
  const cases = [
    [FAMILY.repeat(12), FAMILY.repeat(11)], // 84 -> 77 cp
    [FLAG_IN.repeat(41), FLAG_IN.repeat(40)], // 82 -> 80 cp
    [SKIN.repeat(41), SKIN.repeat(40)],
    [TECH.repeat(21), TECH.repeat(20)], // 84 -> 80 cp
    ["x".repeat(74) + FAMILY, "x".repeat(74)], // family fit nahi, aadhi nahi
    ["x".repeat(74) + ENGLAND, "x".repeat(74)],
    ["क".repeat(78) + "क्षत्रिय", "क".repeat(78)], // latka virama nahi
  ];
  for (const [input, expected] of cases) {
    const back = importGameJSON(JSON.stringify(gameWith(input)));
    assert.equal(back.ok, true, JSON.stringify(input));
    assert.equal(back.game.name, expected);
    assert.ok(cp(back.game.name) <= MAX_NAME_CHARS);
    assertWholeGraphemes(back.game.name, "import-truncate");
    assert.ok(back.warnings.some((w) => w.code === "TRUNCATED" && w.path === "name"));
    assert.equal(validateGame(back.game).ok, true);
  }
});

test("199 truncateGameName kinare: har grapheme exact/one-over, chhota cap bhi", () => {
  const graphemes = [FAMILY, FLAG_IN, SKIN, TECH, "क्ष", "1️⃣", "❤️", ENGLAND, "🏳️‍🌈", "🫱🏻‍🫲🏿"];
  for (const g of graphemes) {
    const len = cp(g);
    const exact = "x".repeat(80 - len) + g + "yyyy";
    assert.equal(truncateGameName(exact, 80), "x".repeat(80 - len) + g, JSON.stringify(g));
    const over = "x".repeat(81 - len) + g + "yyyy";
    assert.equal(truncateGameName(over, 80), "x".repeat(81 - len), JSON.stringify(g));
    assertWholeGraphemes(truncateGameName(over, 80), "truncate80");
    assert.equal(cleanGameName(over, 80), "x".repeat(81 - len));
  }
  // Cap grapheme se bhi chhota: aadha jhanda/tag kabhi nahi bachega.
  assert.equal(truncateGameName(FLAG_IN, 1), "");
  assert.equal(truncateGameName(ENGLAND, 3), "\u{1F3F4}");
  assertWholeGraphemes(truncateGameName(FAMILY, 2), "tiny-cap");
  assertWholeGraphemes(truncateGameName(TECH, 1), "tiny-cap");
});

test("199 subdivision jhande sahi, kata/akela tag ab bhi mana", () => {
  for (const flag of [ENGLAND, SCOTLAND, WALES]) {
    assert.equal(gameNameProblem(`${flag} खेल`), null);
    assert.equal(cleanGameName(`${flag} खेल`), `${flag} खेल`);
    assert.equal(validateGame(gameWith(`${flag} खेल`)).ok, true);
  }
  // Kata sequence (cancel tag nahi) / akela tag = chhupa spoof, mana.
  for (const bad of [
    "\u{1F3F4}\u{E0067}\u{E0062} खेल",
    "a\u{E0067}b",
    `${ENGLAND}\u{E0041}`,
  ]) {
    assert.equal(gameNameProblem(bad), "hidden-chars", JSON.stringify(bad));
    assertWholeGraphemes(cleanGameName(bad), "tag-clean");
    assert.ok(!/[\u{E0020}-\u{E007F}]/u.test(cleanGameName(bad).replace(ENGLAND, "")));
  }
});

test("199 storage renameProject: emoji sahi, chhupa naam BAD_NAME + project corrupt nahi", async () => {
  const backing = new Map();
  const store = createProjectStore({ indexedDB: null, backing });
  const { id } = await store.saveProject(gameWith("पुराना नाम"));

  for (const name of [`${FAMILY} परिवार`, "🎮".repeat(80), `${ENGLAND} खेल`, FLAG_IN.repeat(40)]) {
    const renamed = await store.renameProject(id, name);
    assert.equal(renamed.name, name);
    assert.equal((await store.loadProject(id)).name, name);
    assert.equal((await store.listProjects())[0].name, name);
  }

  const before = (await store.loadProject(id)).name;
  for (const bad of [
    "a\u202Eb", // bidi override
    "\uD800abc", // akela surrogate
    "\u200D", // sirf ZWJ
    "́", // sirf combining nishan
    "a\u{E0041}b", // tag spoof
    "मेरा\u0000गेम", // control
    FAMILY.repeat(12), // 84 cp > 80
    "",
    "   ",
    42,
    null,
  ]) {
    await assert.rejects(
      store.renameProject(id, bad),
      (e) => e.code === "BAD_NAME",
      JSON.stringify(bad)
    );
    // Galat rename ke baad project jaise ka taisa khule, corrupt nahi.
    assert.equal((await store.loadProject(id)).name, before);
    const listed = (await store.listProjects()).find((p) => p.id === id);
    assert.equal(listed.name, before);
    assert.ok(!listed.corrupt);
  }
});

test("199 list naam: emoji record naam bache, chhupa record naam game naam par gire", async () => {
  const backing = new Map();
  const store = createProjectStore({ indexedDB: null, backing });
  const game = gameWith("असली गेम नाम");
  // Planted record: record naam 50 emoji (100 UTF-16 units, 50 cp).
  backing.set("planted-emoji", {
    id: "planted-emoji",
    name: "🎮".repeat(50),
    updatedAt: 2,
    game,
  });
  backing.set("planted-hidden", {
    id: "planted-hidden",
    name: "मेरा\u202E गेम",
    updatedAt: 1,
    game,
  });
  const list = await store.listProjects();
  assert.equal(list.find((p) => p.id === "planted-emoji").name, "🎮".repeat(50));
  assert.equal(list.find((p) => p.id === "planted-hidden").name, "असली गेम नाम");
});

test("199 dikhne wali jagah truncate: share-card naam + tab warning grapheme na tode", () => {
  // Share card cap 48 (ellipsis samet): kinare par poora grapheme.
  assert.equal(sanitizeThumbnailName("x".repeat(40) + FAMILY + "yyyy"), "x".repeat(40) + FAMILY + "…");
  assert.equal(sanitizeThumbnailName("x".repeat(41) + FAMILY + "yyyy"), "x".repeat(41) + "…");
  assert.equal(sanitizeThumbnailName("x".repeat(45) + FLAG_IN + "yyyy"), "x".repeat(45) + FLAG_IN + "…");
  assert.equal(sanitizeThumbnailName("x".repeat(46) + FLAG_IN + "yyyy"), "x".repeat(46) + "…");
  for (const name of [FAMILY.repeat(20), FLAG_IN.repeat(30), SKIN.repeat(30), `${ENGLAND} `.repeat(10)]) {
    const card = sanitizeThumbnailName(name);
    assert.ok(cp(card) <= 48);
    assertWholeGraphemes(card.replace(/…$/, ""), "thumbnail");
  }

  // Tab warning cap 80: aadha family/flag banner mein nahi aayega.
  const warnFamily = tabConflictWarning("en", "x".repeat(78) + FAMILY);
  assert.ok(warnFamily.includes("x".repeat(78) + "…"), warnFamily);
  assert.ok(!warnFamily.includes("👨"), warnFamily);
  const warnFlag = tabConflictWarning("en", "x".repeat(79) + FLAG_IN);
  assert.ok(warnFlag.includes("x".repeat(79) + "…"), warnFlag);
  assert.ok(!/[\u{1F1E6}-\u{1F1FF}]/u.test(warnFlag), warnFlag);
  // Sahi subdivision jhanda warning mein poora dikhe.
  assert.ok(tabConflictWarning("en", `${ENGLAND} खेल`).includes(ENGLAND));
});
