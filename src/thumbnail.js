// Kheluma game thumbnail generator (Wave 13, Task 129; QR Task 133) —
// share ke liye canvas PNG card: level ka chhota preview
// (tiles/entities ke rang), game ka naam, chhota Kheluma credit, aur
// opts.shareUrl diya ho to share link ka QR code card par hi (apne
// qr.js encoder se, offline). Vanilla JS, no dependencies.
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
import { encodeQR } from "./qr.js";

/** Share card (WhatsApp/OG ratio) aur square (profile/post) sizes. */
export const THUMBNAIL_SIZES = Object.freeze({
  share: Object.freeze({ width: 1200, height: 630 }),
  square: Object.freeze({ width: 600, height: 600 }),
});

/** Card par dikhne wale naam ki cap (code points, ellipsis samet). */
export const MAX_THUMBNAIL_NAME_CHARS = 48;
export const FALLBACK_THUMBNAIL_NAME = "मेरा गेम";
export const THUMBNAIL_CREDIT = "खेलुमा से बनाया • Kheluma: make 2D games in your browser";

/** QR ke neeche Hindi label. */
export const THUMBNAIL_QR_LABEL = "QR स्कैन करके खेलो";
/**
 * QR module ka sabse chhota size (px). Share link lambe hote hain
 * (template games par QR version 34-39, 153-173 modules), isliye QR
 * ko card ka bada hissa milta hai; isse patla module scan ke layak
 * nahi mana jata — card par chhota dhundhla QR lagane ke bajaye QR
 * chhod diya jata hai aur wajah return hoti hai (reason "too-dense").
 */
export const MIN_THUMBNAIL_QR_MODULE_PX = 3;
/**
 * QR ka aaramdayak size cap (px, quiet zone samet). Chhote link par
 * QR isse bada nahi hota taaki preview ko jagah mile; ghane QR par
 * MIN module size jeet-ta hai, isliye asal QR cap se bada ho sakta
 * hai (share card par zyada se zyada 555px = 185 modules x 3px).
 */
export const MAX_THUMBNAIL_QR_PX = 448;
const QR_QUIET_MODULES = 4; // QR spec ka safed kinara, har taraf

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
 * Share URL se QR ka plan: encode + card par jagah. QR tabhi banta
 * hai jab har module kam se kam MIN_THUMBNAIL_QR_MODULE_PX ka ho
 * (integer px, taaki modules pixel-perfect rahein, dhundhle nahi).
 * Landscape card (share 1200x630) par QR dayein panel mein, square /
 * portrait par neeche panel mein. Har encodable QR (version <= 40)
 * share card mein fit hota hai: 185 modules x 3px = 555px.
 * Returns { drawn:false, reason } ya { drawn:true, encoded, ... }.
 */
function planThumbnailQr(shareUrl, width, height) {
  if (shareUrl === undefined || shareUrl === null || shareUrl === "") {
    return { drawn: false, reason: "no-url" };
  }
  if (typeof shareUrl !== "string") {
    return { drawn: false, reason: "invalid-url" };
  }
  const encoded = encodeQR(shareUrl.trim());
  if (!encoded.ok) {
    return {
      drawn: false,
      reason: encoded.error.code === "QR_TOO_LARGE" ? "too-large" : "invalid-url",
      payloadBytes: encoded.error.payloadBytes,
    };
  }
  const totalModules = encoded.size + QR_QUIET_MODULES * 2;
  const landscape = width > height;
  // Panel ki had: landscape mein chaudaai ka 50% tak (preview bache),
  // portrait mein unchaai ka 62% tak; label + kinare ghata kar.
  const maxBox = landscape
    ? Math.min(Math.floor(width * 0.5) - 32, height - 64)
    : Math.min(width - 32, Math.floor(height * 0.62) - 56);
  const fitModulePx = Math.floor(maxBox / totalModules);
  if (fitModulePx < MIN_THUMBNAIL_QR_MODULE_PX) {
    return {
      drawn: false,
      reason: "too-dense",
      version: encoded.version,
      size: encoded.size,
    };
  }
  const capModulePx = Math.max(
    MIN_THUMBNAIL_QR_MODULE_PX,
    Math.floor(MAX_THUMBNAIL_QR_PX / totalModules)
  );
  const modulePx = Math.min(fitModulePx, capModulePx);
  const qrPx = modulePx * totalModules;
  const panelW = landscape ? qrPx + 32 : width;
  const labelChars = Array.from(THUMBNAIL_QR_LABEL).length;
  const labelFontPx = Math.max(
    12,
    Math.min(
      30,
      Math.round(qrPx * 0.055) || 16,
      Math.floor((panelW - 16) / (labelChars * 0.62))
    )
  );
  return {
    drawn: true,
    encoded,
    landscape,
    modulePx,
    qrPx,
    panelW,
    panelH: landscape ? height : qrPx + labelFontPx + 40,
    labelFontPx,
  };
}

