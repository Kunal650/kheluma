// Wave 5 Task 65: 320px mobile layout audit, checked by parsing
// styles.css (no browser here). This is a static CSS audit only —
// rendering on a real 320px / low-end phone remains UNTESTED
// (docs/PERF-GATE.md). Content column at 320px = 296px (12px padding).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// Minimal CSS parser: strips comments, walks rules including nested
// @media blocks, merges declarations per selector in source order
// (later wins, like the cascade for equal specificity).
function parseCss(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = new Map(); // selector -> Map(prop -> value)
  const mediaQueries = [];
  function walk(chunk) {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open === -1) break;
      const prelude = chunk.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < chunk.length && depth > 0) {
        if (chunk[j] === '{') depth++;
        else if (chunk[j] === '}') depth--;
        j++;
      }
      const body = chunk.slice(open + 1, j - 1);
      if (prelude.startsWith('@media')) {
        mediaQueries.push(prelude);
        walk(body);
      } else if (prelude) {
        const decls = new Map();
        for (const part of body.split(';')) {
          const colon = part.indexOf(':');
          if (colon === -1) continue;
          decls.set(part.slice(0, colon).trim(),
            part.slice(colon + 1).replace(/!important\s*$/, '').trim());
        }
        for (const selector of prelude.split(',').map((s) => s.trim())) {
          if (!rules.has(selector)) rules.set(selector, new Map());
          for (const [prop, value] of decls) rules.get(selector).set(prop, value);
        }
      }
      i = j;
    }
  }
  walk(text);
  return { rules, mediaQueries };
}

const { rules, mediaQueries } = parseCss(css);
const decl = (selector, prop) => rules.get(selector)?.get(prop);
const px = (value) => {
  const m = /^(\d+(?:\.\d+)?)px$/.exec(value ?? '');
  return m ? Number(m[1]) : null;
};

test('box-sizing border-box globally (padding never adds overflow)', () => {
  assert.equal(decl('*', 'box-sizing'), 'border-box');
});

test('interactive targets >= 48px tall where applicable', () => {
  for (const selector of ['button', 'select', '#share-link',
    '.feedback input[type="text"]', '.rules input[type="text"]',
    '.rules input[type="number"]', '.feedback fieldset label',
    '.rules label']) {
    const h = px(decl(selector, 'min-height'));
    assert.ok(h !== null && h >= 48, `${selector} min-height=${decl(selector, 'min-height')}`);
  }
  assert.ok(px(decl('.touch-btn', 'min-height')) >= 64, 'touch controls >=64px tall');
});

test('interactive targets >= 48px wide where applicable', () => {
  for (const selector of ['button', 'select', '.touch-btn', '#share-link',
    '.feedback input[type="text"]', '.feedback fieldset label']) {
    const w = px(decl(selector, 'min-width'));
    assert.ok(w !== null && w >= 48, `${selector} min-width=${decl(selector, 'min-width')}`);
  }
  // Radio/checkbox glyphs stay 24px; their label is the 48px target.
  assert.equal(decl('.feedback input[type="radio"]', 'width'), '24px');
});

test('no fixed width > 320px without a max-width:100% cap', () => {
  for (const [selector, decls] of rules) {
    for (const prop of ['width', 'min-width', 'flex-basis']) {
      const w = px(decls.get(prop));
      if (w !== null && w > 320) {
        assert.equal(decls.get('max-width'), '100%',
          `${selector} ${prop}:${w}px would overflow 320px uncapped`);
      }
    }
  }
});

test('canvas and media are fluid at 320px', () => {
  assert.equal(decl('canvas#game', 'width'), '100%');
  assert.equal(decl('canvas#game', 'max-width'), '100%');
  assert.equal(decl('canvas#game', 'height'), 'auto', 'aspect ratio kept');
  for (const selector of ['img', 'svg', '#share-qr svg']) {
    assert.equal(decl(selector, 'max-width'), '100%', selector);
    assert.equal(decl(selector, 'height'), 'auto', selector);
  }
});

test('toolbars, groups and action rows wrap instead of overflowing', () => {
  for (const selector of ['.toolbar', '.palette', '.group',
    '.template-list', '.onboarding-actions', '#update-banner',
    '.rules label']) {
    assert.equal(decl(selector, 'flex-wrap'), 'wrap', selector);
  }
  assert.equal(decl('.group', 'max-width'), '100%');
  assert.equal(decl('button', 'max-width'), '100%',
    'long Hindi button labels cannot push past 320px');
});

test('no horizontal scroll: overflow-x clipped, long words wrap', () => {
  for (const selector of ['html', 'body']) {
    assert.ok(['clip', 'hidden'].includes(decl(selector, 'overflow-x')), selector);
  }
  for (const selector of ['p', 'li', 'button', '.template-card', '.onboarding']) {
    assert.equal(decl(selector, 'overflow-wrap'), 'break-word', selector);
  }
  assert.doesNotMatch(css, /text-overflow:\s*ellipsis/,
    'no silent text truncation anywhere');
  assert.doesNotMatch(css, /white-space:\s*nowrap/,
    'nowrap would force horizontal overflow at 320px');
});

test('flex children can shrink below content size (min-width:0)', () => {
  assert.equal(decl('.template-card', 'min-width'), '0');
  assert.equal(decl('.feedback fieldset', 'min-width'), '0');
  assert.equal(decl('.template-card', 'max-width'), '100%');
  assert.equal(decl('.feedback input[type="text"]', 'width'), '100%');
  assert.equal(decl('.feedback input[type="text"]', 'max-width'), '100%');
  assert.equal(decl('.feedback input[type="text"]', 'font-size'), '16px',
    '16px input text avoids focus auto-zoom on phones');
});

test('small-screen media query tightens padding/cards at <=360px', () => {
  assert.ok(mediaQueries.some((q) => /max-width:\s*360px/.test(q)),
    `media queries: ${mediaQueries.join(' | ')}`);
  // Merged cascade: the <=360px rules are last, so they win here.
  assert.equal(decl('.template-card', 'flex-basis'), '100%');
  assert.equal(decl('#share-link', 'flex-basis'), '100%');
});
