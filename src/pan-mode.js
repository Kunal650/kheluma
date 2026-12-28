// Kheluma editor one-finger pan mode — Wave 7, Task 88.
// Pure module: no DOM, browser + Node compatible. Coordinator (app.js)
// button + pointer wiring karega; ye file sirf state + decision + maths
// delegation hai.
//
// Kyun (docs/NOVICE-AUDIT.md F3 caveat): Wave 6 zoom mein pan sirf
// do-ungli pinch se hota hai; ek ungli drag paint karta hai. Zoom karke
// level ke dusre hisse tak jaane ke liye pinch-pan har kisi ko samajh
// nahi aata. Isliye ek saaf toggle: "✋ घुमाओ" ON = ek ungli drag se
// view khiskega, paint NAHI hoga. OFF (default) = purana behaviour,
// ek ungli paint/erase/fill/entity jo tool chuna hai wahi karega.
//
// Pan maths yahan DUPLICATE nahi hai: panBy() seedha zoom.js ke
// panByScreen() ko deta hai (screen delta ulta + scale se bhaag, taaki
// content ungli ke saath chale, aur bounds diye to clampPan lagta hai).

import { panByScreen } from './zoom.js';

export const PAN_LABELS = {
  hi: {
    toggle: '✋ घुमाओ',
    hintOn: '✋ घुमाना चालू — एक उँगली से खिसकाओ, रंग नहीं लगेगा',
    hintOff: '✏️ बनाना चालू — एक उँगली से रंग लगेगा',
  },
  en: {
    toggle: '✋ Pan',
    hintOn: '✋ Panning on — drag with one finger to move the view, nothing will paint',
    hintOff: '✏️ Editing on — drag with one finger to paint',
  },
  hinglish: {
    toggle: '✋ Ghumao',
    hintOn: '✋ Ghumana chalu — ek ungli se khiskao, rang nahi lagega',
    hintOff: '✏️ Banana chalu — ek ungli se rang lagega',
  },
};

/**
 * Label for a pan UI key ('toggle' | 'hintOn' | 'hintOff');
 * unknown lang/key falls back to Hindi (zoomLabel jaisa hi pattern).
 */
export function panLabel(lang, key) {
  return (PAN_LABELS[lang] || PAN_LABELS.hi)[key] ?? PAN_LABELS.hi[key] ?? '';
}

// State shape: { on: boolean }. Hostile/ purane shape bhi surakshit
// padhe jaate hain (boolean, 'pan'/'on' string, {enabled}, {mode:'pan'})
// taaki galat state par paint chup-chaap band na ho jaaye — jo saaf
// ON nahi hai, wo OFF hai (paint hi default hai).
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

/**
 * Ek ungli drag se pan karo: naya zoom state return hota hai.
 *
 * dxScreenPx/dyScreenPx = drag delta CANVAS-INTERNAL pixels mein
 * (zoom.js ke panByScreen jaisa hi). Coordinator client (CSS) delta ko
 * pehle canvas px mein badle, jaise pinch code karta hai:
 *   dxCanvas = ((ev.clientX - last.x) / rect.width) * canvas.width
 *
 * Direction: content ungli ke saath chalta hai — ungli daayein ghisiti
 * to view baayein khiskta hai (panX ghat-ta hai), aur delta scale se
 * bhaag hota hai (3x zoom par wahi drag world mein 1/3 khiskata hai).
 * Ye sab zoom.js ka panByScreen karta hai; bounds
 * ({levelW, levelH, viewW, viewH}) diye to wahi ka clampPan kinaron
 * par rokta hai — scale 1 par (poora level dikh raha hai) pan 0 par
 * pin rehta hai, view level se bahar nahi bhaagta.
 *
 * Hostile input safe hai (zoom.js sanitise karta hai): galat zoom ->
 * default zoom, NaN/Infinity delta -> 0, scale 1..3 clamp.
 */
export function panBy(zoom, dxScreenPx, dyScreenPx, bounds = null) {
  return panByScreen(zoom, dxScreenPx, dyScreenPx, bounds);
}

/**
 * Pointer decision helper — coordinator pointerdown/move par ye poochhe:
 *   pointerCount >= 2        -> 'pinch'  (purana do-ungli zoom+pan,
 *                                         pan mode on ho ya off)
 *   1 ungli + pan mode ON    -> 'pan'    (view khiskao, paint NAHI)
 *   1 ungli + pan mode OFF   -> 'paint'  (purana behaviour: chuna hua
 *                                         tool — paint/erase/fill/entity)
 *   0 / galat count          -> 'ignore'
 * Count saaf integer hona chahiye; 1.5, '1', NaN, negative -> 'ignore'
 * (galat ginati par galti se paint/pan nahi hoga).
 */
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
