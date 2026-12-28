// Wave 18 Task 153 tests: editor mein game naam se auto share card.
// Drawing thumbnail.js (Task 129/133) reuse hoti hai — yahan theme
// naam + link text, buildShareCard, PNG file share/download flow aur
// editor wiring (share par auto preview + Hindi button) pin hote hain.
// Asal phone share sheet / canvas PNG Node mein UNTESTED hai.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  THUMBNAIL_THEME_LABEL,
  MAX_SHARE_CARD_LINK_CHARS,
  shareCardLinkText,
  drawThumbnail,
} from "../src/thumbnail.js";
import {
  SHARE_CARD_MESSAGES,
  buildShareCard,
  dataUrlToBytes,
  shareCardFile,
  downloadShareCard,
  shareCardFlow,
} from "../src/share-card.js";
import { encodeShareLink } from "../src/share.js";
import { STRINGS } from "../src/strings.js";
import { LANG_BINDINGS } from "../src/apply-lang.js";
import { EXPORT_REQUIRED_MODULES } from "../src/exporter.js";
import { TEMPLATES } from "../src/templates.js";
import { THEMES } from "../src/renderer.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

function fakeCtx() {
  const calls = [];
  return {
    calls, fillStyle: "", font: "", textAlign: "", textBaseline: "",
    fillRect(x, y, w, h) { calls.push(["fillRect", x, y, w, h, this.fillStyle]); },
    beginPath() {}, arc() {}, fill() {}, moveTo() {}, lineTo() {}, closePath() {},
    fillText(text, x, y) { calls.push(["fillText", text, x, y, this.font]); },
  };
}
const texts = (ctx) => ctx.calls.filter((c) => c[0] === "fillText").map((c) => c[1]);
const fakeCanvas = () => ({
  width: 0, height: 0,
  getContext: () => fakeCtx(),
  // Chhota asal PNG-magic wala base64, File bytes test ke liye.
  toDataURL: () => "data:image/png;base64,iVBORw0KGgo=",
});

test("card par game naam + theme naam + link text (sab theme)", () => {
  for (const [id, theme] of Object.entries(THEMES)) {
    const game = { ...TEMPLATES[0].game, settings: { theme: id } };
    const link = encodeShareLink(game, "https://kunal650.github.io/kheluma/");
    const ctx = fakeCtx();
    const out = drawThumbnail(ctx, game, { shareUrl: link.url });
    assert.equal(out.name, game.name);
    assert.deepEqual(out.theme, { id, labelHi: theme.labelHi, labelEn: theme.labelEn, labelHinglish: theme.labelHinglish }); // Wave 42: Hinglish label bhi
    assert.equal(out.linkText, "kunal650.github.io/kheluma/");
    const meta = texts(ctx).find((t) => t.startsWith(`${THUMBNAIL_THEME_LABEL}:`));
    assert.equal(meta, `नज़ारा: ${theme.labelHi} • kunal650.github.io/kheluma/`);
    assert.ok(texts(ctx).includes(game.name), "naam card par");
    // Poora share hash card ke text mein kabhi nahi chhapta.
    for (const t of texts(ctx)) assert.ok(!t.includes("#g="), `hash leak: ${t}`);
  }
});

test("bina link sirf theme line; hostile theme par fallback गली", () => {
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, { name: "x", width: 2, height: 2, layers: {}, entities: [], settings: { theme: "__proto__" } });
  assert.equal(out.theme.id, "gali");
  assert.equal(out.linkText, "");
  assert.ok(texts(ctx).includes("नज़ारा: गली"));
  assert.equal({}.polluted, undefined);
});

test("shareCardLinkText: host/path hi, hash/query/userinfo/file nahi", () => {
  assert.equal(shareCardLinkText("https://kunal650.github.io/kheluma/#g=g1.ABC"), "kunal650.github.io/kheluma/");
  assert.equal(shareCardLinkText("https://user:pass@example.test/game?x=1#g=y"), "example.test/game");
  assert.equal(shareCardLinkText("file:///home/kunal/game/index.html#g=x"), "", "local path leak nahi");
  assert.equal(shareCardLinkText("javascript:alert(1)"), "");
  assert.equal(shareCardLinkText("not a url"), "");
  assert.equal(shareCardLinkText(42), "");
  assert.equal(shareCardLinkText(undefined), "");
  const long = shareCardLinkText(`https://example.test/${"a".repeat(500)}#g=${"B".repeat(500000)}`);
  assert.ok(Array.from(long).length <= MAX_SHARE_CARD_LINK_CHARS);
  assert.ok(long.endsWith("…"));
});

