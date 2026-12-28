// Kheluma starter templates (Tasks 25-27, Wave 8 Tasks 95-97) — six
// complete, valid, completable games a novice can play and remix.
// Vanilla JS, no DOM.
//
// Each entry: { id, name: {hi,en,hinglish}, description: {hi,en,hinglish},
//   difficulty: 'easy'|'medium'|'hard',
//   tutorialSteps: [{ hi, en, hinglish, minutes }...],
//   tutorialEstimateMinutes, tutorialEstimateNote: {hi,en,hinglish},
//   game } where game is schema-v1 JSON (see schema.js).
//
// Tutorial minutes are a SCRIPT ESTIMATE written by the template author
// (how long each step is expected to take a first-time maker), not a
// measured user-study result. UI must label them as an estimate.
//
// Design notes (validator honesty):
// - Every template passes validateLevel() with no errors. The Bazaar
//   template carries the validator's MOVING_PLATFORM_NOT_MODELED warning
//   by design: its moving platforms are coin shortcuts above a ground
//   route that is fully walkable/jumpable, so the core path (start ->
//   switch -> checkpoint -> goal, plus every coin) is validator-provable
//   without riding a platform. Riding one is faster/funner, never required.
// - Jumps are kept gentle (rises <= 2 tiles, gaps/hazards <= 2 tiles)
//   versus the physics limits (~3.34 up / ~4.74 across), so a first-time
//   player on touch controls can finish all six. Pahadi Rasta (hard)
//   uses the top of that fair range — 2-tile hazard runs and 2-tile
//   step-ups — never a near-maximum jump.
// - Pahadi Rasta's moving platforms are ACTIVE and tile-aligned, so the
//   validator models them as ground (no MOVING_PLATFORM_NOT_MODELED
//   warning): the bonus coins above the decks are validator-provable by
//   riding. The ground route underneath is also fully walkable/jumpable,
//   so the core path (start -> checkpoint -> goal) is provable without
//   riding either — riding is a bonus, never a requirement. This is
//   stricter than the Bazaar pattern above, where a switch-started
//   platform cannot be modelled and the warning is carried by design.
// - Use templateCopy(id) to start a remix: it deep-copies the game and
//   stamps a fresh id, so editing a copy never mutates the template.

import { SCHEMA_VERSION, TILE_SIZE, TILE } from "./schema.js";

const ESTIMATE_NOTE = {
  hi: "यह समय का अंदाज़ा है (लिखा हुआ अनुमान), नापा हुआ समय नहीं।",
  en: "Times are a written estimate, not measured.",
  hinglish: "Ye samay ka andaaza hai (likha hua andaaza), naapa hua samay nahi.",
};

// --- tiny level builder -----------------------------------------------------
// Layers are flat row-major arrays (schema v1). Solid-layer ids 3-9 are
// solid colour variants (see renderer TILE_COLORS); background/foreground
// ids are decorative only.

function buildGame({ name, width, height, paint, entities, settings, rules }) {
  const size = width * height;
  const layers = {
    background: new Array(size).fill(TILE.EMPTY),
    solid: new Array(size).fill(TILE.EMPTY),
    foreground: new Array(size).fill(TILE.EMPTY),
  };
  const set = (layer, x, y, v) => {
    if (x >= 0 && x < width && y >= 0 && y < height) layers[layer][y * width + x] = v;
  };
  const rect = (layer, x, y, w, h, v) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(layer, xx, yy, v);
  };
  const row = (layer, x0, x1, y, v) => rect(layer, x0, y, x1 - x0 + 1, 1, v);
  paint({ set, rect, row, width, height });
  return {
    version: SCHEMA_VERSION,
    name,
    tileSize: TILE_SIZE,
    width,
    height,
    layers,
    entities,
    settings,
    rules,
  };
}

const sign = (id, x, y, textHi, textEn) => ({
  id, type: "signboard", x, y, props: { textHi, textEn },
});
const coin = (id, x, y, value) => ({
  id, type: "coin", x, y, ...(value ? { props: { value } } : {}),
});

// --- Task 25: Monsoon Gali (easy platformer + remix tutorial) ---------------

