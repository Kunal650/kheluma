// Task 129 tests: game thumbnail generator (src/thumbnail.js).
// Fake ctx draw calls record karta hai — asal PNG browser mein banta
// hai, Node mein layout/naam/size ke contract pin hote hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  THUMBNAIL_SIZES,
  MAX_THUMBNAIL_NAME_CHARS,
  FALLBACK_THUMBNAIL_NAME,
  THUMBNAIL_CREDIT,
  sanitizeThumbnailName,
  thumbnailSize,
  thumbnailFilename,
  drawThumbnail,
  thumbnailDataUrl,
} from "../src/thumbnail.js";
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

test("sizes: share 1200x630, square 600x600, unknown/custom surakshit", () => {
  assert.deepEqual(THUMBNAIL_SIZES.share, { width: 1200, height: 630 });
  assert.deepEqual(THUMBNAIL_SIZES.square, { width: 600, height: 600 });
  assert.deepEqual(thumbnailSize(), { width: 1200, height: 630 });
  assert.deepEqual(thumbnailSize("square"), { width: 600, height: 600 });
  assert.deepEqual(thumbnailSize("kuch-bhi"), { width: 1200, height: 630 });
  assert.deepEqual(thumbnailSize({ width: 99999, height: 1 }), { width: 2048, height: 16 });
  assert.deepEqual(thumbnailSize({ width: NaN }), { width: 1200, height: 630 });
  // Copy milti hai — constants mutate nahi hote.
  thumbnailSize("share").width = 1;
  assert.equal(THUMBNAIL_SIZES.share.width, 1200);
});

test("template game: preview tiles/entities draw hue, naam + credit card par", () => {
  const game = TEMPLATES[0].game; // बारिश वाली गली
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, game);
  assert.equal(out.width, 1200);
  assert.equal(out.height, 630);
  assert.equal(out.name, game.name);
  assert.ok(out.tilesDrawn > 20, `tiles ${out.tilesDrawn}`);
  assert.ok(out.entitiesDrawn >= 10, `entities ${out.entitiesDrawn}`);
  // Pehla draw poora canvas background hai.
  assert.deepEqual(ctx.calls[0].slice(0, 5), ["fillRect", 0, 0, 1200, 630]);
  assert.ok(ctx.calls.some((c) => c[0] === "arc"), "coin/sooraj ke circle");
  assert.ok(texts(ctx).includes(game.name));
  assert.ok(texts(ctx).includes(THUMBNAIL_CREDIT));
  assert.match(THUMBNAIL_CREDIT, /Kheluma: make 2D games in your browser/);
});

test("square size: 600x600 background aur band", () => {
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, TEMPLATES[1].game, { size: "square" });
  assert.deepEqual([out.width, out.height], [600, 600]);
  assert.deepEqual(ctx.calls[0].slice(0, 5), ["fillRect", 0, 0, 600, 600]);
  for (const [, x, y, w, h] of ctx.calls.filter((c) => c[0] === "fillRect")) {
    assert.ok(Number.isFinite(x + y + w + h), "koi NaN coordinate nahi");
  }
});

test("hostile naam: control/bidi saaf, cap ke andar, ellipsis", () => {
  const hostile = "  मेरा\nगेम\u202eउल्टा\u0000" + "क".repeat(500);
  const clean = sanitizeThumbnailName(hostile);
  assert.ok(Array.from(clean).length <= MAX_THUMBNAIL_NAME_CHARS);
  assert.ok(clean.endsWith("…"));
  assert.doesNotMatch(clean, /[\u0000-\u001f\u202a-\u202e]/);
  assert.ok(clean.startsWith("मेरा गेम"));

  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, { name: hostile, width: 4, height: 4, layers: {}, entities: [] });
  assert.equal(out.name, clean);
  assert.ok(texts(ctx).includes(clean));
  for (const t of texts(ctx)) {
    assert.ok(Array.from(t).length <= Math.max(MAX_THUMBNAIL_NAME_CHARS, THUMBNAIL_CREDIT.length));
  }
});

