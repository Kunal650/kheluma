// Kheluma erase-entity: मिटाओ tool touch se entity bhi hataye
// (pehle sirf keyboard Shift+E tha). Ye module sirf FAISLA karta
// hai ki erase-tap par kya hatega — game mutate NAHI karta, DOM
// nahi chhuta. Coordinator faisla editor.js functions se lagaye:
// entity -> removeEntityAt (undo banta hai), tile -> eraseTile,
// null -> kuch nahi (blocked ho to ERASE_LABELS wajah dikhao).
// Mutate yahan isliye nahi: editor har mutation se pehle private
// recordUndo() leta hai; seedha entities badalne se undo toot-ta.
// Faisla pure rakhne se undo/autosave rasta waisa hi rehta hai.

import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Jin types ki aakhri copy hatana roka jaata hai: schema ko
 * exactly ek 'start' chahiye, validator bina 'goal' NO_GOAL deta
 * hai — galti se spawn/manzil mite to game toot jaata hai bina
 * wajah pata chale. Start ghumana placeEntity se hota hai (naya
 * start purana khud hatata hai); goal pehle nayi rakho, phir
 * purani hatao. Extra copy hat sakti hai (START_COUNT theek karne
 * ka rasta wahi hai). */
export const PROTECTED_ENTITY_TYPES = Object.freeze(['start', 'goal']);

/** Erase-tap ke baad status mein dikhane wali lines, teeno bhashaon mein. */
export const ERASE_LABELS = triTable({
  entityRemoved: ["चीज़ हट गई — वापस लाना हो तो ↩ वापस दबाओ।", "Thing removed — tap ↩ Undo to bring it back.", "Cheez hat gayi — wapas lana ho to ↩ Wapas dabao."],
  tileErased: ["टाइल मिट गई।", "Tile erased.", "Tile mit gayi."],
  nothing: ["यहाँ मिटाने को कुछ नहीं है।", "There is nothing to erase here.", "Yahan mitaane ko kuch nahi hai."],
  startBlocked: ["शुरुआत नहीं हटा सकते — खेल यहीं से शुरू होता है। शुरुआत बदलनी हो तो नई जगह पर शुरुआत रखो, पुरानी अपने-आप हट जाएगी।", "You cannot erase the start — the game begins there. To move it, place a start somewhere new and the old one goes away by itself.", "Shuruaat nahi hata sakte — khel yahin se shuru hota hai. Shuruaat badalni ho to nayi jagah par shuruaat rakho, purani apne-aap hat jayegi."],
  goalBlocked: ["आख़िरी मंज़िल नहीं हटा सकते — बिना मंज़िल खेल पूरा नहीं होगा। पहले नई मंज़िल रखो, फिर इसे हटा सकोगे।", "You cannot erase the last goal — without a goal the game cannot be finished. Place a new goal first, then you can erase this one.", "Aakhri manzil nahi hata sakte — bina manzil khel poora nahi hoga. Pehle nayi manzil rakho, phir ise hata sakoge."],
});

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// Coordinates tile coords hain: sirf non-negative integer chalega.
// Float/NaN/string ko floor karke andaza nahi lagate — galat tile ki
// entity hatne se achha hai kuch na hate (editor.js inBounds bhi yahi karta hai).
function validTileCoord(tx, ty) {
  return Number.isInteger(tx) && Number.isInteger(ty) && tx >= 0 && ty >= 0;
}

function entitiesOf(game) {
  return isPlainObject(game) && Array.isArray(game.entities) ? game.entities : null;
}

function deepCopy(value) {
  try {
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  } catch {
    return isPlainObject(value) ? { ...value } : value;
  }
}

/** Tile (tx,ty) par entity ya null: kai hon to sabse upar wali
 * (array mein sabse baad wali — jo dikhta hai wahi pehle hatega).
 * Return copy hai, game mutate nahi. Hostile input par null. */
export function entityAt(game, tx, ty) {
  const entities = entitiesOf(game);
  if (!entities || !validTileCoord(tx, ty)) return null;
  for (let i = entities.length - 1; i >= 0; i -= 1) {
    const e = entities[i];
    if (isPlainObject(e) && e.x === tx && e.y === ty) return deepCopy(e);
  }
  return null;
}

/**
 * Entity hatana roka jaayega ya nahi, aur kyun.
 * Return: 'last-start' | 'last-goal' | null (null = hat sakti hai).
 * Sirf tab rokte hain jab ye us type ki AAKHRI copy ho.
 */
export function protectedReason(game, entity) {
  const entities = entitiesOf(game);
  if (!entities || !isPlainObject(entity)) return null;
  if (!PROTECTED_ENTITY_TYPES.includes(entity.type)) return null;
  let count = 0;
  for (const e of entities) {
    if (isPlainObject(e) && e.type === entity.type) count += 1;
  }
  return count <= 1 ? `last-${entity.type}` : null;
}

/**
 * Ek erase-tap ka faisla (game mutate NAHI hota). Niyam: pehle
 * entity, na ho to tile.
 * {removed:'entity',entity} upar wali hatao; {removed:'tile'}
 * tile wala rasta lo (khaali tile par eraseTile khud no-op);
 * {removed:null,blocked:true,entity,reason} aakhri start/goal —
 * kuch mat hatao, wajah dikhao, neeche dabi entity/tile par bhi
 * nahi girte; {removed:null} hostile/bad input.
 */
export function eraseAt(game, tx, ty) {
  if (!entitiesOf(game) || !validTileCoord(tx, ty)) return { removed: null };
  const entity = entityAt(game, tx, ty);
  if (!entity) return { removed: 'tile' };
  const reason = protectedReason(game, entity);
  if (reason) return { removed: null, blocked: true, entity, reason };
  return { removed: 'entity', entity };
}

/**
 * eraseAt() ke result ke liye status line, chuni bhasha mein
 * ('hi' default; ajnabee lang par bhi hi). Coordinator chahe to
 * ERASE_LABELS seedha bhi use kar sakta hai.
 */
export function eraseLabel(result, lang) {
  const labels = ERASE_LABELS[lang] ?? ERASE_LABELS.hi;
  if (!isPlainObject(result)) return labels.nothing;
  if (result.removed === 'entity') return labels.entityRemoved;
  if (result.removed === 'tile') return labels.tileErased;
  if (result.reason === 'last-start') return labels.startBlocked;
  if (result.reason === 'last-goal') return labels.goalBlocked;
  return labels.nothing;
}
