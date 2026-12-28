// Task 181 (Wave 24): keyboard editor pura test — src/editor-keys.js ke
// har key/action, cursor bounds, modifier, text-input hijack guard
// (Wave 23 fix ka editor hissa), undo/redo keys, palette/tool switch aur
// edge cases. test/editor-keys.test.js (Task 49) ke upar coverage gaps:
// form-control/IME guard, flyer/guardian variant props, exhaustive
// modifier pass-through, garbage state/input, invariant walk.
// Pure logic hai — asal keyboard/screen-reader yahan UNTESTED hai
// (docs/KEYBOARD-EDITOR-TEST.md dekho). Users 0, revenue ₹0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmptyGame } from "../src/schema.js";
import {
  createEditor, paintTile, eraseTile, fillTiles, placeEntity,
  removeEntityAt, undo, redo, getTile, entityAt, LAYERS, ENTITY_PALETTE,
} from "../src/editor.js";
import {
  createEditorKeysState, handleEditorKey, cursorLabel, announcementFor,
  helpText, EDITOR_KEY_HELP, BRUSHES, ENTITY_CHOICES, LAYER_LABELS,
  currentBrush, currentEntity,
} from "../src/editor-keys.js";

const DEVANAGARI = /[ऀ-ॿ]/;
const start = (opts) => createEditorKeysState({ width: 10, height: 6, ...opts });
const press = (state, key) => handleEditorKey(state, key);
const HANDLED = ["move", "paint", "erase", "fill", "placeEntity",
  "removeEntity", "layer", "brush", "entity", "undo", "redo", "help"];

// --- state banana: garbage kabhi crash nahi --------------------------------

test("state: garbage opts par defaults, kabhi throw nahi", () => {
  for (const opts of [undefined, null, 42, "x", true, [], () => {}]) {
    const s = createEditorKeysState(opts);
    assert.deepEqual([s.width, s.height, s.x, s.y, s.layer],
      [20, 12, 0, 0, "solid"], String(opts));
  }
  // Float/NaN/Infinity/string-number integer nahi maane jaate.
  const s = createEditorKeysState({
    width: 10.5, height: NaN, x: 1.5, y: "3",
    brushIndex: Infinity, entityIndex: 2.5, layer: 2,
  });
  assert.deepEqual([s.width, s.height, s.x, s.y, s.brushIndex, s.entityIndex, s.layer],
    [20, 12, 0, 0, 0, 0, "solid"]);
});

test("state: size 1..256 clamp, cursor andar, index wrap (bade/negative bhi)", () => {
  const big = createEditorKeysState({ width: 9999, height: 257, x: 9999, y: 9999 });
  assert.deepEqual([big.width, big.height, big.x, big.y], [256, 256, 255, 255]);
  const neg = createEditorKeysState({
    width: -5, height: 0, x: -9, y: -9, brushIndex: -7, entityIndex: -14,
  });
  assert.deepEqual([neg.width, neg.height, neg.x, neg.y], [1, 1, 0, 0]);
  assert.equal(neg.brushIndex, ((-7 % 3) + 3) % 3);
  assert.equal(neg.entityIndex, ENTITY_CHOICES.length - 1);
  assert.equal(createEditorKeysState({ brushIndex: 300 }).brushIndex, 0);
  for (const layer of LAYERS) {
    assert.equal(createEditorKeysState({ layer }).layer, layer);
  }
  assert.equal(createEditorKeysState({ layer: "SOLID" }).layer, "solid",
    "case-sensitive: galat layer solid par girta hai");
});

test("catalogs frozen hain, har label trilingual hai", () => {
  assert.ok(Object.isFrozen(BRUSHES) && Object.isFrozen(ENTITY_CHOICES));
  assert.ok(Object.isFrozen(EDITOR_KEY_HELP) && Object.isFrozen(LAYER_LABELS));
  for (const b of BRUSHES) {
    assert.ok(Object.isFrozen(b));
    assert.match(b.labelHi, DEVANAGARI);
    assert.ok(b.labelEn && b.labelHinglish);
    assert.doesNotMatch(b.labelHinglish, DEVANAGARI);
  }
  assert.equal(ENTITY_CHOICES.length, ENTITY_PALETTE.length);
  ENTITY_CHOICES.forEach((e, i) => {
    assert.equal(e.type, ENTITY_PALETTE[i].type);
    assert.match(e.labelHi, DEVANAGARI, e.type);
    assert.ok(e.labelEn && e.labelHinglish, e.type);
    assert.doesNotMatch(e.labelHinglish, DEVANAGARI, e.type);
    // Variant props palette se mirror hote hain (Task 181 regression).
    assert.deepEqual(e.props, ENTITY_PALETTE[i].props, e.labelEn);
  });
  for (const layer of LAYERS) {
    assert.match(LAYER_LABELS[layer].hi, DEVANAGARI, layer);
    assert.ok(LAYER_LABELS[layer].en && LAYER_LABELS[layer].hinglish, layer);
  }
  assert.throws(() => { BRUSHES[0].tile = 9; }, TypeError);
});

