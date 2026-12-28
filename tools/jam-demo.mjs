// Kheluma jam demo (Wave 16 Task 141) — one theme-agnostic, original
// demo game kept ready as PRACTICE material for a January 2027 game
// jam (see docs/JAM-DEMO.md and docs/GAME-JAM-JAN-2027-CHECKLIST.md).
//
// Honesty first: this is NOT a jam entry and NOT pre-made jam content.
// Jam themes are revealed when a jam starts, and jam rules may forbid
// submitting content made before that. This file is a neutral
// three-act skeleton (shuruaat -> rukawat/chaabi-darwaza -> manzil)
// for practising the Kheluma workflow — play, validate, share,
// export — and for learning how fast a theme can be applied with
// adaptJamDemo(). Whether any of it may be reused inside a jam is
// the jam organizer's call, confirmed before the jam; if the answer
// is no, the game is rebuilt from scratch during the jam and this
// demo stays practice only. Kheluma has 0 users and ₹0 revenue;
// this demo makes no claim otherwise.
//
// Design notes (validator honesty, same bar as src/templates.js):
// - Passes validateLevel() with no errors, no warnings and nothing
//   unreachable. The one moving platform is ACTIVE and tile-aligned,
//   so the validator models the ride to its bonus coins; the ground
//   route underneath stays walkable, so riding is never required.
// - Jumps stay gentle (1-tile step, 1-tile hazards, landing runway
//   after each) versus the physics limits (~3.34 up / ~4.74 across),
//   so the naive scripted novice bot from the template tests (hold
//   right, pulsed jump at hazard/enemy/step) finishes without
//   losing a life — see test/jam-demo.test.js.
// - The key sits ON the main route under a one-way awning, well
//   before its full-height door wall, so a running player cannot
//   jump clean over the key and soft-lock at the door.
// - Theme-neutral on purpose: placeholder signboard text, music
//   "none", generic HUD/end text. Everything a theme would change
//   is listed in JAM_DEMO.adaptationSlots and applied in one call
//   by adaptJamDemo(), which never mutates the demo itself.

import { SCHEMA_VERSION, TILE_SIZE, TILE, THEME_IDS, MUSIC_IDS } from "../src/schema.js";

// --- tiny level builder (same convention as src/templates.js) ---------------
// Layers are flat row-major arrays (schema v1). Solid-layer ids 3-9 are
// solid colour variants; background/foreground ids are decorative only.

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

// --- the demo game: three acts, no theme yet --------------------------------

