// Kheluma editor one-finger pan mode: pure module, no DOM;
// coordinator button + pointer wiring karta hai, yahan state +
// decision + maths delegation hai.
// Kyun: zoom mein pan sirf do-ungli pinch se hota tha, ek ungli
// paint karti hai — pinch-pan har kisi ko samajh nahi aata.
// Toggle "✋ घुमाओ" ON = ek ungli drag se view khiskega, paint
// NAHI; OFF (default) = purana behaviour, chuna tool chalega.
// Pan maths duplicate nahi: panBy() zoom.js panByScreen() ko
// deta hai (ulta delta, scale bhaag, bounds par clampPan).

import { panByScreen } from './zoom.js';
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

export const PAN_LABELS = triTable({
  toggle: ["✋ घुमाओ", "✋ Pan", "✋ Ghumao"],
  hintOn: ["✋ घुमाना चालू — एक उँगली से खिसकाओ, रंग नहीं लगेगा", "✋ Panning on — drag with one finger to move the view, nothing will paint", "✋ Ghumana chalu — ek ungli se khiskao, rang nahi lagega"],
  hintOff: ["✏️ बनाना चालू — एक उँगली से रंग लगेगा", "✏️ Editing on — drag with one finger to paint", "✏️ Banana chalu — ek ungli se rang lagega"],
});

/**
 * Label for a pan UI key ('toggle' | 'hintOn' | 'hintOff');
 * unknown lang/key falls back to Hindi (zoomLabel jaisa hi pattern).
 */
export function panLabel(lang, key) {
  return (PAN_LABELS[lang] || PAN_LABELS.hi)[key] ?? PAN_LABELS.hi[key] ?? '';
}

// State {on:boolean}. Hostile/purane shape surakshit padhe jaate
// hain; jo saaf ON nahi, woh OFF hai (paint default rahe, galat
// state par paint chup-chaap band na ho).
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

/**
 * Naya pan-mode state. Default OFF — paint hi default rahega, toggle
 * dabane par hi pan chalu hoga. Optional init (boolean/state) sanitise
 * hota hai; galat init -> OFF.
 */
export function createPanMode(init = false) {
  return { on: normalizeOn(init) };
}

/** Pan mode chalu hai kya? Galat/unknown state -> false (paint). */
export function isPanMode(state) {
  return normalizeOn(state);
}

/**
 * Toggle ek tap mein: off -> on -> off. Naya state object return hota
 * hai, input mutate nahi hota. Galat state OFF maana jaata hai, isliye
 * toggle use ON karega.
 */
export function togglePanMode(state) {
  return { on: !normalizeOn(state) };
}

/**
 * Pan mode seedha set karo (jaise tool/tile chunne par coordinator OFF
 * kar de, taaki "rang kyun nahi lag raha" wali uljhan na ho).
 * `on` sirf saaf true par ON; baaki sab OFF. Naya state, input safe.
 */
export function setPanMode(state, on) {
  void state; // purana state sirf signature ki safai ke liye; naya banta hai
  return { on: on === true };
}

/** Hint line current state ke hisaab se; galat lang -> Hindi. */
export function panHint(state, lang = 'hi') {
  return panLabel(lang, isPanMode(state) ? 'hintOn' : 'hintOff');
}

/** Ek ungli drag se pan: naya zoom state. Delta CANVAS-INTERNAL
 * px mein (coordinator client delta pehle badle:
 * dxCanvas=((clientX-last.x)/rect.width)*canvas.width).
 * Content ungli ke saath chalta hai (pan ulta, scale se bhaag) —
 * ye zoom.js panByScreen karta hai, bounds par clampPan kinare
 * rokta hai, scale 1 par pan 0 pin. Hostile input safe: galat
 * zoom default, NaN/Infinity delta 0, scale 1..3 clamp. */
export function panBy(zoom, dxScreenPx, dyScreenPx, bounds = null) {
  return panByScreen(zoom, dxScreenPx, dyScreenPx, bounds);
}

/** Pointer faisla: count>=2 'pinch' (pan mode kuch bhi ho),
 * 1 ungli + ON 'pan', 1 ungli + OFF 'paint', 0/galat 'ignore'.
 * Count saaf integer ho — 1.5/'1'/NaN/negative par 'ignore'
 * (galat ginati par galti se paint/pan nahi). */
export function pointerAction(panState, pointerCount) {
  if (!Number.isInteger(pointerCount) || pointerCount <= 0) return 'ignore';
  if (pointerCount >= 2) return 'pinch';
  return isPanMode(panState) ? 'pan' : 'paint';
}

/** Ek ungli se paint/tool chalega kya? (pan ON ya pinch par nahi) */
export function shouldPaint(panState, pointerCount) {
  return pointerAction(panState, pointerCount) === 'paint';
}

/** Ek ungli se pan chalega kya? (sirf pan ON + exactly ek ungli) */
export function shouldPan(panState, pointerCount) {
  return pointerAction(panState, pointerCount) === 'pan';
}