const monsoonGali = buildGame({
  name: "बारिश वाली गली",
  width: 36,
  height: 14,
  settings: { lives: 5, timeLimitSec: 0, theme: "gali", music: "gali-dhun", musicVolume: 0.6 }, // generous lives, no timer pressure
  paint({ set, rect, row, width }) {
    // Wet blue street; rooftops silhouetted behind; rain streaks in front.
    row("solid", 0, width - 1, 13, 6);
    for (let x = 0; x < width; x += 6) {
      rect("background", x, 8, 4, 5, 6);
      rect("background", x + 1, 7, 2, 1, 1);
    }
    for (let x = 1; x < width; x += 3) set("foreground", x, (x * 7) % 5, 9);
    // Brick steps up to a one-way awning, then higher steps to a rooftop.
    set("solid", 6, 12, 5);
    row("solid", 12, 15, 11, TILE.ONE_WAY); // awning (stand y=10)
    set("solid", 18, 12, 5);
    rect("solid", 19, 11, 1, 2, 5); // stand y=10
    row("solid", 21, 24, 9, TILE.ONE_WAY); // rooftop (stand y=8)
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "बारिश वाली गली में स्वागत है! सिक्के लो, गड्ढों से कूदकर निकलो।",
      "Welcome to Monsoon Lane! Grab coins and jump over the puddles."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 11),
    // Wave 5 balance: the puddle sits at x=10, not x=8. A full-speed jump
    // over the x=6 brick step lands around x=8-9, so a hazard there
    // punished the very first jump of the easy template (scripted sim:
    // every jump timing died in it). x=7..9 is now landing runway, and
    // the coin just past the puddle rewards clearing it.
    { id: "hazard-1", type: "hazard", x: 10, y: 12 }, // puddle
    coin("coin-3", 11, 12),
    coin("coin-4", 13, 10),
    coin("coin-5", 14, 10),
    { id: "enemy-1", type: "enemy", x: 16, y: 12, props: { behaviour: "patrol", range: 1, speed: 40 } },
    coin("coin-6", 22, 8),
    coin("coin-7", 23, 8),
    { id: "checkpoint-1", type: "checkpoint", x: 26, y: 12 },
    { id: "hazard-2", type: "hazard", x: 28, y: 12 }, // puddle
    coin("coin-8", 30, 12),
    sign("sign-2", 32, 12,
      "मंज़िल पास है! इस बोर्ड का संदेश बदलकर अपना गेम बनाओ।",
      "Almost there! Edit this board's message to make the game yours."),
    { id: "goal-1", type: "goal", x: 34, y: 12 },
  ],
  rules: [
    // Jab/Agar/Toh: when coins collected, if 5 or more, then +1 life.
    { id: "rule-1", when: { event: "coinCollected", count: 5 }, then: { action: "addLife", n: 1 } },
  ],
});

// --- Task 26: Haveli key-door escape (guard enemy) --------------------------

const haveliEscape = buildGame({
  name: "हवेली से भागो",
  width: 40,
  height: 14,
  settings: { lives: 3, timeLimitSec: 180, theme: "haveli", music: "pahad-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    // Brick floor, purple pillars behind, golden trim in front.
    row("solid", 0, width - 1, 13, 5);
    for (let x = 2; x < width; x += 5) rect("background", x, 4, 1, 9, 8);
    row("background", 0, width - 1, 3, 8);
    for (let x = 4; x < width; x += 5) set("foreground", x, 2, 7);
    // Steps up to the key balcony (one-way, stand y=8).
    set("solid", 7, 12, 4);
    rect("solid", 8, 11, 1, 2, 4); // stand y=10
    row("solid", 10, 13, 9, TILE.ONE_WAY);
    // Awning with coins before the door (stand y=10). It starts at x=25
    // so the ground landing after the hazard jump (x=23-24) stays open
    // and the player can walk under the awning to the door.
    row("solid", 25, 27, 11, TILE.ONE_WAY);
    // The haveli wall: full height, only the door tile (x=28,y=12) opens.
    rect("solid", 28, 0, 1, 12, 5);
    // Small step behind the door up to a coin ledge.
    set("solid", 33, 12, 4);
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "पहले ऊपर से चाबी लो, फिर दरवाज़ा खोलकर हवेली से भागो!",
      "First fetch the key from above, then open the door and escape!"),
    coin("coin-1", 5, 12),
    coin("coin-2", 11, 8),
    { id: "key-1", type: "key", x: 12, y: 8, props: { keyId: "haveli" } },
    { id: "checkpoint-1", type: "checkpoint", x: 14, y: 12 },
    // Guard: chases within its leash (x 15..21), patrols otherwise.
    { id: "enemy-1", type: "enemy", x: 18, y: 12, props: { behaviour: "chase", range: 3, speed: 55 } },
    coin("coin-3", 22, 11),
    { id: "hazard-1", type: "hazard", x: 22, y: 12 }, // broken glass
    coin("coin-4", 25, 10),
    coin("coin-5", 26, 10),
    { id: "door-1", type: "door", x: 28, y: 12, props: { keyId: "haveli" } },
    { id: "checkpoint-2", type: "checkpoint", x: 30, y: 12 },
    sign("sign-2", 31, 12,
      "बाहर निकल आए! मंज़िल आगे है।",
      "You are out! The goal is just ahead."),
    coin("coin-6", 33, 11),
    coin("coin-7", 35, 12),
    { id: "goal-1", type: "goal", x: 37, y: 12 },
  ],
  rules: [
    {
      id: "rule-1",
      when: { event: "keyCollected" },
      then: {
        action: "showText",
        textHi: "चाबी मिल गई! अब दरवाज़े की ओर जाओ, दुश्मन से बचकर।",
        textEn: "Got the key! Head for the door, and mind the enemy.",
      },
    },
    { id: "rule-2", when: { event: "doorOpened", doorId: "door-1" }, then: { action: "addScore", n: 50 } },
  ],
});

