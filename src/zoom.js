// Kheluma editor zoom + playtest toggle — Wave 6, Tasks 72 + 78.
// Pure module: no DOM, no dependencies, browser + Node compatible.
// Coordinator (app.js) wires buttons / pinch / drag; this file only maths.
//
// Why (docs/NOVICE-AUDIT.md F3): canvas 1024x448, edit camera fixed at
// {x:0,y:0}, poora level ek saath. 360px phone par 32-tile chauda level
// matlab ek tile karib 11px — sahi jagah tap karna mushkil. Zoom 3x par
// wahi tile karib 34px ki ho jaati hai (tileScreenSize se naapa gaya hai,
// test mein). Real phone par ye abhi UNTESTED hai.
//
// Model:
//   zoom state = { scale, panX, panY }
//   - scale: 1..3. 1 = poora level view mein (aaj ka behaviour).
//   - panX/panY: visible window ka top-left, WORLD pixels mein
//     (level pixel space: tile (tx,ty) ka top-left = tx*tileSize).
//     Ye renderer ke camera {x,y} jaisa hi hai: camera = {x:panX,y:panY}.
//   - Canvas-internal pixel (cx,cy) <-> world (wx,wy):
//       cx = (wx - panX) * scale      wx = panX + cx / scale
//     View ka world-size = viewW/scale x viewH/scale (zoomViewport).
//     Renderer wiring: ctx.setTransform(scale,0,0,scale,0,0) karke
//     drawGame ko viewport=zoomViewport(zoom,canvas.width,canvas.height)
//     aur opts.camera=zoomCamera(zoom) do; frame ke baad transform reset.
//
// Saare function PURE hain: naya state object return karte hain, input
// mutate nahi karte. Coordinator: `zoom = zoomIn(zoom, center, bounds)`.

import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3;
/** Button step: 1 -> 1.5 -> 2.25 -> 3 (clamp). */
export const ZOOM_STEP = 1.5;

export const ZOOM_LABELS = triTable({
  zoomIn: ["बड़ा करो", "Zoom in", "Bada karo"],
  zoomOut: ["छोटा करो", "Zoom out", "Chhota karo"],
  reset: ["पूरा दिखाओ", "Show all", "Poora dikhao"],
});

/** Label for a zoom button; unknown lang/key falls back to Hindi. */
export function zoomLabel(lang, key) {
  return (ZOOM_LABELS[lang] || ZOOM_LABELS.hi)[key] ?? ZOOM_LABELS.hi[key] ?? '';
}

