// Task 49: keyboard-only editor path (src/editor-keys.js) — pure logic,
// intent objects out, no DOM. Includes applying intents through the
// real editor core to prove the shapes match editor.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmptyGame } from "../src/schema.js";
import {
  createEditor, paintTile, eraseTile, fillTiles, placeEntity,
  removeEntityAt, undo, redo, getTile, entityAt, LAYERS, ENTITY_PALETTE,
} from "../src/editor.js";
import {
  createEditorKeysState, handleEditorKey, cursorLabel, announcementFor,
  helpText, EDITOR_KEY_HELP, BRUSHES, ENTITY_CHOICES, currentBrush,
  currentEntity,
} from "../src/editor-keys.js";

const DEVANAGARI = /[ऀ-ॿ]/;
const start = (opts) => createEditorKeysState({ width: 10, height: 6, ...opts });
const press = (state, key) => handleEditorKey(state, key);

test("defaults: cursor (0,0), solid layer, brick brush, start entity", () => {
  const s = start();
  assert.deepEqual(
    { x: s.x, y: s.y, layer: s.layer, brushIndex: s.brushIndex, entityIndex: s.entityIndex },
    { x: 0, y: 0, layer: "solid", brushIndex: 0, entityIndex: 0 });
  assert.equal(currentBrush(s).tile, 1);
  assert.equal(currentEntity(s).type, "start");
  assert.deepEqual(ENTITY_CHOICES.map((e) => e.type),
    ENTITY_PALETTE.map((e) => e.type), "entity cycle mirrors editor palette");
  assert.deepEqual(BRUSHES.map((b) => b.tile), [1, 2, 3]);
});

test("state inputs are clamped/wrapped, never thrown", () => {
  const s = createEditorKeysState({ width: 0, height: -3, x: 99, y: -1, layer: "nope", brushIndex: 7, entityIndex: -1 });
  assert.equal(s.width, 1);
  assert.equal(s.height, 1);
  assert.equal(s.x, 0);
  assert.equal(s.y, 0);
  assert.equal(s.layer, "solid");
  assert.equal(s.brushIndex, 7 % BRUSHES.length);
  assert.equal(s.entityIndex, ENTITY_CHOICES.length - 1);
  assert.equal(createEditorKeysState().width, 20);
  assert.equal(createEditorKeysState(null).height, 12);
});

test("arrows and WASD move the cursor, intent reports the delta", () => {
  let s = start({ x: 5, y: 3 });
  for (const [key, dx, dy] of [
    ["ArrowLeft", -1, 0], ["ArrowRight", 1, 0],
    ["ArrowUp", 0, -1], ["ArrowDown", 0, 1],
    ["a", -1, 0], ["D", 1, 0], ["w", 0, -1], ["S", 0, 1],
  ]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "move", key);
    assert.equal(r.intent.moved, true, key);
    assert.equal(r.intent.dx, dx, key);
    assert.equal(r.intent.dy, dy, key);
    assert.equal(r.state.x, 5 + dx, key);
    assert.equal(r.state.y, 3 + dy, key);
    assert.equal(r.preventDefault, true, key);
  }
  // Layout-independent codes work too (input.js convention).
  assert.equal(press(s, { key: "q", code: "KeyA" }).state.x, 4);
  assert.equal(press(s, { key: "", code: "KeyW" }).state.y, 2);
});

test("movement clamps at every edge and announces the edge", () => {
  const corners = [
    [start({ x: 0, y: 0 }), "ArrowLeft"], [start({ x: 0, y: 0 }), "ArrowUp"],
    [start({ x: 9, y: 5 }), "ArrowRight"], [start({ x: 9, y: 5 }), "ArrowDown"],
    [start({ x: 0, y: 3 }), "a"], [start({ x: 5, y: 5 }), "s"],
  ];
  for (const [s, key] of corners) {
    const r = press(s, key);
    assert.equal(r.intent.type, "move", key);
    assert.equal(r.intent.moved, false, key);
    assert.equal(r.state.x, s.x, key);
    assert.equal(r.state.y, s.y, key);
    assert.match(r.announcement.hi, /किनारा/, key);
    assert.match(r.announcement.en, /Edge/, key);
    assert.match(r.announcement.hinglish, /Kinaara/, key);
  }
  // Walking into the wall repeatedly never leaves the grid.
  let s = start({ x: 8, y: 0 });
  for (let i = 0; i < 5; i++) s = press(s, "ArrowRight").state;
  assert.equal(s.x, 9);
});

test("Home/End jump to row start/end", () => {
  const s = start({ x: 4, y: 2 });
  assert.equal(press(s, "Home").state.x, 0);
  assert.equal(press(s, "End").state.x, 9);
  assert.equal(press(s, "End").state.y, 2);
  assert.equal(press(start({ x: 0 }), "Home").intent.moved, false);
});

