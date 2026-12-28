// Kheluma naya khaali game + naam badalna — Wave 7 Task 81 (NOVICE-AUDIT F6).
// Pure logic: no DOM, koi bahari dependency nahi (sirf schema ke constants,
// taaki version/tileSize kabhi schema se alag na ho). Hindi-first comments.
//
// F6 ki dikkat: strings.js mein `newGame` label tha par UI mein naya khaali
// game shuru karne ya game ka naam badalne ka raasta nahi tha — shuruaat
// hamesha demo level ya template se hoti thi, aur demo par galti se tap =
// demo badal gaya (autosave). Ye module woh logic deta hai; button/prompt
// ki wiring coordinator app.js/index.html mein karega.
//
// Sachi seema (jhootha daava nahi): ye module sirf ek ALAG naya game object
// banata hai. Purana game "मेरे गेम" (projects) mein safe rahega ya nahi,
// ye coordinator ki wiring par hai — use naya game kholne se PEHLE chalu
// game ko project ke roop mein save karna hoga. Isiliye confirm label mein
// sirf wahi likha hai jo yahan se sach hai: naya game alag banta hai.

import { SCHEMA_VERSION, TILE_SIZE, TILE, cleanGameName } from "./schema.js";
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Naam ki adhiktam lambai (schema cap 80 hai; UI ke liye 60 kaafi hai). */
export const MAX_GAME_NAME_CHARS = 60;

/** Khaali/na-diya gaya naam ho to ye Hindi default naam lagta hai. */
export const DEFAULT_GAME_NAME = "मेरा नया गेम";

/**
 * Blank level ka size: 32x14 tile = canvas (1024x448) ke barabar, taaki
 * phone par poora khaali level ek screen mein dikhe (audit F3).
 */
export const BLANK_GAME_WIDTH = 32;
export const BLANK_GAME_HEIGHT = 14;

// Entity id ki schema cap (schema.js MAX_ENTITY_ID_CHARS) jaisi hi seema
// game id par bhi rakhi hai, taaki storage/project id hamesha chhota rahe.
const MAX_GAME_ID_CHARS = 128;

// Game id ke liye control/zero-width/bidi characters hata diye jaate
// hain (id mein ZWJ/ZWNJ ki koi jagah nahi). Naam ki safai schema.js
// cleanGameName karta hai — wahan ZWJ/ZWNJ bache rehte hain, kyunki
// Hindi conjunct (क्‍ष) aur family emoji unhi se bante hain (Task 194:
// pehle naam mein ye space ban kar akshar/emoji tod dete the).
// eslint-disable-next-line no-control-regex
const INVISIBLE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/**
 * Naam saaf karo: sirf string chalegi, control/chhupe nishan hatega,
 * beech ki zyada khaali jagah ek space banegi, kinare trim honge, aur
 * naam MAX_GAME_NAME_CHARS (60) code points par grapheme-safe katega
 * (क्ष/family emoji/flag beech se nahi katega). Devanagari, Hinglish,
 * mixed script aur emoji jaise ke taise. Kuch kaam ka na bache to ""
 * lautata hai. Kabhi throw nahi karta.
 */
export function sanitizeGameName(name) {
  return cleanGameName(name, MAX_GAME_NAME_CHARS);
}

let idCounter = 0;

// Unique-ish id: samay + counter + chhota random hissa. Counter ki wajah se
// ek hi millisecond mein bane do game ki id bhi alag hogi. Test ko is par
// nirbhar nahi hona chahiye — chaaho to options.id se apni id do.
function freshGameId() {
  idCounter += 1;
  const rand = Math.floor(Math.random() * 0xffffff).toString(36);
  return `game-${Date.now().toString(36)}-${idCounter.toString(36)}-${rand}`;
}

function sanitizeGameId(id) {
  if (typeof id !== "string") return "";
  return id.replace(INVISIBLE_CHARS, "").trim().slice(0, MAX_GAME_ID_CHARS);
}

/**
 * Naya khaali, turant khela ja sakne wala platformer game banao.
 *
 * - Neeche zameen ki ek patti (solid floor row), baayein player spawn
 *   (start), daayein manzil (goal/flag) — validateGame PASS karta hai aur
 *   seedha chal kar manzil tak pahuncha ja sakta hai.
 * - `name` sanitise hota hai; khaali/galat naam par Hindi default naam
 *   (DEFAULT_GAME_NAME) lagta hai.
 * - `options.id` doge to wahi id (sanitise karke) lagegi, warna unique-ish
 *   id banti hai.
 * - Har call par bilkul fresh deep object milta hai — layers/entities kisi
 *   dusre game se shared nahi hote, ek ko badalne se dusra nahi badlega.
 * Kabhi throw nahi karta, hostile input (null, number, object…) par bhi
 * ek valid blank game lautata hai.
 */
