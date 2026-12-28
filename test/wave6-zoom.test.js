// Wave 6 Tasks 72+78: editor zoom (audit F3) + playtest one-tap toggle.
// Pure maths tests only — real phone pinch/drag UNTESTED (users 0).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZOOM_MIN, ZOOM_MAX, ZOOM_STEP, ZOOM_LABELS, zoomLabel,
  clampScale, createZoom, clampPan, visibleWorldSize,
  zoomCamera, zoomViewport, setScale, zoomIn, zoomOut, resetZoom,
  panBy, panByScreen, screenToWorld, worldToScreen, tileAtScreen,
  pinchDistance, pinchCenter, pinchRatio, applyPinch, tileScreenSize,
  PLAYTEST_LABELS, createPlaytestState, nextPlaytestMode, togglePlaytest,
  isPlayMode, isEditMode, playtestLabel, shouldShowTouch,
} from '../src/zoom.js';

// Demo level: 32x14 tiles, tileSize 32 -> 1024x448 world px; canvas wahi.
const LEVEL = { w: 1024, h: 448 };
const BOUNDS = { levelW: 1024, levelH: 448, viewW: 1024, viewH: 448 };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('createZoom: default poora level, init sanitised/clamped', () => {
  assert.deepEqual(createZoom(), { scale: 1, panX: 0, panY: 0 });
  assert.deepEqual(createZoom({ scale: 2, panX: 10, panY: 5 }), { scale: 2, panX: 10, panY: 5 });
  assert.equal(createZoom({ scale: 99 }).scale, ZOOM_MAX);
  assert.equal(createZoom({ scale: 0.2 }).scale, ZOOM_MIN);
  assert.deepEqual(createZoom({ scale: NaN, panX: NaN, panY: 'x' }), { scale: 1, panX: 0, panY: 0 });
  assert.deepEqual(createZoom(null), { scale: 1, panX: 0, panY: 0 });
});

test('clampScale: 1..3 band, NaN -> 1', () => {
  assert.equal(clampScale(1), 1);
  assert.equal(clampScale(3), 3);
  assert.equal(clampScale(2.5), 2.5);
  assert.equal(clampScale(0), 1);
  assert.equal(clampScale(-5), 1);
  assert.equal(clampScale(100), 3);
  assert.equal(clampScale(NaN), 1);
  assert.equal(clampScale(undefined), 1);
});

test('tileScreenSize: 360px phone, 32 tile — 1x ~11px, 3x ~34px (F3 proof)', () => {
  assert.equal(tileScreenSize(360, 32, 1), 11.25);
  assert.ok(Math.abs(tileScreenSize(360, 32, 1) - 11) < 1, 'audit wali ~11px');
  assert.equal(tileScreenSize(360, 32, 3), 33.75);
  assert.ok(tileScreenSize(360, 32, 3) >= 33, '3x par tap-layak ~33px+');
  assert.equal(tileScreenSize(360, 32), 11.25, 'default scale 1');
  assert.equal(tileScreenSize(360, 32, 99), 33.75, 'scale clamp 3');
  assert.equal(tileScreenSize(0, 32, 1), 0);
  assert.equal(tileScreenSize(360, 0, 1), 0);
  assert.equal(tileScreenSize(NaN, 32, 1), 0);
});

