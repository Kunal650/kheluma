// Kheluma deterministic level validator (Tasks 17-18).
//
// Method
// ------
// Breadth-first search over "standing cells" (the tile the player occupies
// while standing on solid / one-way / closed-door support). Every expansion
// is an action — walk left/right (full and half speed), jump with
// horizontal speed -220/-110/0/+110/+220 px/s, or air-steered jump (rise
// vertically first, then move sideways, for stairs/ledges) — simulated
// tick by tick with
// the real PHYSICS constants from sim.js (gravity, moveSpeed, jumpVelocity,
// maxFall, fixedDt) and a 24x28 px player AABB, the same size sim.js uses.
// One-way tiles are landable from above and passable from below; closed
// doors are solid blocks; hazard tiles kill the trajectory that touches
// them. Tiles overlapped by the AABB during any action count as "touched",
// which is how coins / keys / checkpoints / the goal are judged reachable
// (matching sim.js, where overlap collects/wins).
//
// Doors/keys use phase analysis: BFS with all doors closed, collect the
// keys reachable in that phase, open every door those keys unlock, repeat
// to a fixed point. A key that is only reachable when doors are forced
// open is behind its own door (soft-lock).
//
// Soft-locks: on the final graph, a reachable standing cell that cannot
// reach the goal (reverse-graph search), was entered without touching the
// goal, and offers no death/respawn exit is reported as SOFT_LOCK.
//
// Approximation honesty (also returned in `model`):
// - This is a model, not a proof. The player is normalised to the centre
//   of each standing cell before every action, so edge-of-tile starts,
//   coyote-time jumps, jump-cut (short hops), arbitrary air-steering
//   changes (only fixed delay-then-move patterns are tried) and
//   pixel-perfect landings are NOT modelled. A level the validator calls
//   unreachable might still be beatable with those techniques, and a
//   "reachable" verdict assumes the simulated full/half-speed trajectories
//   are executable by a human.
// - Enemies are not simulated (their movement is unknown); they only
//   affect spawn safety.
// - Moving platforms: ACTIVE platforms with tile-aligned geometry
//   (integer x/y/wTiles, distance a multiple of half a tile) ARE modelled
//   as ground. Each platform is sampled at half-tile poses along its path
//   including both extremes; BFS nodes are (platform, pose, standing slot)
//   and transitions board (a jump/walk trajectory landing on any pose —
//   the player is assumed to wait for a favourable pose), ride to the
//   adjacent pose, walk to the adjacent slot, and alight (actions from
//   that pose). Ride/walk steps whose swept AABB hits solid or hazard are
//   refused. NOT modelled, and warned as MOVING_PLATFORM_NOT_MODELED:
//   switch-started platforms (active:false — switch state is not modelled),
//   non-tile-aligned or oversize geometry. Ride/wait duration is not
//   checked against a level time limit, a switch that would STOP an
//   active platform is not modelled, and the platform is treated as
//   frozen at the alighting pose during the alighting jump.
// - Keys are not consumed: one key can open every matching door, and the
//   reported solution path is from the final all-unlockable-doors-open
//   phase, so it may omit a detour to fetch a key. solutionLength is the
//   tile distance along that BFS path, not a speedrun time.
// - Death is assumed to respawn the player (start/checkpoint), so a pit
//   with a hazard or a fall-out exit is not a soft-lock.
// - Deterministic: fixed action order, sorted reports, no Date/random.
//   Same game in => deep-equal result out.

import { validateGame, TILE } from "./schema.js";
import { PHYSICS } from "./sim.js";

const TS = 32;
const PLAYER_W = 24;
const PLAYER_H = 28;
const EPS = 1e-6;
const MAX_TICKS = 240; // 4 s per simulated action, plenty for any jump/fall

const maxJumpHeightTiles =
  (PHYSICS.jumpVelocity * PHYSICS.jumpVelocity) / (2 * PHYSICS.gravity) / TS;
const maxJumpDistanceTiles =
  ((2 * PHYSICS.jumpVelocity) / PHYSICS.gravity) * PHYSICS.moveSpeed / TS;

export const VALIDATOR_MODEL = Object.freeze({
  // ~3.34 tiles up, ~4.74 tiles across at the same height, from PHYSICS.
  maxJumpHeightTiles: Math.round(maxJumpHeightTiles * 100) / 100,
  maxJumpDistanceTiles: Math.round(maxJumpDistanceTiles * 100) / 100,
  noteHi:
    "यह अंदाज़ा है, गारंटी नहीं: खिलाड़ी हर टाइल के बीच से कूदता है; किनारे से कूद और छोटी कूद नहीं गिनी गई। चलता प्लेटफ़ॉर्म गिना गया है, पर बटन से शुरू होने वाला नहीं।",
  noteEn:
    "Approximation, not a guarantee: jumps start from tile centres; edge/coyote jumps and jump-cuts are not modelled. Active moving platforms are modelled at half-tile poses; switch-started ones are not.",
});

// Beginner-friendly messages for every code validateLevel can emit
// (Task 47): its own codes plus the schema/rules codes passed through
// when the game structure is invalid. One line each: what is wrong +
// how to fix it, in Hindi (default), English and Hinglish (the three
// languages src/strings.js carries). Call sites may pass a more
// specific hi/en variant; the hinglish line always comes from here,
// so no code can ever surface without all three messages.
const msg = (hi, en, hinglish) => Object.freeze({ hi, en, hinglish });

