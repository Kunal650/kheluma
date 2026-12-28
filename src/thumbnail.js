// Kheluma game thumbnail / share-card generator (Wave 13, Task 129;
// QR Task 133; Wave 18 Task 153 theme + link text) — share ke liye
// canvas PNG card: game ka naam, theme ke rang + naam, level preview,
// QR aur chhota link text. Editor wiring src/share-card.js + app.js.
import { TILE_COLORS, themeFor } from "./renderer.js";
import { encodeQR } from "./qr.js";
import { truncateGameName } from "./schema.js";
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
/** Card par theme line ka Hindi label (theme naam renderer THEMES se). */
export const THUMBNAIL_THEME_LABEL = "नज़ारा";
/** Card par link text ki cap (code points, ellipsis samet). Poora share
 * link (hash payload) card par kabhi nahi chhapta — sirf host + path,
 * taaki card dekh kar bhi jagah samajh aaye aur QR asal link le jaaye. */
export const MAX_SHARE_CARD_LINK_CHARS = 48;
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
const HOSTILE_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/g;
/**
 * Card ke liye surakshit naam: non-string/khaali -> fallback, hostile
 * chars saaf, whitespace ek space, aur MAX_THUMBNAIL_NAME_CHARS par cap
 * (kata to aakhir mein "…" — cap ke andar hi).
 */