test('setScale: clamp 1..3, center ke neeche wala world point sthir', () => {
  const z = createZoom();
  assert.equal(setScale(z, 99).scale, 3);
  assert.equal(setScale(z, 0.1).scale, 1);
  assert.equal(setScale(z, NaN).scale, 1, 'NaN par current scale');
  // Center canvas px (512,224) = level ka beech; 2x par pan = 512-256, 224-112.
  const z2 = setScale(z, 2, { x: 512, y: 224 });
  assert.deepEqual(z2, { scale: 2, panX: 256, panY: 112 });
  // Wahi world point (512,224) naye scale par bhi center par hai.
  assert.ok(near(z2.panX + 512 / z2.scale, 512));
  assert.ok(near(z2.panY + 224 / z2.scale, 224));
  // Zoom out wapas: center sthir rakhte hue pan 0 par lautta hai.
  assert.deepEqual(setScale(z2, 1, { x: 512, y: 224 }), { scale: 1, panX: 0, panY: 0 });
  // Center na do, bounds do -> view ka beech center banta hai.
  assert.deepEqual(setScale(z, 2, null, BOUNDS), { scale: 2, panX: 256, panY: 112 });
  // Kuch na do -> pan waisa hi.
  assert.deepEqual(setScale(createZoom({ panX: 7, panY: 9 }), 2), { scale: 2, panX: 7, panY: 9 });
});

test('setScale bounds ke saath pan clamp karta hai (kinare par zoom)', () => {
  // Top-left corner par 3x zoom: pan negative nahi jaana chahiye.
  const z = setScale(createZoom(), 3, { x: 0, y: 0 }, BOUNDS);
  assert.deepEqual(z, { scale: 3, panX: 0, panY: 0 });
  // Bottom-right corner par zoom: pan max = level - view/3.
  const zr = setScale(createZoom(), 3, { x: 1024, y: 448 }, BOUNDS);
  assert.ok(near(zr.panX, 1024 - 1024 / 3));
  assert.ok(near(zr.panY, 448 - 448 / 3));
});

test('zoomIn/zoomOut button steps: 1 -> 1.5 -> 2.25 -> 3 clamp, wapas 1 clamp', () => {
  assert.equal(ZOOM_STEP, 1.5);
  let z = createZoom();
  z = zoomIn(z); assert.equal(z.scale, 1.5);
  z = zoomIn(z); assert.equal(z.scale, 2.25);
  z = zoomIn(z); assert.equal(z.scale, 3, '3.375 clamp 3');
  z = zoomIn(z); assert.equal(z.scale, 3, 'max par rukta hai');
  z = zoomOut(z); assert.equal(z.scale, 2);
  z = zoomOut(z); assert.ok(near(z.scale, 2 / 1.5));
  z = zoomOut(z); assert.equal(z.scale, 1, '1 se neeche clamp');
  z = zoomOut(z); assert.equal(z.scale, 1);
  assert.deepEqual(resetZoom(), { scale: 1, panX: 0, panY: 0 });
  assert.deepEqual(resetZoom(createZoom({ scale: 3, panX: 500, panY: 200 })),
    { scale: 1, panX: 0, panY: 0 });
});

test('clampPan: pan level ke andar, scale 1 par 0 pin', () => {
  // Scale 2: visible 512x224, max pan (512, 224).
  assert.deepEqual(
    clampPan({ scale: 2, panX: 9999, panY: -50 }, 1024, 448, 1024, 448),
    { scale: 2, panX: 512, panY: 0 });
  assert.deepEqual(
    clampPan({ scale: 2, panX: 100, panY: 100 }, 1024, 448, 1024, 448),
    { scale: 2, panX: 100, panY: 100 });
  // Scale 1, view = level: pan hamesha 0 (poora level, khiskana bekaar).
  assert.deepEqual(
    clampPan({ scale: 1, panX: 300, panY: 300 }, 1024, 448, 1024, 448),
    { scale: 1, panX: 0, panY: 0 });
  // Level view se chhota: pan 0 pin, negative kabhi nahi.
  assert.deepEqual(
    clampPan({ scale: 1, panX: 50, panY: 50 }, 320, 320, 1024, 448),
    { scale: 1, panX: 0, panY: 0 });
});

