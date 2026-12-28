// Wave 26 Task 191: share QR chhoti screen par bada dikhe.
// Wave 25 flag: ghane QR (v24-32), pahadi-rasta 320px par ~2.09
// CSS px/module, asal scan UNTESTED. Ye tests naye display
// vyavhaar ko pin karte hain: inline QR poori chaudaai
// edge-to-edge, chhota QR bhi phailta hai, tap-to-zoom bada
// view, quiet zone 4 module, aur CSS <-> qrDisplayPlan hisaab
// ek-doosre se bandhe hue. Asal phone scan ab bhi UNTESTED hai
// (docs/SHARE-QR-SMALL-SCREEN.md) — ye tests sirf hisaab, markup,
// CSS niyam aur wiring ka vyavhaar sabit karte hain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  encodeQR,
  qrToSVG,
  qrModulePx,
  qrDisplayPlan,
  wireShareQrZoom,
  QR_QUIET_ZONE_MODULES,
  QR_INLINE_MAX_PX,
  QR_FULLSCREEN_CHROME_PX,
} from '../src/qr.js';
import { STRINGS } from '../src/strings.js';
import { LANG_BINDINGS } from '../src/apply-lang.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const near = (a, b) => Math.abs(a - b) < 0.005;

test('display plan: pahadi-rasta (145 modules) 320px par 2.09 CSS px/module', () => {
  const plan = qrDisplayPlan({
    size: 145, containerWidth: 320, viewportWidth: 320, viewportHeight: 568,
  });
  assert.equal(plan.totalModules, 153, '145 + quiet zone 4x2');
  assert.equal(plan.inlinePx, 320, 'edge-to-edge poori chaudaai');
  assert.ok(near(plan.inlineModulePx, 2.09), `${plan.inlineModulePx}`);
  assert.equal(plan.fullscreenPx, 320, 'portrait mein chaudaai seema hai');
  assert.ok(near(plan.fullscreenModulePx, 2.09), `${plan.fullscreenModulePx}`);
  // Pehle container padding ke baad 304px tha: 1.99 — ab bada hai.
  assert.ok(qrModulePx(304, 145) < plan.inlineModulePx);
  assert.ok(near(qrModulePx(304, 145), 1.99));
});

test('display plan: sab template aakaar 320/360 par doc wale number', () => {
  // size = version*4+17; doc ki table yahi number pin karti hai.
  const cases = [
    { size: 113, at320: 2.64, at360: 2.98 }, // school-ki-chhat v24
    { size: 117, at320: 2.56, at360: 2.88 }, // monsoon-gali v25
    { size: 125, at320: 2.41, at360: 2.71 }, // mela/haveli v27
    { size: 133, at320: 2.27, at360: 2.55 }, // bazaar-coin-run v29
    { size: 145, at320: 2.09, at360: 2.35 }, // pahadi-rasta v32
  ];
  for (const c of cases) {
    const p320 = qrDisplayPlan({ size: c.size, containerWidth: 320, viewportWidth: 320, viewportHeight: 568 });
    const p360 = qrDisplayPlan({ size: c.size, containerWidth: 360, viewportWidth: 360, viewportHeight: 640 });
    assert.ok(near(p320.inlineModulePx, c.at320), `${c.size} @320 ${p320.inlineModulePx}`);
    assert.ok(near(p360.inlineModulePx, c.at360), `${c.size} @360 ${p360.inlineModulePx}`);
    assert.ok(p360.inlineModulePx > p320.inlineModulePx, 'badi screen = bada module');
  }
});

test('display plan: chhota QR bhi phailta hai, cap aur landscape seema sahi', () => {
  // Version 10 (57 modules): pehle intrinsic 260px/4.00 module px,
  // ab 320 container par 4.92.
  const small = qrDisplayPlan({ size: 57, containerWidth: 320, viewportWidth: 320, viewportHeight: 568 });
  assert.equal(small.inlinePx, 320);
  assert.ok(near(small.inlineModulePx, 4.92), `${small.inlineModulePx}`);
  // Badi screen par inline cap 560px (QR_INLINE_MAX_PX).
  const big = qrDisplayPlan({ size: 145, containerWidth: 1060, viewportWidth: 1280, viewportHeight: 800 });
  assert.equal(big.inlinePx, QR_INLINE_MAX_PX);
  assert.equal(QR_INLINE_MAX_PX, 560);
  // Landscape/short: unchaai - chrome seema hai.
  const land = qrDisplayPlan({ size: 145, containerWidth: 568, viewportWidth: 568, viewportHeight: 320 });
  assert.equal(land.fullscreenPx, 320 - QR_FULLSCREEN_CHROME_PX);
  assert.equal(QR_FULLSCREEN_CHROME_PX, 112);
});

