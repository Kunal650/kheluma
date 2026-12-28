// Wave 1 Tasks 7-9: editor paint/erase/fill (3 layers), entity palette,
// undo/redo. Run: node --test test/editor.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  LAYERS,
  ENTITY_TYPES,
  ENTITY_PALETTE,
  createEditor,
  paintTile,
  eraseTile,
  fillTiles,
  getTile,
  placeEntity,
  removeEntity,
  removeEntityAt,
  entityAt,
  undo,
  redo,
  gameHash,
  exportJSON,
} from '../src/editor.js';

function makeGame(width = 10, height = 8) {
  const empty = () => new Array(width * height).fill(0);
  return {
    version: 1,
    name: 'परीक्षण',
    tileSize: 32,
    width,
    height,
    layers: { background: empty(), solid: empty(), foreground: empty() },
    entities: [],
  };
}

const at = (game, layer, x, y) => game.layers[layer][y * game.width + x];

test('palette: 11 contract types + Wave 9 enemy variants, Hindi-first labels', () => {
  assert.deepEqual(ENTITY_TYPES, [
    'start', 'coin', 'key', 'door', 'checkpoint',
    'goal', 'hazard', 'enemy', 'movingPlatform', 'signboard', 'switch',
  ]);
  assert.equal(ENTITY_PALETTE.length, 13);
  assert.deepEqual([...new Set(ENTITY_PALETTE.map((p) => p.type))], ENTITY_TYPES);
  for (const entry of ENTITY_PALETTE) {
    assert.ok(entry.labelHi.length > 0, `${entry.type} has a Hindi label`);
    assert.match(entry.labelHi, /[ऀ-ॿ]/, `${entry.type} labelHi is Devanagari`);
    assert.ok(entry.labelEn.length > 0, `${entry.type} has an English label`);
  }
  const byType = {}; for (const p of ENTITY_PALETTE) byType[p.type] ??= p.labelHi;
  assert.equal(byType.start, 'शुरुआत');
  assert.equal(byType.coin, 'सिक्का');
  assert.equal(byType.key, 'चाबी');
  assert.equal(byType.door, 'दरवाज़ा');
  assert.equal(byType.checkpoint, 'चेकपॉइंट');
  assert.equal(byType.goal, 'मंज़िल');
  assert.equal(byType.hazard, 'ख़तरा');
  assert.equal(byType.enemy, 'दुश्मन');
  assert.equal(byType.movingPlatform, 'चलता प्लेटफ़ॉर्म');
  assert.equal(byType.signboard, 'बोर्ड');
  assert.deepEqual(LAYERS, ['background', 'solid', 'foreground']);
});

test('paint on each of the 3 layers is exact in exported JSON', () => {
  const source = makeGame();
  const editor = createEditor(source);

  assert.equal(paintTile(editor, 'background', 1, 2, 3), true);
  assert.equal(paintTile(editor, 'solid', 4, 5, 1), true);
  assert.equal(paintTile(editor, 'solid', 5, 5, 2), true); // one-way
  assert.equal(paintTile(editor, 'foreground', 9, 7, 9), true);

  const exported = JSON.parse(exportJSON(editor));
  assert.equal(at(exported, 'background', 1, 2), 3);
  assert.equal(at(exported, 'solid', 4, 5), 1);
  assert.equal(at(exported, 'solid', 5, 5), 2);
  assert.equal(at(exported, 'foreground', 9, 7), 9);
  // No bleed across layers, no stray tiles anywhere.
  assert.equal(at(exported, 'solid', 1, 2), 0);
  assert.equal(at(exported, 'background', 4, 5), 0);
  assert.equal(exported.layers.background.filter((t) => t !== 0).length, 1);
  assert.equal(exported.layers.solid.filter((t) => t !== 0).length, 2);
  assert.equal(exported.layers.foreground.filter((t) => t !== 0).length, 1);
  for (const layer of LAYERS) {
    assert.equal(exported.layers[layer].length, exported.width * exported.height);
  }
  // The caller's game object was never mutated (editor deep-copies).
  assert.equal(at(source, 'solid', 4, 5), 0);
  assert.equal(getTile(editor, 'solid', 4, 5), 1);
  // Painting the same tile again is a no-op and records no undo entry.
  const depth = editor.undoStack.length;
  assert.equal(paintTile(editor, 'solid', 4, 5, 1), false);
  assert.equal(editor.undoStack.length, depth);
});

test('erase clears a tile; erasing empty is a no-op', () => {
  const editor = createEditor(makeGame());
  paintTile(editor, 'solid', 2, 2, 1);
  assert.equal(eraseTile(editor, 'solid', 2, 2), true);
  assert.equal(getTile(editor, 'solid', 2, 2), 0);
  const depth = editor.undoStack.length;
  assert.equal(eraseTile(editor, 'solid', 2, 2), false);
  assert.equal(editor.undoStack.length, depth);
  // Erase is undoable like any action.
  assert.equal(undo(editor), true);
  assert.equal(getTile(editor, 'solid', 2, 2), 1);
});

