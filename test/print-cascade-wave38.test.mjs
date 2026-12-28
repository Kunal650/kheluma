// Wave 38 Task 253: print cascade kinare.
//
// Wave 37 guard cascade winner (!important, phir order) naapta
// tha, par ye maan leta tha ki jeetne wali declaration har
// print mahaul mein lagegi. Is task mein har chhed pehle
// synthetic case se saabit kiya gaya (purana guard PASS deta
// tha jabki kagaz par safed/halka rang chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Shart wala print override: @media print and
//     (prefers-color-scheme: dark) / (max-width: 700px),
//     @supports/@container/@scope/unknown at-rule ke andar
//     ka achha override — jis mahaul mein shart jhoothi hai,
//     wahan screen ka safed rang chhapta hai.
//   - @layer: layered print override ko bina-layer screen
//     rule harata hai; layer kram order se upar hai;
//     !important mein layer kram ulta ho jaata hai.
//   - CSS variable: dark-only achhi paribhasha light print
//     ki buri paribhasha ko nahi dhakti; kisi aur selector
//     (ancestor ho sakta hai) wali buri paribhasha sambhav
//     hai; shart wali paribhasha ke saath fallback bhi
//     sambhav value hai.
//   - Chhupana/opacity/color-scheme/print-color-adjust bhi
//     shart wale override se pakke nahi hote.
//   - Na-lagne wali stylesheet achha override nahi ban
//     sakti: HTML comment, script string, <template>,
//     <noscript>, alternate/disabled link, galat type,
//     dark-media link, @import layer/supports/media shart.
//   - Logical border (border-inline/block-color), SVG
//     stop/flood/lighting-color, text-emphasis, @keyframes
//     ka rang, @page background/margin-box rang, aur
//     :focus/:focus-visible (pehle chhoot thi) — sab
//     adrishya the. Specificity alag-selector par pehle se
//     fail-closed tha (buri declaration apne aap pakdi
//     jaati hai), ye bhi pin kiya gaya hai.
//
// Asal page par ek leak mila: body.cb-safe :focus-visible ka
// narangi outline (3.87:1) index/verify print mein —
// styles.css ke print block mein outline-color #555 joda,
// screen roop nahi badla.
//
// Sach: asal print abhi UNTESTED hai, users 0, revenue ₹0.
// Ye CSS-level sim hai; toner, kagaz, Hindi font aur
// background-graphics setting kagaz par hi sach honge.
// Detail: docs/PRINT-CASCADE-WAVE38.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  BASE_CTX, parseStylesheet, newState, findViolationsInCss,
  findViolationsFromRules, inlineStyleViolations,
  colorSchemeViolations, pageCss,
} from './print-guard-core.mjs';

const bad = (css) => findViolationsInCss(css).length >= 1;
const good = (css) => findViolationsInCss(css).length === 0;

test('Wave 38 cascade: shart wala print override shield nahi hai', () => {
  const badCases = [
    // Dark-mode mein hi lagne wala print override: light
    // print mein screen ka safed chhapega.
    '.x{color:#ffffff} @media print and (prefers-color-scheme: dark){.x{color:#000}}',
    // A4 chaudaai (700-794px) ke kinare wala override.
    '.x{color:#ffffff} @media print and (max-width:700px){.x{color:#000}}',
    '.x{color:#ffffff} @supports (color: made-up-value){@media print{.x{color:#000}}}',
    '.x{color:#ffffff} @container (min-width:9999px){@media print{.x{color:#000}}}',
    '.x{color:#ffffff} @scope (.nope){@media print{.x{color:#000}}}',
    '.x{color:#ffffff} @starting-style{@media print{.x{color:#000}}}',
    '.x{color:#ffffff} @-moz-document url-prefix(){@media print{.x{color:#000}}}',
    // Nested @media: dark ke andar print bura rang.
    '.x{color:#000} @media print{@media (prefers-color-scheme: dark){.x{color:#ffffff}}}',
    '@media (prefers-color-scheme: dark){@media print{.x{color:#ffffff}}}',
    // Shart wala chhupana / opacity override pakka nahi.
    '.x{color:#ffffff} @media print and (prefers-color-scheme: dark){.x{display:none}}',
    '.x{opacity:.2;color:#000} @media print and (prefers-color-scheme: dark){.x{opacity:1}}',
    '.x{color:#ffffff} @media print{.x{display:none}} @media (prefers-color-scheme: dark){.x{display:block !important}}',
  ];
  for (const css of badCases) assert.ok(bad(css), css);
  const goodCases = [
    '.x{color:#ffffff} @media print{.x{color:#000}}',
    // Dark leak par pakka print override.
    '@media (prefers-color-scheme: dark){.x{color:#eeeeee;background:#111111}} @media print{.x{color:#000;background:#fff}}',
    // Pakki shartein: portrait A4, chaudi seema, not screen.
    '.x{color:#ffffff} @media print and (orientation: portrait){.x{color:#000}}',
    '.x{color:#ffffff} @media print and (max-width:2000px){.x{color:#000}}',
    '.x{color:#ffffff} @media not screen{.x{color:#000}}',
    '.x{color:#ffffff} @media print{@media (orientation: portrait){.x{color:#000}}}',
    // Shart wala bura rang, pakka !important achha override.
    '@media (prefers-color-scheme: dark){.x{color:#eeeeee}} @media print{.x{color:#000 !important}}',
    '.x{color:#ffffff} @media print{.x{display:none}}',
    '.x{opacity:.2;color:#000} @media print{.x{opacity:1}}',
  ];
  for (const css of goodCases) assert.ok(good(css), css);
});