// --- movement: har key, har disha -------------------------------------------

test("movement: arrows/WASD (chhota-bada)/code-only sab ek jaise", () => {
  const s = start({ x: 5, y: 3 });
  const cases = [
    ["ArrowLeft", -1, 0], ["ArrowRight", 1, 0],
    ["ArrowUp", 0, -1], ["ArrowDown", 0, 1],
    ["a", -1, 0], ["A", -1, 0], ["d", 1, 0], ["D", 1, 0],
    ["w", 0, -1], ["W", 0, -1], ["s", 0, 1], ["S", 0, 1],
    [{ key: "", code: "KeyA" }, -1, 0], [{ key: "", code: "KeyD" }, 1, 0],
    [{ key: "", code: "KeyW" }, 0, -1], [{ key: "", code: "KeyS" }, 0, 1],
    // Doosre layout par physical position (code) kaam karti hai.
    [{ key: "q", code: "KeyA" }, -1, 0],
    // Shift ke saath bhi chalta hai (Caps/Shift+arrow).
    [{ key: "ArrowRight", shiftKey: true }, 1, 0],
    [{ key: "D", shiftKey: true }, 1, 0],
  ];
  for (const [key, dx, dy] of cases) {
    const r = press(s, key);
    assert.equal(r.intent.type, "move", JSON.stringify(key));
    assert.deepEqual([r.intent.dx, r.intent.dy, r.intent.moved], [dx, dy, true]);
    assert.deepEqual([r.state.x, r.state.y], [5 + dx, 3 + dy]);
    assert.equal(r.preventDefault, true);
    assert.match(r.announcement.en, new RegExp(`column ${6 + dx}, row ${4 + dy}`));
  }
  // Movement layer/brush/entity nahi badalta.
  const r = press(start({ x: 1, y: 1, layer: "foreground", brushIndex: 2, entityIndex: 4 }), "d");
  assert.deepEqual([r.state.layer, r.state.brushIndex, r.state.entityIndex],
    ["foreground", 2, 4]);
});

test("bounds: chaaron kinare, chaaron kone, 1x1 grid — bahar kabhi nahi", () => {
  const edges = [
    [start({ x: 0, y: 3 }), "ArrowLeft"], [start({ x: 9, y: 3 }), "ArrowRight"],
    [start({ x: 5, y: 0 }), "ArrowUp"], [start({ x: 5, y: 5 }), "ArrowDown"],
    [start({ x: 0, y: 0 }), "a"], [start({ x: 0, y: 0 }), "w"],
    [start({ x: 9, y: 5 }), "d"], [start({ x: 9, y: 5 }), "s"],
  ];
  for (const [s, key] of edges) {
    const r = press(s, key);
    assert.deepEqual([r.intent.moved, r.intent.dx, r.intent.dy], [false, 0, 0], key);
    assert.deepEqual([r.state.x, r.state.y], [s.x, s.y], key);
    assert.match(r.announcement.hi, /किनारा/, key);
    assert.equal(r.preventDefault, true, "kinare par bhi page scroll ruke");
  }
  // 1x1: har disha kinara hai.
  const one = createEditorKeysState({ width: 1, height: 1 });
  for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"]) {
    const r = press(one, key);
    assert.equal(r.intent.moved, false, key);
    assert.deepEqual([r.state.x, r.state.y], [0, 0], key);
  }
  // Lambi chaal deewar par rukti hai, lapet-ti (wrap) nahi.
  let s = start({ x: 0, y: 0 });
  for (let i = 0; i < 25; i++) s = press(s, "ArrowDown").state;
  assert.equal(s.y, 5);
  for (let i = 0; i < 25; i++) s = press(s, "ArrowLeft").state;
  assert.equal(s.x, 0);
});