export function createBlankGame(name, options = {}) {
  const width = BLANK_GAME_WIDTH;
  const height = BLANK_GAME_HEIGHT;
  const size = width * height;
  const floorRow = height - 1;

  const solid = new Array(size).fill(TILE.EMPTY);
  for (let x = 0; x < width; x += 1) solid[floorRow * width + x] = TILE.SOLID;

  let id = "";
  try {
    id = sanitizeGameId(options?.id);
  } catch {
    id = ""; // hostile getter wala options — id khud bana lenge
  }

  return {
    id: id || freshGameId(),
    version: SCHEMA_VERSION,
    name: sanitizeGameName(name) || DEFAULT_GAME_NAME,
    tileSize: TILE_SIZE,
    width,
    height,
    layers: {
      background: new Array(size).fill(TILE.EMPTY),
      solid,
      foreground: new Array(size).fill(TILE.EMPTY),
    },
    entities: [
      { id: "start-1", type: "start", x: 1, y: floorRow - 1 },
      { id: "goal-1", type: "goal", x: width - 2, y: floorRow - 1 },
    ],
    // 3 jaan, koi timer nahi — pehle game par samay ka dabav nahi.
    settings: { lives: 3, timeLimitSec: 0 },
    rules: [],
  };
}

function renameError(code, message, labelKey) {
  // message (English, developer ke liye) ke saath creator ko dikhane
  // wali hi/en/hinglish line bhi — NEW_GAME_LABELS se, ek hi jagah.
  return {
    code,
    message,
    messageHi: NEW_GAME_LABELS.hi[labelKey],
    messageEn: NEW_GAME_LABELS.en[labelKey],
    messageHinglish: NEW_GAME_LABELS.hinglish[labelKey],
  };
}

/**
 * Game ka naam badlo (game object par hi naya naam lag jaata hai).
 * Lautata hai { ok, name, errors }:
 * - ok=true: `name` sanitise kiya hua naya naam hai, errors khaali hai.
 * - ok=false: naam nahi badla; `name` purana naam hai (padh sakte to),
 *   errors mein { code, message, messageHi, messageEn, messageHinglish }
 *   hai — code: BAD_GAME (game object nahi), EMPTY_NAME (naam khaali/
 *   sirf-space/sirf chhupe nishan reh gaya), RENAME_FAILED (frozen/
 *   hostile game par naam likha nahi ja saka).
 * Naam sanitise + 60-char cap createBlankGame jaisa hi hai, par yahan
 * khaali naam par default NAHI lagta — khaali naam ek galti hai, taaki
 * galti se prompt khaali chhodne par purana naam chupchaap na ude.
 * Kabhi throw nahi karta (frozen object, throwing getter sab sambhala hai).
 */
export function renameGame(game, name) {
  let oldName = "";
  try {
    if (typeof game?.name === "string") oldName = game.name;
  } catch {
    oldName = "";
  }

  if (game === null || typeof game !== "object" || Array.isArray(game)) {
    return {
      ok: false,
      name: oldName,
      errors: [renameError("BAD_GAME", "game must be an object", "renameFailed")],
    };
  }

  const clean = sanitizeGameName(name);
  if (!clean) {
    return {
      ok: false,
      name: oldName,
      errors: [renameError("EMPTY_NAME", "name must not be empty", "emptyName")],
    };
  }

  try {
    game.name = clean;
    // Setter chupchaap ignore kar de to bhi sach pakdo.
    if (game.name !== clean) throw new Error("name did not stick");
  } catch {
    return {
      ok: false,
      name: oldName,
      errors: [renameError("RENAME_FAILED", "name could not be written", "renameFailed")],
    };
  }

  return { ok: true, name: clean, errors: [] };
}

/**
 * UI labels — hi / en / hinglish, teeno mein ek jaise keys.
 * confirmNewGame mein jaanboojh kar "purana game safe rahega" NAHI likha:
 * woh coordinator ki save-pehle wiring par nirbhar hai (upar ki seema
 * dekho). Yahan se jo sach hai wahi hai — naya game alag banta hai.
 * newGameButton strings.js ke `newGame` label jaisa hi rakha hai.
 */
export const NEW_GAME_LABELS = triTable({
  newGameButton: ["➕ नया गेम", "➕ New game", "➕ Naya game"],
  namePrompt: ["नए गेम का नाम लिखो", "Write a name for your new game", "Naye game ka naam likho"],
  confirmNewGame: ["एक नया खाली गेम बनेगा — ये अलग गेम होगा, अभी खुले गेम से अलग। आगे बढ़ें?", "A new blank game will be created — a separate game, apart from the one open now. Continue?", "Ek naya khaali game banega — ye alag game hoga, abhi khule game se alag. Aage badhein?"],
  created: ["नया गेम तैयार है — ज़मीन पर अपनी चीज़ें रखो और खेलकर देखो!", "Your new game is ready — place your things on the ground and try playing it!", "Naya game taiyaar hai — zameen par apni cheezein rakho aur khel kar dekho!"],
  renameButton: ["✏️ नाम बदलो", "✏️ Rename", "✏️ Naam badlo"],
  renamePrompt: ["गेम का नया नाम लिखो", "Write the new name for this game", "Game ka naya naam likho"],
  renamed: ["नाम बदल गया ✓", "Name changed ✓", "Naam badal gaya ✓"],
  emptyName: ["नाम खाली नहीं हो सकता — कुछ लिखो।", "The name cannot be empty — write something.", "Naam khaali nahi ho sakta — kuch likho."],
  renameFailed: ["नाम नहीं बदला जा सका — फिर कोशिश करो।", "The name could not be changed — try again.", "Naam nahi badla ja saka — phir koshish karo."],
});