// --- Task 27: Bazaar coin-run (moving platforms + switch + timer) -----------

const bazaarRun = buildGame({
  name: "बाज़ार सिक्का-दौड़",
  width: 44,
  height: 14,
  settings: { lives: 3, timeLimitSec: 90, theme: "mela", music: "mela-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    // Golden bazaar street, brick shopfronts behind, green awning trim.
    row("solid", 0, width - 1, 13, 7);
    for (let x = 0; x < width; x += 7) {
      rect("background", x, 9, 5, 4, 5);
      row("background", x, x + 4, 8, 3);
    }
    for (let x = 3; x < width; x += 7) set("foreground", x, 7, 3);
    // Shop awning (one-way, stand y=10) on the coin route.
    row("solid", 23, 26, 11, TILE.ONE_WAY);
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "90 सेकंड में सिक्के बटोरकर मंज़िल तक पहुँचो! बटन दबाओ तो चलता प्लेटफ़ॉर्म चलेगा।",
      "Collect coins and reach the goal in 90 seconds! The switch starts the moving platform."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    { id: "hazard-1", type: "hazard", x: 9, y: 12 }, // spilled oil
    coin("coin-3", 11, 12),
    coin("coin-4", 12, 12),
    // Switch starts platform-1 (it begins stopped). Ground route stays
    // open underneath, so the level is finishable without riding it.
    { id: "switch-1", type: "switch", x: 14, y: 12, props: { targetId: "platform-1" } },
    {
      id: "platform-1", type: "movingPlatform", x: 16, y: 10,
      props: { axis: "x", distance: 3, speed: 50, wTiles: 3, active: false },
    },
    coin("coin-5", 17, 9),
    coin("coin-6", 19, 9),
    coin("coin-7", 21, 9),
    coin("coin-8", 24, 10),
    coin("coin-9", 25, 10),
    { id: "checkpoint-1", type: "checkpoint", x: 28, y: 12 },
    { id: "hazard-2", type: "hazard", x: 30, y: 12 },
    { id: "hazard-3", type: "hazard", x: 31, y: 12 },
    coin("coin-10", 33, 12),
    coin("coin-11", 34, 12),
    // Vertical lift shortcut to a bonus coin; ground route passes below.
    {
      id: "platform-2", type: "movingPlatform", x: 36, y: 11,
      props: { axis: "y", distance: 2, speed: 45, wTiles: 2, active: true },
    },
    coin("coin-12", 37, 9, 5),
    sign("sign-2", 39, 12,
      "मंज़िल सामने है — दौड़ पूरी करो!",
      "The goal is right there — finish the run!"),
    { id: "goal-1", type: "goal", x: 41, y: 12 },
  ],
  rules: [
    // Jab/Agar/Toh: when 10+ coins, then +100 score.
    { id: "rule-1", when: { event: "coinCollected", count: 10 }, then: { action: "addScore", n: 100 } },
    {
      id: "rule-2",
      when: { event: "timerBelow", seconds: 20 },
      then: {
        action: "showText",
        textHi: "जल्दी करो! सिर्फ़ 20 सेकंड बचे हैं।",
        textEn: "Hurry! Only 20 seconds left.",
      },
    },
  ],
});

// --- Wave 8 Task 95: School ki Chhat (easy rooftop) -------------------------