function finite(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

/** Clamp a scale into [ZOOM_MIN, ZOOM_MAX]; NaN/non-number -> ZOOM_MIN. */
export function clampScale(scale) {
  if (!Number.isFinite(scale)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}

/**
 * New zoom state. Default { scale:1, panX:0, panY:0 } (poora level).
 * Optional init is sanitised: scale clamped 1..3, pan NaN -> 0.
 */
export function createZoom(init = {}) {
  const z = init && typeof init === 'object' ? init : {};
  return {
    scale: clampScale(z.scale === undefined ? 1 : z.scale),
    panX: finite(z.panX, 0),
    panY: finite(z.panY, 0),
  };
}

function sanitize(zoom) {
  return createZoom(zoom && typeof zoom === 'object' ? zoom : {});
}

// bounds = { levelW, levelH, viewW, viewH } (sab pixels; view = canvas
// internal size). Valid ho tabhi clamp lagta hai.
function applyBounds(zoom, bounds) {
  if (!bounds || typeof bounds !== 'object') return zoom;
  const { levelW, levelH, viewW, viewH } = bounds;
  if (![levelW, levelH, viewW, viewH].every((v) => Number.isFinite(v) && v > 0)) return zoom;
  return clampPan(zoom, levelW, levelH, viewW, viewH);
}

/**
 * Pan ko level ke andar rakho: panX in [0, levelW - viewW/scale].
 * Jab visible window level se bada/barabar ho (scale 1, view = level),
 * pan 0 par pin ho jaata hai — level screen se bahar nahi bhaagta.
 */
export function clampPan(zoom, levelW, levelH, viewW, viewH) {
  const z = sanitize(zoom);
  const maxX = Math.max(0, finite(levelW, 0) - finite(viewW, 0) / z.scale);
  const maxY = Math.max(0, finite(levelH, 0) - finite(viewH, 0) / z.scale);
  return {
    scale: z.scale,
    panX: Math.min(Math.max(z.panX, 0), maxX),
    panY: Math.min(Math.max(z.panY, 0), maxY),
  };
}

/** Visible window ka world-size (pixels): { w: viewW/scale, h: viewH/scale }. */
export function visibleWorldSize(zoom, viewW, viewH) {
  const { scale } = sanitize(zoom);
  return { w: finite(viewW, 0) / scale, h: finite(viewH, 0) / scale };
}

/** Renderer camera for this zoom: { x: panX, y: panY } (world px). */
export function zoomCamera(zoom) {
  const z = sanitize(zoom);
  return { x: z.panX, y: z.panY };
}

/** Renderer viewport for this zoom (ctx ko scale se transform karke). */
export function zoomViewport(zoom, viewW, viewH) {
  return visibleWorldSize(zoom, viewW, viewH);
}

/**
 * Scale badlo (clamp 1..3), center point ko screen par wahi rakho.
 * center = {x,y} canvas-internal pixels mein (CSS rect se convert karke
 * do, ya pinch midpoint ko pehle canvas px mein badlo). center na do to
 * bounds.viewW/viewH ka beech liya jaata hai; wo bhi na ho to pan waisa
 * hi rehta hai (top-left ke around zoom). bounds do to pan clamp bhi hota hai.
 * NaN scale -> current scale hi rehta hai.
 */
export function setScale(zoom, scale, center = null, bounds = null) {
  const z = sanitize(zoom);
  const next = Number.isFinite(scale) ? clampScale(scale) : z.scale;
  let cx = center && Number.isFinite(center.x) ? center.x : null;
  let cy = center && Number.isFinite(center.y) ? center.y : null;
  if ((cx === null || cy === null) && bounds
      && Number.isFinite(bounds.viewW) && Number.isFinite(bounds.viewH)) {
    if (cx === null) cx = bounds.viewW / 2;
    if (cy === null) cy = bounds.viewH / 2;
  }
  let { panX, panY } = z;
  if (cx !== null && cy !== null && next !== z.scale) {
    // Center ke neeche wala world point dono scale par wahi rahe.
    const wx = panX + cx / z.scale;
    const wy = panY + cy / z.scale;
    panX = wx - cx / next;
    panY = wy - cy / next;
  }
  return applyBounds({ scale: next, panX, panY }, bounds);
}

/** Ek button-step bada karo (x1.5, clamp 3). center/bounds setScale jaise. */
export function zoomIn(zoom, center = null, bounds = null) {
  const z = sanitize(zoom);
  return setScale(z, z.scale * ZOOM_STEP, center, bounds);
}

/** Ek button-step chhota karo (/1.5, clamp 1). center/bounds setScale jaise. */
export function zoomOut(zoom, center = null, bounds = null) {
  const z = sanitize(zoom);
  return setScale(z, z.scale / ZOOM_STEP, center, bounds);
}

/** Poora level phir se: { scale:1, panX:0, panY:0 }. */
export function resetZoom() {
  return createZoom();
}

/**
 * Pan ko world pixels mein khiskao (dx,dy judte hain). bounds do to clamp.
 * Drag ke liye panByScreen zyada sahi hai (ungli ke saath content chale).
 */
export function panBy(zoom, dx, dy, bounds = null) {
  const z = sanitize(zoom);
  return applyBounds({
    scale: z.scale,
    panX: z.panX + finite(dx, 0),
    panY: z.panY + finite(dy, 0),
  }, bounds);
}

/**
 * Ungli/mouse drag (canvas-internal px) se pan: content ungli ke saath
 * chalta hai, isliye pan ulta khiskta hai aur scale se bhaag hota hai.
 * Coordinator pointermove par (ev.movementX jaisa delta, rect se scale
 * karke canvas px mein) ye bulaye.
 */
export function panByScreen(zoom, dxScreen, dyScreen, bounds = null) {
  const z = sanitize(zoom);
  return panBy(z, -finite(dxScreen, 0) / z.scale, -finite(dyScreen, 0) / z.scale, bounds);
}

// View (canvas-internal) pixel size kai shape mein aa sakta hai; sab
// ko {w,h} banao: {w,h} | {levelW,levelH} | {width,height,tileSize?}.
function normalizeView(view) {
  if (!view || typeof view !== 'object') return null;
  let w = view.w ?? view.levelW;
  let h = view.h ?? view.levelH;
  if (!Number.isFinite(w) || !Number.isFinite(h)) {
    const ts = Number.isFinite(view.tileSize) && view.tileSize > 0 ? view.tileSize : 32;
    if (Number.isFinite(view.width) && Number.isFinite(view.height)) {
      w = view.width * ts;
      h = view.height * ts;
    }
  }
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  return { w, h };
}

function validRect(rect) {
  return rect && Number.isFinite(rect.left) && Number.isFinite(rect.top)
    && Number.isFinite(rect.width) && Number.isFinite(rect.height)
    && rect.width > 0 && rect.height > 0;
}

function pointXY(p) {
  if (!p || typeof p !== 'object') return null;
  const x = Number.isFinite(p.x) ? p.x : p.clientX;
  const y = Number.isFinite(p.y) ? p.y : p.clientY;
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/**
 * Client (screen) point -> world pixels.
 * point = {x,y} ya {clientX,clientY}; rect = canvas.getBoundingClientRect();
 * view = CANVAS-internal pixel size ({w,h} = canvas.width/height).
 * Wave 29 Task 208: pehle yahan level pixel size jaata tha — bada
 * (48x16) / chhota (20x12) level par drag dikhai dene wale tile se
 * alag tile rangta tha, kyunki renderer canvas par draw karta hai,
 * level ko canvas par stretch nahi karta. Galat rect/view/point par
 * null — coordinator tap ignore kare, crash nahi.
 */
export function screenToWorld(zoom, point, rect, view) {
  const p = pointXY(point);
  const lv = normalizeView(view);
  if (!p || !lv || !validRect(rect)) return null;
  const z = sanitize(zoom);
  const cx = ((p.x - rect.left) / rect.width) * lv.w;
  const cy = ((p.y - rect.top) / rect.height) * lv.h;
  return { x: z.panX + cx / z.scale, y: z.panY + cy / z.scale };
}

/** World pixels -> client (screen) point {x,y}. screenToWorld ka ulta. */
export function worldToScreen(zoom, world, rect, view) {
  const p = pointXY(world);
  const lv = normalizeView(view);
  if (!p || !lv || !validRect(rect)) return null;
  const z = sanitize(zoom);
  const cx = (p.x - z.panX) * z.scale;
  const cy = (p.y - z.panY) * z.scale;
  return {
    x: rect.left + (cx / lv.w) * rect.width,
    y: rect.top + (cy / lv.h) * rect.height,
  };
}

/**
 * Client point ke neeche wala tile {x,y} (tile coords, floor).
 * app.js ke canvasTile ka zoom-aware badal. Level ke bahar ke tile bhi
 * waise hi return hote hain (editor paintTile khud bounds check karta
 * hai); galat rect/view/point par null.
 */
export function tileAtScreen(zoom, point, rect, view, tileSize = 32) {
  const w = screenToWorld(zoom, point, rect, view);
  if (!w) return null;
  const ts = Number.isFinite(tileSize) && tileSize > 0 ? tileSize : 32;
  return { x: Math.floor(w.x / ts), y: Math.floor(w.y / ts) };
}

/** Do touch point ke beech ki doori (px). Point {x,y} ya {clientX,clientY}. */
export function pinchDistance(p1, p2) {
  const a = pointXY(p1);
  const b = pointXY(p2);
  if (!a || !b) return 0;
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Do touch point ka beech (pinch center), ya galat point par null. */
export function pinchCenter(p1, p2) {
  const a = pointXY(p1);
  const b = pointXY(p2);
  if (!a || !b) return null;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * Pinch ratio = currentDistance / startDistance.
 * Ungliyan phailao to >1 (zoom in), sikodo to <1 (zoom out).
 * startDistance 0/galat ho to 1 (koi badlav nahi — divide-by-zero nahi).
 */
export function pinchRatio(startDistance, currentDistance) {
  if (!Number.isFinite(startDistance) || startDistance <= 0) return 1;
  if (!Number.isFinite(currentDistance) || currentDistance < 0) return 1;
  return currentDistance / startDistance;
}

/**
 * Pinch gesture lagao: nayi scale = gesture-shuru wali scale x ratio
 * (clamp 1..3), center (canvas-internal px) screen par sthir.
 * Coordinator gesture shuru par startScale + startDistance yaad rakhe,
 * har move par applyPinch(zoom, startScale, pinchRatio(start, now), center, bounds).
 */
export function applyPinch(zoom, startScale, ratio, center = null, bounds = null) {
  const base = Number.isFinite(startScale) ? startScale : sanitize(zoom).scale;
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  return setScale(zoom, base * r, center, bounds);
}

/**
 * Ek tile screen (CSS px) par kitni badi dikhegi:
 *   tileScreenSize(canvasCssWidth, tilesAcross, scale)
 * 360px phone, 32 tile: 1x par 11.25px (audit F3 ki ~11px wali dikkat),
 * 3x par 33.75px — ungli se tap karne layak. Galat input par 0.
 */
export function tileScreenSize(canvasCssWidth, tilesAcross, scale = 1) {
  if (!Number.isFinite(canvasCssWidth) || canvasCssWidth <= 0) return 0;
  if (!Number.isFinite(tilesAcross) || tilesAcross <= 0) return 0;
  return (canvasCssWidth / tilesAcross) * clampScale(scale);
}

// ---------------------------------------------------------------------------
// Task 78: playtest one-tap toggle (edit <-> play).
// Ek hi button: edit mein "▶ खेलकर देखो", play mein "✏️ वापस बनाओ".
// Touch controls sirf play mein dikhen (shouldShowTouch) taaki edit mein
// canvas ke neeche jagah bache aur galti se khel na shuru ho.
// ---------------------------------------------------------------------------

export const PLAYTEST_LABELS = triTable({
  play: ["▶ खेलकर देखो", "▶ Try playing", "▶ Khelkar dekho"],
  edit: ["✏️ वापस बनाओ", "✏️ Back to editing", "✏️ Wapas banao"],
});

function normalizeMode(mode) {
  return mode === 'play' ? 'play' : 'edit';
}

function modeOf(stateOrMode) {
  if (typeof stateOrMode === 'string') return normalizeMode(stateOrMode);
  if (stateOrMode && typeof stateOrMode === 'object') return normalizeMode(stateOrMode.mode);
  return 'edit';
}

/** Playtest state banao; default 'edit'. Galat mode -> 'edit'. */
export function createPlaytestState(mode = 'edit') {
  return { mode: normalizeMode(mode) };
}

/** Agla mode ek tap mein: 'edit' -> 'play', 'play' -> 'edit'. */
export function nextPlaytestMode(mode) {
  return normalizeMode(mode) === 'edit' ? 'play' : 'edit';
}

/**
 * One-tap toggle: state {mode} lo, naya state {mode} do (input mutate
 * nahi hota). edit -> play -> edit, har tap par ulta.
 */
export function togglePlaytest(state) {
  return { mode: nextPlaytestMode(modeOf(state)) };
}

export function isPlayMode(stateOrMode) {
  return modeOf(stateOrMode) === 'play';
}

export function isEditMode(stateOrMode) {
  return modeOf(stateOrMode) === 'edit';
}

/**
 * Button ka label current mode ke hisaab se (jo tap karne se HOGA):
 * edit mein '▶ खेलकर देखो', play mein '✏️ वापस बनाओ'.
 * state {mode} ya mode string; lang hi/en/hinglish, galat lang -> Hindi.
 */
export function playtestLabel(stateOrMode, lang = 'hi') {
  const labels = PLAYTEST_LABELS[lang] || PLAYTEST_LABELS.hi;
  return modeOf(stateOrMode) === 'edit' ? labels.play : labels.edit;
}

/** Touch controls sirf play mode mein dikhao. */
export function shouldShowTouch(stateOrMode) {
  return modeOf(stateOrMode) === 'play';
}
