// Kheluma tutorial level series (Wave 13 Task 126) — three small guided
// levels a first-time player finishes in order before remixing a template:
//   1. chalna/koodna (walk + jump over a puddle)
//   2. coin + key-door (collect coins, fetch the key, open the door)
//   3. enemy + switch/platform (jump the guard, press the switch to start
//      the moving platform, bonus coins above, goal on the ground route)
// Vanilla JS, no DOM. Each entry: { id, order, name: {hi,en,hinglish},
//   teaches, description: {hi,en,hinglish}, steps: [{hi,en,hinglish}...], game }
// where game is schema-v1 JSON (see schema.js). Guidance is doubled up:
// `steps` for the UI checklist and Hindi signboards inside the level at
// the spot where each new thing first appears.
//
// Design notes (validator honesty, same rules as templates.js):
// - Every level passes validateLevel() with 0 errors and nothing
//   unreachable. Levels 1-2 also have 0 warnings. Level 3 carries the
//   MOVING_PLATFORM_NOT_MODELED warning by design (the Bazaar pattern):
//   its platform is switch-started, which the validator does not model,
//   so it is a bonus-coin shortcut above a ground route that is fully
//   walkable/jumpable — pressing the switch is taught, riding is never
//   required to finish.
// - Small maps (26-32 wide vs 36-46 for templates), generous lives, no
//   timer: a tutorial must never punish a first-time touch player.
// - Jumps stay gentle (1-tile step, 1-tile hazard) versus the physics
//   limits (~3.34 up / ~4.74 across), with landing runway after each.
// - tutorialLevels() returns a deep copy on every call, so playing or
//   remixing a copy never mutates the series or other copies.

import { SCHEMA_VERSION, TILE_SIZE, TILE } from "./schema.js";

// --- tiny level builder (same shape as templates.js) ------------------------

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
const coin = (id, x, y) => ({ id, type: "coin", x, y });
// Task 171 shell shrink: compact authoring forms, same objects out.
const ent = (id, type, x, y, props) => ({ id, type, x, y, ...(props ? { props } : {}) });
const tri = (hi, en, hinglish) => ({ hi, en, hinglish });

// All three levels: height 12, floor row y=11, standing row y=10.

// --- Level 1: chalna / koodna ------------------------------------------------

const pehlaKadam = buildGame({
  name: "पहला कदम",
  width: 26,
  height: 12,
  settings: { lives: 6, timeLimitSec: 0, theme: "gali", music: "gali-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 11, 6);
    for (let x = 0; x < width; x += 6) rect("background", x, 6, 4, 5, 6);
    // One gentle step up (stand y=9); landing runway x=10..14 keeps the
    // first jump unpunished before the puddle at x=15.
    set("solid", 8, 10, 5);
  },
  entities: [
    ent("start-1", "start", 1, 10),
    sign("sign-1", 2, 10,
      "स्वागत है! दायाँ बटन दबाकर चलो और सिक्के लो।",
      "Welcome! Hold the right button to walk and collect coins."),
    coin("coin-1", 5, 10),
    coin("coin-2", 6, 10),
    coin("coin-3", 8, 9),
    sign("sign-2", 11, 10,
      "आगे पानी का गड्ढा है — कूद बटन दबाकर उसके ऊपर से कूदो!",
      "A puddle is ahead — press the jump button to leap over it!"),
    ent("hazard-1", "hazard", 15, 10), // puddle
    coin("coin-4", 17, 10),
    ent("checkpoint-1", "checkpoint", 19, 10),
    coin("coin-5", 21, 10),
    sign("sign-3", 22, 10,
      "मंज़िल सामने है — तुमने चलना और कूदना सीख लिया!",
      "The goal is right there — you learned to walk and jump!"),
    ent("goal-1", "goal", 24, 10),
  ],
  rules: [
    { id: "rule-1", when: { event: "coinCollected", count: 3 }, then: { action: "addScore", n: 30 } },
  ],
});

// --- Level 2: coin + key-door ------------------------------------------------