/** QR panel draw karo (safed quiet zone, pure kaale modules, label). */
function drawThumbnailQr(ctx, plan, width, height) {
  const { encoded, modulePx, qrPx, labelFontPx } = plan;
  const panelX = plan.landscape ? width - plan.panelW : 0;
  const panelY = plan.landscape ? 0 : height - plan.panelH;
  rect(ctx, "#241a12", panelX, panelY, plan.panelW, plan.panelH);
  // Sunehri divider preview aur QR panel ke beech.
  if (plan.landscape) {
    rect(ctx, "#f2c230", panelX, 0, Math.max(4, height * 0.008), height);
  } else {
    rect(ctx, "#f2c230", 0, panelY, width, Math.max(4, height * 0.008));
  }
  const x = Math.round(panelX + (plan.panelW - qrPx) / 2);
  const y = plan.landscape
    ? Math.round((height - (qrPx + 12 + labelFontPx)) / 2)
    : panelY + 14;
  // Safed dabba quiet zone samet; modules pure kaale — zyada se zyada
  // contrast, koi rang/gradient nahi jo scan bigade.
  rect(ctx, "#ffffff", x, y, qrPx, qrPx);
  ctx.fillStyle = "#000000";
  for (let row = 0; row < encoded.size; row++) {
    let runStart = -1;
    for (let col = 0; col <= encoded.size; col++) {
      const dark = col < encoded.size && encoded.modules[row][col];
      if (dark && runStart < 0) runStart = col;
      if (!dark && runStart >= 0) {
        ctx.fillRect(
          x + (runStart + QR_QUIET_MODULES) * modulePx,
          y + (row + QR_QUIET_MODULES) * modulePx,
          (col - runStart) * modulePx,
          modulePx
        );
        runStart = -1;
      }
    }
  }
  ctx.fillStyle = "#fff8ec";
  ctx.font = `700 ${labelFontPx}px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    THUMBNAIL_QR_LABEL,
    panelX + plan.panelW / 2,
    y + qrPx + 12 + labelFontPx / 2
  );
  return {
    drawn: true,
    version: encoded.version,
    size: encoded.size,
    modulePx,
    x,
    y,
    qrPx,
    label: THUMBNAIL_QR_LABEL,
  };
}

/**
 * Thumbnail ctx par draw karo. opts: { size: "share"|"square"|{width,height},
 * title?: naam override, shareUrl?: share link — diya ho aur QR card
 * par scan-layak size mein fit ho to QR + Hindi label bhi banta hai }.
 * Returns { width, height, name, tilesDrawn, entitiesDrawn, qr } jahan
 * qr = { drawn:true, version, size, modulePx, x, y, qrPx, label } ya
 * { drawn:false, reason: "no-url"|"invalid-url"|"too-large"|"too-dense" }.
 * ctx galat ho to TypeError; game khaali/kharab ho to bhi card banta
 * hai (fallback naam, khaali preview), QR na bane to bhi card banta hai.
 */
export function drawThumbnail(ctx, game, opts = {}) {
  if (!ctx || typeof ctx.fillRect !== "function" || typeof ctx.fillText !== "function") {
    throw new TypeError("drawThumbnail: ctx with fillRect/fillText chahiye");
  }
  const { width, height } = thumbnailSize(opts?.size);
  const name = sanitizeThumbnailName(opts?.title ?? game?.name);
  const theme = themeFor(game);
  const square = height >= width;
  // QR bane to preview/naam ko panel ke bagal wali jagah milti hai;
  // na bane to purana poora-card layout bilkul waisa hi rehta hai.
  const qrPlan = planThumbnailQr(opts?.shareUrl, width, height);
  const contentW = qrPlan.drawn && qrPlan.landscape ? width - qrPlan.panelW : width;
  const contentH = qrPlan.drawn && !qrPlan.landscape ? height - qrPlan.panelH : height;
  const bandH = Math.round(contentH * (square ? 0.27 : 0.24));
  const previewH = contentH - bandH;

  // --- preview: theme aasmaan, sooraj, door ki silhouettes --------------
  rect(ctx, theme.sky, 0, 0, width, height);
  circle(ctx, theme.sun, contentW - contentW * 0.09, previewH * 0.16, Math.min(contentW, height) * 0.045);
  const base = previewH * 0.94;
  for (let i = 0; i < 6; i++) {
    const bw = contentW / 5;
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
  const pad = Math.round(contentW * 0.035);
  const ts = Math.max(
    1,
    Math.min((contentW - pad * 2) / cols, (previewH - pad) / rows)
  );
  const originX = (contentW - cols * ts) / 2;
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
    rect(ctx, theme.ground, 0, previewH - Math.max(10, ts), contentW, Math.max(10, ts));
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
  rect(ctx, "#241a12", 0, previewH, contentW, bandH);
  rect(ctx, "#f2c230", 0, previewH, contentW, Math.max(4, height * 0.008));

  const nameChars = Array.from(name).length;
  const baseFont = square ? 46 : 58;
  let fontPx = Math.max(
    24,
    Math.round(baseFont * Math.min(1, 22 / Math.max(22, nameChars)))
  );
  let creditFontPx = square ? 20 : 22;
  if (qrPlan.drawn) {
    // QR panel ke saath jagah kam hai — naam/credit andaz-width se
    // content hisse ke andar rakho (measureText fake-ctx par nahi hai).
    fontPx = Math.max(
      18,
      Math.min(fontPx, Math.floor((contentW - 32) / (nameChars * 0.62)))
    );
    creditFontPx = Math.max(
      13,
      Math.min(
        creditFontPx,
        Math.floor((contentW - 24) / (Array.from(THUMBNAIL_CREDIT).length * 0.52))
      )
    );
  }
  ctx.fillStyle = "#fff8ec";
  ctx.font = `700 ${fontPx}px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, contentW / 2, previewH + bandH * 0.38);

  ctx.fillStyle = "#d9c7a7";
  ctx.font = `400 ${creditFontPx}px ${FONT_STACK}`;
  ctx.fillText(THUMBNAIL_CREDIT, contentW / 2, previewH + bandH * 0.76);

  // --- QR panel (sabse upar, preview ke bagal/neeche) --------------------
  const qr = qrPlan.drawn
    ? drawThumbnailQr(ctx, qrPlan, width, height)
    : qrPlan;

  return { width, height, name, tilesDrawn, entitiesDrawn, qr };
}