test("Home/End: row ke sire, y wahi, sire par moved:false", () => {
  const s = start({ x: 4, y: 2 });
  assert.deepEqual(press(s, "Home").intent,
    { type: "move", x: 0, y: 2, dx: -4, dy: 0, moved: true });
  assert.deepEqual(press(s, "End").intent,
    { type: "move", x: 9, y: 2, dx: 5, dy: 0, moved: true });
  assert.equal(press(start({ x: 9, y: 2 }), "End").intent.moved, false);
  assert.equal(press(start({ x: 0, y: 2 }), "Home").intent.moved, false);
  assert.match(press(start({ x: 0 }), "Home").announcement.en, /Edge/);
  assert.equal(press(s, { key: "End", shiftKey: true }).state.x, 9);
});

// --- paint / erase / fill: har layer x har brush -----------------------------

test("paint/erase/fill: har layer x har brush, sahi tile intent", () => {
  for (const layer of LAYERS) {
    BRUSHES.forEach((brush, brushIndex) => {
      const s = start({ x: 3, y: 2, layer, brushIndex });
      assert.deepEqual(press(s, "Enter").intent,
        { type: "paint", layer, x: 3, y: 2, tile: brush.tile }, `${layer}/${brush.tile}`);
      assert.deepEqual(press(s, "F").intent,
        { type: "fill", layer, x: 3, y: 2, tile: brush.tile }, `${layer}/${brush.tile}`);
      assert.deepEqual(press(s, "e").intent,
        { type: "erase", layer, x: 3, y: 2, tile: 0 }, layer);
    });
  }
});

test("paint keys ke saare roop; erase/fill ke code roop", () => {
  const s = start({ x: 1, y: 1 });
  for (const key of ["Enter", " ", "Spacebar", { key: "", code: "Space" },
    { key: " ", code: "Space" }]) {
    assert.equal(press(s, key).intent.type, "paint", JSON.stringify(key));
  }
  for (const key of ["e", "E", { key: "", code: "KeyE" }]) {
    assert.equal(press(s, key).intent.type, "erase", JSON.stringify(key));
  }
  for (const key of ["f", "F", { key: "F", shiftKey: true }, { key: "", code: "KeyF" }]) {
    assert.equal(press(s, key).intent.type, "fill", JSON.stringify(key));
  }
  // Shift+Space bhi place karta hai (Shift+Enter ka saathi roop).
  assert.equal(press(s, { key: " ", shiftKey: true }).intent.type, "placeEntity");
  assert.equal(press(s, { key: "", code: "Space", shiftKey: true }).intent.type,
    "placeEntity");
});

// --- entity place/remove: har choice, variant ke saath ----------------------

test("placeEntity: har palette choice, flyer/guardian variant props ke saath", () => {
  ENTITY_CHOICES.forEach((choice, entityIndex) => {
    const s = start({ x: 2, y: 4, entityIndex });
    const r = press(s, { key: "Enter", shiftKey: true });
    assert.equal(r.intent.type, "placeEntity", choice.labelEn);
    assert.equal(r.intent.entityType, choice.type, choice.labelEn);
    assert.deepEqual([r.intent.x, r.intent.y], [2, 4]);
    if (choice.props) {
      assert.deepEqual(r.intent.entityProps, choice.props, choice.labelEn);
      assert.notEqual(r.intent.entityProps, choice.props, "copy hai, frozen asal nahi");
    } else {
      assert.equal("entityProps" in r.intent, false, choice.labelEn);
    }
    assert.match(r.announcement.en, new RegExp(`Placed ${choice.labelEn}`));
  });
  // Naam se regression: Flyer/Guardian saada enemy nahi banna chahiye.
  const flyer = ENTITY_CHOICES.findIndex((e) => e.labelEn === "Flyer");
  const guardian = ENTITY_CHOICES.findIndex((e) => e.labelEn === "Guardian");
  assert.deepEqual(
    press(start({ entityIndex: flyer }), { key: "Enter", shiftKey: true }).intent.entityProps,
    { variant: "flyer" });
  assert.deepEqual(
    press(start({ entityIndex: guardian }), { key: "Enter", shiftKey: true }).intent.entityProps,
    { variant: "guardian" });
});

test("removeEntity: Shift+E ke saare roop, bina shift erase hi rahe", () => {
  const s = start({ x: 7, y: 1 });
  for (const key of [{ key: "E", shiftKey: true }, { key: "e", shiftKey: true },
    { key: "", code: "KeyE", shiftKey: true }]) {
    assert.deepEqual(press(s, key).intent,
      { type: "removeEntity", x: 7, y: 1 }, JSON.stringify(key));
  }
  assert.equal(press(s, { key: "E", shiftKey: false }).intent.type, "erase");
});