const schoolChhat = buildGame({
  name: "स्कूल की छत",
  width: 38,
  height: 14,
  settings: { lives: 6, timeLimitSec: 0, theme: "gali", music: "gali-dhun", musicVolume: 0.6 }, // most generous lives, no timer
  paint({ set, rect, row, width }) {
    // Rooftop floor; school building with windows behind; flags in front.
    row("solid", 0, width - 1, 13, 8);
    rect("background", 0, 5, width, 8, 4);
    for (let x = 2; x < width - 2; x += 5) {
      rect("background", x, 7, 2, 2, 9); // classroom windows
      rect("background", x, 10, 2, 2, 9);
    }
    for (let x = 1; x < width; x += 4) set("foreground", x, 3, 7); // bunting
    // One gentle step up (stand y=11), then a one-way water-tank shade
    // (stand y=10, a 2-tile rise from the roof) with bonus coins. The
    // roof route underneath stays open the whole way.
    set("solid", 8, 12, 4);
    row("solid", 20, 23, 11, TILE.ONE_WAY);
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "स्कूल की छत पर स्वागत है! सिक्के लो, पानी से कूदकर निकलो।",
      "Welcome to the school rooftop! Grab coins and jump over the water."),
    coin("coin-1", 5, 12),
    coin("coin-2", 8, 11),
    // Landing runway x=9..11 after the step jump; the puddle sits at
    // x=12 so the first jump is never punished (Monsoon lesson).
    { id: "hazard-1", type: "hazard", x: 12, y: 12 }, // leaked water
    coin("coin-3", 17, 12),
    { id: "checkpoint-1", type: "checkpoint", x: 18, y: 12 },
    coin("coin-4", 21, 10),
    coin("coin-5", 22, 10),
    { id: "enemy-1", type: "enemy", x: 26, y: 12, props: { behaviour: "patrol", range: 1, speed: 35 } },
    { id: "hazard-2", type: "hazard", x: 31, y: 12 }, // leaked water
    sign("sign-2", 34, 12,
      "मंज़िल पास है! बोर्ड का संदेश बदलकर छत को अपनी बनाओ।",
      "Almost there! Edit this board's message to make the rooftop yours."),
    coin("coin-6", 35, 12),
    { id: "goal-1", type: "goal", x: 36, y: 12 },
  ],
  rules: [
    // Jab/Agar/Toh: when coins collected, if 4 or more, then +50 score.
    { id: "rule-1", when: { event: "coinCollected", count: 4 }, then: { action: "addScore", n: 50 } },
  ],
});

// --- Wave 8 Task 96: Mela ki Raat (medium key-door fair) --------------------

const melaRaat = buildGame({
  name: "मेले की रात",
  width: 42,
  height: 14,
  settings: { lives: 4, timeLimitSec: 150, theme: "mela", music: "mela-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    // Fairground ground; ferris-wheel spokes and stall fronts behind;
    // string lights in front.
    row("solid", 0, width - 1, 13, 9);
    for (let x = 0; x < width; x += 8) {
      rect("background", x, 9, 6, 4, 3); // stall fronts
      row("background", x, x + 5, 8, 7); // stall awnings
    }
    rect("background", 20, 1, 1, 7, 8); // ferris-wheel mast
    row("background", 16, 24, 2, 8);
    for (let x = 2; x < width; x += 4) set("foreground", x, 4, 7); // lights
    // Stall awning (one-way, stand y=10) over the key: the key itself
    // sits on the main route under it, well before the door, so the
    // key-then-door path is validator-provable and a running player
    // cannot jump clean over the key and soft-lock at the gate.
    row("solid", 16, 18, 11, TILE.ONE_WAY);
    // The mela gate wall: full height, only the door tile (x=30,y=12)
    // opens, and only with the key — there is no way around or over.
    rect("solid", 30, 0, 1, 12, 3);
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "मेले की रात है! दुकान के नीचे से चाबी लो, फिर दरवाज़ा खोलो।",
      "It is fair night! Take the key under the stall awning, then open the door."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    { id: "hazard-1", type: "hazard", x: 9, y: 12 }, // spilled diya oil
    coin("coin-3", 13, 12),
    { id: "checkpoint-1", type: "checkpoint", x: 14, y: 12 },
    coin("coin-7", 17, 10),
    { id: "key-1", type: "key", x: 17, y: 12, props: { keyId: "mela" } },
    // Fair guard patrolling between the key and the gate (leash x 21..25,
    // clear of both checkpoints); slow enough to jump or outrun.
    { id: "enemy-1", type: "enemy", x: 23, y: 12, props: { behaviour: "patrol", range: 2, speed: 45 } },
    coin("coin-4", 28, 12),
    { id: "door-1", type: "door", x: 30, y: 12, props: { keyId: "mela" } },
    { id: "checkpoint-2", type: "checkpoint", x: 32, y: 12 },
    coin("coin-5", 33, 12),
    { id: "hazard-2", type: "hazard", x: 35, y: 12 }, // spilled diya oil
    sign("sign-2", 38, 12,
      "दरवाज़ा खुल गया! मंज़िल आगे है।",
      "The door is open! The goal is just ahead."),
    coin("coin-6", 39, 12),
    { id: "goal-1", type: "goal", x: 40, y: 12 },
  ],
  rules: [
    {
      id: "rule-1",
      when: { event: "keyCollected" },
      then: {
        action: "showText",
        textHi: "चाबी मिल गई! अब दरवाज़ा की ओर जाओ, दुश्मन से बचकर।",
        textEn: "Got the key! Head for the door, and mind the enemy.",
      },
    },
    { id: "rule-2", when: { event: "doorOpened", doorId: "door-1" }, then: { action: "addScore", n: 50 } },
  ],
});