test('panBy world px mein, panByScreen drag ulta + scale-bhaag, bounds clamp', () => {
  const z = createZoom({ scale: 2, panX: 100, panY: 50 });
  assert.deepEqual(panBy(z, 32, -10), { scale: 2, panX: 132, panY: 40 });
  assert.deepEqual(panBy(z, NaN, undefined), z, 'galat delta ignore');
  // Ungli 100px daayein ghisiti -> content daayein, pan 100/2=50 baayein.
  assert.deepEqual(panByScreen(z, 100, 40), { scale: 2, panX: 50, panY: 30 });
  // Bounds: kinare se aage nahi.
  assert.deepEqual(panBy(z, 99999, 99999, BOUNDS), { scale: 2, panX: 512, panY: 224 });
  assert.deepEqual(panByScreen(z, -99999, 0, BOUNDS).panX, 512);
  assert.deepEqual(panBy(z, -99999, -99999, BOUNDS), { scale: 2, panX: 0, panY: 0 });
});

test('visibleWorldSize / zoomCamera / zoomViewport renderer ke liye', () => {
  const z = createZoom({ scale: 2, panX: 256, panY: 112 });
  assert.deepEqual(visibleWorldSize(z, 1024, 448), { w: 512, h: 224 });
  assert.deepEqual(zoomViewport(z, 1024, 448), { w: 512, h: 224 });
  assert.deepEqual(zoomCamera(z), { x: 256, y: 112 });
  assert.deepEqual(visibleWorldSize(createZoom(), 1024, 448), { w: 1024, h: 448 });
});

test('screenToWorld/worldToScreen round-trip: scale 1, 2, 3 + pan', () => {
  // Phone rect: canvas CSS 360x157.5, page par (0, 200) se shuru.
  const rect = { left: 0, top: 200, width: 360, height: 157.5 };
  for (const z of [
    createZoom(),
    createZoom({ scale: 2, panX: 256, panY: 112 }),
    createZoom({ scale: 3, panX: 600, panY: 250 }),
  ]) {
    for (const pt of [{ x: 0, y: 200 }, { x: 180, y: 278.75 }, { x: 359, y: 357 }]) {
      const w = screenToWorld(z, pt, rect, LEVEL);
      const back = worldToScreen(z, w, rect, LEVEL);
      assert.ok(near(back.x, pt.x, 1e-6) && near(back.y, pt.y, 1e-6),
        `round-trip scale ${z.scale} pt ${JSON.stringify(pt)}`);
    }
  }
});

test('screenToWorld: scale 1 par aaj ka canvasTile maths hi hai', () => {
  const rect = { left: 10, top: 20, width: 360, height: 157.5 };
  // Canvas ke beech tap -> level ke beech (512,224).
  assert.deepEqual(screenToWorld(createZoom(), { x: 190, y: 98.75 }, rect, LEVEL),
    { x: 512, y: 224 });
  // clientX/clientY shape bhi chalta hai.
  assert.deepEqual(screenToWorld(createZoom(), { clientX: 190, clientY: 98.75 }, rect, LEVEL),
    { x: 512, y: 224 });
  // Level ke kai shape: {levelW,levelH} aur {width,height,tileSize}.
  assert.deepEqual(screenToWorld(createZoom(), { x: 190, y: 98.75 }, rect,
    { levelW: 1024, levelH: 448 }), { x: 512, y: 224 });
  assert.deepEqual(screenToWorld(createZoom(), { x: 190, y: 98.75 }, rect,
    { width: 32, height: 14, tileSize: 32 }), { x: 512, y: 224 });
  // Zoom 2 pan (256,112): beech tap phir bhi world beech par.
  assert.deepEqual(
    screenToWorld(createZoom({ scale: 2, panX: 256, panY: 112 }), { x: 190, y: 98.75 }, rect, LEVEL),
    { x: 512, y: 224 });
});

