// Entity-palette visibility: pure logic, toggling app.js ki.

import { tri } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Toolbar order, index.html jaisa. */
export const TOOL_IDS = Object.freeze(['paint', 'erase', 'fill', 'entity']);

/** The only tool that shows the entity palette. */
export const ENTITY_TOOL = 'entity';

/** Palette element id in index.html (coordinator wiring convenience). */
export const PALETTE_ELEMENT_ID = 'palette';

export const PALETTE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

/** Tool labels per lang (strings.js se, drift nahi). */
export const TOOL_LABELS = Object.freeze({
  paint: tri('रंगो', 'Paint', 'Rango'),
  erase: tri('मिटाओ', 'Erase', 'Mitao'),
  fill: tri('भरो', 'Fill', 'Bharo'),
  entity: tri('चीज़ रखो', 'Place', 'Cheez rakho'),
});

// Task 267: hint usi bhasha ka asal button-naam leta hai.
export const PALETTE_HINTS = Object.freeze({
  hidden: tri('चीज़ रखने के लिए चीज़ रखो दबाओ', 'To place a thing, tap Place', 'Cheez rakhne ke liye Cheez rakho dabao'),
  visible: tri('चीज़ चुनो, फिर गेम पर टैप करो', 'Pick a thing, then tap the game', 'Cheez chuno, phir game par tap karo'),
});

const KNOWN_TOOLS = new Set(TOOL_IDS);

/** Unknown/missing lang falls back to Hindi (Hindi-first UI). */
export function normalizePaletteLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/** Tool value known id mein normalise, ya null. */
export function normalizeTool(tool) {
  if (typeof tool !== 'string') return null;
  const id = tool.trim().toLowerCase();
  return KNOWN_TOOLS.has(id) ? id : null;
}

/** True when `tool` is one of the four real toolbar tools. */
export function isKnownTool(tool) {
  return normalizeTool(tool) !== null;
}

/** Palette dikhe? Sirf 'entity' par true; kharab par false. */
export function shouldShowPalette(tool) {
  return normalizeTool(tool) === ENTITY_TOOL;
}

/** Poora faisla: paletteVisibility(tool,lang). */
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

/** Toolbar tools display order + labels ke saath. */
export function toolOrder(lang = 'hi') {
  const l = normalizePaletteLang(lang);
  return TOOL_IDS.map((id) => ({
    id,
    label: TOOL_LABELS[id][l],
    labels: { ...TOOL_LABELS[id] },
    showsPalette: id === ENTITY_TOOL,
  }));
}
