import { panByScreen } from './zoom.js';
import { triTable } from './strings.js'; // Task 171: tri rows
export const PAN_LABELS = triTable({
  toggle: ["✋ घुमाओ", "✋ Pan", "✋ Ghumao"],
  hintOn: ["✋ घुमाना चालू — एक उँगली से खिसकाओ, रंग नहीं लगेगा", "✋ Panning on — drag with one finger to move the view, nothing will paint", "✋ Ghumana chalu — ek ungli se khiskao, rang nahi lagega"],
  hintOff: ["✏️ बनाना चालू — एक उँगली से रंग लगेगा", "✏️ Editing on — drag with one finger to paint", "✏️ Banana chalu — ek ungli se rang lagega"],
});
export function panLabel(lang, key) {
  return (PAN_LABELS[lang] || PAN_LABELS.hi)[key] ?? PAN_LABELS.hi[key] ?? '';
}
function normalizeOn(state) {
  if (state === true) return true;
  if (typeof state === 'string') return state === 'pan' || state === 'on';
  if (state && typeof state === 'object') {
    if (typeof state.on === 'boolean') return state.on;
    if (typeof state.enabled === 'boolean') return state.enabled;
    if (typeof state.mode === 'string') return state.mode === 'pan';
  }
  return false;
}
export function createPanMode(init = false) {
  return { on: normalizeOn(init) };
}
export function isPanMode(state) {
  return normalizeOn(state);
}
export function togglePanMode(state) {
  return { on: !normalizeOn(state) };
}
export function setPanMode(state, on) {
  void state; // purana state sirf signature ki safai ke liye; naya banta hai
  return { on: on === true };
}
export function panHint(state, lang = 'hi') {
  return panLabel(lang, isPanMode(state) ? 'hintOn' : 'hintOff');
}
export function panBy(zoom, dxScreenPx, dyScreenPx, bounds = null) {
  return panByScreen(zoom, dxScreenPx, dyScreenPx, bounds);
}
export function pointerAction(panState, pointerCount) {
  if (!Number.isInteger(pointerCount) || pointerCount <= 0) return 'ignore';
  if (pointerCount >= 2) return 'pinch';
  return isPanMode(panState) ? 'pan' : 'paint';
}
export function shouldPaint(panState, pointerCount) {
  return pointerAction(panState, pointerCount) === 'paint';
}
export function shouldPan(panState, pointerCount) {
  return pointerAction(panState, pointerCount) === 'pan';
}