/**
 * Browser helper: thumbnail card PNG dataURL + QR status, taaki caller
 * user ko bata sake ki QR card par aaya ya nahi (aur nahi to kyun).
 * Canvas na mile (Node, purana browser) ya kuch bhi fail ho to
 * { dataUrl: null, qr: { drawn: false, reason: "no-canvas" } } —
 * kabhi throw nahi. opts: drawThumbnail wale +
 * { createCanvas?: () => canvas } (test / OffscreenCanvas injectable).
 */
export function thumbnailCard(game, opts = {}) {
  const noCanvas = { dataUrl: null, qr: { drawn: false, reason: "no-canvas" } };
  try {
    const create =
      typeof opts?.createCanvas === "function"
        ? opts.createCanvas
        : () => globalThis.document?.createElement?.("canvas");
    const canvas = create();
    if (!canvas || typeof canvas.getContext !== "function") return noCanvas;
    const { width, height } = thumbnailSize(opts?.size);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return noCanvas;
    const { qr } = drawThumbnail(ctx, game, opts);
    return {
      dataUrl:
        typeof canvas.toDataURL === "function"
          ? canvas.toDataURL("image/png")
          : null,
      qr,
    };
  } catch {
    return noCanvas;
  }
}

/** Sirf PNG dataURL chahiye to ye (thumbnailCard ka chhota roop). */
export function thumbnailDataUrl(game, opts = {}) {
  return thumbnailCard(game, opts).dataUrl;
}
