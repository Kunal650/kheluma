// Kheluma — Canvas renderer (Wave 1, Tasks 4+6).
// Vanilla JS ES module, no dependencies, offline.
// Draws a Game JSON v1 map + sim state with viewport culling and a
// parallax background layer. Only a small, fake-ctx-friendly subset of
// the Canvas2D API is used: fillRect, beginPath, arc, fill, moveTo,
// lineTo, closePath, save, restore, translate, fillStyle assignment
// (font/fillText are guarded and currently unused — shapes, not labels).

export const TILE_COLORS = {
  0: "rgba(0,0,0,0)", // empty
  1: "#8a5a33", // solid — mitti (earth brown)
  2: "#c98f4e", // one-way platform — halki lakdi (light wood)
  3: "#5da85d", // variant — hara (grass green)
  4: "#7d8590", // variant — patthar (stone grey)
  5: "#b5654d", // variant — eent (brick)
  6: "#4e7fa8", // variant — neela (blue)
  7: "#d9b44a", // variant — sunehra (golden)
  8: "#8e6bbf", // variant — baingani (purple)
  9: "#4fb3a9", // variant — firozi (teal)
};

// Muted silhouettes for the parallax background layer.
const BG_TILE_COLORS = {
  1: "#9fc7e8",
  2: "#b7d6ee",
  3: "#a8d8b9",
  4: "#b9c4ce",
  5: "#d8b3a6",
  6: "#a9c6de",
  7: "#e8d9a8",
  8: "#c9bde0",
  9: "#aedcd6",
};

const SKY_COLOR = "#aee7ff";
const PARALLAX_FACTOR = 0.5;

// Wave 9 Task 101: 4 original background themes (settings.theme).
// Pure shapes/colours drawn in code — no external art. Default gali
// keeps the original sky so old games look unchanged.
// Task 171 shell shrink: theme(labelHi, labelEn, sky, far, near, sun, ground).
const theme = (labelHi, labelEn, sky, far, near, sun, ground) =>
  ({ labelHi, labelEn, sky, far, near, sun, ground });
export const THEMES = {
  gali: theme("गली", "Lane", "#aee7ff", "#9fc7e8", "#7fb2dd", "#fff3b0", "#8a5a33"),
  haveli: theme("हवेली", "Haveli", "#f6d9a8", "#d9a05b", "#b57a3e", "#ffdf8a", "#7a4a2a"),
  mela: theme("मेला", "Fair", "#2b2a5e", "#4a478a", "#6b5ca5", "#f5f0d8", "#5a4632"),
  pahad: theme("पहाड़", "Mountains", "#cdeffd", "#8fb8d8", "#5d8a6a", "#fff3b0", "#6a7a5a"),
};
export function themeFor(game) {
  const id = game && game.settings && game.settings.theme;
  return THEMES[id] ? { id, ...THEMES[id] } : { id: "gali", ...THEMES.gali };
}

