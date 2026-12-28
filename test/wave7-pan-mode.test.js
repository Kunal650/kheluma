// Wave 7 Task 88: one-finger pan mode toggle (NOVICE-AUDIT F3 caveat).
// Pure logic tests only — real phone one-finger drag UNTESTED (users 0).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAN_LABELS, panLabel, panHint,
  createPanMode, togglePanMode, setPanMode, isPanMode,
  panBy, pointerAction, shouldPaint, shouldPan,
} from '../src/pan-mode.js';
import { createZoom, panByScreen } from '../src/zoom.js';

// Demo level: 32x14 tiles, tileSize 32 -> 1024x448 world px; canvas wahi.
const BOUNDS = { levelW: 1024, levelH: 448, viewW: 1024, viewH: 448 };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('createPanMode: default OFF (paint hi default), init sanitised', () => {
  assert.deepEqual(createPanMode(), { on: false });
  assert.equal(isPanMode(createPanMode()), false);
  assert.deepEqual(createPanMode(true), { on: true });
  assert.deepEqual(createPanMode({ on: true }), { on: true });
  assert.deepEqual(createPanMode(false), { on: false });
  assert.deepEqual(createPanMode(null), { on: false });
  assert.deepEqual(createPanMode(undefined), { on: false });
  assert.deepEqual(createPanMode('yes'), { on: false }, 'galat init -> OFF, paint band nahi');
  assert.deepEqual(createPanMode({ on: 'true' }), { on: false }, 'string on -> OFF');
  assert.deepEqual(createPanMode(1), { on: false });
});

test('togglePanMode: off -> on -> off, input mutate nahi hota', () => {
  const off = createPanMode();
  const on = togglePanMode(off);
  assert.deepEqual(on, { on: true });
  assert.deepEqual(off, { on: false }, 'input waisa ka waisa');
  assert.notEqual(on, off, 'naya object');
  assert.deepEqual(togglePanMode(on), { on: false });
  assert.deepEqual(togglePanMode(togglePanMode(off)), { on: false }, 'do toggle = wapas off');
  // Galat state OFF maana jaata hai, toggle use ON karta hai.
  assert.deepEqual(togglePanMode(null), { on: true });
  assert.deepEqual(togglePanMode(undefined), { on: true });
  assert.deepEqual(togglePanMode({}), { on: true });
});

test('isPanMode/setPanMode: saaf ON hi ON, baaki sab OFF (paint safe)', () => {
  assert.equal(isPanMode({ on: true }), true);
  assert.equal(isPanMode(true), true);
  assert.equal(isPanMode('pan'), true);
  assert.equal(isPanMode({ enabled: true }), true);
  assert.equal(isPanMode({ mode: 'pan' }), true);
  assert.equal(isPanMode({ on: false }), false);
  assert.equal(isPanMode({ on: 1 }), false, 'truthy number ON nahi');
  assert.equal(isPanMode('paint'), false);
  assert.equal(isPanMode(null), false);
  assert.equal(isPanMode(undefined), false);
  assert.equal(isPanMode(NaN), false);

  const on = createPanMode(true);
  assert.deepEqual(setPanMode(on, false), { on: false });
  assert.deepEqual(on, { on: true }, 'input mutate nahi');
  assert.deepEqual(setPanMode(createPanMode(), true), { on: true });
  assert.deepEqual(setPanMode(createPanMode(), 'yes'), { on: false }, 'sirf saaf true ON');
  assert.deepEqual(setPanMode(null, true), { on: true });
});

test('panBy: screen delta scale se bhaag, content ungli ke saath (ulta pan)', () => {
  // Scale 2: ungli 100px daayein, 40px neeche -> pan 50/20 ulta khiskta hai.
  const z = createZoom({ scale: 2, panX: 100, panY: 50 });
  assert.deepEqual(panBy(z, 100, 40), { scale: 2, panX: 50, panY: 30 });
  // Ungli baayein/upar -> pan aage badhta hai.
  assert.deepEqual(panBy(z, -100, -40), { scale: 2, panX: 150, panY: 70 });
  // Scale 1: delta poora ka poora (bhaag 1 se).
  assert.deepEqual(panBy(createZoom({ scale: 1, panX: 10, panY: 10 }), 30, -5),
    { scale: 1, panX: -20, panY: 15 });
  // Scale 3: wahi 90px drag world mein sirf 30px khiskata hai.
  assert.deepEqual(panBy(createZoom({ scale: 3, panX: 100, panY: 100 }), 90, 60),
    { scale: 3, panX: 70, panY: 80 });
  // Chhote drag jodte jaate hain (har pointermove ka delta).
  let cur = createZoom({ scale: 2, panX: 200, panY: 100 });
  for (let i = 0; i < 4; i++) cur = panBy(cur, 20, 10);
  assert.deepEqual(cur, { scale: 2, panX: 160, panY: 80 });
  // Zero delta = koi badlav nahi, par naya object.
  const same = panBy(z, 0, 0);
  assert.deepEqual(same, z);
  assert.notEqual(same, z);
  assert.deepEqual(z, { scale: 2, panX: 100, panY: 50 }, 'input zoom mutate nahi');
});