export const VALIDATOR_MESSAGES = Object.freeze({
  // Validator's own codes.
  NO_GOAL: msg("लेवल में मंज़िल नहीं है — एक मंज़िल लगाओ, तभी लेवल पूरा होगा।", "The level has no goal — add a goal so the level can be finished.", "Level me manzil nahi hai — ek manzil lagao, tabhi level poora hoga."),
  SPAWN_IN_SOLID: msg("शुरुआत दीवार के अंदर है — शुरुआत को खाली जगह पर रखो।", "The start is inside a wall — move the start to an empty spot.", "Shuruaat deewaar ke andar hai — shuruaat ko khaali jagah par rakho."),
  SPAWN_UNSAFE: msg("दुश्मन या ख़तरा शुरुआत के बिल्कुल पास है — उसे शुरुआत से दूर रखो।", "An enemy or hazard is right next to the start — move it away from the start.", "Dushman ya khatra shuruaat ke bilkul paas hai — use shuruaat se door rakho."),
  SPAWN_NO_GROUND: msg("शुरुआत के नीचे ज़मीन नहीं है — नीचे ज़मीन बनाओ या शुरुआत ज़मीन के ऊपर रखो।", "There is no ground under the start — add ground below it or move the start above ground.", "Shuruaat ke neeche zameen nahi hai — neeche zameen banao ya shuruaat zameen ke upar rakho."),
  SPAWN_FALL: msg("शुरुआत से खिलाड़ी बहुत नीचे गिरता है — शुरुआत को ज़मीन के पास रखो।", "The player falls a long way from the start — move the start closer to the ground.", "Shuruaat se khiladi bahut neeche girta hai — shuruaat ko zameen ke paas rakho."),
  GOAL_UNREACHABLE: msg("मंज़िल तक पहुँचने का रास्ता नहीं है — दीवार हटाओ, सीढ़ी बनाओ या मंज़िल पास रखो।", "There is no way to reach the goal — remove the wall, add steps, or move the goal closer.", "Manzil tak pahunchne ka raasta nahi hai — deewaar hatao, seedhi banao ya manzil paas rakho."),
  KEY_BEHIND_DOOR: msg("चाबी उसी दरवाज़े के पीछे है जिसे वह खोलती है — चाबी को दरवाज़े से पहले रखो।", "The key is behind the door it opens — move the key before that door.", "Chaabi usi darwaze ke peeche hai jise woh kholti hai — chaabi ko darwaze se pehle rakho."),
  KEY_UNREACHABLE: msg("चाबी तक पहुँच नहीं बन रही — चाबी ऐसी जगह रखो जहाँ खिलाड़ी जा सके।", "The key cannot be reached — place the key where the player can get to it.", "Chaabi tak pahunch nahi ban rahi — chaabi aisi jagah rakho jahan khiladi ja sake."),
  DOOR_NO_KEY: msg("एक दरवाज़े की कोई चाबी नहीं है — उसकी चाबी लगाओ या दरवाज़ा हटाओ।", "A door has no key — add its key or remove the door.", "Ek darwaze ki koi chaabi nahi hai — uski chaabi lagao ya darwaza hatao."),
  COIN_UNREACHABLE: msg("एक सिक्का ऐसी जगह है जहाँ खिलाड़ी नहीं पहुँच सकता — सिक्का नीचे या पास रखो।", "A coin is somewhere the player cannot reach — move the coin lower or closer.", "Ek sikka aisi jagah hai jahan khiladi nahi pahunch sakta — sikka neeche ya paas rakho."),
  CHECKPOINT_UNREACHABLE: msg("एक चेकपॉइंट तक पहुँच नहीं बन रही — उसे रास्ते पर रखो जहाँ खिलाड़ी जा सके।", "A checkpoint cannot be reached — place it on the path where the player can get to it.", "Ek checkpoint tak pahunch nahi ban rahi — use raaste par rakho jahan khiladi ja sake."),
  ENTITY_IN_SOLID: msg("एक चीज़ दीवार के अंदर दबी है — उसे खाली जगह पर रखो।", "Something is buried inside a wall — move it to an empty spot.", "Ek cheez deewaar ke andar dabi hai — use khaali jagah par rakho."),
  MOVING_PLATFORM_NOT_MODELED: msg("यह चलता प्लेटफ़ॉर्म जाँच में नहीं गिना गया — खेलकर खुद देखो कि रास्ता बनता है या नहीं, या प्लेटफ़ॉर्म को टाइलों से मिलाकर रखो।", "This moving platform was not counted in the check — play the level to check the path works, or line the platform up with the tiles.", "Ye chalta platform jaanch me nahi gina gaya — khelkar khud dekho ki raasta banta hai ya nahi, ya platform ko tiles se milakar rakho."),
  SOFT_LOCK: msg("यहाँ गिरने पर खिलाड़ी फँस जाएगा — बाहर निकलने की सीढ़ी बनाओ या गड्ढा हटाओ।", "The player would get stuck here — add steps out or remove the pit.", "Yahan girne par khiladi phans jayega — bahar nikalne ki seedhi banao ya gaddha hatao."),
  LEVEL_TOO_SHORT: msg("लेवल बहुत छोटा है — मंज़िल को शुरुआत से दूर रखो ताकि खेलने में मज़ा आए।", "The level is very short — move the goal farther from the start.", "Level bahut chhota hai — manzil ko shuruaat se door rakho taaki khelne me maza aaye."),
  // Schema codes passed through for a structurally invalid game.
  BAD_GAME: msg("गेम की जानकारी पढ़ी नहीं जा रही — सही गेम फ़ाइल चुनो या नया गेम बनाओ।", "The game could not be read — choose a valid game file or make a new game.", "Game ki jaankari padhi nahi ja rahi — sahi game file chuno ya naya game banao."),
  BAD_VERSION: msg("यह गेम किसी और ढंग से बना है — खेलुमा में बना गेम चुनो।", "This game was made in a different format — choose a game made in Kheluma.", "Ye game kisi aur dhang se bana hai — Kheluma me bana game chuno."),
  BAD_NAME: msg("गेम का नाम खाली या बहुत लंबा है — छोटा-सा नाम रखो।", "The game name is empty or too long — add a short name.", "Game ka naam khaali ya bahut lamba hai — chhota-sa naam rakho."),
  BAD_TILE_SIZE: msg("टाइल का आकार सही नहीं है — गेम को खेलुमा में फिर बनाओ या सही फ़ाइल चुनो।", "The tile size is wrong — make the game again in Kheluma or choose a valid file.", "Tile ka aakaar sahi nahi hai — game ko Kheluma me phir banao ya sahi file chuno."),
  BAD_SIZE: msg("लेवल का आकार सही नहीं है — चौड़ाई और ऊँचाई 4 से 256 के बीच रखो।", "The level size is wrong — keep the width and height between 4 and 256.", "Level ka aakaar sahi nahi hai — chaudaai aur unchaai 4 se 256 ke beech rakho."),
  BAD_LAYERS: msg("लेवल की परतें ग़ायब हैं — गेम को खेलुमा में फिर बनाओ।", "The level layers are missing — make the game again in Kheluma.", "Level ki partein gaayab hain — game ko Kheluma me phir banao."),
  LAYER_LENGTH: msg("एक परत का आकार लेवल से मेल नहीं खाता — गेम को खेलुमा में फिर बनाओ।", "One layer does not match the level size — make the game again in Kheluma.", "Ek parat ka aakaar level se mel nahi khata — game ko Kheluma me phir banao."),
  BAD_TILE: msg("एक टाइल गलत है — उस टाइल को मिटाकर फिर बनाओ।", "One tile is wrong — erase that tile and paint it again.", "Ek tile galat hai — us tile ko mitaakar phir banao."),
  BAD_ENTITIES: msg("रखी हुई चीज़ों की जानकारी गलत है — गेम को खेलुमा में फिर बनाओ।", "The placed things could not be read — make the game again in Kheluma.", "Rakhi hui cheezon ki jaankari galat hai — game ko Kheluma me phir banao."),
  TOO_MANY_ENTITIES: msg("बहुत ज़्यादा चीज़ें रखी हैं — कुछ चीज़ें हटाओ।", "Too many things are placed — remove some of them.", "Bahut zyada cheezein rakhi hain — kuch cheezein hatao."),
  BAD_ENTITY: msg("एक रखी हुई चीज़ गलत है — उसे हटाकर फिर रखो।", "One placed thing is wrong — remove it and place it again.", "Ek rakhi hui cheez galat hai — use hataakar phir rakho."),
  BAD_ENTITY_ID: msg("एक चीज़ का नाम-पहचान गलत है — उसे हटाकर फिर रखो।", "One thing has a wrong name ID — remove it and place it again.", "Ek cheez ka naam-pehchan galat hai — use hataakar phir rakho."),
  DUPLICATE_ID: msg("दो चीज़ों का नाम-पहचान एक ही है — एक को हटाकर फिर रखो ताकि नाम अलग हो।", "Two things share the same name ID — remove one and place it again so the names differ.", "Do cheezon ka naam-pehchan ek hi hai — ek ko hataakar phir rakho taaki naam alag ho."),
  BAD_ENTITY_TYPE: msg("एक चीज़ पहचानी नहीं जा रही — उसे हटाकर सूची से चीज़ चुनो।", "One thing is not recognised — remove it and choose a thing from the list.", "Ek cheez pehchaani nahi ja rahi — use hataakar list se cheez chuno."),
  BAD_ENTITY_POS: msg("एक चीज़ की जगह गलत है — उसे लेवल के अंदर रखो।", "One thing is in a wrong spot — place it inside the level.", "Ek cheez ki jagah galat hai — use level ke andar rakho."),
  ENTITY_OUT_OF_BOUNDS: msg("एक चीज़ लेवल के बाहर है — उसे लेवल के अंदर रखो।", "One thing is outside the level — move it inside the level.", "Ek cheez level ke bahar hai — use level ke andar rakho."),
  BAD_ENTITY_PROPS: msg("एक चीज़ की सेटिंग गलत है — उसे हटाकर फिर रखो।", "One thing has a wrong setting — remove it and place it again.", "Ek cheez ki setting galat hai — use hataakar phir rakho."),
  START_COUNT: msg("शुरुआत ठीक एक होनी चाहिए — न हो तो एक लगाओ, ज़्यादा हों तो बाकी हटाओ।", "There must be exactly one start — add one if missing, remove the extras.", "Shuruaat theek ek honi chahiye — na ho to ek lagao, zyada hon to baaki hatao."),
  BAD_SETTINGS: msg("गेम की सेटिंग गलत है — जान और समय की सेटिंग ठीक रखो।", "A game setting is wrong — check the lives and time settings.", "Game ki setting galat hai — jaan aur samay ki setting theek rakho."),
  TOO_LARGE: msg("गेम बहुत बड़ा हो गया है — कुछ चीज़ें हटाकर उसे छोटा करो।", "The game is too big — remove some things to make it smaller.", "Game bahut bada ho gaya hai — kuch cheezein hataakar use chhota karo."),
  BAD_JSON: msg("फ़ाइल पढ़ी नहीं जा रही — सही गेम फ़ाइल चुनो।", "The file could not be read — choose a valid game file.", "File padhi nahi ja rahi — sahi game file chuno."),
  // Rules (Jab/Agar/Toh) codes passed through via the schema check.
  NOT_ARRAY: msg("नियमों की जानकारी गलत है — नियम हटाकर फिर बनाओ।", "The rules could not be read — remove the rules and make them again.", "Niyamon ki jaankari galat hai — niyam hataakar phir banao."),
  TOO_MANY_RULES: msg("बहुत ज़्यादा नियम हैं — कुछ नियम हटाओ।", "There are too many rules — remove some rules.", "Bahut zyada niyam hain — kuch niyam hatao."),
  BAD_RULE: msg("एक नियम गलत है — उसे हटाकर फिर बनाओ।", "One rule is wrong — remove it and make it again.", "Ek niyam galat hai — use hataakar phir banao."),
  UNKNOWN_KEY: msg("नियम में एक अनजान हिस्सा है — वह हिस्सा हटाओ।", "A rule has an unknown part — remove that part.", "Niyam me ek anjaan hissa hai — woh hissa hatao."),
  BAD_ID: msg("नियम की नाम-पहचान गलत है — नाम में सिर्फ़ अक्षर, अंक, - या _ रखो।", "A rule name ID is wrong — use only letters, numbers, - or _ in the name.", "Niyam ki naam-pehchan galat hai — naam me sirf akshar, ank, - ya _ rakho."),
  MISSING_WHEN: msg("नियम में 'जब' वाला हिस्सा नहीं है — पहले 'जब' चुनो।", "A rule is missing its 'when' part — choose a 'when' first.", "Niyam me 'jab' wala hissa nahi hai — pehle 'jab' chuno."),
  MISSING_THEN: msg("नियम में 'तो' वाला हिस्सा नहीं है — फिर 'तो' चुनो।", "A rule is missing its 'then' part — choose a 'then' part.", "Niyam me 'toh' wala hissa nahi hai — phir 'toh' chuno."),
  BAD_WHEN: msg("'जब' वाला हिस्सा गलत है — 'जब' फिर से चुनो।", "The 'when' part is wrong — choose the 'when' again.", "'Jab' wala hissa galat hai — 'jab' phir se chuno."),
  UNKNOWN_EVENT: msg("'जब' में अनजान घटना है — सूची से घटना चुनो।", "The 'when' has an unknown event — choose an event from the list.", "'Jab' me anjaan ghatna hai — list se ghatna chuno."),
  BAD_THEN: msg("'तो' वाला हिस्सा गलत है — 'तो' फिर से चुनो।", "The 'then' part is wrong — choose the 'then' again.", "'Toh' wala hissa galat hai — 'toh' phir se chuno."),
  UNKNOWN_ACTION: msg("'तो' में अनजान काम है — सूची से काम चुनो।", "The 'then' has an unknown action — choose an action from the list.", "'Toh' me anjaan kaam hai — list se kaam chuno."),
  UNKNOWN_PARAM: msg("नियम में एक अनजान सेटिंग है — वह सेटिंग हटाओ।", "A rule has an unknown setting — remove that setting.", "Niyam me ek anjaan setting hai — woh setting hatao."),
  MISSING_PARAM: msg("नियम में एक ज़रूरी बात खाली है — वह बात भरो।", "A rule is missing something it needs — fill that part in.", "Niyam me ek zaroori baat khaali hai — woh baat bharo."),
  BAD_PARAM: msg("नियम की एक सेटिंग गलत है — उसे सही संख्या या सही शब्द से बदलो।", "A rule setting is wrong — change it to a correct number or word.", "Niyam ki ek setting galat hai — use sahi sankhya ya sahi shabd se badlo."),
  TEXT_TOO_LONG: msg("नियम का लिखा बहुत लंबा है — उसे छोटा करो।", "The rule text is too long — make it shorter.", "Niyam ka likha bahut lamba hai — use chhota karo."),
  DANGEROUS_STRING: msg("नियम के लिखे में मना किया गया निशान है — लिखा बदलकर सादा शब्द रखो।", "The rule text has a banned symbol — change the text to plain words.", "Niyam ke likhe me mana kiya gaya nishaan hai — likha badalkar saada shabd rakho."),
  TOO_DEEP: msg("नियम बहुत उलझा हुआ है — उसे हटाकर सादा नियम बनाओ।", "A rule is tangled up too much — remove it and make a simple rule.", "Niyam bahut uljha hua hai — use hataakar saada niyam banao."),
  CYCLE: msg("नियम खुद में ही घूम रहा है — उसे हटाकर फिर बनाओ।", "A rule loops back into itself — remove it and make it again.", "Niyam khud me hi ghoom raha hai — use hataakar phir banao."),
  FORBIDDEN_KEY: msg("नियम में मना किया गया हिस्सा है — वह हिस्सा हटाओ।", "A rule has a banned part — remove that part.", "Niyam me mana kiya gaya hissa hai — woh hissa hatao."),
  BAD_PARAMS: msg("नियम की सेटिंग गलत है — सेटिंग हटाकर फिर भरो।", "The rule settings are wrong — remove them and fill them in again.", "Niyam ki setting galat hai — setting hataakar phir bharo."),
  UNKNOWN_TARGET: msg("नियम जिस चीज़ की ओर इशारा करता है वह नहीं मिली — सूची से सही चीज़ चुनो।", "The rule points at something that is not in the game — choose the right thing from the list.", "Niyam jis cheez ki ore ishaara karta hai woh nahi mili — list se sahi cheez chuno."),
});

