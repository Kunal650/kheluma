// Wave 32 Task 224: editor memory-leak audit — lambe session ke
// sambhav leak sthan fake-DOM/sim se naape gaye:
//   event listeners baar-baar judna, undo history cap, autosave
//   timers/intervals, canvas RAF loop, object URL revoke, bade map
//   par baar-baar paint se array growth, entities/rules growth.
// Probe se mile asal bug (FIXED, neeche pin):
//   A. placeEntity par koi cap nahi tha — schema MAX_ENTITIES (2000)
//      sirf validateGame mein tha. 5000 place = 5002 entities, game
//      TOO_MANY_ENTITIES invalid, draft/autosave validate fail.
//      Ab editor wahi cap maanta hai, cap par Hindi status dikhta hai.
//   B. rule-add par MAX_RULES (100) cap nahi tha — wahi haal rules
//      ke saath. Ab cap par rukta hai + status message.
// Baaki sthan bounded mile (numbers docs/EDITOR-MEMORY-LEAK-AUDIT.md
// mein): undo cap 1000, QR wiring WeakSet guard, har timer single +
// clear, RAF ek hi loop, object URL dono jagah revoke.
// Real phone / asal browser heap UNTESTED — fake-DOM sim hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  createEditor, paintTile, fillTiles, placeEntity, removeEntity,
  undo, redo, resizeGame, setGameSetting,
} from '../src/editor.js';
import { createEmptyGame, validateGame, MAX_ENTITIES } from '../src/schema.js';
import { MAX_RULES } from '../src/rules.js';
import { boot } from '../src/app.js';
import { wireShareQrZoom } from '../src/qr.js';
import { bindTouchButtons } from '../src/touch.js';
import { attachKeyboard, createInputState } from '../src/input.js';
import { createAutosaver } from '../src/storage.js';
import { createAutosaveIndicator } from '../src/save-indicator.js';
import { createDraftRecovery } from '../src/draft-recovery.js';
import { createTabConflict } from '../src/tab-conflict.js';
import { createSfx } from '../src/sfx.js';

const bigGame = () => createEmptyGame({ name: 'leak-probe', width: 48, height: 16 });

// ---------------------------------------------------------- undo cap
test('1000+ paint/undo cycle: history cap ke andar, layer array sthir', () => {
  const ed = createEditor(bigGame());
  // 5000 paint bade map (48x16=768 cells/layer) par ghumaa-ghumaa kar.
  for (let i = 0; i < 5000; i++) {
    paintTile(ed, 'solid', i % 48, ((i / 48) | 0) % 16, (i % 9) + 1);
  }
  assert.equal(ed.undoStack.length, 1000, 'undo cap 1000');
  assert.equal(ed.redoStack.length, 0);
  for (const layer of Object.values(ed.game.layers)) {
    assert.equal(layer.length, 768, 'layer array nahi badha');
  }
  // Undo-all: entries redo mein jaati hain, kul kabhi cap se upar nahi.
  let undone = 0;
  while (undo(ed)) { undone++; assert.ok(ed.undoStack.length + ed.redoStack.length <= 1000); }
  assert.equal(undone, 1000);
  assert.equal(ed.redoStack.length, 1000);
  let redone = 0;
  while (redo(ed)) redone++;
  assert.equal(redone, 1000);
  assert.equal(ed.undoStack.length, 1000);
  // Interleaved paint+undo 1000 cycle: stack phulta nahi.
  for (let i = 0; i < 1000; i++) {
    paintTile(ed, 'foreground', i % 48, ((i / 48) | 0) % 16, (i % 9) + 1);
    assert.equal(undo(ed), true);
  }
  assert.ok(ed.undoStack.length + ed.redoStack.length <= 1000);
});

test('fill/resize/setting ki baar-baar action bhi cap ke andar', () => {
  const ed = createEditor(bigGame());
  for (let i = 0; i < 2000; i++) fillTiles(ed, 'background', 0, 0, i % 2 ? 3 : 4);
  assert.equal(ed.undoStack.length, 1000);
  assert.equal(ed.undoStack.at(-1).runs.length, 1, 'poori layer fill = 1 run entry');

  // Resize entry poori layers copy rakhti hai — sabse bhaari entry.
  // Alternating resize worst-case hai; phir bhi entries cap par rukti
  // hain aur retained cells ek seema ke andar (naapa gaya number doc
  // mein hai; yahan bound pin hai).
  const ed2 = createEditor(bigGame());
  for (let i = 0; i < 1000; i++) resizeGame(ed2, i % 2 ? 'bada' : 'chhota');
  assert.equal(ed2.undoStack.length, 1000);
  let retainedCells = 0;
  for (const e of ed2.undoStack) {
    if (e.state?.layers) for (const l of Object.values(e.state.layers)) retainedCells += l.length;
  }
  assert.ok(retainedCells <= 1000 * 3 * 768, `retained cells ${retainedCells} bound ke andar`);
  assert.ok(retainedCells > 0);

  // Volume slider drag jaisi setting baar-baar: cap wahi.
  const ed3 = createEditor(bigGame());
  for (let i = 0; i < 2000; i++) setGameSetting(ed3, 'musicVolume', (i % 100) / 100);
  assert.equal(ed3.undoStack.length, 1000);
});

