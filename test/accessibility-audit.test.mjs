// Wave 23 Task 180: accessibility dobara audit — naye contracts.
// Purana kaam (duplicate nahi): Wave 2 Task 38 (aria labels, reduced
// motion, cb-safe palette) + Wave 15 Task 139 (SR labels, aria-pressed
// sync, QR/rules/exporter labels) test/a11y.test.js mein lock hai.
// Ye file sirf Wave 23 ke naye naap/fix pakadti hai:
//   1. game keys form controls ko hijack nahi karti (typing/select/
//      button-Space), 2. border contrast WCAG non-text 3:1,
//   3. skip link, 4. dialog focus/Escape/return, 5. dikhai dene wala
//      keyboard cursor, 6. range slider 48px, 7. heading/lang/alt order.
// Contrast asal styles.css hex se hisaab hai, andaza nahi. Asal
// screen-reader (TalkBack/VoiceOver/NVDA) aur asal phone par abhi bhi
// UNTESTED hai — docs/ACCESSIBILITY-AUDIT-WAVE23.md dekho.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachKeyboard, createInputState, isFormControlKeyEvent } from '../src/input.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const appJs = read('src/app.js');
const exporter = read('src/exporter.js');

// --- WCAG contrast, asal hex se -------------------------------------------
function luminance(hex) {
  const full = hex.length === 4
    ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// CSS rule ke andar se kisi property ka hex nikalo (asal file se).
function cssHex(selectorRe, propRe) {
  const rule = css.match(selectorRe);
  assert.ok(rule, `rule mila: ${selectorRe}`);
  const m = rule[1].match(propRe);
  assert.ok(m, `property mili: ${propRe} in ${rule[1]}`);
  return m[1];
}
const bodyBg = cssHex(/^body \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i);
const bodyFg = cssHex(/^body \{([^}]*)\}/m, /[\s;]color:\s*(#[0-9a-f]{3,6})/i);

test('contrast budget: saara text WCAG AA 4.5:1, asal CSS rangon se', () => {
  const pairs = [
    ['body text', bodyFg, bodyBg],
    ['button.on text', bodyFg,
      cssHex(/^button\.on \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['primary button text',
      cssHex(/^button\.primary \{([^}]*)\}/m, /[\s;]color:\s*(#[0-9a-f]{3,6})/i),
      cssHex(/^button\.primary \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['touch button text', bodyFg,
      cssHex(/^\.touch-btn \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['landing text', bodyFg,
      cssHex(/^\.landing \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['card text', bodyFg,
      cssHex(/^\.text-card, \.signboard-card \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['tutorial-done text',
      cssHex(/^\.tutorial-done \{([^}]*)\}/m, /[\s;]color:\s*(#[0-9a-f]{3,6})/i),
      cssHex(/^\.tutorial-card--done \{([^}]*)\}/m, /background:\s*(#[0-9a-f]{3,6})/i)],
    ['save-error text',
      cssHex(/^#save-status\[data-status="error"\] \{([^}]*)\}/m, /[\s;]color:\s*(#[0-9a-f]{3,6})/i),
      bodyBg],
  ];
  for (const [name, fg, bg] of pairs) {
    assert.ok(contrast(fg, bg) >= 4.5,
      `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}:1 (< 4.5)`);
  }
});

test('contrast budget: border + focus outline WCAG non-text 3:1', () => {
  const border = cssHex(/^button \{([^}]*)\}/m,
    /border:\s*2px solid (#[0-9a-f]{3,6})/i);
  // Wave 23 fix: purana #c98f2e page par 2.67:1 tha, ab kahin nahi.
  assert.ok(!/solid #c98f2e/.test(css) && !/solid #c98f2e/.test(exporter),
    'purana kam-contrast border rang gaya');
  for (const [name, bg] of [['page', bodyBg], ['white', '#ffffff'],
    ['card', '#fff3d6']]) {
    assert.ok(contrast(border, bg) >= 3,
      `button border ${border} on ${name} ${bg} = ${contrast(border, bg).toFixed(2)}:1 (< 3)`);
  }
  const focus = cssHex(/^:focus-visible \{([^}]*)\}/m,
    /outline:\s*3px solid (#[0-9a-f]{3,6})/i);
  assert.ok(contrast(focus, bodyBg) >= 3,
    `focus ${focus} on page = ${contrast(focus, bodyBg).toFixed(2)}:1`);
  assert.ok(contrast(focus, '#ffffff') >= 3, 'focus on white >= 3:1');
  // Exported player mein bhi focus outline hamesha (fallback CSS samet).
  assert.match(exporter, /:focus-visible\{outline:3px solid #1c6b3c/);
});

// --- lang / heading / alt / focus order ------------------------------------
test('lang: html hi, English hisse lang="en" se chinhit', () => {
  assert.match(html, /<html lang="hi">/);
  assert.match(html, /<span lang="en">Kheluma: make 2D games in your browser<\/span>/);
  assert.match(html, /<p lang="en">MIT open source/);
  // Bhasha badalne par documentElement.lang bhi badalta hai.
  assert.match(appJs, /doc\.documentElement\.lang = lang === 'hinglish' \? 'hi-Latn' : lang/);
});

test('heading order: ek h1, koi level skip nahi', () => {
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  assert.ok(levels.length >= 5, `headings: ${levels}`);
  assert.equal(levels.filter((l) => l === 1).length, 1, 'sirf ek h1');
  assert.equal(levels[0], 1);
  for (let i = 1; i < levels.length; i += 1) {
    assert.ok(levels[i] <= levels[i - 1] + 1,
      `h${levels[i - 1]} ke baad h${levels[i]} — level skip`);
  }
});

test('alt/aria budget: img alt, link text, koi positive tabindex nahi', () => {
  for (const tag of html.match(/<img\b[^>]*>/g) ?? []) {
    assert.match(tag, /alt="[^"]+"/, `img alt: ${tag}`);
  }
  for (const m of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    assert.ok(m[1].replace(/<[^>]+>/g, '').trim().length > 0,
      `link ka text hai: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/tabindex="(-?\d+)"/g)) {
    assert.ok(Number(m[1]) <= 0, `positive tabindex focus order todta hai: ${m[0]}`);
  }
  assert.ok(!/outline:\s*(none|0)\b/.test(css), 'focus outline kahin band nahi');
  // Zaroori aria maujood (detail test/a11y.test.js mein hai).
  assert.match(html, /<canvas id="game"[^>]*role="img" tabindex="0"[^>]*aria-label="[^"]+"/);
  assert.match(html, /id="status" role="status" aria-live="polite"/);
});

test('skip link: pehla focusable, seedha canvas par, focus par dikhta hai', () => {
  const skipAt = html.indexOf('class="skip-link"');
  assert.ok(skipAt > 0 && skipAt < html.indexOf('<header>'),
    'skip link header se pehle');
  assert.match(html, /<a class="skip-link" href="#game">[^<]*गेम पर सीधे जाओ/);
  assert.match(css, /\.skip-link:focus-visible \{ top: 8px; \}/);
  assert.match(css, /\.skip-link \{[^}]*min-height: 48px/);
});

// --- touch target budget -----------------------------------------------------
test('touch target: button/select/summary/touch/range sab >= 48px', () => {
  const minH = (re, name) => {
    const rule = css.match(re);
    assert.ok(rule, name);
    const m = rule[1].match(/min-height:\s*(\d+)px/);
    assert.ok(m && Number(m[1]) >= 48, `${name} min-height ${m?.[1]}px`);
  };
  minH(/^button \{([^}]*)\}/m, 'button');
  minH(/^select \{([^}]*)\}/m, 'select');
  minH(/^\.touch-btn \{([^}]*)\}/m, 'touch-btn');
  minH(/\.help-details > summary, \.feedback-details > summary \{([^}]*)\}/,
    'summary');
  minH(/^input\[type="range"\] \{([^}]*)\}/m, 'range slider (Wave 23)');
  minH(/\.feedback fieldset label \{([^}]*)\}/, 'rating radio label');
});

// --- game keys form control ko hijack nahi karti -----------------------------
function fakeKeyboard() {
  const handlers = {};
  const target = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    removeEventListener: () => {},
  };
  const state = createInputState();
  attachKeyboard(target, state);
  const press = (type, code, el) => {
    let prevented = false;
    handlers[type]({ code, target: el, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  return { state, press };
}

test('input guard: text dabbe mein a/d/w/space/arrow type hote hain', () => {
  const { state, press } = fakeKeyboard();
  const input = { tagName: 'INPUT' };
  for (const code of ['KeyA', 'KeyD', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp']) {
    assert.equal(press('keydown', code, input), false, `${code} input mein roka nahi`);
  }
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(press('keydown', 'ArrowRight', { tagName: 'SELECT' }), false,
    'select par arrow se option badle');
  assert.equal(press('keydown', 'Space', { tagName: 'TEXTAREA' }), false);
  assert.equal(press('keydown', 'KeyA', { tagName: 'DIV', isContentEditable: true }),
    false, 'contenteditable mein typing');
});

test('input guard: button Space se dabta hai, canvas par game keys chalti hain', () => {
  const { state, press } = fakeKeyboard();
  assert.equal(press('keydown', 'Space', { tagName: 'BUTTON' }), false,
    'focused button Space activation roka nahi');
  assert.equal(state.jump, false);
  assert.equal(press('keydown', 'Space', { tagName: 'SUMMARY' }), false);
  // Button par arrow ka native kaam nahi — game chale.
  assert.equal(press('keydown', 'ArrowRight', { tagName: 'BUTTON' }), true);
  assert.equal(state.right, true);
  // Canvas/body par pehle jaisa vyavhaar.
  assert.equal(press('keydown', 'Space', { tagName: 'CANVAS' }), true);
  assert.equal(state.jump, true);
  // Focus badal kar button par Space chhodo: jump atke nahi, click bhi na ruke.
  assert.equal(press('keyup', 'Space', { tagName: 'BUTTON' }), false);
  assert.equal(state.jump, false, 'keyup state saaf karta hai');
  assert.equal(isFormControlKeyEvent({ code: 'Space', target: null }), false);
  assert.equal(isFormControlKeyEvent(null), false);
});

// --- dialog focus + keyboard cursor (app.js contracts) -----------------------
test('app.js: dialog focus andar, Escape band, focus wapas', () => {
  assert.match(appJs, /cardReturnFocus = active/);
  assert.match(appJs, /focusTarget\?\.focus\?\.\(\)/);
  assert.match(appJs, /\[data-action="next"\], \[data-action="finish"\]/,
    'tour dialog mein bhi focus aage wale button par');
  assert.match(appJs, /ev\.key === 'Escape' && cardOpen/);
  // Wave 57: band card ka focus target (opener ya QR modal band button) par.
  assert.match(appJs, /target\.focus\?\.\(\)/, 'band hone par focus wapas');
});

test('app.js: keyboard cursor canvas par dikhta hai, pointer par chhupta hai', () => {
  assert.match(appJs, /keysCursorVisible && typeof ctx\.strokeRect === 'function'/);
  assert.match(appJs, /ctx\.strokeRect\(cx \+ lw \/ 2, cy \+ lw \/ 2, ts - lw, ts - lw\)/);
  assert.match(appJs, /keysCursorVisible = true;/);
  assert.match(appJs, /keysCursorVisible = false; \/\/ Wave 23/);
  // keysState ek hi baar declare (draw() TDZ mein na phase).
  assert.equal((appJs.match(/let keysState =/g) ?? []).length, 1);
});

test('app.js: palette chhupne par focus aria-hidden ke andar nahi rehta', () => {
  assert.match(appJs,
    /if \(v\.hidden && paletteEl\.contains\?\.\(doc\.activeElement\)\)/);
});