test('display plan: galat input par 0, kabhi NaN/throw nahi', () => {
  for (const bad of [undefined, {}, { size: 0 }, { size: -3 }, { size: 145.5 },
    { size: 145, containerWidth: NaN, viewportWidth: 'x', viewportHeight: null }]) {
    const plan = qrDisplayPlan(bad);
    for (const v of Object.values(plan)) {
      assert.ok(Number.isFinite(v) && v >= 0, JSON.stringify(plan));
    }
  }
  assert.equal(qrModulePx(320, 0), 0);
  assert.equal(qrModulePx(-1, 145), 0);
  assert.equal(qrModulePx(NaN, 145), 0);
});

test('quiet zone: SVG mein har taraf 4 module safed kinara, koi crop nahi', () => {
  assert.equal(QR_QUIET_ZONE_MODULES, 4);
  const qr = qrToSVG('https://kunal650.github.io/kheluma/', { scale: 4, decorative: true });
  assert.equal(qr.ok, true);
  const dim = (qr.size + QR_QUIET_ZONE_MODULES * 2) * 4;
  assert.match(qr.svg, new RegExp(`width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}"`));
  assert.match(qr.svg, /<rect width="100%" height="100%" fill="#ffffff"\/>/,
    'poora safed background quiet zone samet');
  // Sabse pehla kaala module quiet zone ke andar se shuru hota hai
  // (finder pattern x=4 modules par), kinare par kabhi nahi.
  assert.match(qr.svg, /M16 16h4v4h-4z/, 'finder quiet zone ke baad shuru');
  assert.doesNotMatch(qr.svg, /M0 \d+h4v4h-4z/, 'kinare par kaala module nahi');
  const enc = encodeQR('x'.repeat(1517)); // pahadi-rasta jitna payload
  assert.equal(enc.version, 32);
  assert.equal(enc.size, 145);
});

