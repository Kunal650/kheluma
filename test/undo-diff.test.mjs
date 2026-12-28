// Wave 21 Task 167: diff-based undo memory fix. Semantics proof:
// step-by-step gameHash equality undoing and redoing a mixed action
// sequence (paint/erase/fill/place incl. start-move/remove/resize/
// setting), the 1000-entry cap, redo clearing, no-op recording,
// wholesale game replacement, legacy snapshot entries, and entry-size
// bounds on a dense bada map (the old snapshot entry was the whole
// ~27 KB game JSON / ~72 KiB retained heap per paint).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createEditor,
  paintTile,
  eraseTile,
  fillTiles,
  placeEntity,
  removeEntity,
  removeEntityAt,
  undo,
  redo,
  resizeGame,
  setGameSetting,
  gameHash,
} from '../src/editor.js';
import { createEmptyGame } from '../src/schema.js';

function makeGame(width = 20, height = 12) {
  const empty = () => new Array(width * height).fill(0);
  return {
    version: 1,
    name: 'परीक्षण',
    tileSize: 32,
    width,
    height,
    layers: { background: empty(), solid: empty(), foreground: empty() },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: height - 2 },
      { id: 'goal-1', type: 'goal', x: width - 2, y: height - 2 },
    ],
  };
}

test('mixed actions: hash matches at every undo and redo step', () => {
  const editor = createEditor(makeGame());
  const hashes = [gameHash(editor.game)];
  const act = (result) => {
    assert.ok(result, 'scripted action must change something');
    hashes.push(gameHash(editor.game));
  };

  act(paintTile(editor, 'solid', 0, 11, 1));                       // 1 paint
  act(paintTile(editor, 'background', 3, 1, 4));                   // 2 paint
  act(fillTiles(editor, 'foreground', 0, 0, 3));                   // 3 whole-layer fill
  act(paintTile(editor, 'foreground', 5, 2, 8));                   // 4 repaint over fill
  act(placeEntity(editor, 'coin', 4, 10));                         // 5 place
  const board = placeEntity(editor, 'signboard', 6, 10);           // 6 place signboard
  // App flow: text is typed into the LIVE entity after placing it.
  const live = editor.game.entities.find((e) => e.id === board.id);
  live.props = { textHi: 'आगे ख़तरा है!' };
  hashes.push(gameHash(editor.game)); // state after step 6 incl. text
  act(placeEntity(editor, 'start', 2, 10));                        // 7 start move (removes old)
  act(removeEntityAt(editor, 4, 10));                              // 8 remove coin
  const key = placeEntity(editor, 'key', 8, 10);                   // 9 place key
  hashes.push(gameHash(editor.game));
  act(removeEntity(editor, key.id));                               // 10 remove by id
  act(eraseTile(editor, 'background', 3, 1));                      // 11 erase
  act(setGameSetting(editor, 'theme', 'mela'));                    // 12 creates settings
  act(setGameSetting(editor, 'hud', { scoreLabel: 'सिक्के' }));    // 13 object setting
  act(resizeGame(editor, 'bada').ok);                              // 14 grow 20x12 -> 48x16
  act(paintTile(editor, 'solid', 47, 15, 9));                      // 15 paint in new area
  act(resizeGame(editor, 'chhota').ok);                            // 16 shrink back (drops/clamps)

  const steps = hashes.length - 1;
  assert.equal(editor.undoStack.length, steps);

  for (let i = steps; i >= 1; i -= 1) {
    assert.equal(undo(editor), true, `undo step ${i}`);
    assert.equal(gameHash(editor.game), hashes[i - 1], `hash after undoing step ${i}`);
  }
  assert.equal(undo(editor), false, 'nothing left to undo');
  assert.equal('settings' in editor.game, false, 'settings key gone again, exact shape');

  for (let i = 1; i <= steps; i += 1) {
    assert.equal(redo(editor), true, `redo step ${i}`);
    assert.equal(gameHash(editor.game), hashes[i], `hash after redoing step ${i}`);
    if (i === 6) {
      const restored = editor.game.entities.find((e) => e.type === 'signboard');
      assert.equal(restored.props.textHi, 'आगे ख़तरा है!', 'signboard text survives undo/redo');
    }
  }
  assert.equal(redo(editor), false, 'nothing left to redo');

  // Interleave: undo 3, redo 2, undo 1, then a fresh action clears redo.
  undo(editor); undo(editor); undo(editor);
  assert.equal(gameHash(editor.game), hashes[steps - 3]);
  redo(editor); redo(editor);
  assert.equal(gameHash(editor.game), hashes[steps - 1]);
  undo(editor);
  assert.ok(editor.redoStack.length > 0);
  paintTile(editor, 'background', 0, 0, 1);
  assert.equal(editor.redoStack.length, 0, 'fresh action clears redo');
  assert.equal(redo(editor), false);
});

