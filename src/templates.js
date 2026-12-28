// Kheluma starter templates (Tasks 25-27, 95-97) — six complete,
// valid, completable games to play/remix. Vanilla JS, no DOM.
// Entry: {id, name:{hi,en,hinglish}, description:{...},

import { SCHEMA_VERSION, TILE_SIZE, TILE, MAX_NAME_CHARS, cleanGameName } from "./schema.js";

const ent = (id, type, x, y, props) => ({ id, type, x, y, ...(props ? { props } : {}) });
const tri = (hi, en, hinglish) => ({ hi, en, hinglish });
const step = (minutes, hi, en, hinglish) => ({ hi, en, hinglish, minutes });

const ESTIMATE_NOTE = tri("यह समय का अंदाज़ा है (लिखा हुआ अनुमान), नापा हुआ समय नहीं।", "Times are a written estimate, not measured.", "Ye samay ka andaaza hai (likha hua andaaza), naapa hua samay nahi.");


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


const monsoonGali = buildGame({
  name: "बारिश वाली गली",
  width: 36,
  height: 14,
  settings: { lives: 5, timeLimitSec: 0, theme: "gali", music: "gali-dhun", musicVolume: 0.6 }, // generous lives, no timer pressure
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 6);
    for (let x = 0; x < width; x += 6) {
      rect("background", x, 8, 4, 5, 6);
      rect("background", x + 1, 7, 2, 1, 1);
    }
    for (let x = 1; x < width; x += 3) set("foreground", x, (x * 7) % 5, 9);
    set("solid", 6, 12, 5);
    row("solid", 12, 15, 11, TILE.ONE_WAY); // awning (stand y=10)
    set("solid", 18, 12, 5);
    rect("solid", 19, 11, 1, 2, 5); // stand y=10
    row("solid", 21, 24, 9, TILE.ONE_WAY); // rooftop (stand y=8)
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "बारिश वाली गली में स्वागत है! सिक्के लो, गड्ढों से कूदकर निकलो।",
      "Welcome to Monsoon Lane! Grab coins and jump over the puddles."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 11),
    ent("hazard-1", "hazard", 11, 12), // puddle
    coin("coin-3", 12, 12),
    coin("coin-4", 13, 10),
    coin("coin-5", 14, 10),
    ent("enemy-1", "enemy", 16, 12, { behaviour: "patrol", range: 1, speed: 40 }),
    coin("coin-6", 22, 8),
    coin("coin-7", 23, 8),
    ent("checkpoint-1", "checkpoint", 26, 12),
    ent("hazard-2", "hazard", 28, 12), // puddle
    coin("coin-8", 30, 12),
    sign("sign-2", 32, 12,
      "मंज़िल पास है! इस बोर्ड का संदेश बदलकर अपना गेम बनाओ।",
      "Almost there! Edit this board's message to make the game yours."),
    ent("goal-1", "goal", 34, 12),
  ],
  rules: [
    { id: "rule-1", when: { event: "coinCollected", count: 5 }, then: { action: "addLife", n: 1 } },
  ],
});