// ------------------------------------------------- FIXED A: entities
test('FIXED A: placeEntity schema cap (2000) par rukta hai, game valid rehta hai', () => {
  const ed = createEditor(bigGame());
  const startCount = ed.game.entities.length; // start + goal
  let placed = 0;
  for (let i = 0; i < 5000; i++) {
    if (placeEntity(ed, 'coin', i % 48, ((i / 48) | 0) % 16)) placed++;
  }
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
  assert.equal(placed, MAX_ENTITIES - startCount);
  assert.equal(placeEntity(ed, 'coin', 1, 1), null, 'cap ke baad place mana');
  assert.equal(ed.game.entities.length, MAX_ENTITIES, 'mana place se array nahi badha');
  const v = validateGame(ed.game);
  assert.ok(!v.errors.some((e) => e.code === 'TOO_MANY_ENTITIES'),
    `TOO_MANY_ENTITIES nahi aana chahiye: ${JSON.stringify(v.errors.map((e) => e.code))}`);
  // Cap par bhi naya start purane ki jagah aa sakta hai (net count wahi).
  const moved = placeEntity(ed, 'start', 5, 5);
  assert.ok(moved, 'cap par start badalna chale');
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
  assert.equal(ed.game.entities.filter((e) => e.type === 'start').length, 1);
  // Ek hatao to phir jagah banti hai; undo bhi kaam karta hai.
  const coin = ed.game.entities.find((e) => e.type === 'coin');
  assert.equal(removeEntity(ed, coin.id), true);
  assert.ok(placeEntity(ed, 'coin', 2, 2));
  assert.equal(ed.game.entities.length, MAX_ENTITIES);
  assert.equal(undo(ed), true);
});

// ---------------------------------------------------- listener counts
class CountingEl {
  constructor() { this.listeners = {}; this.hidden = true; this.dataset = {}; }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? [];
    const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute() {}
  focus() {}
  count() { return Object.values(this.listeners).reduce((n, a) => n + a.length, 0); }
}

test('listener count sthir: QR wiring / touch bind / keyboard attach baar-baar', () => {
  // Share baar-baar dabne par wireShareQrZoom har baar bulaaya jaata
  // hai (app.js shareCurrentGame) — WeakSet guard se ek hi baar judta hai.
  const qrEl = new CountingEl(); const zoomButton = new CountingEl();
  const overlay = new CountingEl(); const closeButton = new CountingEl();
  const doc = new CountingEl();
  for (let i = 0; i < 100; i++) wireShareQrZoom({ qrEl, zoomButton, overlay, closeButton, doc });
  const total = [qrEl, zoomButton, overlay, closeButton, doc].reduce((n, e) => n + e.count(), 0);
  assert.equal(total, 5, '100 share ke baad bhi kul 5 listener');

  // Touch buttons: bind/unbind 1000 cycle, aakhir mein 0 bache.
  const btns = ['left', 'right', 'jump'].map((action) => {
    const b = new CountingEl(); b.dataset.touch = action; return b;
  });
  const root = { querySelectorAll: () => btns };
  const input = createInputState();
  for (let i = 0; i < 1000; i++) {
    const unbind = bindTouchButtons(root, input);
    assert.equal(btns.reduce((n, b) => n + b.count(), 0), 24, '3 button x 8 event (Wave 55 keydown/keyup/blur focus hold)');
    unbind();
    assert.equal(btns.reduce((n, b) => n + b.count(), 0), 0, 'unbind ke baad saaf');
  }

  // Keyboard attach/detach 1000 cycle. Wave 53: keydown/keyup ke
  // saath blur + visibilitychange watcher, Wave 54 pagehide bhi
  // (daba atka na rahe), isliye 5 — detach par paanchon saaf.
  const target = new CountingEl();
  for (let i = 0; i < 1000; i++) {
    const detach = attachKeyboard(target, createInputState());
    assert.equal(target.count(), 5);
    detach();
    assert.equal(target.count(), 0);
  }
});