test("Enter/Space paint, E erases, F fills — with layer and brush tile", () => {
  const s = start({ x: 3, y: 2, layer: "foreground", brushIndex: 1 });
  for (const key of ["Enter", " ", { key: "", code: "Space" }]) {
    assert.deepEqual(press(s, key).intent,
      { type: "paint", layer: "foreground", x: 3, y: 2, tile: 2 }, JSON.stringify(key));
  }
  assert.deepEqual(press(s, "e").intent,
    { type: "erase", layer: "foreground", x: 3, y: 2, tile: 0 });
  assert.deepEqual(press(s, { key: "", code: "KeyE" }).intent.type, "erase");
  assert.deepEqual(press(s, "F").intent,
    { type: "fill", layer: "foreground", x: 3, y: 2, tile: 2 });
});

test("Shift+Enter places the chosen entity, Shift+E removes one", () => {
  const s = start({ x: 3, y: 2, entityIndex: 1 }); // coin
  assert.deepEqual(press(s, { key: "Enter", shiftKey: true }).intent,
    { type: "placeEntity", entityType: "coin", x: 3, y: 2 });
  assert.deepEqual(press(s, { key: "E", shiftKey: true }).intent,
    { type: "removeEntity", x: 3, y: 2 });
});

test("1-3 switch layers in editor LAYERS order", () => {
  const s = start();
  LAYERS.forEach((layer, i) => {
    const r = press(s, String(i + 1));
    assert.deepEqual(r.intent, { type: "layer", layer, layerIndex: i });
    assert.equal(r.state.layer, layer);
  });
  assert.equal(press(s, { key: "", code: "Digit3" }).state.layer, "foreground");
  assert.equal(press(s, "4").intent.type, "none");
  // Paint after switching uses the new layer.
  const switched = press(s, "1").state;
  assert.equal(press(switched, "Enter").intent.layer, "background");
});

test("[ ] cycles the brush with wrap-around both ways", () => {
  let s = start();
  const seen = [];
  for (let i = 0; i < BRUSHES.length; i++) {
    const r = press(s, "]");
    s = r.state;
    seen.push(r.intent.tile);
    assert.equal(r.intent.type, "brush");
  }
  assert.deepEqual(seen, [2, 3, 1], "wraps back to brick");
  assert.equal(press(start(), "[").intent.tile, 3, "backwards wraps to decoration");
  assert.equal(press(s, { key: "", code: "BracketRight" }).intent.type, "brush");
});

test("{ } cycles the entity with wrap-around both ways", () => {
  let s = start();
  const types = [];
  for (let i = 0; i < ENTITY_CHOICES.length; i++) {
    const r = press(s, "}");
    s = r.state;
    types.push(r.intent.entityType);
  }
  assert.equal(types[0], "coin");
  assert.equal(types[types.length - 1], "start", "full cycle wraps");
  assert.equal(press(start(), "{").intent.entityType, "switch");
  // Shift+bracket code form (layouts reporting the unshifted key).
  const r = press(start(), { key: "]", code: "BracketRight", shiftKey: true });
  assert.equal(r.intent.type, "entity");
  assert.equal(r.intent.entityType, "coin");
});

test("Ctrl/Cmd+Z undo, Ctrl+Shift+Z and Ctrl+Y redo", () => {
  const s = start({ x: 2, y: 2 });
  assert.equal(press(s, { key: "z", ctrlKey: true }).intent.type, "undo");
  assert.equal(press(s, { key: "z", metaKey: true }).intent.type, "undo");
  assert.equal(press(s, { key: "Z", ctrlKey: true, shiftKey: true }).intent.type, "redo");
  assert.equal(press(s, { key: "y", ctrlKey: true }).intent.type, "redo");
  assert.equal(press(s, { key: "", code: "KeyZ", ctrlKey: true }).intent.type, "undo");
  // Bare z/y are not editor keys, and other Ctrl combos pass through.
  assert.equal(press(s, "z").intent.type, "none");
  const save = press(s, { key: "s", ctrlKey: true });
  assert.equal(save.intent.type, "none");
  assert.equal(save.preventDefault, false, "browser Ctrl+S untouched");
});

test("? opens help (also Shift+/), listing is trilingual", () => {
  const s = start();
  for (const key of ["?", { key: "/", shiftKey: true }, { key: "", code: "Slash", shiftKey: true }]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "help", JSON.stringify(key));
    assert.equal(r.intent.help, EDITOR_KEY_HELP);
    assert.equal(r.preventDefault, true);
  }
  assert.ok(EDITOR_KEY_HELP.length >= 10);
  for (const row of EDITOR_KEY_HELP) {
    assert.ok(row.keys.length > 0);
    assert.match(row.hi, DEVANAGARI, row.keys);
    assert.ok(row.en.length > 0 && row.hinglish.length > 0, row.keys);
    assert.doesNotMatch(row.hinglish, DEVANAGARI, row.keys);
  }
  const joined = EDITOR_KEY_HELP.map((r) => r.keys).join(" ");
  for (const k of ["Enter", "E", "F", "1", "[ ]", "Ctrl+Z", "?"]) {
    assert.ok(joined.includes(k), `help mentions ${k}`);
  }
  assert.equal(helpText("hi").length, EDITOR_KEY_HELP.length);
  assert.match(helpText("hi")[0], DEVANAGARI);
  assert.match(helpText("en")[0], /Move/);
  assert.match(helpText("hinglish")[0], /chalaao/);
  assert.deepEqual(helpText("xx"), helpText("hi"), "unknown lang falls back to Hindi");
});