const haveliEscape = buildGame({
  name: "हवेली से भागो",
  width: 40,
  height: 14,
  settings: { lives: 3, timeLimitSec: 180, theme: "haveli", music: "pahad-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 5);
    for (let x = 2; x < width; x += 5) rect("background", x, 4, 1, 9, 8);
    row("background", 0, width - 1, 3, 8);
    for (let x = 4; x < width; x += 5) set("foreground", x, 2, 7);
    set("solid", 7, 12, 4);
    rect("solid", 8, 11, 1, 2, 4); // stand y=10
    row("solid", 10, 13, 9, TILE.ONE_WAY);
    row("solid", 25, 27, 11, TILE.ONE_WAY);
    rect("solid", 28, 0, 1, 12, 5);
    set("solid", 33, 12, 4);
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "पहले ऊपर से चाबी लो, फिर दरवाज़ा खोलकर हवेली से भागो!",
      "First fetch the key from above, then open the door and escape!"),
    coin("coin-1", 5, 12),
    coin("coin-2", 11, 8),
    ent("key-1", "key", 12, 8, { keyId: "haveli" }),
    ent("checkpoint-1", "checkpoint", 14, 12),
    ent("enemy-1", "enemy", 18, 12, { behaviour: "chase", range: 3, speed: 55 }),
    coin("coin-3", 22, 11),
    ent("hazard-1", "hazard", 22, 12), // broken glass
    coin("coin-4", 25, 10),
    coin("coin-5", 26, 10),
    ent("door-1", "door", 28, 12, { keyId: "haveli" }),
    ent("checkpoint-2", "checkpoint", 30, 12),
    sign("sign-2", 31, 12,
      "बाहर निकल आए! मंज़िल आगे है।",
      "You are out! The goal is just ahead."),
    coin("coin-6", 33, 11),
    coin("coin-7", 35, 12),
    ent("goal-1", "goal", 37, 12),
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


const bazaarRun = buildGame({
  name: "बाज़ार सिक्का-दौड़",
  width: 44,
  height: 14,
  settings: { lives: 3, timeLimitSec: 90, theme: "mela", music: "mela-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 7);
    for (let x = 0; x < width; x += 7) {
      rect("background", x, 9, 5, 4, 5);
      row("background", x, x + 4, 8, 3);
    }
    for (let x = 3; x < width; x += 7) set("foreground", x, 7, 3);
    row("solid", 23, 26, 11, TILE.ONE_WAY);
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "90 सेकंड में सिक्के बटोरकर मंज़िल तक पहुँचो! बटन दबाओ तो चलता प्लेटफ़ॉर्म चलेगा।",
      "Collect coins and reach the goal in 90 seconds! The switch starts the moving platform."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    ent("hazard-1", "hazard", 9, 12), // spilled oil
    coin("coin-3", 11, 12),
    coin("coin-4", 12, 12),
    ent("switch-1", "switch", 14, 12, { targetId: "platform-1" }),
    ent("platform-1", "movingPlatform", 16, 10, { axis: "x", distance: 3, speed: 50, wTiles: 3, active: false }),
    coin("coin-5", 17, 9),
    coin("coin-6", 19, 9),
    coin("coin-7", 21, 9),
    coin("coin-8", 24, 10),
    coin("coin-9", 25, 10),
    ent("checkpoint-1", "checkpoint", 28, 12),
    ent("hazard-2", "hazard", 30, 12),
    ent("hazard-3", "hazard", 31, 12),
    coin("coin-10", 33, 12),
    coin("coin-11", 34, 12),
    ent("platform-2", "movingPlatform", 36, 11, { axis: "y", distance: 2, speed: 45, wTiles: 2, active: true }),
    coin("coin-12", 37, 9, 5),
    sign("sign-2", 39, 12,
      "मंज़िल सामने है — दौड़ पूरी करो!",
      "The goal is right there — finish the run!"),
    ent("goal-1", "goal", 41, 12),
  ],
  rules: [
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


const schoolChhat = buildGame({
  name: "स्कूल की छत",
  width: 38,
  height: 14,
  settings: { lives: 6, timeLimitSec: 0, theme: "gali", music: "gali-dhun", musicVolume: 0.6 }, // most generous lives, no timer
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 8);
    rect("background", 0, 5, width, 8, 4);
    for (let x = 2; x < width - 2; x += 5) {
      rect("background", x, 7, 2, 2, 9); // classroom windows
      rect("background", x, 10, 2, 2, 9);
    }
    for (let x = 1; x < width; x += 4) set("foreground", x, 3, 7); // bunting
    set("solid", 8, 12, 4);
    row("solid", 20, 23, 11, TILE.ONE_WAY);
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "स्कूल की छत पर स्वागत है! सिक्के लो, पानी से कूदकर निकलो।",
      "Welcome to the school rooftop! Grab coins and jump over the water."),
    coin("coin-1", 5, 12),
    coin("coin-2", 8, 11),
    ent("hazard-1", "hazard", 13, 12), // leaked water
    coin("coin-3", 17, 12),
    ent("checkpoint-1", "checkpoint", 18, 12),
    coin("coin-4", 21, 10),
    coin("coin-5", 22, 10),
    ent("enemy-1", "enemy", 26, 12, { behaviour: "patrol", range: 1, speed: 35 }),
    ent("hazard-2", "hazard", 31, 12), // leaked water
    sign("sign-2", 34, 12,
      "मंज़िल पास है! बोर्ड का संदेश बदलकर छत को अपनी बनाओ।",
      "Almost there! Edit this board's message to make the rooftop yours."),
    coin("coin-6", 35, 12),
    ent("goal-1", "goal", 36, 12),
  ],
  rules: [
    { id: "rule-1", when: { event: "coinCollected", count: 4 }, then: { action: "addScore", n: 50 } },
  ],
});


const melaRaat = buildGame({
  name: "मेले की रात",
  width: 42,
  height: 14,
  settings: { lives: 4, timeLimitSec: 150, theme: "mela", music: "mela-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 9);
    for (let x = 0; x < width; x += 8) {
      rect("background", x, 9, 6, 4, 3); // stall fronts
      row("background", x, x + 5, 8, 7); // stall awnings
    }
    rect("background", 20, 1, 1, 7, 8); // ferris-wheel mast
    row("background", 16, 24, 2, 8);
    for (let x = 2; x < width; x += 4) set("foreground", x, 4, 7); // lights
    row("solid", 16, 18, 11, TILE.ONE_WAY);
    rect("solid", 30, 0, 1, 12, 3);
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "मेले की रात है! दुकान के नीचे से चाबी लो, फिर दरवाज़ा खोलो।",
      "It is fair night! Take the key under the stall awning, then open the door."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    ent("hazard-1", "hazard", 9, 12), // spilled diya oil
    coin("coin-3", 13, 12),
    ent("checkpoint-1", "checkpoint", 14, 12),
    coin("coin-7", 17, 10),
    ent("key-1", "key", 17, 12, { keyId: "mela" }),
    ent("enemy-1", "enemy", 23, 12, { behaviour: "patrol", range: 2, speed: 45 }),
    coin("coin-4", 28, 12),
    ent("door-1", "door", 30, 12, { keyId: "mela" }),
    ent("checkpoint-2", "checkpoint", 32, 12),
    coin("coin-5", 33, 12),
    ent("hazard-2", "hazard", 35, 12), // spilled diya oil
    sign("sign-2", 38, 12,
      "दरवाज़ा खुल गया! मंज़िल आगे है।",
      "The door is open! The goal is just ahead."),
    coin("coin-6", 39, 12),
    ent("goal-1", "goal", 40, 12),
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


const pahadiRasta = buildGame({
  name: "पहाड़ी रास्ता",
  width: 46,
  height: 14,
  settings: { lives: 4, timeLimitSec: 120, theme: "pahad", music: "pahad-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 13, 4);
    for (let x = 0; x < width; x += 11) {
      rect("background", x + 4, 3, 3, 10, 6);
      rect("background", x + 2, 6, 7, 7, 6);
      rect("background", x, 9, 11, 4, 6);
    }
    for (let x = 5; x < width; x += 9) set("foreground", x, 5, 3);
    set("solid", 8, 12, 6);
    rect("solid", 9, 11, 1, 2, 6);
    set("solid", 32, 12, 6);
    rect("solid", 33, 11, 1, 2, 6);
  },
  entities: [
    ent("start-1", "start", 1, 12),
    sign("sign-1", 3, 12,
      "पहाड़ी रास्ता मुश्किल है! पत्थरों से कूदो, चलते प्लेटफ़ॉर्म से बोनस सिक्के लो।",
      "The mountain path is hard! Jump the rocks, ride the moving platforms for bonus coins."),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    coin("coin-3", 9, 10),
    ent("hazard-1", "hazard", 13, 12),
    ent("hazard-2", "hazard", 14, 12),
    coin("coin-4", 16, 12),
    ent("platform-1", "movingPlatform", 18, 10, { axis: "x", distance: 3, speed: 50, wTiles: 3, active: true }),
    coin("coin-5", 19, 9),
    coin("coin-6", 21, 9),
    coin("coin-7", 23, 9),
    ent("checkpoint-1", "checkpoint", 24, 12),
    ent("enemy-1", "enemy", 27, 12, { behaviour: "patrol", range: 1, speed: 55 }),
    coin("coin-8", 30, 12),
    coin("coin-9", 33, 10),
    ent("hazard-3", "hazard", 37, 12),
    ent("hazard-4", "hazard", 38, 12),
    ent("platform-2", "movingPlatform", 40, 11, { axis: "y", distance: 2, speed: 45, wTiles: 2, active: true }),
    coin("coin-10", 41, 10, 5),
    sign("sign-2", 42, 12,
      "चोटी पास है — आख़िरी दौड़!",
      "The summit is close — final run!"),
    coin("coin-11", 43, 12),
    ent("goal-1", "goal", 44, 12),
  ],
  rules: [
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
    name: tri("बारिश वाली गली", "Monsoon Lane", "Baarish Wali Gali"),
    description: tri("पहला गेम बनाने के लिए आसान गली: सिक्के, गड्ढे और छतें। नीचे दिए कदमों से इसे अपना बनाओ।", "An easy lane for your first game: coins, puddles and rooftops. Follow the steps to make it yours.", "Pehla game banane ke liye aasan gali: sikke, gaddhe aur chhatein. Neeche diye kadmon se ise apna banao."),
    difficulty: "easy",
    tutorialSteps: [
      step(1, "पहले गेम खेलकर देखो — सिक्के लो और मंज़िल तक पहुँचो।", "Play the game first — collect coins and reach the goal.", "Pehle game khel kar dekho — sikke lo aur manzil tak pahuncho."),
      step(2, "एक सिक्का चुनकर उसकी जगह बदलो, या नया सिक्का लगाओ।", "Pick a coin and move it, or place a new coin of your own.", "Ek sikka chun kar uski jagah badlo, ya naya sikka lagao."),
      step(1.5, "मंज़िल को किसी नई जगह पर रखो और फिर से खेलकर जाँचो।", "Move the goal to a new spot, then play again to check it still works.", "Manzil ko kisi nayi jagah par rakho aur phir se khel kar jaancho."),
      step(2, "एक बोर्ड लगाओ और उस पर अपना संदेश लिखो।", "Add a signboard and write your own message on it.", "Ek board lagao aur us par apna sandesh likho."),
      step(1.5, "पूरा गेम शुरू से खेलो — हर सिक्का और मंज़िल मिलनी चाहिए।", "Play the whole game from the start — every coin and the goal should be reachable.", "Poora game shuru se khelo — har sikka aur manzil milni chahiye."),
      step(1, "गेम का लिंक बनाकर दोस्त को भेजो — तुम्हारा पहला गेम तैयार है!", "Create the game link and send it to a friend — your first game is ready!", "Game ka link bana kar dost ko bhejo — tumhara pehla game taiyaar hai!"),
    ],
    game: monsoonGali,
  }),
  entry({
    id: "haveli-escape",
    name: tri("हवेली से भागो", "Escape the Haveli", "Haveli Se Bhaago"),
    description: tri("चाबी ऊपर है, दुश्मन रास्ते में है, दरवाज़ा आगे है। चाबी लो, दुश्मन से बचो, भाग निकलो।", "The key is up high, an enemy is on patrol, and the door is ahead. Grab the key, dodge the enemy, escape.", "Chaabi upar hai, dushman raaste me hai, darwaza aage hai. Chaabi lo, dushman se bacho, bhaag niklo."),
    difficulty: "medium",
    tutorialSteps: [
      step(2, "खेलो: पहले बालकनी से चाबी लो, फिर दरवाज़ा खोलो।", "Play it: fetch the key from the balcony, then open the door.", "Khelo: pehle balcony se chaabi lo, phir darwaza kholo."),
      step(2, "दुश्मन की रफ़्तार या घूमने की दूरी बदलकर खेल आसान या मुश्किल बनाओ।", "Change the enemy's speed or patrol range to make it easier or harder.", "Dushman ki raftaar ya ghoomne ki doori badal kar khel aasan ya mushkil banao."),
      step(2, "चाबी को किसी और जगह छिपाओ — पर दरवाज़े से पहले ही रखना।", "Hide the key somewhere new — but keep it before the door.", "Chaabi ko kisi aur jagah chhipao — par darwaze se pehle hi rakhna."),
      step(2, "जाँच चलाओ और फिर पूरा खेलकर लिंक भेजो।", "Run the level check, play it through, then share the link.", "Jaanch chalao aur phir poora khel kar link bhejo."),
    ],
    game: haveliEscape,
  }),
  entry({
    id: "bazaar-coin-run",
    name: tri("बाज़ार सिक्का-दौड़", "Bazaar Coin Run", "Bazaar Sikka-Daud"),
    description: tri("समय की दौड़ है: बटन दबाकर चलता प्लेटफ़ॉर्म चलाओ, सिक्के बटोरो, 90 सेकंड में मंज़िल तक पहुँचो।", "A race against the clock: start the moving platform with the switch, collect the coins, and reach the goal in 90 seconds.", "Samay ki daud hai: button daba kar chalta platform chalao, sikke batoro, 90 second me manzil tak pahuncho."),
    difficulty: "hard",
    tutorialSteps: [
      step(2, "खेलो: बटन दबाकर प्लेटफ़ॉर्म चलाओ और सिक्के बटोरो।", "Play it: press the switch to start the platform and sweep the coins.", "Khelo: button daba kar platform chalao aur sikke batoro."),
      step(1, "समय बदलो — 90 की जगह 60 या 120 सेकंड करके देखो।", "Change the timer — try 60 or 120 seconds instead of 90.", "Samay badlo — 90 ki jagah 60 ya 120 second karke dekho."),
      step(2.5, "सिक्कों की नई लाइन बनाओ या प्लेटफ़ॉर्म की दूरी बदलो।", "Draw a new coin line or change how far the platform travels.", "Sikkon ki nayi line banao ya platform ki doori badlo."),
      step(2, "जाँच चलाओ, पूरा खेलो, और लिंक भेजकर दोस्त को चुनौती दो।", "Run the level check, play it through, and challenge a friend with the link.", "Jaanch chalao, poora khelo, aur link bhej kar dost ko chunauti do."),
    ],
    game: bazaarRun,
  }),
  entry({
    id: "school-ki-chhat",
    name: tri("स्कूल की छत", "School Rooftop", "School Ki Chhat"),
    description: tri("आसान छत की दौड़: छोटी कूद, सिक्के और पानी के गड्ढे। पहला गेम बनाने के लिए बढ़िया।", "An easy rooftop run: small jumps, coins and water puddles. Great for a first game.", "Aasan chhat ki daud: chhoti kood, sikke aur paani ke gaddhe. Pehla game banane ke liye badhiya."),
    difficulty: "easy",
    tutorialSteps: [
      step(1, "पहले छत पर खेलकर देखो — सिक्के लो और मंज़िल तक पहुँचो।", "Play on the rooftop first — collect coins and reach the goal.", "Pehle chhat par khel kar dekho — sikke lo aur manzil tak pahuncho."),
      step(2, "एक सिक्का चुनकर उसकी जगह बदलो, या टंकी की छाँव पर नया सिक्का लगाओ।", "Pick a coin and move it, or place a new coin on the tank shade.", "Ek sikka chun kar uski jagah badlo, ya tanki ki chhaanv par naya sikka lagao."),
      step(2, "एक बोर्ड लगाओ और उस पर अपनी कक्षा का नाम लिखो।", "Add a signboard and write your class name on it.", "Ek board lagao aur us par apni kaksha ka naam likho."),
      step(1.5, "पूरा गेम शुरू से खेलो — हर सिक्का और मंज़िल मिलनी चाहिए।", "Play the whole game from the start — every coin and the goal should be reachable.", "Poora game shuru se khelo — har sikka aur manzil milni chahiye."),
      step(1, "गेम का लिंक बनाकर दोस्त को भेजो — तुम्हारी छत तैयार है!", "Create the game link and send it to a friend — your rooftop is ready!", "Game ka link bana kar dost ko bhejo — tumhari chhat taiyaar hai!"),
    ],
    game: schoolChhat,
  }),
  entry({
    id: "mela-ki-raat",
    name: tri("मेले की रात", "Night at the Mela", "Mele Ki Raat"),
    description: tri("चाबी दुकान की छोटी छत के नीचे है, दुश्मन बीच में है, दरवाज़ा आगे है। चाबी लो, दरवाज़ा खोलो, मेले से बाहर निकलो।", "The key is under the small stall roof, an enemy is in the middle, and the door is ahead. Take the key, open the door, and get out of the fair.", "Chaabi dukaan ki chhoti chhat ke neeche hai, dushman beech me hai, darwaza aage hai. Chaabi lo, darwaza kholo, mele se baahar niklo."),
    difficulty: "medium",
    tutorialSteps: [
      step(2, "खेलो: पहले दुकान के नीचे से चाबी लो, फिर दरवाज़ा खोलो।", "Play it: take the key from under the stall, then open the door.", "Khelo: pehle dukaan ke neeche se chaabi lo, phir darwaza kholo."),
      step(2, "दुश्मन की रफ़्तार या घूमने की दूरी बदलकर खेल आसान या मुश्किल बनाओ।", "Change the enemy's speed or patrol range to make it easier or harder.", "Dushman ki raftaar ya ghoomne ki doori badal kar khel aasan ya mushkil banao."),
      step(2, "चाबी को किसी और दुकान पर छिपाओ — पर दरवाज़े से पहले ही रखना।", "Hide the key at a different stall — but keep it before the door.", "Chaabi ko kisi aur dukaan par chhipao — par darwaze se pehle hi rakhna."),
      step(2, "जाँच चलाओ और फिर पूरा खेलकर लिंक भेजो।", "Run the level check, play it through, then share the link.", "Jaanch chalao aur phir poora khel kar link bhejo."),
    ],
    game: melaRaat,
  }),
  entry({
    id: "pahadi-rasta",
    name: tri("पहाड़ी रास्ता", "Mountain Path", "Pahadi Rasta"),
    description: tri("मुश्किल पहाड़ी चढ़ाई: ऊँची कूद, बड़े पत्थर और चलते प्लेटफ़ॉर्म पर बोनस सिक्के। नीचे का रास्ता हमेशा खुला है।", "A hard mountain climb: high jumps, big rocks and bonus coins on moving platforms. The path below always stays open.", "Mushkil pahadi chadhai: unchi kood, bade patthar aur chalte platform par bonus sikke. Neeche ka raasta hamesha khula hai."),
    difficulty: "hard",
    tutorialSteps: [
      step(2.5, "खेलो: पत्थरों से कूदो और चलते प्लेटफ़ॉर्म से बोनस सिक्के लो।", "Play it: jump the rocks and ride the moving platforms for bonus coins.", "Khelo: pattharon se koodo aur chalta platform se bonus sikke lo."),
      step(2, "प्लेटफ़ॉर्म की दूरी या रफ़्तार बदलो — सिक्के फिर भी पहुँच में रहने चाहिए।", "Change how far or fast a platform travels — the coins should stay reachable.", "Platform ki doori ya raftaar badlo — sikke phir bhi pahunch me rehne chahiye."),
      step(1, "समय बदलो — 120 की जगह 90 या 150 सेकंड करके देखो।", "Change the timer — try 90 or 150 seconds instead of 120.", "Samay badlo — 120 ki jagah 90 ya 150 second karke dekho."),
      step(2, "जाँच चलाओ, पूरा खेलो, और लिंक भेजकर दोस्त को चुनौती दो।", "Run the level check, play it through, and challenge a friend with the link.", "Jaanch chalao, poora khelo, aur link bhej kar dost ko chunauti do."),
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
  const suffix = " (रीमिक्स)";
  copy.name =
    (cleanGameName(template.game.name, MAX_NAME_CHARS - [...suffix].length) || "मेरा गेम") + suffix;
  return copy;
}

export function templatePreview(tpl) {
  const settings = (tpl && tpl.game && tpl.game.settings) || {};
  return {
    theme: settings.theme || "gali",
    music: settings.music || "none",
  };
}
