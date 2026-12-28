// Kheluma app wiring — Wave 1 complete (Tasks 1-30).
// Vanilla JS + Canvas 2D, no dependencies, offline. Hindi-first UI.
import { createEmptyGame, validateGame, MAX_JSON_BYTES, MAX_ENTITIES } from './schema.js';
import { createEditor, paintTile, eraseTile, tileLineInBounds, fillTiles, placeEntity, removeEntityAt, undo, redo, clearHistory, ENTITY_PALETTE, LEVEL_SIZES, resizeGame, setGameSetting } from './editor.js';
import { createSession, enterPlay, exitToEdit, stepSession } from './session.js';
import { drawGame, capDpr, THEMES } from './renderer.js';
import { createInputState, attachKeyboard } from './input.js';
import { touchControlsHTML, bindTouchButtons } from './touch.js';
import { createTextCard, signboardCardHTML, escapeHTML, setSignboardText, SIGNBOARD_LABELS, findSignboardAt, editSignboardText, getSignboardText, SIGNBOARD_EDIT_LABELS } from './signboard.js';
import { RULE_EVENTS, RULE_ACTIONS, MAX_RULES, createRuleDraft, setWhen, setThen, draftToRule, ruleSentence, createRuleEngine, ruleParamFormHTML, collectRuleParams, updateRuleDraftParams, defaultRuleParams } from './rules.js';
import { createProjectStore, createAutosaver } from './storage.js';
import { exportGameJSON, importGameJSON } from './transfer.js';
import { STRINGS, LANGS, normalizeLang, CB_SAFE_CLASS, CB_SAFE_STORAGE_KEY } from './strings.js';
import { encodeShareLink, decodeShareHash, isShareHash, remixCopy, shareFlow } from './share.js';
import { registerServiceWorker, createInstallPrompt, createUpdatePrompt } from './pwa.js';
import { createOnboarding, renderOnboardingHTML, prefersReducedMotion, highlightTourTarget, clearTourHighlight } from './onboarding.js';
import { parseLandingHash, landingDecision, landingStrings, renderFirstVisit } from './landing.js';
import { createZoom, zoomIn, zoomOut, resetZoom, zoomLabel, zoomCamera, zoomViewport, tileAtScreen, pinchDistance, pinchCenter, pinchRatio, applyPinch, panBy as panWorldBy, clampPan, playtestLabel } from './zoom.js';
import { createAutosaveIndicator, applyHistoryButtons, applySaveIndicator } from './save-indicator.js';
import { createEditorKeysState, handleEditorKey, helpText as editorKeysHelp } from './editor-keys.js';
import { createSfx, soundForEvent, MUSIC_LOOPS } from './sfx.js';
import { hudText, endTextFor } from './sim.js';
import { createBlankGame, renameGame, NEW_GAME_LABELS, DEFAULT_GAME_NAME } from './new-game.js';
import { paletteVisibility } from './palette-visibility.js';
import { applyLangTo } from './apply-lang.js';
import { eraseAt, eraseLabel } from './erase-entity.js';
import { removeRule, ruleSummary, ruleDeleteLabels, ruleDeleteConfirmText } from './rule-delete.js';
import { formatError, formatErrors } from './error-messages.js';
import { createTutorialProgress, tutorialProgressLabels } from './tutorial-progress.js';
import { createPanMode, togglePanMode, setPanMode, isPanMode, panBy as panZoomBy, pointerAction, shouldPan, panLabel, panHint } from './pan-mode.js';
import { createDraftRecovery, draftRecoveryLabels } from './draft-recovery.js';
import { renderShareNotice } from './share-notice.js';
import { createTabConflict, applyTabConflictWarning } from './tab-conflict.js';
import { createWinSharePrompt, offerWinSharePrompt, dismissWinSharePrompt, noteWinShareShared, winShareText, renderWinSharePrompt } from './win-share-prompt.js';
// Task 131+146+171: kam-use modules dynamic import() se lazy (tools/perf.js

/** Demo level: monsoon gali — platforms, coins, key+door, enemy, goal. */
export function createDemoGame() {
  const game = createEmptyGame({ name: 'बारिश वाली गली', width: 32, height: 14 });
  const W = game.width;
  const set = (layer, x, y, v) => { game.layers[layer][y * W + x] = v; };
  for (let x = 0; x < W; x += 4) { set('background', x, 9, 3); set('background', x + 1, 9, 3); set('background', x, 10, 3); }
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
  game.settings = { lives: 3, timeLimitSec: 120, theme: 'gali', music: 'gali-dhun', musicVolume: 0.6 };
  game.rules = [
    { id: 'rule-1', when: { event: 'coinCollected', count: 3 }, then: { action: 'addLife', n: 1 } },
  ];
  return game;
}

const EVENT_TO_RULE = {
  coin: 'coinCollected', key: 'keyCollected', doorOpen: 'doorOpened',
  switch: 'switchPressed', checkpoint: 'checkpointReached', enemyStomp: 'enemyStomped',
};