test('fill is bounded: enclosed region only, exact count', () => {
  const game = makeGame(10, 8);
  // Solid border box from (2,2) to (6,5): interior is x 3..5, y 3..4 (6 cells).
  for (let x = 2; x <= 6; x += 1) {
    game.layers.solid[2 * 10 + x] = 1;
    game.layers.solid[5 * 10 + x] = 1;
  }
  for (let y = 2; y <= 5; y += 1) {
    game.layers.solid[y * 10 + 2] = 1;
    game.layers.solid[y * 10 + 6] = 1;
  }
  const editor = createEditor(game);

  const changed = fillTiles(editor, 'solid', 4, 3, 5);
  assert.equal(changed, 6, 'only the 3x2 enclosed interior fills');
  for (let y = 3; y <= 4; y += 1) {
    for (let x = 3; x <= 5; x += 1) assert.equal(getTile(editor, 'solid', x, y), 5);
  }
  // Outside the box and the border itself are untouched.
  assert.equal(getTile(editor, 'solid', 0, 0), 0);
  assert.equal(getTile(editor, 'solid', 9, 7), 0);
  assert.equal(getTile(editor, 'solid', 2, 2), 1);
  assert.equal(editor.game.layers.solid.filter((t) => t === 5).length, 6);

  // Filling a region with its own value changes nothing, records no undo.
  const depth = editor.undoStack.length;
  assert.equal(fillTiles(editor, 'solid', 4, 3, 5), 0);
  assert.equal(editor.undoStack.length, depth);

  // Fill does not leak diagonally and respects the map edge:
  // the outside 0-region is 80 - 14 border - 6 interior = 60 cells.
  assert.equal(fillTiles(editor, 'solid', 0, 0, 7), 60);
  assert.equal(getTile(editor, 'solid', 4, 3), 5, 'interior still sealed');
});

test('fill on an empty layer covers the whole map exactly once', () => {
  const editor = createEditor(makeGame(6, 4));
  assert.equal(fillTiles(editor, 'background', 0, 0, 4), 24);
  assert.ok(editor.game.layers.background.every((t) => t === 4));
  assert.equal(undo(editor), true);
  assert.ok(editor.game.layers.background.every((t) => t === 0));
});

test('every palette entity is placeable; ids unique; props kept', () => {
  const editor = createEditor(makeGame(16, 8));
  ENTITY_PALETTE.forEach((entry, i) => {
    const placed = placeEntity(editor, entry.type, i, 3, entry.type === 'signboard'
      ? { textHi: 'आगे ख़तरा है!' }
      : undefined);
    assert.ok(placed, `${entry.type} placed`);
    assert.equal(placed.type, entry.type);
    assert.equal(placed.x, i);
    assert.equal(placed.y, 3);
  });
  assert.equal(editor.game.entities.length, 13);
  assert.deepEqual(
    new Set(editor.game.entities.map((e) => e.type)),
    new Set(ENTITY_TYPES),
  );
  const ids = editor.game.entities.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  const board = entityAt(editor, 11, 3);
  assert.equal(board.type, 'signboard');
  assert.equal(board.props.textHi, 'आगे ख़तरा है!');

  // Repeated placement of one type gets fresh, non-colliding ids.
  const a = placeEntity(editor, 'coin', 0, 0);
  const b = placeEntity(editor, 'coin', 1, 0);
  assert.notEqual(a.id, b.id);
  assert.equal(new Set(editor.game.entities.map((e) => e.id)).size, 15);
});

test('start is unique: placing a second start moves it', () => {
  const editor = createEditor(makeGame());
  placeEntity(editor, 'start', 1, 6);
  placeEntity(editor, 'coin', 3, 6);
  const moved = placeEntity(editor, 'start', 8, 6);
  const starts = editor.game.entities.filter((e) => e.type === 'start');
  assert.equal(starts.length, 1, 'exactly one start');
  assert.equal(starts[0].x, 8);
  assert.equal(starts[0].id, moved.id);
  assert.equal(editor.game.entities.length, 2, 'coin untouched');
  assert.equal(entityAt(editor, 1, 6), null, 'old start tile is empty');
  // Undo restores the previous start position.
  assert.equal(undo(editor), true);
  const restored = editor.game.entities.filter((e) => e.type === 'start');
  assert.equal(restored.length, 1);
  assert.equal(restored[0].x, 1);
});

test('removeEntity / removeEntityAt / entityAt', () => {
  const editor = createEditor(makeGame());
  const coin = placeEntity(editor, 'coin', 2, 2);
  placeEntity(editor, 'key', 2, 2); // stacked on the same tile
  assert.equal(entityAt(editor, 2, 2).type, 'key', 'topmost is most recent');
  assert.equal(removeEntityAt(editor, 2, 2), true);
  assert.equal(entityAt(editor, 2, 2).type, 'coin');
  assert.equal(removeEntity(editor, coin.id), true);
  assert.equal(entityAt(editor, 2, 2), null);
  assert.equal(removeEntity(editor, coin.id), false, 'already gone');
  assert.equal(removeEntityAt(editor, 2, 2), false, 'nothing there');
  assert.equal(placeEntity(editor, 'spaceship', 0, 0), null, 'unknown type rejected');
});