test("sanitize: non-string/khaali fallback, ZWJ conjunct bacha rehta hai", () => {
  assert.equal(sanitizeThumbnailName(undefined), FALLBACK_THUMBNAIL_NAME);
  assert.equal(sanitizeThumbnailName(42), FALLBACK_THUMBNAIL_NAME);
  assert.equal(sanitizeThumbnailName("   \n\t "), FALLBACK_THUMBNAIL_NAME);
  assert.equal(sanitizeThumbnailName("  दो   शब्द  "), "दो शब्द");
  assert.equal(sanitizeThumbnailName("क्षत्रिय\u200d"), "क्षत्रिय\u200d");
});

test("empty/kharab game crash nahi: fallback naam ke saath card", () => {
  for (const game of [undefined, null, {}, { width: NaN, height: -5, layers: "x", entities: "y" }]) {
    const ctx = fakeCtx();
    const out = drawThumbnail(ctx, game);
    assert.equal(out.name, FALLBACK_THUMBNAIL_NAME);
    assert.equal(out.tilesDrawn, 0);
    assert.equal(out.entitiesDrawn, 0);
    assert.ok(ctx.calls.length > 5, "background/band/text draw hue");
    assert.ok(texts(ctx).includes(FALLBACK_THUMBNAIL_NAME));
  }
});

test("hostile dimensions/entities: bounded draw calls, crash nahi", () => {
  const game = {
    name: "बड़ा लेवल",
    width: 1e9,
    height: 1e9,
    layers: { solid: [1, 2, 3], background: null, foreground: [9] },
    entities: Array.from({ length: 10000 }, (_, i) => ({
      type: "coin", x: i % 50, y: 0,
    })).concat([{ type: "goal", x: Infinity, y: NaN }, null, "junk"]),
  };
  // rawW huge hai par entity x<50 valid range mein hai; scan cap lagega.
  game.width = 100000;
  game.height = 100000;
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, game);
  assert.ok(out.entitiesDrawn <= 500, `entities capped: ${out.entitiesDrawn}`);
  assert.ok(ctx.calls.length < 20000, `calls bounded: ${ctx.calls.length}`);
});

test("bada asal level sample hota hai, tiles phir bhi dikhte hain", () => {
  const width = 400, height = 40;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[(height - 1) * width + x] = 1;
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, {
    name: "लंबी गली", width, height,
    layers: { solid, background: [], foreground: [] },
    entities: [{ type: "start", x: 1, y: height - 2 }, { type: "goal", x: width - 2, y: height - 2 }],
  });
  assert.ok(out.tilesDrawn > 50 && out.tilesDrawn <= 140, `sampled tiles ${out.tilesDrawn}`);
  assert.equal(out.entitiesDrawn, 2);
});

test("thumbnailDataUrl: fake canvas se PNG, bina canvas null", () => {
  let canvas;
  const url = thumbnailDataUrl(TEMPLATES[0].game, {
    size: "square",
    createCanvas: () => {
      canvas = {
        width: 0, height: 0,
        getContext: () => fakeCtx(),
        toDataURL: (type) => `data:${type};base64,FAKE`,
      };
      return canvas;
    },
  });
  assert.equal(url, "data:image/png;base64,FAKE");
  assert.deepEqual([canvas.width, canvas.height], [600, 600]);
  // Node mein document nahi hai — throw nahi, null.
  assert.equal(thumbnailDataUrl(TEMPLATES[0].game), null);
  assert.equal(thumbnailDataUrl(null, { createCanvas: () => { throw new Error("x"); } }), null);
});

test("thumbnailFilename: traversal impossible, Hindi naam fallback slug", () => {
  assert.equal(thumbnailFilename({ name: "../../etc/passwd" }), "etc-passwd-share.png");
  assert.equal(thumbnailFilename({ name: "बारिश वाली गली" }), "kheluma-game-share.png");
  assert.equal(thumbnailFilename({ name: "My Game!" }, "square"), "my-game-square.png");
  assert.doesNotMatch(thumbnailFilename(null), /[/\\]/);
});

test("deterministic: ek hi game, ek jaise draw calls", () => {
  const a = fakeCtx(), b = fakeCtx();
  drawThumbnail(a, TEMPLATES[2].game);
  drawThumbnail(b, TEMPLATES[2].game);
  assert.deepEqual(a.calls, b.calls);
});

test("galat ctx par saaf TypeError", () => {
  assert.throws(() => drawThumbnail(null, {}), TypeError);
  assert.throws(() => drawThumbnail({}, {}), TypeError);
});