// Last-resort line for a future code with no entry above: still
// beginner Hindi with a fix hint, never a bare code.
const FALLBACK_MESSAGE = msg(
  "लेवल में एक दिक्कत है — जाँच में बताई जगह को ठीक करो।",
  "There is a problem in the level — fix the spot the check pointed at.",
  "Level me ek dikkat hai — jaanch me bataai jagah ko theek karo."
);

function issue(code, messageHi, messageEn, extra = {}) {
  const known = VALIDATOR_MESSAGES[code] ?? FALLBACK_MESSAGE;
  return {
    code,
    messageHi: messageHi || known.hi,
    messageEn: messageEn || known.en,
    messageHinglish: known.hinglish,
    ...extra,
  };
}

const keyOf = (x, y) => `${x},${y}`;
const parseKey = (k) => {
  const [x, y] = k.split(",").map(Number);
  return { x, y };
};

// ---------------------------------------------------------------------------
// World context for one explore() phase (a fixed set of closed doors).
// ---------------------------------------------------------------------------

function buildContext(game, closedDoorIds) {
  const W = game.width;
  const H = game.height;
  const solid = game.layers.solid;
  // Numeric grids (index ty*W+tx), not "x,y" string keys: the tick
  // inner loop consults cells constantly and string-key lookups
  // dominated dense-map validateLevel (Task 166). solidGrid = solid
  // tile or closed door; tileGrid = raw tile; hazardGrid = hazard.
  // Schema-valid games only, so entity positions are in bounds.
  const tileGrid = new Int32Array(W * H);
  const solidGrid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const t = solid[i];
    const tile = typeof t === "number" ? t : TILE.EMPTY;
    tileGrid[i] = tile;
    if (tile !== TILE.EMPTY && tile !== TILE.ONE_WAY) solidGrid[i] = 1;
  }
  const hazardGrid = new Uint8Array(W * H);
  const entityTiles = new Array(W * H).fill(null); // cellIndex -> [entity]
  const goalTiles = new Array(W * H).fill(null); // cellIndex -> [goal entity]
  for (const e of game.entities) {
    const tx = Math.floor(e.x);
    const ty = Math.floor(e.y);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
    const k = ty * W + tx;
    if (!entityTiles[k]) entityTiles[k] = [];
    entityTiles[k].push(e);
    if (e.type === "goal") {
      if (!goalTiles[k]) goalTiles[k] = [];
      goalTiles[k].push(e);
    }
    if (e.type === "door" && closedDoorIds.has(e.id)) solidGrid[k] = 1;
    if (e.type === "hazard") hazardGrid[k] = 1;
  }
  const tileAt = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return TILE.EMPTY;
    return tileGrid[ty * W + tx];
  };

  // Moving platforms (Task 36). Modelled only when active from the start
  // and tile-aligned; anything else is reported unmodelled by the caller.
  // Poses sample the ping-pong path every half tile, extremes included.
  // A speed-0 platform never moves in the sim, so it is one static pose.
  const platforms = [];
  const unmodelledPlatformIds = new Set();
  let poseBudget = 240; // total sampled poses across modelled platforms
  const platformEntities = game.entities
    .filter((e) => e.type === "movingPlatform")
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const e of platformEntities) {
    const props = e.props && typeof e.props === "object" ? e.props : {};
    const num = (v, fb) => (typeof v === "number" && Number.isFinite(v) ? v : fb);
    const axis = props.axis === "y" ? "y" : "x";
    const distance = Math.max(0, num(props.distance, 2));
    const speed = Math.max(0, num(props.speed, 60));
    const wTiles = Math.max(1, num(props.wTiles, 3));
    const aligned =
      Number.isInteger(e.x) && Number.isInteger(e.y) &&
      Number.isInteger(wTiles) && wTiles <= 12 &&
      Number.isInteger(distance * 2) && distance <= 20;
    if (props.active === false || !aligned) {
      unmodelledPlatformIds.add(e.id);
      continue;
    }
    const offsets = [];
    if (speed === 0 || distance === 0) {
      offsets.push(0);
    } else {
      for (let o = 0; o <= distance + EPS; o += 0.5) offsets.push(o);
    }
    if (offsets.length > poseBudget) {
      unmodelledPlatformIds.add(e.id);
      continue;
    }
    poseBudget -= offsets.length;
    const wPx = wTiles * TS;
    // Standing slots: player-left offsets from the platform's left edge,
    // every half tile, keeping at least 12px of AABB overlap on the deck.
    const relSlots = [];
    for (let rel = -12; rel <= wPx - 12 + EPS; rel += TS / 2) relSlots.push(rel);
    const poses = offsets.map((offset, idx) => ({
      idx,
      offset,
      left: (e.x + (axis === "x" ? offset : 0)) * TS,
      top: (e.y + (axis === "y" ? offset : 0)) * TS,
    }));
    platforms.push({
      id: e.id,
      idx: platforms.length,
      axis,
      wPx,
      relSlots,
      poses,
      // Standing-node validity cache per (pose, slot): -1/0/1.
      validCache: new Int8Array(poses.length * relSlots.length).fill(-1),
    });
  }
  // Deck index by top edge (modelled pose tops are exact half-tile
  // multiples): a falling tick crosses a <=15px band, so simulate()
  // checks 1-2 buckets, not every pose of every platform.
  const deckByTop = new Map(); // top/16 -> [{ plat, pose }]
  for (const plat of platforms) {
    for (const pose of plat.poses) {
      const k = pose.top / (TS / 2);
      if (!deckByTop.has(k)) deckByTop.set(k, []);
      deckByTop.get(k).push({ plat, pose });
    }
  }
  return {
    game, W, H, tileAt, tileGrid, solidGrid, hazardGrid,
    // Standing-cell cache: 0 unknown, 1 yes, 2 no.
    standingCache: new Uint8Array(W * H),
    entityTiles, goalTiles, platforms, deckByTop, unmodelledPlatformIds,
  };
}

