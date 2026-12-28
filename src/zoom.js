// Kheluma editor zoom + playtest toggle. Pure module, no DOM/deps;
// coordinator (app.js) buttons/pinch/drag wire karta hai, yahan
// sirf maths hai. Kyun: 360px phone par 32-tile level matlab tile
// ~11px, tap mushkil; zoom 3x par ~34px (tileScreenSize, test mein
// naapa). Real phone par UNTESTED hai.
// Model: {scale:1..3, panX, panY} — pan visible window ka top-left
// WORLD pixels mein (renderer camera jaisa: camera={x:panX,y:panY}).
// cx=(wx-panX)*scale, wx=panX+cx/scale; view world-size
// viewW/scale x viewH/scale (zoomViewport). Renderer: setTransform
// (scale,0,0,scale,0,0) + drawGame(viewport, camera=zoomCamera),
// frame ke baad transform reset.
// Saare function PURE: naya state, input mutate nahi.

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

/** Clamp a scale into [ZOOM_MIN, ZOOM_MAX]; NaN/non-number -> ZOOM_MIN.
 * Task 221: Infinity -> ZOOM_MAX, -Infinity -> ZOOM_MIN (pehle dono
 * ZOOM_MIN the, isliye bahut bada pinch ratio overflow hokar zoom
 * max ki jagah min par gira deta tha). */
export function clampScale(scale) {
  if (typeof scale !== 'number' || Number.isNaN(scale)) return ZOOM_MIN;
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

/** Scale badlo (clamp 1..3), center screen par wahi rakho.
 * center canvas-internal px mein; na do to view ka beech, woh bhi
 * na ho to pan waisa hi. bounds do to pan clamp. NaN scale par
 * current scale rehta hai. */
export function setScale(zoom, scale, center = null, bounds = null) {
  const z = sanitize(zoom);
  // Task 221: Infinity scale clamp hokar ZOOM_MAX (upar dekho);
  // NaN/non-number par hi current scale rehta hai.
  const next = typeof scale === 'number' && !Number.isNaN(scale)
    ? clampScale(scale) : z.scale;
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

/** Client point -> world pixels. point {x,y}|{clientX,clientY},
 * rect canvas bounding rect, view CANVAS-internal size
 * (canvas.width/height — level size nahi: renderer canvas par
 * draw karta hai, level stretch nahi karta; galat size par drag
 * dikhai dene wale tile se alag tile rangta tha). Galat input par
 * null, crash nahi. */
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

/** Client point ke neeche wala tile {x,y}. Level ke bahar ke
 * tile bhi waise hi milte hain (paintTile bounds check karta hai);
 * galat rect/view/point par null. */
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
 * Task 221 kinare: ungliyan exactly mili hon to currentDistance 0,
 * ratio 0 (applyPinch use ZOOM_MIN par clamp karega — pehle ratio 0
 * hostile maana jaata tha aur zoom gesture-shuru par snap-back ho
 * jaata tha); currentDistance Infinity ho to ratio Infinity (max
 * clamp), startDistance Infinity aur current finite ho to ratio 0
 * (min clamp); dono Infinity hon to 1 (kuch pata nahi).
 */
export function pinchRatio(startDistance, currentDistance) {
  if (typeof startDistance !== 'number' || Number.isNaN(startDistance)
      || startDistance <= 0) return 1;
  if (typeof currentDistance !== 'number' || Number.isNaN(currentDistance)
      || currentDistance < 0) return 1;
  if (startDistance === Infinity) return currentDistance === Infinity ? 1 : 0;
  return currentDistance / startDistance;
}

/** Pinch lagao: scale = startScale x ratio (clamp 1..3), center
 * (canvas px) sthir. Coordinator startScale+startDistance yaad
 * rakhe, har move par applyPinch bulaye. Task 221: ratio 0 = ungliyan
 * mili, ZOOM_MIN; ratio Infinity / overflow product = ZOOM_MAX;
 * NaN/negative/non-number ratio par hi koi badlav nahi. */
export function applyPinch(zoom, startScale, ratio, center = null, bounds = null) {
  const base = Number.isFinite(startScale) ? startScale : sanitize(zoom).scale;
  const r = typeof ratio === 'number' && !Number.isNaN(ratio) && ratio >= 0
    ? ratio : 1;
  return setScale(zoom, base * r, center, bounds);
}

/** Ek tile screen (CSS px) par kitni badi: 360px/32 tile par 1x
 * = 11.25px, 3x = 33.75px. Galat input par 0. */
export function tileScreenSize(canvasCssWidth, tilesAcross, scale = 1) {
  if (!Number.isFinite(canvasCssWidth) || canvasCssWidth <= 0) return 0;
  if (!Number.isFinite(tilesAcross) || tilesAcross <= 0) return 0;
  return (canvasCssWidth / tilesAcross) * clampScale(scale);
}

// Playtest one-tap toggle (edit <-> play): ek button, edit mein
// "▶ खेलकर देखो", play mein "✏️ वापस बनाओ". Touch controls sirf
// play mein (shouldShowTouch) — edit mein jagah bache, galti se
// khel shuru na ho.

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

/** Button label jo tap karne se HOGA uske hisaab se. state
 * {mode} ya mode string; galat lang -> Hindi. */
export function playtestLabel(stateOrMode, lang = 'hi') {
  const labels = PLAYTEST_LABELS[lang] || PLAYTEST_LABELS.hi;
  return modeOf(stateOrMode) === 'edit' ? labels.play : labels.edit;
}

/** Touch controls sirf play mode mein dikhao. */
export function shouldShowTouch(stateOrMode) {
  return modeOf(stateOrMode) === 'play';
}
