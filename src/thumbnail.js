// Kheluma game thumbnail generator (Wave 13, Task 129) — share ke liye
// canvas PNG card: level ka chhota preview (tiles/entities ke rang),
// game ka naam, aur chhota Kheluma credit. Vanilla JS, no dependencies.
//
// Pure-ish: drawThumbnail() sirf diye gaye ctx par draw karta hai —
// browser canvas ho ya Node test ka fake ctx. Fake-ctx-friendly subset
// hi use hota hai: fillRect, beginPath, arc, fill, moveTo, lineTo,
// closePath, fillText + fillStyle/font/textAlign/textBaseline assignment.
// measureText/roundRect/gradient ki zaroorat nahi.
//
// Hostile game JSON safe hai: naam sanitise + length cap, dimensions /
// tile scan / entity scan sab capped, empty ya kharab game par crash
// nahi — fallback naam ke saath khaali preview banta hai.
import { TILE_COLORS, themeFor } from "./renderer.js";

/** Share card (WhatsApp/OG ratio) aur square (profile/post) sizes. */
export const THUMBNAIL_SIZES = Object.freeze({
  share: Object.freeze({ width: 1200, height: 630 }),
  square: Object.freeze({ width: 600, height: 600 }),
});

/** Card par dikhne wale naam ki cap (code points, ellipsis samet). */
export const MAX_THUMBNAIL_NAME_CHARS = 48;
export const FALLBACK_THUMBNAIL_NAME = "मेरा गेम";
export const THUMBNAIL_CREDIT = "खेलुमा से बनाया • Kheluma: make 2D games in your browser";

const MAX_SCAN_COLS = 140; // isse zyada chauda level sample hota hai
const MAX_SCAN_ROWS = 90;
const MAX_ENTITIES_SCANNED = 2000;
const MAX_ENTITIES_DRAWN = 500;
const FONT_STACK = '"Noto Sans Devanagari", system-ui, sans-serif';

// Control chars, bidi override/isolate (naam ulta dikha kar dhokha),
// zero-width space/BOM hataye jate hain. ZWJ/ZWNJ (U+200C/U+200D)
// rakhe jate hain — Hindi conjuncts ke liye zaroori hain.
const HOSTILE_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/g;

/**
 * Card ke liye surakshit naam: non-string/khaali -> fallback, hostile
 * chars saaf, whitespace ek space, aur MAX_THUMBNAIL_NAME_CHARS par cap
 * (kata to aakhir mein "…" — cap ke andar hi).
 */
export function sanitizeThumbnailName(name, fallback = FALLBACK_THUMBNAIL_NAME) {
  const clean = (value) =>
    typeof value === "string"
      ? value.replace(HOSTILE_CHARS, " ").replace(/\s+/g, " ").trim()
      : "";
  let text = clean(name) || clean(fallback) || FALLBACK_THUMBNAIL_NAME;
  const chars = Array.from(text);
  if (chars.length > MAX_THUMBNAIL_NAME_CHARS) {
    text = chars.slice(0, MAX_THUMBNAIL_NAME_CHARS - 1).join("").trimEnd() + "…";
  }
  return text;
}

/**
 * Size chunna: "share" (default) | "square" | { width, height } custom
 * (16..2048 clamp). Unknown/kharab input -> share size. Copy milti hai,
 * constants mutate nahi hote.
 */
export function thumbnailSize(option) {
  if (option === "square") return { ...THUMBNAIL_SIZES.square };
  if (option && typeof option === "object") {
    const clamp = (v, dflt) =>
      Number.isFinite(v) ? Math.min(2048, Math.max(16, Math.round(v))) : dflt;
    return {
      width: clamp(option.width, THUMBNAIL_SIZES.share.width),
      height: clamp(option.height, THUMBNAIL_SIZES.share.height),
    };
  }
  return { ...THUMBNAIL_SIZES.share };
}