// BFS node constructors. A node carries its key, approximate tile position
// (for path length / reports) and normalised player pixel position.
function cellNode(x, y) {
  return {
    key: keyOf(x, y),
    pos: { x, y },
    px: x * TS + (TS - PLAYER_W) / 2,
    py: y * TS + TS - PLAYER_H,
    platformId: null,
    platIdx: -1,
    poseIdx: -1,
    rel: 0,
    slotIdx: -1,
  };
}

function platformNode(plat, pose, rel, slotIdx) {
  const px = pose.left + rel;
  const py = pose.top - PLAYER_H;
  return {
    key: `plat:${plat.id}:${pose.idx}:${rel}`,
    pos: {
      x: Math.floor((px + PLAYER_W / 2) / TS),
      y: Math.floor((py + PLAYER_H - 1) / TS),
    },
    px,
    py,
    platformId: plat.id,
    platIdx: plat.idx,
    poseIdx: pose.idx,
    rel,
    slotIdx,
  };
}

// Nearest standing slot index; ties keep the earlier slot.
function quantizeSlot(plat, rel) {
  let best = 0;
  for (let i = 1; i < plat.relSlots.length; i++) {
    if (Math.abs(plat.relSlots[i] - rel) < Math.abs(plat.relSlots[best] - rel)) {
      best = i;
    }
  }
  return best;
}

function aabbOverlapsSolid(ctx, px, py) {
  const x0 = Math.max(0, Math.floor(px / TS));
  const x1 = Math.min(ctx.W - 1, Math.floor((px + PLAYER_W - EPS) / TS));
  const y0 = Math.max(0, Math.floor(py / TS));
  const y1 = Math.min(ctx.H - 1, Math.floor((py + PLAYER_H - EPS) / TS));
  for (let ty = y0; ty <= y1; ty++) {
    const row = ty * ctx.W;
    for (let tx = x0; tx <= x1; tx++) {
      if (ctx.solidGrid[row + tx]) return true;
    }
  }
  return false;
}

// Add AABB-overlapped in-bounds cells to `into`; return hazard hit.
function scanAabb(ctx, px, py, into) {
  const x0 = Math.max(0, Math.floor(px / TS));
  const x1 = Math.min(ctx.W - 1, Math.floor((px + PLAYER_W - EPS) / TS));
  const y0 = Math.max(0, Math.floor(py / TS));
  const y1 = Math.min(ctx.H - 1, Math.floor((py + PLAYER_H - EPS) / TS));
  let hazard = false;
  for (let ty = y0; ty <= y1; ty++) {
    const row = ty * ctx.W;
    for (let tx = x0; tx <= x1; tx++) {
      into.add(row + tx);
      if (ctx.hazardGrid[row + tx]) hazard = true;
    }
  }
  return hazard;
}

function touchedTiles(ctx, px, py, into) {
  scanAabb(ctx, px, py, into);
}

function touchesHazard(ctx, px, py) {
  const x0 = Math.max(0, Math.floor(px / TS));
  const x1 = Math.min(ctx.W - 1, Math.floor((px + PLAYER_W - EPS) / TS));
  const y0 = Math.max(0, Math.floor(py / TS));
  const y1 = Math.min(ctx.H - 1, Math.floor((py + PLAYER_H - EPS) / TS));
  for (let ty = y0; ty <= y1; ty++) {
    const row = ty * ctx.W;
    for (let tx = x0; tx <= x1; tx++) {
      if (ctx.hazardGrid[row + tx]) return true;
    }
  }
  return false;
}

// Standing cell: AABB fits, support below, not a hazard. Memoised
// per phase; simulate() asks on every grounded tick.
function isStandingCell(ctx, x, y) {
  if (x < 0 || y < 0 || x >= ctx.W || y >= ctx.H) return false;
  const idx = y * ctx.W + x;
  const cached = ctx.standingCache[idx];
  if (cached !== 0) return cached === 1;
  let standing = false;
  if (!ctx.hazardGrid[idx]) {
    const px = x * TS + (TS - PLAYER_W) / 2;
    const py = y * TS + TS - PLAYER_H;
    if (!aabbOverlapsSolid(ctx, px, py) && y + 1 < ctx.H) {
      const below = idx + ctx.W;
      standing = ctx.solidGrid[below] === 1 || ctx.tileGrid[below] === TILE.ONE_WAY;
    }
  }
  ctx.standingCache[idx] = standing ? 1 : 2;
  return standing;
}

// Platform standing node usable: in map, clear of solid, no hazard.
function isPlatformNodeValid(ctx, plat, poseIdx, slotIdx) {
  const cacheIdx = poseIdx * plat.relSlots.length + slotIdx;
  const cached = plat.validCache[cacheIdx];
  if (cached !== -1) return cached === 1;
  const pose = plat.poses[poseIdx];
  const px = pose.left + plat.relSlots[slotIdx];
  const py = pose.top - PLAYER_H;
  const posX = Math.floor((px + PLAYER_W / 2) / TS);
  const posY = Math.floor((py + PLAYER_H - 1) / TS);
  const valid =
    posX >= 0 && posY >= 0 && posX < ctx.W && posY < ctx.H &&
    !aabbOverlapsSolid(ctx, px, py) &&
    !touchesHazard(ctx, px, py);
  plat.validCache[cacheIdx] = valid ? 1 : 0;
  return valid;
}