test("buildShareCard: naam/theme/link/filename/QR, bina canvas ok:false", () => {
  const game = { ...TEMPLATES[0].game, name: "Meri Gali Run" };
  const link = encodeShareLink(game, "https://kunal650.github.io/kheluma/");
  const card = buildShareCard(game, { shareUrl: link.url, createCanvas: fakeCanvas });
  assert.equal(card.ok, true);
  assert.equal(card.name, "Meri Gali Run");
  assert.equal(card.filename, "meri-gali-run-share.png");
  assert.equal(card.linkText, "kunal650.github.io/kheluma/");
  assert.equal(card.qr.drawn, true);
  assert.ok(card.theme.labelHi.length > 0);

  const none = buildShareCard(game, { shareUrl: link.url });
  assert.equal(none.ok, false);
  assert.equal(none.dataUrl, null);
  assert.equal(none.qr.reason, "no-canvas");
  assert.equal(none.name, "Meri Gali Run", "caption ke liye naam phir bhi milta hai");
});

test("dataUrlToBytes + shareCardFile: PNG bytes, kharab input null", () => {
  const bytes = dataUrlToBytes("data:image/png;base64,iVBORw0KGgo=");
  assert.deepEqual([...bytes.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  for (const bad of ["", "data:text/html;base64,PHNjcmlwdD4=", "data:image/png;base64,!!!", 42, null]) {
    assert.equal(dataUrlToBytes(bad), null);
  }
  class FakeFile {
    constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts.type; }
  }
  const file = shareCardFile(
    { dataUrl: "data:image/png;base64,iVBORw0KGgo=", filename: "../../evil.png" },
    { FileCtor: FakeFile },
  );
  assert.equal(file.name, "kheluma-game-share.png", "traversal wala naam nahi jaata");
  assert.equal(file.type, "image/png");
  assert.equal(shareCardFile(null, { FileCtor: FakeFile }), null);
  assert.equal(shareCardFile({ dataUrl: "x" }, { FileCtor: FakeFile }), null);
});

const cardFixture = () => ({
  ok: true, name: "बारिश वाली गली", filename: "kheluma-game-share.png",
  dataUrl: "data:image/png;base64,iVBORw0KGgo=",
});
class FakeFile {
  constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts.type; }
}