test('Wave 38 cascade: @layer precedence (normal aur !important ulta)', () => {
  const badCases = [
    // Layered print override ko bina-layer screen rule
    // harata hai, order kuch bhi ho.
    '@layer p; .x{color:#ffffff} @layer p{@media print{.x{color:#000}}}',
    '@layer{.x{color:#000}} .x{color:#ffffff}',
    // Layer kram order se upar: baad wale layer ka safed
    // pehle layer ke print kaale ko harata hai.
    '@layer p, s; @layer s{.x{color:#ffffff}} @layer p{@media print{.x{color:#000}}}',
    // Shart ke andar ghoshit layer ka kram anishchit hai.
    '@media print{@layer p;} .x{color:#ffffff} @layer p{@media print{.x{color:#000}}}',
  ];
  for (const css of badCases) assert.ok(bad(css), css);
  const goodCases = [
    // Bura layered, achha bina-layer print override.
    '@layer a{.x{color:#ffffff}} @media print{.x{color:#000}}',
    '@layer{.x{color:#ffffff}} @media print{.x{color:#000}}',
    // Baad wale layer ka achha pehle layer ke bure ko harata hai.
    '@layer a, b; @layer a{.x{color:#ffffff}} @layer b{@media print{.x{color:#000}}}',
    // !important mein ulta: layered !important bina-layer
    // !important ko, pehla layer baad wale ko harata hai.
    '.x{color:#ffffff !important} @layer a{@media print{.x{color:#000 !important}}}',
    '@layer a, b; @layer b{.x{color:#ffffff !important}} @layer a{@media print{.x{color:#000 !important}}}',
  ];
  for (const css of goodCases) assert.ok(good(css), css);
});

test('Wave 38 cascade: specificity aur !important kinare', () => {
  // Alag selector ki buri declaration apne aap ullanghan hai
  // — kam specific print override use nahi dhakta
  // (fail-closed, jhootha pass nahi).
  assert.ok(bad('#hero .x{color:#ffffff} @media print{.x{color:#000}}'));
  assert.ok(bad(':where(.x){color:#ffffff} @media print{.x{color:#000}}'));
  assert.ok(bad('.x{color:#ffffff !important} @media print{.x{color:#000}}'));
  assert.ok(bad('@media print{.x{color:#000}} .x{color:#ffffff}'));
  assert.ok(good('.x{color:#ffffff !important} @media print{.x{color:#000 !important}}'));
  assert.ok(good('.x{color:#ffffff} .x{color:#000}'));
  // Shorthand/longhand shield family ke hisaab se.
  assert.ok(good('.x{border:1px solid #eeeeee} @media print{.x{border-color:#555555}}'));
  assert.ok(bad('.x{border:1px solid #eeeeee} @media print{.x{border-top-color:#555555}}'));
});