const chaabiDarwaaza = buildGame({
  name: "चाबी और दरवाज़ा",
  width: 29,
  height: 12,
  settings: { lives: 5, timeLimitSec: 0, theme: "haveli", music: "pahad-dhun", musicVolume: 0.6 },
  paint({ set, rect, row, width }) {
    row("solid", 0, width - 1, 11, 5);
    for (let x = 2; x < width; x += 5) rect("background", x, 2, 1, 9, 8);
    // Small step with a bonus coin (stand y=9), same jump as Level 1.
    set("solid", 8, 10, 4);
    // The wall: full height, only the door tile (x=20,y=10) opens,
    // and only with the key — there is no way around or over.
    rect("solid", 20, 0, 1, 10, 5);
  },
  entities: [
    ent("start-1", "start", 1, 10),
    sign("sign-1", 2, 10,
      "सिक्के बटोरो और आगे रखी चाबी उठाओ — दरवाज़ा उसी से खुलेगा।",
      "Collect coins and pick up the key ahead — it opens the door."),
    coin("coin-1", 5, 10),
    coin("coin-2", 6, 10),
    coin("coin-3", 8, 9),
    // Key on the main route, well before the door, so a running player
    // cannot jump clean over it and soft-lock at the wall.
    ent("key-1", "key", 12, 10, { keyId: "tutorial" }),
    sign("sign-2", 14, 10,
      "चाबी मिल गई? अब दरवाज़े के पास जाओ, वह खुद खुल जाएगा।",
      "Got the key? Walk up to the door and it will open by itself."),
    ent("checkpoint-1", "checkpoint", 15, 10),
    coin("coin-4", 17, 10),
    coin("coin-5", 18, 10),
    ent("door-1", "door", 20, 10, { keyId: "tutorial" }),
    coin("coin-6", 23, 10),
    sign("sign-3", 25, 10,
      "दरवाज़ा खुल गया! मंज़िल आगे है।",
      "The door is open! The goal is just ahead."),
    ent("goal-1", "goal", 27, 10),
  ],
  rules: [
    {
      id: "rule-1",
      when: { event: "keyCollected" },
      then: {
        action: "showText",
        textHi: "चाबी मिल गई! अब दरवाज़े की ओर जाओ।",
        textEn: "Got the key! Head for the door.",
      },
    },
    { id: "rule-2", when: { event: "doorOpened", doorId: "door-1" }, then: { action: "addScore", n: 50 } },
  ],
});

// --- Level 3: enemy + switch/platform ----------------------------------------

const pehredaarButton = buildGame({
  name: "दुश्मन और बटन",
  width: 32,
  height: 12,
  settings: { lives: 5, timeLimitSec: 0, theme: "mela", music: "mela-dhun", musicVolume: 0.6 },
  paint({ rect, row, width }) {
    row("solid", 0, width - 1, 11, 7);
    for (let x = 0; x < width; x += 8) {
      rect("background", x, 7, 6, 4, 3); // stall fronts
      row("background", x, x + 5, 6, 7); // stall awnings
    }
  },
  entities: [
    ent("start-1", "start", 1, 10),
    sign("sign-1", 2, 10,
      "आगे दुश्मन घूम रहा है — उसके ऊपर से कूदकर निकलो, छूना मत!",
      "An enemy patrols ahead — jump over him, do not touch him!"),
    coin("coin-1", 5, 10),
    coin("coin-2", 6, 10),
    // Slow guard, short leash (x 9..11), clear of spawn and checkpoint.
    ent("enemy-1", "enemy", 10, 10, { behaviour: "patrol", range: 1, speed: 35 }),
    ent("checkpoint-1", "checkpoint", 14, 10),
    sign("sign-2", 15, 10,
      "यह बटन दबाओ (उस पर चलो) — चलता प्लेटफ़ॉर्म चल पड़ेगा!",
      "Press this switch (walk over it) — the moving platform will start!"),
    // Switch starts platform-1 (it begins stopped). The ground route
    // stays open underneath, so the level finishes without riding it.
    ent("switch-1", "switch", 17, 10, { targetId: "platform-1" }),
    ent("platform-1", "movingPlatform", 19, 8, { axis: "x", distance: 3, speed: 50, wTiles: 3, active: false }),
    coin("coin-3", 20, 7),
    coin("coin-4", 22, 7),
    coin("coin-5", 25, 10),
    sign("sign-3", 27, 10,
      "मंज़िल सामने है — तुमने दुश्मन, बटन और प्लेटफ़ॉर्म सीख लिया!",
      "The goal is right there — you learned the enemy, switch and platform!"),
    ent("goal-1", "goal", 30, 10),
  ],
  rules: [
    { id: "rule-1", when: { event: "coinCollected", count: 3 }, then: { action: "addScore", n: 30 } },
  ],
});

// --- catalogue -----------------------------------------------------------------