// Simulate one action from a standing node — a tile cell or a moving
// platform pose/slot — (or the spawn fall).
// `delay` ticks of vertical-only rise before horizontal speed applies
// model air steering: jump first, then move sideways — without it a
// constant-speed jump bonks into any adjacent 1-tile step and stairs
// would falsely read as unreachable.
// Landing surfaces: solid/one-way/closed-door tiles, plus modelled
// moving-platform decks (top only, like the sim). Boarding from the
// ground may land on ANY pose of a platform (the player waits for a
// favourable pose); alighting from a platform keeps that platform frozen
// at the starting pose during the action, while other platforms may be
// boarded at any pose.
// Returns { landing: node|null, touched: Set<cellIndex>, died: boolean }.
// Arithmetic is operation-for-operation the original simulation; only
// cell lookups and allocation points changed (Task 166).
function simulate(ctx, startNode, actionVx, jump, delay = 0) {
  const W = ctx.W;
  const H = ctx.H;
  const solidGrid = ctx.solidGrid;
  const tileGrid = ctx.tileGrid;
  let x = startNode.px;
  let y = startNode.py;
  let vx = delay > 0 ? 0 : actionVx;
  let vy = jump ? -PHYSICS.jumpVelocity : 0;
  const touched = new Set();
  // Rescan touched/hazard only when the AABB tile range changes
  // (unchanged range = previous verdict: not dead).
  let lastX0 = Math.floor(x / TS);
  let lastX1 = Math.floor((x + PLAYER_W - EPS) / TS);
  let lastY0 = Math.floor(y / TS);
  let lastY1 = Math.floor((y + PLAYER_H - EPS) / TS);
  if (scanAabb(ctx, x, y, touched)) return { landing: null, touched, died: true };

  let airborne = jump;
  const dt = PHYSICS.fixedDt;
  const gravityDt = PHYSICS.gravity * dt;

  for (let tick = 0; tick < MAX_TICKS; tick++) {
    if (tick === delay) vx = actionVx; // air steering kicks in
    vy = Math.min(vy + gravityDt, PHYSICS.maxFall);

    // Move X (one-way never blocks sideways; closed doors do).
    let hitWall = false;
    if (vx !== 0) {
      x += vx * dt;
      const x0 = Math.max(0, Math.floor(x / TS));
      const x1 = Math.min(W - 1, Math.floor((x + PLAYER_W - EPS) / TS));
      const y0 = Math.max(0, Math.floor(y / TS));
      const y1 = Math.min(H - 1, Math.floor((y + PLAYER_H - EPS) / TS));
      let edge = vx > 0 ? Infinity : -Infinity;
      for (let ty = y0; ty <= y1; ty++) {
        const row = ty * W;
        for (let tx = x0; tx <= x1; tx++) {
          if (!solidGrid[row + tx]) continue;
          hitWall = true;
          edge = vx > 0 ? Math.min(edge, tx * TS) : Math.max(edge, (tx + 1) * TS);
        }
      }
      if (hitWall) {
        x = vx > 0 ? edge - PLAYER_W : edge;
        vx = 0;
      }
    }

    // Move Y (one-way lands only when falling from above its top).
    const prevBottom = y + PLAYER_H;
    y += vy * dt;
    let grounded = false;
    let groundedPlat = null; // { plat, pose, slotIdx, valid } deck landing
    if (vy !== 0) {
      const falling = vy > 0;
      const x0 = Math.max(0, Math.floor(x / TS));
      const x1 = Math.min(W - 1, Math.floor((x + PLAYER_W - EPS) / TS));
      const y0 = Math.max(0, Math.floor(y / TS));
      const y1 = Math.min(H - 1, Math.floor((y + PLAYER_H - EPS) / TS));
      let hit = false;
      let edge = falling ? Infinity : -Infinity;
      for (let ty = y0; ty <= y1; ty++) {
        const row = ty * W;
        for (let tx = x0; tx <= x1; tx++) {
          const idx = row + tx;
          if (falling) {
            if (solidGrid[idx]) {
              hit = true;
              edge = Math.min(edge, ty * TS);
            } else if (tileGrid[idx] === TILE.ONE_WAY && prevBottom <= ty * TS + EPS) {
              hit = true;
              edge = Math.min(edge, ty * TS);
            }
          } else if (solidGrid[idx]) {
            hit = true;
            edge = Math.max(edge, (ty + 1) * TS);
          }
        }
      }
      if (falling && ctx.deckByTop.size > 0) {
        // Decks crossed this tick, strictly above any tile landing
        // (tile wins ties). Prefer highest deck, then valid node,
        // then closest centre, then lowest pose index. deckByTop
        // gives the crossed band; exact conditions re-checked per
        // candidate. Starting platform stays at its starting pose.
        const bottom = y + PLAYER_H;
        const kMin = Math.ceil((prevBottom - 1) / (TS / 2) - 1e-9);
        const kMax = Math.floor(bottom / (TS / 2) + 1e-9);
        let chosen = null;
        for (let k = kMin; k <= kMax; k++) {
          const entries = ctx.deckByTop.get(k);
          if (!entries) continue;
          for (const { plat, pose } of entries) {
            if (startNode.platformId === plat.id && pose.idx !== startNode.poseIdx) {
              continue;
            }
            if (!(x < pose.left + plat.wPx && x + PLAYER_W > pose.left)) continue;
            if (!(prevBottom <= pose.top + 1 && bottom >= pose.top && pose.top < edge)) {
              continue;
            }
            const slotIdx = quantizeSlot(plat, x - pose.left);
            const cand = {
              plat,
              pose,
              slotIdx,
              valid: isPlatformNodeValid(ctx, plat, pose.idx, slotIdx),
              centreDist: Math.abs(x + PLAYER_W / 2 - (pose.left + plat.wPx / 2)),
            };
            if (
              !chosen ||
              cand.pose.top - chosen.pose.top < 0 ||
              (cand.pose.top === chosen.pose.top &&
                ((cand.valid && !chosen.valid) ||
                  (cand.valid === chosen.valid &&
                    (cand.centreDist < chosen.centreDist ||
                      (cand.centreDist === chosen.centreDist &&
                        (cand.plat.id < chosen.plat.id ||
                          (cand.plat.id === chosen.plat.id &&
                            cand.pose.idx < chosen.pose.idx)))))))
            ) {
              chosen = cand;
            }
          }
        }
        if (chosen) {
          // A higher deck beats a lower tile landing; a deck below the
          // tile edge was already filtered out by pose.top < edge.
          edge = chosen.pose.top;
          hit = true;
          groundedPlat = chosen;
        }
      }
      if (hit) {
        if (falling) {
          y = edge - PLAYER_H;
          grounded = true;
        } else {
          y = edge;
        }
        vy = 0;
      }
    }

    const rangeX0 = Math.floor(x / TS);
    const rangeX1 = Math.floor((x + PLAYER_W - EPS) / TS);
    const rangeY0 = Math.floor(y / TS);
    const rangeY1 = Math.floor((y + PLAYER_H - EPS) / TS);
    if (
      rangeX0 !== lastX0 || rangeX1 !== lastX1 ||
      rangeY0 !== lastY0 || rangeY1 !== lastY1
    ) {
      lastX0 = rangeX0;
      lastX1 = rangeX1;
      lastY0 = rangeY0;
      lastY1 = rangeY1;
      if (scanAabb(ctx, x, y, touched)) {
        return { landing: null, touched, died: true };
      }
    }
    if (y > H * TS) return { landing: null, touched, died: true }; // fell out

    if (!grounded) {
      airborne = true;
      continue;
    }
    if (groundedPlat) {
      // Landed on a moving-platform deck: the landing node is the pose
      // boarded plus the standing slot nearest the touchdown point.
      const plat = groundedPlat.plat;
      const pose = groundedPlat.pose;
      const rel = plat.relSlots[groundedPlat.slotIdx];
      const differentNode =
        startNode.platformId !== plat.id ||
        startNode.poseIdx !== pose.idx ||
        startNode.rel !== rel;
      if ((airborne || differentNode) && groundedPlat.valid) {
        return {
          landing: platformNode(plat, pose, rel, groundedPlat.slotIdx),
          touched,
          died: false,
        };
      }
      if (!groundedPlat.valid && vx === 0 && airborne) {
        // Deck node is inside solid/hazard with no way to slide clear.
        return { landing: null, touched, died: false };
      }
      if (hitWall && vx === 0 && !airborne) {
        return { landing: null, touched, died: false }; // walked into a wall
      }
      continue; // still settling / walking along the deck
    }
    // Grounded on tiles. The landing cell is where the player's
    // centre/feet are; it must itself be a valid standing cell (not a
    // straddle over a pit).
    const cx = Math.floor((x + PLAYER_W / 2) / TS);
    const cy = Math.round((y + PLAYER_H) / TS) - 1;
    const standing = isStandingCell(ctx, cx, cy);
    const differentCell =
      startNode.platformId !== null ||
      startNode.key === "spawn" ||
      cx !== startNode.pos.x ||
      cy !== startNode.pos.y;
    if ((airborne || differentCell) && standing) {
      return { landing: cellNode(cx, cy), touched, died: false };
    }
    if (hitWall && vx === 0 && !airborne) {
      return { landing: null, touched, died: false }; // walked into a wall
    }
    if (vx === 0 && airborne && !standing) {
      // Landed straddling an edge with no horizontal speed: stuck in the
      // model (conservative), give up rather than spin to the timeout.
      return { landing: null, touched, died: false };
    }
    // Otherwise keep moving: straddling a pit edge, or sliding onto a
    // platform after landing on its lip.
  }
  return { landing: null, touched, died: false };
}

const ACTIONS = [
  { vx: -PHYSICS.moveSpeed, jump: false, delay: 0 },
  { vx: PHYSICS.moveSpeed, jump: false, delay: 0 },
  { vx: -PHYSICS.moveSpeed / 2, jump: false, delay: 0 },
  { vx: PHYSICS.moveSpeed / 2, jump: false, delay: 0 },
  { vx: -PHYSICS.moveSpeed, jump: true, delay: 0 },
  { vx: -PHYSICS.moveSpeed / 2, jump: true, delay: 0 },
  { vx: 0, jump: true, delay: 0 },
  { vx: PHYSICS.moveSpeed / 2, jump: true, delay: 0 },
  { vx: PHYSICS.moveSpeed, jump: true, delay: 0 },
  // Air-steered jumps: rise first, then move sideways (stairs, ledges).
  { vx: -PHYSICS.moveSpeed, jump: true, delay: 8 },
  { vx: -PHYSICS.moveSpeed / 2, jump: true, delay: 8 },
  { vx: PHYSICS.moveSpeed / 2, jump: true, delay: 8 },
  { vx: PHYSICS.moveSpeed, jump: true, delay: 8 },
  { vx: -PHYSICS.moveSpeed, jump: true, delay: 16 },
  { vx: PHYSICS.moveSpeed, jump: true, delay: 16 },
];