test('panBy zoom.js ke panByScreen jaisa hi hai (maths duplicate nahi)', () => {
  const cases = [
    [createZoom({ scale: 1.5, panX: 33, panY: 17 }), 45, -22, BOUNDS],
    [createZoom({ scale: 3, panX: 600, panY: 200 }), -999, 999, BOUNDS],
    [createZoom({ scale: 2, panX: 0, panY: 0 }), 10, 10, null],
  ];
  for (const [z, dx, dy, b] of cases) {
    assert.deepEqual(panBy(z, dx, dy, b), panByScreen(z, dx, dy, b));
  }
});

test('panBy bounds ke saath kinaron par clamp (level bahar nahi bhaagta)', () => {
  // Scale 2: visible 512x224, max pan (512, 224).
  const z = createZoom({ scale: 2, panX: 100, panY: 50 });
  // Ungli zor se baayein/upar ghisito (pan aage) -> max kinare par rukta hai.
  assert.deepEqual(panBy(z, -99999, -99999, BOUNDS), { scale: 2, panX: 512, panY: 224 });
  // Ungli zor se daayein/neeche (pan peeche) -> 0 kinare par rukta hai.
  assert.deepEqual(panBy(z, 99999, 99999, BOUNDS), { scale: 2, panX: 0, panY: 0 });
  // Kinare ke paas chhota drag: jitna bacha hai utna hi khiskta hai.
  const nearEdge = createZoom({ scale: 2, panX: 500, panY: 10 });
  const moved = panBy(nearEdge, -100, 100, BOUNDS); // chahta tha +50/-50
  assert.deepEqual(moved, { scale: 2, panX: 512, panY: 0 });
  // Scale 1 (poora level dikh raha hai): pan 0 pin, drag se kuch nahi hota.
  assert.deepEqual(panBy(createZoom(), -200, -200, BOUNDS), { scale: 1, panX: 0, panY: 0 });
  assert.deepEqual(panBy(createZoom(), 200, 200, BOUNDS), { scale: 1, panX: 0, panY: 0 });
  // Scale 3 max pan = level - view/3.
  const z3 = panBy(createZoom({ scale: 3, panX: 0, panY: 0 }), -99999, -99999, BOUNDS);
  assert.ok(near(z3.panX, 1024 - 1024 / 3));
  assert.ok(near(z3.panY, 448 - 448 / 3));
  // Bounds na do to clamp nahi (coordinator hamesha zoomBounds de).
  assert.deepEqual(panBy(z, -99999, 0), { scale: 2, panX: 100 + 99999 / 2, panY: 50 });
});

test('panBy hostile input: crash nahi, galat delta ignore, scale clamp', () => {
  const z = createZoom({ scale: 2, panX: 100, panY: 50 });
  assert.deepEqual(panBy(z, NaN, undefined), z);
  assert.deepEqual(panBy(z, Infinity, -Infinity), z);
  assert.deepEqual(panBy(z, '100', null), z, 'string delta ignore');
  assert.deepEqual(panBy(null, 10, 10), { scale: 1, panX: -10, panY: -10 });
  assert.deepEqual(panBy(undefined, NaN, NaN), { scale: 1, panX: 0, panY: 0 });
  assert.deepEqual(panBy('zoom', 0, 0), { scale: 1, panX: 0, panY: 0 });
  // Galat scale clamp hota hai, bhaag clamped scale se hi hota hai.
  assert.deepEqual(panBy({ scale: 99, panX: 100, panY: 100 }, 90, 0),
    { scale: 3, panX: 70, panY: 100 });
  assert.deepEqual(panBy({ scale: NaN, panX: NaN, panY: 'x' }, 10, 10),
    { scale: 1, panX: -10, panY: -10 });
  // Galat bounds -> clamp chup-chaap skip (zoom.js ka vyavhaar), crash nahi.
  assert.deepEqual(panBy(z, -100, 0, { levelW: NaN }), { scale: 2, panX: 150, panY: 50 });
  assert.deepEqual(panBy(z, -100, 0, 'bounds'), { scale: 2, panX: 150, panY: 50 });
  assert.deepEqual(panBy(z, -100, 0, { levelW: -5, levelH: 0, viewW: 0, viewH: 0 }),
    { scale: 2, panX: 150, panY: 50 });
});

