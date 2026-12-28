// Wave 26 Task 194: game naam Hindi validation sudhaar.
// Devanagari/Hinglish/mixed/emoji naam sahi accept hon; khaali,
// sirf-space, bahut lamba, control/bidi/tag nishan reject ya saaf
// hon; ZWJ/ZWNJ (Hindi conjunct + family emoji) na tootein; cap par
// akshar/emoji beech se na kate; share/HTML mein naam escape rahe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  validateGame,
  createEmptyGame,
  cleanGameName,
  truncateGameName,
  gameNameProblem,
  MAX_NAME_CHARS,
} from "../src/schema.js";
import {
  createBlankGame,
  renameGame,
  sanitizeGameName,
} from "../src/new-game.js";
import { importGameJSON, exportGameJSON } from "../src/transfer.js";
import { encodeShareLink, decodeShareHash, remixCopy } from "../src/share.js";
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from "../src/exporter.js";
import { templateCopy } from "../src/templates.js";
import { landingDecision } from "../src/landing.js";
import { winShareText } from "../src/win-share-prompt.js";
import { sanitizeThumbnailName } from "../src/thumbnail.js";
import { VALIDATOR_MESSAGES } from "../src/validator.js";
import { ERROR_MESSAGES } from "../src/error-messages.js";

const gameWith = (name) => ({ ...createBlankGame("x"), name });
const hasLoneSurrogate = (s) =>
  [...s].some((ch) => {
    const cp = ch.codePointAt(0);
    return cp >= 0xd800 && cp <= 0xdfff;
  });

test("194 sahi naam accept: Devanagari, Hinglish, mixed, emoji, nukta", () => {
  for (const name of [
    "बारिश वाली गली",
    "Mera Pehla Game",
    "मेरा Game 🎮 Level 2",
    "ख़ज़ाना ढूँढो",
    "क्‍षत्रिय की दौड़", // ZWJ conjunct
    "क्‌ष", // ZWNJ
    "👨‍👩‍👧‍👦 परिवार",
    "🇮🇳 भारत 👍🏽",
    "!!!",
    "  kinare space  ", // purana save isse kharab nahi hota
    "do  space",
  ]) {
    assert.equal(gameNameProblem(name), null, JSON.stringify(name));
    assert.equal(validateGame(gameWith(name)).ok, true, JSON.stringify(name));
  }
});

test("194 khaali/sirf-space/sirf chhupe nishan reject (BAD_NAME)", () => {
  for (const name of ["", "   ", "\t\n ", "\u0000\u0007", "\u202E", "\u200D", "́", null, 42, {}]) {
    const r = validateGame(gameWith(name));
    assert.equal(r.ok, false, JSON.stringify(name));
    assert.ok(r.errors.some((e) => e.code === "BAD_NAME"), JSON.stringify(name));
  }
  assert.equal(gameNameProblem("   "), "empty");
  assert.equal(gameNameProblem(42), "not-string");
});

test("194 control/bidi/tag/akela surrogate reject, safai mein hatein", () => {
  for (const name of [
    "मेरा\u0000गेम",
    "line\nbreak",
    "\u202Eevil",
    "नाम\u061Ctest",
    "a\u{E0041}b", // tag char spoof
    "a\u2060b", // word joiner
    "a\u00ADb", // soft hyphen
    "\uD800abc", // akela surrogate
    "abc\uDC00",
    "a\u{1FFFE}b", // plane noncharacter
  ]) {
    assert.equal(gameNameProblem(name), "hidden-chars", JSON.stringify(name));
    assert.equal(validateGame(gameWith(name)).ok, false, JSON.stringify(name));
    const clean = cleanGameName(name);
    assert.equal(gameNameProblem(clean), null, JSON.stringify(clean));
    assert.ok(!hasLoneSurrogate(clean));
  }
});

test("194 lambai code points mein: 80 emoji sahi, 81 reject", () => {
  assert.equal(MAX_NAME_CHARS, 80);
  assert.equal(validateGame(gameWith("🎮".repeat(41))).ok, true);
  assert.equal(validateGame(gameWith("🎮".repeat(80))).ok, true);
  assert.equal(gameNameProblem("🎮".repeat(81)), "too-long");
  assert.equal(gameNameProblem("क".repeat(81)), "too-long");
  assert.equal(gameNameProblem("x".repeat(5000)), "too-long");
  // UI cap 60 emoji wala naya game schema-valid hai (pehle 120 UTF-16
  // units gin kar BAD_NAME ho jaata tha, autosave/share rukta tha).
  const blank = createBlankGame("🎮".repeat(100));
  assert.equal([...blank.name].length, 60);
  assert.equal(validateGame(blank).ok, true);
});