// --- Wave 8 Task 97: Pahadi Rasta (hard mountain path + platforms) ----------

const pahadiRasta = buildGame({
  name: "पहाड़ी रास्ता",
  width: 46,
  height: 14,
  settings: { lives: 4, timeLimitSec: 120, theme: "pahad", music: "pahad-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    // Mountain path; stepped peaks behind; pine tops in front.
    row("solid", 0, width - 1, 13, 4);
    for (let x = 0; x < width; x += 11) {
      rect("background", x + 4, 3, 3, 10, 6);
      rect("background", x + 2, 6, 7, 7, 6);
      rect("background", x, 9, 11, 4, 6);
    }
    for (let x = 5; x < width; x += 9) set("foreground", x, 5, 3);
    // Two 2-tile step-ups (stand y=10): the hard end of fair — well
    // inside the ~3.34-tile jump height, with landing runway after each.
    set("solid", 8, 12, 6);
    rect("solid", 9, 11, 1, 2, 6);
    set("solid", 32, 12, 6);
    rect("solid", 33, 11, 1, 2, 6);
  },
  entities: [
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-1", 3, 12,
      "पहाड़ी रास्ता मुश्किल है! पत्थरों से कूदो, चलता प्लेटफ़ॉर्म से बोनस सिक्के लो।",
      "The mountain path is hard! Jump the rocks, ride the moving platforms for bonus coins."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    coin("coin-3", 9, 10),
    // 2-tile rockfall run: clearable with ~2.7 tiles of jump to spare.
    { id: "hazard-1", type: "hazard", x: 13, y: 12 },
    { id: "hazard-2", type: "hazard", x: 14, y: 12 },
    coin("coin-4", 16, 12),
    // Active, tile-aligned platform: the validator models the ride, so
    // the deck coins are provable. The path below stays walkable.
    {
      id: "platform-1", type: "movingPlatform", x: 18, y: 10,
      props: { axis: "x", distance: 3, speed: 50, wTiles: 3, active: true },
    },
    coin("coin-5", 19, 9),
    coin("coin-6", 21, 9),
    coin("coin-7", 23, 9),
    { id: "checkpoint-1", type: "checkpoint", x: 24, y: 12 },
    { id: "enemy-1", type: "enemy", x: 27, y: 12, props: { behaviour: "patrol", range: 1, speed: 55 } },
    coin("coin-8", 30, 12),
    coin("coin-9", 33, 10),
    { id: "hazard-3", type: "hazard", x: 37, y: 12 },
    { id: "hazard-4", type: "hazard", x: 38, y: 12 },
    // Vertical lift to a bonus coin; the path passes underneath.
    {
      id: "platform-2", type: "movingPlatform", x: 40, y: 11,
      props: { axis: "y", distance: 2, speed: 45, wTiles: 2, active: true },
    },
    coin("coin-10", 41, 10, 5),
    sign("sign-2", 42, 12,
      "चोटी पास है — आख़िरी दौड़!",
      "The summit is close — final run!"),
    coin("coin-11", 43, 12),
    { id: "goal-1", type: "goal", x: 44, y: 12 },
  ],
  rules: [
    // Jab/Agar/Toh: when 8+ coins, then +100 score.
    { id: "rule-1", when: { event: "coinCollected", count: 8 }, then: { action: "addScore", n: 100 } },
    {
      id: "rule-2",
      when: { event: "timerBelow", seconds: 30 },
      then: {
        action: "showText",
        textHi: "जल्दी करो! सिर्फ़ 30 सेकंड बचे हैं।",
        textEn: "Hurry! Only 30 seconds left.",
      },
    },
  ],
});

// --- catalogue ---------------------------------------------------------------

function entry(base) {
  const total = base.tutorialSteps.reduce((sum, s) => sum + s.minutes, 0);
  return {
    ...base,
    tutorialEstimateMinutes: total,
    tutorialEstimateNote: { ...ESTIMATE_NOTE },
  };
}