// --- layer / brush / entity switch ------------------------------------------

test("layer switch: 1-3 key, Digit code, Shift+digit; 0/4-9 inert", () => {
  const s = start({ layer: "solid" });
  LAYERS.forEach((layer, i) => {
    for (const key of [String(i + 1), { key: "", code: `Digit${i + 1}` },
      { key: "!@#".charAt(i), code: `Digit${i + 1}`, shiftKey: true }]) {
      const r = press(s, key);
      assert.deepEqual(r.intent, { type: "layer", layer, layerIndex: i },
        JSON.stringify(key));
      assert.equal(r.state.layer, layer);
      assert.match(r.announcement.en, new RegExp(`Layer: ${LAYER_LABELS[layer].en}`));
    }
  });
  for (const key of ["0", "4", "9", { key: "", code: "Digit0" },
    { key: "", code: "Digit4" }, { key: "", code: "Numpad1" }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.preventDefault, false, JSON.stringify(key));
    assert.equal(r.state.layer, "solid");
  }
  // Wahi layer dobara chunna bhi intent deta hai (announcement ke liye).
  assert.equal(press(s, "2").intent.type, "layer");
  // Layer cursor/brush/entity nahi hilata.
  const r = press(start({ x: 3, y: 3, brushIndex: 1, entityIndex: 2 }), "3");
  assert.deepEqual([r.state.x, r.state.y, r.state.brushIndex, r.state.entityIndex],
    [3, 3, 1, 2]);
});

test("brush cycle: aage-peeche pura chakkar, bracket code roop", () => {
  let s = start();
  const fwd = [];
  for (let i = 0; i < BRUSHES.length; i++) {
    const r = press(s, "]"); s = r.state; fwd.push(r.intent.brushIndex);
  }
  assert.deepEqual(fwd, [1, 2, 0]);
  const back = [];
  for (let i = 0; i < BRUSHES.length; i++) {
    const r = press(s, "["); s = r.state; back.push(r.intent.brushIndex);
  }
  assert.deepEqual(back, [2, 1, 0]);
  assert.equal(press(start(), { key: "", code: "BracketLeft" }).intent.brushIndex, 2);
  assert.equal(press(start(), { key: "", code: "BracketRight" }).intent.brushIndex, 1);
  // Brush badalne ke baad paint naya tile use karta hai.
  const switched = press(start(), "]").state;
  assert.equal(press(switched, "Enter").intent.tile, 2);
  assert.match(press(start(), "]").announcement.en, /Brush: Platform/);
});

