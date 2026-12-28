// Task 133 tests: share card thumbnail par share link ka QR
// (src/thumbnail.js + src/qr.js). Fake ctx ke draw calls se QR modules
// wapas bana kar encodeQR ke modules se exact milan hota hai — card
// par wahi QR hai jo link ka hai, quiet zone aur size cap samet.
// Asal phone se scan Node mein test nahi hota (UNTESTED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  THUMBNAIL_QR_LABEL,
  MIN_THUMBNAIL_QR_MODULE_PX,
  MAX_THUMBNAIL_QR_PX,
  drawThumbnail,
  thumbnailCard,
  thumbnailDataUrl,
} from "../src/thumbnail.js";
import { encodeQR, QR_MAX_PAYLOAD_BYTES } from "../src/qr.js";
import { encodeShareLink } from "../src/share.js";
import { TEMPLATES } from "../src/templates.js";

function fakeCtx() {
  const calls = [];
  return {
    calls,
    fillStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    fillRect(x, y, w, h) { calls.push(["fillRect", x, y, w, h, this.fillStyle]); },
    beginPath() { calls.push(["beginPath"]); },
    arc(x, y, r) { calls.push(["arc", x, y, r]); },
    fill() { calls.push(["fill", this.fillStyle]); },
    moveTo(x, y) { calls.push(["moveTo", x, y]); },
    lineTo(x, y) { calls.push(["lineTo", x, y]); },
    closePath() { calls.push(["closePath"]); },
    fillText(text, x, y) { calls.push(["fillText", text, x, y, this.font]); },
  };
}

const texts = (ctx) => ctx.calls.filter((c) => c[0] === "fillText").map((c) => c[1]);
const rects = (ctx, color) =>
  ctx.calls.filter((c) => c[0] === "fillRect" && c[5] === color);

// Kaale module-runs se QR grid wapas banao; har run module-grid par
// integer-aligned hona chahiye aur quiet zone (4 module) khaali.
function reconstructModules(ctx, qr) {
  const grid = Array.from({ length: qr.size }, () => new Array(qr.size).fill(false));
  const black = rects(ctx, "#000000");
  assert.ok(black.length > 0, "kaale QR modules draw hue");
  for (const [, x, y, w, h] of black) {
    assert.equal((x - qr.x) % qr.modulePx, 0, "module x integer-aligned");
    assert.equal((y - qr.y) % qr.modulePx, 0, "module y integer-aligned");
    assert.equal(w % qr.modulePx, 0, "run chaudaai module ki guna");
    assert.equal(h, qr.modulePx, "run unchaai ek module");
    const col = (x - qr.x) / qr.modulePx - 4;
    const row = (y - qr.y) / qr.modulePx - 4;
    assert.ok(col >= 0 && row >= 0 && row < qr.size, "quiet zone khaali");
    for (let i = 0; i < w / qr.modulePx; i++) {
      assert.ok(col + i < qr.size, "quiet zone khaali (dayein)");
      grid[row][col + i] = true;
    }
  }
  return grid;
}