// ------------------------------------------------------------ fake DOM
class FakeEl {
  constructor() {
    this.hidden = true;
    this.attrs = {};
    this.listeners = {};
    this.focusCount = 0;
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  fire(type, event = {}) { for (const fn of this.listeners[type] ?? []) fn(event); }
  focus() { this.focusCount++; }
}

function zoomFixture() {
  const qrEl = new FakeEl(); qrEl.hidden = false;
  const zoomButton = new FakeEl(); zoomButton.hidden = false;
  const overlay = new FakeEl();
  const closeButton = new FakeEl();
  const doc = new FakeEl();
  const zoom = wireShareQrZoom({ qrEl, zoomButton, overlay, closeButton, doc });
  return { qrEl, zoomButton, overlay, closeButton, doc, zoom };
}

test('tap-to-zoom: button/QR tap se khulta hai, band button/Escape/khaali tap se band', () => {
  const f = zoomFixture();
  assert.equal(f.zoom.isOpen(), false);
  f.zoomButton.fire('click');
  assert.equal(f.overlay.hidden, false, 'button se bada view khula');
  assert.equal(f.zoomButton.attrs['aria-expanded'], 'true');
  assert.equal(f.closeButton.focusCount, 1, 'focus band-button par');
  f.closeButton.fire('click');
  assert.equal(f.overlay.hidden, true, 'band button se band');
  assert.equal(f.zoomButton.attrs['aria-expanded'], 'false');
  assert.equal(f.zoomButton.focusCount, 1, 'focus wapas zoom button par');

  f.qrEl.fire('click'); // QR par tap bhi kholta hai
  assert.equal(f.zoom.isOpen(), true);
  f.doc.fire('keydown', { key: 'Escape' });
  assert.equal(f.zoom.isOpen(), false, 'Escape se band');

  f.zoom.open();
  f.overlay.fire('click', { target: f.overlay }); // khaali safed hissa
  assert.equal(f.zoom.isOpen(), false, 'khaali hisse par tap se band');
  f.zoom.open();
  f.overlay.fire('click', { target: f.closeButton }); // andar ka tap nahi
  assert.equal(f.zoom.isOpen(), true, 'andar ke tap se band nahi hota');
  f.doc.fire('keydown', { key: 'Enter' });
  assert.equal(f.zoom.isOpen(), true, 'doosri key se band nahi hota');
});

test('tap-to-zoom: do baar wiring par listener dohre nahi, hisse na mile to null', () => {
  const f = zoomFixture();
  const again = wireShareQrZoom({
    qrEl: f.qrEl, zoomButton: f.zoomButton, overlay: f.overlay,
    closeButton: f.closeButton, doc: f.doc,
  });
  assert.equal(f.zoomButton.listeners.click.length, 1, 'ek hi listener');
  assert.equal(f.doc.listeners.keydown.length, 1);
  again.open();
  assert.equal(f.zoom.isOpen(), true, 'doosra controller bhi wahi overlay');
  again.close();
  assert.equal(f.zoom.isOpen(), false);
  // Band haal mein close() focus nahi churaata.
  const before = f.zoomButton.focusCount;
  again.close();
  assert.equal(f.zoomButton.focusCount, before);
  assert.equal(wireShareQrZoom(), null);
  assert.equal(wireShareQrZoom({ zoomButton: new FakeEl() }), null);
  assert.equal(wireShareQrZoom({ overlay: new FakeEl() }), null);
});

test('markup: zoom button + bada view dialog, pehle hidden, aria sahi', () => {
  const html = read('index.html');
  assert.match(html, /<button id="share-qr-zoom" type="button" hidden aria-expanded="false" aria-controls="share-qr-overlay"/);
  assert.match(html, /<div id="share-qr-overlay" hidden role="dialog" aria-modal="true"/);
  assert.match(html, /<div id="share-qr-big" role="img" aria-label="QR कोड — स्कैन करके गेम खेलो"><\/div>/);
  assert.match(html, /<p id="share-qr-hint">दूसरे फ़ोन के कैमरे से स्कैन करो/);
  assert.match(html, /<button id="share-qr-close" type="button"/);
});

test('CSS: inline edge-to-edge + phailna, bada view poori screen safed', () => {
  const css = read('styles.css');
  assert.match(css, /#share-qr \{ flex: 1 1 100%; max-width: 100%; cursor: zoom-in; \}/);
  assert.match(css, /#share-qr \{ flex-basis: calc\(100% \+ 24px\); max-width: calc\(100% \+ 24px\); margin-inline: -12px; \}/,
    '560px tak padding ke paar kinare tak');
  assert.match(css, /#share-qr \{ flex-basis: calc\(100% \+ 16px\); max-width: calc\(100% \+ 16px\); margin-inline: -8px; \}/,
    '360px tak 8px padding ke paar');
  assert.match(css, /#share-qr svg \{ display: block; width: min\(100%, 560px\); max-width: 100%; height: auto; margin-inline: auto; background: #ffffff; \}/,
    'chhota QR bhi phailta hai, cap QR_INLINE_MAX_PX=560');
  assert.match(css, /#share-qr-overlay \{ position: fixed; inset: 0; z-index: 50; background: #ffffff;/);
  assert.match(css, /#share-qr-overlay\[hidden\] \{ display: none; \}/);
  assert.match(css, /#share-qr-big svg \{ display: block; width: min\(100vw, calc\(100dvh - 112px\)\);/,
    'bada QR poori chaudaai, chrome QR_FULLSCREEN_CHROME_PX=112');
  assert.match(css, /#share-qr-zoom\[hidden\] \{ display: none; \}/);
});

test('app wiring: share par dono QR bharein, zoom button dikhe, fail par sab band', () => {
  const app = read('src/app.js');
  assert.match(app, /const \{ qrToSVG, wireShareQrZoom \} = await import\('\.\/qr\.js'\)/);
  assert.match(app, /if \(bigEl\) bigEl\.innerHTML = qr\.svg;/);
  assert.match(app, /if \(zoomBtn\) zoomBtn\.hidden = false;/);
  assert.match(app, /zoom\?\.close\(\);/, 'QR fail ho to bada view band');
});

test('bhasha: zoom/close/hint teenon bhasha mein, apply-lang binding maujood', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['shareQrZoom', 'shareQrClose', 'shareQrHint', 'shareQrBigAria']) {
      assert.ok(STRINGS[lang][key]?.length > 0, `${lang}.${key}`);
    }
  }
  assert.match(STRINGS.hi.shareQrZoom, /[\u0900-\u097F]/);
  assert.match(STRINGS.hi.shareQrHint, /दूसरे फ़ोन/);
  const bound = new Set(LANG_BINDINGS.map((b) => `${b.id}:${b.key}`));
  for (const pair of ['share-qr-zoom:shareQrZoom', 'share-qr-close:shareQrClose',
    'share-qr-hint:shareQrHint', 'share-qr-overlay:shareQrBigAria',
    'share-qr-big:shareQrAria']) {
    assert.ok(bound.has(pair), `binding ${pair}`);
  }
});

test('doc: UNTESTED sach, EC tradeoff aur number likhe hain', () => {
  const doc = read('docs/SHARE-QR-SMALL-SCREEN.md');
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /2\.09/);
  assert.match(doc, /EC level \*\*M\*\*/);
  assert.match(doc, /Faisla: abhi M hi/);
  assert.match(doc, /quiet zone/i);
});