export function boot(doc = document) {
  const el = (id) => doc.getElementById(id);
  const view = doc.defaultView;
  let lang = 'hi';
  try { lang = normalizeLang(view?.localStorage?.getItem('kheluma-lang')); } catch { /* file:// */ }
  let S = STRINGS[lang];
  const sfx = createSfx();
  const canvas = el('game');
  const ctx = canvas.getContext('2d');
  const editor = createEditor(createDemoGame());
  const session = createSession(editor.game);
  const input = createInputState();
  let tool = 'paint';
  let layer = 'solid';
  let tile = 1;
  let entityType = 'coin';
  let entityProps = undefined;
  let ruleEngine = null;
  let stomps = 0;
  let cardOpen = false;
  let keysState = createEditorKeysState({ width: editor.game.width, height: editor.game.height, lang });
  let keysCursorVisible = false;
  let cardReturnFocus = null;
  let zoom = createZoom(); // Wave 6 Task 72 editor zoom 1x-3x
  let panMode = createPanMode(); // Wave 7 Task 88 one-finger pan
  let panning = false;
  let pendingStatus = null; // draw() ke baad dikhane wala message
  let tutorialStorage = null;
  try { tutorialStorage = doc.defaultView?.localStorage ?? null; } catch { /* privacy mode */ }
  const tutorialProgress = createTutorialProgress({ storage: tutorialStorage });
  let activeTutorialId = null;
  let tutorialWinRecorded = false; // one mark per play session

  el('touch').innerHTML = touchControlsHTML(lang);
  bindTouchButtons(el('touch'), input);
  attachKeyboard(view || doc, input);

  const status = el('status');
  const modeBtn = el('mode');
  const cardEl = el('card');
  const viewport = { w: canvas.width, h: canvas.height };

  const store = createProjectStore();
  const saveStatus = el('save-status');
  const projectSelect = el('projects');
  const autosaver = createAutosaver(store, {});
  const saveIndicator = createAutosaveIndicator(
    (ind) => applySaveIndicator(saveStatus, ind), 300, { lang, useErrorDetail: true });
  const undoBtn = el('undo');
  const redoBtn = el('redo');
  function syncHistoryButtons() { applyHistoryButtons({ undo: undoBtn, redo: redoBtn }, editor, lang); }
  async function refreshProjects() {
    if (!projectSelect) return;
    try {
      const list = await store.listProjects();
      projectSelect.innerHTML = `<option value="">${escapeHTML(S.myProjects)}</option>` +
        list.map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`).join('');
    } catch { /* storage unavailable: editor still works */ }
  }
  let localStore = null;
  try { localStore = view?.localStorage ?? null; } catch { /* file:// */ }
  const recovery = createDraftRecovery({ storage: localStore });
  const backupBanner = el('backup-banner');
  let backupEdited = false, backupSnoozed = false, backupDismissed = false, backupTrigger = 'share';
  function hideBackup() { if (backupBanner) { backupBanner.hidden = true; backupBanner.innerHTML = ''; } }
  async function maybeBackupReminder(trigger) {
    backupTrigger = trigger;
    if (!backupBanner || backupSnoozed || backupDismissed) return;
    try {
      const m = await import('./backup-reminder.js');
      if (!m.shouldShowBackupReminder({ storage: localStore, game: editor.game, trigger, edited: backupEdited, dismissed: backupDismissed }).show) return;
      m.renderBackupReminder(backupBanner, { lang, gameName: editor.game.name,
        onJson: () => doc.getElementById('export')?.click(),
        onHtml: () => doc.getElementById('export-html')?.click(),
        onLater: () => { backupSnoozed = true; hideBackup(); },
        onDismiss: () => { backupDismissed = true; m.dismissBackupReminder(localStore); hideBackup(); } }, doc);
    } catch { /* reminder optional hai, app nahi rukta */ }
  }
  function noteBackupDone() {
    hideBackup();
    import('./backup-reminder.js').then((m) => m.noteBackupDone(localStore, editor.game)).catch(() => {});
  }
  let draftCandidate = recovery.begin();
  const tabBanner = el('tab-conflict-banner');
  const tabConflict = createTabConflict({
    storage: localStore, storageEvents: view,
    onConflictChange: (st) => applyTabConflictWarning(tabBanner, st, lang, editor.game.name),
  });
  tabConflict.start();
  const draftBanner = el('draft-banner');
  let autosaveInFlight = 0;
  let autosaveSeq = 0; // Wave 26: sirf aakhri queue indicator badle
  function queueAutosave(projectId) {
    backupEdited = true; // Task 148
    const seq = ++autosaveSeq;
    const gameAtQueue = editor.game;
    if (!recovery.noteDraft(editor.game, { projectId: projectId ?? autosaver.id })
        && !draftCandidate.showBanner) {
      pendingStatus = lang === 'en' ? '⚠️ Draft could not be saved — download a backup.'
        : lang === 'hinglish' ? '⚠️ Draft save nahi hua — backup download kar lo.'
        : '⚠️ ड्राफ्ट सेव नहीं हुआ — बैकअप डाउनलोड कर लो।';
    }
    saveIndicator.saving();
    syncHistoryButtons();
    if (projectId) autosaver.schedule(editor.game, { id: projectId });
    else autosaver.schedule(editor.game);
    autosaveInFlight += 1;
    autosaver.flush().then((r) => {
      if (r?.id && editor.game === gameAtQueue) {
        recovery.noteDraft(editor.game, { projectId: r.id }); tabConflict.setProject(r.id);
      }
      if (seq === autosaveSeq) saveIndicator.saved(r?.updatedAt);
      refreshProjects();
    }).catch((err) => { if (seq === autosaveSeq) saveIndicator.error(err); })
      .finally(() => { autosaveInFlight -= 1; });
  }
  function adoptGame(game, projectId = null) {
    if (autosaver.pending) autosaver.flush().catch(() => { /* draft/indicator sach bolega */ });
    editor.game = game; activeTutorialId = null;
    clampZoomToGame(); // Wave 30 Task 212: chhota game aaye to pan bahar na atke
    autosaver.reset(projectId); clearHistory(editor); syncHistoryButtons();
  }
  if (store.backend === 'memory') {
    pendingStatus = lang === 'en' ? '⚠️ Save storage could not open — this game stays only for this visit, download a backup.'
      : lang === 'hinglish' ? '⚠️ Save wali jagah nahi khuli — game sirf is baar ke liye rahega, backup download kar lo.'
      : '⚠️ सेव वाली जगह नहीं खुली — गेम सिर्फ़ इस बार के लिए रहेगा, बैकअप डाउनलोड कर लो।';
  }
  function renderDraftBanner() {
    if (!draftBanner) return;
    if (!draftCandidate.showBanner || !draftCandidate.draft) {
      draftBanner.hidden = true;
      draftBanner.innerHTML = '';
      return;
    }
    const L = draftRecoveryLabels(lang);
    const draft = draftCandidate.draft;
    draftBanner.hidden = false;
    draftBanner.setAttribute('aria-label', L.aria);
    draftBanner.innerHTML = '';
    const msg = doc.createElement('span');
    msg.textContent = L.message(draft.game.name);
    const restoreBtn = doc.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'primary';
    restoreBtn.textContent = L.restore;
    restoreBtn.addEventListener('click', () => {
      recovery.acceptDraft(); // Wave 26: faisla ho gaya, draft phir likh sakta hai
      adoptGame(draft.game, draft.projectId || null);
      draftCandidate = { showBanner: false, reason: 'restored', draft: null };
      renderDraftBanner();
      if (session.mode === 'play') { exitToEdit(session); hideCard(); }
      renderRules();
      queueAutosave(draft.projectId || undefined);
      pendingStatus = L.restored;
      draw();
    });
    const discardBtn = doc.createElement('button');
    discardBtn.type = 'button';
    discardBtn.textContent = L.discard;
    discardBtn.addEventListener('click', () => {
      recovery.discardDraft();
      if (backupEdited) recovery.noteDraft(editor.game, { projectId: autosaver.id });
      draftCandidate = { showBanner: false, reason: 'discarded', draft: null };
      renderDraftBanner();
      pendingStatus = L.discarded;
      draw();
    });
    draftBanner.append(msg, restoreBtn, discardBtn);
  }
  renderDraftBanner();
  view?.addEventListener('pagehide', () => {
    const hasUnsaved = autosaver.pending || autosaveInFlight > 0 || !!autosaver.lastError;
    if (hasUnsaved) autosaver.flush().catch(() => { /* draft local mein hai */ });
    recovery.markCleanExit({ hasUnsaved });
    tabConflict.stop();
  });
  view?.addEventListener('pageshow', (ev) => {
    if (ev.persisted) { draftCandidate = recovery.begin(); renderDraftBanner(); tabConflict.start(); }
  });
  doc.addEventListener?.('visibilitychange', () => {
    if (doc.visibilityState === 'hidden' && autosaver.pending) {
      autosaver.flush().catch(() => { /* draft local mein hai */ });
    }
  });
  projectSelect?.addEventListener('change', async () => {
    const id = projectSelect.value;
    if (!id) return;
    const game = await store.loadProject(id);
    if (game && validateGame(game).ok) {
      adoptGame(game, id);
      tabConflict.setProject(id);
      recovery.noteDraft(editor.game, { projectId: id });
      renderRules();
      draw();
    }
  });
  refreshProjects();

  function syncSessionGame() { session.game = JSON.parse(JSON.stringify(editor.game)); }
  function hud() {
    const sim = session.sim;
    const end = endTextFor(sim, { won: S.won, dead: S.dead });
    if (end) return end;
    return hudText(sim, { score: S.score });
  }
  function draw() {
    const inPlay = session.mode === 'play';
    if (doc.body?.classList.contains('playing') !== inPlay) doc.body?.classList.toggle('playing', inPlay);
    const label = playtestLabel(session.mode, lang);
    if (modeBtn.textContent !== label) modeBtn.textContent = label;
    if (inPlay) {
      drawGame(ctx, session.sim.game, session.sim, viewport, { edit: false, freshStats: true });
    } else {
      ctx.setTransform(zoom.scale, 0, 0, zoom.scale, 0, 0);
      const camera = zoomCamera(zoom);
      drawGame(ctx, editor.game, null, zoomViewport(zoom, canvas.width, canvas.height),
        { edit: true, camera, freshStats: true });
      if (keysCursorVisible && typeof ctx.strokeRect === 'function') {
        const ts = editor.game.tileSize || 32;
        const cx = Math.min(keysState.x, editor.game.width - 1) * ts - camera.x;
        const cy = Math.min(keysState.y, editor.game.height - 1) * ts - camera.y;
        const lw = 3 / (zoom.scale || 1);
        ctx.lineWidth = lw;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(cx + lw, cy + lw, ts - 2 * lw, ts - 2 * lw);
        ctx.strokeStyle = '#1c6b3c';
        ctx.strokeRect(cx + lw / 2, cy + lw / 2, ts - lw, ts - lw);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    status.textContent = pendingStatus ?? (inPlay ? hud() : `${S.edit} · ${editor.game.name}`);
    pendingStatus = null;
  }
  function zoomBounds() {
    return { levelW: editor.game.width * editor.game.tileSize, levelH: editor.game.height * editor.game.tileSize, viewW: canvas.width, viewH: canvas.height };
  }
  // Wave 30 Task 212: rect border (3px) samet aata hai, drawing
  // content box mein hai — poora rect dene se kinare ke tile galat
  // rangte the. Pointer mapping ko content-box rect do; ajeeb DOM
  // par purana rect fallback.
  function canvasRect() {
    const r = canvas.getBoundingClientRect();
    const bl = canvas.clientLeft, bt = canvas.clientTop;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (Number.isFinite(bl) && Number.isFinite(bt) && bl >= 0 && bt >= 0
        && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0
        && w <= r.width && h <= r.height
        && bl + w <= r.width + 1 && bt + h <= r.height + 1) {
      return { left: r.left + bl, top: r.top + bt, width: w, height: h };
    }
    return r;
  }
  // Wave 30 Task 212: level chhota ho to pan naye level ke andar
  // kheench lo, warna view khaali aasmaan par atka rehta tha.
  function clampZoomToGame() {
    const b = zoomBounds();
    zoom = clampPan(zoom, b.levelW, b.levelH, b.viewW, b.viewH);
  }
  function syncZoomLabels() {
    const set = (id, key) => { const node = el(id); if (node) node.textContent = zoomLabel(lang, key); };
    set('zoom-in', 'zoomIn'); set('zoom-out', 'zoomOut'); set('zoom-reset', 'reset');
  }
  // Task 217: pinch pakde hue teesri ungli zoom button dabaye to
  // snapshot purana reh jaata tha aur agla pinch-move button ka
  // zoom snap-back kar deta tha. Button ke baad pinch wahi se
  // dobara baseline karo (startPinch neeche hai; click boot ke
  // baad hi aata hai, isliye closure surakshit hai).
  const zoomButton = (next) => { zoom = next; if (pinch) startPinch(); draw(); };
  el('zoom-in')?.addEventListener('click', () => zoomButton(zoomIn(zoom, null, zoomBounds())));
  el('zoom-out')?.addEventListener('click', () => zoomButton(zoomOut(zoom, null, zoomBounds())));
  el('zoom-reset')?.addEventListener('click', () => zoomButton(resetZoom()));

  function showCard(html) {
    if (!cardEl) return;
    const active = doc.activeElement;
    if (active && active !== doc.body && !cardEl.contains?.(active)) {
      cardReturnFocus = active;
    }
    cardEl.innerHTML = html;
    cardEl.hidden = false;
    cardOpen = true;
    const dismiss = cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]');
    dismiss?.addEventListener('click', hideCard);
    const focusTarget = dismiss
      ?? cardEl.querySelector('[data-action="next"], [data-action="finish"]');
    try { focusTarget?.focus?.(); } catch { /* focus na mile to card dikh to raha hai */ }
  }
  function hideCard() {
    if (cardEl) { cardEl.hidden = true; cardEl.innerHTML = ''; }
    cardOpen = false;
    const back = cardReturnFocus;
    cardReturnFocus = null;
    if (back && back !== doc.body && back.isConnected !== false) {
      try { back.focus?.(); } catch { /* purana element gaya ho to chhodo */ }
    }
  }
  cardEl?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && cardOpen) { ev.preventDefault(); hideCard(); }
  });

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
    const types = new Set((sim.events || []).map((e) => e.type));
    for (const ev of sim.events || []) {
      if (ev.type === 'hurt' && types.has('lose')) continue;
      const name = soundForEvent(ev.type);
      if (name) sfx.play(name);
    }
    if (sim.pendingSound) { sfx.play(sim.pendingSound); sim.pendingSound = null; }
  }

  function enterPlayMode() {
    syncSessionGame();
    const check = validateGame(session.game);
    if (!check.ok) { status.textContent = formatErrors(check.errors, lang); return false; }
    enterPlay(session); modeBtn.textContent = S.edit;
    tutorialWinRecorded = false; // Task 132: ek play session, ek ✓ mark
    stomps = 0;
    ruleEngine = createRuleEngine(session.game.rules ?? []);
    if (ruleEngine.ok) ruleEngine.fire('gameStart', {}, session.sim);
    sfx.unlock();
    const st = session.game.settings || {};
    if (st.music && st.music !== 'none') sfx.startMusic(st.music, st.musicVolume ?? 0.6);
    draw();
    return true;
  }
  modeBtn.addEventListener('click', () => {
    if (session.mode === 'play') { exitToEdit(session); sfx.stopMusic(); modeBtn.textContent = S.play; hideCard(); if (winShareEl) winShareEl.hidden = true; draw(); maybeBackupReminder('session-end'); }
    else enterPlayMode();
  });
  undoBtn?.addEventListener('click', () => { if (undo(editor)) queueAutosave(); syncHistoryButtons(); draw(); });
  redoBtn?.addEventListener('click', () => { if (redo(editor)) queueAutosave(); syncHistoryButtons(); draw(); });

  const validateBtn = doc.getElementById('validate');
  let validateRunning = false;
  validateBtn?.addEventListener('click', async () => {
    if (validateRunning) return; // double-tap: dusri jaanch nahi
    validateRunning = true;
    validateBtn.disabled = true;
    validateBtn.setAttribute('aria-busy', 'true');
    validateBtn.textContent = S.validateRunning;
    status.textContent = S.validateRunning;
    try {
      await new Promise((resolve) => {
        if (view?.requestAnimationFrame) {
          view.requestAnimationFrame(() => view.requestAnimationFrame(resolve));
        } else setTimeout(resolve, 0);
      });
      let validateLevel;
      try { ({ validateLevel } = await import('./validator.js')); }
      catch { status.textContent = S.validateFailed; return; }
      const r = validateLevel(editor.game);
      const lines = [
        r.ok ? `✅ ${S.levelOk}` : `❌ ${S.levelBad}`,
        ...r.errors.map((e) => `❌ ${lang === 'hi' ? e.messageHi : lang === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
        ...r.warnings.map((e) => `⚠️ ${lang === 'hi' ? e.messageHi : lang === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
      ];
      status.textContent = lines[0]; // "जाँच हो रही है…" stale na rahe
      showCard(`<div class="text-card" role="dialog" aria-label="${escapeHTML(S.validate)}">` +
        lines.map((l) => `<p>${escapeHTML(l)}</p>`).join('') +
        `<button type="button" data-dismiss>${escapeHTML(S.ok)}</button></div>`);
    } finally {
      validateRunning = false;
      validateBtn.disabled = false;
      validateBtn.removeAttribute('aria-busy');
      validateBtn.textContent = S.validate;
    }
  });

  el('export')?.addEventListener('click', () => {
    const out = exportGameJSON(editor.game);
    if (!out.ok) { status.textContent = formatErrors(out.errors, lang); return; }
    const blob = new Blob([out.text], { type: 'application/json' });
    const a = doc.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = out.filename;
    a.click();
    URL.revokeObjectURL(a.href);
    noteBackupDone(); // Task 148
  });
  const importInput = el('import-file');
  el('import')?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    if (typeof file.size === 'number' && file.size > MAX_JSON_BYTES) {
      status.textContent = formatErrors([{ code: 'TOO_LARGE' }], lang); return;
    }
    let result;
    try { result = importGameJSON(await file.text()); }
    catch { status.textContent = formatErrors([{ code: 'BAD_JSON' }], lang); return; }
    if (!result.ok) { status.textContent = formatErrors(result.errors, lang); return; }
    adoptGame(result.game);
    renderRules();
    queueAutosave();
    draw();
  });

  const whenSelect = el('rule-when');
  const thenSelect = el('rule-then');
  const rulesList = el('rules-list');
  if (whenSelect && thenSelect) {
    whenSelect.innerHTML = RULE_EVENTS.map((e) =>
      `<option value="${e.id}">${escapeHTML(lang === 'hi' ? e.labelHi : e.labelEn)}</option>`).join('');
    thenSelect.innerHTML = RULE_ACTIONS.map((a) =>
      `<option value="${a.id}">${escapeHTML(lang === 'hi' ? a.labelHi : a.labelEn)}</option>`).join('');
  }
  function renderRules() {
    if (!rulesList) return;
    const rules = editor.game.rules ?? [];
    const L = ruleDeleteLabels(lang);
    rulesList.innerHTML = rules.length
      ? rules.map((r, i) => `<li>${escapeHTML(ruleSummary(r, lang))} <button type="button" data-rule-remove="${i}" aria-label="${escapeHTML(L.removeAria)}">${escapeHTML(L.remove)}</button></li>`).join('')
      : `<li>${escapeHTML(S.noRules)}</li>`;
  }
  const whenParamsEl = el('rule-when-params');
  const thenParamsEl = el('rule-then-params');
  const rulePreview = el('rule-preview');
  function currentDraft() {
    let draft = setThen(setWhen(createRuleDraft(), whenSelect.value, {}), thenSelect.value, {});
    const ctx = { entities: editor.game.entities, lang };
    let r = updateRuleDraftParams(draft, 'when', whenParamsEl ? collectRuleParams(whenParamsEl.querySelectorAll('[data-rule-param]')) : {}, ctx);
    if (r.ok) draft = r.draft;
    r = updateRuleDraftParams(draft, 'then', thenParamsEl ? collectRuleParams(thenParamsEl.querySelectorAll('[data-rule-param]')) : {}, ctx);
    if (r.ok) draft = r.draft;
    return { draft, errors: r.errors ?? [] };
  }
  function renderRuleParams() {
    if (whenParamsEl) whenParamsEl.innerHTML = ruleParamFormHTML('when', whenSelect.value, { lang, entities: editor.game.entities, values: defaultRuleParams('when', whenSelect.value, { entities: editor.game.entities }) });
    if (thenParamsEl) thenParamsEl.innerHTML = ruleParamFormHTML('then', thenSelect.value, { lang, entities: editor.game.entities, values: defaultRuleParams('then', thenSelect.value, { entities: editor.game.entities }) });
    updateRulePreview();
  }
  function updateRulePreview() {
    if (!rulePreview) return;
    const { draft } = currentDraft();
    rulePreview.textContent = ruleSentence(draftToRule(draft, 'preview').rule ?? { when: draft.when, then: draft.then }, lang);
  }
  whenSelect?.addEventListener('change', renderRuleParams);
  thenSelect?.addEventListener('change', renderRuleParams);
  whenParamsEl?.addEventListener('input', updateRulePreview);
  thenParamsEl?.addEventListener('input', updateRulePreview);
  renderRuleParams();
  el('rule-add')?.addEventListener('click', () => {
    const { draft, errors: paramErrors } = currentDraft();
    if (paramErrors.length) { status.textContent = formatErrors(paramErrors, lang); return; }
    const existing = editor.game.rules ?? [];
    // Wave 32 Task 224: MAX_RULES cap yahan bhi — pehle sirf schema
    // validate karta tha, rule-add dabate rehne se rules bina ruke
    // badhte aur game invalid hokar autosave/draft fail hota.
    if (existing.length >= MAX_RULES) {
      status.textContent = formatErrors([{ code: 'TOO_MANY_RULES' }], lang); return;
    }
    const { ok, rule, errors } = draftToRule(draft, `rule-${existing.length + 1}`);
    if (!ok) { status.textContent = formatErrors(errors, lang); return; }
    editor.game.rules = [...existing, rule];
    renderRules();
    queueAutosave();
  });
  renderRules();
  rulesList?.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('[data-rule-remove]');
    if (!btn) return;
    const index = Number(btn.dataset.ruleRemove);
    const rule = (editor.game.rules ?? [])[index];
    if (!rule) return;
    if (!view?.confirm(ruleDeleteConfirmText(rule, lang))) return;
    const r = removeRule(editor.game, index);
    if (r.ok) { renderRules(); queueAutosave(); pendingStatus = ruleDeleteLabels(lang).removed; draw(); }
    else status.textContent = formatErrors(r.errors, lang);
  });

  const paletteEl = el('palette');
  const paletteHint = el('palette-hint');
  function applyPalette() {
    const v = paletteVisibility(tool, lang);
    if (paletteEl) {
      if (v.hidden && paletteEl.contains?.(doc.activeElement)) {
        try { canvas.focus?.(); } catch { /* ignore */ }
      }
      paletteEl.hidden = v.hidden; paletteEl.setAttribute('aria-hidden', String(v.ariaHidden));
    }
    if (paletteHint) paletteHint.textContent = v.hint;
  }
  const panBtn = el('pan-toggle');
  const panHintEl = el('pan-hint');
  function syncPan() {
    if (panBtn) {
      panBtn.setAttribute('aria-pressed', String(isPanMode(panMode)));
      panBtn.classList.toggle('on', isPanMode(panMode));
      panBtn.textContent = panLabel(lang, 'toggle');
    }
    if (panHintEl) panHintEl.textContent = isPanMode(panMode) ? panHint(panMode, lang) : '';
  }
  panBtn?.addEventListener('click', () => {
    panMode = togglePanMode(panMode);
    // Task 221: teesri ungli beech-drag mein pan toggle dabaye to
    // chalti ungli wahi mode le — pehle pan ON karne ke baad bhi
    // paint/erase jaari rehta tha ("rang nahi lagega" hint ke
    // khilaf), aur pan OFF par bhi panning flag atka rehta tha.
    // Ek ungli ho tabhi; pinch (2+) mein endPointer faisla karega,
    // bina ungli ke kuch nahi. painting/pointers neeche declare
    // hote hain par handler boot ke baad hi chalta hai.
    if (pointers.size === 1) {
      panning = isPanMode(panMode);
      if (panning) painting = false;
    }
    syncPan();
  });
  function panOff() { if (isPanMode(panMode)) { panMode = setPanMode(panMode, false); syncPan(); } }

  doc.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.tool;
    doc.querySelectorAll('[data-tool]').forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    panOff(); applyPalette();
  }));
  function syncPressed(selector, isOn) {
    doc.querySelectorAll(selector).forEach((x) => {
      x.classList.toggle('on', isOn(x));
      x.setAttribute('aria-pressed', String(isOn(x)));
    });
  }
  doc.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => {
    layer = b.dataset.layer;
    syncPressed('[data-layer]', (x) => x === b);
  }));
  doc.querySelectorAll('[data-tile]').forEach((b) => b.addEventListener('click', () => {
    tile = Number(b.dataset.tile); tool = 'paint';
    syncPressed('[data-tile]', (x) => x === b);
    syncPressed('[data-tool]', (x) => x.dataset.tool === tool);
    panOff(); applyPalette();
  }));
  const palette = el('palette');
  for (const item of ENTITY_PALETTE) {
    const b = doc.createElement('button');
    b.type = 'button'; b.textContent = item.labelHi; b.title = item.labelEn; b.dataset.entityType = item.type;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      entityType = item.type; entityProps = item.props; tool = 'entity';
      palette.querySelectorAll('button').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      syncPressed('[data-tool]', (x) => x.dataset.tool === tool);
      panOff(); applyPalette();
    });
    palette.appendChild(b);
  }
  function canvasTile(ev) {
    // Wave 29 Task 208: size CANVAS ka hai, level ka nahi. Renderer
    // canvas (1024x448) par draw karta hai; level size (bada 48x16 /
    // chhota 20x12) dene se drag dikhai dene wale tile se alag tile
    // rangta tha. Galat coord (NaN) par null — pehle {-1,-1} fallback
    // kone tak stray line kheench deta tha; caller null ko ignore kare.
    return tileAtScreen(zoom, ev, canvasRect(),
      { w: canvas.width, h: canvas.height }, editor.game.tileSize);
  }
  let painting = false;
  let lastTile = null; // Wave 28 Task 203: tez drag ke gap bharne ko
  // Task 221: pointer jagah CANVAS-internal px mein rakho, client
  // px mein nahi. Pehle startDist/prevPointer client px mein the;
  // pinch/pan ke beech rect badle (orientation, split-screen,
  // browser chrome) to ungliyan wahi relative jagah par hote hue
  // bhi ratio/delta badal jaata tha aur zoom/pan kud jaata tha
  // (rect aadha = pinch 2x se 1x, pan bada jump). Canvas px mein
  // relative jagah wahi = hisaab wahi, rect jo bhi ho.
  const canvasPoint = (ev) => {
    const r = canvasRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * canvas.width,
      y: ((ev.clientY - r.top) / r.height) * canvas.height,
    };
  };
  const pointers = new Map();
  let pinch = null;
  const startPinch = () => {
    const [a, b] = [...pointers.values()];
    // Wave 30 Task 212: gesture-start snapshot; incremental pan
    // se center drift hota tha (ungliyan ek-ek karke move hoti hain).
    const c = pinchCenter(a, b);
    // Task 217: ek point NaN/Infinity ho to pinch snapshot kharab
    // banta tha aur agla move zoom reset kar deta tha. Aise mein
    // pinch mat banao; dono point sahi hote hi move wahi se
    // baseline le lega (neeche).
    if (!c) { pinch = null; return; }
    const r = canvasRect();
    pinch = {
      startDist: pinchDistance(a, b), startScale: zoom.scale,
      startZoom: { ...zoom },
      startCenter: c,
      // Task 217 ka 24 CSS px floor, canvas px mein badla hua
      // (gesture shuru ke rect se; beech mein rect badle to floor
      // wahi rahe, ratio ka denominator na kude).
      startFloor: Number.isFinite(r.width) && r.width > 0
        ? 24 * canvas.width / r.width : 24,
    };
  };
  canvas.addEventListener('pointerdown', (ev) => {
    keysCursorVisible = false; // Wave 23: pointer aate hi keyboard cursor chhupe
    if (session.mode !== 'edit') return;
    ev.preventDefault();
    // Capture: mouse drag canvas ke bahar jaaye to bhi move/up yahin
    // milein (touch par browser khud capture karta hai). Warna bahar
    // release par pointer map mein atka reh jaata tha aur agli tap
    // galat pinch ban jaati thi (Task 203 probe C).
    try { canvas.setPointerCapture?.(ev.pointerId); } catch { /* best-effort */ }
    pointers.set(ev.pointerId, canvasPoint(ev)); // Task 221: canvas px
    if (pointers.size >= 2) {
      // Do ungli = pinch; teesri ungli paint NA kare (pehle size 3
      // paint par gir jaata tha — probe A). Teesri par pinch rok do,
      // do par wapas aate hi endPointer nayi pinch shuru karega.
      painting = false; panning = false;
      if (pointers.size === 2) startPinch(); else pinch = null;
      return;
    }
    if (pointerAction(panMode, pointers.size) === 'pan') { panning = true; return; }
    painting = true;
    const startTile = canvasTile(ev);
    if (!startTile) { lastTile = null; return; } // galat coord: kuch mat karo
    const { x, y } = startTile;
    lastTile = { x, y };
    if (tool === 'paint') paintTile(editor, layer, x, y, tile);
    else if (tool === 'erase') {
      const r = eraseAt(editor.game, x, y);
      if (r.removed === 'entity') removeEntityAt(editor, x, y);
      else if (r.removed === 'tile') eraseTile(editor, layer, x, y);
      pendingStatus = eraseLabel(r, lang);
    }
    else if (tool === 'fill') fillTiles(editor, layer, x, y, tile);
    else if (tool === 'entity' && entityType === 'signboard' && findSignboardAt(editor.game, x, y)) {
      const labels = SIGNBOARD_EDIT_LABELS[lang] ?? SIGNBOARD_EDIT_LABELS.hi;
      const old = getSignboardText(findSignboardAt(editor.game, x, y), lang);
      const answer = view?.prompt(labels.prompt(old), old);
      if (answer !== null && answer !== undefined) {
        const r = editSignboardText(editor.game, x, y, answer);
        if (r.ok) pendingStatus = r.text ? labels.done : labels.cleared;
      }
    }
    else if (tool === 'entity') {
      const placed = placeEntity(editor, entityType, x, y, entityProps);
      // Wave 32 Task 224: cap par chup-chaap kuch na hona confusing
      // tha — wajah status mein dikhao (message error-messages se).
      if (!placed && editor.game.entities.length >= MAX_ENTITIES) {
        pendingStatus = formatErrors([{ code: 'TOO_MANY_ENTITIES' }], lang);
      }
      if (placed?.type === 'signboard') {
        const answer = view?.prompt(SIGNBOARD_LABELS[lang] ?? SIGNBOARD_LABELS.hi, '');
        if (answer !== null && answer !== undefined) {
          const live = editor.game.entities.find((e) => e.id === placed.id);
          if (live) setSignboardText(live, answer);
        }
      }
    }
    queueAutosave();
    draw();
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (session.mode !== 'edit') return;
    if (!Number.isFinite(ev.clientX) || !Number.isFinite(ev.clientY)) return; // Task 217: upar dekho
    if (!pointers.has(ev.pointerId)) return; // bina dabaye hover: kuch nahi
    const prevPointer = pointers.get(ev.pointerId);
    const point = canvasPoint(ev); // Task 221: canvas px, rect jo bhi ho
    pointers.set(ev.pointerId, point);
    if (!pinch && pointers.size === 2) startPinch(); // NaN down ke baad sahi point aaye to wahi baseline
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const center = pinchCenter(a, b); // pehle se canvas px mein
      // Snapshot se hisaab: shuru-center ke neeche wala world point
      // naye center ke neeche rahe. applyPinch startZoom par center
      // anchor karta hai, phir center khiskne ka world-hissa ghatao;
      // bounds clamp sirf aakhir mein (beech ka clamp drift laata).
      // Task 217: ungliyan ek hi jagah / bahut paas se shuru hon to
      // startDist 0 par gesture poora dead tha, aur 4px se 40px par
      // ratio 10x karke zoom seedha max par kud jaata tha. Denominator
      // par 24 CSS px ka floor: dead bhi nahi, hypersensitive bhi nahi.
      zoom = applyPinch(pinch.startZoom, pinch.startScale,
        pinchRatio(Math.max(pinch.startDist, pinch.startFloor ?? 24),
          pinchDistance(a, b)), center, null);
      zoom = (center && pinch.startCenter)
        ? panWorldBy(zoom,
          -(center.x - pinch.startCenter.x) / pinch.startScale,
          -(center.y - pinch.startCenter.y) / pinch.startScale, zoomBounds())
        : panWorldBy(zoom, 0, 0, zoomBounds());
      draw();
      return;
    }
    if (panning && prevPointer && shouldPan(panMode, pointers.size)) {
      // Task 221: delta canvas px mein hi hai (prevPointer bhi).
      zoom = panZoomBy(zoom, point.x - prevPointer.x,
        point.y - prevPointer.y, zoomBounds());
      draw();
      return;
    }
    if (!painting || pointers.size !== 1 || (tool !== 'paint' && tool !== 'erase')) return;
    const moveTile = canvasTile(ev);
    if (!moveTile) return; // galat coord: lastTile wahi, drag wahi se aage
    const { x, y } = moveTile;
    // Tez drag: pichhle tile se naye tak poori line, gap nahi
    // (probe B: 10000001). Kinare se bahut bahar jaaye to bhi clip
    // karke kinare tak line (Task 208). Erase-drag tap jaisa hi hai —
    // entity bhi hate (start/aakhri goal eraseAt khud bachata hai).
    for (const t of tileLineInBounds(lastTile?.x ?? x, lastTile?.y ?? y, x, y,
      editor.game.width, editor.game.height)) {
      if (tool === 'paint') paintTile(editor, layer, t.x, t.y, tile);
      else {
        const r = eraseAt(editor.game, t.x, t.y);
        if (r.removed === 'entity') removeEntityAt(editor, t.x, t.y);
        else if (r.removed === 'tile') eraseTile(editor, layer, t.x, t.y);
      }
    }
    lastTile = { x, y };
    draw();
  });
  const endPointer = (ev) => {
    if (!pointers.delete(ev.pointerId)) return; // canvas ke bahar ki tap: haath mat lagao
    if (pointers.size === 2) startPinch(); // 3 -> 2: pinch wahi se, jhatka nahi
    else if (pointers.size < 2) pinch = null;
    // Task 217: pinch se ek ungli bachi aur pan mode ON hai to wahi
    // ungli pan jaari rakhe (prevPointer uski aakhri jagah hai, isliye
    // jhatka nahi). Paint mode mein bachi ungli dead hi rahegi —
    // warna jhatka-paint hoga (Wave 28 pin). Pehle pan mode mein bhi
    // bachi ungli dead thi; uthakar dobara chhuna padta tha.
    if (pointers.size === 1) panning = isPanMode(panMode);
    if (pointers.size === 0) {
      if (painting) queueAutosave();
      painting = false; panning = false; lastTile = null;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  // Bahar release/cancel (capture na mile tab bhi) wahi saaf-safai:
  // pehle view-up sirf painting band karta tha, pointer atka rehta tha.
  view?.addEventListener('pointerup', endPointer);
  view?.addEventListener('pointercancel', endPointer);
  view?.addEventListener('blur', () => {
    if (painting) queueAutosave();
    pointers.clear(); pinch = null;
    painting = false; panning = false; lastTile = null;
  });

  el('new-game')?.addEventListener('click', async () => {
    const L = NEW_GAME_LABELS[lang] ?? NEW_GAME_LABELS.hi;
    if (!view?.confirm(L.confirmNewGame)) return;
    try { await store.saveProject(editor.game, autosaver.id ? { id: autosaver.id } : {}); } catch { /* purana save na ho to bhi aage badho, confirm sach tha */ }
    const naam = view?.prompt(L.namePrompt, DEFAULT_GAME_NAME);
    if (naam === null || naam === undefined) return;
    adoptGame(createBlankGame(naam));
    if (session.mode === 'play') { exitToEdit(session); hideCard(); }
    renderRules(); queueAutosave(); refreshProjects();
    pendingStatus = L.created; draw();
  });
  el('rename-game')?.addEventListener('click', () => {
    const L = NEW_GAME_LABELS[lang] ?? NEW_GAME_LABELS.hi;
    const naam = view?.prompt(L.renamePrompt, editor.game.name);
    if (naam === null || naam === undefined) return;
    const r = renameGame(editor.game, naam);
    if (r.ok) { queueAutosave(); refreshProjects(); pendingStatus = L.renamed; hideShareCard(); draw(); }
    else status.textContent = r.errors?.[0]?.code === 'EMPTY_NAME' ? L.emptyName : L.renameFailed;
  });

  const langSelect = doc.getElementById('lang');
  function applyLang() {
    S = STRINGS[lang];
    if (doc.documentElement) doc.documentElement.lang = lang === 'hinglish' ? 'hi-Latn' : lang;
    const setText = (id, text) => { const node = el(id); if (node && text) node.textContent = text; };
    setText('landing-title', S.landingTitle); setText('landing-subtitle', S.landingSubtitle);
    setText('landing-free', S.landingFree); setText('landing-offline', S.landingOffline);
    setText('landing-noaccount', S.landingNoAccount);
    setText('pilot-title', S.pilotTitle); setText('pilot-body', S.pilotBody); setText('pilot-note', S.pilotNote);
    setText('templates-title', S.templates);
    setText('board-explainer', S.boardExplainer);
    setText('feedback-summary', S.feedbackOptionalSummary);
    setText('feedback-optional-note', S.feedbackOptionalNote);
    setText('help-summary', S.helpSummary);
    modeBtn.textContent = playtestLabel(session.mode, lang);
    syncHistoryButtons(); saveIndicator.setLang(lang); syncZoomLabels();
    renderFirstVisit(el('first-visit'), lang, doc); setText('validate', S.validate);
    setText('export', S.export); setText('import', S.import); setText('share', S.share);
    setText('remix', S.remix); setText('export-html', S.exportHtml); setText('install', S.install);
    setText('rule-add', S.ruleAdd);
    const touchEl = el('touch');
    touchEl.innerHTML = touchControlsHTML(lang); // Wave 8 Task 99: hinglish labels, not Hindi fallback
    bindTouchButtons(touchEl, input);
    applyLangTo(doc, lang);
    const ng = NEW_GAME_LABELS[lang] ?? NEW_GAME_LABELS.hi;
    setText('new-game', ng.newGameButton); setText('rename-game', ng.renameButton);
    applyPalette(); syncPan(); syncCb(); renderDraftBanner();
    if (backupBanner && !backupBanner.hidden) maybeBackupReminder(backupTrigger);
    renderShareNotice(el('share-notice'), lang, 'creator', doc);
    const pn = el('landing-share-notice');
    if (pn && !pn.hidden) renderShareNotice(pn, lang, 'player', doc);
    applyTabConflictWarning(tabBanner, tabConflict.state(), lang, editor.game.name);
    if (winShareEl && !winShareEl.hidden) showWinSharePrompt();
    if (whenSelect && thenSelect) {
      const wv = whenSelect.value; const tv = thenSelect.value;
      whenSelect.innerHTML = RULE_EVENTS.map((e) =>
        `<option value="${e.id}">${escapeHTML(lang === 'hi' ? e.labelHi : e.labelEn)}</option>`).join('');
      thenSelect.innerHTML = RULE_ACTIONS.map((a) =>
        `<option value="${a.id}">${escapeHTML(lang === 'hi' ? a.labelHi : a.labelEn)}</option>`).join('');
      if (wv) whenSelect.value = wv;
      if (tv) thenSelect.value = tv;
      renderRuleParams();
    }
    syncMute(); syncWave9Controls(); renderTemplates(); renderRules(); refreshProjects(); draw();
  }
  if (langSelect) {
    langSelect.innerHTML = LANGS.map((l) =>
      `<option value="${l.code}">${escapeHTML(STRINGS[lang][l.labelKey] || l.label)}</option>`).join('');
    langSelect.value = lang;
    langSelect.addEventListener('change', () => {
      lang = normalizeLang(langSelect.value);
      try { view?.localStorage?.setItem('kheluma-lang', lang); } catch { /* ignore */ }
      applyLang();
    });
  }

  function syncWave9Controls() {
    const st = editor.game.settings || {};
    const themeSel = el('theme-select');
    if (themeSel) {
      themeSel.innerHTML = Object.entries(THEMES).map(([id, t]) =>
        `<option value="${id}">${escapeHTML(lang === 'en' ? t.labelEn : t.labelHi)}</option>`).join('');
      themeSel.value = THEMES[st.theme] ? st.theme : 'gali';
    }
    const musicSel = el('music-select');
    if (musicSel) {
      musicSel.innerHTML = `<option value="none">${escapeHTML(S.musicNone)}</option>` +
        Object.entries(MUSIC_LOOPS).map(([id, m]) =>
          `<option value="${id}">${escapeHTML(lang === 'en' ? m.labelEn : m.labelHi)}</option>`).join('');
      musicSel.value = MUSIC_LOOPS[st.music] ? st.music : 'none';
    }
    const sizeSel = el('level-size');
    if (sizeSel) {
      sizeSel.innerHTML = LEVEL_SIZES.map((z) =>
        `<option value="${z.id}">${escapeHTML(lang === 'en' ? z.labelEn : z.labelHi)} (${z.width}×${z.height})</option>`).join('');
      const cur = LEVEL_SIZES.find((z) => z.width === editor.game.width && z.height === editor.game.height);
      if (cur) sizeSel.value = cur.id;
    }
    const vol = el('music-volume');
    if (vol) vol.value = String(Math.round((st.musicVolume ?? 0.6) * 100));
    const setLbl = (id, text) => { const node = el(id); if (node && text) node.textContent = text; };
    setLbl('theme-label', S.themeLabel); setLbl('music-label', S.musicLabel);
    setLbl('music-volume-label', S.musicVolume); setLbl('level-size-label', S.levelSizeLabel);
    setLbl('hud-customize', S.hudCustomize); setLbl('endtext-customize', S.endTextCustomize);
  }
  el('theme-select')?.addEventListener('change', (ev) => {
    if (setGameSetting(editor, 'theme', ev.target.value)) { queueAutosave(); hideShareCard(); draw(); }
  });
  el('music-select')?.addEventListener('change', (ev) => {
    if (setGameSetting(editor, 'music', ev.target.value)) {
      queueAutosave();
      if (ev.target.value === 'none') sfx.stopMusic();
      else { sfx.unlock(); sfx.startMusic(ev.target.value, editor.game.settings.musicVolume ?? 0.6); }
    }
  });
  el('music-volume')?.addEventListener('input', (ev) => {
    const v = Number(ev.target.value) / 100;
    sfx.setMusicVolume(v);
    if (setGameSetting(editor, 'musicVolume', v)) queueAutosave();
  });
  el('level-size')?.addEventListener('change', (ev) => {
    const r = resizeGame(editor, ev.target.value);
    // Task 217: pinch ke beech resize ho to snapshot bhi naya baseline
    // le, warna agla move purane level ke pan par snap-back karega.
    if (r.ok) { clampZoomToGame(); if (pinch) startPinch(); queueAutosave(); syncWave9Controls(); draw(); }
  });
  el('hud-customize')?.addEventListener('click', () => {
    const cur = (editor.game.settings || {}).hud || {};
    const scoreLabel = view?.prompt(S.hudScorePrompt, cur.scoreLabel || S.score);
    if (scoreLabel === null || scoreLabel === undefined) return;
    const showTimer = view?.confirm(S.hudTimerPrompt);
    if (setGameSetting(editor, 'hud', { ...cur, scoreLabel: scoreLabel.slice(0, 24), showTimer: !!showTimer })) {
      queueAutosave(); draw();
    }
  });
  el('endtext-customize')?.addEventListener('click', () => {
    const cur = (editor.game.settings || {}).endText || {};
    const win = view?.prompt(S.winPrompt, cur.win || S.won);
    if (win === null || win === undefined) return;
    const lose = view?.prompt(S.losePrompt, cur.lose || S.dead);
    if (lose === null || lose === undefined) return;
    if (setGameSetting(editor, 'endText', { win: win.slice(0, 120), lose: lose.slice(0, 120) })) {
      queueAutosave(); draw();
    }
  });

  const muteBtn = doc.getElementById('mute');
  function syncMute() {
    if (!muteBtn) return;
    muteBtn.textContent = sfx.isMuted() ? S.unmute : S.mute;
    muteBtn.setAttribute('aria-pressed', String(sfx.isMuted()));
  }
  muteBtn?.addEventListener('click', () => {
    sfx.setMuted(!sfx.isMuted()); syncMute();
    if (!sfx.isMuted()) sfx.play('tap');
  });

  registerServiceWorker().then((reg) => {
    if (!reg.ok || !view) return;
    const banner = el('update-banner');
    const update = createUpdatePrompt({
      registration: reg.registration,
      serviceWorker: view.navigator?.serviceWorker,
      lang,
      reload: () => view.location.reload(),
      onChange: (state, strings) => {
        if (!banner) return;
        if (state.status !== 'update-available') { banner.hidden = true; return; }
        banner.hidden = false;
        banner.innerHTML = '';
        const msg = doc.createElement('span'); msg.textContent = strings.message || strings.title || '';
        const now = doc.createElement('button'); now.type = 'button'; now.textContent = strings.updateNow || 'Update';
        const later = doc.createElement('button'); later.type = 'button'; later.textContent = strings.later || 'Later';
        now.addEventListener('click', () => update.accept());
        later.addEventListener('click', () => update.dismiss());
        banner.append(msg, now, later);
      },
    });
    update.watch();
  }).catch(() => {});
  const installBtn = el('install');
  if (installBtn && view) {
    const install = createInstallPrompt(view, {
      onChange: (can) => { installBtn.hidden = !can; },
    });
    installBtn.addEventListener('click', () => install.promptInstall());
  }

  async function renderTemplates() {
    const list = el('template-list');
    if (!list) return;
    let tplMod, tutMod;
    try {
      [tplMod, tutMod] = await Promise.all(
        [import('./templates.js'), import('./tutorial-levels.js')]);
    } catch { return; /* load fail: jo list hai wahi rahe, editor chale */ }
    const { TEMPLATES, templateCopy, templatePreview } = tplMod;
    list.innerHTML = '';
    for (const tpl of TEMPLATES) {
      const card = doc.createElement('div');
      card.className = 'template-card';
      const name = tpl.name[lang] || tpl.name.hi;
      const desc = tpl.description[lang] || tpl.description.hi;
      const difficulty = { easy: S.difficultyEasy, medium: S.difficultyMedium, hard: S.difficultyHard }[tpl.difficulty] || tpl.difficulty;
      const preview = templatePreview(tpl);
      const theme = THEMES[preview.theme] || THEMES.gali;
      const musicLabel = MUSIC_LOOPS[preview.music]
        ? (lang === 'en' ? MUSIC_LOOPS[preview.music].labelEn : MUSIC_LOOPS[preview.music].labelHi)
        : S.musicNone;
      card.innerHTML = `<strong>${escapeHTML(name)}</strong><p>${escapeHTML(desc)}</p>` +
        `<p class="template-preview"><span class="theme-swatch" style="background:linear-gradient(180deg,${theme.sky} 55%,${theme.near} 56%,${theme.ground})" aria-hidden="true"></span> ` +
        `${escapeHTML(S.themeLabel)}: ${escapeHTML(lang === 'en' ? theme.labelEn : theme.labelHi)} · ${escapeHTML(S.musicLabel)}: ${escapeHTML(musicLabel)}</p>` +
        `<p class="template-meta">${escapeHTML(S.difficultyLabel)}: ${escapeHTML(difficulty)} · ~${tpl.tutorialEstimateMinutes} min*</p>` +
        `<p class="template-buttons-hint">${escapeHTML(S.templateButtonsHint)}</p>`;
      if (MUSIC_LOOPS[preview.music]) {
        const listenBtn = doc.createElement('button');
        listenBtn.type = 'button'; listenBtn.className = 'template-listen-btn';
        listenBtn.dataset.action = 'template-listen';
        listenBtn.textContent = '🎵 ' + S.musicPreview;
        listenBtn.setAttribute('aria-label', `${name} — ${S.musicPreview}`);
        listenBtn.setAttribute('aria-pressed', 'false');
        listenBtn.addEventListener('click', () => {
          if (sfx.musicPlaying() === preview.music) {
            sfx.stopMusic(); listenBtn.textContent = '🎵 ' + S.musicPreview;
            listenBtn.setAttribute('aria-label', `${name} — ${S.musicPreview}`);
            listenBtn.setAttribute('aria-pressed', 'false');
          } else {
            sfx.unlock(); sfx.startMusic(preview.music, 0.6); listenBtn.textContent = '⏹ ' + S.musicStop;
            listenBtn.setAttribute('aria-label', `${name} — ${S.musicStop}`);
            listenBtn.setAttribute('aria-pressed', 'true');
          }
        });
        card.appendChild(listenBtn);
      }
      const btn = doc.createElement('button');
      btn.type = 'button'; btn.className = 'primary template-use-btn';
      btn.dataset.action = 'template-use';
      btn.textContent = S.templateUse;
      btn.setAttribute('aria-label', `${name} — ${S.templateUse}`);
      btn.addEventListener('click', () => {
        const game = templateCopy(tpl.id);
        if (!game) return;
        adoptGame(game);
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
        renderRules(); queueAutosave(); draw();
        const tut = el('tutorial');
        if (tut) {
          tut.hidden = false;
          tut.innerHTML = `<strong>${escapeHTML(S.tutorial)} — ${escapeHTML(name)}</strong><ol>` +
            tpl.tutorialSteps.map((s) => `<li>${escapeHTML(s[lang] || s.hi)}</li>`).join('') +
            `</ol><p>*${escapeHTML(tpl.tutorialEstimateNote[lang] || tpl.tutorialEstimateNote.hi)}</p>`;
        }
      });
      card.appendChild(btn);
      const remixStartBtn = doc.createElement('button');
      remixStartBtn.type = 'button'; remixStartBtn.className = 'template-remix-btn';
      remixStartBtn.dataset.action = 'template-remix';
      remixStartBtn.textContent = S.templateRemix;
      remixStartBtn.setAttribute('aria-label', `${name} — ${S.templateRemix}`);
      remixStartBtn.addEventListener('click', async () => {
        try {
          const { startRemix } = await import('./remix.js'); // Task 171: lazy
          adoptGame(startRemix(tpl.id, { lang }));
        } catch { return; }
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
        renderRules(); queueAutosave(); draw();
      });
      card.appendChild(remixStartBtn);
      list.appendChild(card);
    }
    const tutLabels = tutorialProgressLabels(lang);
    const tutSummary = tutorialProgress.summary();
    const progressCard = doc.createElement('div');
    progressCard.className = 'template-card tutorial-progress';
    progressCard.innerHTML =
      `<p>${escapeHTML(tutLabels.progress(tutSummary.done, tutSummary.total))}</p>`;
    if (tutSummary.done > 0) {
      const resetBtn = doc.createElement('button');
      resetBtn.type = 'button'; resetBtn.className = 'tutorial-reset-btn';
      resetBtn.dataset.action = 'tutorial-reset';
      resetBtn.textContent = tutLabels.reset;
      resetBtn.setAttribute('aria-label', tutLabels.reset);
      resetBtn.addEventListener('click', () => {
        if (!view?.confirm(tutLabels.resetConfirm)) return;
        tutorialProgress.reset();
        renderTemplates();
      });
      progressCard.appendChild(resetBtn);
    }
    list.appendChild(progressCard);
    for (const lvl of tutMod.tutorialLevels()) {
      const done = tutorialProgress.isComplete(lvl.id);
      const card = doc.createElement('div');
      card.className = 'template-card tutorial-card' + (done ? ' tutorial-card--done' : '');
      card.dataset.tutorialId = lvl.id;
      card.dataset.completed = String(done);
      const name = lvl.name[lang] || lvl.name.hi;
      const desc = (lvl.description && (lvl.description[lang] || lvl.description.hi)) || '';
      card.innerHTML = `<strong>📖 ${escapeHTML(name)}</strong><p>${escapeHTML(desc)}</p>` +
        (done ? `<p class="tutorial-done">${escapeHTML(tutLabels.done)}</p>` : '');
      const btn = doc.createElement('button');
      btn.type = 'button'; btn.className = 'primary template-use-btn';
      btn.dataset.action = 'tutorial-use';
      btn.textContent = S.templateUse;
      btn.setAttribute('aria-label',
        `${name} — ${S.templateUse}` + (done ? ` — ${tutLabels.done}` : ''));
      btn.addEventListener('click', () => {
        adoptGame(lvl.game);
        activeTutorialId = lvl.id;
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
        renderRules(); queueAutosave(); draw();
        const tut = el('tutorial');
        if (tut) {
          tut.hidden = false;
          tut.innerHTML = `<strong>${escapeHTML(S.tutorial)} — ${escapeHTML(name)}</strong><ol>` +
            lvl.steps.map((st) => `<li>${escapeHTML(st[lang] || st.hi)}</li>`).join('') + `</ol>`;
        }
      });
      card.appendChild(btn);
      list.appendChild(card);
    }
    const helpEl = el('help-overlay');
    if (helpEl) {
      const helpLang = lang;
      import('./help-overlay.js').then(({ allHelpGrouped }) => {
        if (helpLang !== lang) return;
        helpEl.innerHTML = allHelpGrouped(lang).map((g) =>
          `<h3>${escapeHTML(g.title)}</h3><ul>` +
          g.items.map((e) => `<li><strong>${escapeHTML(e.name)}</strong> — ${escapeHTML(e.what)} ${escapeHTML(e.how)}</li>`).join('') +
          `</ul>`).join('');
      }).catch(() => { /* static help-text index.html mein hai hi */ });
    }
  }

  let sharedGame = null;
  const remixBtn = el('remix');
  let lastShareCard = null;
  let shareCardModule = null;
  function hideShareCard() {
    lastShareCard = null;
    const panel = el('share-card');
    if (panel) panel.hidden = true;
    const manual = el('share-card-manual');
    if (manual) manual.hidden = true;
  }
  function showManualCopyBox(url) {
    const manual = el('share-card-manual');
    const input = doc.getElementById('share-card-copy');
    if (input && url) input.value = url;
    if (manual) manual.hidden = false;
    try { input?.focus?.(); input?.select?.(); } catch { /* dabba dikh raha hai, haath se chuno */ }
  }
  function applyShareCardResult(res) {
    status.textContent = res.message;
    if (res.manualCopy) showManualCopyBox(res.url);
    else if (res.method === 'copy') {
      const manual = el('share-card-manual');
      if (manual) manual.hidden = true;
    }
  }
  async function showShareCard(link) {
    try {
      shareCardModule = await import('./share-card.js'); // Task 131: lazy
      const card = shareCardModule.buildShareCard(editor.game, {
        shareUrl: link.ok ? link.url : undefined,
      });
      if (!card.ok) return null;
      lastShareCard = { card, url: link.ok ? link.url : '' };
      const panel = el('share-card');
      const img = el('share-card-img');
      const caption = el('share-card-caption');
      if (img) { img.src = card.dataUrl; img.alt = S.shareCardAlt; }
      if (caption) {
        caption.textContent = `${card.name} • ${lang === 'en' ? card.theme.labelEn : card.theme.labelHi}` +
          (card.linkText ? ` • ${card.linkText}` : '');
      }
      const manual = el('share-card-manual');
      if (manual) manual.hidden = true;
      const copyInput = doc.getElementById('share-card-copy');
      if (copyInput) copyInput.value = lastShareCard.url;
      if (panel) panel.hidden = false;
      return card;
    } catch { return null; }
  }
  async function freshShareCard() {
    const base = (view?.location?.href || '').split('#')[0];
    const link = encodeShareLink(editor.game, base);
    return { link, card: await showShareCard(link) };
  }
  const winShare = createWinSharePrompt();
  const winShareEl = el('win-share');
  function showWinSharePrompt() {
    if (!winShareEl) return;
    renderWinSharePrompt(winShareEl, { lang,
      onShare: () => { noteWinShareShared(winShare); shareCurrentGame(winShareText(lang, editor.game.name)); },
      onLater: () => dismissWinSharePrompt(winShare) }, doc);
    winShareEl.hidden = false;
  }
  doc.getElementById('share')?.addEventListener('click', () => shareCurrentGame());
  async function shareCurrentGame(shareText = 'Mera game khelo!') {
    const base = (view?.location?.href || '').split('#')[0];
    const link = encodeShareLink(editor.game, base);
    if (!link.ok) { status.textContent = formatErrors(link.errors, lang); return; }
    const inputEl = el('share-link');
    if (inputEl) { inputEl.hidden = false; inputEl.value = link.url; inputEl.select?.(); }
    const res = await shareFlow({ navigator: view?.navigator, url: link.url, title: editor.game.name, text: shareText, lang });
    status.textContent = res.message +
      (link.warning ? ' ⚠️ ' + (link.warning[lang] || link.warning.hi) : '');
    const qrEl = el('share-qr');
    if (qrEl) {
      const zoomBtn = el('share-qr-zoom');
      const bigEl = el('share-qr-big');
      const overlayEl = el('share-qr-overlay');
      try {
        const { qrToSVG, wireShareQrZoom } = await import('./qr.js'); // Task 131: lazy
        const qr = qrToSVG(link.url, { scale: 4, decorative: true });
        const zoom = wireShareQrZoom({
          qrEl, zoomButton: zoomBtn, overlay: overlayEl,
          closeButton: el('share-qr-close'), doc,
        });
        if (qr.ok) {
          qrEl.innerHTML = qr.svg; qrEl.hidden = false;
          if (bigEl) bigEl.innerHTML = qr.svg;
          if (zoomBtn) zoomBtn.hidden = false;
        }
        else {
          qrEl.hidden = true;
          if (zoomBtn) zoomBtn.hidden = true;
          zoom?.close();
          if (!link.warning) status.textContent += ' ' + formatError(qr.error?.code, lang);
        }
      } catch {
        qrEl.hidden = true; /* QR optional hai, share link upar mil gaya */
        if (zoomBtn) zoomBtn.hidden = true;
        if (overlayEl) overlayEl.hidden = true;
      }
    }
    const card = await showShareCard(link);
    if (card) status.textContent += ' ' + (card.qr.drawn ? S.shareCardReady : S.shareCardReadyNoQr);
    sfx.play('tap');
    if (res.method !== 'cancelled') maybeBackupReminder('share'); // Task 148
  }
  async function downloadCardOrFallback(card) {
    if (shareCardModule?.downloadShareCard(doc, card)) {
      status.textContent = card.qr.drawn ? S.thumbnailDone : S.thumbnailDoneNoQr;
      return;
    }
    const res = await shareCardModule.shareCardFlow({
      navigator: null,
      clipboard: doc.defaultView?.navigator?.clipboard,
      card,
      url: lastShareCard?.url || '',
      lang,
      download: () => false,
    });
    applyShareCardResult(res);
  }
  el('thumbnail')?.addEventListener('click', async () => {
    const { card } = await freshShareCard();
    if (!card) { status.textContent = S.thumbnailFailed; return; }
    await downloadCardOrFallback(card);
  });
  doc.getElementById('share-card-download')?.addEventListener('click', async () => {
    const { card } = await freshShareCard();
    if (!card) { status.textContent = S.thumbnailFailed; return; }
    await downloadCardOrFallback(card);
  });
  doc.getElementById('share-card-share')?.addEventListener('click', async () => {
    if (!lastShareCard || !shareCardModule) {
      const { card } = await freshShareCard();
      if (!card) { status.textContent = S.thumbnailFailed; return; }
    }
    const res = await shareCardModule.shareCardFlow({
      navigator: view?.navigator,
      clipboard: doc.defaultView?.navigator?.clipboard,
      card: lastShareCard.card,
      url: lastShareCard.url,
      title: editor.game.name,
      text: 'Mera game khelo!',
      lang,
      download: (c) => shareCardModule.downloadShareCard(doc, c),
    });
    applyShareCardResult(res);
  });
  doc.getElementById('share-card-copy')?.addEventListener('click', (ev) => {
    try { ev.target?.select?.(); } catch { /* haath se chuno */ }
  });
  remixBtn?.addEventListener('click', () => {
    if (!sharedGame) return;
    const remix = remixCopy(sharedGame, { lang });
    adoptGame(remix, remix.id);
    sharedGame = null;
    remixBtn.hidden = true;
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
    renderRules();
    recovery.noteDraft(remix, { projectId: remix.id });
    autosaver.schedule(remix, { id: remix.id });
    autosaver.flush().then(refreshProjects).catch(() => { if (saveStatus) saveStatus.textContent = S.saveFailed; });
    draw();
  });

  let runtimeCache = null;
  async function loadRuntimeSources(requiredModules) {
    if (runtimeCache) return runtimeCache;
    const jsModules = {};
    for (const name of [...requiredModules, 'sfx']) {
      jsModules[name] = await (await fetch(`src/${name}.js`)).text();
    }
    runtimeCache = { css: await (await fetch('styles.css')).text(), jsModules };
    return runtimeCache;
  }
  el('export-html')?.addEventListener('click', async () => {
    try {
      const { buildExportHtml, EXPORT_REQUIRED_MODULES } = await import('./exporter.js'); // Task 131: lazy
      const out = buildExportHtml(editor.game, await loadRuntimeSources(EXPORT_REQUIRED_MODULES), { lang });
      if (!out.ok) { status.textContent = formatErrors(out.errors, lang); return; }
      const a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.html], { type: 'text/html' }));
      a.download = out.filename;
      a.click();
      URL.revokeObjectURL(a.href);
      status.textContent = '⬇ ' + (out.sizeReport[lang] || out.sizeReport.hi);
      noteBackupDone(); // Task 148
    } catch {
      status.textContent = formatError('EXPORT_MISSING_RUNTIME', lang);
    }
  });

  const cbBtn = el('cb-toggle');
  function syncCb() {
    const on = doc.body?.classList.contains(CB_SAFE_CLASS);
    if (cbBtn) { cbBtn.setAttribute('aria-pressed', String(!!on)); cbBtn.textContent = on ? S.cbSafeOff : S.cbSafe; }
  }
  try { if (view?.localStorage?.getItem(CB_SAFE_STORAGE_KEY) === '1') doc.body?.classList.add(CB_SAFE_CLASS); } catch { /* ignore */ }
  cbBtn?.addEventListener('click', () => {
    const on = doc.body?.classList.toggle(CB_SAFE_CLASS);
    try { view?.localStorage?.setItem(CB_SAFE_STORAGE_KEY, on ? '1' : '0'); } catch { /* ignore */ }
    syncCb();
  });

  el('first-visit')?.addEventListener('click', (ev) => {
    const action = ev.target?.closest?.('button[data-action]')?.dataset.action;
    if (action === 'template') el('template-list')?.scrollIntoView({ block: 'center' });
    else if (action === 'play') { if (session.mode !== 'play') enterPlayMode(); }
    else if (action === 'remix') {
      adoptGame(remixCopy(editor.game, { lang }));
      if (session.mode === 'play') { exitToEdit(session); hideCard(); }
      renderRules(); queueAutosave(); draw();
      canvas.scrollIntoView({ block: 'center' });
    }
  });
  applyLang(); syncCb(); syncHistoryButtons();

  const hash = view?.location?.hash || '';
  const landing = parseLandingHash(hash, { lang });
  const decision = landingDecision(landing);
  if (decision.mode === 'play' && landing.game) {
    sharedGame = landing.game;
    adoptGame(JSON.parse(JSON.stringify(landing.game)));
    renderRules();
    if (remixBtn) { remixBtn.hidden = false; remixBtn.textContent = landingStrings(lang).remix || S.remix; }
    const pn2 = el('landing-share-notice');
    if (pn2) { renderShareNotice(pn2, lang, 'player', doc); pn2.hidden = false; }
    enterPlayMode();
  } else if (decision.mode === 'invalid') {
    status.textContent = '⚠️ ' + (landingStrings(lang).invalidBody || 'Link kharab hai');
  } else {
    try {
      const tour = createOnboarding({
        storage: view?.localStorage,
        lang,
        reducedMotion: prefersReducedMotion(view?.matchMedia?.bind(view)),
      });
      if (tour.shouldShow()) {
        tour.start();
        const renderTour = () => {
          showCard(tour.renderHTML());
          highlightTourTarget(doc, tour.current());
          cardEl?.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => {
            const a = b.dataset.action;
            if (a === 'next') tour.next(); else if (a === 'back') tour.back();
            else if (a === 'skip') tour.skip(); else if (a === 'finish') tour.finish();
            if (tour.isActive) renderTour(); else { clearTourHighlight(doc); hideCard(); }
          }));
        };
        renderTour();
      }
    } catch { /* tour is optional */ }
  }

  canvas.addEventListener('keydown', (ev) => {
    if (session.mode !== 'edit') return;
    const r = handleEditorKey(keysState, ev);
    if (r.intent.type === 'none') return;
    if (r.preventDefault) ev.preventDefault();
    keysState = r.state;
    keysCursorVisible = true;
    const it = r.intent;
    if (it.type === 'paint') paintTile(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'erase') eraseTile(editor, it.layer, it.x, it.y);
    else if (it.type === 'fill') fillTiles(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'placeEntity') {
      const placed = placeEntity(editor, it.entityType, it.x, it.y, it.entityProps);
      if (!placed && editor.game.entities.length >= MAX_ENTITIES) {
        pendingStatus = formatErrors([{ code: 'TOO_MANY_ENTITIES' }], lang);
      }
    }
    else if (it.type === 'removeEntity') {
      editor.game.entities = editor.game.entities.filter((e) => !(e.x === it.x && e.y === it.y));
    }
    else if (it.type === 'undo') undo(editor);
    else if (it.type === 'redo') redo(editor);
    else if (it.type === 'help') { showCard(`<div class="text-card" role="dialog" aria-label="${escapeHTML(S.helpSummary)}"><pre>${escapeHTML(editorKeysHelp(lang))}</pre><button type="button" data-dismiss>${escapeHTML(S.ok)}</button></div>`); return; }
    if (['paint','erase','fill','placeEntity','removeEntity','undo','redo'].includes(it.type)) queueAutosave();
    draw();
    if (r.announcement) status.textContent = r.announcement[lang] ?? r.announcement.hi ?? '';
  });

  el('feedback-copy')?.addEventListener('click', async () => {
    const rating = Number(doc.querySelector('input[name="fb-rating"]:checked')?.value || 0);
    const input = {
      rating,
      easy: el('fb-easy')?.value || '',
      hard: el('fb-hard')?.value || '',
      phoneModel: el('fb-phone')?.value || '',
      returnAgain: el('fb-return')?.value || '',
    };
    const out = el('feedback-status');
    let summary;
    try {
      const { buildFeedbackSummary, validateFeedback } = await import('./feedback.js'); // Task 131: lazy
      const check = validateFeedback(input, lang);
      if (!check.ok) { if (out) out.textContent = '⚠️ ' + check.errors.map((e) => e.message || e.code).join(' '); return; }
      summary = buildFeedbackSummary(input, lang);
    } catch { if (out) out.textContent = S.feedbackSummaryFailed; return; }
    try { await view.navigator.clipboard.writeText(summary); if (out) out.textContent = S.copied; }
    catch { if (out) out.textContent = summary; }
  });

  let last = performance.now(); let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    if (session.mode === 'play' && !cardOpen) {
      while (acc >= 1 / 60) {
        const pl = session.sim.player;
        const willJump = input.jump && pl && !pl.jumpHeld && (pl.onGround || pl.coyote > 0);
        stepSession(session, input, 1 / 60);
        if (willJump) sfx.play('jump');
        handleSimEvents();
        acc -= 1 / 60;
        if (cardOpen) break;
      }
      if (!cardOpen && offerWinSharePrompt(winShare, session.sim, lang)) showWinSharePrompt();
      if (session.sim.won && activeTutorialId && !tutorialWinRecorded) {
        tutorialWinRecorded = true;
        if (tutorialProgress.markComplete(activeTutorialId).newlyCompleted) {
          renderTemplates();
        }
      }
      draw();
    } else acc = 0;
    requestAnimationFrame(frame);
  }
  const dpr = capDpr(view?.devicePixelRatio || 1);
  canvas.dataset.dpr = String(dpr);
  draw();
  const skeleton = el('loading-skeleton');
  if (skeleton) skeleton.hidden = true;
  requestAnimationFrame(frame);
  return { editor, session, input, store };
}

if (typeof document !== 'undefined' && document.getElementById('game')) boot();