test('screenToWorld/worldToScreen/tileAtScreen: galat input par null, crash nahi', () => {
  const rect = { left: 0, top: 0, width: 360, height: 157.5 };
  assert.equal(screenToWorld(createZoom(), { x: 1, y: 1 }, { ...rect, width: 0 }, LEVEL), null);
  assert.equal(screenToWorld(createZoom(), null, rect, LEVEL), null);
  assert.equal(screenToWorld(createZoom(), { x: 1, y: 1 }, rect, null), null);
  assert.equal(worldToScreen(createZoom(), { x: NaN, y: 1 }, rect, LEVEL), null);
  assert.equal(tileAtScreen(createZoom(), { x: 1, y: 1 }, null, LEVEL), null);
});

test('tileAtScreen: zoom par sahi tile (galat tile wali dikkat ka ilaaj)', () => {
  const rect = { left: 0, top: 0, width: 360, height: 157.5 };
  // Scale 1, beech tap -> tile (16,7).
  assert.deepEqual(tileAtScreen(createZoom(), { x: 180, y: 78.75 }, rect, LEVEL), { x: 16, y: 7 });
  // Scale 3, pan tile (20,10) ke top-left (640,320) par: canvas ke
  // top-left tap -> wahi tile; thoda daayein (CSS 33.75px = 1 tile) -> 21.
  const z3 = createZoom({ scale: 3, panX: 640, panY: 320 });
  assert.deepEqual(tileAtScreen(z3, { x: 0, y: 0 }, rect, LEVEL), { x: 20, y: 10 });
  assert.deepEqual(tileAtScreen(z3, { x: 34, y: 17 }, rect, LEVEL), { x: 21, y: 10 });
  // Level ke bahar tap: tile coords waise hi (editor bounds check karega).
  assert.deepEqual(tileAtScreen(createZoom(), { x: 720, y: 0 }, rect, LEVEL), { x: 64, y: 0 });
});

test('pinch: distance, center, ratio, applyPinch clamp + center sthir', () => {
  assert.equal(pinchDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(pinchDistance({ clientX: 0, clientY: 0 }, { clientX: 0, clientY: 10 }), 10);
  assert.equal(pinchDistance(null, { x: 1, y: 1 }), 0);
  assert.deepEqual(pinchCenter({ x: 0, y: 0 }, { x: 100, y: 50 }), { x: 50, y: 25 });
  assert.equal(pinchCenter(null, { x: 1, y: 1 }), null);

  assert.equal(pinchRatio(100, 200), 2, 'phailao = zoom in');
  assert.equal(pinchRatio(200, 100), 0.5, 'sikodo = zoom out');
  assert.equal(pinchRatio(100, 100), 1);
  assert.equal(pinchRatio(0, 100), 1, 'divide-by-zero nahi');
  assert.equal(pinchRatio(100, NaN), 1);

  // Gesture: scale 1 se shuru, ungliyan 2x phaili, center level-beech.
  const z = applyPinch(createZoom(), 1, pinchRatio(80, 160), { x: 512, y: 224 }, BOUNDS);
  assert.deepEqual(z, { scale: 2, panX: 256, panY: 112 });
  // Bahut zyada phailao -> clamp 3; bahut sikodo -> clamp 1, pan 0.
  assert.equal(applyPinch(createZoom(), 1, 50, { x: 512, y: 224 }, BOUNDS).scale, 3);
  assert.deepEqual(applyPinch(z, 2, 0.01, { x: 512, y: 224 }, BOUNDS),
    { scale: 1, panX: 0, panY: 0 });
  // Galat ratio/startScale par crash nahi, scale band mein rehta hai.
  assert.equal(applyPinch(createZoom(), NaN, NaN).scale, 1);
});

test('purity: koi function input state mutate nahi karta', () => {
  const z = createZoom({ scale: 2, panX: 100, panY: 50 });
  const before = { ...z };
  setScale(z, 3, { x: 10, y: 10 }, BOUNDS);
  zoomIn(z, null, BOUNDS); zoomOut(z, null, BOUNDS);
  panBy(z, 5, 5, BOUNDS); panByScreen(z, 5, 5, BOUNDS);
  clampPan(z, 1024, 448, 1024, 448);
  applyPinch(z, 2, 1.4, { x: 1, y: 1 }, BOUNDS);
  assert.deepEqual(z, before);
  const s = createPlaytestState('edit');
  togglePlaytest(s);
  assert.deepEqual(s, { mode: 'edit' });
});

test('ZOOM_LABELS hi/en/hinglish + zoomLabel fallback', () => {
  assert.equal(ZOOM_LABELS.hi.zoomIn, 'बड़ा करो');
  assert.equal(ZOOM_LABELS.hi.zoomOut, 'छोटा करो');
  assert.equal(ZOOM_LABELS.hi.reset, 'पूरा दिखाओ');
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['zoomIn', 'zoomOut', 'reset']) {
      assert.ok(ZOOM_LABELS[lang][key].length > 0, `${lang}.${key}`);
    }
  }
  assert.equal(zoomLabel('en', 'zoomIn'), 'Zoom in');
  assert.equal(zoomLabel('hinglish', 'reset'), 'Poora dikhao');
  assert.equal(zoomLabel('xx', 'zoomIn'), 'बड़ा करो', 'galat lang -> Hindi');
  assert.equal(zoomLabel('hi', 'nope'), '');
});