// Deterministic theme silhouettes at parallax offset. Shapes only.
function drawThemeBackdrop(ctx, theme, vw, vh, bgOffset) {
  const base = vh * 0.82;
  const shift = ((bgOffset.x % 240) + 240) % 240;
  if (theme.id === "pahad") {
    for (let i = -1; i < vw / 240 + 1; i++) {
      const x = i * 240 - shift;
      triangle(ctx, theme.far, x, base, x + 120, base - 190, x + 240, base);
      triangle(ctx, "#ffffff", x + 96, base - 152, x + 120, base - 190, x + 144, base - 152);
      triangle(ctx, theme.near, x + 60, base, x + 170, base - 110, x + 280, base);
    }
  } else if (theme.id === "haveli") {
    for (let i = -1; i < vw / 240 + 1; i++) {
      const x = i * 240 - shift;
      rect(ctx, theme.far, x + 20, base - 150, 200, 150);
      rect(ctx, theme.near, x + 90, base - 210, 60, 60);
      circle(ctx, theme.near, x + 120, base - 210, 34);
      for (let w = 0; w < 4; w++) rect(ctx, "#ffe9a8", x + 45 + w * 45, base - 120, 18, 34);
      rect(ctx, theme.near, x + 100, base - 70, 40, 70);
    }
  } else if (theme.id === "mela") {
    // Ferris wheel + tents + string lights (night fair).
    const cx = vw * 0.78 - (shift % 60), cy = vh * 0.34, r = Math.min(90, vh * 0.24);
    ctx.strokeStyle = theme.near; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); if (ctx.stroke) ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (bgOffset.x % 360) * 0.002;
      circle(ctx, ["#ffd166", "#ef476f", "#06d6a0", "#118ab2"][i % 4],
        cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7);
    }
    triangle(ctx, theme.near, cx - 30, base, cx, cy, cx + 30, base);
    for (let i = -1; i < vw / 200 + 1; i++) {
      const x = i * 200 - shift;
      triangle(ctx, theme.far, x, base, x + 70, base - 90, x + 140, base);
      triangle(ctx, "#ef476f", x + 58, base - 74, x + 70, base - 90, x + 82, base - 74);
    }
    for (let i = 0; i < 24; i++) {
      circle(ctx, ["#ffd166", "#ef476f", "#06d6a0"][i % 3],
        (i * 67 - shift * 2 % 67 + vw) % vw, 26 + (i % 3) * 14, 3);
    }
  } else {
    // gali: rooftops + water tanks + wires
    for (let i = -1; i < vw / 200 + 1; i++) {
      const x = i * 200 - shift;
      rect(ctx, theme.far, x, base - 110, 90, 110);
      rect(ctx, theme.near, x + 95, base - 150, 80, 150);
      rect(ctx, theme.near, x + 120, base - 172, 30, 22);
      for (let w = 0; w < 3; w++) rect(ctx, "#fff3b0", x + 14 + w * 26, base - 88, 14, 18);
      for (let w = 0; w < 2; w++) rect(ctx, "#fff3b0", x + 110 + w * 30, base - 124, 14, 18);
    }
  }
}

/** Clamp devicePixelRatio for canvas backing-store sizing: 1..max. */
export function capDpr(dpr, max = 2) {
  const hi = Number.isFinite(max) && max >= 1 ? max : 2;
  if (!Number.isFinite(dpr) || dpr < 1) return 1;
  return Math.min(Math.max(dpr, 1), hi);
}

/** Parallax scroll offset for a camera at a given factor (0.5 = half speed). */
export function parallaxOffset(camera, factor = PARALLAX_FACTOR) {
  const f = Number.isFinite(factor) ? factor : PARALLAX_FACTOR;
  return { x: (camera?.x || 0) * f, y: (camera?.y || 0) * f };
}

// Sim player is in pixels ({x,y,w,h} with w/h like 24/28). Tolerate a
// tile-unit player (w/h <= 2 tiles) by scaling, so either sim convention
// renders in the right place.
function playerPixels(player, tileSize) {
  const p = player || {};
  const w = Number.isFinite(p.w) && p.w > 0 ? p.w : 24;
  const h = Number.isFinite(p.h) && p.h > 0 ? p.h : 28;
  const scale = w <= 2 && h <= 2 ? tileSize : 1;
  return {
    x: (p.x || 0) * scale,
    y: (p.y || 0) * scale,
    w: w * scale,
    h: h * scale,
    facing: p.facing === "left" || p.facing === -1 ? -1 : 1,
  };
}

/**
 * Camera top-left (pixels), centred on the player and clamped to the map.
 * A map smaller than the viewport pins the camera to 0 (never negative).
 */
export function cameraFor(player, viewport, game) {
  const tileSize = game?.tileSize || 32;
  const p = playerPixels(player, tileSize);
  const vw = viewport?.w || 0;
  const vh = viewport?.h || 0;
  const mapW = (game?.width || 0) * tileSize;
  const mapH = (game?.height || 0) * tileSize;
  const clamp = (v, max) => Math.min(Math.max(v, 0), Math.max(0, max));
  return {
    x: clamp(p.x + p.w / 2 - vw / 2, mapW - vw),
    y: clamp(p.y + p.h / 2 - vh / 2, mapH - vh),
  };
}

/**
 * Inclusive-exclusive tile range visible for a camera + viewport,
 * clamped to the map. Only tiles in this range are ever drawn.
 */
