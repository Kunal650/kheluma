import { tri } from './strings.js'; // Task 171: tri rows
export const TOOL_IDS = Object.freeze(['paint', 'erase', 'fill', 'entity']);
export const ENTITY_TOOL = 'entity';
export const PALETTE_ELEMENT_ID = 'palette';
export const PALETTE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);
export const TOOL_LABELS = Object.freeze({
  paint: tri('रंगो', 'Paint', 'Rango'),
  erase: tri('मिटाओ', 'Erase', 'Mitao'),
  fill: tri('भरो', 'Fill', 'Bharo'),
  entity: tri('चीज़ रखो', 'Place', 'Cheez rakho'),
});
export const PALETTE_HINTS = Object.freeze({
  hidden: tri('चीज़ रखने के लिए चीज़ रखो दबाओ', 'To place a thing, tap Place', 'Cheez rakhne ke liye Cheez rakho dabao'),
  visible: tri('चीज़ चुनो, फिर गेम पर टैप करो', 'Pick a thing, then tap the game', 'Cheez chuno, phir game par tap karo'),
});
const KNOWN_TOOLS = new Set(TOOL_IDS);
export function normalizePaletteLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}
export function normalizeTool(tool) {
  if (typeof tool !== 'string') return null;
  const id = tool.trim().toLowerCase();
  return KNOWN_TOOLS.has(id) ? id : null;
}
export function isKnownTool(tool) {
  return normalizeTool(tool) !== null;
}
export function shouldShowPalette(tool) {
  return normalizeTool(tool) === ENTITY_TOOL;
}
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
export function toolOrder(lang = 'hi') {
  const l = normalizePaletteLang(lang);
  return TOOL_IDS.map((id) => ({
    id,
    label: TOOL_LABELS[id][l],
    labels: { ...TOOL_LABELS[id] },
    showsPalette: id === ENTITY_TOOL,
  }));
}