export function sanitizeThumbnailName(name, fallback = FALLBACK_THUMBNAIL_NAME) {
  // Pre-slice: vishaal naam par regex poori string na ghume.
  const clean = (value) =>
    typeof value === "string"
      ? value.slice(0, 1024).replace(HOSTILE_CHARS, " ").replace(/\s+/g, " ").trim()
      : "";
  let text = clean(name) || clean(fallback) || FALLBACK_THUMBNAIL_NAME;
  if ([...text].length > MAX_THUMBNAIL_NAME_CHARS) {
    // Grapheme-safe kaat (Task 194): क्ष/family emoji aadha nahi katega.
    text = truncateGameName(text, MAX_THUMBNAIL_NAME_CHARS - 1).trimEnd() + "…";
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
  let rawName;
  try {
    rawName = game?.name;
  } catch {
    rawName = null; // hostile getter wala game object
  }
  const slug = sanitizeThumbnailName(rawName, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  const kind = sizeOption === "square" ? "square" : "share";
  return `${slug || "kheluma-game"}-${kind}.png`;
}
// Hostile theme/tile id ('__proto__') par rang string jaancho, warna fallback.
const FALLBACK_THEME = Object.freeze({
  id: "gali", labelHi: "गली", labelEn: "Lane",
  sky: "#aee7ff", far: "#9fc7e8", near: "#7fb2dd", sun: "#fff3b0", ground: "#8a5a33",
});
function safeTheme(game) {
  let raw;
  try {
    raw = themeFor(game);
  } catch {
    raw = null;
  }
  const theme = { ...FALLBACK_THEME };
  if (raw && typeof raw === "object") {
    for (const key of ["sky", "far", "near", "sun", "ground"]) {
      if (typeof raw[key] === "string" && raw[key]) theme[key] = raw[key];
    }
    // Theme naam tabhi lo jab asal label ho — hostile id
    // ('__proto__'/'constructor') par themeFor label nahi deta,
    // isliye card par fallback 'गली' hi chhapta hai, id kabhi nahi.
    if (typeof raw.labelHi === "string" && raw.labelHi.trim() &&
        typeof raw.labelEn === "string" && raw.labelEn.trim() &&
        typeof raw.id === "string" && /^[a-z]+$/.test(raw.id)) {
      theme.id = raw.id;
      theme.labelHi = sanitizeThumbnailName(raw.labelHi, FALLBACK_THEME.labelHi);
      theme.labelEn = sanitizeThumbnailName(raw.labelEn, FALLBACK_THEME.labelEn);
    }
  }
  return theme;
}
/**
 * Card par chhapne wala chhota link text: sirf host + path
 * (jaise 'kunal650.github.io/kheluma/'). Hash payload, query,
 * userinfo aur protocol kabhi nahi; http/https ke alawa (file://
 * ka local path waghera) khaali string — card par private path
 * leak nahi hota. Vishaal URL par pehle hash se pehle ka hissa
 * cap karke parse hota hai, isliye bounded hai.
 */
export function shareCardLinkText(shareUrl) {
  if (typeof shareUrl !== "string") return "";
  const hashAt = shareUrl.indexOf("#");
  const head = (hashAt >= 0 ? shareUrl.slice(0, hashAt) : shareUrl).slice(0, 512).trim();
  let parsed;
  try {
    parsed = new URL(head);
  } catch {
    return "";
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
  const text = (parsed.host + parsed.pathname)
    .replace(HOSTILE_CHARS, "")
    .replace(/\s+/g, "");
  const chars = Array.from(text);
  return chars.length > MAX_SHARE_CARD_LINK_CHARS
    ? chars.slice(0, MAX_SHARE_CARD_LINK_CHARS - 1).join("") + "…"
    : text;
}
function tileColor(id) {
  const color = TILE_COLORS[id];
  return typeof color === "string" ? color : "#999999";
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
  // Cap pehle: isse bada URL QR mein fit nahi, encode mat ghumao.
  if (shareUrl.length > 8192) {
    return { drawn: false, reason: "too-large", payloadBytes: shareUrl.length };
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
  if (plan.landscape) {
    rect(ctx, "#f2c230", panelX, 0, Math.max(4, height * 0.008), height);
  } else {
    rect(ctx, "#f2c230", 0, panelY, width, Math.max(4, height * 0.008));
  }
  const x = Math.round(panelX + (plan.panelW - qrPx) / 2);
  const y = plan.landscape
    ? Math.round((height - (qrPx + 12 + labelFontPx)) / 2)
    : panelY + 14;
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
 * Card ki neeche wali patti par game ka naam, 'नज़ारा: <theme>' +
 * chhota link text (host/path, shareCardLinkText) aur credit chhapta
 * hai — theme ke rang preview mein pehle se aate the, naam Task 153
 * mein judaa. Returns { width, height, name, theme: {id,labelHi,
 * labelEn}, linkText, tilesDrawn, entitiesDrawn, qr } jahan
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
  const theme = safeTheme(game);
  const square = height >= width;
  const qrPlan = planThumbnailQr(opts?.shareUrl, width, height);
  const contentW = qrPlan.drawn && qrPlan.landscape ? width - qrPlan.panelW : width;
  const contentH = qrPlan.drawn && !qrPlan.landscape ? height - qrPlan.panelH : height;
  const bandH = Math.round(contentH * (square ? 0.27 : 0.24));
  const previewH = contentH - bandH;
  rect(ctx, theme.sky, 0, 0, width, height);
  circle(ctx, theme.sun, contentW - contentW * 0.09, previewH * 0.16, Math.min(contentW, height) * 0.045);
  const base = previewH * 0.94;
  for (let i = 0; i < 6; i++) {
    const bw = contentW / 5;
    const bh = previewH * (0.18 + ((i * 37) % 3) * 0.07);
    rect(ctx, i % 2 ? theme.near : theme.far, i * bw - bw * 0.2, base - bh, bw * 0.85, bh);
  }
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
  drawLayer(layers.solid, tileColor, 0);
  drawLayer(layers.foreground, tileColor, ts * 0.22);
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
  // Task 153: theme naam + chhota link text ek line mein. Link na ho
  // (ya file:// jaisa private path ho) to sirf theme line banti hai.
  const linkText = shareCardLinkText(opts?.shareUrl);
  const metaLine = `${THUMBNAIL_THEME_LABEL}: ${theme.labelHi}` +
    (linkText ? ` • ${linkText}` : "");
  const metaFontPx = Math.max(
    12,
    Math.min(
      square ? 20 : 22,
      Math.floor((contentW - 24) / (Array.from(metaLine).length * 0.52))
    )
  );
  ctx.fillStyle = "#fff8ec";
  ctx.font = `700 ${fontPx}px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, contentW / 2, previewH + bandH * 0.3);
  ctx.fillStyle = "#f2c230";
  ctx.font = `600 ${metaFontPx}px ${FONT_STACK}`;
  ctx.fillText(metaLine, contentW / 2, previewH + bandH * 0.58);
  ctx.fillStyle = "#d9c7a7";
  ctx.font = `400 ${creditFontPx}px ${FONT_STACK}`;
  ctx.fillText(THUMBNAIL_CREDIT, contentW / 2, previewH + bandH * 0.83);
  const qr = qrPlan.drawn
    ? drawThumbnailQr(ctx, qrPlan, width, height)
    : qrPlan;
  return {
    width, height, name,
    theme: { id: theme.id, labelHi: theme.labelHi, labelEn: theme.labelEn },
    linkText, tilesDrawn, entitiesDrawn, qr,
  };
}
/**
 * Browser helper: thumbnail card PNG dataURL + QR status, taaki caller
 * user ko bata sake ki QR card par aaya ya nahi (aur nahi to kyun).
 * Saath mein { name, theme, linkText, filename } bhi milta hai
 * (Task 153) taaki editor preview caption + download naam bina
 * dobara hisaab kiye dikha sake. Canvas na mile (Node, purana
 * browser) ya kuch bhi fail ho to dataUrl null aur
 * qr { drawn: false, reason: "no-canvas" } — kabhi throw nahi.
 * opts: drawThumbnail wale + { createCanvas?: () => canvas }
 * (test / OffscreenCanvas injectable).
 */
export function thumbnailCard(game, opts = {}) {
  let meta;
  try {
    const theme = safeTheme(game);
    meta = {
      name: sanitizeThumbnailName(opts?.title ?? game?.name),
      theme: { id: theme.id, labelHi: theme.labelHi, labelEn: theme.labelEn },
      linkText: shareCardLinkText(opts?.shareUrl),
      filename: thumbnailFilename(game, opts?.size),
    };
  } catch {
    meta = {
      name: FALLBACK_THUMBNAIL_NAME,
      theme: { id: FALLBACK_THEME.id, labelHi: FALLBACK_THEME.labelHi, labelEn: FALLBACK_THEME.labelEn },
      linkText: "",
      filename: "kheluma-game-share.png",
    };
  }
  const noCanvas = { ...meta, dataUrl: null, qr: { drawn: false, reason: "no-canvas" } };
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
    const drawn = drawThumbnail(ctx, game, opts);
    return {
      ...meta,
      name: drawn.name,
      theme: drawn.theme,
      linkText: drawn.linkText,
      dataUrl:
        typeof canvas.toDataURL === "function"
          ? canvas.toDataURL("image/png")
          : null,
      qr: drawn.qr,
    };
  } catch {
    return noCanvas;
  }
}
/** Sirf PNG dataURL chahiye to ye (thumbnailCard ka chhota roop). */
export function thumbnailDataUrl(game, opts = {}) {
  return thumbnailCard(game, opts).dataUrl;
}
