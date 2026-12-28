// Kheluma app wiring — Wave 1 complete (Tasks 1-30).
// Vanilla JS + Canvas 2D, no dependencies, offline. Hindi-first UI.
import { createEmptyGame, validateGame } from './schema.js';
import { createEditor, paintTile, eraseTile, fillTiles, placeEntity, undo, redo, ENTITY_PALETTE } from './editor.js';
import { createSession, enterPlay, exitToEdit, stepSession } from './session.js';
import { drawGame, capDpr } from './renderer.js';
import { createInputState, attachKeyboard } from './input.js';
import { touchControlsHTML, bindTouchButtons } from './touch.js';
import { createTextCard, signboardCardHTML, escapeHTML } from './signboard.js';
import { RULE_EVENTS, RULE_ACTIONS, createRuleDraft, setWhen, setThen, draftToRule, ruleSentence, createRuleEngine, ruleParamFormHTML, collectRuleParams, updateRuleDraftParams, defaultRuleParams } from './rules.js';
import { qrToSVG } from './qr.js';
import { validateLevel } from './validator.js';
import { createProjectStore, createAutosaver } from './storage.js';
import { exportGameJSON, importGameJSON } from './transfer.js';
import { STRINGS, LANGS, normalizeLang, CB_SAFE_CLASS, CB_SAFE_STORAGE_KEY } from './strings.js';
import { encodeShareLink, decodeShareHash, isShareHash, remixCopy } from './share.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from './exporter.js';
import { registerServiceWorker, createInstallPrompt, createUpdatePrompt } from './pwa.js';
import { createOnboarding, renderOnboardingHTML, prefersReducedMotion } from './onboarding.js';
import { startRemix, REMIX_LABELS } from './remix.js';
import { parseLandingHash, landingDecision, landingStrings } from './landing.js';
import { buildFeedbackSummary, validateFeedback } from './feedback.js';
import { createEditorKeysState, handleEditorKey, helpText as editorKeysHelp } from './editor-keys.js';
import { TEMPLATES, templateCopy } from './templates.js';
import { createSfx, soundForEvent } from './sfx.js';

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
  let lang = 'hi';
  try { lang = normalizeLang(doc.defaultView?.localStorage?.getItem('kheluma-lang')); } catch { /* file:// */ }
  let S = STRINGS[lang];
  const sfx = createSfx();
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
    onError: (err) => { if (saveStatus) saveStatus.textContent = (err && err[lang]) || S.saveFailed; },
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
    if (!check.ok) { status.textContent = '⚠️ ' + check.errors.map((e) => e.code).join(', '); return false; }
    enterPlay(session); modeBtn.textContent = S.edit;
    stomps = 0;
    ruleEngine = createRuleEngine(session.game.rules ?? []);
    if (ruleEngine.ok) ruleEngine.fire('gameStart', {}, session.sim);
    sfx.unlock();
    draw();
    return true;
  }
  modeBtn.addEventListener('click', () => {
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); draw(); }
    else enterPlayMode();
  });
  doc.getElementById('undo').addEventListener('click', () => { undo(editor); queueAutosave(); draw(); });
  doc.getElementById('redo').addEventListener('click', () => { redo(editor); queueAutosave(); draw(); });

  // --- Validator (Tasks 17-18) ---
  doc.getElementById('validate')?.addEventListener('click', () => {
    const r = validateLevel(editor.game);
    const lines = [
      r.ok ? `✅ ${S.levelOk}` : `❌ ${S.levelBad}`,
      ...r.errors.map((e) => `❌ ${lang === 'hi' ? e.messageHi : lang === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
      ...r.warnings.map((e) => `⚠️ ${lang === 'hi' ? e.messageHi : lang === 'hinglish' ? (e.messageHinglish || e.messageHi) : e.messageEn}`),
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
  const whenParamsEl = doc.getElementById('rule-when-params');
  const thenParamsEl = doc.getElementById('rule-then-params');
  const rulePreview = doc.getElementById('rule-preview');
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
  doc.getElementById('rule-add')?.addEventListener('click', () => {
    const { draft, errors: paramErrors } = currentDraft();
    if (paramErrors.length) { status.textContent = '⚠️ ' + paramErrors.map((e) => e.code).join(', '); return; }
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

  // --- Language switcher (Task 24) ---
  const langSelect = doc.getElementById('lang');
  function applyLang() {
    S = STRINGS[lang];
    if (doc.documentElement) doc.documentElement.lang = lang === 'hinglish' ? 'hi-Latn' : lang;
    const setText = (id, text) => { const el = doc.getElementById(id); if (el && text) el.textContent = text; };
    setText('landing-title', S.landingTitle); setText('landing-subtitle', S.landingSubtitle);
    setText('landing-free', S.landingFree); setText('landing-offline', S.landingOffline);
    setText('landing-noaccount', S.landingNoAccount);
    setText('pilot-title', S.pilotTitle); setText('pilot-body', S.pilotBody); setText('pilot-note', S.pilotNote);
    setText('templates-title', S.templates);
    modeBtn.textContent = session.mode === 'play' ? S.edit : S.play;
    setText('undo', S.undo); setText('redo', S.redo); setText('validate', S.validate);
    setText('export', S.export); setText('import', S.import); setText('share', S.share);
    setText('remix', S.remix); setText('export-html', S.exportHtml); setText('install', S.install);
    setText('rule-add', S.ruleAdd);
    const touchEl = doc.getElementById('touch');
    touchEl.innerHTML = touchControlsHTML(lang === 'en' ? 'en' : 'hi');
    bindTouchButtons(touchEl, input);
    syncMute(); renderTemplates(); renderRules(); refreshProjects(); draw();
  }
  if (langSelect) {
    langSelect.innerHTML = LANGS.map((l) =>
      `<option value="${l.code}">${escapeHTML(STRINGS[lang][l.labelKey] || l.label)}</option>`).join('');
    langSelect.value = lang;
    langSelect.addEventListener('change', () => {
      lang = normalizeLang(langSelect.value);
      try { doc.defaultView?.localStorage?.setItem('kheluma-lang', lang); } catch { /* ignore */ }
      applyLang();
    });
  }

  // --- Sound mute (Task 28) ---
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

  // --- PWA (Task 23) ---
  registerServiceWorker().then((reg) => {
    if (!reg.ok || !doc.defaultView) return;
    const banner = doc.getElementById('update-banner');
    const update = createUpdatePrompt({
      registration: reg.registration,
      serviceWorker: doc.defaultView.navigator?.serviceWorker,
      lang,
      reload: () => doc.defaultView.location.reload(),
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
  const installBtn = doc.getElementById('install');
  if (installBtn && doc.defaultView) {
    const install = createInstallPrompt(doc.defaultView, {
      onChange: (can) => { installBtn.hidden = !can; },
    });
    installBtn.addEventListener('click', () => install.promptInstall());
  }

  // --- Templates + tutorial (Tasks 25-27) ---
  function renderTemplates() {
    const list = doc.getElementById('template-list');
    if (!list) return;
    list.innerHTML = '';
    for (const tpl of TEMPLATES) {
      const card = doc.createElement('div');
      card.className = 'template-card';
      const name = tpl.name[lang] || tpl.name.hi;
      const desc = tpl.description[lang] || tpl.description.hi;
      card.innerHTML = `<strong>${escapeHTML(name)}</strong><p>${escapeHTML(desc)}</p>` +
        `<p class="template-meta">${escapeHTML(tpl.difficulty)} · ~${tpl.tutorialEstimateMinutes} min*</p>`;
      const btn = doc.createElement('button');
      btn.type = 'button'; btn.textContent = S.templateUse;
      btn.addEventListener('click', () => {
        const game = templateCopy(tpl.id);
        if (!game) return;
        editor.game = game;
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
        renderRules(); queueAutosave(); draw();
        const tut = doc.getElementById('tutorial');
        if (tut) {
          tut.hidden = false;
          tut.innerHTML = `<strong>${escapeHTML(S.tutorial)} — ${escapeHTML(name)}</strong><ol>` +
            tpl.tutorialSteps.map((s) => `<li>${escapeHTML(s[lang] || s.hi)}</li>`).join('') +
            `</ol><p>*${escapeHTML(tpl.tutorialEstimateNote[lang] || tpl.tutorialEstimateNote.hi)}</p>`;
        }
      });
      card.appendChild(btn);
      const remixStartBtn = doc.createElement('button');
      remixStartBtn.type = 'button';
      remixStartBtn.textContent = '♻️ ' + ((REMIX_LABELS[lang] || REMIX_LABELS.hi).remixThis || 'Remix');
      remixStartBtn.addEventListener('click', () => {
        try {
          editor.game = startRemix(tpl.id, { lang });
        } catch { return; }
        if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
        renderRules(); queueAutosave(); draw();
      });
      card.appendChild(remixStartBtn);
      list.appendChild(card);
    }
  }

  // --- Share link + remix (Task 21) ---
  let sharedGame = null;
  const remixBtn = doc.getElementById('remix');
  doc.getElementById('share')?.addEventListener('click', async () => {
    const base = (doc.defaultView?.location?.href || '').split('#')[0];
    const link = encodeShareLink(editor.game, base);
    if (!link.ok) { status.textContent = '⚠️ ' + link.errors.map((e) => e.code).join(', '); return; }
    const inputEl = doc.getElementById('share-link');
    if (inputEl) { inputEl.hidden = false; inputEl.value = link.url; inputEl.select?.(); }
    let copied = false;
    try { await doc.defaultView.navigator.clipboard.writeText(link.url); copied = true; } catch { /* visible input fallback */ }
    status.textContent = (copied ? S.copied : S.copyFailed) +
      (link.overCap ? ' ⚠️ ' + (link.warning[lang] || link.warning.hi) : '');
    const qrEl = doc.getElementById('share-qr');
    if (qrEl) {
      const qr = qrToSVG(link.url, { scale: 4 });
      if (qr.ok) { qrEl.innerHTML = qr.svg; qrEl.hidden = false; }
      else { qrEl.hidden = true; status.textContent += ' QR: ' + qr.errors.map((e) => e.code).join(', '); }
    }
    sfx.play('tap');
  });
  remixBtn?.addEventListener('click', () => {
    if (!sharedGame) return;
    const remix = remixCopy(sharedGame, { lang });
    editor.game = remix;
    sharedGame = null;
    remixBtn.hidden = true;
    if (session.mode === 'play') { exitToEdit(session); modeBtn.textContent = S.play; hideCard(); }
    renderRules();
    autosaver.schedule(remix, { id: remix.id });
    autosaver.flush().then(refreshProjects).catch(() => { if (saveStatus) saveStatus.textContent = S.saveFailed; });
    draw();
  });

  // --- Single-file HTML export (Task 22) ---
  let runtimeCache = null;
  async function loadRuntimeSources() {
    if (runtimeCache) return runtimeCache;
    const jsModules = {};
    for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
      jsModules[name] = await (await fetch(`src/${name}.js`)).text();
    }
    runtimeCache = { css: await (await fetch('styles.css')).text(), jsModules };
    return runtimeCache;
  }
  doc.getElementById('export-html')?.addEventListener('click', async () => {
    try {
      const out = buildExportHtml(editor.game, await loadRuntimeSources(), { lang });
      if (!out.ok) { status.textContent = '⚠️ ' + out.errors.map((e) => e.code).join(', '); return; }
      const a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.html], { type: 'text/html' }));
      a.download = out.filename;
      a.click();
      URL.revokeObjectURL(a.href);
      status.textContent = '⬇ ' + (out.sizeReport[lang] || out.sizeReport.hi);
    } catch {
      status.textContent = '⚠️ HTML export: page ko server se kholo (file:// par source nahi milta)';
    }
  });

  // --- Colour-blind safe palette toggle (Task 38) ---
  const cbBtn = doc.getElementById('cb-toggle');
  function syncCb() {
    const on = doc.body?.classList.contains(CB_SAFE_CLASS);
    if (cbBtn) { cbBtn.setAttribute('aria-pressed', String(!!on)); cbBtn.textContent = on ? S.cbSafeOff : S.cbSafe; }
  }
  try { if (doc.defaultView?.localStorage?.getItem(CB_SAFE_STORAGE_KEY) === '1') doc.body?.classList.add(CB_SAFE_CLASS); } catch { /* ignore */ }
  cbBtn?.addEventListener('click', () => {
    const on = doc.body?.classList.toggle(CB_SAFE_CLASS);
    try { doc.defaultView?.localStorage?.setItem(CB_SAFE_STORAGE_KEY, on ? '1' : '0'); } catch { /* ignore */ }
    syncCb();
  });

  applyLang(); syncCb();

  // Open a shared game straight into play + remix invitation (Task 21).
  const hash = doc.defaultView?.location?.hash || '';
  const landing = parseLandingHash(hash, { lang });
  const decision = landingDecision(landing);
  if (decision.mode === 'play' && landing.game) {
    sharedGame = landing.game;
    editor.game = JSON.parse(JSON.stringify(landing.game));
    renderRules();
    if (remixBtn) { remixBtn.hidden = false; remixBtn.textContent = landingStrings(lang).remix || S.remix; }
    enterPlayMode();
  } else if (decision.mode === 'invalid') {
    status.textContent = '⚠️ ' + (landingStrings(lang).invalidBody || 'Link kharab hai');
  } else {
    // First-run Hindi tour (Task 43), only when not arriving via share link.
    try {
      const tour = createOnboarding({
        storage: doc.defaultView?.localStorage,
        lang,
        reducedMotion: prefersReducedMotion(doc.defaultView?.matchMedia?.bind(doc.defaultView)),
      });
      if (tour.shouldShow()) {
        tour.start();
        const renderTour = () => {
          showCard(tour.renderHTML());
          cardEl?.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => {
            const a = b.dataset.action;
            if (a === 'next') tour.next(); else if (a === 'back') tour.back();
            else if (a === 'skip') tour.skip(); else if (a === 'finish') tour.finish();
            if (tour.isActive) renderTour(); else hideCard();
          }));
        };
        renderTour();
      }
    } catch { /* tour is optional */ }
  }

  // --- Wave 3: keyboard-only editor path (Task 49) ---
  let keysState = createEditorKeysState({ width: editor.game.width, height: editor.game.height, lang });
  canvas.addEventListener('keydown', (ev) => {
    if (session.mode !== 'edit') return;
    const r = handleEditorKey(keysState, ev);
    if (r.intent.type === 'none') return;
    if (r.preventDefault) ev.preventDefault();
    keysState = r.state;
    const it = r.intent;
    if (it.type === 'paint') paintTile(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'erase') eraseTile(editor, it.layer, it.x, it.y);
    else if (it.type === 'fill') fillTiles(editor, it.layer, it.x, it.y, it.tile);
    else if (it.type === 'placeEntity') placeEntity(editor, it.entityType, it.x, it.y);
    else if (it.type === 'removeEntity') {
      editor.game.entities = editor.game.entities.filter((e) => !(e.x === it.x && e.y === it.y));
    }
    else if (it.type === 'undo') undo(editor);
    else if (it.type === 'redo') redo(editor);
    else if (it.type === 'help') { showCard(`<div class="text-card" role="dialog"><pre>${escapeHTML(editorKeysHelp(lang))}</pre><button type="button" data-dismiss>${escapeHTML(S.ok)}</button></div>`); return; }
    if (['paint','erase','fill','placeEntity','removeEntity','undo','redo'].includes(it.type)) queueAutosave();
    draw();
    if (r.announcement) status.textContent = r.announcement;
  });

  // --- Wave 3: local pilot feedback, copy summary only (Task 50) ---
  doc.getElementById('feedback-copy')?.addEventListener('click', async () => {
    const rating = Number(doc.querySelector('input[name="fb-rating"]:checked')?.value || 0);
    const input = {
      rating,
      easy: doc.getElementById('fb-easy')?.value || '',
      hard: doc.getElementById('fb-hard')?.value || '',
      phoneModel: doc.getElementById('fb-phone')?.value || '',
      returnAgain: doc.getElementById('fb-return')?.value || '',
    };
    const check = validateFeedback(input, lang);
    const out = doc.getElementById('feedback-status');
    if (!check.ok) { if (out) out.textContent = '⚠️ ' + check.errors.map((e) => e.message || e.code).join(' '); return; }
    const summary = buildFeedbackSummary(input, lang);
    try { await doc.defaultView.navigator.clipboard.writeText(summary); if (out) out.textContent = S.copied; }
    catch { if (out) out.textContent = summary; }
  });

  // Fixed-timestep play loop; signboard/rule card pauses the sim.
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