const jamDemoGame = buildGame({
  name: "जैम डेमो: छोटी यात्रा (थीम बाकी)",
  width: 52,
  height: 14,
  // Generous lives, no timer: a demo should be finishable first try.
  // Theme/music are placeholders — adaptJamDemo() swaps them.
  settings: {
    lives: 5,
    timeLimitSec: 0,
    theme: "gali",
    music: "none",
    musicVolume: 0.6,
    hud: { scoreLabel: "सिक्के" },
    endText: {
      win: "मंज़िल मिल गई! (थीम आने पर ये संदेश बदलेगा)",
      lose: "ओह! फिर कोशिश करो।",
    },
  },
  paint({ set, rect, row, width }) {
    // Neutral ground and abstract arches behind; dots in front. No
    // place, season or story is implied — the theme will supply one.
    row("solid", 0, width - 1, 13, 4);
    for (let x = 2; x < width; x += 6) {
      rect("background", x, 6, 1, 7, 8); // pillar
      rect("background", x + 3, 6, 1, 7, 8);
      row("background", x, x + 3, 5, 8); // arch top
    }
    for (let x = 1; x < width; x += 4) set("foreground", x, 3, 7);
    // Act 1: one gentle step up (stand y=11) with a coin on top.
    set("solid", 7, 12, 6);
    // Act 2: one-way awning over the key (stand y=10); the key itself
    // stays on the main route underneath it.
    row("solid", 19, 21, 11, TILE.ONE_WAY);
    // The door wall: full height, only the door tile (x=32,y=12) opens.
    rect("solid", 32, 0, 1, 12, 5);
  },
  entities: [
    // Act 1 — shuruaat: learn to run, jump, collect.
    { id: "start-1", type: "start", x: 1, y: 12 },
    sign("sign-act1", 3, 12,
      "यह जैम डेमो है — थीम बाद में आएगी। [थीम: यहाँ कहानी की शुरुआत लिखो] सिक्के लो, आगे बढ़ो!",
      "This is a jam demo — the theme comes later. [Theme: write the story opening here] Grab coins and go!"),
    coin("coin-1", 5, 12),
    coin("coin-2", 6, 12),
    coin("coin-3", 7, 11),
    // Landing runway x=8..10 after the step jump; the hazard sits at
    // x=11 so the first jump is never punished (Monsoon lesson).
    { id: "hazard-1", type: "hazard", x: 11, y: 12 },
    coin("coin-4", 12, 12),
    { id: "checkpoint-1", type: "checkpoint", x: 15, y: 12 },
    // Act 2 — rukawat: key, guard, locked door.
    sign("sign-act2", 16, 12,
      "[थीम: यहाँ रुकावट बताओ] छाँव के नीचे चाबी है — लो, रक्षक से बचो, दरवाज़ा खोलो!",
      "[Theme: state the obstacle here] The key is under the awning — take it, dodge the guard, open the door!"),
    coin("coin-5", 18, 12),
    coin("coin-6", 20, 10),
    { id: "key-1", type: "key", x: 20, y: 12, props: { keyId: "jam-demo" } },
    // Guard patrols between key and door (leash x 23..27), clear of
    // both checkpoints, slow enough to jump or outrun.
    { id: "enemy-1", type: "enemy", x: 25, y: 12, props: { behaviour: "patrol", range: 2, speed: 45 } },
    coin("coin-7", 29, 12),
    { id: "door-1", type: "door", x: 32, y: 12, props: { keyId: "jam-demo" } },
    // Act 3 — manzil: checkpoint, last hazard, bonus platform, goal.
    { id: "checkpoint-2", type: "checkpoint", x: 34, y: 12 },
    { id: "hazard-2", type: "hazard", x: 37, y: 12 },
    coin("coin-8", 39, 12),
    // Active, tile-aligned platform: the validator models the ride,
    // so the deck coins are provable. The ground route passes below.
    {
      id: "platform-1", type: "movingPlatform", x: 41, y: 10,
      props: { axis: "x", distance: 3, speed: 50, wTiles: 3, active: true },
    },
    coin("coin-9", 42, 9),
    coin("coin-10", 44, 9, 5),
    coin("coin-11", 46, 12),
    sign("sign-act3", 48, 12,
      "[थीम: यहाँ कहानी का अंत लिखो] मंज़िल सामने है!",
      "[Theme: write the story ending here] The goal is right there!"),
    { id: "goal-1", type: "goal", x: 50, y: 12 },
  ],
  rules: [
    {
      id: "rule-1",
      when: { event: "keyCollected" },
      then: {
        action: "showText",
        textHi: "चाबी मिल गई! अब दरवाज़े की ओर जाओ, रक्षक से बचकर।",
        textEn: "Got the key! Head for the door, and mind the guard.",
      },
    },
    { id: "rule-2", when: { event: "doorOpened", doorId: "door-1" }, then: { action: "addScore", n: 50 } },
    // Jab/Agar/Toh: when coins collected, if 8 or more, then +100 score.
    { id: "rule-3", when: { event: "coinCollected", count: 8 }, then: { action: "addScore", n: 100 } },
  ],
});

// --- catalogue entry ----------------------------------------------------------