test('pointerAction: pan ON + ek ungli = pan, OFF = paint, do ungli = pinch', () => {
  const off = createPanMode();
  const on = createPanMode(true);
  assert.equal(pointerAction(off, 1), 'paint', 'default purana behaviour');
  assert.equal(pointerAction(on, 1), 'pan', 'pan ON par paint nahi');
  assert.equal(pointerAction(off, 2), 'pinch');
  assert.equal(pointerAction(on, 2), 'pinch', 'pinch pan mode se upar hai');
  assert.equal(pointerAction(on, 3), 'pinch');
  assert.equal(pointerAction(off, 0), 'ignore');
  assert.equal(pointerAction(on, 0), 'ignore');
});

test('shouldPaint/shouldPan decision helper', () => {
  const off = createPanMode();
  const on = togglePanMode(off);
  assert.equal(shouldPaint(off, 1), true);
  assert.equal(shouldPan(off, 1), false);
  assert.equal(shouldPaint(on, 1), false, 'pan ON: ek ungli paint nahi karegi');
  assert.equal(shouldPan(on, 1), true);
  assert.equal(shouldPaint(on, 2), false, 'pinch mein paint nahi');
  assert.equal(shouldPan(on, 2), false, 'pinch mein one-finger pan bhi nahi');
  assert.equal(shouldPaint(off, 2), false);
  assert.equal(shouldPaint(off, 0), false);
  assert.equal(shouldPan(on, 0), false);
  // Toggle wapas OFF -> paint phir chalu.
  assert.equal(shouldPaint(togglePanMode(on), 1), true);
});

test('pointerAction hostile count/state: galat ginati par paint/pan nahi', () => {
  const on = createPanMode(true);
  for (const bad of [NaN, undefined, null, '1', 1.5, -1, Infinity, {}, []]) {
    assert.equal(pointerAction(on, bad), 'ignore', `count=${String(bad)}`);
    assert.equal(shouldPaint(on, bad), false);
    assert.equal(shouldPan(on, bad), false);
  }
  // Galat state = OFF = purana paint behaviour (ek ungli par).
  assert.equal(pointerAction(null, 1), 'paint');
  assert.equal(pointerAction(undefined, 1), 'paint');
  assert.equal(pointerAction({}, 1), 'paint');
  assert.equal(pointerAction({ on: 'yes' }, 1), 'paint');
});

test('PAN_LABELS hi/en/hinglish: ✋ घुमाओ toggle + on/off hint', () => {
  assert.equal(PAN_LABELS.hi.toggle, '✋ घुमाओ');
  assert.equal(PAN_LABELS.en.toggle, '✋ Pan');
  assert.equal(PAN_LABELS.hinglish.toggle, '✋ Ghumao');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.ok(PAN_LABELS[lang].hintOn.length > 0, `${lang} hintOn`);
    assert.ok(PAN_LABELS[lang].hintOff.length > 0, `${lang} hintOff`);
    assert.notEqual(PAN_LABELS[lang].hintOn, PAN_LABELS[lang].hintOff);
  }
  assert.match(PAN_LABELS.hi.hintOn, /रंग नहीं लगेगा/, 'ON hint saaf bole paint nahi hoga');
  assert.equal(panLabel('hi', 'toggle'), '✋ घुमाओ');
  assert.equal(panLabel('en', 'toggle'), '✋ Pan');
  assert.equal(panLabel('hinglish', 'toggle'), '✋ Ghumao');
  assert.equal(panLabel('xx', 'toggle'), '✋ घुमाओ', 'galat lang -> Hindi');
  assert.equal(panLabel(undefined, 'toggle'), '✋ घुमाओ');
  assert.equal(panLabel('hi', 'nope'), '', 'galat key -> khaali');
});

test('panHint state ke hisaab se badalta hai', () => {
  const off = createPanMode();
  const on = togglePanMode(off);
  assert.equal(panHint(off, 'hi'), PAN_LABELS.hi.hintOff);
  assert.equal(panHint(on, 'hi'), PAN_LABELS.hi.hintOn);
  assert.equal(panHint(on, 'en'), PAN_LABELS.en.hintOn);
  assert.equal(panHint(off, 'hinglish'), PAN_LABELS.hinglish.hintOff);
  assert.equal(panHint(on), PAN_LABELS.hi.hintOn, 'default Hindi');
  assert.equal(panHint(on, 'xx'), PAN_LABELS.hi.hintOn, 'galat lang -> Hindi');
  assert.equal(panHint(null, 'hi'), PAN_LABELS.hi.hintOff, 'galat state -> OFF hint');
});
