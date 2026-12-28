// Wave 6 Tasks 71+79: play layout (audit F1) + loading skeleton,
// checked by parsing index.html / styles.css (no browser here).
// Static audit only — canvas+controls on one screen and the skeleton
// on a real phone remain UNTESTED. Coordinator JS wiring (body.playing
// toggle, hiding #loading-skeleton) lives in src/app.js, not here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// First declaration block for an exact selector (comments stripped).
function rule(selector) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^}]*)\\}`).exec(text);
  assert.ok(m, `CSS rule missing: ${selector}`);
  return m[1];
}
const px = (block, prop) => {
  const m = new RegExp(`${prop}:\\s*(\\d+(?:\\.\\d+)?)px`).exec(block);
  return m ? Number(m[1]) : null;
};

test('71: #touch immediately after canvas, before #card (F1)', () => {
  const canvas = html.indexOf('<canvas id="game"');
  const touch = html.indexOf('<div id="touch"');
  const card = html.indexOf('<div id="card"');
  assert.ok(canvas !== -1 && touch !== -1 && card !== -1);
  assert.ok(canvas < touch && touch < card,
    `order canvas=${canvas} touch=${touch} card=${card}`);
  // Nothing but whitespace/comments between canvas close and #touch.
  const between = html.slice(html.indexOf('</canvas>') + 9, touch)
    .replace(/<!--[\s\S]*?-->/g, '').trim();
  assert.equal(between, '', 'touch controls directly under the canvas');
  // F1 regression: no longer below rules / pilot feedback.
  assert.ok(touch < html.indexOf('class="rules"'));
  assert.ok(touch < html.indexOf('class="feedback"'));
  assert.equal(html.match(/id="touch"/g).length, 1, 'exactly one #touch');
  assert.match(html, /<div id="touch" role="group" aria-label="फ़ोन बटन Touch controls"><\/div>/,
    'ids/aria preserved');
});

test('71: touch bar sticks to bottom while body.playing, safe-area aware', () => {
  const block = rule('body.playing #touch');
  assert.match(block, /position:\s*sticky/);
  assert.match(block, /bottom:\s*0/);
  assert.match(block, /env\(safe-area-inset-bottom/);
  assert.match(html, /viewport-fit=cover/,
    'safe-area insets need viewport-fit=cover');
});

test('71: portrait + landscape rules; landscape caps canvas height', () => {
  assert.match(css, /@media \(orientation: portrait\)/);
  assert.match(css, /@media \(orientation: landscape\)/);
  const landscape = css.slice(css.indexOf('@media (orientation: landscape)'));
  assert.match(landscape, /body\.playing canvas#game\s*\{[^}]*max-height:\s*calc\(100dvh - \d+px\)/,
    'landscape canvas max-height leaves room for controls');
  assert.match(landscape, /body\.playing \.touch-btn/);
  const portrait = css.slice(css.indexOf('@media (orientation: portrait)'),
    css.indexOf('@media (orientation: landscape)'));
  assert.match(portrait, /body\.playing #touch/);
  // Aspect kept while capping: width cap uses the 1024/448 ratio.
  assert.match(rule('body.playing canvas#game'), /1024 \/ 448/);
});

test('71: touch buttons stay >=48px, 64px tall', () => {
  // Last .touch-btn rule wins in the cascade for equal specificity.
  const blocks = [...css.matchAll(/(?:^|[}\s])\.touch-btn\s*\{([^}]*)\}/g)]
    .map((m) => m[1]);
  assert.ok(blocks.length > 0);
  const merged = blocks.join(';');
  const heights = [...merged.matchAll(/min-height:\s*(\d+)px/g)].map((m) => Number(m[1]));
  const widths = [...merged.matchAll(/min-width:\s*(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(Math.min(...heights) >= 48 && heights.at(-1) === 64,
    `touch-btn min-heights: ${heights}`);
  assert.ok(Math.min(...widths) >= 48, `touch-btn min-widths: ${widths}`);
  assert.ok(px(rule('button'), 'min-height') >= 48);
});

test('79: Hindi loading skeleton inline before app.js, aria-live', () => {
  const skeleton = html.indexOf('<div id="loading-skeleton"');
  assert.ok(skeleton !== -1, 'skeleton present');
  assert.ok(skeleton < html.indexOf('<header>'), 'shown first');
  assert.ok(skeleton < html.indexOf('<script type="module" src="src/app.js">'),
    'in the HTML before app.js loads, not injected by JS');
  const block = html.slice(skeleton, html.indexOf('</div>', skeleton));
  assert.match(block, /role="status"/);
  assert.match(block, /aria-live="polite"/);
  assert.match(block, /लोड हो रहा है…/, 'Hindi loading text');
  assert.doesNotMatch(html.slice(skeleton, html.indexOf('>', skeleton)),
    /\shidden(\s|=|$)/, 'visible until coordinator hides it');
  const shimmer = html.slice(skeleton, html.indexOf('<header>'));
  assert.ok((shimmer.match(/skeleton-block/g) ?? []).length >= 3,
    'shimmer placeholder blocks');
  assert.match(shimmer, /aria-hidden="true"/, 'decorative blocks hidden from AT');
  assert.equal(html.match(/id="loading-skeleton"/g).length, 1);
});

test('79: skeleton CSS — hidden wins, shimmer, reduced-motion safe', () => {
  assert.match(rule('#loading-skeleton[hidden]'), /display:\s*none/);
  assert.match(rule('.skeleton-block'), /animation:\s*skeleton-shimmer/);
  assert.match(css, /@keyframes skeleton-shimmer/);
  const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\.skeleton-block\s*\{\s*animation:\s*none/);
});

test('71+79: no external resources added', () => {
  // Task 143: canonical/OG/JSON-LD metadata URLs resource nahi hain
  // (browser fetch nahi karta) — sirf ye 4 allowed, baaki banned.
  const withoutMetaUrls = html.replace(
    /https:\/\/(?:kunal650\.github\.io\/kheluma\/(?:icon-512\.png)?|schema\.org|opensource\.org\/licenses\/MIT)/g,
    '',
  );
  assert.doesNotMatch(withoutMetaUrls, /https?:\/\//, 'no external URL in index.html');
  assert.doesNotMatch(css, /https?:\/\//, 'no external URL in styles.css');
  assert.doesNotMatch(css, /url\(/, 'no CSS url() fetches');
  assert.doesNotMatch(html, /(?:src|href)="\//, 'no root-absolute resources');
});