test("entity cycle: aage-peeche pura chakkar (13), Shift+bracket code roop", () => {
  let s = start();
  const fwd = [];
  for (let i = 0; i < ENTITY_CHOICES.length; i++) {
    const r = press(s, "}"); s = r.state; fwd.push(r.intent.entityIndex);
    assert.equal(r.intent.entityType, ENTITY_CHOICES[r.intent.entityIndex].type);
  }
  assert.deepEqual(fwd, [...ENTITY_CHOICES.keys()].slice(1).concat(0));
  const back = [];
  for (let i = 0; i < ENTITY_CHOICES.length; i++) {
    const r = press(s, "{"); s = r.state; back.push(r.intent.entityIndex);
  }
  assert.equal(back[back.length - 1], 0, "peeche pura chakkar wapas start par");
  assert.equal(back[0], ENTITY_CHOICES.length - 1);
  // Shift+bracket: key unshifted report ho tab bhi entity cycle.
  assert.equal(press(start(), { key: "]", code: "BracketRight", shiftKey: true })
    .intent.type, "entity");
  assert.equal(press(start(), { key: "[", code: "BracketLeft", shiftKey: true })
    .intent.entityIndex, ENTITY_CHOICES.length - 1);
  assert.match(press(start(), "}").announcement.en, /Thing: Coin \(Shift\+Enter/);
});

// --- undo / redo keys ---------------------------------------------------------

test("undo/redo: Ctrl/Cmd, Shift, caps, code-only — saare roop", () => {
  const s = start({ x: 2, y: 2 });
  for (const key of [{ key: "z", ctrlKey: true }, { key: "Z", ctrlKey: true },
    { key: "z", metaKey: true }, { key: "", code: "KeyZ", ctrlKey: true },
    { key: "", code: "KeyZ", metaKey: true }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "undo", JSON.stringify(key));
    assert.equal(r.preventDefault, true);
    assert.deepEqual([r.state.x, r.state.y], [2, 2], "undo cursor nahi hilata");
  }
  for (const key of [{ key: "Z", ctrlKey: true, shiftKey: true },
    { key: "z", metaKey: true, shiftKey: true },
    { key: "", code: "KeyZ", ctrlKey: true, shiftKey: true },
    { key: "y", ctrlKey: true }, { key: "Y", ctrlKey: true },
    { key: "y", metaKey: true }, { key: "", code: "KeyY", ctrlKey: true },
    { key: "Y", ctrlKey: true, shiftKey: true }]) {
    assert.equal(press(s, key).intent.type, "redo", JSON.stringify(key));
  }
  assert.match(press(s, { key: "z", ctrlKey: true }).announcement.en, /Undone/);
  assert.match(press(s, { key: "y", ctrlKey: true }).announcement.en, /Redone/);
  // Bina Ctrl ke z/y editor keys nahi hain.
  for (const key of ["z", "Z", "y", "Y", { key: "Z", shiftKey: true }]) {
    assert.equal(press(s, key).intent.type, "none", JSON.stringify(key));
  }
});

test("modifier pass-through: Ctrl/Alt combo browser ke rehte hain", () => {
  const s = start({ x: 2, y: 2 });
  const combos = [
    { key: "s", ctrlKey: true }, { key: "a", ctrlKey: true },
    { key: "ArrowLeft", ctrlKey: true }, { key: "Home", ctrlKey: true },
    { key: "Enter", ctrlKey: true }, { key: "1", ctrlKey: true },
    { key: "[", ctrlKey: true }, { key: "?", ctrlKey: true },
    { key: "e", metaKey: true }, { key: "f", ctrlKey: true },
    { key: "a", altKey: true }, { key: "Enter", altKey: true },
    { key: "1", altKey: true }, { key: "?", altKey: true },
    { key: "z", ctrlKey: true, altKey: true },
    { key: "ArrowDown", altKey: true },
  ];
  for (const key of combos) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.preventDefault, false, JSON.stringify(key));
    assert.deepEqual([r.state.x, r.state.y], [2, 2], JSON.stringify(key));
  }
  assert.equal(press(s, { key: "s", ctrlKey: true }).intent.reason, "ctrl-combo");
  assert.equal(press(s, { key: "a", altKey: true }).intent.reason, "alt-combo");
});

// --- text-input hijack guard (Wave 23, Task 181 regression) ------------------

test("hijack guard: text dabbe/select/contenteditable mein koi key nahi chhinti", () => {
  const s = start({ x: 2, y: 2 });
  const targets = [{ tagName: "INPUT" }, { tagName: "input" },
    { tagName: "TEXTAREA" }, { tagName: "SELECT" },
    { tagName: "DIV", isContentEditable: true }];
  const keys = [
    { key: "a", code: "KeyA" }, { key: "d", code: "KeyD" },
    { key: "w", code: "KeyW" }, { key: "s", code: "KeyS" },
    { key: "e", code: "KeyE" }, { key: "f", code: "KeyF" },
    { key: " ", code: "Space" }, { key: "Enter" },
    { key: "ArrowLeft" }, { key: "1", code: "Digit1" },
    { key: "]", code: "BracketRight" }, { key: "?" },
    { key: "z", ctrlKey: true }, // dabbe ka apna undo bhi salamat
    { key: "E", shiftKey: true },
  ];
  for (const target of targets) {
    for (const key of keys) {
      const r = press(s, { ...key, target });
      assert.equal(r.intent.type, "none", `${target.tagName} ${key.key}`);
      assert.equal(r.intent.reason, "form-control", `${target.tagName} ${key.key}`);
      assert.equal(r.preventDefault, false, `${target.tagName} ${key.key}`);
      assert.deepEqual([r.state.x, r.state.y], [2, 2]);
    }
  }
});

test("hijack guard: focused button/summary/link par Space/Enter activation salamat", () => {
  const s = start({ x: 2, y: 2 });
  for (const tagName of ["BUTTON", "SUMMARY", "A"]) {
    for (const key of [{ key: " ", code: "Space" }, { key: "Enter" },
      { key: "Enter", shiftKey: true }]) {
      const r = press(s, { ...key, target: { tagName } });
      assert.equal(r.intent.type, "none", `${tagName} ${key.key}`);
      assert.equal(r.preventDefault, false, `${tagName} ${key.key}`);
    }
    // Button par arrow/letter ka native kaam nahi — editor chale.
    assert.equal(press(s, { key: "ArrowRight", target: { tagName } }).intent.type,
      "move", tagName);
  }
});