test('out-of-bounds and invalid input are no-ops', () => {
  const editor = createEditor(makeGame(5, 4));
  const before = gameHash(editor.game);
  assert.equal(paintTile(editor, 'solid', -1, 0, 1), false);
  assert.equal(paintTile(editor, 'solid', 5, 0, 1), false);
  assert.equal(paintTile(editor, 'solid', 0, 4, 1), false);
  assert.equal(paintTile(editor, 'solid', 0, -1, 1), false);
  assert.equal(paintTile(editor, 'solid', 1.5, 1, 1), false);
  assert.equal(eraseTile(editor, 'solid', 99, 99), false);
  assert.equal(fillTiles(editor, 'solid', -3, 0, 1), 0);
  assert.equal(placeEntity(editor, 'coin', 5, 0), null);
  assert.equal(placeEntity(editor, 'coin', 0, -1), null);
  assert.equal(paintTile(editor, 'middle', 0, 0, 1), false, 'bad layer');
  assert.equal(paintTile(editor, 'solid', 0, 0, 10), false, 'tile out of 0-9');
  assert.equal(paintTile(editor, 'solid', 0, 0, -1), false);
  assert.equal(getTile(editor, 'solid', -1, 0), null);
  assert.equal(gameHash(editor.game), before, 'game unchanged');
  assert.equal(editor.undoStack.length, 0, 'no undo entries recorded');
});

test('20 mixed actions: undo-all = original hash, redo-all = final hash', () => {
  const editor = createEditor(makeGame(16, 8));
  const originalHash = gameHash(editor.game);
  let actions = 0;
  const act = (result) => {
    assert.ok(result, 'every scripted action must actually change something');
    actions += 1;
  };

  act(paintTile(editor, 'solid', 0, 7, 1));            // 1
  act(paintTile(editor, 'solid', 1, 7, 1));            // 2
  act(paintTile(editor, 'background', 3, 1, 4));       // 3
  act(paintTile(editor, 'foreground', 5, 2, 6));       // 4
  act(fillTiles(editor, 'solid', 6, 7, 1));            // 5 (fills connected empty region)
  act(placeEntity(editor, 'start', 1, 6));             // 6
  act(placeEntity(editor, 'coin', 4, 6));              // 7
  act(placeEntity(editor, 'coin', 5, 6));              // 8
  act(placeEntity(editor, 'key', 8, 6));               // 9
  act(placeEntity(editor, 'door', 10, 6));             // 10
  act(placeEntity(editor, 'goal', 11, 6));             // 11
  act(eraseTile(editor, 'background', 3, 1));          // 12
  act(paintTile(editor, 'solid', 6, 5, 2));            // 13 one-way
  act(placeEntity(editor, 'enemy', 7, 6));             // 14
  act(removeEntityAt(editor, 5, 6));                   // 15 remove a coin
  act(placeEntity(editor, 'start', 2, 6));             // 16 move start (unique)
  act(fillTiles(editor, 'foreground', 0, 0, 3));       // 17 big fill
  act(paintTile(editor, 'foreground', 5, 2, 8));       // 18 repaint over fill
  act(placeEntity(editor, 'signboard', 3, 6, { textHi: 'चलो!' })); // 19
  act(paintTile(editor, 'solid', 11, 7, 9));           // 20

  assert.equal(actions, 20);
  const finalHash = gameHash(editor.game);
  const finalJSON = exportJSON(editor);
  assert.notEqual(finalHash, originalHash);

  for (let i = 0; i < 20; i += 1) assert.equal(undo(editor), true, `undo ${i + 1}`);
  assert.equal(gameHash(editor.game), originalHash, 'undo-all restores original');
  assert.equal(undo(editor), false, 'nothing left to undo');

  for (let i = 0; i < 20; i += 1) assert.equal(redo(editor), true, `redo ${i + 1}`);
  assert.equal(gameHash(editor.game), finalHash, 'redo-all restores final');
  assert.equal(exportJSON(editor), finalJSON, 'redo-all JSON identical');
  assert.equal(redo(editor), false, 'nothing left to redo');

  // A fresh action after undo clears the redo stack.
  assert.equal(undo(editor), true);
  assert.ok(editor.redoStack.length > 0);
  paintTile(editor, 'background', 0, 0, 1);
  assert.equal(editor.redoStack.length, 0);
  assert.equal(redo(editor), false);
});

test('gameHash is stable across key order and sensitive to content', () => {
  const a = makeGame(4, 3);
  a.entities.push({ id: 'coin-1', type: 'coin', x: 1, y: 1 });
  const b = {
    entities: [{ y: 1, x: 1, type: 'coin', id: 'coin-1' }],
    layers: { foreground: [...a.layers.foreground], solid: [...a.layers.solid], background: [...a.layers.background] },
    height: 3, width: 4, tileSize: 32, name: 'परीक्षण', version: 1,
  };
  assert.equal(gameHash(a), gameHash(b));
  b.layers.solid[0] = 1;
  assert.notEqual(gameHash(a), gameHash(b));
});