test('Wave 38 cascade: CSS variable sambhav value (dark/scope/fallback)', () => {
  const badCases = [
    // Dark-only achhi paribhasha light print ki buri ko
    // nahi dhakti (order baad mein ho tab bhi).
    ':root{--ink:#ffffff} @media (prefers-color-scheme: dark){:root{--ink:#000}} .x{color:var(--ink)}',
    // Ancestor ho sakne wale selector ki buri paribhasha.
    ':root{--ink:#000} .card{--ink:#ffffff} .x{color:var(--ink)}',
    // Shart wali paribhasha: fallback bhi sambhav hai,
    // fallback na ho to kuch mahaul mein bina-paribhasha.
    '@media (prefers-color-scheme: dark){:root{--ink:#000}} .x{color:var(--ink,#ffffff)}',
    '@media (prefers-color-scheme: dark){:root{--ink:#000}} .x{color:var(--ink)}',
  ];
  for (const css of badCases) assert.ok(bad(css), css);
  const goodCases = [
    // Pakki print paribhasha usi selector par buri ko harati hai.
    ':root{--ink:#ffffff} .x{color:var(--ink)} @media print{:root{--ink:#000}}',
    ':root{--ink:#000} .x{color:var(--ink,#ffffff)}',
  ];
  for (const css of goodCases) assert.ok(good(css), css);
  // Inline var bhi sambhav value se naapa jaata hai.
  const state = newState(null);
  parseStylesheet(
    ':root{--ink:#ffffff} @media (prefers-color-scheme: dark){:root{--ink:#000}}',
    BASE_CTX, state
  );
  assert.ok(
    inlineStyleViolations('<p style="color:var(--ink)">x</p>', state.rules).length >= 1,
    'inline var dark-only achhi paribhasha se nahi bachta'
  );
});