export function visibleTileRange(camera, viewport, tileSize, game) {
  const ts = tileSize || game?.tileSize || 32;
  const w = game?.width || 0;
  const h = game?.height || 0;
  const cx = camera?.x || 0;
  const cy = camera?.y || 0;
  const clampX = (v) => Math.min(Math.max(v, 0), w);
  const clampY = (v) => Math.min(Math.max(v, 0), h);
  const x0 = clampX(Math.floor(cx / ts));
  const y0 = clampY(Math.floor(cy / ts));
  return {
    x0,
    y0,
    x1: Math.max(x0, clampX(Math.ceil((cx + (viewport?.w || 0)) / ts))),
    y1: Math.max(y0, clampY(Math.ceil((cy + (viewport?.h || 0)) / ts))),
  };
}

// Total non-empty tiles per layer array, cached so tilesCulled stats do
// not need a full-map scan every frame. Keyed by array identity + length;
// an editor that mutates tiles in place should pass opts.freshStats or a
// new game object for exact stats (drawing itself is always exact).
const nonEmptyCache = new WeakMap();
function nonEmptyCount(layer, fresh) {
  if (!Array.isArray(layer)) return 0;
  const cached = nonEmptyCache.get(layer);
  if (!fresh && cached && cached.length === layer.length) return cached.count;
  let count = 0;
  for (let i = 0; i < layer.length; i++) if (layer[i]) count++;
  nonEmptyCache.set(layer, { length: layer.length, count });
  return count;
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

// Rounded-rect path from moveTo/lineTo/arc only (no ctx.roundRect needed).
function roundedRect(ctx, color, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arc(x + w - rad, y + rad, rad, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arc(x + w - rad, y + h - rad, rad, 0, Math.PI / 2);
  ctx.lineTo(x + rad, y + h);
  ctx.arc(x + rad, y + h - rad, rad, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + rad);
  ctx.arc(x + rad, y + rad, rad, Math.PI, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();
}

function drawTile(ctx, id, x, y, ts, background) {
  if (background) {
    rect(ctx, BG_TILE_COLORS[id] || "#bcd9ef", x, y, ts, ts);
    return;
  }
  const color = TILE_COLORS[id] || "#999999";
  if (id === 2) {
    // One-way: a thin slab you can jump up through.
    rect(ctx, color, x, y, ts, Math.max(6, ts / 4));
    rect(ctx, "#8a5a33", x + 2, y + Math.max(6, ts / 4), 4, 6);
    rect(ctx, "#8a5a33", x + ts - 6, y + Math.max(6, ts / 4), 4, 6);
    return;
  }
  rect(ctx, color, x, y, ts, ts);
  // Top highlight strip + inner detail so variants read as blocks.
  rect(ctx, "rgba(255,255,255,0.28)", x, y, ts, Math.max(3, ts / 8));
  rect(ctx, "rgba(0,0,0,0.16)", x + ts / 4, y + ts / 2, ts / 2, Math.max(3, ts / 8));
}

// Original vector icons per entity type. (x, y) is the tile's top-left in
// screen pixels, ts the tile size. No emoji, no external art.
function drawEntity(ctx, entity, x, y, ts) {
  const cx = x + ts / 2;
  switch (entity.type) {
    case "coin":
      circle(ctx, "#f2c230", cx, y + ts / 2, ts * 0.32);
      circle(ctx, "#ffe27a", cx, y + ts / 2, ts * 0.2);
      break;
    case "key":
      circle(ctx, "#e8a020", x + ts * 0.36, y + ts * 0.4, ts * 0.18);
      circle(ctx, "#aee7ff", x + ts * 0.36, y + ts * 0.4, ts * 0.08);
      rect(ctx, "#e8a020", x + ts * 0.48, y + ts * 0.52, ts * 0.36, ts * 0.12);
      rect(ctx, "#e8a020", x + ts * 0.68, y + ts * 0.64, ts * 0.1, ts * 0.16);
      break;
    case "door":
      rect(ctx, "#6b4423", x + ts * 0.18, y - ts * 0.5, ts * 0.64, ts * 1.5);
      rect(ctx, "#8a5a33", x + ts * 0.26, y - ts * 0.42, ts * 0.48, ts * 1.34);
      circle(ctx, "#f2c230", x + ts * 0.68, y + ts * 0.3, ts * 0.07);
      break;
    case "checkpoint":
      rect(ctx, "#5a4632", cx - 2, y - ts * 0.4, 4, ts * 1.4);
      triangle(ctx, "#2e9e5b", cx + 2, y - ts * 0.4, cx + ts * 0.42, y - ts * 0.22, cx + 2, y - ts * 0.04);
      break;
    case "goal":
      rect(ctx, "#5a4632", cx - 2, y - ts * 0.9, 4, ts * 1.9);
      triangle(ctx, "#e0483e", cx + 2, y - ts * 0.9, cx + ts * 0.55, y - ts * 0.66, cx + 2, y - ts * 0.42);
      circle(ctx, "#f2c230", cx, y - ts * 0.95, ts * 0.09);
      break;
    case "hazard":
      for (let i = 0; i < 3; i++) {
        const sx = x + (i * ts) / 3;
        triangle(ctx, "#c7ccd1", sx, y + ts, sx + ts / 6, y + ts * 0.35, sx + ts / 3, y + ts);
      }
      rect(ctx, "#7d8590", x, y + ts * 0.92, ts, ts * 0.08);
      break;
    case "enemy": {
      const variant = entity.props?.variant;
      if (variant === "flyer") {
        // Udne wala: body + flapping wings (deterministic by position).
        triangle(ctx, "#4e7fa8", cx - ts * 0.1, y + ts * 0.4, x - ts * 0.25, y + ts * 0.05, cx - ts * 0.05, y + ts * 0.62);
        triangle(ctx, "#4e7fa8", cx + ts * 0.1, y + ts * 0.4, x + ts * 1.25, y + ts * 0.05, cx + ts * 0.05, y + ts * 0.62);
        circle(ctx, "#2c6e9e", cx, y + ts * 0.55, ts * 0.3);
        triangle(ctx, "#f2c230", cx + ts * 0.24, y + ts * 0.5, cx + ts * 0.52, y + ts * 0.6, cx + ts * 0.24, y + ts * 0.68);
        circle(ctx, "#ffffff", cx + ts * 0.1, y + ts * 0.48, ts * 0.09);
        circle(ctx, "#222222", cx + ts * 0.12, y + ts * 0.5, ts * 0.045);
        break;
      }
      if (variant === "guardian") {
        // Bada rakshak: drawn bigger than one tile, crown + angry brows.
        const gx = cx, gy = y + ts;
        circle(ctx, "#7a2e6d", gx, gy - ts * 0.72, ts * 0.62);
        rect(ctx, "#7a2e6d", gx - ts * 0.62, gy - ts * 0.72, ts * 1.24, ts * 0.72);
        triangle(ctx, "#f2c230", gx - ts * 0.4, gy - ts * 1.28, gx - ts * 0.2, gy - ts * 1.62, gx, gy - ts * 1.28);
        triangle(ctx, "#f2c230", gx, gy - ts * 1.28, gx + ts * 0.2, gy - ts * 1.62, gx + ts * 0.4, gy - ts * 1.28);
        circle(ctx, "#ffffff", gx - ts * 0.24, gy - ts * 0.82, ts * 0.13);
        circle(ctx, "#ffffff", gx + ts * 0.24, gy - ts * 0.82, ts * 0.13);
        circle(ctx, "#222222", gx - ts * 0.24, gy - ts * 0.8, ts * 0.06);
        circle(ctx, "#222222", gx + ts * 0.24, gy - ts * 0.8, ts * 0.06);
        rect(ctx, "#ffffff", gx - ts * 0.2, gy - ts * 0.34, ts * 0.4, ts * 0.1);
        break;
      }
      circle(ctx, "#9b4dca", cx, y + ts * 0.62, ts * 0.36);
      rect(ctx, "#9b4dca", x + ts * 0.14, y + ts * 0.62, ts * 0.72, ts * 0.3);
      circle(ctx, "#ffffff", cx - ts * 0.13, y + ts * 0.55, ts * 0.09);
      circle(ctx, "#ffffff", cx + ts * 0.13, y + ts * 0.55, ts * 0.09);
      circle(ctx, "#222222", cx - ts * 0.13, y + ts * 0.57, ts * 0.045);
      circle(ctx, "#222222", cx + ts * 0.13, y + ts * 0.57, ts * 0.045);
      break;
    }
    case "movingPlatform": {
      const wTiles = entity.props?.wTiles || entity.props?.width || 3;
      const w = Math.max(1, wTiles) * ts;
      rect(ctx, "#4e7fa8", x, y + ts * 0.3, w, ts * 0.34);
      rect(ctx, "#aee7ff", x, y + ts * 0.3, w, Math.max(3, ts / 10));
      for (let i = 0; i < Math.max(1, wTiles); i++) {
        circle(ctx, "#2c4a63", x + ts * (i + 0.5), y + ts * 0.47, ts * 0.06);
      }
      break;
    }
    case "signboard":
      rect(ctx, "#6b4423", cx - 3, y + ts * 0.45, 6, ts * 0.55);
      rect(ctx, "#c98f4e", x + ts * 0.08, y + ts * 0.08, ts * 0.84, ts * 0.42);
      rect(ctx, "#6b4423", x + ts * 0.2, y + ts * 0.2, ts * 0.6, 3);
      rect(ctx, "#6b4423", x + ts * 0.2, y + ts * 0.34, ts * 0.42, 3);
      break;
    case "switch":
      rect(ctx, "#5a4632", x + ts * 0.15, y + ts * 0.78, ts * 0.7, ts * 0.14);
      circle(ctx, entity.props?.active ? "#2e9e5b" : "#e0483e", cx, y + ts * 0.68, ts * 0.2);
      circle(ctx, "#ffffff", cx - ts * 0.06, y + ts * 0.6, ts * 0.06);
      break;
    case "start":
      // Edit-mode only (caller filters). Ring + arrow marker.
      circle(ctx, "#2e9e5b", cx, y + ts / 2, ts * 0.36);
      circle(ctx, "#ffffff", cx, y + ts / 2, ts * 0.26);
      triangle(ctx, "#2e9e5b", cx - ts * 0.1, y + ts * 0.32, cx + ts * 0.16, y + ts / 2, cx - ts * 0.1, y + ts * 0.68);
      break;
    default:
      rect(ctx, "#e0483e", x + ts * 0.25, y + ts * 0.25, ts / 2, ts / 2);
  }
}

function drawPlayer(ctx, simState, camera, tileSize) {
  const p = playerPixels(simState?.player, tileSize);
  const x = p.x - camera.x;
  const y = p.y - camera.y;
  const body = simState?.dead ? "#8d8d8d" : simState?.won ? "#2e9e5b" : "#e8734a";
  roundedRect(ctx, body, x, y, p.w, p.h, Math.min(8, p.w / 3));
  // Belt + feet.
  rect(ctx, "rgba(0,0,0,0.22)", x + 2, y + p.h * 0.62, p.w - 4, Math.max(3, p.h / 10));
  rect(ctx, "#5a4632", x + 1, y + p.h - 4, p.w * 0.38, 4);
  rect(ctx, "#5a4632", x + p.w * 0.6, y + p.h - 4, p.w * 0.38, 4);
  // Eye looking toward facing.
  const eyeX = x + p.w / 2 + p.facing * p.w * 0.18;
  const eyeY = y + p.h * 0.32;
  circle(ctx, "#ffffff", eyeX, eyeY, Math.max(3, p.w * 0.16));
  circle(ctx, "#222222", eyeX + p.facing * 2, eyeY, Math.max(1.5, p.w * 0.08));
}

/**
 * Draw one frame. Returns { tilesDrawn, tilesCulled, entitiesDrawn } where
 * tilesDrawn counts non-empty tiles actually drawn (all layers) and
 * tilesCulled counts non-empty tiles skipped by viewport culling, so
 * tilesDrawn + tilesCulled = total non-empty tiles in the game.
 * opts: { edit?: boolean, camera?: {x,y}, freshStats?: boolean }
 */
export function drawGame(ctx, game, simState, viewport, opts = {}) {
  const tileSize = game?.tileSize || 32;
  const vw = viewport?.w || 0;
  const vh = viewport?.h || 0;
  const camera = opts.camera || cameraFor(simState?.player, viewport, game);
  const layers = game?.layers || {};
  let tilesDrawn = 0;

  // Sky (theme) + silhouettes + sun/moon + clouds.
  const theme = themeFor(game);
  rect(ctx, theme.sky, 0, 0, vw, vh);
  const bgOffset = parallaxOffset(camera, PARALLAX_FACTOR);
  drawThemeBackdrop(ctx, theme, vw, vh, bgOffset);
  circle(ctx, theme.sun, vw - 56 - (bgOffset.x % 24), 48, theme.id === "mela" ? 16 : 22);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 4; i++) {
    const spacing = Math.max(160, vw / 3);
    const cloudX = ((i * spacing - (bgOffset.x % spacing)) % (vw + spacing) + vw + spacing) % (vw + spacing) - spacing / 2;
    const cloudY = 36 + (i % 2) * 34;
    ctx.beginPath();
    ctx.arc(cloudX, cloudY, 16, 0, Math.PI * 2);
    ctx.arc(cloudX + 18, cloudY + 3, 12, 0, Math.PI * 2);
    ctx.arc(cloudX - 18, cloudY + 4, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax background layer at half scroll speed, culled to its own range.
  const bgRange = visibleTileRange(bgOffset, viewport, tileSize, game);
  const background = layers.background;
  if (Array.isArray(background)) {
    for (let ty = bgRange.y0; ty < bgRange.y1; ty++) {
      for (let tx = bgRange.x0; tx < bgRange.x1; tx++) {
        const id = background[ty * game.width + tx];
        if (!id) continue;
        drawTile(ctx, id, tx * tileSize - bgOffset.x, ty * tileSize - bgOffset.y, tileSize, true);
        tilesDrawn++;
      }
    }
  }

  // Solid + foreground layers, culled to the visible tile range only.
  const range = visibleTileRange(camera, viewport, tileSize, game);
  for (const layerName of ["solid", "foreground"]) {
    const layer = layers[layerName];
    if (!Array.isArray(layer)) continue;
    for (let ty = range.y0; ty < range.y1; ty++) {
      for (let tx = range.x0; tx < range.x1; tx++) {
        const id = layer[ty * game.width + tx];
        if (!id) continue;
        drawTile(ctx, id, tx * tileSize - camera.x, ty * tileSize - camera.y, tileSize, false);
        tilesDrawn++;
      }
    }
  }

  // Entities (tile coords), skipping collected ones and off-screen ones.
  const collectedRaw = simState?.collected;
  const collected =
    collectedRaw instanceof Set
      ? collectedRaw
      : new Set(Array.isArray(collectedRaw) ? collectedRaw : []);
  let entitiesDrawn = 0;
  // Runtime state (Tasks 11-13): collected keys vanish, opened doors are
  // drawn ajar (skipped), dead enemies vanish, enemies/platforms draw at
  // their simulated pixel positions instead of their editor tile.
  const collectedKeys = simState?.collectedKeys instanceof Set ? simState.collectedKeys : null;
  const openedDoors = simState?.openedDoors instanceof Set ? simState.openedDoors : null;
  const runtimeById = new Map();
  for (const e of simState?.enemies || []) runtimeById.set(e.id, e);
  for (const p of simState?.platforms || []) runtimeById.set(p.id, p);
  for (const entity of game?.entities || []) {
    if (!entity || collected.has(entity.id)) continue;
    if (entity.type === "start" && !opts.edit) continue;
    if (!opts.edit && entity.type === "key" && collectedKeys?.has(entity.id)) continue;
    if (!opts.edit && entity.type === "door" && openedDoors?.has(entity.id)) continue;
    const rt = !opts.edit ? runtimeById.get(entity.id) : null;
    if (rt && entity.type === "enemy" && rt.alive === false) continue;
    const ex = (rt ? rt.x : entity.x * tileSize) - camera.x;
    const ey = (rt ? rt.y : entity.y * tileSize) - camera.y;
    const span = entity.type === "movingPlatform" ? (entity.props?.wTiles || 3) * tileSize : tileSize;
    if (ex + span < -tileSize || ex > vw + tileSize || ey + tileSize < -tileSize || ey > vh + tileSize) {
      continue;
    }
    drawEntity(ctx, entity, ex, ey, tileSize);
    entitiesDrawn++;
  }

  if (simState?.player) drawPlayer(ctx, simState, camera, tileSize);

  const totalNonEmpty =
    nonEmptyCount(layers.background, opts.freshStats) +
    nonEmptyCount(layers.solid, opts.freshStats) +
    nonEmptyCount(layers.foreground, opts.freshStats);

  return {
    tilesDrawn,
    tilesCulled: Math.max(0, totalNonEmpty - tilesDrawn),
    entitiesDrawn,
  };
}