test("shareCardFlow native: files + naam + link text sheet ko jaata hai", async () => {
  let payload;
  const nav = {
    canShare: (p) => Array.isArray(p.files) && p.files[0] instanceof FakeFile,
    share: async (p) => { payload = p; },
  };
  const res = await shareCardFlow({
    navigator: nav, FileCtor: FakeFile, card: cardFixture(),
    url: "https://kunal650.github.io/kheluma/#g=g1.x",
    title: "बारिश वाली गली", text: "Mera game khelo!", lang: "hi",
    download: () => { throw new Error("download nahi hona chahiye"); },
  });
  assert.equal(res.method, "native");
  assert.match(res.message, /शेयर कार्ड भेज दिया/);
  assert.equal(payload.title, "बारिश वाली गली");
  assert.match(payload.text, /Mera game khelo!/);
  assert.match(payload.text, /#g=g1\.x/, "link text ke saath jaata hai");
  assert.equal(payload.files[0].type, "image/png");
});

test("shareCardFlow: cancel par download nahi, fail/canShare-na par download", async () => {
  let downloads = 0;
  const download = () => { downloads++; return true; };
  const abort = Object.assign(new Error("band"), { name: "AbortError" });
  let res = await shareCardFlow({
    navigator: { canShare: () => true, share: async () => { throw abort; } },
    FileCtor: FakeFile, card: cardFixture(), download, lang: "hi",
  });
  assert.equal(res.method, "cancelled");
  assert.equal(downloads, 0, "cancel matlab chupchaap download nahi");

  res = await shareCardFlow({
    navigator: { canShare: () => false, share: async () => {} },
    FileCtor: FakeFile, card: cardFixture(), download, lang: "hinglish",
  });
  assert.equal(res.method, "download");
  assert.match(res.message, /Share card utar gaya/);
  assert.equal(downloads, 1);

  res = await shareCardFlow({
    navigator: { share: async () => { throw new Error("permission"); } },
    FileCtor: FakeFile, card: cardFixture(), download, lang: "en",
  });
  assert.equal(res.method, "download");
  assert.equal(downloads, 2);
});

test("shareCardFlow manual: kuch na ho to bhi throw nahi, Hindi message", async () => {
  for (const input of [
    {},
    { card: null },
    { card: cardFixture(), navigator: {}, lang: "hi" },
    { card: cardFixture(), navigator: {}, download: () => false, lang: "hi" },
    { card: cardFixture(), navigator: {}, download: () => { throw new Error("x"); } },
  ]) {
    const res = await shareCardFlow(input);
    assert.equal(res.method, "manual");
    assert.ok(res.message.length > 0);
  }
  assert.match(SHARE_CARD_MESSAGES.hi.manual, /कार्ड तस्वीर/);
});

test("downloadShareCard: anchor click filename ke saath, kharab doc false", () => {
  const made = [];
  const doc = {
    body: { appendChild: (a) => made.push(["append", a]) },
    createElement: () => ({
      click() { made.push(["click", this.href, this.download]); },
      remove() { made.push(["remove"]); },
    }),
  };
  assert.equal(downloadShareCard(doc, cardFixture()), true);
  assert.deepEqual(made.map((m) => m[0]), ["append", "click", "remove"]);
  assert.equal(made[1][2], "kheluma-game-share.png");
  assert.equal(downloadShareCard(null, cardFixture()), false);
  assert.equal(downloadShareCard(doc, null), false);
});

test("editor wiring: share par auto card preview + download/share button", () => {
  const app = read("../src/app.js");
  assert.match(app, /await showShareCard\(link\)/, "share click par card auto");
  assert.match(app, /buildShareCard\(editor\.game/, "editor game se card");
  assert.match(app, /getElementById\('share-card-download'\)/);
  assert.match(app, /getElementById\('share-card-share'\)/);
  assert.match(app, /shareCardFlow\(\{/, "tasveer bhejne wala flow");
  assert.match(app, /hideShareCard\(\); draw\(\);/, "naam/theme badle to purana card chhupe");

  const html = read("../index.html");
  for (const id of ["share-card", "share-card-img", "share-card-caption", "share-card-download", "share-card-share"]) {
    assert.ok(html.includes(`id="${id}"`), `#${id} index mein`);
  }
  assert.match(html, /id="share-card" hidden/, "pehle hidden");
  assert.match(html, /⬇ कार्ड तस्वीर उतारो/, "Hindi download label");
  assert.match(html, /📤 कार्ड तस्वीर भेजो/, "Hindi share label");
  assert.match(html, /🖼 शेयर कार्ड बनाओ/, "Hindi card button label");
});

test("Hindi labels teeno bhasha mein + apply-lang bindings", () => {
  const keys = ["shareCardButton", "shareCardHeading", "shareCardDownload",
    "shareCardShare", "shareCardReady", "shareCardReadyNoQr", "shareCardAlt"];
  for (const key of keys) {
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(STRINGS[lang][key]?.trim(), `${lang}.${key}`);
    }
    assert.match(STRINGS.hi[key], /[\u0900-\u097F]/, `hi.${key} Devanagari`);
    assert.doesNotMatch(STRINGS.hinglish[key], /[\u0900-\u097F]/, `hinglish.${key} Roman`);
  }
  const bound = new Set(LANG_BINDINGS.map((b) => b.key));
  for (const key of ["shareCardButton", "shareCardHeading", "shareCardDownload", "shareCardShare", "shareCardAlt"]) {
    assert.ok(bound.has(key), `${key} apply-lang mein bandha hai`);
  }
});

test("offline/parity: SW precache + lazy, export/schema mein card nahi", () => {
  assert.match(read("../sw.js"), /'\.\/src\/share-card\.js'/, "SW precache mein");
  assert.match(read("../tools/perf.js"), /'share-card'/, "lazy shell module");
  assert.ok(!EXPORT_REQUIRED_MODULES.includes("share-card"), "export runtime mein nahi");
  assert.ok(!EXPORT_REQUIRED_MODULES.includes("thumbnail"), "thumbnail bhi export mein nahi tha");
});