export const JAM_DEMO = {
  id: "jam-demo",
  name: {
    hi: "जैम डेमो: छोटी यात्रा (थीम बाकी)",
    en: "Jam Demo: A Short Journey (theme pending)",
    hinglish: "Jam Demo: Chhoti Yatra (theme baaki)",
  },
  description: {
    hi: "थीम-रहित अभ्यास डेमो: शुरुआत, चाबी-दरवाज़ा वाली रुकावट, फिर मंज़िल। यह जैम एंट्री नहीं है — थीम आने पर कहानी, रंग और संगीत बदलकर इसे ढाला जा सकता है, अगर जैम के नियम इजाज़त दें।",
    en: "A theme-free practice demo: an opening, a key-and-door obstacle, then the goal. It is not a jam entry — when a theme arrives, story, colours and music can be adapted onto it, if the jam rules allow.",
    hinglish: "Theme-rahit abhyaas demo: shuruaat, chaabi-darwaza wali rukawat, phir manzil. Ye jam entry nahi hai — theme aane par kahaani, rang aur sangeet badal kar ise dhaala ja sakta hai, agar jam ke niyam ijaazat dein.",
  },
  // Every place a jam theme would touch, in the order to fill them.
  // `field` names the adaptJamDemo() override that sets it.
  adaptationSlots: [
    { slot: "title", field: "name", note: "Game ka naam (max 80 akshar)." },
    { slot: "theme", field: "theme", note: `Background theme id — inme se ek: ${THEME_IDS.join("/")}.` },
    { slot: "music", field: "music", note: `Music loop id — inme se ek: ${MUSIC_IDS.join("/")}.` },
    { slot: "story-opening", field: "signTexts.sign-act1", note: "Act 1 board: kahani ki shuruaat (hi/en, max 120 akshar)." },
    { slot: "story-obstacle", field: "signTexts.sign-act2", note: "Act 2 board: rukawat kya hai (hi/en, max 120 akshar)." },
    { slot: "story-ending", field: "signTexts.sign-act3", note: "Act 3 board: kahani ka ant (hi/en, max 120 akshar)." },
    { slot: "collectible-name", field: "hud.scoreLabel", note: "Sikke HUD me kis naam se dikhein (max 24 akshar); sikke ki tasveer nahi badalti." },
    { slot: "end-text", field: "endText", note: "Jeet/haar ka sandesh (max 120 akshar)." },
  ],
  game: jamDemoGame,
};

// --- theme adaptation ---------------------------------------------------------

const capText = (value, max) =>
  typeof value === "string" && value.trim()
    ? value.trim().slice(0, max).trimEnd()
    : null;

/**
 * Deep copy of the demo with a jam theme applied. Overrides (all
 * optional): { name, theme, music, signTexts: { <signId>: { hi, en } },
 * hud: { scoreLabel }, endText: { win, lose } }.
 *
 * Unknown theme/music ids and empty strings are ignored (the demo
 * placeholder stays), text is trimmed and capped to the schema
 * limits, and the demo itself is never mutated — so an adapted copy
 * is schema-valid whenever the demo is. Layout, entities and rules
 * are untouched: a theme changes story and dressing, not geometry,
 * which is why the validator verdict carries over (the tests prove
 * it on an adapted copy rather than assuming it).
 */
export function adaptJamDemo(overrides = {}) {
  const opts = overrides && typeof overrides === "object" ? overrides : {};
  const copy = JSON.parse(JSON.stringify(jamDemoGame));

  const name = capText(opts.name, 80);
  if (name) copy.name = name;
  if (THEME_IDS.includes(opts.theme)) copy.settings.theme = opts.theme;
  if (MUSIC_IDS.includes(opts.music)) copy.settings.music = opts.music;

  if (opts.signTexts && typeof opts.signTexts === "object") {
    for (const entity of copy.entities) {
      if (entity.type !== "signboard") continue;
      const text = opts.signTexts[entity.id];
      if (!text || typeof text !== "object") continue;
      const hi = capText(text.hi, 120);
      const en = capText(text.en, 120);
      if (hi) entity.props.textHi = hi;
      if (en) entity.props.textEn = en;
    }
  }

  const scoreLabel = capText(opts.hud?.scoreLabel, 24);
  if (scoreLabel) copy.settings.hud = { ...copy.settings.hud, scoreLabel };

  const win = capText(opts.endText?.win, 120);
  const lose = capText(opts.endText?.lose, 120);
  if (win || lose) {
    copy.settings.endText = {
      ...copy.settings.endText,
      ...(win ? { win } : {}),
      ...(lose ? { lose } : {}),
    };
  }

  return copy;
}
