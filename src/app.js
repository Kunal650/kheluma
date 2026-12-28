// Kheluma app wiring — Wave 1 integration (Tasks 1-10 playable slice).
// Vanilla JS + Canvas 2D, no dependencies, offline. Hindi-first UI.
import { createEmptyGame, validateGame } from './schema.js';
import { createEditor, paintTile, eraseTile, fillTiles, placeEntity, undo, redo, ENTITY_PALETTE } from './editor.js';
import { createSession, enterPlay, exitToEdit, stepSession } from './session.js';
import { drawGame, capDpr } from './renderer.js';
import { createInputState, attachKeyboard } from './input.js';
import { touchControlsHTML, bindTouchButtons } from './touch.js';
import { STRINGS } from './strings.js';

/** Demo level: monsoon gali — floor, one-way platforms, coins, goal. */
export function createDemoGame() {
  const game = createEmptyGame({ name: 'बारिश वाली गली', width: 32, height: 14 });
  const W = game.width;
  const set = (layer, x, y, v) => { game.layers[layer][y * W + x] = v; };
  // Decorative background rooftops.
  for (let x = 0; x < W; x += 4) { set('background', x, 9, 3); set('background', x + 1, 9, 3); set('background', x, 10, 3); }
  // Steps + one-way platforms.
  set('solid', 6, 11, 1); set('solid', 7, 11, 1);
  for (let x = 9; x <= 12; x++) set('solid', x, 9, 2);
  for (let x = 15; x <= 18; x++) set('solid', x, 7, 2);
  for (let x = 21; x <= 24; x++) set('solid', x, 9, 2);
  set('solid', 27, 11, 1); set('solid', 28, 11, 1); set('solid', 28, 10, 1);
  game.entities = [
    { id: 'start-1', type: 'start', x: 1, y: 12 },
    { id: 'signboard-1', type: 'signboard', x: 3, y: 12, props: { textHi: 'कूदकर सिक्के लो!', textEn: 'Jump and grab the coins!' } },
    { id: 'coin-1', type: 'coin', x: 6, y: 10 },
    { id: 'coin-2', type: 'coin', x: 10, y: 8 },
    { id: 'coin-3', type: 'coin', x: 16, y: 6 },
    { id: 'coin-4', type: 'coin', x: 22, y: 8 },
    { id: 'coin-5', type: 'coin', x: 28, y: 9 },
    { id: 'checkpoint-1', type: 'checkpoint', x: 19, y: 12 },
    { id: 'hazard-1', type: 'hazard', x: 25, y: 12 },
    { id: 'goal-1', type: 'goal', x: 30, y: 12 },
  ];
  return game;
}

export function boot(doc = document) {
  const lang = 'hi';
  const S = STRINGS[lang];
  const canvas = doc.getElementById('game');
  const ctx = canvas.getContext('2d');
  const editor = createEditor(createDemoGame());
  const session = createSession(editor.game);
  const input = createInputState();
  let tool = 'paint';
  let layer = 'solid';
  let tile = 1;
  let entityType = 'coin';

  doc.getElementById('touch').innerHTML = touchControlsHTML(lang);
  bindTouchButtons(doc.getElementById('touch'), input);
  attachKeyboard(doc.defaultView || doc, input);

  const status = doc.getElementById('status');
  const modeBtn = doc.getElementById('mode');
  const viewport = { w: canvas.width, h: canvas.height };

  function syncSessionGame() { session.game = JSON.parse(JSON.stringify(editor.game)); }
  function draw() {
    const inPlay = session.mode === 'play';
    drawGame(ctx, inPlay ? session.sim.game : editor.game, inPlay ? session.sim : null,
      viewport, { edit: !inPlay, camera: inPlay ? undefined : { x: 0, y: 0 }, freshStats: true });
    if (inPlay) {
      status.textContent = session.sim.won ? S.won
        : session.sim.dead ? S.dead
        : `${S.score}: ${session.sim.score}`;
    } else {
      status.textContent = `${S.edit} · ${editor.game.name}`;
    }
  }
  modeBtn.addEventListener('click', () => {
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; }
    else {
      syncSessionGame();
      const check = validateGame(session.game);
      if (!check.ok) { status.textContent = '⚠️ ' + check.errors.map((e) => e.code).join(', '); return; }
      enterPlay(session); modeBtn.textContent = S.edit;
    }
    draw();
  });
  doc.getElementById('undo').addEventListener('click', () => { undo(editor); draw(); });
  doc.getElementById('redo').addEventListener('click', () => { redo(editor); draw(); });
  doc.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.tool;
    doc.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  doc.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => {
    layer = b.dataset.layer;
    doc.querySelectorAll('[data-layer]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  doc.querySelectorAll('[data-tile]').forEach((b) => b.addEventListener('click', () => {
    tile = Number(b.dataset.tile); tool = 'paint';
    doc.querySelectorAll('[data-tile]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  const palette = doc.getElementById('palette');
  for (const item of ENTITY_PALETTE) {
    const b = doc.createElement('button');
    b.type = 'button'; b.textContent = item.labelHi; b.title = item.labelEn;
    b.addEventListener('click', () => {
      entityType = item.type; tool = 'entity';
      palette.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    });
    palette.appendChild(b);
  }
  function canvasTile(ev) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((ev.clientX - r.left) / r.width) * canvas.width / editor.game.tileSize);
    const y = Math.floor(((ev.clientY - r.top) / r.height) * canvas.height / editor.game.tileSize);
    return { x, y };
  }
  let painting = false;
  canvas.addEventListener('pointerdown', (ev) => {
    if (session.mode !== 'edit') return;
    ev.preventDefault(); painting = true;
    const { x, y } = canvasTile(ev);
    if (tool === 'paint') paintTile(editor, layer, x, y, tile);
    else if (tool === 'erase') eraseTile(editor, layer, x, y);
    else if (tool === 'fill') fillTiles(editor, layer, x, y, tile);
    else if (tool === 'entity') placeEntity(editor, entityType, x, y);
    draw();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!painting || session.mode !== 'edit' || (tool !== 'paint' && tool !== 'erase')) return;
    const { x, y } = canvasTile(ev);
    if (tool === 'paint') paintTile(editor, layer, x, y, tile); else eraseTile(editor, layer, x, y);
    draw();
  });
  doc.defaultView?.addEventListener('pointerup', () => { painting = false; });

  // Fixed-timestep play loop.
  let last = performance.now(); let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    if (session.mode === 'play') {
      while (acc >= 1 / 60) { stepSession(session, input, 1 / 60); acc -= 1 / 60; }
      draw();
    } else acc = 0;
    requestAnimationFrame(frame);
  }
  // DPR-aware backing store, capped for low-end phones.
  const dpr = capDpr(doc.defaultView?.devicePixelRatio || 1);
  canvas.dataset.dpr = String(dpr);
  draw();
  requestAnimationFrame(frame);
  return { editor, session, input };
}

if (typeof document !== 'undefined' && document.getElementById('game')) boot();