const LEVELS = [
  {
    id: "tutorial-1-pehla-kadam",
    order: 1,
    name: tri("पहला कदम: चलना और कूदना", "First Step: Walk and Jump", "Pehla Kadam: Chalna aur Koodna"),
    teaches: "walk-jump",
    description: tri("सबसे पहला लेवल: चलो, सिक्के लो, सीढ़ी चढ़ो और गड्ढे के ऊपर से कूदो।", "The very first level: walk, collect coins, climb a step and jump over a puddle.", "Sabse pehla level: chalo, sikke lo, seedhi chadho aur gaddhe ke upar se koodo."),
    steps: [
      tri("दायाँ बटन दबाकर चलो और रास्ते के सिक्के लो।", "Hold the right button to walk and collect the coins on the way.", "Daayaan button daba kar chalo aur raaste ke sikke lo."),
      tri("सीढ़ी के पास कूदो बटन दबाओ और ऊपर का सिक्का लो।", "Press the jump button at the step and grab the coin on top.", "Seedhi ke paas koodo button dabao aur upar ka sikka lo."),
      tri("पानी के गड्ढे से पहले कूदो — गड्ढे में गिरे तो एक जान जाएगी।", "Jump before the puddle — falling in costs one life.", "Paani ke gaddhe se pehle koodo — gaddhe me gire to ek jaan jayegi."),
      tri("चेकपॉइंट वाले झंडे को छुओ, फिर मंज़िल तक पहुँचो।", "Touch the checkpoint flag, then reach the goal.", "Checkpoint wale jhande ko chhuo, phir manzil tak pahuncho."),
    ],
    game: pehlaKadam,
  },
  {
    id: "tutorial-2-chaabi-darwaaza",
    order: 2,
    name: tri("चाबी और दरवाज़ा", "Key and Door", "Chaabi aur Darwaza"),
    teaches: "coin-key-door",
    description: tri("सिक्के बटोरो, चाबी उठाओ और बंद दरवाज़ा खोलकर मंज़िल तक जाओ।", "Collect coins, pick up the key and open the locked door to reach the goal.", "Sikke batoro, chaabi uthao aur band darwaza kholkar manzil tak jao."),
    steps: [
      tri("चलते हुए सिक्के बटोरो — सीढ़ी पर बोनस सिक्का भी है।", "Collect coins as you walk — there is a bonus coin on the step too.", "Chalte hue sikke batoro — seedhi par bonus sikka bhi hai."),
      tri("रास्ते में रखी चाबी उठाओ, बिना चाबी दरवाज़ा नहीं खुलेगा।", "Pick up the key on the path; without it the door will not open.", "Raaste me rakhi chaabi uthao, bina chaabi darwaza nahi khulega."),
      tri("दरवाज़े के बिल्कुल पास जाओ — चाबी से वह खुद खुल जाएगा।", "Walk right up to the door — the key opens it by itself.", "Darwaze ke bilkul paas jao — chaabi se woh khud khul jayega."),
      tri("दरवाज़े के पार सिक्का लो और मंज़िल तक पहुँचो।", "Grab the coin past the door and reach the goal.", "Darwaze ke paar sikka lo aur manzil tak pahuncho."),
    ],
    game: chaabiDarwaaza,
  },
  {
    id: "tutorial-3-pehredaar-button",
    order: 3,
    name: tri("दुश्मन और बटन", "Enemy and Switch", "Dushman aur Button"),
    teaches: "enemy-switch-platform",
    description: tri("दुश्मन के ऊपर से कूदो, बटन दबाकर चलता प्लेटफ़ॉर्म चलाओ और मंज़िल तक जाओ।", "Jump over the enemy, press the switch to start the moving platform, and reach the goal.", "Dushman ke upar se koodo, button dabakar chalta platform chalao aur manzil tak jao."),
    steps: [
      tri("दुश्मन के पास आकर कूदो — उसे छूने से एक जान जाएगी।", "Jump as you reach the enemy — touching him costs one life.", "Dushman ke paas aakar koodo — use chhoone se ek jaan jayegi."),
      tri("चेकपॉइंट वाले झंडे को छुओ ताकि गिरने पर वहीं से शुरू हो।", "Touch the checkpoint flag so you restart from there if you fall.", "Checkpoint wale jhande ko chhuo taaki girne par wahin se shuru ho."),
      tri("बटन पर चलकर उसे दबाओ — चलता प्लेटफ़ॉर्म चल पड़ेगा।", "Walk over the switch to press it — the moving platform will start.", "Button par chal kar use dabao — chalta platform chal padega."),
      tri("चाहो तो प्लेटफ़ॉर्म पर चढ़कर ऊपर के सिक्के लो, फिर मंज़िल तक जाओ। नीचे का रास्ता भी खुला है।", "Ride the platform for the coins above if you like, then reach the goal. The ground path is open too.", "Chaaho to platform par chadh kar upar ke sikke lo, phir manzil tak jao. Neeche ka raasta bhi khula hai."),
    ],
    game: pehredaarButton,
  },
];

/**
 * The 3 tutorial levels in play order, as a fresh deep copy on every
 * call — mutating a returned level never affects the series or other
 * copies.
 */
export function tutorialLevels() {
  return JSON.parse(JSON.stringify(LEVELS));
}

/** Tutorial level ids in play order (completion tracking, Task 132).
 * Task 171: definition tutorial-progress.js mein hai (lazy-load ke
 * liye); yahan se re-export taaki purana import path chale. */
export { TUTORIAL_LEVEL_IDS } from './tutorial-progress.js';