test("hijack guard: canvas/body/garbage target par editor normal chalta hai", () => {
  const s = start({ x: 2, y: 2 });
  for (const target of [{ tagName: "CANVAS" }, { tagName: "BODY" },
    { tagName: "DIV" }, {}, null, "INPUT", 42]) {
    const r = press(s, { key: "d", code: "KeyD", target });
    assert.equal(r.intent.type, "move", JSON.stringify(target));
    assert.equal(r.state.x, 3);
  }
  assert.equal(press(s, { key: "Enter", target: { tagName: "CANVAS" } })
    .intent.type, "paint");
});

test("hijack guard: IME composition (isComposing/Process) mein key inert", () => {
  const s = start({ x: 2, y: 2 });
  for (const key of [{ key: "a", code: "KeyA", isComposing: true },
    { key: "Enter", isComposing: true },
    { key: "Process", code: "KeyA" }, { key: "Process", code: "Space" }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.intent.reason, "composing", JSON.stringify(key));
    assert.equal(r.preventDefault, false);
    assert.deepEqual([r.state.x, r.state.y], [2, 2]);
  }
});

// --- unknown / khaali input ---------------------------------------------------

test("unknown keys inert: reason, preventDefault false, state waisa ka waisa", () => {
  const s = start({ x: 2, y: 2, layer: "foreground", brushIndex: 1, entityIndex: 3 });
  const unknown = ["q", "b", "c", "g", "h", "i", "j", "k", "l", "m", "n",
    "o", "p", "r", "t", "u", "v", "x", "Tab", "Escape", "Backspace",
    "Delete", "PageUp", "PageDown", "F1", "F5", "F12", "CapsLock",
    "Shift", "Control", "Alt", "Meta", "/", ".", ",", "-", "=",
    { key: "Tab", shiftKey: true }, { key: "/", shiftKey: false }];
  for (const key of unknown) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.intent.reason, "unknown-key", JSON.stringify(key));
    assert.equal(r.preventDefault, false, JSON.stringify(key));
    assert.deepEqual(r.state, s, JSON.stringify(key));
  }
});

test("khaali/garbage key input: no-key, crash nahi", () => {
  const s = start({ x: 2, y: 2 });
  for (const key of ["", null, undefined, 42, true, {}, [],
    { key: 42 }, { code: 42 }, { key: null, code: null }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.intent.reason, "no-key", JSON.stringify(key));
    assert.equal(r.preventDefault, false);
    assert.deepEqual([r.state.x, r.state.y], [2, 2]);
  }
});

// --- state suraksha: mutation nahi, stale state ------------------------------

test("input state mutate nahi hota — frozen state par bhi chalta hai", () => {
  const s = Object.freeze(start({ x: 5, y: 3 }));
  for (const key of ["ArrowRight", "]", "}", "1", "Enter", "e", "F", "?",
    { key: "z", ctrlKey: true }, "q"]) {
    const r = press(s, key); // throw kare to test fail
    assert.notEqual(r.state, s, JSON.stringify(key));
  }
  assert.deepEqual({ ...s }, { ...start({ x: 5, y: 3 }) });
});

test("stale/garbage state re-clamp hota hai, crash nahi", () => {
  // Level chhota ho gaya, cursor bahar reh gaya.
  const stale = { width: 4, height: 4, x: 9, y: 9, layer: "solid", brushIndex: 0, entityIndex: 0 };
  assert.deepEqual([press(stale, "Enter").intent.x, press(stale, "Enter").intent.y], [3, 3]);
  assert.equal(press(stale, "ArrowRight").intent.moved, false);
  for (const bad of [null, undefined, 42, "x", {},
    { width: "a", layer: "nope", brushIndex: 99, entityIndex: -99 }]) {
    const r = press(bad, "Enter");
    assert.equal(r.intent.type, "paint", JSON.stringify(bad));
    assert.ok(r.intent.x >= 0 && r.intent.y >= 0);
    assert.ok(LAYERS.includes(r.intent.layer));
  }
  assert.equal(currentBrush(null).tile, 1);
  assert.equal(currentEntity(undefined).type, "start");
  assert.equal(currentBrush({ brushIndex: 4 }).tile, 2);
  assert.equal(currentEntity({ entityIndex: -1 }).type, "switch");
});

