// Wave 28 Task 204: template display names/descriptions in all three
// languages (hi Devanagari / en / hinglish) — short, clear for a child
// or tutor, and ids pinned unchanged so share links/saved games keep
// working. Only display text changed; see docs/TEMPLATE-NAMES-WAVE28.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEMPLATES } from "../src/templates.js";

const DEVANAGARI = /[ऀ-ॿ]/;
const LANGS = ["hi", "en", "hinglish"];

// Ids are load-bearing (share links, saved games): never rename them.
const PINNED_IDS = [
  "monsoon-gali",
  "haveli-escape",
  "bazaar-coin-run",
  "school-ki-chhat",
  "mela-ki-raat",
  "pahadi-rasta",
];

// Display names after the Wave 28 audit (hi / en / hinglish).
const PINNED_NAMES = {
  "monsoon-gali": ["बारिश वाली गली", "Monsoon Lane", "Baarish Wali Gali"],
  "haveli-escape": ["हवेली से भागो", "Escape the Haveli", "Haveli Se Bhaago"],
  "bazaar-coin-run": ["बाज़ार सिक्का-दौड़", "Bazaar Coin Run", "Bazaar Sikka-Daud"],
  "school-ki-chhat": ["स्कूल की छत", "School Rooftop", "School Ki Chhat"],
  "mela-ki-raat": ["मेले की रात", "Night at the Mela", "Mele Ki Raat"],
  "pahadi-rasta": ["पहाड़ी रास्ता", "Mountain Path", "Pahadi Rasta"],
};

test("wave28: template ids unchanged and in order", () => {
  assert.deepEqual(TEMPLATES.map((t) => t.id), PINNED_IDS);
});

test("wave28: every template has a name and description in all 3 languages", () => {
  assert.equal(TEMPLATES.length, 6);
  for (const t of TEMPLATES) {
    for (const lang of LANGS) {
      assert.equal(typeof t.name[lang], "string", `${t.id} name.${lang} type`);
      assert.ok(t.name[lang].trim().length > 0, `${t.id} name.${lang} empty`);
      assert.equal(typeof t.description[lang], "string", `${t.id} description.${lang} type`);
      assert.ok(t.description[lang].trim().length > 0, `${t.id} description.${lang} empty`);
    }
  }
});

test("wave28: names pinned to the audited display names", () => {
  for (const t of TEMPLATES) {
    assert.deepEqual(
      LANGS.map((lang) => t.name[lang]),
      PINNED_NAMES[t.id],
      `${t.id} display names`,
    );
    // The game inside carries the Hindi display name, so the card and
    // the opened game never show two different names.
    assert.equal(t.game.name, t.name.hi, `${t.id} game.name matches name.hi`);
  }
});

test("wave28: names stay short (<=24 chars, <=4 words) in every language", () => {
  for (const t of TEMPLATES) {
    for (const lang of LANGS) {
      const name = t.name[lang];
      assert.ok([...name].length <= 24, `${t.id} name.${lang} too long: ${name}`);
      assert.ok(name.trim().split(/\s+/).length <= 4, `${t.id} name.${lang} too many words: ${name}`);
    }
  }
});

test("wave28: descriptions stay card-sized (30-160 chars) in every language", () => {
  for (const t of TEMPLATES) {
    for (const lang of LANGS) {
      const len = [...t.description[lang]].length;
      assert.ok(len >= 30 && len <= 160, `${t.id} description.${lang} length ${len}`);
    }
  }
});

test("wave28: Hindi is Devanagari, en/hinglish stay Roman", () => {
  for (const t of TEMPLATES) {
    assert.match(t.name.hi, DEVANAGARI, `${t.id} name.hi Devanagari`);
    assert.match(t.description.hi, DEVANAGARI, `${t.id} description.hi Devanagari`);
    assert.doesNotMatch(t.name.hi, /[A-Za-z]/, `${t.id} name.hi no Latin`);
    for (const lang of ["en", "hinglish"]) {
      assert.doesNotMatch(t.name[lang], DEVANAGARI, `${t.id} name.${lang} Roman`);
      assert.doesNotMatch(t.description[lang], DEVANAGARI, `${t.id} description.${lang} Roman`);
    }
  }
});

test("wave28: audited-out confusing phrases do not creep back", () => {
  const banned = /समय के साथ दौड़|छाँव के नीचे|मेला जीतो|पत्थरों की कतार|sweep the coin route|rockfall|stall awning|win the fair|Samay ke saath|chhaanv ke neeche|mela jeeto|pattharon ki kataar/;
  for (const t of TEMPLATES) {
    for (const lang of LANGS) {
      assert.doesNotMatch(t.name[lang], banned, `${t.id} name.${lang}`);
      assert.doesNotMatch(t.description[lang], banned, `${t.id} description.${lang}`);
    }
  }
});

test("wave28: change doc records old -> new with ids untouched", () => {
  const doc = readFileSync(new URL("../docs/TEMPLATE-NAMES-WAVE28.md", import.meta.url), "utf8");
  for (const id of PINNED_IDS) assert.ok(doc.includes(id), `doc lists ${id}`);
  assert.ok(doc.includes("Mela Night"), "doc records old en name");
  assert.ok(doc.includes("Night at the Mela"), "doc records new en name");
  assert.ok(doc.includes("Mele Ki Raat"), "doc records new hinglish name");
});