test('Wave 38 cascade: color-scheme aur print-color-adjust pakke hon', () => {
  const cs = (css) => {
    const state = newState(null);
    parseStylesheet(css, BASE_CTX, state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(cs('@media (prefers-color-scheme: dark){:root{color-scheme:light}}').length >= 1);
  assert.ok(cs(':root{color-scheme:light} @media (prefers-color-scheme: dark){:root{color-scheme:dark}}').length >= 1);
  assert.deepEqual(cs('@media (prefers-color-scheme: dark){:root{color-scheme:dark}} :root{color-scheme:light}'), []);
  assert.deepEqual(cs(':root{color-scheme:light}'), []);
  // Kaala fill tabhi apvaad jab exact pakka ho aur economy
  // use na haraye.
  assert.ok(good('.bar-fill{background:#000000;print-color-adjust:exact}'));
  assert.ok(bad('.bar-fill{background:#000000} @media (prefers-color-scheme: dark){.bar-fill{print-color-adjust:exact}}'));
  assert.ok(bad('.bar-fill{background:#000000;print-color-adjust:exact} .bar-fill{print-color-adjust:economy !important}'));
});

test('Wave 38 cascade: adrishya rang property aur @keyframes/@page', () => {
  const badCases = [
    '.x{color:#000;border-inline-color:#ffffff;border-block-color:#eeeeee}',
    '.x{stop-color:#ffffff}',
    '.x{flood-color:#ffffff}',
    '.x{lighting-color:#eeeeee}',
    '.x{text-emphasis:filled #ffffff;color:#000}',
    '.x{color:#000;animation:fade 1s forwards} @keyframes fade{to{color:#ffffff}}',
    '@keyframes fade{to{opacity:.1}} .x{color:#000}',
    '@page{background:#111111} .x{color:#000}',
    '@page{@top-center{content:"x";color:#ffffff}} .x{color:#000}',
    '.x:focus{color:#ffffff}',
    '.x:focus-visible{outline-color:#eeeeee}',
  ];
  for (const css of badCases) assert.ok(bad(css), css);
  const goodCases = [
    '.x{color:#000;border-inline-color:#555555}',
    '.x{stop-color:#000000}',
    '.x{color:#000;animation:fade 1s} @keyframes fade{to{color:#111111}}',
    '@page{size:A4;background:#ffffff;@top-center{content:"x";color:#000}} .x{color:#000}',
    '.x:focus-visible{outline:3px solid #555555}',
    // Hover/selection print mein nahi dikhte.
    '.x{color:#000} .x:hover{color:#ffffff;background:#111111}',
    '.x{color:#000} .x::selection{color:#ffffff;background:#111111}',
  ];
  for (const css of goodCases) assert.ok(good(css), css);
});

test('Wave 38 cascade: na-lagne wali stylesheet override nahi banti', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-cascade-page-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    writeFileSync(`${dir}/p.css`, '@media print{.x{color:#000 !important}}');
    const run = (head) => {
      writeFileSync(
        `${dir}/page.html`,
        `<!doctype html><html><head>${head}</head><body><p class="x">hi</p></body></html>`
      );
      return findViolationsFromRules(pageCss({ hidden: {}, file: 'page.html' }, base).rules, {});
    };
    const badHeads = [
      '<style>.x{color:#fff}</style><!-- <style>@media print{.x{color:#000}}</style> -->',
      '<style>.x{color:#fff}</style><script>const s="<style>@media print{.x{color:#000}}</style>";</script>',
      '<style>.x{color:#fff}</style><template><style>@media print{.x{color:#000}}</style></template>',
      '<style>.x{color:#fff}</style><noscript><style>@media print{.x{color:#000}}</style></noscript>',
      '<style>.x{color:#fff}</style><link rel="alternate stylesheet" href="p.css">',
      '<style>.x{color:#fff}</style><link rel="stylesheet" disabled href="p.css">',
      '<style>.x{color:#fff}</style><link rel="stylesheet" media="print and (prefers-color-scheme: dark)" href="p.css">',
      '<style>.x{color:#fff}</style><link rel="stylesheet" media="(prefers-color-scheme: dark)" href="p.css">',
      '<style>.x{color:#fff}</style><style type="text/plain">@media print{.x{color:#000}}</style>',
    ];
    for (const head of badHeads) assert.ok(run(head).length >= 1, head);
    const goodHeads = [
      '<style>.x{color:#fff}</style><link rel="stylesheet" media="print" href="p.css">',
      '<style>.x{color:#fff}@media print{.x{color:#000}}</style>',
    ];
    for (const head of goodHeads) assert.deepEqual(run(head), [], head);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 38 cascade: @import layer/supports/media shart', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-cascade-import-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    const run = (head, files) => {
      for (const [name, content] of Object.entries(files)) {
        writeFileSync(`${dir}/${name}`, content);
      }
      writeFileSync(
        `${dir}/page.html`,
        `<!doctype html><html><head>${head}</head><body><p class="x">hi</p></body></html>`
      );
      const got = pageCss({ hidden: {}, file: 'page.html' }, base);
      return findViolationsFromRules(got.rules, {});
    };
    const printBlack = { 'p.css': '@media print{.x{color:#000}}' };
    const printBlackImportant = { 'p.css': '.x{color:#000 !important}' };
    const badCases = [
      // Layered imported override, bina-layer safed jeet-ta hai.
      ['<style>@import "p.css" layer; .x{color:#ffffff}</style>', printBlack],
      // supports shart jhoothi ho sakti hai.
      ['<style>@import "p.css" supports(display: made-up); .x{color:#ffffff}</style>',
        { 'p.css': '@media print{.x{color:#000 !important}}' }],
      ['<style>@import "p.css" supports(color: oklch(1 0 0)) print; .x{color:#ffffff}</style>',
        printBlackImportant],
      // Dark-print media import light print mein nahi lagta.
      ['<style>@import "p.css" print and (prefers-color-scheme: dark); .x{color:#ffffff}</style>',
        printBlackImportant],
    ];
    for (const [head, files] of badCases) assert.ok(run(head, files).length >= 1, head);
    const goodCases = [
      ['<style>@import "p.css" print; .x{color:#ffffff}</style>', printBlackImportant],
      // Layered !important imported bina-layer !important ko harata hai.
      ['<style>@import "p.css" layer; .x{color:#ffffff !important}</style>',
        { 'p.css': '@media print{.x{color:#000 !important}}' }],
      // Layer kram pehle ghoshit: b layer ka print kaala
      // a layer ke safed ko harata hai. (Wave 39 sudhaar:
      // asal syntax layer(b) hai; "layer b" anonymous layer
      // + anjaan media type hai, import lagta hi nahi.)
      ['<style>@layer a, b; @import "p.css" layer(b); @layer a{.x{color:#ffffff}}</style>',
        printBlack],
    ];
    for (const [head, files] of goodCases) assert.deepEqual(run(head, files), [], head);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 38 mutation: saaf synthetic page mein leak daalo to guard fail', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-cascade-mutation-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    const page = (css) => {
      writeFileSync(
        `${dir}/page.html`,
        '<!doctype html><html><head><style>' +
          ':root{color-scheme:light} body{color:#000;background:#fff}' +
          css +
          '@page{size:A4;margin:12mm} @media print{body{color:#000;background:#fff}}' +
          '</style></head><body><p class="x">hi</p></body></html>'
      );
      return findViolationsFromRules(pageCss({ hidden: {}, file: 'page.html' }, base).rules, {});
    };
    assert.deepEqual(page('.x{color:#000}'), [], 'saaf page pass');
    const leaks = [
      '.x{color:#ffffff} @media print and (prefers-color-scheme: dark){.x{color:#000}}',
      '@layer p; .x{color:#ffffff} @layer p{@media print{.x{color:#000}}}',
      ':root{--ink:#ffffff} @media (prefers-color-scheme: dark){:root{--ink:#000}} .x{color:var(--ink)}',
      '.x{color:#000;border-inline-color:#eeeeee}',
    ];
    for (const leak of leaks) {
      assert.ok(page(leak).length >= 1, `leak pakda: ${leak}`);
      assert.deepEqual(page('.x{color:#000}'), [], 'restore ke baad phir pass');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