test("194 safai ZWJ/ZWNJ bachaye, akshar/emoji cap par na tode", () => {
  assert.equal(sanitizeGameName("👨‍👩‍👧‍👦"), "👨‍👩‍👧‍👦");
  assert.equal(sanitizeGameName("क्‍ष"), "क्‍ष");
  assert.equal(sanitizeGameName("क्‌ष"), "क्‌ष");
  assert.equal(sanitizeGameName("  मेरा\u0000  गेम\u202E "), "मेरा गेम");
  // Family emoji (7 code points) cap 60 par poora kate, aadha nahi.
  const family = sanitizeGameName("👨‍👩‍👧‍👦".repeat(20));
  assert.equal(family, "👨‍👩‍👧‍👦".repeat(8));
  // क्ष cap ke kinare par: latka virama nahi bachta.
  const ksha = sanitizeGameName("क".repeat(59) + "क्षत्रिय");
  assert.equal(ksha, "क".repeat(59));
  // Flag aur skin-tone jodi beech se nahi kat-ti.
  assert.equal(sanitizeGameName("🇮🇳".repeat(40)), "🇮🇳".repeat(30));
  assert.equal(sanitizeGameName("👍🏽".repeat(40)), "👍🏽".repeat(30));
  for (const s of [family, ksha]) assert.ok(!hasLoneSurrogate(s));
  assert.equal(truncateGameName("x".repeat(79) + "🎮🎮"), "x".repeat(79) + "🎮");
});

test("194 rename: control-only naam EMPTY_NAME + teeno bhasha message", () => {
  const game = createBlankGame("पुराना नाम");
  const r = renameGame(game, "\u0000\u202E  ");
  assert.equal(r.ok, false);
  assert.equal(r.errors[0].code, "EMPTY_NAME");
  assert.match(r.errors[0].messageHi, /[ऀ-ॿ]/);
  assert.ok(r.errors[0].messageEn.length > 0);
  assert.ok(r.errors[0].messageHinglish.length > 0);
  assert.equal(game.name, "पुराना नाम");
  const ok = renameGame(game, "👨‍👩‍👧‍👦 परिवार Game");
  assert.equal(ok.ok, true);
  assert.equal(game.name, "👨‍👩‍👧‍👦 परिवार Game");
  assert.equal(validateGame(game).ok, true);
});

test("194 createEmptyGame: khaali/galat naam par Hindi default, aadha emoji nahi", () => {
  for (const bad of ["", "   ", null, 42, {}, "\u0000\u202E"]) {
    assert.equal(createEmptyGame({ name: bad }).name, "मेरा गेम", JSON.stringify(bad));
  }
  assert.equal(createEmptyGame(null).name, "मेरा गेम");
  const edge = createEmptyGame({ name: "x".repeat(79) + "🎮" });
  assert.equal(edge.name, "x".repeat(79) + "🎮");
  assert.equal(validateGame(edge).ok, true);
});

test("194 import: naam saaf/default + warning, game nahi rukta", () => {
  const dirty = importGameJSON(JSON.stringify(gameWith("  मेरा\u0000 गेम\u202E  ")));
  assert.equal(dirty.ok, true);
  assert.equal(dirty.game.name, "मेरा गेम");
  assert.ok(dirty.warnings.some((w) => w.code === "NAME_CLEANED" && w.path === "name"));

  const blank = importGameJSON(JSON.stringify(gameWith("   \u202E ")));
  assert.equal(blank.ok, true);
  assert.equal(blank.game.name, "मेरा गेम");

  const long = importGameJSON(JSON.stringify(gameWith("x".repeat(79) + "🎮🎮")));
  assert.equal(long.ok, true);
  assert.equal(long.game.name, "x".repeat(79) + "🎮");
  assert.ok(!hasLoneSurrogate(long.game.name));
  assert.ok(long.warnings.some((w) => w.code === "TRUNCATED" && w.path === "name"));

  // Export taraf creator ka kharab naam BAD_NAME se rukta hai.
  const bad = exportGameJSON(gameWith("   "));
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.code === "BAD_NAME"));
});