// ---------------------------------------------------------- timers
function fakeTimers() {
  const live = new Map();
  let next = 1;
  return {
    live,
    set: (fn, ms) => { const id = next++; live.set(id, { fn, ms }); return id; },
    clear: (id) => { live.delete(id); },
  };
}
const fakeStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

test('autosave timers: 1000 schedule/saving par ek hi live timer, band par saaf', async () => {
  const t1 = fakeTimers();
  const saver = createAutosaver(
    { saveProject: async () => ({ id: 'p1', updatedAt: 1 }) },
    { setTimeoutFn: t1.set, clearTimeoutFn: t1.clear },
  );
  const game = bigGame();
  for (let i = 0; i < 1000; i++) saver.schedule(game);
  assert.equal(t1.live.size, 1, 'debounce: ek hi timer');
  await saver.flush();
  assert.equal(t1.live.size, 0, 'flush ke baad timer saaf');
  for (let i = 0; i < 100; i++) { saver.schedule(game); saver.cancel(); }
  assert.equal(t1.live.size, 0, 'cancel ke baad timer saaf');

  const t2 = fakeTimers();
  const indicator = createAutosaveIndicator(() => {}, 300,
    { setTimeoutFn: t2.set, clearTimeoutFn: t2.clear });
  for (let i = 0; i < 1000; i++) indicator.saving();
  assert.equal(t2.live.size, 1, 'save-indicator ek hi timer');
  indicator.saved(1);
  assert.equal(t2.live.size, 0);
  indicator.saving();
  indicator.cancel();
  assert.equal(t2.live.size, 0);
});

test('heartbeat intervals: draft-recovery + tab-conflict start/stop cycle saaf', () => {
  const t1 = fakeTimers();
  const recovery = createDraftRecovery({
    storage: fakeStorage(),
    setIntervalFn: t1.set, clearIntervalFn: t1.clear,
  });
  for (let i = 0; i < 100; i++) recovery.begin(); // bfcache resume jaisa
  assert.equal(t1.live.size, 1, 'begin baar-baar par ek hi heartbeat');
  recovery.markCleanExit({ hasUnsaved: false });
  assert.equal(t1.live.size, 0, 'saaf exit par heartbeat band');
  recovery.begin();
  assert.equal(t1.live.size, 1);
  recovery.stop();
  assert.equal(t1.live.size, 0);

  const t2 = fakeTimers();
  const events = new CountingEl();
  const tabs = createTabConflict({
    storage: fakeStorage(), storageEvents: events, channel: null,
    setIntervalFn: t2.set, clearIntervalFn: t2.clear,
  });
  for (let i = 0; i < 100; i++) tabs.start();
  assert.equal(t2.live.size, 1, 'start baar-baar par ek hi interval');
  assert.equal(events.count(), 1, 'storage listener ek hi');
  for (let i = 0; i < 100; i++) { tabs.stop(); tabs.start(); }
  assert.equal(t2.live.size, 1);
  assert.equal(events.count(), 1, 'start/stop cycle se listener nahi badhe');
  tabs.stop();
  assert.equal(t2.live.size, 0);
  assert.equal(events.count(), 0, 'stop par listener bhi saaf');
});

test('music timer: startMusic baar-baar par ek hi timer, stop par saaf', () => {
  const timers = fakeTimers();
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  let oscillators = 0;
  const fakeCtx = () => ({
    currentTime: 0,
    destination: {},
    resume() {},
    createGain: () => ({
      connect() {},
      gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    }),
    createOscillator: () => {
      oscillators++;
      return {
        connect() {}, start() {}, stop() {},
        frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        type: '',
      };
    },
  });
  globalThis.setTimeout = timers.set;
  globalThis.clearTimeout = timers.clear;
  try {
    const sfx = createSfx({ contextFactory: fakeCtx, storage: fakeStorage() });
    for (let i = 0; i < 50; i++) assert.equal(sfx.startMusic('gali-dhun', 0.6), true);
    assert.equal(timers.live.size, 1, '50 start ke baad ek hi music timer');
    assert.ok(oscillators > 0);
    sfx.stopMusic();
    assert.equal(timers.live.size, 0, 'stop par timer saaf');
    assert.equal(sfx.musicPlaying(), null);
  } finally {
    globalThis.setTimeout = realSet;
    globalThis.clearTimeout = realClear;
  }
});

