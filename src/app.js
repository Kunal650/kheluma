import { createEmptyGame, validateGame, MAX_JSON_BYTES, MAX_ENTITIES } from './schema.js';
import { createEditor, paintTile, eraseTile, tileLineInBounds, fillTiles, placeEntity, removeEntityAt, undo, redo, clearHistory, ENTITY_PALETTE, LEVEL_SIZES, resizeGame, setGameSetting } from './editor.js';
import { createSession, enterPlay, exitToEdit, stepSession } from './session.js';
import { drawGame, capDpr, THEMES } from './renderer.js';
import { createInputState, attachKeyboard } from './input.js';
import { touchControlsHTML, bindTouchButtons } from './touch.js';
import { createTextCard, signboardCardHTML, escapeHTML, setSignboardText, SIGNBOARD_LABELS, findSignboardAt, editSignboardText, getSignboardText, SIGNBOARD_EDIT_LABELS, signboardWriteWarning } from './signboard.js';
import { RULE_EVENTS, RULE_ACTIONS, MAX_RULES, createRuleDraft, setWhen, setThen, draftToRule, nextRuleId, ruleSentence, createRuleEngine, ruleParamFormHTML, collectRuleParams, updateRuleDraftParams, defaultRuleParams } from './rules.js';
import { createProjectStore, createAutosaver } from './storage.js';
import { exportGameJSON, importGameJSON } from './transfer.js';
import { STRINGS, normalizeLang, CB_SAFE_CLASS, CB_SAFE_STORAGE_KEY } from './strings.js';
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
import { applyLangTo, descriptorHTML, langOptionsHTML, userTextLang } from './apply-lang.js';
import { eraseAt, eraseLabel } from './erase-entity.js';
import { removeRule, ruleSummary, ruleDeleteLabels, ruleDeleteConfirmText } from './rule-delete.js';
import { formatError, formatErrors, formatRulesImportNotice, formatSignboardImportNotice, formatSignboardExportNotice, formatExportDegradedNotice } from './error-messages.js';
import { createTutorialProgress, tutorialProgressLabels } from './tutorial-progress.js';
import { createPanMode, togglePanMode, setPanMode, isPanMode, panBy as panZoomBy, pointerAction, shouldPan, panLabel, panHint } from './pan-mode.js';
import { createDraftRecovery, draftRecoveryLabels } from './draft-recovery.js';
import { renderShareNotice } from './share-notice.js';
import { createTabConflict, applyTabConflictWarning } from './tab-conflict.js';
import { createWinSharePrompt, offerWinSharePrompt, dismissWinSharePrompt, noteWinShareShared, winShareText, renderWinSharePrompt } from './win-share-prompt.js';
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
  let ruleParamsReady = false;
  let stomps = 0;
  let cardOpen = false;
  let keysState = createEditorKeysState({ width: editor.game.width, height: editor.game.height, lang });
  let keysCursorVisible = false;
  let cardReturnFocus = null;
  let zoom = createZoom(); // Wave 6 Task 72 editor zoom 1x-3x
  let panMode = createPanMode(); // Wave 7 Task 88 one-finger pan
  let panning = false;
  let pendingStatus = null; // draw() ke baad dikhane wala message
  let shareSignboardWarnings = null;
  let exportSignboardWarnings = null;
  let exportSeq = 0;
  let tutorialStorage = null;
  try { tutorialStorage = doc.defaultView?.localStorage ?? null; } catch { /* privacy mode */ }
  const tutorialProgress = createTutorialProgress({ storage: tutorialStorage });
  let activeTutorialId = null;
  let tutorialView = null; // Task 237: dikhta tutorial bhasha badalne par phir bane
  let tutorialWinRecorded = false; // one mark per play session
  let sharedGame = null;
  let lastShareCard = null;
  el('touch').innerHTML = touchControlsHTML(lang);
  let unbindTouch = bindTouchButtons(el('touch'), input);
  attachKeyboard(view || doc, input);
  const status = el('status');
  const setLiveText = (node, text) => {
    const value = text ?? ''; // Task 237: undefined "undefined" na sunaye
    if (node && node.textContent !== value) node.textContent = value;
  };
  const setStatus = (text) => setLiveText(status, text);
  function renderShareSignboardWarning() {
    const pn = el('landing-share-notice');
    if (!pn || pn.hidden || !shareSignboardWarnings) return;
    const text = formatSignboardImportNotice(shareSignboardWarnings, lang);
    if (!text || typeof pn.appendChild !== 'function' ||
        typeof doc.createElement !== 'function') return;
    try {
      const p = doc.createElement('p');
      p.className = 'share-notice signboard-warning';
      p.setAttribute?.('role', 'status');
      p.setAttribute?.('lang', lang === 'hinglish' ? 'hi-Latn' : lang);
      p.textContent = text;
      pn.appendChild(p);
    } catch { /* warning na bane to game na ruke */ }
  }
  function renderExportSignboardNotice() {
    const node = el('export-notice');
    if (!node) return;
    const text = exportSignboardWarnings
      ? [formatSignboardExportNotice(exportSignboardWarnings, lang),
        formatExportDegradedNotice(exportSignboardWarnings, lang)]
        .filter(Boolean).join(' ') || null : null;
    if (!text) { node.hidden = true; setLiveText(node, ''); return; }
    node.setAttribute?.('lang', lang === 'hinglish' ? 'hi-Latn' : lang);
    node.hidden = false; // pehle dikhao, phir likho — ghoshna ho
    setLiveText(node, text);
  }
  function noteExportSignboardWarnings(warnings) {
    exportSignboardWarnings = warnings ?? null;
    renderExportSignboardNotice();
  }
  const modeBtn = el('mode');
  const cardEl = el('card');
  const remixBtn = el('remix'); // Task 292: adoptGame chhupata hai
  const winShareEl = el('win-share'); // Task 292: adoptGame chhupata hai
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
  let refreshSeq = 0; let adoptSeq = 0; // Task 282: purani async list/load naye ko na kuchle
  async function refreshProjects() {
    if (!projectSelect) return;
    const seq = ++refreshSeq;
    try {
      const list = await store.listProjects();
      if (seq !== refreshSeq) return;
      projectSelect.innerHTML = `<option value="">${escapeHTML(S.myProjects)}</option>` +
        list.map((p) => `<option value="${escapeHTML(p.id)}" lang="${userTextLang(p.name, lang)}">${escapeHTML(p.name)}</option>`).join('');
      const current = autosaver.id;
      projectSelect.value = current && list.some((p) => p.id === current) ? current : '';
    } catch { /* storage unavailable: editor still works */ }
  }
  function syncProjectSelect(projectId = autosaver.id) {
    if (!projectSelect) return;
    const has = [...(projectSelect.options ?? [])].some((o) => o.value === projectId);
    projectSelect.value = has ? projectId : '';
  }
  let localStore = null;
  try { localStore = view?.localStorage ?? null; } catch { /* file:// */ }
  const recovery = createDraftRecovery({ storage: localStore });
  const backupBanner = el('backup-banner');
  let backupEdited = false, backupSnoozed = false, backupDismissed = false, backupTrigger = 'share';
  function hideBackup() { if (backupBanner) { backupBanner.hidden = true; if (backupBanner.innerHTML !== '') backupBanner.innerHTML = ''; } }
  async function maybeBackupReminder(trigger, force = false) {
    backupTrigger = trigger;
    if (!backupBanner || backupSnoozed || backupDismissed) return;
    if (!force && !backupBanner.hidden) return; // Task 232: wahi banner dobara nahi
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
  function noteBackupDone(game = editor.game) {
    hideBackup();
    import('./backup-reminder.js').then((m) => m.noteBackupDone(localStore, game)).catch(() => {});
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
  function syncKeysToGame() {
    if (keysState.width === editor.game.width
        && keysState.height === editor.game.height) return;
    keysState = createEditorKeysState({ ...keysState,
      width: editor.game.width, height: editor.game.height });
  }
  function resetTemplateListenButtons() {
    const btns = [];
    try {
      for (const b of doc.querySelectorAll?.('[data-action="template-listen"]') ?? []) btns.push(b);
    } catch { /* neeche wala raasta hai */ }
    if (!btns.length) {
      for (const card of el('template-list')?.children ?? []) {
        for (const b of card?.children ?? []) btns.push(b);
      }
    }
    for (const b of btns) {
      if (b?.dataset?.action !== 'template-listen') continue;
      b.textContent = '🎵 ' + S.musicPreview;
      b.setAttribute?.('aria-pressed', 'false');
      const name = b.dataset.templateName;
      b.setAttribute?.('aria-label',
        name ? `${name} — ${S.musicPreview}` : S.musicPreview);
    }
  }
  function adoptGame(game, projectId = null) {
    adoptSeq += 1; // Task 282: chalti purani load/import ab stale hai
    if (autosaver.pending) autosaver.flush().catch(() => { /* draft/indicator sach bolega */ });
    editor.game = game; activeTutorialId = null;
    tutorialView = null;
    const tutEl = el('tutorial');
    if (tutEl) { tutEl.hidden = true; tutEl.innerHTML = ''; }
    if (winShareEl) winShareEl.hidden = true;
    hideShareCard(); hideBackup();
    sharedGame = null;
    if (remixBtn) remixBtn.hidden = true;
    const shareNotice = el('landing-share-notice');
    if (shareNotice) shareNotice.hidden = true;
    shareSignboardWarnings = null; // Task 299: purani warning naye game par nahi
    exportSignboardWarnings = null; // Task 301: purane export ki warning bhi nahi
    exportSeq += 1; // Task 306: pending HTML export ab stale hai
    renderExportSignboardNotice();
    input.left = false; input.right = false; input.jump = false;
    ruleEngine = null; stomps = 0;
    syncKeysToGame();
    cardReturnFocus = null;
    if (session.mode === 'play') { exitToEdit(session); hideCard(false); }
    else hideCard(false);
    clearTourHighlight(doc);
    sfx.stopMusic(); // Task 282: purani dhun naye music-select ke khilaaf na baje
    resetTemplateListenButtons();
    if (ruleParamsReady) renderRuleParams();
    syncWave9Controls();
    clampZoomToGame(); // Wave 30 Task 212: chhota game aaye to pan bahar na atke
    autosaver.reset(projectId); syncProjectSelect(projectId); refreshProjects();
    clearHistory(editor); syncHistoryButtons();
  }
  if (store.backend === 'memory') {
    pendingStatus = lang === 'en' ? '⚠️ Save storage could not open — this game stays only for this visit, download a backup.'
      : lang === 'hinglish' ? '⚠️ Save wali jagah nahi khuli — game sirf is baar ke liye rahega, backup download kar lo.'
      : '⚠️ सेव वाली जगह नहीं खुली — गेम सिर्फ़ इस बार के लिए रहेगा, बैकअप डाउनलोड कर लो।';
  }
  let draftRenderedFor = null; let draftRenderedLang = null;
  function renderDraftBanner() {
    if (!draftBanner) return;
    if (draftRenderedFor === draftCandidate && draftRenderedLang === lang) return;
    draftRenderedFor = draftCandidate; draftRenderedLang = lang;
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
      if (session.mode === 'play') { exitToEdit(session); hideCard(false); }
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
    if (!id) { syncProjectSelect(); return; }
    const seq = ++adoptSeq; // Task 282: baad wala chunav/adopt jeete
    const game = await store.loadProject(id).catch(() => null);
    if (seq !== adoptSeq) return;
    if (game && validateGame(game).ok) {
      adoptGame(game, id);
      tabConflict.setProject(id);
      recovery.noteDraft(editor.game, { projectId: id });
      renderRules();
      draw();
    } else { syncProjectSelect(); refreshProjects(); } // corrupt/gayab: select asal game par laute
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
    setStatus(pendingStatus ?? (inPlay ? hud() : `${S.edit} · ${editor.game.name}`));
    pendingStatus = null;
  }
  function zoomBounds() {
    return { levelW: editor.game.width * editor.game.tileSize, levelH: editor.game.height * editor.game.tileSize, viewW: canvas.width, viewH: canvas.height };
  }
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
  function clampZoomToGame() {
    const b = zoomBounds();
    zoom = clampPan(zoom, b.levelW, b.levelH, b.viewW, b.viewH);
  }
  function syncZoomLabels() {
    const set = (id, key) => { const node = el(id); if (node) node.textContent = zoomLabel(lang, key); };
    set('zoom-in', 'zoomIn'); set('zoom-out', 'zoomOut'); set('zoom-reset', 'reset');
  }
  const zoomButton = (next) => { zoom = next; if (pinch) startPinch(); draw(); };
  el('zoom-in')?.addEventListener('click', () => zoomButton(zoomIn(zoom, null, zoomBounds())));
  el('zoom-out')?.addEventListener('click', () => zoomButton(zoomOut(zoom, null, zoomBounds())));
  el('zoom-reset')?.addEventListener('click', () => zoomButton(resetZoom()));
  let openCard = null;
  const focusUsable = (node) => {
    if (!node || node === doc.body || node.disabled ||
        node.isConnected === false || node.hidden === true) return false;
    try { return !node.closest?.('[hidden]'); } catch { return true; }
  };
  const isTypingNode = (node) => !!(node && (node.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(
      typeof node.tagName === 'string' ? node.tagName.toUpperCase() : '')));
  function wireCardDismiss() {
    const dismiss = cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]');
    dismiss?.addEventListener('click', () => hideCard());
    return dismiss;
  }
  function showCard(html, open = null) {
    if (!cardEl) return false;
    if (cardOpen && !cardEl.hidden && cardEl.innerHTML === html) {
      if (open) openCard = open; // wahi card, naya state yaad rakho
      return false; // Task 232
    }
    const active = doc.activeElement;
    if (active && active !== doc.body && !cardEl.contains?.(active)) {
      cardReturnFocus = active;
    }
    cardEl.innerHTML = html;
    cardEl.hidden = false;
    cardOpen = true;
    openCard = open;
    const dismiss = wireCardDismiss();
    let focusTarget = focusUsable(dismiss) ? dismiss
      : cardEl.querySelector('[data-action="next"], [data-action="finish"]');
    if (!focusUsable(focusTarget)) {
      try { cardEl.tabIndex = -1; } catch { /* chup */ }
      focusTarget = cardEl;
    }
    const typing = isTypingNode(active);
    const qrOverlay = el('share-qr-overlay');
    const modalOpen = !!(qrOverlay && qrOverlay.hidden === false);
    if (!typing && !modalOpen) {
      try { focusTarget?.focus?.(); } catch {
        try { cardEl.tabIndex = -1; cardEl.focus?.(); } catch { /* card dikh to raha hai */ }
      }
    }
    return true; // Task 237: caller jaane card announce hua ya wahi tha
  }
  function cardFocusSelector(active) {
    const action = active?.dataset?.action;
    if (action) return `[data-action="${action}"]`;
    if (active?.hasAttribute?.('data-dismiss')) return '[data-dismiss]';
    return null;
  }
  function rerenderOpenCard() {
    if (!cardOpen || !cardEl || cardEl.hidden || !openCard) return;
    const html = openCard.render(lang);
    if (!html || html === cardEl.innerHTML) return;
    const active = doc.activeElement;
    const focusSel = active && cardEl.contains?.(active)
      ? cardFocusSelector(active) : null;
    cardEl.innerHTML = html;
    wireCardDismiss();
    openCard.wire?.();
    if (focusSel) {
      try { cardEl.querySelector(focusSel)?.focus?.(); } catch { /* card dikh raha hai */ }
    }
  }
  function renderTutorial() {
    const tut = el('tutorial');
    if (!tut || !tutorialView) return;
    tut.hidden = false;
    const name = typeof tutorialView.name === 'string'
      ? tutorialView.name : (tutorialView.name[lang] || tutorialView.name.hi);
    const tutHtml = `<strong>${escapeHTML(S.tutorial)} — ${escapeHTML(name)}</strong><ol>` +
      tutorialView.steps.map((st) => `<li>${escapeHTML(st[lang] || st.hi)}</li>`).join('') +
      `</ol>` + (tutorialView.note
        ? `<p>*${escapeHTML(tutorialView.note[lang] || tutorialView.note.hi)}</p>` : '');
    if (tut.innerHTML !== tutHtml) tut.innerHTML = tutHtml;
  }
  function hideCard(redraw = true) {
    let active = null;
    try { active = doc.activeElement; } catch { /* chup */ }
    const focusDying = !active || active === doc.body || active === cardEl ||
      !!(cardEl && cardEl.contains?.(active));
    if (cardEl) { cardEl.hidden = true; if (cardEl.innerHTML !== '') cardEl.innerHTML = ''; }
    cardOpen = false;
    openCard = null; // Task 241: band card bhasha par na jage
    const back = cardReturnFocus;
    cardReturnFocus = null;
    const qrOverlay = el('share-qr-overlay');
    const modalOpen = !!(qrOverlay && qrOverlay.hidden === false);
    const modalClose = modalOpen ? el('share-qr-close') : null;
    let target = null;
    if (modalOpen) {
      if (focusUsable(modalClose)) target = modalClose;
      else {
        try { qrOverlay.tabIndex = -1; } catch { /* chup */ }
        target = qrOverlay;
      }
    } else if (focusUsable(back) && !(cardEl && cardEl.contains?.(back))) {
      target = back;
    } else if (back) {
      target = canvas; // opener tha, ab kaam ka nahi: ghar canvas hai
    }
    if (focusDying && target) {
      try { target.focus?.(); } catch {
        if (target !== canvas && !modalOpen) {
          try { canvas.focus?.(); } catch { /* focus best-effort hai */ }
        }
      }
    }
    if (redraw) draw();
  }
  const plainEscape = (ev) => !!ev && ev.key === 'Escape' &&
    !ev.ctrlKey && !ev.metaKey && !ev.altKey &&
    !ev.isComposing && ev.keyCode !== 229 && !ev.defaultPrevented;
  cardEl?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && cardOpen && !ev.repeat && plainEscape(ev)) {
      ev.preventDefault(); hideCard();
    }
  });
  doc.addEventListener?.('keydown', (ev) => {
    if (!ev || ev.key !== 'Escape') return;
    const qrOverlay = el('share-qr-overlay');
    const modalOpen = !!(qrOverlay && qrOverlay.hidden === false);
    if (!cardOpen && !modalOpen) return; // kuch khula nahi: Escape azaad
    if (ev.repeat) { // dabaye rakha Escape: dusra dialog band na ho
      try { ev.preventDefault?.(); } catch { /* chup */ }
      return;
    }
    if (!cardOpen || !plainEscape(ev)) return; // modal akela: qr.js ka kaam
    let active = null;
    try { active = doc.activeElement; } catch { /* chup */ }
    const inCard = !!(active && cardEl &&
      (active === cardEl || cardEl.contains?.(active)));
    if (modalOpen && !inCard) return; // upar wala modal pehle band ho
    if (!inCard && isTypingNode(active)) return; // Escape us dabbe ka hai
    try { ev.preventDefault?.(); } catch { /* chup */ }
    hideCard();
  });
  function handleSimEvents() {
    const sim = session.sim;
    for (const ev of sim.events || []) {
      if (ev.type === 'signboard') {
        const entity = sim.game.entities.find((e) => e.id === ev.id);
        if (entity) {
          const render = (l) => {
            const card = createTextCard(entity, l);
            return card ? signboardCardHTML(card, l) : '';
          };
          const html = render(lang);
          if (html) showCard(html, { render });
        }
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
      const pending = sim.pendingText;
      sim.pendingText = null;
      const render = (l) => {
        const text = l === 'en'
          ? (pending.textEn || pending.textHi)
          : (pending.textHi || pending.textEn);
        const textLang = l === 'en' ? (pending.textEn ? 'en' : 'hi') : (pending.textHi ? 'hi' : 'en');
        return text ? signboardCardHTML({ id: 'rule-text', text, lang: textLang }, l) : '';
      };
      const html = render(lang);
      if (html) showCard(html, { render });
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
    if (!check.ok) { setStatus(formatErrors(check.errors, lang)); return false; }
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
    if (session.mode === 'play') { exitToEdit(session); sfx.stopMusic(); modeBtn.textContent = S.play; hideCard(false); if (winShareEl) winShareEl.hidden = true; draw(); maybeBackupReminder('session-end'); }
    else enterPlayMode();
  });
  function exitPlayForEdit() {
    if (session.mode !== 'play') return;
    exitToEdit(session); sfx.stopMusic();
    cardReturnFocus = null; hideCard(false);
    if (winShareEl) winShareEl.hidden = true;
    input.left = false; input.right = false; input.jump = false;
    ruleEngine = null; stomps = 0;
    resetTemplateListenButtons();
  }
  const historyTopUsable = (stack) => {
    const top = stack[stack.length - 1];
    return !!top && (!top.game || top.game === editor.game);
  };
  undoBtn?.addEventListener('click', () => { if (historyTopUsable(editor.undoStack)) exitPlayForEdit(); if (undo(editor)) { queueAutosave(); syncWave9Controls(); } syncKeysToGame(); syncRuleParamEntities(); syncHistoryButtons(); draw(); });
  redoBtn?.addEventListener('click', () => { if (historyTopUsable(editor.redoStack)) exitPlayForEdit(); if (redo(editor)) { queueAutosave(); syncWave9Controls(); } syncKeysToGame(); syncRuleParamEntities(); syncHistoryButtons(); draw(); });
  const validateBtn = doc.getElementById('validate');
  let validateRunning = false;
  validateBtn?.addEventListener('click', async () => {
    if (validateRunning) return; // double-tap: dusri jaanch nahi
    validateRunning = true;
    validateBtn.disabled = true;
    validateBtn.setAttribute('aria-busy', 'true');
    validateBtn.textContent = S.validateRunning;
    setStatus(S.validateRunning);
    try {
      await new Promise((resolve) => {
        if (view?.requestAnimationFrame) {
          view.requestAnimationFrame(() => view.requestAnimationFrame(resolve));
        } else setTimeout(resolve, 0);
      });
      let validateLevel;
      try { ({ validateLevel } = await import('./validator.js')); }
      catch { setStatus(S.validateFailed); return; }
      const r = validateLevel(editor.game);
      const validateLines = (l) => {
        const T = STRINGS[l];
        return [
          r.ok ? `✅ ${T.levelOk}` : `❌ ${T.levelBad}`,
          ...r.errors.map((e) => `❌ ${l === 'hi' ? e.messageHi : l === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
          ...r.warnings.map((e) => `⚠️ ${l === 'hi' ? e.messageHi : l === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
        ];
      };
      const render = (l) => `<div class="text-card" role="dialog" aria-label="${escapeHTML(STRINGS[l].validate)}">` +
        validateLines(l).map((line) => `<p>${escapeHTML(line)}</p>`).join('') +
        `<button type="button" data-dismiss>${escapeHTML(STRINGS[l].ok)}</button></div>`;
      const lines = validateLines(lang);
      const cardWasOpen = cardOpen && cardEl && !cardEl.hidden;
      const cardWritten = showCard(render(lang), { render });
      cardReturnFocus = validateBtn;
      if (cardWasOpen) setStatus(cardWritten ? '' : lines[0]);
    } finally {
      validateRunning = false;
      validateBtn.disabled = false;
      validateBtn.removeAttribute('aria-busy');
      validateBtn.textContent = S.validate;
    }
  });
  el('export')?.addEventListener('click', () => {
    exportSeq += 1; // Task 306: pending HTML export ab stale hai
    try {
      const out = exportGameJSON(editor.game);
      if (!out.ok) {
        noteExportSignboardWarnings(null); // Task 301: file bani nahi
        setStatus(formatErrors(out.errors, lang)); return;
      }
      const blob = new Blob([out.text], { type: 'application/json' });
      const a = doc.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = out.filename;
      a.click();
      URL.revokeObjectURL(a.href);
      noteExportSignboardWarnings(out.warnings);
      noteBackupDone(); // Task 148
    } catch {
      noteExportSignboardWarnings(null);
      setStatus(formatError(null, lang));
    }
  });
  const importInput = el('import-file');
  el('import')?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    importInput.value = ''; // Task 282: wahi file dobara chunne par bhi change aaye
    if (!file) return;
    const seq = ++adoptSeq; // Task 282: beech mein template/project aaye to import stale
    if (typeof file.size === 'number' && file.size > MAX_JSON_BYTES) {
      setStatus(formatErrors([{ code: 'TOO_LARGE' }], lang)); return;
    }
    let result;
    try { result = importGameJSON(await file.text()); }
    catch { if (seq === adoptSeq) setStatus(formatErrors([{ code: 'BAD_JSON' }], lang)); return; }
    if (seq !== adoptSeq) return;
    if (!result.ok) { setStatus(formatErrors(result.errors, lang)); return; }
    adoptGame(result.game);
    renderRules();
    queueAutosave();
    const notices = [
      pendingStatus,
      formatRulesImportNotice(result.warnings, lang),
      formatSignboardImportNotice(result.warnings, lang),
    ].filter(Boolean);
    pendingStatus = notices.length ? notices.join(' ') : null;
    draw();
  });
  const whenSelect = el('rule-when');
  const thenSelect = el('rule-then');
  const rulesList = el('rules-list');
  if (whenSelect && thenSelect) {
    whenSelect.innerHTML = RULE_EVENTS.map((e) =>
      `<option value="${e.id}">${escapeHTML(lang === 'en' ? e.labelEn : lang === 'hinglish' ? e.labelHinglish : e.labelHi)}</option>`).join('');
    thenSelect.innerHTML = RULE_ACTIONS.map((a) =>
      `<option value="${a.id}">${escapeHTML(lang === 'en' ? a.labelEn : lang === 'hinglish' ? a.labelHinglish : a.labelHi)}</option>`).join('');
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
    const errors = [];
    let r = updateRuleDraftParams(draft, 'when', whenParamsEl ? collectRuleParams(whenParamsEl.querySelectorAll('[data-rule-param]')) : {}, ctx);
    if (r.ok) draft = r.draft; else errors.push(...(r.errors ?? []));
    r = updateRuleDraftParams(draft, 'then', thenParamsEl ? collectRuleParams(thenParamsEl.querySelectorAll('[data-rule-param]')) : {}, ctx);
    if (r.ok) draft = r.draft; else errors.push(...(r.errors ?? []));
    return { draft, errors };
  }
  function renderRuleParams(keepValues = false) {
    const keep = (el, side) => el && (keepValues === true || keepValues === side)
      ? collectRuleParams(el.querySelectorAll('[data-rule-param]')) : {};
    if (whenParamsEl) whenParamsEl.innerHTML = ruleParamFormHTML('when', whenSelect.value, { lang, entities: editor.game.entities, values: { ...defaultRuleParams('when', whenSelect.value, { entities: editor.game.entities }), ...keep(whenParamsEl, 'when') } });
    if (thenParamsEl) thenParamsEl.innerHTML = ruleParamFormHTML('then', thenSelect.value, { lang, entities: editor.game.entities, values: { ...defaultRuleParams('then', thenSelect.value, { entities: editor.game.entities }), ...keep(thenParamsEl, 'then') } });
    updateRulePreview();
  }
  function syncRuleParamEntities() { if (ruleParamsReady) renderRuleParams(true); }
  function updateRulePreview() {
    if (!rulePreview) return;
    const { draft, errors } = currentDraft();
    if (errors.length) { setLiveText(rulePreview, formatErrors(errors, lang)); return; }
    if ((editor.game.rules ?? []).length >= MAX_RULES) {
      setLiveText(rulePreview, formatErrors([{ code: 'TOO_MANY_RULES' }], lang)); return;
    }
    const built = draftToRule(draft, 'preview');
    if (!built.ok) { setLiveText(rulePreview, formatErrors(built.errors, lang)); return; }
    setLiveText(rulePreview, ruleSentence(built.rule, lang));
  }
  whenSelect?.addEventListener('change', () => renderRuleParams('then'));
  thenSelect?.addEventListener('change', () => renderRuleParams('when'));
  whenParamsEl?.addEventListener('input', updateRulePreview);
  thenParamsEl?.addEventListener('input', updateRulePreview);
  renderRuleParams();
  ruleParamsReady = true;
  el('rule-add')?.addEventListener('click', () => {
    const { draft, errors: paramErrors } = currentDraft();
    if (paramErrors.length) { setStatus(formatErrors(paramErrors, lang)); return; }
    const existing = editor.game.rules ?? [];
    if (existing.length >= MAX_RULES) {
      setStatus(formatErrors([{ code: 'TOO_MANY_RULES' }], lang)); return;
    }
    const { ok, rule, errors } = draftToRule(draft, nextRuleId(existing));
    if (!ok) { setStatus(formatErrors(errors, lang)); return; }
    editor.game.rules = [...existing, rule];
    renderRules();
    updateRulePreview(); // Task 276: 100va judte hi cap bole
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
    if (r.ok) { renderRules(); updateRulePreview(); queueAutosave(); pendingStatus = ruleDeleteLabels(lang).removed; draw(); }
    else setStatus(formatErrors(r.errors, lang));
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
    setLiveText(paletteHint, v.hint);
  }
  const panBtn = el('pan-toggle');
  const panHintEl = el('pan-hint');
  function syncPan() {
    if (panBtn) {
      panBtn.setAttribute('aria-pressed', String(isPanMode(panMode)));
      panBtn.classList.toggle('on', isPanMode(panMode));
      panBtn.textContent = panLabel(lang, 'toggle');
      panBtn.setAttribute('aria-label', panLabel(lang, 'toggle'));
    }
    setLiveText(panHintEl, isPanMode(panMode) ? panHint(panMode, lang) : '');
  }
  panBtn?.addEventListener('click', () => {
    panMode = togglePanMode(panMode);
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
    return tileAtScreen(zoom, ev, canvasRect(),
      { w: canvas.width, h: canvas.height }, editor.game.tileSize);
  }
  let painting = false;
  let lastTile = null; // Wave 28 Task 203: tez drag ke gap bharne ko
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
    const c = pinchCenter(a, b);
    if (!c) { pinch = null; return; }
    const r = canvasRect();
    pinch = {
      startDist: pinchDistance(a, b), startScale: zoom.scale,
      startZoom: { ...zoom },
      startCenter: c,
      startFloor: Number.isFinite(r.width) && r.width > 0
        ? 24 * canvas.width / r.width : 24,
    };
  };
  canvas.addEventListener('pointerdown', (ev) => {
    keysCursorVisible = false; // Wave 23: pointer aate hi keyboard cursor chhupe
    if (session.mode !== 'edit') return;
    ev.preventDefault();
    try { canvas.setPointerCapture?.(ev.pointerId); } catch { /* best-effort */ }
    pointers.set(ev.pointerId, canvasPoint(ev)); // Task 221: canvas px
    if (pointers.size >= 2) {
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
        if (r.ok) {
          const warning = signboardWriteWarning(r, lang);
          pendingStatus = r.text
            ? labels.done + (warning ? ` ${warning}` : '')
            : (warning ?? labels.cleared);
        }
      }
    }
    else if (tool === 'entity') {
      const placed = placeEntity(editor, entityType, x, y, entityProps);
      if (!placed && editor.game.entities.length >= MAX_ENTITIES) {
        pendingStatus = formatErrors([{ code: 'TOO_MANY_ENTITIES' }], lang);
      }
      if (placed?.type === 'signboard') {
        const answer = view?.prompt(SIGNBOARD_LABELS[lang] ?? SIGNBOARD_LABELS.hi, '');
        if (answer !== null && answer !== undefined) {
          const live = editor.game.entities.find((e) => e.id === placed.id);
          if (live) {
            const warning = signboardWriteWarning(
              setSignboardText(live, answer), lang);
            if (warning) pendingStatus = warning;
          }
        }
      }
    }
    queueAutosave();
    if (tool === 'entity' || tool === 'erase') syncRuleParamEntities(); // Task 282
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
      zoom = panZoomBy(zoom, point.x - prevPointer.x,
        point.y - prevPointer.y, zoomBounds());
      draw();
      return;
    }
    if (!painting || pointers.size !== 1 || (tool !== 'paint' && tool !== 'erase')) return;
    const moveTile = canvasTile(ev);
    if (!moveTile) return; // galat coord: lastTile wahi, drag wahi se aage
    const { x, y } = moveTile;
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
    if (pointers.size === 1) panning = isPanMode(panMode);
    if (pointers.size === 0) {
      if (painting) { queueAutosave(); if (tool === 'erase') syncRuleParamEntities(); }
      painting = false; panning = false; lastTile = null;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  view?.addEventListener('pointerup', endPointer);
  view?.addEventListener('pointercancel', endPointer);
  view?.addEventListener('blur', () => {
    if (painting) { queueAutosave(); if (tool === 'erase') syncRuleParamEntities(); }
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
    if (session.mode === 'play') { exitToEdit(session); hideCard(false); }
    renderRules(); queueAutosave(); refreshProjects();
    pendingStatus = L.created; draw();
  });
  el('rename-game')?.addEventListener('click', () => {
    const L = NEW_GAME_LABELS[lang] ?? NEW_GAME_LABELS.hi;
    const naam = view?.prompt(L.renamePrompt, editor.game.name);
    if (naam === null || naam === undefined) return;
    const r = renameGame(editor.game, naam);
    if (r.ok) { queueAutosave(); refreshProjects(); pendingStatus = L.renamed; hideShareCard(); draw(); }
    else setStatus(r.errors?.[0]?.code === 'EMPTY_NAME' ? L.emptyName : L.renameFailed);
  });
  const langSelect = doc.getElementById('lang');
  let lastAppliedLang = null;
  let updatePrompt = null; // Task 241: khula update banner bhasha le
  function applyLang() {
    const langChanged = lang !== lastAppliedLang;
    lastAppliedLang = lang;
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
    let touchFocus = null;
    try {
      const active = doc.activeElement;
      if (active && touchEl?.contains?.(active)) {
        touchFocus = active.dataset?.touch ||
          active.getAttribute?.('data-touch') || null;
      }
    } catch { /* chup */ }
    unbindTouch?.(); // Task 292: daba button input atka na chhode
    touchEl.innerHTML = touchControlsHTML(lang); // Wave 8 Task 99: hinglish labels, not Hindi fallback
    unbindTouch = bindTouchButtons(touchEl, input);
    if (touchFocus) {
      try {
        touchEl.querySelector?.(`[data-touch="${touchFocus}"]`)?.focus?.();
      } catch { /* focus best-effort */ }
    }
    applyLangTo(doc, lang);
    try {
      const desc = doc.querySelector?.('.descriptor');
      if (desc) desc.innerHTML = descriptorHTML(lang);
    } catch { /* descriptor na mile to bhasha badalna na ruke */ }
    const ng = NEW_GAME_LABELS[lang] ?? NEW_GAME_LABELS.hi;
    setText('new-game', ng.newGameButton); setText('rename-game', ng.renameButton);
    el('new-game')?.setAttribute?.('aria-label', ng.newGameButton);
    el('rename-game')?.setAttribute?.('aria-label', ng.renameButton);
    doc.querySelectorAll?.('input[name="fb-rating"]')?.forEach?.((r) =>
      r.setAttribute?.('aria-label', `${S.ratingWord} ${r.value}`));
    applyPalette(); syncPan(); syncCb(); renderDraftBanner();
    if (langChanged && backupBanner && !backupBanner.hidden) maybeBackupReminder(backupTrigger, true);
    renderShareNotice(el('share-notice'), lang, 'creator', doc);
    const pn = el('landing-share-notice');
    if (pn && !pn.hidden) {
      renderShareNotice(pn, lang, 'player', doc);
      renderShareSignboardWarning(); // Task 299: bhasha ke saath warning bhi
    }
    renderExportSignboardNotice(); // Task 301: export warning nayi bhasha mein
    applyTabConflictWarning(tabBanner, tabConflict.state(), lang, editor.game.name);
    if (langChanged && winShareEl && !winShareEl.hidden) showWinSharePrompt();
    if (tutorialView && el('tutorial') && !el('tutorial').hidden) renderTutorial();
    if (langChanged) rerenderOpenCard();
    if (langChanged) setLiveText(el('feedback-status'), '');
    if (langChanged) updatePrompt?.setLang?.(lang);
    if (langChanged && lastShareCard && el('share-card') && !el('share-card').hidden) {
      setLiveText(el('share-card-caption'), shareCardCaption(lastShareCard.card));
    }
    if (whenSelect && thenSelect) {
      let wv = whenSelect.value; let tv = thenSelect.value;
      if (!RULE_EVENTS.some((e) => e.id === wv)) wv = RULE_EVENTS[0].id;
      if (!RULE_ACTIONS.some((a) => a.id === tv)) tv = RULE_ACTIONS[0].id;
      whenSelect.innerHTML = RULE_EVENTS.map((e) =>
        `<option value="${e.id}">${escapeHTML(lang === 'en' ? e.labelEn : lang === 'hinglish' ? e.labelHinglish : e.labelHi)}</option>`).join('');
      thenSelect.innerHTML = RULE_ACTIONS.map((a) =>
        `<option value="${a.id}">${escapeHTML(lang === 'en' ? a.labelEn : lang === 'hinglish' ? a.labelHinglish : a.labelHi)}</option>`).join('');
      if (wv) whenSelect.value = wv;
      if (tv) thenSelect.value = tv;
      renderRuleParams(true); // Task 277: param choice bachi rahe
    }
    if (langSelect) { langSelect.innerHTML = langOptionsHTML(lang); langSelect.value = lang; }
    const fbReturn = el('fb-return'); // Task 287: bogus value blank select na chhode
    if (fbReturn && !['', 'haan', 'na'].includes(fbReturn.value)) fbReturn.value = '';
    syncMute(); syncWave9Controls(); renderTemplates(); renderRules(); refreshProjects(); draw();
  }
  if (langSelect) {
    langSelect.innerHTML = langOptionsHTML(lang);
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
        `<option value="${id}">${escapeHTML(lang === 'en' ? t.labelEn : lang === 'hinglish' ? t.labelHinglish : t.labelHi)}</option>`).join('');
      themeSel.value = THEMES[st.theme] ? st.theme : 'gali';
    }
    const musicSel = el('music-select');
    if (musicSel) {
      musicSel.innerHTML = `<option value="none">${escapeHTML(S.musicNone)}</option>` +
        Object.entries(MUSIC_LOOPS).map(([id, m]) =>
          `<option value="${id}">${escapeHTML(lang === 'en' ? m.labelEn : lang === 'hinglish' ? m.labelHinglish : m.labelHi)}</option>`).join('');
      musicSel.value = MUSIC_LOOPS[st.music] ? st.music : 'none';
    }
    const sizeSel = el('level-size');
    if (sizeSel) {
      const cur = LEVEL_SIZES.find((z) => z.width === editor.game.width && z.height === editor.game.height);
      sizeSel.innerHTML = (cur ? '' :
        `<option value="" selected>${escapeHTML(S.levelSizeCurrent)} (${editor.game.width}×${editor.game.height})</option>`) +
        LEVEL_SIZES.map((z) =>
          `<option value="${z.id}">${escapeHTML(lang === 'en' ? z.labelEn : lang === 'hinglish' ? z.labelHinglish : z.labelHi)} (${z.width}×${z.height})</option>`).join('');
      if (cur) sizeSel.value = cur.id;
    }
    const vol = el('music-volume');
    if (vol) vol.value = String(Math.round((Number.isFinite(st.musicVolume) ? st.musicVolume : 0.6) * 100));
    const setLbl = (id, text) => { const node = el(id); if (node && text) node.textContent = text; };
    setLbl('theme-label', S.themeLabel); setLbl('music-label', S.musicLabel);
    setLbl('music-volume-label', S.musicVolume); setLbl('level-size-label', S.levelSizeLabel);
    setLbl('hud-customize', S.hudCustomize); setLbl('endtext-customize', S.endTextCustomize);
  }
  el('theme-select')?.addEventListener('change', (ev) => {
    if (setGameSetting(editor, 'theme', ev.target.value)) { queueAutosave(); hideShareCard(); draw(); }
    else syncWave9Controls(); // Task 282: fail par select jhooth na bole
  });
  el('music-select')?.addEventListener('change', (ev) => {
    if (setGameSetting(editor, 'music', ev.target.value)) {
      queueAutosave();
      if (ev.target.value === 'none') sfx.stopMusic();
      else { sfx.unlock(); sfx.startMusic(ev.target.value, editor.game.settings.musicVolume ?? 0.6); }
    } else syncWave9Controls();
  });
  el('music-volume')?.addEventListener('input', (ev) => {
    const v = Number(ev.target.value) / 100;
    sfx.setMusicVolume(v);
    if (setGameSetting(editor, 'musicVolume', v)) queueAutosave();
  });
  el('level-size')?.addEventListener('change', (ev) => {
    const r = resizeGame(editor, ev.target.value);
    if (r.ok) { clampZoomToGame(); if (pinch) startPinch(); queueAutosave(); syncWave9Controls(); syncKeysToGame(); syncRuleParamEntities(); draw(); }
    else syncWave9Controls(); // Task 282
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
    let bannerParts = null;
    const update = createUpdatePrompt({
      registration: reg.registration,
      serviceWorker: view.navigator?.serviceWorker,
      lang,
      reload: () => view.location.reload(),
      onChange: (state, strings) => {
        if (!banner) return;
        if (state.status !== 'update-available') { banner.hidden = true; return; }
        if (!bannerParts) {
          const msg = doc.createElement('span');
          const now = doc.createElement('button'); now.type = 'button';
          const later = doc.createElement('button'); later.type = 'button';
          now.addEventListener('click', () => update.accept());
          later.addEventListener('click', () => update.dismiss());
          banner.append(msg, now, later);
          bannerParts = { msg, now, later };
        }
        const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
        setText(bannerParts.msg, strings.message || strings.title || '');
        setText(bannerParts.now, strings.updateNow || 'Update');
        setText(bannerParts.later, strings.later || 'Later');
        banner.hidden = false;
      },
    });
    updatePrompt = update; // Task 241: applyLang ise nayi bhasha dega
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
        ? (lang === 'en' ? MUSIC_LOOPS[preview.music].labelEn : lang === 'hinglish' ? MUSIC_LOOPS[preview.music].labelHinglish : MUSIC_LOOPS[preview.music].labelHi)
        : S.musicNone;
      card.innerHTML = `<strong>${escapeHTML(name)}</strong><p>${escapeHTML(desc)}</p>` +
        `<p class="template-preview"><span class="theme-swatch" style="background:linear-gradient(180deg,${theme.sky} 55%,${theme.near} 56%,${theme.ground})" aria-hidden="true"></span> ` +
        `${escapeHTML(S.themeLabel)}: ${escapeHTML(lang === 'en' ? theme.labelEn : lang === 'hinglish' ? theme.labelHinglish : theme.labelHi)} · ${escapeHTML(S.musicLabel)}: ${escapeHTML(musicLabel)}</p>` +
        `<p class="template-meta">${escapeHTML(S.difficultyLabel)}: ${escapeHTML(difficulty)} · ~${tpl.tutorialEstimateMinutes} min*</p>` +
        `<p class="template-buttons-hint">${escapeHTML(S.templateButtonsHint)}</p>`;
      if (MUSIC_LOOPS[preview.music]) {
        const listenBtn = doc.createElement('button');
        listenBtn.type = 'button'; listenBtn.className = 'template-listen-btn';
        listenBtn.dataset.action = 'template-listen';
        listenBtn.dataset.templateName = name; // Task 292: reset par aria-label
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
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(false); }
        renderRules(); queueAutosave(); draw();
        tutorialView = { name: tpl.name, steps: tpl.tutorialSteps, note: tpl.tutorialEstimateNote };
        renderTutorial();
      });
      card.appendChild(btn);
      const remixStartBtn = doc.createElement('button');
      remixStartBtn.type = 'button'; remixStartBtn.className = 'template-remix-btn';
      remixStartBtn.dataset.action = 'template-remix';
      remixStartBtn.textContent = S.templateRemix;
      remixStartBtn.setAttribute('aria-label', `${name} — ${S.templateRemix}`);
      remixStartBtn.addEventListener('click', async () => {
        const seq = ++adoptSeq; // Task 282: beech wala adopt jeete
        try {
          const { startRemix } = await import('./remix.js'); // Task 171: lazy
          if (seq !== adoptSeq) return;
          adoptGame(startRemix(tpl.id, { lang }));
        } catch { return; }
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(false); }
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
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(false); }
        renderRules(); queueAutosave(); draw();
        tutorialView = { name: lvl.name, steps: lvl.steps, note: null };
        renderTutorial();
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
  let shareCardModule = null;
  function hideShareCard() {
    lastShareCard = null;
    const panel = el('share-card');
    if (panel) panel.hidden = true;
    const manual = el('share-card-manual');
    if (manual) manual.hidden = true;
    const link = el('share-link');
    if (link) { link.hidden = true; link.value = ''; }
    for (const id of ['share-qr', 'share-qr-zoom', 'share-qr-overlay']) {
      const node = el(id);
      if (node) node.hidden = true;
    }
    const copyInput = el('share-card-copy');
    if (copyInput) copyInput.value = '';
  }
  function showManualCopyBox(url) {
    const manual = el('share-card-manual');
    const input = doc.getElementById('share-card-copy');
    if (input && url) input.value = url;
    if (manual) manual.hidden = false;
    try { input?.focus?.(); input?.select?.(); } catch { /* dabba dikh raha hai, haath se chuno */ }
  }
  function applyShareCardResult(res) {
    setStatus(res.message);
    if (res.manualCopy) showManualCopyBox(res.url);
    else if (res.method === 'copy') {
      const manual = el('share-card-manual');
      if (manual) manual.hidden = true;
    }
  }
  function shareCardCaption(card) {
    return `${card.name} • ${lang === 'en' ? card.theme.labelEn : lang === 'hinglish' ? (card.theme.labelHinglish || card.theme.labelHi) : card.theme.labelHi}` +
      (card.linkText ? ` • ${card.linkText}` : '');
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
      setLiveText(caption, shareCardCaption(card));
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
    if (!link.ok) { setStatus(formatErrors(link.errors, lang)); return; }
    const inputEl = el('share-link');
    if (inputEl) { inputEl.hidden = false; inputEl.value = link.url; inputEl.select?.(); }
    const res = await shareFlow({ navigator: view?.navigator, url: link.url, title: editor.game.name, text: shareText, lang });
    const boardNotice = formatSignboardImportNotice(link.warnings, lang);
    setStatus(res.message +
      (link.warning ? ' ⚠️ ' + (link.warning[lang] || link.warning.hi) : '') +
      (boardNotice ? ` ${boardNotice}` : ''));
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
          if (!link.warning) setStatus(status.textContent + ' ' + formatError(qr.error?.code, lang));
        }
      } catch {
        qrEl.hidden = true; /* QR optional hai, share link upar mil gaya */
        if (zoomBtn) zoomBtn.hidden = true;
        if (overlayEl) overlayEl.hidden = true;
      }
    }
    const card = await showShareCard(link);
    if (card) setStatus(status.textContent + ' ' + (card.qr.drawn ? S.shareCardReady : S.shareCardReadyNoQr));
    sfx.play('tap');
    if (res.method !== 'cancelled') maybeBackupReminder('share'); // Task 148
  }
  async function downloadCardOrFallback(card) {
    if (shareCardModule?.downloadShareCard(doc, card)) {
      setStatus(card.qr.drawn ? S.thumbnailDone : S.thumbnailDoneNoQr);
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
    if (!card) { setStatus(S.thumbnailFailed); return; }
    await downloadCardOrFallback(card);
  });
  doc.getElementById('share-card-download')?.addEventListener('click', async () => {
    const { card } = await freshShareCard();
    if (!card) { setStatus(S.thumbnailFailed); return; }
    await downloadCardOrFallback(card);
  });
  doc.getElementById('share-card-share')?.addEventListener('click', async () => {
    if (!lastShareCard || !shareCardModule) {
      const { card } = await freshShareCard();
      if (!card) { setStatus(S.thumbnailFailed); return; }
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
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(false); }
    renderRules();
    queueAutosave(); // Task 292: indicator/tab-conflict sach bole
    draw();
  });
  const runtimeCache = { css: null, jsModules: {} };
  let runtimePromise = null;
  function loadRuntimeSources(requiredModules) {
    if (runtimePromise) return runtimePromise;
    runtimePromise = (async () => {
      const fetchText = async (url) => {
        const res = await fetch(url, {
          signal: globalThis.AbortSignal?.timeout?.(30000),
        });
        if (res && res.ok === false) throw new Error(`runtime ${res.status}`);
        const type = res?.headers?.get?.('content-type') || '';
        if (/text\/html|application\/json/i.test(type)) {
          throw new Error('runtime type');
        }
        const text = await res.text();
        const head = typeof text === 'string' ? text.trimStart() : '';
        if (!head || head.startsWith('<')) throw new Error('runtime empty');
        return text;
      };
      for (const name of requiredModules) {
        if (!(name in runtimeCache.jsModules)) {
          runtimeCache.jsModules[name] = await fetchText(`src/${name}.js`);
        }
      }
      if (!('sfx' in runtimeCache.jsModules)) {
        try {
          runtimeCache.jsModules.sfx = await fetchText('src/sfx.js');
        } catch { /* awaaz bina export chale */ }
      }
      if (runtimeCache.css === null) {
        try { runtimeCache.css = await fetchText('styles.css'); }
        catch { /* fallback css exporter mein hai */ }
      }
      return { css: runtimeCache.css ?? '',
        jsModules: { ...runtimeCache.jsModules } };
    })().finally(() => { runtimePromise = null; });
    return runtimePromise;
  }
  el('export-html')?.addEventListener('click', async () => {
    exportSeq += 1; // Task 306: aakhiri click ka sach screen par
    const seq = exportSeq;
    const stale = () => seq !== exportSeq;
    const gameAtClick = editor.game; // await ke baad naya game na ghuse
    const langAtClick = lang;
    try {
      const { buildExportHtml, EXPORT_REQUIRED_MODULES } = await import('./exporter.js'); // Task 131: lazy
      const sources = await loadRuntimeSources(EXPORT_REQUIRED_MODULES);
      const out = buildExportHtml(gameAtClick, sources, { lang: langAtClick });
      for (const w of out.warnings) {
        if (w.code === 'EXPORT_DEGRADED_SFX' &&
            runtimeCache.jsModules.sfx === sources.jsModules.sfx) {
          delete runtimeCache.jsModules.sfx;
        }
        if (w.code === 'EXPORT_DEGRADED_CSS' &&
            runtimeCache.css === sources.css) runtimeCache.css = null;
      }
      for (const name of out.badSources ?? []) {
        if (name === 'css') {
          if (runtimeCache.css === sources.css) runtimeCache.css = null;
        } else if (name in sources.jsModules &&
            runtimeCache.jsModules[name] === sources.jsModules[name]) {
          delete runtimeCache.jsModules[name];
        }
      }
      if (!out.ok) {
        if (stale()) return; // Task 306: naye click/adopt ko na kuchlo
        noteExportSignboardWarnings(null); // Task 301: file bani nahi
        setStatus(formatErrors(out.errors, lang)); return;
      }
      const a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.html], { type: 'text/html' }));
      a.download = out.filename;
      a.click(); // stale ho tab bhi mangi file mile
      URL.revokeObjectURL(a.href);
      if (stale()) return; // Task 306: notice/status aakhiri click ka
      setStatus('⬇ ' + (out.sizeReport[lang] || out.sizeReport.hi));
      noteExportSignboardWarnings(out.warnings);
      noteBackupDone(gameAtClick); // Task 148 + 311: file wala game
    } catch {
      if (stale()) return; // Task 306: stale fail nayi warning na mitaye
      noteExportSignboardWarnings(null); // Task 301: file bani nahi
      setStatus(formatError('EXPORT_MISSING_RUNTIME', lang));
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
      if (session.mode === 'play') { exitToEdit(session); hideCard(false); }
      renderRules(); queueAutosave(); draw();
      canvas.scrollIntoView({ block: 'center' });
    }
  });
  applyLang(); syncCb(); syncHistoryButtons();
  function openShareLanding(landing) {
    const decision = landingDecision(landing);
    if (decision.mode === 'play' && landing.game) {
      if (autosaveInFlight > 0) {
        const hashAtDefer = view?.location?.hash || '';
        autosaver.flush().catch(() => { /* lastError sach bolega */ }).then(() => {
          const nowHash = view?.location?.hash || '';
          openShareLanding(nowHash === hashAtDefer
            ? landing : parseLandingHash(nowHash, { lang }));
        });
        return true;
      }
      if (autosaver.lastError) {
        const body = {
          hi: 'तुम्हारा मौजूदा काम सेव नहीं हो पाया है, इसलिए ये लिंक अभी नहीं खोला — काम गुम न हो इसलिए। पहले कोई पुराना गेम हटाकर सेव होने दो या बैकअप डाउनलोड करो, फिर पेज दोबारा खोलो, लिंक चल जाएगा।',
          en: 'Your current work could not be saved, so this link was not opened yet — to keep your work safe. Delete an old game so saving works, or download a backup, then reload the page and the link will open.',
          hinglish: 'Tumhara maujooda kaam save nahi ho paaya hai, isliye ye link abhi nahi khola — kaam gum na ho isliye. Pehle koi purana game hatakar save hone do ya backup download karo, phir page dobara kholo, link chal jayega.',
        };
        const render = (l) => `<div class="text-card" role="dialog" aria-label="${escapeHTML(landingStrings(l).invalidTitle)}"><p>⚠️ ${escapeHTML(body[l] || body.hi)}</p><button type="button" data-dismiss>${escapeHTML(STRINGS[l].ok)}</button></div>`;
        showCard(render(lang), { render });
        return true;
      }
      adoptGame(JSON.parse(JSON.stringify(landing.game)));
      sharedGame = landing.game; // adopt purana shared saaf karta hai
      renderRules();
      if (remixBtn) { remixBtn.hidden = false; remixBtn.textContent = landingStrings(lang).remix || S.remix; }
      const pn2 = el('landing-share-notice');
      if (pn2) { renderShareNotice(pn2, lang, 'player', doc); pn2.hidden = false; }
      shareSignboardWarnings = landing.warnings ?? null;
      renderShareSignboardWarning();
      enterPlayMode();
      return true;
    }
    if (decision.mode === 'invalid') {
      if (session.mode === 'play') {
        const render = (l) => `<div class="text-card" role="dialog" aria-label="${escapeHTML(landingStrings(l).invalidTitle)}"><p>⚠️ ${escapeHTML(landingStrings(l).invalidBody)}</p><button type="button" data-dismiss>${escapeHTML(STRINGS[l].ok)}</button></div>`;
        showCard(render(lang), { render });
      } else {
        const msg = '⚠️ ' + (landingStrings(lang).invalidBody || 'Link kharab hai');
        pendingStatus = pendingStatus ? `${pendingStatus} ${msg}` : msg;
        setStatus(msg);
      }
      return true;
    }
    return false;
  }
  const hash = view?.location?.hash || '';
  const landing = parseLandingHash(hash, { lang });
  if (!openShareLanding(landing)) {
    try {
      const tour = createOnboarding({
        storage: view?.localStorage,
        lang,
        reducedMotion: prefersReducedMotion(view?.matchMedia?.bind(view)),
      });
      if (tour.shouldShow()) {
        tour.start();
        const wireTour = () => {
          highlightTourTarget(doc, tour.current());
          cardEl?.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => {
            const a = b.dataset.action;
            if (a === 'next') tour.next(); else if (a === 'back') tour.back();
            else if (a === 'skip') tour.skip(); else if (a === 'finish') tour.finish();
            if (tour.isActive) renderTour(); else { clearTourHighlight(doc); hideCard(); }
          }));
        };
        const render = (l) => { tour.setLang(l); return tour.renderHTML(); };
        const renderTour = () => {
          if (showCard(render(lang), { render, wire: wireTour })) wireTour();
        };
        renderTour();
      }
    } catch { /* tour is optional */ }
  }
  view?.addEventListener('hashchange', () => {
    openShareLanding(parseLandingHash(view?.location?.hash || '', { lang }));
  });
  canvas.addEventListener('keydown', (ev) => {
    if (session.mode !== 'edit') return;
    const r = handleEditorKey(keysState, ev);
    if (r.intent.type === 'none') return;
    if (r.preventDefault) ev.preventDefault();
    keysState = r.state;
    keysCursorVisible = true;
    const it = r.intent;
    let capStatus = null;
    if (it.type === 'paint') paintTile(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'erase') eraseTile(editor, it.layer, it.x, it.y);
    else if (it.type === 'fill') fillTiles(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'placeEntity') {
      const placed = placeEntity(editor, it.entityType, it.x, it.y, it.entityProps);
      if (!placed && editor.game.entities.length >= MAX_ENTITIES) {
        capStatus = formatErrors([{ code: 'TOO_MANY_ENTITIES' }], lang);
      }
    }
    else if (it.type === 'removeEntity') {
      editor.game.entities = editor.game.entities.filter((e) => !(e.x === it.x && e.y === it.y));
    }
    else if (it.type === 'undo') undo(editor);
    else if (it.type === 'redo') redo(editor);
    else if (it.type === 'help') {
      const render = (l) => `<div class="text-card" role="dialog" aria-label="${escapeHTML(STRINGS[l].helpSummary)}"><pre>${escapeHTML(editorKeysHelp(l))}</pre><button type="button" data-dismiss>${escapeHTML(STRINGS[l].ok)}</button></div>`;
      showCard(render(lang), { render });
      return;
    }
    if (['paint','erase','fill','placeEntity','removeEntity','undo','redo'].includes(it.type)) queueAutosave();
    if (it.type === 'undo' || it.type === 'redo') syncWave9Controls(); // Task 277
    if (it.type === 'undo' || it.type === 'redo') syncKeysToGame(); // Task 292
    if (['placeEntity', 'removeEntity', 'undo', 'redo'].includes(it.type)) syncRuleParamEntities(); // Task 282
    if (capStatus) pendingStatus = capStatus;
    else if (r.announcement) pendingStatus = r.announcement[lang] ?? r.announcement.hi ?? '';
    draw();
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
      if (!check.ok) { setLiveText(out, '⚠️ ' + check.errors.map((e) => e.message || e.code).join(' ')); return; }
      summary = buildFeedbackSummary(input, lang);
    } catch { setLiveText(out, S.feedbackSummaryFailed); return; }
    try { await view.navigator.clipboard.writeText(summary); setLiveText(out, S.copied); }
    catch { setLiveText(out, summary); }
  });
  let last = performance.now(); let acc = 0;
  function frame(now) {
    const delta = (now - last) / 1000;
    if (Number.isFinite(delta) && delta > 0) acc += Math.min(0.1, delta);
    last = now;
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