// Kheluma erase-entity — Wave 7 Task 84 (NOVICE-AUDIT F10 fix, pure logic).
// मिटाओ (erase) tool touch se entity bhi hataye: phone par rakhi hui चीज़
// (sikka/dushman/board) hatane ka touch raasta nahi tha, sirf keyboard
// Shift+E tha. Ye module sirf FAISLA karta hai ki ek erase-tap par kya
// hatega — game ko mutate NAHI karta, DOM chhuta nahi. Coordinator
// (app.js) faisle ko editor.js ke maujooda functions se lagu karega:
//   removed:'entity' -> removeEntityAt(editor, x, y)   (undo snapshot banta hai)
//   removed:'tile'   -> eraseTile(editor, layer, x, y) (maujooda kaam, undo ke saath)
//   removed:null     -> kuch mat karo; blocked ho to ERASE_LABELS wali wajah dikhao
// Mutate yahan isliye nahi karte: editor.js mein har mutation se pehle
// recordUndo() snapshot leta hai, aur wo private hai. Yahan seedha
// game.entities badal dene se undo toot jaata. Faisla pure rakhne se
// undo/autosave ka maujooda raasta bilkul waisa hi rehta hai.

/**
 * Jin entity types ki aakhri copy hatana roka jaata hai.
 * Wajah: schema.js ko exactly ek 'start' chahiye (START_COUNT error) aur
 * validator bina 'goal' ke NO_GOAL deta hai — novice galti se spawn/manzil
 * mita de to game toot jaata hai, aur use pata bhi nahi chalta kyun.
 * Start ghumana erase se hota bhi nahi: placeEntity naya start rakhte hi
 * purana khud hata deta hai. Goal ghumana ho to pehle nayi manzil rakho,
 * phir purani hatao (tab wo aakhri nahi rehti, hat jaayegi).
 * Extra copy (import/hostile game mein 2 start ya 2 goal) hat sakti hai —
 * wahi START_COUNT theek karne ka raasta hai.
 */
export const PROTECTED_ENTITY_TYPES = Object.freeze(['start', 'goal']);

/** Erase-tap ke baad status mein dikhane wali lines, teeno bhashaon mein. */
export const ERASE_LABELS = Object.freeze({
  hi: Object.freeze({
    entityRemoved: 'चीज़ हट गई — वापस लाना हो तो ↩ वापस दबाओ।',
    tileErased: 'टाइल मिट गई।',
    nothing: 'यहाँ मिटाने को कुछ नहीं है।',
    startBlocked: 'शुरुआत नहीं हटा सकते — खेल यहीं से शुरू होता है। शुरुआत बदलनी हो तो नई जगह पर शुरुआत रखो, पुरानी अपने-आप हट जाएगी।',
    goalBlocked: 'आख़िरी मंज़िल नहीं हटा सकते — बिना मंज़िल खेल पूरा नहीं होगा। पहले नई मंज़िल रखो, फिर इसे हटा सकोगे।',
  }),
  en: Object.freeze({
    entityRemoved: 'Thing removed — tap ↩ Undo to bring it back.',
    tileErased: 'Tile erased.',
    nothing: 'There is nothing to erase here.',
    startBlocked: 'You cannot erase the start — the game begins there. To move it, place a start somewhere new and the old one goes away by itself.',
    goalBlocked: 'You cannot erase the last goal — without a goal the game cannot be finished. Place a new goal first, then you can erase this one.',
  }),
  hinglish: Object.freeze({
    entityRemoved: 'Cheez hat gayi — wapas lana ho to ↩ Wapas dabao.',
    tileErased: 'Tile mit gayi.',
    nothing: 'Yahan mitaane ko kuch nahi hai.',
    startBlocked: 'Shuruaat nahi hata sakte — khel yahin se shuru hota hai. Shuruaat badalni ho to nayi jagah par shuruaat rakho, purani apne-aap hat jayegi.',
    goalBlocked: 'Aakhri manzil nahi hata sakte — bina manzil khel poora nahi hoga. Pehle nayi manzil rakho, phir ise hata sakoge.',
  }),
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

/**
 * Tile (tx, ty) par entity, ya null.
 * Ek tile par kai entity hon to SABSE UPAR wali milti hai — entities array
 * mein sabse baad mein rakhi gayi (editor.js entityAt/removeEntityAt ka
 * yahi niyam hai, isliye jo dikhta hai wahi pehle hatega).
 * Return hamesha copy hai; game mutate nahi hota. Hostile input
 * (null game, entities array nahi, NaN/float coords, kachra entries)
 * par throw nahi, null milta hai.
 */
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
 * Ek erase-tap ka faisla. Game mutate NAHI hota (upar wajah dekho).
 *
 * Niyam: pehle entity, entity na ho to tile.
 *   { removed: 'entity', entity }              — upar wali entity hatao
 *   { removed: 'tile' }                        — entity nahi hai; tile
 *     mitana editor ka maujooda kaam hai, coordinator eraseTile chalaye.
 *     (Tile pehle se khaali ho to eraseTile khud no-op hai — layer yahan
 *     pata nahi, isliye 'tile' ka matlab hai "tile wala raasta lo".)
 *   { removed: null, blocked: true, entity, reason: 'last-start'|'last-goal' }
 *     — aakhri start/goal hai, kuch mat hatao, wajah dikhao. Neeche dabi
 *     entity ya tile par bhi nahi girte: spawn ke neeche ki zameen mitana
 *     ya chhupi cheez hatana novice ko aur confuse karega.
 *   { removed: null }                          — hostile/bad input.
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
