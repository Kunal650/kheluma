// Kheluma app wiring — Wave 1 integration (Tasks 1-20 playable slice).
// Vanilla JS + Canvas 2D, no dependencies, offline. Hindi-first UI.
import { createEmptyGame, validateGame } from './schema.js';
import { createEditor, paintTile, eraseTile, fillTiles, placeEntity, undo, redo, ENTITY_PALETTE } from './editor.js';
import { createSession, enterPlay, exitToEdit, stepSession } from './session.js';
import { drawGame, capDpr } from './renderer.js';
import { createInputState, attachKeyboard } from './input.js';
import { touchControlsHTML, bindTouchButtons } from './touch.js';
import { createTextCard, signboardCardHTML, escapeHTML } from './signboard.js';
import { RULE_EVENTS, RULE_ACTIONS, createRuleDraft, setWhen, setThen, draftToRule, ruleSentence, createRuleEngine } from './rules.js';
import { validateLevel } from './validator.js';
import { createProjectStore, createAutosaver } from './storage.js';
import { exportGameJSON, importGameJSON } from './transfer.js';
import { STRINGS } from './strings.js';

/** Demo level: monsoon gali — platforms, coins, key+door, enemy, goal. */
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
    { id: 'signboard-1', type: 'signboard', x: 3, y: 12, props: { textHi: 'कूदकर सिक्के लो, चाबी से दरवाज़ा खोलो!', textEn: 'Jump for coins, open the door with the key!' } },
    { id: 'coin-1', type: 'coin', x: 6, y: 10 },
    { id: 'coin-2', type: 'coin', x: 10, y: 8 },
    { id: 'enemy-1', type: 'enemy', x: 12, y: 12, props: { behaviour: 'patrol', range: 2, speed: 50 } },
    { id: 'coin-3', type: 'coin', x: 16, y: 6 },
    { id: 'key-1', type: 'key', x: 17, y: 6, props: { keyId: 'gali' } },
    { id: 'checkpoint-1', type: 'checkpoint', x: 19, y: 12 },
    { id: 'switch-1', type: 'switch', x: 20, y: 12, props: { targetId: 'platform-1' } },
    { id: 'coin-4', type: 'coin', x: 22, y: 8 },
    { id: 'platform-1', type: 'movingPlatform', x: 23, y: 11, props: { axis: 'x', distance: 1, speed: 40, wTiles: 2 } },
    { id: 'hazard-1', type: 'hazard', x: 25, y: 12 },
    { id: 'coin-5', type: 'coin', x: 28, y: 9 },
    { id: 'door-1', type: 'door', x: 29, y: 12, props: { keyId: 'gali' } },
    { id: 'goal-1', type: 'goal', x: 30, y: 12 },
  ];
  game.settings = { lives: 3, timeLimitSec: 120 };
  game.rules = [
    { id: 'rule-1', when: { event: 'coinCollected', count: 3 }, then: { action: 'addLife', n: 1 } },
  ];
  return game;
}

