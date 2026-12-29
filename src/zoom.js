// Kheluma editor zoom + playtest toggle. Pure modul
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 1.5;
export const ZOOM_LABELS = triTable({
  zoomIn: ["बड़ा करो", "Zoom in", "Bada karo"],
  zoomOut: ["छोटा करो", "Zoom out", "Chhota karo"],
  reset: ["पूरा दिखाओ", "Show all", "Poora dikhao"],
});
export function zoomLabel(lang, key) {
  return (ZOOM_LABELS[lang] || ZOOM_LABELS.hi)[key] ?? ZOOM_LABELS.hi[key] ?? '';
}
function finite(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}
export function clampScale(scale) {
  if (typeof scale !== 'number' || Number.isNaN(scale)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}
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
function applyBounds(zoom, bounds) {
  if (!bounds || typeof bounds !== 'object') return zoom;
  const { levelW, levelH, viewW, viewH } = bounds;
  if (![levelW, levelH, viewW, viewH].every((v) => Number.isFinite(v) && v > 0)) return zoom;
  return clampPan(zoom, levelW, levelH, viewW, viewH);
}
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
export function visibleWorldSize(zoom, viewW, viewH) {
  const { scale } = sanitize(zoom);
  return { w: finite(viewW, 0) / scale, h: finite(viewH, 0) / scale };
}
export function zoomCamera(zoom) {
  const z = sanitize(zoom);
  return { x: z.panX, y: z.panY };
}
export function zoomViewport(zoom, viewW, viewH) {
  return visibleWorldSize(zoom, viewW, viewH);
}
export function setScale(zoom, scale, center = null, bounds = null) {
  const z = sanitize(zoom);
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
    const wx = panX + cx / z.scale;
    const wy = panY + cy / z.scale;
    panX = wx - cx / next;
    panY = wy - cy / next;
  }
  return applyBounds({ scale: next, panX, panY }, bounds);
}
export function zoomIn(zoom, center = null, bounds = null) {
  const z = sanitize(zoom);
  return setScale(z, z.scale * ZOOM_STEP, center, bounds);
}
export function zoomOut(zoom, center = null, bounds = null) {
  const z = sanitize(zoom);
  return setScale(z, z.scale / ZOOM_STEP, center, bounds);
}
export function resetZoom() {
  return createZoom();
}
export function panBy(zoom, dx, dy, bounds = null) {
  const z = sanitize(zoom);
  return applyBounds({
    scale: z.scale,
    panX: z.panX + finite(dx, 0),
    panY: z.panY + finite(dy, 0),
  }, bounds);
}
export function panByScreen(zoom, dxScreen, dyScreen, bounds = null) {
  const z = sanitize(zoom);
  return panBy(z, -finite(dxScreen, 0) / z.scale, -finite(dyScreen, 0) / z.scale, bounds);
}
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
export function screenToWorld(zoom, point, rect, view) {
  const p = pointXY(point);
  const lv = normalizeView(view);
  if (!p || !lv || !validRect(rect)) return null;
  const z = sanitize(zoom);
  const cx = ((p.x - rect.left) / rect.width) * lv.w;
  const cy = ((p.y - rect.top) / rect.height) * lv.h;
  return { x: z.panX + cx / z.scale, y: z.panY + cy / z.scale };
}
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
export function tileAtScreen(zoom, point, rect, view, tileSize = 32) {
  const w = screenToWorld(zoom, point, rect, view);
  if (!w) return null;
  const ts = Number.isFinite(tileSize) && tileSize > 0 ? tileSize : 32;
  return { x: Math.floor(w.x / ts), y: Math.floor(w.y / ts) };
}
export function pinchDistance(p1, p2) {
  const a = pointXY(p1);
  const b = pointXY(p2);
  if (!a || !b) return 0;
  return Math.hypot(b.x - a.x, b.y - a.y);
}
export function pinchCenter(p1, p2) {
  const a = pointXY(p1);
  const b = pointXY(p2);
  if (!a || !b) return null;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
export function pinchRatio(startDistance, currentDistance) {
  if (typeof startDistance !== 'number' || Number.isNaN(startDistance)
      || startDistance <= 0) return 1;
  if (typeof currentDistance !== 'number' || Number.isNaN(currentDistance)
      || currentDistance < 0) return 1;
  if (startDistance === Infinity) return currentDistance === Infinity ? 1 : 0;
  return currentDistance / startDistance;
}
export function applyPinch(zoom, startScale, ratio, center = null, bounds = null) {
  const base = Number.isFinite(startScale) ? startScale : sanitize(zoom).scale;
  const r = typeof ratio === 'number' && !Number.isNaN(ratio) && ratio >= 0
    ? ratio : 1;
  return setScale(zoom, base * r, center, bounds);
}
export function tileScreenSize(canvasCssWidth, tilesAcross, scale = 1) {
  if (!Number.isFinite(canvasCssWidth) || canvasCssWidth <= 0) return 0;
  if (!Number.isFinite(tilesAcross) || tilesAcross <= 0) return 0;
  return (canvasCssWidth / tilesAcross) * clampScale(scale);
}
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
export function createPlaytestState(mode = 'edit') {
  return { mode: normalizeMode(mode) };
}
export function nextPlaytestMode(mode) {
  return normalizeMode(mode) === 'edit' ? 'play' : 'edit';
}
export function togglePlaytest(state) {
  return { mode: nextPlaytestMode(modeOf(state)) };
}
export function isPlayMode(stateOrMode) {
  return modeOf(stateOrMode) === 'play';
}
export function isEditMode(stateOrMode) {
  return modeOf(stateOrMode) === 'edit';
}
export function playtestLabel(stateOrMode, lang = 'hi') {
  const labels = PLAYTEST_LABELS[lang] || PLAYTEST_LABELS.hi;
  return modeOf(stateOrMode) === 'edit' ? labels.play : labels.edit;
}
export function shouldShowTouch(stateOrMode) {
  return modeOf(stateOrMode) === 'play';
}