// Kheluma entity-palette visibility — Wave 7 Task 82 (NOVICE-AUDIT F8).
// Pure logic only: no DOM access, no dependencies, browser + Node.
// Coordinator (src/app.js / index.html) owns the actual toggling.
//
// F8: the entity palette (#palette, 11 buttons) was always open under
// the toolbar, even while painting, so a first-time maker faced ~27
// buttons before the canvas and could stall on "shuru kahan se karun".
// Fix: the palette shows only for the "चीज़ रखो" (entity) tool; for
// every other tool it hides and a one-line hint points back to that
// button, so hiding never becomes a dead end.
//
// Tool ids are the REAL ones from index.html [data-tool] buttons and
// src/app.js (`let tool = 'paint'`, canvas branches paint/erase/fill/
// entity) — nothing invented here. Labels match src/strings.js exactly
// (paint/erase/fill/entity keys in hi/en/hinglish).

/** Toolbar order, exactly as the [data-tool] buttons appear in index.html. */
export const TOOL_IDS = Object.freeze(['paint', 'erase', 'fill', 'entity']);

/** The only tool that shows the entity palette. */
export const ENTITY_TOOL = 'entity';

/** Palette element id in index.html (coordinator wiring convenience). */
export const PALETTE_ELEMENT_ID = 'palette';

export const PALETTE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

/** Tool button labels per lang — copied from src/strings.js, do not drift. */
export const TOOL_LABELS = Object.freeze({
  paint: Object.freeze({ hi: 'रंगो', en: 'Paint', hinglish: 'Rango' }),
  erase: Object.freeze({ hi: 'मिटाओ', en: 'Erase', hinglish: 'Mitao' }),
  fill: Object.freeze({ hi: 'भरो', en: 'Fill', hinglish: 'Bharo' }),
  entity: Object.freeze({ hi: 'चीज़ रखो', en: 'Place', hinglish: 'Cheez rakho' }),
});

// Hints. The hidden hint names the actual button text (चीज़ रखो) in every
// language: audit F9 means toolbar labels stay Hindi even after switching
// language, so an English-only hint saying "tap Place" would point at a
// button the novice cannot find. Naming चीज़ रखो (+ translation) always
// matches what is on screen today and stays correct if F9 is fixed.
export const PALETTE_HINTS = Object.freeze({
  hidden: Object.freeze({
    hi: 'चीज़ रखने के लिए चीज़ रखो दबाओ',
    en: 'To place a thing, tap चीज़ रखो (Place)',
    hinglish: 'Cheez rakhne ke liye चीज़ रखो (Cheez rakho) dabao',
  }),
  visible: Object.freeze({
    hi: 'चीज़ चुनो, फिर कैनवस पर टैप करो',
    en: 'Pick a thing, then tap the canvas',
    hinglish: 'Cheez chuno, phir canvas par tap karo',
  }),
});

const KNOWN_TOOLS = new Set(TOOL_IDS);

/** Unknown/missing lang falls back to Hindi (Hindi-first UI). */
export function normalizePaletteLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/**
 * Normalise a tool value to a known tool id, or null.
 * Only real strings count: objects with a friendly toString, arrays,
 * numbers, booleans, Symbols, null/undefined are all unknown (hostile
 * or buggy state must never smuggle itself in as 'entity'). Surrounding
 * space and letter case are forgiven (' Entity ' -> 'entity') because
 * that can only come from a human/coordinator typo, not from app.js,
 * which always sets the exact data-tool value.
 */
export function normalizeTool(tool) {
  if (typeof tool !== 'string') return null;
  const id = tool.trim().toLowerCase();
  return KNOWN_TOOLS.has(id) ? id : null;
}

/** True when `tool` is one of the four real toolbar tools. */
export function isKnownTool(tool) {
  return normalizeTool(tool) !== null;
}

/**
 * Should the entity palette be visible for this tool?
 * True ONLY for 'entity'. paint/erase/fill -> false (that is the F8 fix).
 *
 * Unknown/null/hostile -> false, deliberately: an unknown tool means the
 * state is already broken, and showing 11 extra buttons would recreate
 * the F8 clutter without fixing anything. Hiding is safe for the novice
 * because paletteVisibility() pairs it with the hint "चीज़ रखने के लिए
 * चीज़ रखो दबाओ" — one tap on that known button sets tool='entity' and
 * the palette comes back. So the recovery path is always on screen and
 * the novice is never stuck; the palette is one named tap away.
 */
export function shouldShowPalette(tool) {
  return normalizeTool(tool) === ENTITY_TOOL;
}

/**
 * Full visibility decision for the coordinator to apply:
 *   paletteVisibility(tool, lang = 'hi')
 *   -> { tool, known, visible, hidden, ariaHidden, hint, hints, lang }
 *
 * `tool` is the normalised id (null when unknown), `hidden` mirrors the
 * element.hidden property, `ariaHidden` mirrors aria-hidden="true/false"
 * (stringify it when setting the attribute), `hint` is the one line to
 * show next to the toolbar in `lang`, and `hints` carries all three
 * languages for a language switch without recomputing. When visible the
 * hint tells the next step (pick a thing, tap canvas); when hidden it
 * points at the चीज़ रखो button. The hint element must live OUTSIDE
 * #palette, otherwise hiding the palette would hide the way back.
 */
export function paletteVisibility(tool, lang = 'hi') {
  const l = normalizePaletteLang(lang);
  const id = normalizeTool(tool);
  const visible = id === ENTITY_TOOL;
  const hints = visible ? PALETTE_HINTS.visible : PALETTE_HINTS.hidden;
  return {
    tool: id,
    known: id !== null,
    visible,
    hidden: !visible,
    ariaHidden: !visible,
    hint: hints[l],
    hints: { ...hints },
    lang: l,
  };
}

/**
 * Toolbar tools in display order with labels, for any coordinator UI
 * that needs the order/labels without re-reading index.html:
 *   toolOrder('hi') -> [{ id, label, labels:{hi,en,hinglish},
 *                         showsPalette }, ...]
 * Exactly one entry (entity) has showsPalette true.
 */
export function toolOrder(lang = 'hi') {
  const l = normalizePaletteLang(lang);
  return TOOL_IDS.map((id) => ({
    id,
    label: TOOL_LABELS[id][l],
    labels: { ...TOOL_LABELS[id] },
    showsPalette: id === ENTITY_TOOL,
  }));
}