// --- label / announcement / help ---------------------------------------------

test("cursorLabel: har layer/brush, 1-based, teeno bhasha", () => {
  for (const layer of LAYERS) {
    const label = cursorLabel(start({ x: 0, y: 0, layer }));
    assert.match(label.hi, /कॉलम 1, पंक्ति 1/, layer);
    assert.match(label.en, new RegExp(`layer ${LAYER_LABELS[layer].en}`), layer);
    assert.doesNotMatch(label.hinglish, DEVANAGARI, layer);
  }
  BRUSHES.forEach((brush, brushIndex) => {
    assert.match(cursorLabel(start({ brushIndex })).en,
      new RegExp(`brush ${brush.labelEn}`));
  });
  const corner = cursorLabel(createEditorKeysState(
    { width: 256, height: 256, x: 255, y: 255, entityIndex: 5 }));
  assert.match(corner.en, /column 256, row 256/);
  assert.match(corner.en, /Goal/);
  assert.match(cursorLabel(null).en, /column 1, row 1/);
});

test("announcementFor: har intent type, unknown par cursor, ariaLive polite", () => {
  const s = start({ x: 2, y: 1 });
  const intents = [
    { type: "move", moved: true }, { type: "move", moved: false },
    { type: "paint" }, { type: "erase" }, { type: "fill" },
    { type: "placeEntity" }, { type: "removeEntity" }, { type: "layer" },
    { type: "brush" }, { type: "entity" }, { type: "undo" },
    { type: "redo" }, { type: "help" },
  ];
  for (const intent of intents) {
    const a = announcementFor(s, intent);
    assert.equal(a.ariaLive, "polite", intent.type);
    assert.match(a.hi, DEVANAGARI, intent.type);
    assert.ok(a.en.length > 0, intent.type);
    assert.doesNotMatch(a.hinglish, DEVANAGARI, intent.type);
  }
  assert.match(announcementFor(s, { type: "move", moved: false }).en, /Edge/);
  assert.doesNotMatch(announcementFor(s, { type: "move", moved: true }).en, /Edge/);
  for (const bad of [null, undefined, {}, { type: "nope" }, "paint", 42]) {
    assert.equal(announcementFor(s, bad).hi, cursorLabel(s).hi, JSON.stringify(bad));
  }
  // Har handled key ki announcement polite + trilingual hai.
  for (const key of ["ArrowRight", "Home", "Enter", "e", "F", "1", "[", "{",
    { key: "Enter", shiftKey: true }, { key: "E", shiftKey: true },
    { key: "z", ctrlKey: true }, { key: "y", ctrlKey: true }, "?"]) {
    const a = press(s, key).announcement;
    assert.equal(a.ariaLive, "polite", JSON.stringify(key));
    assert.match(a.hi, DEVANAGARI, JSON.stringify(key));
    assert.doesNotMatch(a.hinglish, DEVANAGARI, JSON.stringify(key));
  }
});

test("help: har action ki row, teeno bhasha, fallback Hindi", () => {
  const s = start();
  for (const key of ["?", { key: "/", shiftKey: true },
    { key: "", code: "Slash", shiftKey: true }, { key: "?", shiftKey: true }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "help", JSON.stringify(key));
    assert.equal(r.intent.help, EDITOR_KEY_HELP);
    assert.equal(r.preventDefault, true);
    assert.deepEqual([r.state.x, r.state.y], [s.x, s.y], "help state nahi badalta");
  }
  const joined = EDITOR_KEY_HELP.map((r) => r.keys).join(" | ");
  for (const k of ["W A S D", "Enter / Space", "Shift+Enter", "Shift+E",
    "1 / 2 / 3", "[ ]", "{ }", "Home / End", "Ctrl+Z", "Ctrl+Shift+Z", "?"]) {
    assert.ok(joined.includes(k), `help mein ${k}`);
  }
  for (const row of EDITOR_KEY_HELP) {
    assert.match(row.hi, DEVANAGARI, row.keys);
    assert.ok(row.en && row.hinglish, row.keys);
    assert.doesNotMatch(row.hinglish, DEVANAGARI, row.keys);
  }
  assert.equal(helpText().length, EDITOR_KEY_HELP.length);
  assert.deepEqual(helpText("xx"), helpText("hi"));
  assert.deepEqual(helpText(null), helpText("hi"));
  assert.deepEqual(helpText("EN"), helpText("hi"), "bada EN fallback Hindi");
  assert.match(helpText("en")[0], /^← ↑ ↓ → \/ W A S D — Move/);
});