test('cap: 1005 paints keep 1000 entries, oldest 5 dropped', () => {
  const paintSeq = (editor, n) => {
    for (let i = 0; i < n; i += 1) {
      const idx = i % (20 * 12);
      const cur = editor.game.layers.solid[idx];
      assert.equal(
        paintTile(editor, 'solid', idx % 20, Math.floor(idx / 20), (cur % 9) + 1),
        true,
      );
    }
  };
  const reference = createEditor(makeGame());
  paintSeq(reference, 5);
  const afterFive = gameHash(reference.game);

  const editor = createEditor(makeGame());
  paintSeq(editor, 1005);
  assert.equal(editor.undoStack.length, 1000, 'cap holds at 1000');
  for (let i = 0; i < 1000; i += 1) assert.equal(undo(editor), true, `undo ${i + 1}`);
  assert.equal(undo(editor), false, 'oldest entries were dropped');
  assert.equal(gameHash(editor.game), afterFive, 'state = after the 5 dropped paints');
  for (let i = 0; i < 1000; i += 1) assert.equal(redo(editor), true, `redo ${i + 1}`);
  assert.equal(redo(editor), false);
});

test('no-ops record nothing; same-value setting still records (as before)', () => {
  const editor = createEditor(makeGame());
  paintTile(editor, 'solid', 1, 1, 1);
  const depth = editor.undoStack.length;
  assert.equal(paintTile(editor, 'solid', 1, 1, 1), false);
  assert.equal(fillTiles(editor, 'solid', 1, 1, 1), 0);
  assert.equal(removeEntity(editor, 'coin-99'), false);
  assert.equal(removeEntityAt(editor, 9, 9), false);
  assert.equal(setGameSetting(editor, 'theme', 'space'), false);
  assert.equal(setGameSetting(editor, 'hack', 1), false);
  assert.equal(resizeGame(editor, 'chhota').ok, true, 'same size is ok');
  assert.equal(resizeGame(editor, 'huge').ok, false);
  assert.equal(editor.undoStack.length, depth, 'no entries from no-ops');

  assert.equal(setGameSetting(editor, 'theme', 'mela'), true);
  assert.equal(setGameSetting(editor, 'theme', 'mela'), true, 'same value still an action');
  assert.equal(editor.undoStack.length, depth + 2);
  assert.equal(undo(editor), true);
  assert.equal(editor.game.settings.theme, 'mela');
});

test('wholesale game replacement: undo returns to its own game, new game untouched', () => {
  const editor = createEditor(makeGame());
  const originalHash = gameHash(editor.game);
  paintTile(editor, 'solid', 2, 2, 5);
  const paintedHash = gameHash(editor.game);

  // app.js load/template/import flow: editor.game replaced, stacks kept.
  const other = makeGame();
  other.name = 'दूसरा खेल';
  const otherHash = gameHash(other);
  editor.game = other;

  assert.equal(undo(editor), true);
  assert.equal(gameHash(editor.game), originalHash, 'back on the first game, pre-paint');
  assert.equal(gameHash(other), otherHash, 'replacement game not diffed/corrupted');
  assert.equal(redo(editor), true);
  assert.equal(gameHash(editor.game), paintedHash, 'redo replays on its own game');
});