test("194 share link: markup naam inert data, kharab naam BAD_NAME", () => {
  const xss = gameWith("</title><script>alert(1)</script>");
  const link = encodeShareLink(xss, "https://example.com/");
  assert.equal(link.ok, true);
  assert.ok(!link.url.includes("<script>")); // payload base64url hai
  const back = decodeShareHash(link.url);
  assert.equal(back.ok, true);
  assert.equal(back.game.name, "</title><script>alert(1)</script>");

  for (const name of ["   ", "a\u202Eb"]) {
    const bad = encodeShareLink(gameWith(name), "https://example.com/");
    assert.equal(bad.ok, false, JSON.stringify(name));
    assert.ok(bad.errors.some((e) => e.code === "BAD_NAME"));
  }
  // Hindi/emoji naam share round-trip jaise ka taisa.
  const hindi = encodeShareLink(gameWith("👨‍👩‍👧‍👦 परिवार Game"), "https://example.com/");
  assert.equal(decodeShareHash(hindi.url).game.name, "👨‍👩‍👧‍👦 परिवार Game");
});

test("194 HTML export: naam title/h1/JSON mein escape, XSS nahi", () => {
  const jsModules = {};
  for (const name of EXPORT_REQUIRED_MODULES) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), "utf8");
  }
  const game = gameWith('x</title><script>alert(1)</script>" onmouseover="alert(2)');
  const out = buildExportHtml(game, { jsModules });
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.equal((out.html.match(/<script>/g) || []).length, 1);
  assert.equal((out.html.match(/<\/script>/g) || []).length, 1);
  assert.ok(out.html.includes("&lt;/title&gt;"));
  assert.ok(out.html.includes("&quot; onmouseover=&quot;"));
  assert.ok(out.html.includes("\\u003c/script\\u003e")); // JSON escape
  assert.ok(!out.html.includes("<script>alert(1)"));
});

test("194 remix/template suffix: poora lage, cap code points mein", () => {
  const remix = remixCopy(gameWith("🎮".repeat(80)));
  assert.ok(remix.name.endsWith("(रीमिक्स)"));
  assert.ok([...remix.name].length <= MAX_NAME_CHARS);
  assert.equal(validateGame(remix).ok, true);
  assert.ok(!hasLoneSurrogate(remix.name));

  const copy = templateCopy("monsoon-gali");
  assert.ok(copy.name.endsWith("(रीमिक्स)"));
  assert.equal(validateGame(copy).ok, true);
});

test("194 landing/win-share: forged kharab naam saaf ya fallback", () => {
  const forged = landingDecision({
    mode: "play",
    game: { name: "  \u202E " },
    errors: [],
    warnings: [],
    lang: "hi",
  });
  assert.match(forged.title, /गेम भेजा है/);
  const dirty = landingDecision({
    mode: "play",
    game: { name: "मेरा\u202E गेम" },
    errors: [],
    warnings: [],
    lang: "hi",
  });
  assert.equal(dirty.title, "मेरा गेम");

  // Share-card naam bhi grapheme-safe katega, aadha emoji nahi.
  const card = sanitizeThumbnailName("👨‍👩‍👧‍👦".repeat(20));
  assert.ok(card.endsWith("…"));
  assert.ok(!hasLoneSurrogate(card));
  assert.ok([...card].length <= 48);

  const text = winShareText("hi", "a\u202E" + "🎮".repeat(50));
  assert.ok(!text.includes("\u202E"));
  assert.ok(!hasLoneSurrogate(text));
});

test("194 BAD_NAME message teeno bhasha mein, chhupe nishan samet", () => {
  for (const table of [VALIDATOR_MESSAGES, ERROR_MESSAGES]) {
    assert.match(table.BAD_NAME.hi, /[ऀ-ॿ]/);
    assert.match(table.BAD_NAME.hi, /छिपे/);
    assert.match(table.BAD_NAME.en, /hidden/i);
    assert.match(table.BAD_NAME.hinglish, /chhupe/i);
  }
  // App wiring: rename galti par code se message chune (trim se nahi).
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.ok(app.includes("r.errors?.[0]?.code === 'EMPTY_NAME'"));
});