// --- editor core ke saath asal istemaal ---------------------------------------

test("integration: intent editor core par — flyer variant, undo/redo chain", () => {
  const editor = createEditor(createEmptyGame({ name: "कीबोर्ड", width: 10, height: 6 }));
  let s = createEditorKeysState({ width: 10, height: 6, x: 1, y: 4 });
  const apply = (key) => {
    const r = handleEditorKey(s, key);
    s = r.state;
    const i = r.intent;
    if (i.type === "paint") paintTile(editor, i.layer, i.x, i.y, i.tile);
    if (i.type === "erase") eraseTile(editor, i.layer, i.x, i.y);
    if (i.type === "fill") fillTiles(editor, i.layer, i.x, i.y, i.tile);
    if (i.type === "placeEntity") placeEntity(editor, i.entityType, i.x, i.y, i.entityProps);
    if (i.type === "removeEntity") removeEntityAt(editor, i.x, i.y);
    if (i.type === "undo") undo(editor);
    if (i.type === "redo") redo(editor);
    return r;
  };
  // Row paint karo keyboard se.
  apply("Enter"); apply("d"); apply("Enter"); apply("d"); apply("Enter");
  assert.deepEqual([getTile(editor, "solid", 1, 4), getTile(editor, "solid", 2, 4),
    getTile(editor, "solid", 3, 4)], [1, 1, 1]);
  // Flyer tak cycle karke rakho — variant asal mein land ho (Task 181).
  const flyer = ENTITY_CHOICES.findIndex((e) => e.labelEn === "Flyer");
  for (let i = 0; i < flyer; i++) apply("}");
  apply({ key: "Enter", shiftKey: true });
  assert.equal(entityAt(editor, 3, 4)?.type, "enemy");
  assert.equal(entityAt(editor, 3, 4)?.props?.variant, "flyer");
  // Undo chain: flyer gaya, phir teesri eent gayi; redo se dono wapas.
  apply({ key: "z", ctrlKey: true });
  assert.equal(entityAt(editor, 3, 4), null);
  apply({ key: "z", ctrlKey: true });
  assert.equal(getTile(editor, "solid", 3, 4), 0);
  apply({ key: "Z", ctrlKey: true, shiftKey: true });
  assert.equal(getTile(editor, "solid", 3, 4), 1);
  apply({ key: "y", ctrlKey: true });
  assert.equal(entityAt(editor, 3, 4)?.props?.variant, "flyer");
  // Guardian bhi variant ke saath.
  apply("}"); apply("ArrowRight");
  apply({ key: "Enter", shiftKey: true });
  assert.equal(entityAt(editor, 4, 4)?.props?.variant, "guardian");
  apply({ key: "E", shiftKey: true });
  assert.equal(entityAt(editor, 4, 4), null);
});

test("invariant walk: 500 mili-juli keys par cursor hamesha grid ke andar", () => {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d",
    "w", "s", "Home", "End", "Enter", " ", "e", "f", "1", "2", "3",
    "[", "]", "{", "}", "?", "q", "Tab",
    { key: "Enter", shiftKey: true }, { key: "E", shiftKey: true },
    { key: "z", ctrlKey: true }, { key: "y", ctrlKey: true },
    { key: "a", altKey: true }, { key: "a", target: { tagName: "INPUT" } }];
  let seed = 181;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let s = createEditorKeysState({ width: 7, height: 5, x: 3, y: 2 });
  for (let i = 0; i < 500; i++) {
    const r = press(s, keys[Math.floor(rnd() * keys.length)]);
    s = r.state;
    assert.ok(s.x >= 0 && s.x < 7 && s.y >= 0 && s.y < 5, `step ${i}: ${s.x},${s.y}`);
    assert.ok(LAYERS.includes(s.layer), `step ${i}`);
    assert.ok(s.brushIndex >= 0 && s.brushIndex < BRUSHES.length, `step ${i}`);
    assert.ok(s.entityIndex >= 0 && s.entityIndex < ENTITY_CHOICES.length, `step ${i}`);
    assert.ok(HANDLED.includes(r.intent.type) || r.intent.type === "none",
      `step ${i}: ${r.intent.type}`);
    assert.equal(r.preventDefault, r.intent.type !== "none",
      `step ${i}: preventDefault sirf handled key par`);
    assert.equal(r.announcement.ariaLive, "polite", `step ${i}`);
  }
});
