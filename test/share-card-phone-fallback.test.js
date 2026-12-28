// Wave 19 Task 158 tests: share card phone fallback copy-link.
// Phone par native share + download fail ho to game link clipboard
// par copy, clipboard bhi fail ho to manual copy dabba (manualCopy).
// Asal phone share sheet / clipboard / download Node mein UNTESTED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHARE_CARD_MESSAGES, shareCardFlow } from "../src/share-card.js";
import { STRINGS } from "../src/strings.js";
import { LANG_BINDINGS } from "../src/apply-lang.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const URL_LINK = "https://kunal650.github.io/kheluma/#g=g1.x";
const card = () => ({
  ok: true, name: "बारिश वाली गली", filename: "kheluma-game-share.png",
  dataUrl: "data:image/png;base64,iVBORw0KGgo=",
});
class FakeFile {
  constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts.type; }
}
const failDownload = () => false;

test("native+download fail -> link copy, saaf Hindi message", async () => {
  let copied = null;
  const res = await shareCardFlow({
    navigator: { canShare: () => false, share: async () => {} },
    FileCtor: FakeFile, card: card(), url: URL_LINK, lang: "hi",
    download: failDownload,
    clipboard: { writeText: async (t) => { copied = t; } },
  });
  assert.equal(res.method, "copy");
  assert.equal(copied, URL_LINK, "poora game link copy hota hai");
  assert.match(res.message, /लिंक कॉपी हो गया/);
  assert.equal(res.manualCopy, false);
  assert.equal(res.url, URL_LINK);
});

test("native share throw + download throw -> phir bhi copy-link", async () => {
  let copied = null;
  const res = await shareCardFlow({
    navigator: { share: async () => { throw new Error("permission"); } },
    FileCtor: FakeFile, card: card(), url: URL_LINK, lang: "hinglish",
    download: () => { throw new Error("download band"); },
    clipboard: async (t) => { copied = t; }, // function wala clipboard
  });
  assert.equal(res.method, "copy");
  assert.equal(copied, URL_LINK);
  assert.match(res.message, /link copy ho gaya/);
});

test("clipboard default navigator.clipboard se aata hai", async () => {
  let copied = null;
  const res = await shareCardFlow({
    navigator: { clipboard: { writeText: async (t) => { copied = t; } } },
    card: card(), url: URL_LINK, lang: "en", download: failDownload,
  });
  assert.equal(res.method, "copy");
  assert.equal(copied, URL_LINK);
  assert.match(res.message, /game link is copied/);
});

test("clipboard fail -> manual dabba: manualCopy true + link + Hindi", async () => {
  for (const clipboard of [
    { writeText: async () => { throw new Error("denied"); } },
    async () => { throw new Error("denied"); },
    undefined, // clipboard hai hi nahi (in-app browser)
    {},
  ]) {
    const res = await shareCardFlow({
      navigator: {}, card: card(), url: URL_LINK, lang: "hi",
      download: failDownload, clipboard,
    });
    assert.equal(res.method, "manual");
    assert.equal(res.manualCopy, true, "caller dabba dikhaye");
    assert.equal(res.url, URL_LINK, "dabbe mein bharne ke liye link");
    assert.match(res.message, /डिब्बे पर टैप करके पूरा लिंक चुनो/);
  }
});

test("cancel par chupchaap copy/download nahi (user ki marzi)", async () => {
  let copies = 0, downloads = 0;
  const abort = Object.assign(new Error("band"), { name: "AbortError" });
  const res = await shareCardFlow({
    navigator: { canShare: () => true, share: async () => { throw abort; } },
    FileCtor: FakeFile, card: card(), url: URL_LINK, lang: "hi",
    download: () => { downloads++; return true; },
    clipboard: { writeText: async () => { copies++; } },
  });
  assert.equal(res.method, "cancelled");
  assert.equal(copies, 0);
  assert.equal(downloads, 0);
  assert.equal(res.manualCopy, false);
});

test("download chal jaaye to copy nahi hota (purana vyavhaar)", async () => {
  let copies = 0;
  const res = await shareCardFlow({
    navigator: {}, card: card(), url: URL_LINK, lang: "hi",
    download: () => true,
    clipboard: { writeText: async () => { copies++; } },
  });
  assert.equal(res.method, "download");
  assert.equal(copies, 0);
});

test("card na bane tab bhi link copy/manual tak jaata hai", async () => {
  let copied = null;
  let res = await shareCardFlow({
    navigator: {}, card: null, url: URL_LINK, lang: "hi",
    clipboard: { writeText: async (t) => { copied = t; } },
  });
  assert.equal(res.method, "copy");
  assert.equal(copied, URL_LINK);

  res = await shareCardFlow({ navigator: {}, card: null, url: URL_LINK, lang: "hi" });
  assert.equal(res.method, "manual");
  assert.equal(res.manualCopy, true);
});

test("link hi na ho to manualNoLink message, dabba nahi, throw nahi", async () => {
  for (const input of [
    { navigator: {}, card: card(), download: failDownload, lang: "hi" },
    { navigator: {}, card: card(), url: "   ", download: failDownload, lang: "hi" },
    {},
    null,
    "kharab",
  ]) {
    const res = await shareCardFlow(input);
    assert.equal(res.method, "manual");
    assert.equal(res.manualCopy, false, "link nahi to dabba bekaar");
    assert.match(res.message, /कार्ड तस्वीर/);
  }
});

test("copy/manual message teeno bhasha mein, Hindi Devanagari", () => {
  for (const key of ["copy", "manual", "manualNoLink"]) {
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(SHARE_CARD_MESSAGES[lang][key]?.trim(), `${lang}.${key}`);
    }
    assert.match(SHARE_CARD_MESSAGES.hi[key], /[\u0900-\u097F]/);
    assert.doesNotMatch(SHARE_CARD_MESSAGES.hinglish[key], /[\u0900-\u097F]/);
  }
  assert.ok(STRINGS.hi.shareCardCopyLabel.includes("हाथ से कॉपी"));
  for (const lang of ["hi", "en", "hinglish"]) {
    assert.ok(STRINGS[lang].shareCardCopyLabel?.trim(), `${lang} label`);
  }
  assert.ok(LANG_BINDINGS.some((b) => b.key === "shareCardCopyLabel"), "apply-lang binding");
});

test("wiring: manual dabba panel mein, app clipboard + dabba dikhata hai", () => {
  const html = read("../index.html");
  assert.match(html, /id="share-card-manual" hidden/, "dabba pehle hidden");
  assert.match(html, /id="share-card-copy" type="text" readonly/, "readonly link dabba");
  assert.match(html, /लिंक हाथ से कॉपी करो/, "Hindi label");

  const app = read("../src/app.js");
  assert.match(app, /clipboard: doc\.defaultView\?\.navigator\?\.clipboard/, "clipboard flow ko");
  assert.match(app, /res\.manualCopy\) showManualCopyBox\(res\.url\)/, "manual par dabba");
  assert.match(app, /getElementById\('share-card-copy'\)/, "dabba wiring");
  assert.match(app, /downloadCardOrFallback/, "download fail par bhi fallback");

  const css = read("../styles.css");
  assert.match(css, /#share-card-manual\[hidden\] \{ display: none; \}/);
  assert.match(css, /#share-card-copy \{[^}]*min-height: 48px/, "48px tap dabba");
});