/** Download ke liye surakshit PNG filename (path traversal impossible). */
export function thumbnailFilename(game, sizeOption) {
  const slug = sanitizeThumbnailName(game?.name, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  const kind = sizeOption === "square" ? "square" : "share";
  return `${slug || "kheluma-game"}-${kind}.png`;
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function circle(ctx, color, cx, cy, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function triangle(ctx, color, x1, y1, x2, y2, x3, y3) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

// Entity ke chhote rang-birange nishaan (renderer ke rangon se milte).
// (x, y) tile ka top-left preview pixels mein, ts tile ka size.
function drawEntityMark(ctx, entity, x, y, ts) {
  const cx = x + ts / 2;
  const cy = y + ts / 2;
  const r = Math.max(2, ts * 0.34);
  switch (entity.type) {
    case "coin":
      circle(ctx, "#f2c230", cx, cy, r);
      circle(ctx, "#ffe27a", cx, cy, r * 0.55);
      break;
    case "key":
      circle(ctx, "#e8a020", cx - r * 0.4, cy - r * 0.3, r * 0.55);
      rect(ctx, "#e8a020", cx, cy, r * 1.1, Math.max(2, ts * 0.14));
      break;
    case "door":
      rect(ctx, "#6b4423", x + ts * 0.2, y - ts * 0.4, ts * 0.6, ts * 1.4);
      circle(ctx, "#f2c230", x + ts * 0.68, cy, Math.max(1.5, ts * 0.08));
      break;
    case "goal":
      rect(ctx, "#5a4632", cx - 1.5, y - ts * 0.8, 3, ts * 1.8);
      triangle(ctx, "#e0483e", cx + 1.5, y - ts * 0.8, cx + ts * 0.6, y - ts * 0.55, cx + 1.5, y - ts * 0.3);
      break;
    case "checkpoint":
      rect(ctx, "#5a4632", cx - 1.5, y - ts * 0.4, 3, ts * 1.4);
      triangle(ctx, "#2e9e5b", cx + 1.5, y - ts * 0.4, cx + ts * 0.5, y - ts * 0.2, cx + 1.5, y);
      break;
    case "hazard":
      triangle(ctx, "#c7ccd1", x, y + ts, cx, y + ts * 0.3, x + ts, y + ts);
      break;
    case "enemy":
      circle(ctx, "#9b4dca", cx, cy + ts * 0.1, r);
      circle(ctx, "#ffffff", cx - r * 0.35, cy, r * 0.28);
      circle(ctx, "#ffffff", cx + r * 0.35, cy, r * 0.28);
      break;
    case "movingPlatform": {
      const wTiles = Math.min(8, Math.max(1, Math.round(entity.props?.wTiles) || 3));
      rect(ctx, "#4e7fa8", x, y + ts * 0.3, wTiles * ts, Math.max(3, ts * 0.34));
      break;
    }
    case "signboard":
      rect(ctx, "#6b4423", cx - 2, y + ts * 0.45, 4, ts * 0.55);
      rect(ctx, "#c98f4e", x + ts * 0.08, y + ts * 0.08, ts * 0.84, ts * 0.42);
      break;
    case "switch":
      circle(ctx, entity.props?.active ? "#2e9e5b" : "#e0483e", cx, cy + ts * 0.15, r * 0.7);
      break;
    case "start":
      circle(ctx, "#2e9e5b", cx, cy, r);
      circle(ctx, "#ffffff", cx, cy, r * 0.62);
      triangle(ctx, "#e8734a", cx - r * 0.3, cy - r * 0.45, cx + r * 0.5, cy, cx - r * 0.3, cy + r * 0.45);
      break;
    default:
      circle(ctx, "#e0483e", cx, cy, r * 0.6);
  }
}

/**
 * Thumbnail ctx par draw karo. opts: { size: "share"|"square"|{width,height},
 * title?: naam override }. Returns { width, height, name, tilesDrawn,
 * entitiesDrawn }. ctx galat ho to TypeError; game khaali/kharab ho to
 * bhi card banta hai (fallback naam, khaali preview).
 */
export function drawThumbnail(ctx, game, opts = {}) {
  if (!ctx || typeof ctx.fillRect !== "function" || typeof ctx.fillText !== "function") {
    throw new TypeError("drawThumbnail: ctx with fillRect/fillText chahiye");
  }
  const { width, height } = thumbnailSize(opts?.size);
  const name = sanitizeThumbnailName(opts?.title ?? game?.name);
  const theme = themeFor(game);
  const square = height >= width;
  const bandH = Math.round(height * (square ? 0.27 : 0.24));
  const previewH = height - bandH;

  // --- preview: theme aasmaan, sooraj, door ki silhouettes --------------
  rect(ctx, theme.sky, 0, 0, width, height);
  circle(ctx, theme.sun, width - width * 0.09, previewH * 0.16, Math.min(width, height) * 0.045);
  const base = previewH * 0.94;
  for (let i = 0; i < 6; i++) {
    const bw = width / 5;
    const bh = previewH * (0.18 + ((i * 37) % 3) * 0.07);
    rect(ctx, i % 2 ? theme.near : theme.far, i * bw - bw * 0.2, base - bh, bw * 0.85, bh);
  }

  // --- level preview: poora level fit, bada level sample ----------------
  const rawW = Number.isFinite(game?.width) && game.width > 0 ? Math.floor(game.width) : 20;
  const rawH = Number.isFinite(game?.height) && game.height > 0 ? Math.floor(game.height) : 12;
  const stride = Math.max(
    1,
    Math.ceil(rawW / MAX_SCAN_COLS),
    Math.ceil(rawH / MAX_SCAN_ROWS)
  );
  const cols = Math.ceil(rawW / stride);
  const rows = Math.ceil(rawH / stride);
  const pad = Math.round(width * 0.035);
  const ts = Math.max(
    1,
    Math.min((width - pad * 2) / cols, (previewH - pad) / rows)
  );
  const originX = (width - cols * ts) / 2;
  const originY = previewH - rows * ts; // zameen neeche chipki rahe
  const layers = game?.layers && typeof game.layers === "object" ? game.layers : {};

  let tilesDrawn = 0;
  const drawLayer = (layer, colorFor, inset) => {
    if (!Array.isArray(layer)) return;
    for (let ty = 0; ty < rawH; ty += stride) {
      for (let tx = 0; tx < rawW; tx += stride) {
        const idx = ty * rawW + tx;
        if (idx >= layer.length) continue;
        const id = layer[idx];
        if (!id) continue;
        const cell = ts; // ek sampled cell = ek preview tile
        rect(
          ctx,
          colorFor(id),
          originX + (tx / stride) * ts + inset,
          originY + (ty / stride) * ts + inset,
          Math.max(1, cell - inset * 2),
          Math.max(1, cell - inset * 2)
        );
        tilesDrawn++;
      }
    }
  };
  drawLayer(layers.background, () => theme.far, 0);
  drawLayer(layers.solid, (id) => TILE_COLORS[id] || "#999999", 0);
  drawLayer(layers.foreground, (id) => TILE_COLORS[id] || "#999999", ts * 0.22);

  // Khaali level bhi khaali na lage: neeche zameen ki patti.
  if (tilesDrawn === 0) {
    rect(ctx, theme.ground, 0, previewH - Math.max(10, ts), width, Math.max(10, ts));
  }

  let entitiesDrawn = 0;
  const entities = Array.isArray(game?.entities) ? game.entities : [];
  const scanned = Math.min(entities.length, MAX_ENTITIES_SCANNED);
  for (let i = 0; i < scanned && entitiesDrawn < MAX_ENTITIES_DRAWN; i++) {
    const entity = entities[i];
    if (!entity || typeof entity !== "object") continue;
    if (!Number.isFinite(entity.x) || !Number.isFinite(entity.y)) continue;
    if (entity.x < 0 || entity.y < 0 || entity.x >= rawW || entity.y >= rawH) continue;
    drawEntityMark(
      ctx,
      entity,
      originX + (entity.x / stride) * ts,
      originY + (entity.y / stride) * ts,
      Math.max(6, ts)
    );
    entitiesDrawn++;
  }

  // --- neeche band: naam + credit ---------------------------------------
  rect(ctx, "#241a12", 0, previewH, width, bandH);
  rect(ctx, "#f2c230", 0, previewH, width, Math.max(4, height * 0.008));

  const nameChars = Array.from(name).length;
  const baseFont = square ? 46 : 58;
  const fontPx = Math.max(
    24,
    Math.round(baseFont * Math.min(1, 22 / Math.max(22, nameChars)))
  );
  ctx.fillStyle = "#fff8ec";
  ctx.font = `700 ${fontPx}px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, width / 2, previewH + bandH * 0.38);

  ctx.fillStyle = "#d9c7a7";
  ctx.font = `400 ${square ? 20 : 22}px ${FONT_STACK}`;
  ctx.fillText(THUMBNAIL_CREDIT, width / 2, previewH + bandH * 0.76);

  return { width, height, name, tilesDrawn, entitiesDrawn };
}

/**
 * Browser helper: thumbnail ka PNG dataURL. Canvas na mile (Node,
 * purana browser) ya kuch bhi fail ho to null — kabhi throw nahi.
 * opts: drawThumbnail wale + { createCanvas?: () => canvas } (test /
 * OffscreenCanvas ke liye injectable).
 */
export function thumbnailDataUrl(game, opts = {}) {
  try {
    const create =
      typeof opts?.createCanvas === "function"
        ? opts.createCanvas
        : () => globalThis.document?.createElement?.("canvas");
    const canvas = create();
    if (!canvas || typeof canvas.getContext !== "function") return null;
    const { width, height } = thumbnailSize(opts?.size);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    drawThumbnail(ctx, game, opts);
    return typeof canvas.toDataURL === "function"
      ? canvas.toDataURL("image/png")
      : null;
  } catch {
    return null;
  }
}