test("unknown keys, Alt combos and empty input are inert", () => {
  const s = start({ x: 2, y: 2 });
  for (const key of ["q", "F5", "Tab", "Escape", { key: "a", altKey: true }, "", null, undefined, 42]) {
    const r = press(s, key);
    assert.equal(r.intent.type, "none", JSON.stringify(key));
    assert.equal(r.preventDefault, false, JSON.stringify(key));
    assert.equal(r.state.x, 2);
    assert.equal(r.state.y, 2);
  }
});

test("input state is never mutated; stale states are re-clamped", () => {
  const s = start({ x: 5, y: 3 });
  const snapshot = { ...s };
  press(s, "ArrowRight");
  press(s, "]");
  press(s, "1");
  assert.deepEqual(s, snapshot);
  // Cursor left outside a shrunk level: handled, clamped back in.
  const stale = { width: 4, height: 4, x: 9, y: 9, layer: "solid", brushIndex: 0, entityIndex: 0 };
  const r = press(stale, "Enter");
  assert.deepEqual([r.intent.x, r.intent.y], [3, 3]);
});

test("cursorLabel and announcements are trilingual aria-live strings", () => {
  const s = start({ x: 2, y: 1, layer: "solid", brushIndex: 0, entityIndex: 5 }); // goal
  const label = cursorLabel(s);
  assert.match(label.hi, DEVANAGARI);
  assert.match(label.hi, /कॉलम 3, पंक्ति 2/, "1-based position for humans");
  assert.match(label.en, /column 3, row 2/);
  assert.match(label.en, /Ground/);
  assert.match(label.en, /Goal/);
  assert.doesNotMatch(label.hinglish, DEVANAGARI);
  assert.match(label.hinglish, /Manzil/);

  for (const key of ["ArrowRight", "Enter", "e", "F", "2", "]", "}",
    { key: "Enter", shiftKey: true }, { key: "E", shiftKey: true },
    { key: "z", ctrlKey: true }, { key: "y", ctrlKey: true }, "?"]) {
    const r = press(s, key);
    assert.equal(r.announcement.ariaLive, "polite", JSON.stringify(key));
    assert.match(r.announcement.hi, DEVANAGARI, JSON.stringify(key));
    assert.ok(r.announcement.en.length > 0, JSON.stringify(key));
    assert.doesNotMatch(r.announcement.hinglish, DEVANAGARI, JSON.stringify(key));
  }
  // No intent -> the cursor itself is announced.
  assert.equal(announcementFor(s).hi, label.hi);
});

test("intents apply cleanly through the real editor core", () => {
  const editor = createEditor(createEmptyGame({ name: "कीबोर्ड", width: 10, height: 6 }));
  let s = createEditorKeysState({ width: 10, height: 6, x: 2, y: 4 });
  const apply = (key) => {
    const r = handleEditorKey(s, key);
    s = r.state;
    const i = r.intent;
    if (i.type === "paint") paintTile(editor, i.layer, i.x, i.y, i.tile);
    if (i.type === "erase") eraseTile(editor, i.layer, i.x, i.y);
    if (i.type === "fill") fillTiles(editor, i.layer, i.x, i.y, i.tile);
    if (i.type === "placeEntity") placeEntity(editor, i.entityType, i.x, i.y);
    if (i.type === "removeEntity") removeEntityAt(editor, i.x, i.y);
    if (i.type === "undo") undo(editor);
    if (i.type === "redo") redo(editor);
    return r;
  };

  apply("Enter"); // brick at (2,4)
  assert.equal(getTile(editor, "solid", 2, 4), 1);
  apply("ArrowRight");
  apply("]"); // one-way brush
  apply("Enter");
  assert.equal(getTile(editor, "solid", 3, 4), 2);
  apply("e");
  assert.equal(getTile(editor, "solid", 3, 4), 0);
  apply("1"); // background layer
  apply("F"); // fill background with one-way tile value
  assert.equal(getTile(editor, "background", 0, 0), 2);
  apply("2");
  apply("}"); // coin
  apply({ key: "Enter", shiftKey: true });
  assert.equal(entityAt(editor, 3, 4)?.type, "coin");
  apply({ key: "E", shiftKey: true });
  assert.equal(entityAt(editor, 3, 4), null);
  apply({ key: "z", ctrlKey: true }); // undo removal -> coin back
  assert.equal(entityAt(editor, 3, 4)?.type, "coin");
  apply({ key: "y", ctrlKey: true }); // redo removal
  assert.equal(entityAt(editor, 3, 4), null);
});