// Sim event -> rule event name (Tasks 14-16 wiring).
const EVENT_TO_RULE = {
  coin: 'coinCollected', key: 'keyCollected', doorOpen: 'doorOpened',
  switch: 'switchPressed', checkpoint: 'checkpointReached', enemyStomp: 'enemyStomped',
};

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
  let ruleEngine = null;
  let stomps = 0;
  let cardOpen = false;

  doc.getElementById('touch').innerHTML = touchControlsHTML(lang);
  bindTouchButtons(doc.getElementById('touch'), input);
  attachKeyboard(doc.defaultView || doc, input);

  const status = doc.getElementById('status');
  const modeBtn = doc.getElementById('mode');
  const cardEl = doc.getElementById('card');
  const viewport = { w: canvas.width, h: canvas.height };

  // --- Autosave + project list (Task 19) ---
  const store = createProjectStore();
  const saveStatus = doc.getElementById('save-status');
  const projectSelect = doc.getElementById('projects');
  const autosaver = createAutosaver(store, {
    onError: () => { if (saveStatus) saveStatus.textContent = S.saveFailed; },
  });
  async function refreshProjects() {
    if (!projectSelect) return;
    try {
      const list = await store.listProjects();
      projectSelect.innerHTML = `<option value="">${escapeHTML(S.myProjects)}</option>` +
        list.map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`).join('');
    } catch { /* storage unavailable: editor still works */ }
  }
  function queueAutosave() {
    if (saveStatus) saveStatus.textContent = S.saving;
    autosaver.schedule(editor.game);
    autosaver.flush().then(() => {
      if (saveStatus) saveStatus.textContent = `${S.saved} (${store.backend})`;
      refreshProjects();
    }).catch(() => { if (saveStatus) saveStatus.textContent = S.saveFailed; });
  }
  projectSelect?.addEventListener('change', async () => {
    const id = projectSelect.value;
    if (!id) return;
    const game = await store.loadProject(id);
    if (game && validateGame(game).ok) {
      editor.game = game;
      renderRules();
      draw();
    }
  });
  refreshProjects();

  function syncSessionGame() { session.game = JSON.parse(JSON.stringify(editor.game)); }
  function hud() {
    const sim = session.sim;
    if (sim.won) return S.won;
    if (sim.dead) return S.dead;
    const time = sim.timeLeft === null || sim.timeLeft === undefined
      ? '' : ` · ⏱ ${Math.ceil(sim.timeLeft)}`;
    return `${S.score}: ${sim.score} · ❤️ ${sim.lives ?? 3}${time}`;
  }
  function draw() {
    const inPlay = session.mode === 'play';
    drawGame(ctx, inPlay ? session.sim.game : editor.game, inPlay ? session.sim : null,
      viewport, { edit: !inPlay, camera: inPlay ? undefined : { x: 0, y: 0 }, freshStats: true });
    status.textContent = inPlay ? hud() : `${S.edit} · ${editor.game.name}`;
  }

  function showCard(html) {
    if (!cardEl) return;
    cardEl.innerHTML = html;
    cardEl.hidden = false;
    cardOpen = true;
    cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]')
      ?.addEventListener('click', hideCard);
  }
  function hideCard() {
    if (cardEl) { cardEl.hidden = true; cardEl.innerHTML = ''; }
    cardOpen = false;
  }

  function handleSimEvents() {
    const sim = session.sim;
    for (const ev of sim.events || []) {
      if (ev.type === 'signboard') {
        const entity = sim.game.entities.find((e) => e.id === ev.id);
        const card = entity && createTextCard(entity, lang);
        if (card) showCard(signboardCardHTML(card, lang));
      }
      if (ev.type === 'enemyStomp') stomps += 1;
      const ruleEvent = EVENT_TO_RULE[ev.type];
      if (ruleEngine && ruleEvent) {
        ruleEngine.fire(ruleEvent, {
          coins: sim.collected.size, stomps, score: sim.score,
          doorId: ev.id, switchId: ev.id, checkpointId: ev.id,
        }, sim);
      }
    }
    if (ruleEngine) {
      ruleEngine.fire('scoreAtLeast', { score: sim.score }, sim);
      if (sim.timeLeft !== null && sim.timeLeft !== undefined) {
        ruleEngine.fire('timerBelow', { timeLeft: sim.timeLeft }, sim);
      }
    }
    if (sim.pendingText) {
      const text = lang === 'hi'
        ? (sim.pendingText.textHi || sim.pendingText.textEn)
        : (sim.pendingText.textEn || sim.pendingText.textHi);
      if (text) showCard(signboardCardHTML({ id: 'rule-text', text, lang }, lang));
      sim.pendingText = null;
    }
    // pendingSound is recorded by the engine; synth SFX land in Task 28.
    if (sim.pendingSound) sim.pendingSound = null;
  }

  modeBtn.addEventListener('click', () => {
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
    else {
      syncSessionGame();
      const check = validateGame(session.game);
      if (!check.ok) { status.textContent = '⚠️ ' + check.errors.map((e) => e.code).join(', '); return; }
      enterPlay(session); modeBtn.textContent = S.edit;
      stomps = 0;
      ruleEngine = createRuleEngine(session.game.rules ?? []);
      if (ruleEngine.ok) ruleEngine.fire('gameStart', {}, session.sim);
    }
    draw();
  });
  doc.getElementById('undo').addEventListener('click', () => { undo(editor); queueAutosave(); draw(); });
  doc.getElementById('redo').addEventListener('click', () => { redo(editor); queueAutosave(); draw(); });

  // --- Validator (Tasks 17-18) ---
  doc.getElementById('validate')?.addEventListener('click', () => {
    const r = validateLevel(editor.game);
    const lines = [
      r.ok ? `✅ ${S.levelOk}` : `❌ ${S.levelBad}`,
      ...r.errors.map((e) => `❌ ${lang === 'hi' ? e.messageHi : e.messageEn}`),
      ...r.warnings.map((e) => `⚠️ ${lang === 'hi' ? e.messageHi : e.messageEn}`),
    ];
    showCard(`<div class="text-card" role="dialog" aria-label="${escapeHTML(S.validate)}">` +
      lines.map((l) => `<p>${escapeHTML(l)}</p>`).join('') +
      `<button type="button" data-dismiss>${escapeHTML(S.ok)}</button></div>`);
  });

  // --- Export / import (Task 20) ---
  doc.getElementById('export')?.addEventListener('click', () => {
    const out = exportGameJSON(editor.game);
    if (!out.ok) { status.textContent = '⚠️ ' + out.errors.map((e) => e.code).join(', '); return; }
    const blob = new Blob([out.text], { type: 'application/json' });
    const a = doc.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = out.filename;
    a.click();
    URL.revokeObjectURL(a.href);
  });
  const importInput = doc.getElementById('import-file');
  doc.getElementById('import')?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    const result = importGameJSON(await file.text());
    if (!result.ok) { status.textContent = '⚠️ ' + result.errors.map((e) => e.code).join(', '); return; }
    editor.game = result.game;
    renderRules();
    queueAutosave();
    draw();
  });

  // --- Jab/Agar/Toh rule builder (Task 15 UI) ---
  const whenSelect = doc.getElementById('rule-when');
  const thenSelect = doc.getElementById('rule-then');
  const rulesList = doc.getElementById('rules-list');
  if (whenSelect && thenSelect) {
    whenSelect.innerHTML = RULE_EVENTS.map((e) =>
      `<option value="${e.id}">${escapeHTML(lang === 'hi' ? e.labelHi : e.labelEn)}</option>`).join('');
    thenSelect.innerHTML = RULE_ACTIONS.map((a) =>
      `<option value="${a.id}">${escapeHTML(lang === 'hi' ? a.labelHi : a.labelEn)}</option>`).join('');
  }
  function renderRules() {
    if (!rulesList) return;
    const rules = editor.game.rules ?? [];
    rulesList.innerHTML = rules.length
      ? rules.map((r) => `<li>${escapeHTML(ruleSentence(r, lang))}</li>`).join('')
      : `<li>${escapeHTML(S.noRules)}</li>`;
  }
  doc.getElementById('rule-add')?.addEventListener('click', () => {
    const when = whenSelect.value;
    const then = thenSelect.value;
    const whenParams = {};
    const thenParams = {};
    // Sensible defaults so tap-to-add works without a param form (V1).
    if (when === 'timerBelow') whenParams.seconds = 10;
    if (when === 'scoreAtLeast') whenParams.n = 5;
    if (when === 'coinCollected') whenParams.count = 3;
    if (then === 'openDoor' || then === 'closeDoor') {
      thenParams.doorId = editor.game.entities.find((e) => e.type === 'door')?.id ?? 'door-1';
    }
    if (then === 'addScore') thenParams.n = 10;
    if (then === 'addLife') thenParams.n = 1;
    if (then === 'showText') thenParams.textHi = 'शाबाश!';
    if (then === 'playSound') thenParams.name = 'coin';
    const draft = setThen(setWhen(createRuleDraft(), when, whenParams), then, thenParams);
    const existing = editor.game.rules ?? [];
    const { ok, rule, errors } = draftToRule(draft, `rule-${existing.length + 1}`);
    if (!ok) { status.textContent = '⚠️ ' + errors.map((e) => e.code).join(', '); return; }
    editor.game.rules = [...existing, rule];
    renderRules();
    queueAutosave();
  });
  renderRules();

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
    queueAutosave();
    draw();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!painting || session.mode !== 'edit' || (tool !== 'paint' && tool !== 'erase')) return;
    const { x, y } = canvasTile(ev);
    if (tool === 'paint') paintTile(editor, layer, x, y, tile); else eraseTile(editor, layer, x, y);
    draw();
  });
  doc.defaultView?.addEventListener('pointerup', () => {
    if (painting) queueAutosave();
    painting = false;
  });

  // Fixed-timestep play loop; signboard/rule card pauses the sim.
  let last = performance.now(); let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    if (session.mode === 'play' && !cardOpen) {
      while (acc >= 1 / 60) {
        stepSession(session, input, 1 / 60);
        handleSimEvents();
        acc -= 1 / 60;
        if (cardOpen) break;
      }
      draw();
    } else acc = 0;
    requestAnimationFrame(frame);
  }
  // DPR-aware backing store, capped for low-end phones.
  const dpr = capDpr(doc.defaultView?.devicePixelRatio || 1);
  canvas.dataset.dpr = String(dpr);
  draw();
  requestAnimationFrame(frame);
  return { editor, session, input, store };
}

if (typeof document !== 'undefined' && document.getElementById('game')) boot();