// BFS over standing nodes (tile cells and moving-platform pose/slots)
// for one door phase.
function explore(game, closedDoorIds, startEntity, prebuiltCtx = null) {
  // Caller may pass its identical all-doors-closed context.
  const ctx = prebuiltCtx ?? buildContext(game, closedDoorIds);
  const spawnCell = { x: Math.floor(startEntity.x), y: Math.floor(startEntity.y) };
  const result = {
    ctx,
    spawnCell,
    startCell: null, // start node tile position, once resolved
    startKey: null, // start node key (cell or platform node)
    nodes: new Map(), // nodeKey -> node
    dist: new Map(), // nodeKey -> BFS steps
    parent: new Map(), // nodeKey -> parent nodeKey
    edges: new Map(), // nodeKey -> Map(neighborKey -> goalTouchedOnEdge)
    // Per-cell touch state 0/1/2 (unseen/touched/touched safely).
    touchedFlags: new Uint8Array(ctx.W * ctx.H),
    touchedCount: 0,
    safeTouchedEntityIds: new Set(), // touched by an action that landed
    touchedEntityIds: new Set(),
    goalFromCells: new Set(),
    deathFromCells: new Set(),
    bestGoal: null, // { goalId, fromKey|null, tiles }
    spawnFallTiles: 0,
    spawnDied: false,
  };

  // Record touched cells; return goal entities among them. A cell
  // already recorded at this safety level needs no re-marking, but
  // its goal is still reported (judged per touching node).
  const recordTouched = (touched, safe) => {
    const found = [];
    const flags = result.touchedFlags;
    for (const k of touched) {
      const flag = flags[k];
      if (flag === 2 || (flag === 1 && !safe)) {
        const goals = ctx.goalTiles[k];
        if (goals) for (const e of goals) found.push(e);
        continue;
      }
      flags[k] = safe ? 2 : 1;
      if (flag === 0) result.touchedCount++;
      const ents = ctx.entityTiles[k];
      if (!ents) continue;
      for (const e of ents) {
        result.touchedEntityIds.add(e.id);
        if (safe) result.safeTouchedEntityIds.add(e.id);
        if (e.type === "goal") found.push(e);
      }
    }
    return found;
  };

  // pathTiles memo (parent fixed at discovery, chain never changes).
  const pathTilesCache = new Map();
  const cachedPathTiles = (nodeKey) => {
    let tiles = pathTilesCache.get(nodeKey);
    if (tiles === undefined) {
      tiles = pathTiles(result, nodeKey);
      pathTilesCache.set(nodeKey, tiles);
    }
    return tiles;
  };

  // Record goal touches from a node / transition; returns whether the
  // goal was touched (for goal-free edge marking in soft-lock analysis).
  const recordGoals = (found, fromNode) => {
    let goalTouched = false;
    for (const e of found) {
      if (e.type !== "goal") continue;
      goalTouched = true;
      result.goalFromCells.add(fromNode.key);
      const tiles =
        result.spawnFallTiles +
        cachedPathTiles(fromNode.key) +
        Math.abs(Math.floor(e.x) - fromNode.pos.x) +
        Math.abs(Math.floor(e.y) - fromNode.pos.y);
      if (
        !result.bestGoal ||
        tiles < result.bestGoal.tiles ||
        (tiles === result.bestGoal.tiles && e.id < result.bestGoal.goalId)
      ) {
        result.bestGoal = { goalId: e.id, fromKey: fromNode.key, tiles };
      }
    }
    return goalTouched;
  };

  // Resolve the spawn: standing, or fall straight down to a landing
  // (tile cell or moving-platform deck).
  let startNode = null;
  if (isStandingCell(ctx, spawnCell.x, spawnCell.y)) {
    startNode = cellNode(spawnCell.x, spawnCell.y);
  } else if (!aabbOverlapsSolid(
    ctx,
    spawnCell.x * TS + (TS - PLAYER_W) / 2,
    spawnCell.y * TS + TS - PLAYER_H
  )) {
    const spawnNode = {
      key: "spawn",
      pos: { ...spawnCell },
      px: spawnCell.x * TS + (TS - PLAYER_W) / 2,
      py: spawnCell.y * TS + TS - PLAYER_H,
      platformId: null,
      platIdx: -1,
      poseIdx: -1,
      rel: 0,
      slotIdx: -1,
    };
    const fall = simulate(ctx, spawnNode, 0, false);
    const found = recordTouched(fall.touched, !!fall.landing);
    if (fall.landing) {
      startNode = fall.landing;
      result.spawnFallTiles =
        Math.abs(startNode.pos.x - spawnCell.x) +
        Math.abs(startNode.pos.y - spawnCell.y);
      result.nodes.set(startNode.key, startNode);
      recordGoals(found, startNode);
    } else {
      result.spawnDied = true;
      for (const e of found) {
        if (e.type === "goal") {
          result.bestGoal = { goalId: e.id, fromKey: null, tiles: result.spawnFallTiles };
        }
      }
    }
  } else {
    result.spawnDied = true; // spawn inside solid; caller reports it
  }
  if (!startNode) return result;
  result.startCell = startNode.pos;
  result.startKey = startNode.key;
  result.nodes.set(startNode.key, startNode);
  result.dist.set(startNode.key, 0);
  const queue = [startNode];

  // One BFS transition: record touches/goal/death, add the edge, enqueue
  // a newly reached landing node.
  const addTransition = (fromNode, landing, touched, died) => {
    const found = recordTouched(touched, !!landing);
    const goalTouched = recordGoals(found, fromNode);
    if (died) result.deathFromCells.add(fromNode.key);
    if (!landing || landing.key === fromNode.key) return;
    const edgeMap = result.edges.get(fromNode.key);
    // An edge counts as goal-free if any action reaches it without
    // touching the goal.
    if (!edgeMap.has(landing.key) || (edgeMap.get(landing.key) && !goalTouched)) {
      edgeMap.set(landing.key, goalTouched);
    }
    if (!result.dist.has(landing.key)) {
      result.dist.set(landing.key, result.dist.get(fromNode.key) + 1);
      result.parent.set(landing.key, fromNode.key);
      result.nodes.set(landing.key, landing);
      queue.push(landing);
    }
  };

  for (let qi = 0; qi < queue.length; qi++) {
    const node = queue[qi];
    if (!result.edges.has(node.key)) result.edges.set(node.key, new Map());

    // Standing here touches the node's own tiles (coins/goal on a deck
    // reached by riding, goal at spawn, ...), safely.
    const ownTiles = new Set();
    touchedTiles(ctx, node.px, node.py, ownTiles);
    recordGoals(recordTouched(ownTiles, true), node);

    for (const action of ACTIONS) {
      const sim = simulate(ctx, node, action.vx, action.jump, action.delay);
      addTransition(node, sim.landing, sim.touched, sim.died);
    }

    if (node.platformId) {
      // Ride to the adjacent pose (same slot) and walk to the adjacent
      // slot (same pose). A step is refused when the destination node is
      // invalid or the swept midpoint AABB hits solid/hazard — the deck
      // cannot carry the player through a wall or spikes.
      const plat = ctx.platforms[node.platIdx];
      const neighbours = []; // [poseIdx, slotIdx], original visit order
      for (const dPose of [-1, 1]) {
        const poseIdx = node.poseIdx + dPose;
        if (plat.poses[poseIdx]) neighbours.push([poseIdx, node.slotIdx]);
      }
      for (const dSlot of [-1, 1]) {
        const slotIdx = node.slotIdx + dSlot;
        if (plat.relSlots[slotIdx] !== undefined) {
          neighbours.push([node.poseIdx, slotIdx]);
        }
      }
      for (const [poseIdx, slotIdx] of neighbours) {
        if (!isPlatformNodeValid(ctx, plat, poseIdx, slotIdx)) continue;
        const next = platformNode(
          plat, plat.poses[poseIdx], plat.relSlots[slotIdx], slotIdx
        );
        const midX = (node.px + next.px) / 2;
        const midY = (node.py + next.py) / 2;
        if (aabbOverlapsSolid(ctx, midX, midY) || touchesHazard(ctx, midX, midY)) {
          continue;
        }
        const touched = new Set();
        touchedTiles(ctx, next.px, next.py, touched);
        addTransition(node, next, touched, false);
      }
    }
  }
  return result;
}

// Tile distance along the BFS parent chain from start to nodeKey, using
// each node's approximate tile position (platform nodes included).
function pathTiles(explored, nodeKey) {
  let tiles = 0;
  let cur = nodeKey;
  while (explored.parent.has(cur)) {
    const prev = explored.parent.get(cur);
    const a = explored.nodes.get(cur)?.pos ?? parseKey(cur);
    const b = explored.nodes.get(prev)?.pos ?? parseKey(prev);
    tiles += Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    cur = prev;
  }
  return tiles;
}