test('external edits between actions are preserved, not collateral-reverted', () => {
  const editor = createEditor(makeGame());
  paintTile(editor, 'solid', 2, 2, 5);
  editor.game.name = 'नया नाम'; // rename flow mutates the game directly
  assert.equal(undo(editor), true);
  assert.equal(editor.game.layers.solid[2 * 20 + 2], 0, 'paint undone');
  assert.equal(editor.game.name, 'नया नाम', 'rename kept (snapshot undo reverted it too)');
  assert.equal(redo(editor), true);
  assert.equal(editor.game.layers.solid[2 * 20 + 2], 5);
  assert.equal(editor.game.name, 'नया नाम');
});

test('legacy whole-game snapshot entries keep old undo/redo behaviour', () => {
  const before = makeGame();
  const editor = createEditor(makeGame());
  paintTile(editor, 'solid', 1, 1, 7);
  const paintedHash = gameHash(editor.game);
  // Hand-built stack with a pre-diff snapshot entry on top.
  editor.undoStack.push(JSON.parse(JSON.stringify(before)));
  assert.equal(undo(editor), true);
  assert.equal(gameHash(editor.game), gameHash(before));
  assert.equal(redo(editor), true);
  assert.equal(gameHash(editor.game), paintedHash);
  // Unrecognised entries are not silently dropped.
  editor.undoStack.push({ junk: true });
  const depth = editor.undoStack.length;
  assert.equal(undo(editor), false);
  assert.equal(editor.undoStack.length, depth);
});

test('entry size on dense bada map: diffs, not whole-game snapshots', () => {
  const game = createEmptyGame({ name: 'बड़ा', width: 48, height: 16 });
  for (let i = 0; i < 48 * 16; i += 1) {
    game.layers.background[i] = 3 + (i % 7);
    game.layers.foreground[i] = 3 + ((i * 3) % 7);
  }
  for (let i = 0; i < 320; i += 1) {
    game.entities.push({
      id: `coin-${i + 1}`, type: 'coin', x: i % 48, y: Math.floor(i / 48),
      props: { note: `सिक्का नंबर ${i} — आगे ख़तरा है, संभलकर चलो!` },
    });
  }
  const gameBytes = JSON.stringify(game).length;
  assert.ok(gameBytes > 20000, `dense game JSON ${gameBytes}B`);

  const editor = createEditor(game);
  for (let i = 0; i < 200; i += 1) {
    const cur = editor.game.layers.solid[i];
    paintTile(editor, 'solid', i % 48, Math.floor(i / 48), (cur % 9) + 1);
  }
  // Own-data size of an entry (the shared live-game reference excluded).
  const ownBytes = (entry) =>
    JSON.stringify(entry, (k, v) => (k === 'game' ? undefined : v)).length;
  const total = editor.undoStack.reduce((sum, e) => sum + ownBytes(e), 0);
  assert.ok(editor.undoStack.every((e) => e.kind === 'tile' && !('layers' in e)));
  assert.ok(total < 200 * 160, `200 paint entries own-data ${total}B (snapshot was ~${200 * gameBytes}B)`);

  const fillEditor = createEditor(game);
  fillEditor.game.layers.background.fill(3);
  assert.equal(fillTiles(fillEditor, 'background', 0, 0, 4), 48 * 16);
  assert.ok(ownBytes(fillEditor.undoStack[0]) < 200, 'whole-layer fill entry is run-encoded');

  const placeEditor = createEditor(game);
  placeEntity(placeEditor, 'coin', 3, 3);
  assert.ok(ownBytes(placeEditor.undoStack[0]) < 300, 'place entry holds one entity');
  placeEntity(placeEditor, 'start', 3, 3);
  assert.ok(ownBytes(placeEditor.undoStack[1]) < 400, 'start-move entry holds two entities');
});
