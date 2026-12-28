// Wave 8 Task 98: template gallery doc covers all 6 templates honestly.
// Assertions are resilient to exact wording of the three newer templates:
// they check names (Hindi + Hinglish), difficulty words, the ESTIMATE
// label, validator honesty, and the honest board — not full sentences.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const doc = readFileSync(join(ROOT, "docs", "TEMPLATE-GALLERY.md"), "utf8");

// [Hindi name, Hinglish/English name, Hindi difficulty word]
const TEMPLATES = [
  ["बारिश वाली गली", "Monsoon Lane", "आसान"],
  ["हवेली से भागो", "Escape the Haveli", "मध्यम"],
  ["बाज़ार सिक्का-दौड़", "Bazaar Coin Run", "कठिन"],
  ["स्कूल की छत", "School Ki Chhat", "आसान"],
  ["मेले की रात", "Mele Ki Raat", "मध्यम"],
  ["पहाड़ी रास्ता", "Pahadi Rasta", "कठिन"],
];

test("gallery: all 6 template names present in Hindi and Hinglish/English", () => {
  for (const [hi, en] of TEMPLATES) {
    assert.ok(doc.includes(hi), `Hindi name present: ${hi}`);
    assert.ok(doc.includes(en), `Hinglish/English name present: ${en}`);
  }
});

test("gallery: each template section carries its Hindi difficulty word", () => {
  // Split on numbered headings; each template gets its own section so a
  // difficulty word elsewhere in the doc cannot satisfy the check.
  const sections = doc.split(/^## \d+\. /m).slice(1);
  assert.equal(sections.length, 6, "exactly 6 numbered template sections");
  TEMPLATES.forEach(([hi, , difficulty], i) => {
    assert.ok(sections[i].includes(hi), `section ${i + 1} is ${hi}`);
    assert.ok(
      sections[i].includes(difficulty),
      `section ${i + 1} (${hi}) states difficulty ${difficulty}`,
    );
  });
  for (const word of ["आसान", "मध्यम", "कठिन"]) {
    assert.ok(doc.includes(word), `difficulty word used: ${word}`);
  }
});

test("gallery: difficulty reasons named (jumps / key-door / moving platforms)", () => {
  assert.ok(/कूद/.test(doc), "jumps mentioned as a difficulty factor");
  assert.ok(/चाबी-दरवाज़ा|key-door/i.test(doc), "key-door mentioned");
  assert.ok(/चलती प्लेटफ़ॉर्म|moving platform/i.test(doc), "moving platforms mentioned");
});

test("gallery: every template section labels its time as ESTIMATE, not measured", () => {
  const sections = doc.split(/^## \d+\. /m).slice(1);
  sections.forEach((section, i) => {
    assert.ok(/ESTIMATE/.test(section), `section ${i + 1} has ESTIMATE label`);
    assert.ok(/नापा हुआ|measured/i.test(section), `section ${i + 1} says not measured`);
  });
  assert.ok(/ESTIMATE \(अंदाज़ा\)|अंदाज़ा.*ESTIMATE/.test(doc), "estimate defined up top");
});

test("gallery: honest board, maker tool, never play-and-earn, no fake claims", () => {
  assert.ok(doc.includes("Users 0"), "board: Users 0");
  assert.ok(doc.includes("Revenue ₹0"), "board: Revenue ₹0");
  assert.ok(/maker tool/i.test(doc), "called a maker tool");
  assert.ok(/play-and-earn नहीं|never play-and-earn|कभी\s*\n?\s*play-and-earn नहीं/.test(doc)
    || /play-and-earn नहीं है/.test(doc), "never play-and-earn stated");
  assert.ok(!/\b\d+\s*(users|players|reviews|downloads)\b/i.test(doc.replace("Users 0", "")),
    "no invented user/review/download counts");
  assert.ok(!/₹[1-9]/.test(doc), "no invented rupee earnings");
});

test("gallery: validator honesty — Bazaar warning by design, Pahadi zero warnings, core path provable", () => {
  assert.ok(doc.includes("MOVING_PLATFORM_NOT_MODELED"), "warning code named");
  const sections = doc.split(/^## \d+\. /m).slice(1);
  assert.ok(sections[2].includes("MOVING_PLATFORM_NOT_MODELED"),
    "Bazaar section carries the warning");
  assert.ok(sections[5].includes("कोई error, कोई warning नहीं"),
    "Pahadi section states zero errors/warnings (validator models its ride)");
  assert.ok(/by design/i.test(doc), "warning explained as by design");
  assert.ok(/core path/i.test(doc) && /provable|साबित/.test(doc),
    "core path provable stated");
  assert.ok(/approximation|अंदाज़ा \(approximation\)/.test(doc),
    "validator labelled an approximation, not a guarantee");
});

test("gallery: notes UI renders from templates data; Devanagari is primary", () => {
  assert.ok(doc.includes("src/templates.js"), "templates.js named as data source");
  assert.ok(/render/i.test(doc), "UI rendering from data noted");
  const devanagari = (doc.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (doc.match(/[A-Za-z]/g) || []).length;
  assert.ok(devanagari > latin, `Devanagari primary (${devanagari} > ${latin})`);
});