function assertQrOnCard(ctx, out, url, width, height) {
  const { qr } = out;
  assert.equal(qr.drawn, true, `QR bana: ${JSON.stringify(qr)}`);
  assert.ok(Number.isInteger(qr.modulePx), "module integer px");
  assert.ok(qr.modulePx >= MIN_THUMBNAIL_QR_MODULE_PX, `module ${qr.modulePx}px scan-layak`);
  assert.equal(qr.qrPx, (qr.size + 8) * qr.modulePx, "qrPx = modules + quiet zone");
  // Size cap: aaramdayak cap, ya ghane QR par MIN module jitna zaroori.
  assert.ok(
    qr.qrPx <= Math.max(MAX_THUMBNAIL_QR_PX, MIN_THUMBNAIL_QR_MODULE_PX * (qr.size + 8)),
    `qrPx ${qr.qrPx} cap ke andar`
  );
  assert.ok(qr.x >= 0 && qr.y >= 0, "QR card ke andar (upar-bayein)");
  assert.ok(qr.x + qr.qrPx <= width && qr.y + qr.qrPx <= height, "QR card ke andar");
  // Safed dabba quiet zone samet, pure kaale modules — poora contrast.
  assert.deepEqual(
    rects(ctx, "#ffffff").map((c) => c.slice(1, 5)),
    [[qr.x, qr.y, qr.qrPx, qr.qrPx]],
    "ek safed QR dabba"
  );
  const expected = encodeQR(url);
  assert.equal(expected.ok, true);
  assert.equal(qr.version, expected.version);
  assert.equal(qr.size, expected.size);
  assert.deepEqual(reconstructModules(ctx, qr), expected.modules, "card ke modules = link ke QR modules");
  assert.ok(texts(ctx).includes(THUMBNAIL_QR_LABEL), "Hindi label card par");
  assert.match(THUMBNAIL_QR_LABEL, /स्कैन करके खेलो/);
  return qr;
}

test("share card: asal share link ka QR, modules exact, label + naam + preview", () => {
  const game = TEMPLATES[0].game;
  const link = encodeShareLink(game, "https://kunal650.github.io/kheluma/");
  assert.equal(link.ok, true);
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, game, { shareUrl: link.url });
  assertQrOnCard(ctx, out, link.url, 1200, 630);
  assert.ok(out.tilesDrawn > 20, "preview ab bhi dikhta hai");
  assert.ok(texts(ctx).includes(game.name), "game ka naam card par");
});

test("sab template links: share card par QR ya saaf too-large wajah", () => {
  for (const tpl of TEMPLATES) {
    const link = encodeShareLink(tpl.game, "https://kunal650.github.io/kheluma/");
    const ctx = fakeCtx();
    const out = drawThumbnail(ctx, tpl.game, { shareUrl: link.url });
    if (link.url.length <= QR_MAX_PAYLOAD_BYTES) {
      assertQrOnCard(ctx, out, link.url, 1200, 630);
    } else {
      // Link ek QR mein aata hi nahi — card phir bhi banta hai, QR nahi.
      assert.deepEqual(
        { drawn: out.qr.drawn, reason: out.qr.reason },
        { drawn: false, reason: "too-large" }
      );
      assert.ok(texts(ctx).includes(tpl.game.name));
      assert.equal(rects(ctx, "#000000").length, 0);
    }
  }
});

test("size cap: chhota link cap ke andar, sabse ghana QR bhi share card mein", () => {
  const short = "https://kunal650.github.io/kheluma/";
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, TEMPLATES[0].game, { shareUrl: short });
  const qr = assertQrOnCard(ctx, out, short, 1200, 630);
  assert.ok(qr.qrPx <= MAX_THUMBNAIL_QR_PX, `chhota QR cap mein: ${qr.qrPx}`);

  const dense = "x".repeat(QR_MAX_PAYLOAD_BYTES); // version 40, 177 modules
  const ctx2 = fakeCtx();
  const out2 = drawThumbnail(ctx2, TEMPLATES[0].game, { shareUrl: dense });
  const qr2 = assertQrOnCard(ctx2, out2, dense, 1200, 630);
  assert.equal(qr2.modulePx, MIN_THUMBNAIL_QR_MODULE_PX, "ghana QR MIN module par");
  assert.equal(qr2.qrPx, 185 * MIN_THUMBNAIL_QR_MODULE_PX);
});

test("bina shareUrl purana card: QR nahi, label nahi, wajah no-url", () => {
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, TEMPLATES[0].game);
  assert.deepEqual(out.qr, { drawn: false, reason: "no-url" });
  assert.equal(rects(ctx, "#000000").length, 0);
  assert.equal(rects(ctx, "#ffffff").length, 0);
  assert.ok(!texts(ctx).includes(THUMBNAIL_QR_LABEL));
  assert.ok(texts(ctx).includes(TEMPLATES[0].game.name));
});