function reconstructPath(explored, goalEntity) {
  if (!explored.bestGoal) return [];
  const cells = [];
  if (explored.bestGoal.fromKey) {
    let cur = explored.bestGoal.fromKey;
    const chain = [{ ...(explored.nodes.get(cur)?.pos ?? parseKey(cur)) }];
    while (explored.parent.has(cur)) {
      cur = explored.parent.get(cur);
      chain.push({ ...(explored.nodes.get(cur)?.pos ?? parseKey(cur)) });
    }
    chain.reverse();
    // Platform ride/walk steps can repeat a tile; collapse duplicates.
    for (const cell of chain) {
      const last = cells[cells.length - 1];
      if (!last || last.x !== cell.x || last.y !== cell.y) cells.push(cell);
    }
  }
  if (
    explored.spawnFallTiles > 0 &&
    (cells.length === 0 ||
      cells[0].x !== explored.spawnCell.x ||
      cells[0].y !== explored.spawnCell.y)
  ) {
    cells.unshift({ ...explored.spawnCell });
  }
  if (goalEntity) {
    const g = { x: Math.floor(goalEntity.x), y: Math.floor(goalEntity.y) };
    const last = cells[cells.length - 1];
    if (!last || last.x !== g.x || last.y !== g.y) cells.push(g);
  }
  return cells;
}

function keyOpensDoor(keyEntity, doorEntity) {
  const doorKeyId = doorEntity.props?.keyId;
  if (doorKeyId === undefined || doorKeyId === null) return true; // any key
  const keyKeyId = keyEntity.props?.keyId;
  if (keyKeyId !== undefined && keyKeyId !== null) return keyKeyId === doorKeyId;
  return keyEntity.id === doorKeyId;
}

/**
 * Validate a level for solvability and safety.
 * Returns { ok, errors, warnings, unreachable, solutionLength,
 *           reachableTiles, path, model } — deterministic, never throws
 * on schema-invalid input (schema codes are passed through).
 */
