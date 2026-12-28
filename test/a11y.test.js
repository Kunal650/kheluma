// Wave 2 Task 38: accessibility — aria labels, reduced motion,
// colour-blind safe palette (CSS class + strings; coordinator wires toggle).
// Contrast is computed from the actual hex values in styles.css (WCAG 2.x
// relative luminance), not eyeballed. Screen-reader behaviour on a real
// device remains UNTESTED here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, t, CB_SAFE_CLASS, CB_SAFE_STORAGE_KEY } from '../src/strings.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('index.html');
const css = read('styles.css');

test('index.html: every button/select/input carries an aria-label', () => {
  const controls = html.match(/<(button|select|input)\b[^>]*>/g) ?? [];
  assert.ok(controls.length >= 20, `controls found: ${controls.length}`);
  for (const tag of controls) {
    assert.match(tag, /aria-label="[^"]+"/, `missing aria-label: ${tag}`);
  }
});

test('index.html: canvas is labelled image, described by help text', () => {
  const canvas = html.match(/<canvas\b[^>]*>/)[0];
  assert.match(canvas, /role="img"/);
  assert.match(canvas, /aria-label="[^"]*गेम की जगह[^"]*Game canvas[^"]*"/);
  assert.match(canvas, /aria-describedby="help-text"/);
  assert.match(html, /id="help-text"/);
});

test('index.html: toggle groups expose role=group + aria-pressed state', () => {
  assert.ok((html.match(/role="group"/g) ?? []).length >= 4);
  for (const attr of ['data-tool', 'data-layer', 'data-tile']) {
    const tags = html.match(new RegExp(`<button[^>]*${attr}="[^"]*"[^>]*>`, 'g')) ?? [];
    assert.ok(tags.length >= 3, attr);
    for (const tag of tags) assert.match(tag, /aria-pressed="(true|false)"/, tag);
    assert.equal(tags.filter((x) => x.includes('aria-pressed="true"')).length, 1,
      `${attr}: exactly one pressed`);
  }
  assert.match(html, /id="mute"[^>]*aria-pressed="false"/);
  assert.match(html, /role="status" aria-live="polite"/);
  assert.match(html, /<label for="rule-when">/);
  assert.match(html, /<label for="rule-then">/);
});

test('cb toggle hook present for coordinator wiring (not wired in app.js here)', () => {
  assert.match(html,
    /id="cb-toggle" type="button" aria-pressed="false" aria-label="[^"]*Colour-blind[^"]*"/);
  assert.equal(CB_SAFE_CLASS, 'cb-safe');
  assert.equal(CB_SAFE_STORAGE_KEY, 'kheluma-cb-safe');
});

test('strings: cb-safe + canvas keys in hi/en/hinglish, non-empty', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['accessibility', 'cbSafe', 'cbSafeOn', 'cbSafeOff',
      'cbSafeHint', 'canvasLabel']) {
      const value = STRINGS[lang][key];
      assert.equal(typeof value, 'string', `${lang}.${key}`);
      assert.ok(value.trim().length > 3, `${lang}.${key} non-empty`);
      assert.equal(t(lang, key), value);
    }
  }
  assert.match(STRINGS.hi.cbSafe, /[\u0900-\u097F]/, 'Hindi label is Devanagari');
});

test('styles.css: prefers-reduced-motion calms animation/transition/scroll', () => {
  const block = css.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/);
  assert.ok(block, 'reduced-motion media query present');
  assert.match(block[1], /animation-duration:/);
  assert.match(block[1], /transition-duration:/);
  assert.match(block[1], /scroll-behavior: auto/);
});