test("kharab shareUrl crash nahi: wajah ke saath card banta hai", () => {
  for (const [shareUrl, reason] of [
    [42, "invalid-url"],
    [{}, "invalid-url"],
    ["x".repeat(QR_MAX_PAYLOAD_BYTES + 1), "too-large"],
  ]) {
    const ctx = fakeCtx();
    const out = drawThumbnail(ctx, TEMPLATES[0].game, { shareUrl });
    assert.equal(out.qr.drawn, false);
    assert.equal(out.qr.reason, reason);
    assert.equal(rects(ctx, "#000000").length, 0, "aadha QR nahi banta");
    assert.ok(texts(ctx).includes(TEMPLATES[0].game.name), "card phir bhi bana");
  }
});

test("square card: chhota link neeche QR panel, ghana link too-dense", () => {
  const short = "https://kunal650.github.io/kheluma/";
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, TEMPLATES[0].game, { size: "square", shareUrl: short });
  const qr = assertQrOnCard(ctx, out, short, 600, 600);
  assert.ok(qr.y > 200, "QR neeche panel mein");
  assert.ok(texts(ctx).includes(TEMPLATES[0].game.name));

  const link = encodeShareLink(TEMPLATES[0].game, "https://kunal650.github.io/kheluma/");
  const ctx2 = fakeCtx();
  const out2 = drawThumbnail(ctx2, TEMPLATES[0].game, { size: "square", shareUrl: link.url });
  // 600px square mein 169 modules x 3px + preview/label nahi aata —
  // dhundhla chhota QR lagane ke bajaye saaf mana.
  assert.equal(out2.qr.drawn, false);
  assert.equal(out2.qr.reason, "too-dense");
  assert.equal(rects(ctx2, "#000000").length, 0);
  assert.ok(texts(ctx2).includes(TEMPLATES[0].game.name));
});

test("thumbnailCard: dataURL + QR status; thumbnailDataUrl peeche-compatible", () => {
  const makeCanvas = () => ({
    width: 0,
    height: 0,
    getContext: () => fakeCtx(),
    toDataURL: (type) => `data:${type};base64,FAKE`,
  });
  const url = "https://kunal650.github.io/kheluma/";
  const card = thumbnailCard(TEMPLATES[0].game, { shareUrl: url, createCanvas: makeCanvas });
  assert.equal(card.dataUrl, "data:image/png;base64,FAKE");
  assert.equal(card.qr.drawn, true);
  assert.equal(
    thumbnailDataUrl(TEMPLATES[0].game, { shareUrl: url, createCanvas: makeCanvas }),
    "data:image/png;base64,FAKE"
  );
  const noCanvas = thumbnailCard(TEMPLATES[0].game, { shareUrl: url });
  assert.equal(noCanvas.dataUrl, null);
  assert.deepEqual(noCanvas.qr, { drawn: false, reason: "no-canvas" });
});

test("QR ke saath deterministic: ek hi link, ek jaise draw calls", () => {
  const url = "https://kunal650.github.io/kheluma/#g=g1.test";
  const a = fakeCtx();
  const b = fakeCtx();
  drawThumbnail(a, TEMPLATES[1].game, { shareUrl: url });
  drawThumbnail(b, TEMPLATES[1].game, { shareUrl: url });
  assert.deepEqual(a.calls, b.calls);
});

test("app wiring: share par auto card, share link ka QR card ko milta hai", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  // Task 153: drawing thumbnail.js mein hi hai, app share-card.js ke
  // buildShareCard se editor game + share link deta hai, aur share
  // click par card apne aap banta hai (showShareCard).
  assert.match(app, /buildShareCard\(editor\.game/);
  assert.match(app, /shareUrl: link\.ok \? link\.url : undefined/);
  assert.match(app, /await showShareCard\(link\)/);
});