// --- Task 78: playtest toggle ---

test('playtest: edit -> play -> edit ek tap mein, label ulta dikhta hai', () => {
  let s = createPlaytestState();
  assert.deepEqual(s, { mode: 'edit' });
  assert.equal(playtestLabel(s, 'hi'), '▶ खेलकर देखो');
  assert.equal(shouldShowTouch(s), false);

  s = togglePlaytest(s);
  assert.deepEqual(s, { mode: 'play' });
  assert.equal(playtestLabel(s, 'hi'), '✏️ वापस बनाओ');
  assert.equal(shouldShowTouch(s), true);

  s = togglePlaytest(s);
  assert.deepEqual(s, { mode: 'edit' });
  assert.equal(playtestLabel(s, 'hi'), '▶ खेलकर देखो');
  assert.equal(shouldShowTouch(s), false);
});

test('playtest labels hi/en/hinglish, mode string bhi chalta hai', () => {
  assert.equal(PLAYTEST_LABELS.hi.play, '▶ खेलकर देखो');
  assert.equal(PLAYTEST_LABELS.hi.edit, '✏️ वापस बनाओ');
  assert.equal(playtestLabel('edit', 'en'), '▶ Try playing');
  assert.equal(playtestLabel('play', 'en'), '✏️ Back to editing');
  assert.equal(playtestLabel('edit', 'hinglish'), '▶ Khelkar dekho');
  assert.equal(playtestLabel('play', 'hinglish'), '✏️ Wapas banao');
  assert.equal(playtestLabel('edit'), '▶ खेलकर देखो', 'default Hindi');
  assert.equal(playtestLabel('edit', 'xx'), '▶ खेलकर देखो', 'galat lang -> Hindi');
});

test('playtest helpers: nextPlaytestMode/isPlay/isEdit/shouldShowTouch, galat mode -> edit', () => {
  assert.equal(nextPlaytestMode('edit'), 'play');
  assert.equal(nextPlaytestMode('play'), 'edit');
  assert.equal(nextPlaytestMode('kuch-bhi'), 'play', 'galat mode edit maana, tap par play');
  assert.deepEqual(createPlaytestState('play'), { mode: 'play' });
  assert.deepEqual(createPlaytestState('galat'), { mode: 'edit' });
  assert.equal(isPlayMode('play'), true);
  assert.equal(isPlayMode({ mode: 'play' }), true);
  assert.equal(isEditMode('edit'), true);
  assert.equal(isEditMode(null), true);
  assert.equal(shouldShowTouch('play'), true);
  assert.equal(shouldShowTouch('edit'), false);
  assert.equal(shouldShowTouch(null), false);
});