// WCAG contrast from hex, so palette claims are measured.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('styles.css: body.cb-safe Okabe-Ito palette with measured contrast', () => {
  assert.match(css, /body\.cb-safe \{/);
  const vars = {};
  for (const m of css.matchAll(/--cb-(\w+):\s*(#[0-9a-f]{6})/gi)) vars[m[1]] = m[2];
  assert.deepEqual(Object.keys(vars).sort(), ['blue', 'orange', 'sky', 'yellow']);
  // Text pairs must clear WCAG AA 4.5:1.
  assert.ok(contrast('#ffffff', vars.blue) >= 4.5,
    `white on cb-blue ${contrast('#ffffff', vars.blue).toFixed(2)}`);
  assert.ok(contrast('#000000', vars.yellow) >= 4.5,
    `black on cb-yellow ${contrast('#000000', vars.yellow).toFixed(2)}`);
  assert.ok(contrast('#000000', '#ffffff') >= 4.5, 'body text');
  assert.ok(contrast(vars.blue, '#ffffff') >= 4.5, 'links on white');
  // Focus outline is non-text: WCAG 3:1.
  assert.ok(contrast(vars.orange, '#ffffff') >= 3,
    `cb-orange focus ${contrast(vars.orange, '#ffffff').toFixed(2)}`);
  // Selected state is not colour-only: inset ring added.
  assert.match(css, /body\.cb-safe button\.on \{[^}]*box-shadow: inset/);
  assert.match(css, /body\.cb-safe button\.primary \{[^}]*var\(--cb-blue\)/);
  assert.match(css, /body\.cb-safe :focus-visible \{[^}]*var\(--cb-orange\)/);
});

test('verify status is never colour-only (word + colour, cb overrides)', () => {
  assert.match(css, /\.verify-pass \{/);
  assert.match(css, /body\.cb-safe \.verify-fail \{[^}]*var\(--cb-orange\)/);
  assert.match(read('src/verify.js'), /\[?\$?\{?r\.status/, 'status word rendered');
});

// --- Wave 15 Task 139: screen-reader labels audit fixes ---
// Real screen-reader device (TalkBack/VoiceOver/NVDA) par abhi bhi
// UNTESTED — ye tests sirf markup/state-sync ke contracts pakadte hain.
import { qrToSVG } from '../src/qr.js';
import { ruleParamFormHTML } from '../src/rules.js';

const appJs = read('src/app.js');

test('index.html: Hindi-first labels, no Roman-only aria-label leftovers', () => {
  assert.match(html, /id="first-visit" role="group" aria-label="3 कदम/);
  assert.match(html, /<section class="templates" aria-label="तैयार गेम Templates">/);
  assert.match(html, /<section class="feedback" aria-label="पायलट राय Pilot feedback">/);
  assert.match(html, /id="thumbnail"[^>]*aria-label="थंबनेल बनाओ/);
  assert.match(html, /id="share-qr" role="img" aria-label="QR कोड — स्कैन करके गेम खेलो"/);
  for (let n = 1; n <= 5; n += 1) {
    assert.match(html, new RegExp(`aria-label="रेटिंग ${n} / Rating ${n}"`));
  }
  // aria-label on a bare div is ignored by screen readers: every
  // labelled div must carry a role that accepts a name.
  for (const tag of html.match(/<div\b[^>]*aria-label="[^"]*"[^>]*>/g) ?? []) {
    assert.match(tag, /role="(group|img|status|dialog|toolbar)"/, tag);
  }
});

test('app.js: layer/tile/palette/tool selection syncs aria-pressed, not just .on', () => {
  assert.match(appJs, /function syncPressed\(selector, isOn\)/);
  assert.match(appJs, /syncPressed\('\[data-layer\]'/);
  assert.match(appJs, /syncPressed\('\[data-tile\]'/);
  // tile/palette chunne se tool badalta hai — tool buttons bhi sync hon
  assert.ok((appJs.match(/syncPressed\('\[data-tool\]'/g) ?? []).length >= 2);
  assert.match(appJs, /b\.setAttribute\('aria-pressed', 'false'\)/);
  assert.match(appJs, /x\.setAttribute\('aria-pressed', String\(x === b\)\)/);
});

test('app.js: every role=dialog card carries an aria-label', () => {
  const dialogs = appJs.match(/role="dialog"[^>]*>/g) ?? [];
  assert.ok(dialogs.length >= 2, `dialogs: ${dialogs.length}`);
  for (const tag of dialogs) assert.match(tag, /aria-label=/, tag);
});

test('app.js: template music preview toggles aria-pressed + label', () => {
  assert.match(appJs, /listenBtn\.setAttribute\('aria-pressed', 'false'\)/);
  assert.match(appJs, /listenBtn\.setAttribute\('aria-pressed', 'true'\)/);
  assert.match(appJs, /listenBtn\.setAttribute\('aria-label', `\$\{name\} — \$\{S\.musicStop\}`\)/);
});

test('qr.js: label opts escaped, decorative hides from screen reader', () => {
  const plain = qrToSVG('https://example.com/g');
  assert.match(plain.svg, /role="img" aria-label="QR code"/);
  const hindi = qrToSVG('https://example.com/g', { label: 'QR कोड — स्कैन करो' });
  assert.match(hindi.svg, /aria-label="QR कोड — स्कैन करो"/);
  const evil = qrToSVG('https://example.com/g', { label: '"><script>' });
  assert.ok(!evil.svg.includes('"><script>'), 'label escaped');
  const deco = qrToSVG('https://example.com/g', { decorative: true });
  assert.match(deco.svg, /aria-hidden="true" focusable="false"/);
  assert.ok(!deco.svg.includes('role="img"'), 'decorative: no img role');
  // share flow: bahar wala #share-qr labelled hai, andar decorative
  assert.match(appJs, /qrToSVG\(link\.url, \{ scale: 4, decorative: true \}\)/);
});

test('rules.js: int param hint linked via aria-describedby', () => {
  const form = ruleParamFormHTML('when', 'coinCollected', { lang: 'hi' });
  const described = form.match(/aria-describedby="([^"]+)"/);
  assert.ok(described, 'aria-describedby present');
  assert.ok(form.includes(`id="${described[1]}"`), 'hint id matches');
  assert.match(form, /class="rule-param-hint" id="[^"]+-hint"/);
});

test('exporter.js: exported player canvas/card/status/mute labelled like index', () => {
  const exporter = read('src/exporter.js');
  assert.match(exporter, /<canvas id="game"[^>]*role="img" tabindex="0" aria-describedby="help"/);
  assert.match(exporter, /<div id="card" hidden aria-live="polite"><\/div>/);
  assert.match(exporter, /<p id="status" role="status" aria-live="polite"><\/p>/);
  assert.match(exporter, /<p class="help" id="help">/);
  assert.match(exporter, /id="mute" type="button" aria-pressed="false"/);
  assert.match(exporter, /muteBtn\.setAttribute\('aria-pressed', String\(sfx\.isMuted\(\)\)\)/);
});