// ------------------------------------------------------- object URLs
test('object URL: har createObjectURL ke saath revoke (poora src scan)', () => {
  const srcDir = new URL('../src/', import.meta.url);
  let creates = 0; let revokes = 0;
  for (const name of readdirSync(srcDir)) {
    if (!name.endsWith('.js')) continue;
    const text = readFileSync(new URL(name, srcDir), 'utf8');
    creates += (text.match(/createObjectURL/g) ?? []).length;
    revokes += (text.match(/revokeObjectURL/g) ?? []).length;
  }
  assert.ok(creates > 0, 'scan khaali nahi');
  assert.equal(revokes, creates, `create ${creates} = revoke ${revokes}`);
});

// ------------------------------------------- boot sim: RAF + listeners
class El extends CountingEl {
  constructor(id = '') {
    super();
    this.id = id; this.children = []; this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.width = 1024; this.height = 448;
    this.hidden = false; this.value = ''; this.textContent = ''; this.innerHTML = '';
  }
  setAttribute() {} getAttribute() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}

function bootFake() {
  const els = new Map();
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(); b.dataset.tool = tool; return b;
  });
  const view = new CountingEl();
  Object.assign(view, {
    localStorage: fakeStorage(),
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => false,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0,
  });
  const doc = new CountingEl();
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    getElementById(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement() { return new El(); },
    querySelectorAll(sel) { return sel === '[data-tool]' ? toolBtns : []; },
    querySelector() { return null; },
  });
  const app = boot(doc);
  const listenerTotal = () =>
    [...els.values(), ...toolBtns, view, doc].reduce((n, e) => n + e.count(), 0);
  return { app, els, view, doc, listenerTotal };
}
const settle = () => new Promise((r) => setTimeout(r, 30));

test('boot sim: ek hi RAF loop, 1000 paint cycle ke baad listener sthir', async () => {
  const rafQueue = [];
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
  try {
    const { app, els, listenerTotal } = bootFake();
    await settle(); // renderTemplates jaise async kaam nipat jaayein
    assert.equal(rafQueue.length, 1, 'boot par ek hi frame pending');
    const listenersBefore = listenerTotal();
    assert.ok(listenersBefore > 0);

    // Edit mode mein 1000 frame: har frame ek hi agla frame maangta hai.
    let now = performance.now();
    for (let i = 0; i < 1000; i++) {
      const frame = rafQueue.shift();
      now += 16.7;
      frame(now);
      assert.equal(rafQueue.length, 1, 'RAF loop dohra nahi hua');
    }

    // 1000 paint cycle (down+move+up) canvas par.
    const canvas = els.get('game');
    for (let i = 0; i < 1000; i++) {
      const x = (i % 30) * 32 + 16; const y = ((i / 30) | 0) % 12 * 32 + 16;
      canvas.fire('pointerdown', { pointerId: 1, clientX: x, clientY: y, preventDefault() {} });
      canvas.fire('pointermove', { pointerId: 1, clientX: x + 32, clientY: y, preventDefault() {} });
      canvas.fire('pointerup', { pointerId: 1, clientX: x + 32, clientY: y, preventDefault() {} });
    }
    await settle();
    assert.equal(listenerTotal(), listenersBefore,
      'paint cycle se persistent element par listener nahi badhe');
    assert.ok(app.editor.undoStack.length <= 1000, 'boot editor history bhi cap mein');
    assert.equal(rafQueue.length, 1, 'paint ke baad bhi ek hi RAF pending');

    // Play mode mein bhi wahi ek loop; edit par wapas bhi.
    els.get('mode').click();
    for (let i = 0; i < 120; i++) { const f = rafQueue.shift(); now += 16.7; f(now); }
    assert.equal(rafQueue.length, 1, 'play mode mein bhi ek hi RAF');
    els.get('mode').click();
    await settle();
    assert.equal(rafQueue.length, 1);
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
});

// ---------------------------------------------------- FIXED B: rules
test('FIXED B: rule-add MAX_RULES (100) par rukta hai', async () => {
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    const { app, els } = bootFake();
    await settle();
    els.get('rule-when').value = 'keyCollected';
    els.get('rule-then').value = 'addLife';
    // Asal DOM mein param form ka input default value deta hai;
    // fake-DOM mein wahi input haath se do (addLife ka n=1).
    els.get('rule-then-params').querySelectorAll =
      () => [{ dataset: { ruleParam: 'n' }, value: '1' }];
    const before = app.editor.game.rules.length;
    for (let i = 0; i < MAX_RULES + 50; i++) els.get('rule-add').click();
    await settle();
    assert.equal(app.editor.game.rules.length, MAX_RULES,
      `rules cap ${MAX_RULES} (shuru ${before})`);
    assert.match(els.get('status').textContent, /नियम|rules/i,
      'cap par wajah status mein dikhe');
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
});