export function validateLevel(game, opts = {}) {
  const maxSoftLockReports = opts.maxSoftLockReports ?? 5;
  const schema = validateGame(game);
  if (!schema.ok) {
    return {
      ok: false,
      // Beginner line per code from VALIDATOR_MESSAGES; the schema
      // path stays in `path` for tooling, never inside the message
      // a creator reads (no "entities[0].id" jargon).
      errors: schema.errors.map((e) => {
        const known = VALIDATOR_MESSAGES[e.code] ?? FALLBACK_MESSAGE;
        return issue(e.code, known.hi, known.en,
          e.path ? { path: e.path } : {});
      }),
      warnings: [],
      unreachable: [],
      solutionLength: null,
      reachableTiles: 0,
      path: [],
      model: VALIDATOR_MODEL,
    };
  }

  const errors = [];
  const warnings = [];
  const byType = (t) =>
    game.entities.filter((e) => e.type === t).sort((a, b) => (a.id < b.id ? -1 : 1));
  const start = byType("start")[0];
  const goals = byType("goal");
  const coins = byType("coin");
  const keys = byType("key");
  const doors = byType("door");
  const checkpoints = byType("checkpoint");
  const hazards = byType("hazard");
  const enemies = byType("enemy");

  if (goals.length === 0) {
    errors.push(
      issue("NO_GOAL", "लेवल में मंज़िल नहीं है — एक मंज़िल लगाओ, तभी लेवल पूरा होगा।",
        "The level has no goal — add a goal so the level can be finished.")
    );
  }

  // --- Spawn safety -------------------------------------------------------
  const spawnX = Math.floor(start.x);
  const spawnY = Math.floor(start.y);
  const allDoorsClosed = new Set(doors.map((d) => d.id));
  const spawnCtx = buildContext(game, allDoorsClosed);
  const spawnInSolid = aabbOverlapsSolid(
    spawnCtx,
    spawnX * TS + (TS - PLAYER_W) / 2,
    spawnY * TS + TS - PLAYER_H
  );
  if (spawnInSolid) {
    errors.push(
      issue("SPAWN_IN_SOLID",
        "शुरुआत वाली जगह दीवार के अंदर है — शुरुआत को खाली जगह पर रखो।",
        "The start is inside a wall — move the start to an empty spot.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  }
  for (const threat of [...enemies, ...hazards]) {
    const dx = Math.abs(Math.floor(threat.x) - spawnX);
    const dy = Math.abs(Math.floor(threat.y) - spawnY);
    if (dx <= 1 && dy <= 1) {
      errors.push(
        issue("SPAWN_UNSAFE",
          threat.type === "enemy"
            ? "दुश्मन शुरुआत के बिल्कुल पास है — उसे शुरुआत से दूर रखो, नहीं तो खिलाड़ी शुरू होते ही मरेगा।"
            : "ख़तरा शुरुआत के बिल्कुल पास है — उसे शुरुआत से दूर रखो, नहीं तो खिलाड़ी शुरू होते ही मरेगा।",
          `${threat.type === "enemy" ? "An enemy" : "A hazard"} is right next to the start — move it away from the start.`,
          { entityId: threat.id, x: Math.floor(threat.x), y: Math.floor(threat.y) })
      );
    }
  }

  // --- Key/door phases ------------------------------------------------------
  const openDoors = new Set();
  let explored = explore(game, allDoorsClosed, start, spawnCtx);
  for (;;) {
    const reachableKeys = keys.filter((k) => explored.safeTouchedEntityIds.has(k.id));
    const newlyOpen = doors.filter(
      (d) => !openDoors.has(d.id) && reachableKeys.some((k) => keyOpensDoor(k, d))
    );
    if (newlyOpen.length === 0) break;
    for (const d of newlyOpen) openDoors.add(d.id);
    const stillClosed = new Set(doors.filter((d) => !openDoors.has(d.id)).map((d) => d.id));
    explored = explore(game, stillClosed, start);
  }
  const closedDoors = doors.filter((d) => !openDoors.has(d.id));

  if (!spawnInSolid && !explored.startCell) {
    errors.push(
      issue("SPAWN_NO_GROUND",
        "शुरुआत के नीचे ज़मीन नहीं है — नीचे ज़मीन बनाओ या शुरुआत ज़मीन के ऊपर रखो, नहीं तो खिलाड़ी गिर जाएगा।",
        "There is no ground under the start — add ground below it or move the start above ground.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  } else if (explored.spawnFallTiles >= 4) {
    warnings.push(
      issue("SPAWN_FALL",
        "शुरुआत से खिलाड़ी बहुत नीचे गिरता है — शुरुआत ज़मीन के पास रखो।",
        "The player falls a long way from the start — move the start closer to the ground.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  }

  // --- Goal -----------------------------------------------------------------
  const reachableGoals = goals.filter((g) => explored.touchedEntityIds.has(g.id));
  const goalReachable = reachableGoals.length > 0;
  if (goals.length > 0 && !goalReachable && !spawnInSolid) {
    errors.push(
      issue("GOAL_UNREACHABLE",
        "मंज़िल तक पहुँचने का रास्ता नहीं है — दीवार हटाओ, सीढ़ी बनाओ या मंज़िल पास रखो।",
        "There is no way to reach the goal — remove the wall, add steps, or move the goal closer.",
        { entityId: goals[0].id, x: Math.floor(goals[0].x), y: Math.floor(goals[0].y) })
    );
  } else if (goals.length > 1 && goalReachable) {
    for (const g of goals) {
      if (!explored.touchedEntityIds.has(g.id)) {
        warnings.push(
          issue("GOAL_UNREACHABLE",
            "एक मंज़िल तक रास्ता नहीं है, दूसरी मिल गई है — उस मंज़िल तक रास्ता बनाओ या उसे हटाओ।",
            "One goal cannot be reached (another can) — make a path to it or remove it.",
            { entityId: g.id, x: Math.floor(g.x), y: Math.floor(g.y) })
        );
      }
    }
  }

  // --- Doors that never opened ---------------------------------------------
  // Hypothetical all-doors-open run, only to tell "key behind its door"
  // apart from "key unreachable anyway" and "door blocks the goal".
  let forced = null;
  if (closedDoors.length > 0) forced = explore(game, new Set(), start);
  const doorBlocksGoal =
    !goalReachable && forced !== null && goals.some((g) => forced.touchedEntityIds.has(g.id));

  for (const door of closedDoors) {
    const matchingKeys = keys.filter((k) => keyOpensDoor(k, door));
    const at = { entityId: door.id, x: Math.floor(door.x), y: Math.floor(door.y) };
    if (matchingKeys.length === 0) {
      if (doorBlocksGoal) {
        errors.push(
          issue("KEY_UNREACHABLE",
            "दरवाज़ा मंज़िल का रास्ता रोक रहा है और उसकी चाबी ही नहीं है — दरवाज़े से पहले चाबी लगाओ या दरवाज़ा हटाओ।",
            "A door blocks the way to the goal and it has no key — add its key before the door or remove the door.", at)
        );
      } else {
        warnings.push(
          issue("DOOR_NO_KEY",
            "एक दरवाज़े की कोई चाबी नहीं है, वह कभी नहीं खुलेगा — उसकी चाबी लगाओ या दरवाज़ा हटाओ।",
            "A door has no key and can never open — add its key or remove the door.", at)
        );
      }
    } else if (doorBlocksGoal) {
      const keyBehindDoor = matchingKeys.some((k) => forced.touchedEntityIds.has(k.id));
      if (keyBehindDoor) {
        errors.push(
          issue("KEY_BEHIND_DOOR",
            "चाबी उसी दरवाज़े के पीछे है जिसे वह खोलती है — चाबी को दरवाज़े से पहले रखो।",
            "The key is behind the door it opens — move the key before that door.", at)
        );
      } else {
        errors.push(
          issue("KEY_UNREACHABLE",
            "दरवाज़ा मंज़िल का रास्ता रोक रहा है और चाबी तक पहुँच नहीं बन रही — चाबी ऐसी जगह रखो जहाँ खिलाड़ी जा सके।",
            "A door blocks the way to the goal and its key cannot be reached — place the key where the player can get to it.", at)
        );
      }
    } else {
      warnings.push(
        issue("KEY_UNREACHABLE",
          "एक दरवाज़ा बंद ही रहेगा क्योंकि चाबी तक पहुँच नहीं बन रही — चाबी ऐसी जगह रखो जहाँ खिलाड़ी जा सके।",
          "A door stays locked because its key cannot be reached — place the key where the player can get to it.", at)
      );
    }
  }

  // --- Unreachable collectibles ---------------------------------------------
  const unreachable = [];
  const reportUnreachable = (entity, code, hi, en, severity) => {
    unreachable.push(entity.id);
    const item = issue(code, hi, en, {
      entityId: entity.id,
      x: Math.floor(entity.x),
      y: Math.floor(entity.y),
    });
    (severity === "error" ? errors : warnings).push(item);
  };
  for (const coin of coins) {
    if (!explored.touchedEntityIds.has(coin.id)) {
      reportUnreachable(coin, "COIN_UNREACHABLE",
        "एक सिक्का ऐसी जगह है जहाँ खिलाड़ी नहीं पहुँच सकता — सिक्का नीचे या पास रखो।",
        "A coin is somewhere the player cannot reach — move the coin lower or closer.", "warning");
    }
  }
  for (const cp of checkpoints) {
    if (!explored.touchedEntityIds.has(cp.id)) {
      reportUnreachable(cp, "CHECKPOINT_UNREACHABLE",
        "एक चेकपॉइंट तक पहुँच नहीं बन रही — उसे रास्ते पर रखो जहाँ खिलाड़ी जा सके।",
        "A checkpoint cannot be reached — place it on the path where the player can get to it.", "warning");
    }
  }
  for (const k of keys) {
    if (!explored.touchedEntityIds.has(k.id)) {
      unreachable.push(k.id);
      // If a closed door already explained this key, don't double-report.
      const explained = closedDoors.some((d) => keyOpensDoor(k, d));
      if (!explained) {
        warnings.push(
          issue("KEY_UNREACHABLE",
            "एक चाबी तक पहुँच नहीं बन रही — चाबी ऐसी जगह रखो जहाँ खिलाड़ी जा सके।",
            "A key cannot be reached — place the key where the player can get to it.",
            { entityId: k.id, x: Math.floor(k.x), y: Math.floor(k.y) })
        );
      }
    }
  }
  for (const g of goals) {
    if (!explored.touchedEntityIds.has(g.id)) unreachable.push(g.id);
  }
  unreachable.sort();

  // Entities buried inside solid tiles (goal/coin/key/checkpoint).
  for (const e of [...goals, ...coins, ...keys, ...checkpoints]) {
    const tx = Math.floor(e.x);
    const ty = Math.floor(e.y);
    const t = spawnCtx.tileAt(tx, ty);
    if (t !== TILE.EMPTY && t !== TILE.ONE_WAY) {
      warnings.push(
        issue("ENTITY_IN_SOLID",
          "एक चीज़ दीवार के अंदर दबी है — उसे खाली जगह पर रखो।",
          "Something is buried inside a wall — move it to an empty spot.",
          { entityId: e.id, x: tx, y: ty })
      );
    }
  }

  // Active tile-aligned platforms are modelled (Task 36); warn only for
  // the ones that truly are not (switch-started, non-tile geometry, or
  // oversize), one warning per such platform.
  for (const plat of byType("movingPlatform")) {
    if (!spawnCtx.unmodelledPlatformIds.has(plat.id)) continue;
    warnings.push(
      issue("MOVING_PLATFORM_NOT_MODELED",
        "यह चलता प्लेटफ़ॉर्म जाँच में नहीं गिना गया — खेलकर खुद देखो कि रास्ता बनता है या नहीं, या प्लेटफ़ॉर्म को टाइलों से मिलाकर रखो।",
        "This moving platform was not counted in the check — play the level to check the path works, or line the platform up with the tiles.",
        { entityId: plat.id, x: Math.floor(plat.x), y: Math.floor(plat.y) })
    );
  }

  // --- Soft-locks (pits with no exit) ---------------------------------------
  if (goalReachable && explored.startCell) {
    // Cells that can reach the goal: reverse graph from goal-touch cells.
    const canReachGoal = new Set(explored.goalFromCells);
    const reverse = new Map();
    for (const [from, nbrs] of explored.edges) {
      for (const to of nbrs.keys()) {
        if (!reverse.has(to)) reverse.set(to, []);
        reverse.get(to).push(from);
      }
    }
    const stack = [...canReachGoal];
    while (stack.length) {
      const cur = stack.pop();
      for (const prev of reverse.get(cur) ?? []) {
        if (!canReachGoal.has(prev)) {
          canReachGoal.add(prev);
          stack.push(prev);
        }
      }
    }
    // Cells reachable without touching the goal first (game not yet won).
    const startKey = explored.startKey;
    const enteredClean = new Set([startKey]);
    const queue = [startKey];
    for (let qi = 0; qi < queue.length; qi++) {
      for (const [to, goalTouched] of explored.edges.get(queue[qi]) ?? []) {
        if (!goalTouched && !enteredClean.has(to)) {
          enteredClean.add(to);
          queue.push(to);
        }
      }
    }
    const threatCells = new Set(
      [...hazards, ...enemies].map((e) => keyOf(Math.floor(e.x), Math.floor(e.y)))
    );
    const candidates = new Set(
      [...enteredClean].filter((k) => !canReachGoal.has(k))
    );
    // Group candidates into connected components (graph adjacency).
    const seen = new Set();
    const components = [];
    for (const k of [...candidates].sort()) {
      if (seen.has(k)) continue;
      const comp = [];
      const bfs = [k];
      seen.add(k);
      for (let qi = 0; qi < bfs.length; qi++) {
        const cur = bfs[qi];
        comp.push(cur);
        const neighbours = [
          ...(explored.edges.get(cur)?.keys() ?? []),
          ...(reverse.get(cur) ?? []),
        ];
        for (const n of neighbours) {
          if (candidates.has(n) && !seen.has(n)) {
            seen.add(n);
            bfs.push(n);
          }
        }
      }
      components.push(comp);
    }
    let reported = 0;
    for (const comp of components) {
      if (reported >= maxSoftLockReports) break;
      // A death exit (hazard / fall-out / enemy nearby) means respawn,
      // not a permanent soft-lock.
      const hasDeathExit = comp.some((k) => {
        if (explored.deathFromCells.has(k)) return true;
        const { x, y } = explored.nodes.get(k)?.pos ?? parseKey(k);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (threatCells.has(keyOf(x + dx, y + dy))) return true;
          }
        }
        return false;
      });
      if (hasDeathExit) continue;
      const rep = comp
        .map((k) => explored.nodes.get(k)?.pos ?? parseKey(k))
        .sort((a, b) => a.y - b.y || a.x - b.x)[0];
      errors.push(
        issue("SOFT_LOCK",
          `यहाँ गिरने पर खिलाड़ी फँस जाएगा (जगह ${rep.x},${rep.y}) — बाहर निकलने की सीढ़ी बनाओ या गड्ढा हटाओ।`,
          `The player would get stuck at ${rep.x},${rep.y} — add steps out or remove the pit.`,
          { x: rep.x, y: rep.y })
      );
      reported++;
    }
  }

  // --- Solution length band ---------------------------------------------------
  const solutionLength = goalReachable && explored.bestGoal ? explored.bestGoal.tiles : null;
  if (solutionLength !== null && solutionLength < 3) {
    warnings.push(
      issue("LEVEL_TOO_SHORT",
        "लेवल बहुत छोटा है — मंज़िल को शुरुआत से दूर रखो ताकि खेलने में मज़ा आए।",
        "The level is very short — move the goal farther from the start.")
    );
  }

  warnings.sort((a, b) =>
    a.code === b.code
      ? String(a.entityId ?? "") < String(b.entityId ?? "")
        ? -1
        : 1
      : a.code < b.code
        ? -1
        : 1
  );

  const goalEntity = explored.bestGoal
    ? goals.find((g) => g.id === explored.bestGoal.goalId)
    : null;

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    unreachable,
    solutionLength,
    reachableTiles: explored.touchedCount,
    path: goalReachable ? reconstructPath(explored, goalEntity) : [],
    model: VALIDATOR_MODEL,
  };
}
