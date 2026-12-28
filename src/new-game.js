// Kheluma naya khaali game + naam badalna. Pure logic, no DOM;
// sirf schema constants (version/tileSize schema se alag na hon).
// Dikkat: naya khaali game/naam badalne ka raasta nahi tha —
// shuruaat demo/template se hoti thi, demo par galti se tap =
// demo badal gaya (autosave). Button/prompt wiring app.js mein.
// Seema (sach): ye module sirf ALAG naya game object banata hai.
// Purana game "मेरे गेम" mein safe rahe, ye coordinator wiring par
// hai — naya kholne se PEHLE chalu game save karna hoga. Confirm
// label mein sirf wahi hai jo yahan se sach hai.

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

// Game id se control/zero-width/bidi hatao (id mein ZWJ/ZWNJ ki
// jagah nahi). Naam safai schema cleanGameName karta hai — wahan
// ZWJ/ZWNJ bachte hain (Hindi conjunct + family emoji).
// eslint-disable-next-line no-control-regex
const INVISIBLE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Naam saaf karo: string hi chalegi, control/chhupe nishan
 * hatein, zyada jagah ek space, trim, MAX_GAME_NAME_CHARS (60)
 * code points par grapheme-safe cap (क्ष/emoji beech se na kate).
 * Kuch usable na bache to "". Throw kabhi nahi. */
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

/** Naya khaali, turant khelne layak game: neeche solid floor,
 * baayein start, daayein goal — validateGame PASS, seedha chal
 * kar manzil milti hai. Naam sanitise, khaali/galat par Hindi
 * default; options.id sanitise karke lagta hai warna unique-ish
 * id. Har call fresh deep object (shared layers/entities nahi).
 * Hostile input par bhi valid blank game, throw kabhi nahi. */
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

/** Game ka naam badlo (usi object par). {ok,name,errors}: ok par
 * name sanitise kiya naya naam; ok false par naam nahi badla,
 * errors [{code,message,messageHi/En/Hinglish}] code BAD_GAME /
 * EMPTY_NAME / RENAME_FAILED. Khaali naam par default NAHI lagta
 * (galti se prompt khaali chhodne par purana naam na ude).
 * Frozen/hostile game par bhi throw kabhi nahi. */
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

/** UI labels hi/en/hinglish. confirmNewGame mein "purana game
 * safe rahega" jaanboojh kar NAHI — woh coordinator ki
 * save-pehle wiring par hai; yahan sach sirf itna hai ki naya
 * game alag banta hai. */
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
