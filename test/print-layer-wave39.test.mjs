// Wave 39 Task 258: print @layer kinare aur.
//
// Wave 37-38 guard layer precedence (bina-layer > baad wala
// layer > pehla layer; !important mein ulta) naapta tha,
// par layer naam/kram ke kinaron se dhokha khata tha. Har
// chhed pehle synthetic case se saabit kiya gaya (purana
// guard PASS, kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Escaped naam: @layer \61, b; / @lay\65r a, b; /
//     a\-b — decode na ho to print override naya baad-wala
//     layer maan kar shield ban jaata tha.
//   - Galat naam: @layer a . b / a b / a, b {} / .a / 123
//     block aur @layer b, a c; / trailing-comma ghoshna
//     browser phenk deta hai; purana guard parent/phantom
//     layer bana kar shield deta tha.
//   - @import asal grammar layer | layer(naam) hai, "layer
//     b" nahi (woh anonymous + anjaan media type hai, import
//     lagta hi nahi). Wave 38 ka ek test case yahi galat
//     syntax good maanta tha — layer(b) se sudhara gaya.
//   - Shart wali ghoshna: @media print/all ke andar ki
//     ghoshna kagaz par pakki hai (purana guard use bhi
//     anishchit maan kar achhe override ko fail karta tha);
//     screen-only ghoshna kagaz par kram banati hi nahi;
//     dark/supports ghoshna anishchit hai; pehle se bane
//     layer ki dobara ghoshna kram anishchit nahi karti.
//   - @import layer kram import ki sharton ke adheen hai
//     (screen import kagaz par kram nahi banata).
//   - Galat media query ("print layer") kabhi nahi lagti;
//     purana guard use pakka print shield maanta tha.
//
// Saath mein sahi vyavhaar pin kiya gaya hai: ghoshna banam
// istemal kram, bina-layer banam layered, !important ulta
// kram, nested layer (parent ke apne rule sublayer ko
// harate hain, !important mein ulta), layer ke andar
// @media print, anonymous layer, @import layer(naam).
//
// Asal pages mein @layer hai hi nahi (grep se jaancha) —
// koi asal leak nahi mila, koi page CSS nahi badla.
// Sach: asal print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka saboot
// nahi. Detail: docs/PRINT-LAYER-WAVE39.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  findViolationsInCss, findViolationsFromRules,
  colorSchemeViolations, parseStylesheet, newState,
  BASE_CTX, pageCss, PAGES,
} from './print-guard-core.mjs';

const bad = (css) => findViolationsInCss(css).length >= 1;
const good = (css) => findViolationsInCss(css).length === 0;
const check = (badCases, goodCases) => {
  for (const css of badCases) assert.ok(bad(css), `bad hona chahiye: ${css}`);
  for (const css of goodCases) assert.ok(good(css), `good hona chahiye: ${css}`);
};

test('Wave 39 layer: ghoshna banam istemal kram', () => {
  check([
    // Ghoshna kram hi jeet-ta hai, block kram nahi.
    '@layer a, b; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Pehle istemal se kram bana, baad wali ghoshna use
    // nahi badalti.
    '@layer a{@media print{.x{color:#000}}} @layer b, a; @layer b{.x{color:#fff}}',
    // Dobara ghoshna ulta kram nahi karti.
    '@layer a, b; @layer b, a; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Dotted ghoshna parent ko pehle khada karti hai:
    // poora a samooh c se pehle hai.
    '@layer a.b, c; @layer c{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Naam case-sensitive hai: A aur a alag layer hain.
    '@layer A, a; @layer a{.x{color:#fff}} @layer A{@media print{.x{color:#000}}}',
  ], [
    '@layer a, b; @layer a{.x{color:#fff}} @layer b{@media print{.x{color:#000}}}',
    // Istemal pehle, ghoshna baad mein — istemal kram raha.
    '@layer b{.x{color:#fff}} @layer a, b; @layer a{@media print{.x{color:#000}}}',
    '@layer c, a.b; @layer c{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Ek hi layer dobara khulna kram nahi badalta; andar
    // order se print kaala jeet-ta hai.
    '@layer a{.x{color:#fff}} @layer b{.y{color:#000}} @layer a{@media print{.x{color:#000}}}',
  ]);
});

