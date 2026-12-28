// Kheluma entity-palette visibility: pure logic, no DOM/deps;
// toggling coordinator (app.js/index.html) karta hai.
// Palette hamesha khuli thi — pehla maker canvas se pehle ~27
// button dekh kar atak jaata tha. Ab palette sirf "चीज़ रखो"
// (entity) tool par dikhti hai; baaki tool par chhupati hai aur
// ek-line hint usi button ki taraf ishara karta hai (dead end nahi).
// Tool ids index.html [data-tool] ke asal ids hain; labels
// strings.js se exact match.

import { tri } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Toolbar order, exactly as the [data-tool] buttons appear in index.html. */
export const TOOL_IDS = Object.freeze(['paint', 'erase', 'fill', 'entity']);

/** The only tool that shows the entity palette. */
export const ENTITY_TOOL = 'entity';

/** Palette element id in index.html (coordinator wiring convenience). */
export const PALETTE_ELEMENT_ID = 'palette';

export const PALETTE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

/** Tool button labels per lang — copied from src/strings.js, do not drift. */
export const TOOL_LABELS = Object.freeze({
  paint: tri('रंगो', 'Paint', 'Rango'),
  erase: tri('मिटाओ', 'Erase', 'Mitao'),
  fill: tri('भरो', 'Fill', 'Bharo'),
  entity: tri('चीज़ रखो', 'Place', 'Cheez rakho'),
});

// Hidden hint har bhasha mein asal button text (चीज़ रखो) naam
// leta hai: toolbar labels bhasha badalne par bhi Hindi rehte
// hain, English-only "tap Place" woh button nahi dikhayega.
export const PALETTE_HINTS = Object.freeze({
  hidden: tri('चीज़ रखने के लिए चीज़ रखो दबाओ', 'To place a thing, tap चीज़ रखो (Place)', 'Cheez rakhne ke liye चीज़ रखो (Cheez rakho) dabao'),
  visible: tri('चीज़ चुनो, फिर गेम पर टैप करो', 'Pick a thing, then tap the game', 'Cheez chuno, phir game par tap karo'),
});

const KNOWN_TOOLS = new Set(TOOL_IDS);

/** Unknown/missing lang falls back to Hindi (Hindi-first UI). */
export function normalizePaletteLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/** Tool value ko known id mein normalise karo, ya null. Sirf
 * asal strings — friendly toString wale objects/arrays/numbers/
 * Symbols unknown hain (hostile state 'entity' bankar na ghuse).
 * Space/case maaf hai (' Entity ' -> 'entity'). */
export function normalizeTool(tool) {
  if (typeof tool !== 'string') return null;
  const id = tool.trim().toLowerCase();
  return KNOWN_TOOLS.has(id) ? id : null;
}

/** True when `tool` is one of the four real toolbar tools. */
export function isKnownTool(tool) {
  return normalizeTool(tool) !== null;
}

/** Palette dikhe? Sirf 'entity' par true. Unknown/hostile par
 * false jaanboojh kar: tooti state mein 11 button aur dikhana
 * clutter wapas laayega; hint "चीज़ रखो दबाओ" recovery rasta
 * hamesha screen par rakhta hai, novice atak-ta nahi. */
export function shouldShowPalette(tool) {
  return normalizeTool(tool) === ENTITY_TOOL;
}

/** Coordinator ke liye poora faisla: paletteVisibility(tool,
 * lang) -> {tool,known,visible,hidden,ariaHidden,hint,hints,
 * lang}. hint lang mein ek line, hints teeno bhasha. Hint element
 * #palette ke BAHAR rahe, warna palette chhupne se rasta bhi
 * chhup jayega. */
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