export const TEMPLATES = [
  entry({
    id: "monsoon-gali",
    name: { hi: "बारिश वाली गली", en: "Monsoon Lane", hinglish: "Baarish Wali Gali" },
    description: {
      hi: "पहला गेम बनाने के लिए आसान गली: सिक्के, गड्ढे और छतें। नीचे के कदमों से इसे अपना बनाओ।",
      en: "An easy lane for your first game: coins, puddles and rooftops. Follow the steps to make it yours.",
      hinglish: "Pehla game banane ke liye aasan gali: sikke, gaddhe aur chhatein. Neeche ke kadmon se ise apna banao.",
    },
    difficulty: "easy",
    tutorialSteps: [
      {
        hi: "पहले गेम खेलकर देखो — सिक्के लो और मंज़िल तक पहुँचो।",
        en: "Play the game first — collect coins and reach the goal.",
        hinglish: "Pehle game khel kar dekho — sikke lo aur manzil tak pahuncho.",
        minutes: 1,
      },
      {
        hi: "एक सिक्का चुनकर उसकी जगह बदलो, या नया सिक्का लगाओ।",
        en: "Pick a coin and move it, or place a new coin of your own.",
        hinglish: "Ek sikka chun kar uski jagah badlo, ya naya sikka lagao.",
        minutes: 2,
      },
      {
        hi: "मंज़िल को किसी नई जगह पर रखो और फिर से खेलकर जाँचो।",
        en: "Move the goal to a new spot, then play again to check it still works.",
        hinglish: "Manzil ko kisi nayi jagah par rakho aur phir se khel kar jaancho.",
        minutes: 1.5,
      },
      {
        hi: "एक बोर्ड लगाओ और उस पर अपना संदेश लिखो।",
        en: "Add a signboard and write your own message on it.",
        hinglish: "Ek board lagao aur us par apna sandesh likho.",
        minutes: 2,
      },
      {
        hi: "पूरा गेम शुरू से खेलो — हर सिक्का और मंज़िल मिलनी चाहिए।",
        en: "Play the whole game from the start — every coin and the goal should be reachable.",
        hinglish: "Poora game shuru se khelo — har sikka aur manzil milni chahiye.",
        minutes: 1.5,
      },
      {
        hi: "गेम का लिंक बनाकर दोस्त को भेजो — तुम्हारा पहला गेम तैयार है!",
        en: "Create the game link and send it to a friend — your first game is ready!",
        hinglish: "Game ka link bana kar dost ko bhejo — tumhara pehla game taiyaar hai!",
        minutes: 1,
      },
    ],
    game: monsoonGali,
  }),
  entry({
    id: "haveli-escape",
    name: { hi: "हवेली से भागो", en: "Escape the Haveli", hinglish: "Haveli Se Bhaago" },
    description: {
      hi: "चाबी ऊपर है, दुश्मन पीछे है, दरवाज़ा आगे है। चाबी लो, दुश्मन से बचो, भाग निकलो।",
      en: "The key is up high, an enemy is on patrol, and the door is ahead. Grab the key, dodge the enemy, escape.",
      hinglish: "Chaabi upar hai, dushman peeche hai, darwaza aage hai. Chaabi lo, dushman se bacho, bhaag niklo.",
    },
    difficulty: "medium",
    tutorialSteps: [
      {
        hi: "खेलो: पहले बालकनी से चाबी लो, फिर दरवाज़ा खोलो।",
        en: "Play it: fetch the key from the balcony, then open the door.",
        hinglish: "Khelo: pehle balcony se chaabi lo, phir darwaza kholo.",
        minutes: 2,
      },
      {
        hi: "दुश्मन की रफ़्तार या घूमने की दूरी बदलकर खेल आसान या मुश्किल बनाओ।",
        en: "Change the enemy's speed or patrol range to make it easier or harder.",
        hinglish: "Dushman ki raftaar ya ghoomne ki doori badal kar khel aasan ya mushkil banao.",
        minutes: 2,
      },
      {
        hi: "चाबी को किसी और जगह छिपाओ — पर दरवाज़े से पहले ही रखना।",
        en: "Hide the key somewhere new — but keep it before the door.",
        hinglish: "Chaabi ko kisi aur jagah chhipao — par darwaze se pehle hi rakhna.",
        minutes: 2,
      },
      {
        hi: "जाँच चलाओ और फिर पूरा खेलकर लिंक भेजो।",
        en: "Run the level check, play it through, then share the link.",
        hinglish: "Jaanch chalao aur phir poora khel kar link bhejo.",
        minutes: 2,
      },
    ],
    game: haveliEscape,
  }),
  entry({
    id: "bazaar-coin-run",
    name: { hi: "बाज़ार सिक्का-दौड़", en: "Bazaar Coin Run", hinglish: "Bazaar Sikka-Daud" },
    description: {
      hi: "समय के साथ दौड़: बटन से चलता प्लेटफ़ॉर्म चलाओ, सिक्कों की लाइन बटोरो, 90 सेकंड में मंज़िल।",
      en: "A race against the clock: start the moving platform with the switch, sweep the coin route, finish in 90 seconds.",
      hinglish: "Samay ke saath daud: button se chalta platform chalao, sikkon ki line batoro, 90 second me manzil.",
    },
    difficulty: "hard",
    tutorialSteps: [
      {
        hi: "खेलो: बटन दबाकर प्लेटफ़ॉर्म चलाओ और सिक्के बटोरो।",
        en: "Play it: press the switch to start the platform and sweep the coins.",
        hinglish: "Khelo: button daba kar platform chalao aur sikke batoro.",
        minutes: 2,
      },
      {
        hi: "समय बदलो — 90 की जगह 60 या 120 सेकंड करके देखो।",
        en: "Change the timer — try 60 or 120 seconds instead of 90.",
        hinglish: "Samay badlo — 90 ki jagah 60 ya 120 second karke dekho.",
        minutes: 1,
      },
      {
        hi: "सिक्कों की नई लाइन बनाओ या प्लेटफ़ॉर्म की दूरी बदलो।",
        en: "Draw a new coin line or change how far the platform travels.",
        hinglish: "Sikkon ki nayi line banao ya platform ki doori badlo.",
        minutes: 2.5,
      },
      {
        hi: "जाँच चलाओ, पूरा खेलो, और लिंक भेजकर दोस्त को चुनौती दो।",
        en: "Run the level check, play it through, and challenge a friend with the link.",
        hinglish: "Jaanch chalao, poora khelo, aur link bhej kar dost ko chunauti do.",
        minutes: 2,
      },
    ],
    game: bazaarRun,
  }),
  entry({
    id: "school-ki-chhat",
    name: { hi: "स्कूल की छत", en: "School Rooftop", hinglish: "School Ki Chhat" },
    description: {
      hi: "आसान छत वाली दौड़: छोटे कदम, सिक्के और पानी के गड्ढे। पहला गेम बनाने के लिए बढ़िया।",
      en: "An easy rooftop run: small steps, coins and water puddles. Great for a first game.",
      hinglish: "Aasan chhat wali daud: chhote kadam, sikke aur paani ke gaddhe. Pehla game banane ke liye badhiya.",
    },
    difficulty: "easy",
    tutorialSteps: [
      {
        hi: "पहले छत पर खेलकर देखो — सिक्के लो और मंज़िल तक पहुँचो।",
        en: "Play on the rooftop first — collect coins and reach the goal.",
        hinglish: "Pehle chhat par khel kar dekho — sikke lo aur manzil tak pahuncho.",
        minutes: 1,
      },
      {
        hi: "एक सिक्का चुनकर उसकी जगह बदलो, या टंकी की छाँव पर नया सिक्का लगाओ।",
        en: "Pick a coin and move it, or place a new coin on the tank shade.",
        hinglish: "Ek sikka chun kar uski jagah badlo, ya tanki ki chhaanv par naya sikka lagao.",
        minutes: 2,
      },
      {
        hi: "एक बोर्ड लगाओ और उस पर अपनी कक्षा का नाम लिखो।",
        en: "Add a signboard and write your class name on it.",
        hinglish: "Ek board lagao aur us par apni kaksha ka naam likho.",
        minutes: 2,
      },
      {
        hi: "पूरा गेम शुरू से खेलो — हर सिक्का और मंज़िल मिलनी चाहिए।",
        en: "Play the whole game from the start — every coin and the goal should be reachable.",
        hinglish: "Poora game shuru se khelo — har sikka aur manzil milni chahiye.",
        minutes: 1.5,
      },
      {
        hi: "गेम का लिंक बनाकर दोस्त को भेजो — तुम्हारी छत तैयार है!",
        en: "Create the game link and send it to a friend — your rooftop is ready!",
        hinglish: "Game ka link bana kar dost ko bhejo — tumhari chhat taiyaar hai!",
        minutes: 1,
      },
    ],
    game: schoolChhat,
  }),
  entry({
    id: "mela-ki-raat",
    name: { hi: "मेले की रात", en: "Mela Night", hinglish: "Mela Ki Raat" },
    description: {
      hi: "चाबी दुकान की छाँव के नीचे है, दुश्मन बीच में है, दरवाज़ा आगे है। चाबी लो, दरवाज़ा खोलो, मेला जीतो।",
      en: "The key is under the stall awning, an enemy patrols the middle, and the door is ahead. Take the key, open the door, win the fair.",
      hinglish: "Chaabi dukaan ki chhaanv ke neeche hai, dushman beech me hai, darwaza aage hai. Chaabi lo, darwaza kholo, mela jeeto.",
    },
    difficulty: "medium",
    tutorialSteps: [
      {
        hi: "खेलो: पहले दुकान के नीचे से चाबी लो, फिर दरवाज़ा खोलो।",
        en: "Play it: take the key from under the stall, then open the door.",
        hinglish: "Khelo: pehle dukaan ke neeche se chaabi lo, phir darwaza kholo.",
        minutes: 2,
      },
      {
        hi: "दुश्मन की रफ़्तार या घूमने की दूरी बदलकर खेल आसान या मुश्किल बनाओ।",
        en: "Change the enemy's speed or patrol range to make it easier or harder.",
        hinglish: "Dushman ki raftaar ya ghoomne ki doori badal kar khel aasan ya mushkil banao.",
        minutes: 2,
      },
      {
        hi: "चाबी को किसी और दुकान पर छिपाओ — पर दरवाज़ा से पहले ही रखना।",
        en: "Hide the key at a different stall — but keep it before the door.",
        hinglish: "Chaabi ko kisi aur dukaan par chhipao — par darwaze se pehle hi rakhna.",
        minutes: 2,
      },
      {
        hi: "जाँच चलाओ और फिर पूरा खेलकर लिंक भेजो।",
        en: "Run the level check, play it through, then share the link.",
        hinglish: "Jaanch chalao aur phir poora khel kar link bhejo.",
        minutes: 2,
      },
    ],
    game: melaRaat,
  }),
  entry({
    id: "pahadi-rasta",
    name: { hi: "पहाड़ी रास्ता", en: "Mountain Path", hinglish: "Pahadi Rasta" },
    description: {
      hi: "मुश्किल पहाड़ी चढ़ाई: ऊँचे कदम, पत्थरों की कतार और चलता प्लेटफ़ॉर्म पर बोनस सिक्के। नीचे का रास्ता हमेशा खुला है।",
      en: "A hard mountain climb: high steps, rockfall runs and bonus coins on moving platforms. The path below always stays open.",
      hinglish: "Mushkil pahadi chadhai: unche kadam, pattharon ki kataar aur chalta platform par bonus sikke. Neeche ka raasta hamesha khula hai.",
    },
    difficulty: "hard",
    tutorialSteps: [
      {
        hi: "खेलो: पत्थरों से कूदो और चलता प्लेटफ़ॉर्म से बोनस सिक्के लो।",
        en: "Play it: jump the rocks and ride the moving platforms for bonus coins.",
        hinglish: "Khelo: pattharon se koodo aur chalta platform se bonus sikke lo.",
        minutes: 2.5,
      },
      {
        hi: "प्लेटफ़ॉर्म की दूरी या रफ़्तार बदलो — सिक्के फिर भी पहुँच में रहने चाहिए।",
        en: "Change how far or fast a platform travels — the coins should stay reachable.",
        hinglish: "Platform ki doori ya raftaar badlo — sikke phir bhi pahunch me rehne chahiye.",
        minutes: 2,
      },
      {
        hi: "समय बदलो — 120 की जगह 90 या 150 सेकंड करके देखो।",
        en: "Change the timer — try 90 or 150 seconds instead of 120.",
        hinglish: "Samay badlo — 120 ki jagah 90 ya 150 second karke dekho.",
        minutes: 1,
      },
      {
        hi: "जाँच चलाओ, पूरा खेलो, और लिंक भेजकर दोस्त को चुनौती दो।",
        en: "Run the level check, play it through, and challenge a friend with the link.",
        hinglish: "Jaanch chalao, poora khelo, aur link bhej kar dost ko chunauti do.",
        minutes: 2,
      },
    ],
    game: pahadiRasta,
  }),
];

/** Look up a template entry by id. Returns null when unknown. */
export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}

let remixCounter = 0;

/**
 * Deep copy of a template's game for remixing, stamped with a fresh id
 * (`<templateId>-remix-<n>`) and a remix name suffix. Mutating the copy
 * never affects the template or other copies. Returns null for an
 * unknown template id. Pass `newId` to choose the id yourself.
 */
export function templateCopy(id, newId) {
  const template = getTemplate(id);
  if (!template) return null;
  const copy = JSON.parse(JSON.stringify(template.game));
  copy.id = typeof newId === "string" && newId ? newId : `${id}-remix-${++remixCounter}`;
  copy.name = `${template.game.name} (रीमिक्स)`.slice(0, 80);
  return copy;
}

// Wave 9 Task 110: gallery preview data — theme/music of a template for
// its card (swatch + label + listen button). Pure, no DOM.
export function templatePreview(tpl) {
  const settings = (tpl && tpl.game && tpl.game.settings) || {};
  return {
    theme: settings.theme || "gali",
    music: settings.music || "none",
  };
}