test('Wave 39 layer: bina-layer banam layered, !important ulta', () => {
  check([
    // Bina-layer safed layered print kaale ko harata hai.
    '.x{color:#fff} @layer a{@media print{.x{color:#000}}}',
    '@layer a{@media print{.x{color:#000}}} .x{color:#fff}',
    // !important mein bina-layer sabse kamzor hai, par
    // layered safed !important bina-layer kaale
    // !important ko harata hai.
    '@layer a{.x{color:#fff !important}} @media print{.x{color:#000 !important}}',
    // Pehla layer !important mein jeet-ta hai.
    '@layer a, b; @layer a{.x{color:#fff !important}} @layer b{@media print{.x{color:#000 !important}}}',
    // Layered display:none bina-layer block ko nahi harata.
    '.x{color:#fff;display:block} @layer a{@media print{.x{display:none}}}',
    // Layered opacity:1 bina-layer faded ko nahi harata.
    '.x{opacity:.2;color:#000} @layer a{@media print{.x{opacity:1}}}',
    // Layered var paribhasha bina-layer safed ko nahi harati.
    ':root{--ink:#fff} @layer a{@media print{:root{--ink:#000}}} .x{color:var(--ink)}',
  ], [
    '@layer a{.x{color:#fff}} @media print{.x{color:#000}}',
    // Layered !important bina-layer !important ko harata hai.
    '.x{color:#fff !important} @layer a{@media print{.x{color:#000 !important}}}',
    '@layer a, b; @layer b{.x{color:#fff !important}} @layer a{@media print{.x{color:#000 !important}}}',
    // Layered display:none !important bina-layer block
    // !important ko harata hai — pakka chhupa hai.
    '.x{color:#fff;display:block !important} @layer a{@media print{.x{display:none !important}}}',
    '@layer a{.x{opacity:.2;color:#000}} @media print{.x{opacity:1}}',
    '@layer a{:root{--ink:#fff}} @media print{:root{--ink:#000}} .x{color:var(--ink)}',
    // revert-layer guard naap nahi sakta — fail-closed.
  ]);
  assert.ok(bad('.x{color:#fff} @layer a{@media print{.x{color:revert-layer}}}'));
  // color-scheme pin aur print-color-adjust exact bhi
  // layer kram se bandhe hain.
  const cs = (css) => {
    const state = newState(null);
    parseStylesheet(css, BASE_CTX, state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(cs(':root{color-scheme:dark} @layer a{:root{color-scheme:light}}').length >= 1);
  assert.deepEqual(cs('@layer a{:root{color-scheme:dark}} :root{color-scheme:light}'), []);
  assert.ok(bad('.bar-fill{background:#000;print-color-adjust:economy} @layer a{.bar-fill{print-color-adjust:exact}}'));
  assert.ok(good('@layer a{.bar-fill{background:#000;print-color-adjust:economy}} .bar-fill{print-color-adjust:exact}'));
});

test('Wave 39 layer: nested layer aur parent ke apne rule', () => {
  check([
    // Parent ke apne rule sublayer ko harate hain: parent
    // safed, sublayer print kaala — safed jeet-ta hai.
    '@layer a{.x{color:#fff} @layer b{@media print{.x{color:#000}}}}',
    // !important mein ulta: sublayer safed !important
    // parent kaale !important ko harata hai.
    '@layer a{@layer b{.x{color:#fff !important}} @media print{.x{color:#000 !important}}}',
    // Sublayer kram ghoshna se: c pehle, b baad mein.
    '@layer a{@layer c, b;} @layer a.b{.x{color:#fff}} @layer a.c{@media print{.x{color:#000}}}',
    // Dotted aur block ek hi layer hain; order faisla karta hai.
    '@layer a.b{@media print{.x{color:#000}}} @layer a{@layer b{.x{color:#fff}}}',
    // Andar wala naam bahar nahi nikalta: a ke andar a.b
    // matlab a.a.b hai, upar wala a.b nahi.
    '@layer a.b, c; @layer c{.x{color:#fff}} @layer a{@layer a.b{@media print{.x{color:#000}}}}',
    // Gehra nested: a.b ke apne rule a.b.c ko harate hain.
    '@layer a.b{.x{color:#fff} @layer c{@media print{.x{color:#000}}}}',
  ], [
    '@layer a{@layer b{.x{color:#fff}} @media print{.x{color:#000}}}',
    '@layer a{.x{color:#fff !important} @layer b{@media print{.x{color:#000 !important}}}}',
    '@layer a{@layer b, c;} @layer a.b{.x{color:#fff}} @layer a.c{@media print{.x{color:#000}}}',
    '@layer a{@layer b{.x{color:#fff}}} @layer a.b{@media print{.x{color:#000}}}',
    // Poora nested samooh apni top-level jagah par rehta hai.
    '@layer a, c; @layer a.b{.x{color:#fff}} @layer c{@media print{.x{color:#000}}}',
  ]);
});

test('Wave 39 layer: layer ke andar @media print, anonymous', () => {
  check([
    // Layer ke andar print kaala bhi bina-layer safed se haarta hai.
    '@layer a{@media print{.x{color:#000}}} .x{color:#fff}',
    // Anonymous layer bhi layer hai.
    '@layer{@media print{.x{color:#000}}} .x{color:#fff}',
    // Do anonymous: baad wala normal mein jeet-ta hai.
    '@layer{@media print{.x{color:#000}}} @layer{.x{color:#fff}}',
    // Named ke andar anonymous sublayer parent se haarta hai.
    '@layer a{.x{color:#fff} @layer{@media print{.x{color:#000}}}}',
    // Style rule ke andar nested @layer bhi layered hai.
    '.x{color:#fff; @layer a{color:#000}}',
  ], [
    '@layer a{.x{color:#fff} @media print{.x{color:#000}}}',
    '@layer{.x{color:#fff}} @layer{@media print{.x{color:#000}}}',
    // Anonymous !important mein pehla jeet-ta hai, aur
    // bina-layer !important ko harata hai.
    '@layer{@media print{.x{color:#000 !important}}} @layer{.x{color:#fff !important}}',
    '@layer{@media print{.x{color:#000 !important}}} .x{color:#fff !important}',
    '@layer a{@layer{.x{color:#fff}} @media print{.x{color:#000}}}',
    '.x{@layer a{color:#fff} color:#000}',
  ]);
});

test('Wave 39 layer: shart wali ghoshna ka kram', () => {
  check([
    // Dark ghoshna: dark print mein a pehle, b ka safed
    // jeet-ta hai; light mein ulta. Kram anishchit — fail.
    '@media (prefers-color-scheme: dark){@layer a, b;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Supports ghoshna bhi anishchit hai.
    '@supports (display: grid){@layer a, b;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Naya sublayer dark mein ghoshit: b/c kram anishchit.
    '@layer a; @media (prefers-color-scheme: dark){@layer a.b, a.c;} @layer a.b{.x{color:#fff}} @layer a.c{@media print{.x{color:#000}}}',
    // Screen ghoshna kagaz par kram nahi banati: istemal
    // kram a phir b hai, b ka safed jeet-ta hai. (Purana
    // guard screen ghoshna register karke PASS deta tha
    // ya anishchit maan kar sahi case bhi fail karta tha.)
    '@media screen{@layer b, a;} @layer a{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}',
  ], [
    // @media print ke andar ghoshna kagaz par pakki hai.
    '@media print{@layer b, a;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // @media all / pakki feature bhi pakki hai.
    '@media all{@layer b, a;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    '@media (orientation: portrait){@layer b, a;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Layer block @media print ke andar, kram pehle ghoshit.
    '@layer a, b; @layer a{.x{color:#fff}} @media print{@layer b{.x{color:#000}}}',
    // Screen ghoshna chhodi gayi: istemal kram b phir a,
    // a ka print kaala jeet-ta hai.
    '@media screen{@layer a, b;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Pehle se bane layer ki dark dobara-ghoshna kram
    // anishchit nahi karti.
    '@layer a, b; @media (prefers-color-scheme: dark){@layer b, a;} @layer a{.x{color:#fff}} @layer b{@media print{.x{color:#000}}}',
    // Dark mein bura layered rang, pakka bina-layer print
    // kaala use harata hai (kram jo bhi ho).
    '@media (prefers-color-scheme: dark){@layer a{.x{color:#fff}}} @media print{.x{color:#000}}',
  ]);
});

test('Wave 39 layer: escaped aur galat naam (purana guard PASS deta tha)', () => {
  check([
    // \61 = a: ghoshna a pehle, b ka safed jeet-ta hai.
    String.raw`@layer \61, b; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}`,
    // @lay\65r = @layer.
    String.raw`@lay\65r a, b; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}`,
    // a\-b = a-b.
    String.raw`@layer a\-b, c; @layer c{.x{color:#fff}} @layer a-b{@media print{.x{color:#000}}}`,
    // Dot ke aas-paas whitespace: galat block, browser
    // phenkta hai; purana guard parent a maan leta tha.
    '@layer a . b{@media print{.x{color:#000}}} @layer a{@layer b{.x{color:#fff}}}',
    '@layer a. b{@media print{.x{color:#000 !important}}} .x{color:#fff !important}',
    // Do naam / comma-soochi block mein galat hai.
    '@layer b, a; @layer a b{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}',
    '@layer b, a; @layer a, b{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}',
    // Galat ghoshna phantom kram nahi banati.
    '@layer b, a c; @layer a{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}',
    '@layer b, a,; @layer a{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}',
    '@layer; .x{color:#fff}',
    // Galat segment naam.
    '@layer .a{@media print{.x{color:#000 !important}}} .x{color:#fff !important}',
    '@layer 123{@media print{.x{color:#000 !important}}} .x{color:#fff !important}',
    '@layer a..b{@media print{.x{color:#000 !important}}} .x{color:#fff !important}',
    // Style rule ke andar @layer ghoshna fail-closed hai.
    '.x{@layer a, b;} @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
    // Escaped property/media bhi decode hota hai.
    String.raw`.x{col\6fr:#fff}`,
    String.raw`@media pr\69nt{.x{color:#fff}}`,
    // Galat media query kabhi nahi lagti — shield nahi.
    '.x{color:#fff} @media print layer{.x{color:#000}}',
  ], [
    // Escaped naam sahi layer mein hi jaata hai.
    String.raw`@layer b, \61; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}`,
    String.raw`@layer a, b; @layer \62{@media print{.x{color:#000}}} @layer a{.x{color:#fff}}`,
    // Bade akshar at-rule/keyword chalte hain, naam case
    // ke saath rehta hai.
    '@LAYER a, B; @layer a{.x{color:#fff}} @layer B{@media print{.x{color:#000}}}',
    String.raw`@media pr\69nt{.x{color:#000}} .x{color:#000}`,
    '.x{color:#fff} @media only print{.x{color:#000}}',
  ]);
});

test('Wave 39 layer: @import layer() asal grammar', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-layer-import-`);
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
      return [
        ...got.unresolvedImports,
        ...findViolationsFromRules(got.rules, {}),
      ];
    };
    const printBlack = { 'p.css': '@media print{.x{color:#000}}' };
    const badCases = [
      // "layer b" naam wala layer nahi hai: anonymous +
      // anjaan media type b, import lagta hi nahi.
      ['<style>@layer a, b; @import "p.css" layer b; @layer a{.x{color:#fff}}</style>', printBlack],
      // layer() khaali / galat naam / space wala function.
      ['<style>@import "p.css" layer(); .x{color:#fff !important}</style>',
        { 'p.css': '@media print{.x{color:#000 !important}}' }],
      ['<style>@layer a, b; @import "p.css" layer(123); @layer a{.x{color:#fff}}</style>', printBlack],
      ['<style>@layer a, b; @import "p.css" layer (b); @layer a{.x{color:#fff}}</style>', printBlack],
      ['<style>@layer a, b; @import "p.css" layer(a . b); @layer a{.x{color:#fff}}</style>', printBlack],
      // Kram galat: supports pehle, layer baad mein; dohra layer.
      ['<style>@import "p.css" supports(display: grid) layer(b); @layer a{.x{color:#fff}}</style>',
        { 'p.css': '@media print{.x{color:#000 !important}}' }],
      ['<style>@layer a, b; @import "p.css" layer(b) layer(a); @layer a{.x{color:#fff}}</style>', printBlack],
      // Media ki jagah bogus shabd: import kabhi nahi lagta.
      ['<style>@import "p.css" print layer; .x{color:#fff}</style>',
        { 'p.css': '.x{color:#000 !important}' }],
      // Layered imported safed baad wale layer mein hai.
      ['<style>@layer a, b; @import "p.css" layer(b); @layer a{@media print{.x{color:#000}}}</style>',
        { 'p.css': '.x{color:#fff}' }],
      // Screen import kagaz par layer kram nahi banata:
      // istemal kram a phir b, b ka safed jeet-ta hai.
      ['<style>@import "e.css" layer(b) screen; @layer a{@media print{.x{color:#000}}} @layer b{.x{color:#fff}}</style>',
        { 'e.css': '.y{color:#000}' }],
      // Dark/supports import ka kram anishchit hai.
      ['<style>@import "e.css" layer(a) (prefers-color-scheme: dark); @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}</style>',
        { 'e.css': '.y{color:#000}' }],
      ['<style>@import "e.css" layer(a) supports(display: grid); @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}</style>',
        { 'e.css': '.y{color:#000}' }],
      // Imported file ke andar ka layer vendor ke andar
      // nested hai: vendor ke apne safed se haarta hai.
      ['<style>@import "p.css" layer(vendor); @layer vendor{.x{color:#fff}}</style>',
        { 'p.css': '@layer inner{@media print{.x{color:#000}}}' }],
      // Anonymous imported kaala bina-layer safed se haarta hai.
      ['<style>@import "p.css" layer; .x{color:#fff}</style>', printBlack],
    ];
    for (const [head, files] of badCases) {
      assert.ok(run(head, files).length >= 1, head);
    }
    const goodCases = [
      // Asal layer(b): b baad wala layer, print kaala jeet-ta hai.
      ['<style>@layer a, b; @import "p.css" layer(b); @layer a{.x{color:#fff}}</style>', printBlack],
      // layer(a.b) nested naam; sublayer kram pehle ghoshit.
      ['<style>@layer a.c, a.b; @import "p.css" layer(a.b); @layer a.c{.x{color:#fff}}</style>',
        { 'p.css': '@media print{.x{color:#000}}' }],
      // Print import kram pakka banata hai.
      ['<style>@import "e.css" layer(b) print; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}</style>',
        { 'e.css': '.y{color:#000}' }],
      // Screen import kram nahi banata, istemal kram sahi hai.
      ['<style>@import "e.css" layer(a) screen; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}</style>',
        { 'e.css': '.y{color:#000}' }],
      // Bare layer + print media: anonymous layered
      // !important bina-layer !important ko harata hai.
      ['<style>@import "p.css" layer print; .x{color:#fff !important}</style>',
        { 'p.css': '.x{color:#000 !important}' }],
      // Do anonymous import: baad wala jeet-ta hai.
      ['<style>@import "w.css" layer; @import "p.css" layer;</style>',
        { 'w.css': '.x{color:#fff}', ...printBlack }],
      // Escaped import/layer keyword aur naam decode hote hain.
      [String.raw`<style>@layer a, b; @im\70ort "p.css" lay\65r(\62); @layer a{.x{color:#fff}}</style>`, printBlack],
      // Imported andar ka layer vendor.inner hai; vendor
      // ke baad wala top layer use harata hai.
      ['<style>@import "w.css" layer(vendor); @layer z{@media print{.x{color:#000}}}</style>',
        { 'w.css': '@layer inner{.x{color:#fff}}' }],
      // Ghoshna import se pehle, do import ek hi layer mein:
      // andar order se print kaala jeet-ta hai.
      ['<style>@layer a; @import "w.css" layer(a); @import "p.css" layer(a);</style>',
        { 'w.css': '.x{color:#fff}', ...printBlack }],
    ];
    for (const [head, files] of goodCases) {
      assert.deepEqual(run(head, files), [], head);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 39 mutation: saaf synthetic page mein layer leak daalo to guard fail', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-layer-mutation-`);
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
      const got = pageCss({ hidden: {}, file: 'page.html' }, base);
      return [...got.unresolvedImports, ...findViolationsFromRules(got.rules, {})];
    };
    assert.deepEqual(page('.x{color:#000}'), [], 'saaf page pass');
    const leaks = [
      '@layer a, b; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}',
      String.raw`@layer \61, b; @layer b{.x{color:#fff}} @layer a{@media print{.x{color:#000}}}`,
      '@layer a . b{@media print{.x{color:#000}}} @layer a{@layer b{.x{color:#fff}}}',
      '.x{color:#fff} @layer a{@media print{.x{color:#000}}}',
    ];
    for (const leak of leaks) {
      assert.ok(page(leak).length >= 1, `leak pakda: ${leak}`);
      assert.deepEqual(page('.x{color:#000}'), [], 'restore ke baad phir pass');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 39 asal pages: @layer nahi hai, guard unresolved nahi deta', () => {
  // Asal pages mein layer istemal hi nahi hota (isiliye
  // koi asal leak nahi mila); phir bhi har page ka guard
  // unresolved layer/import bina pass hona chahiye.
  for (const page of PAGES) {
    const got = pageCss(page);
    assert.deepEqual(
      got.unresolvedImports, [],
      `${page.file}: unresolved ${JSON.stringify(got.unresolvedImports)}`
    );
  }
});
