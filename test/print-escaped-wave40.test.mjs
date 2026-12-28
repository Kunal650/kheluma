// Wave 40 Task 263: print escaped/encoded kinare aur.
//
// Wave 37-39 guard property/at-rule/layer/media naam ke
// escape decode karta tha (col\6fr, @lay\65r, pr\69nt),
// par value aur selector ke escape nahi. Har chhed pehle
// synthetic case se saabit kiya gaya (purana guard PASS,
// kagaz par safed/adrishya chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Poori-escaped value adrishya thi:
//     color:\77\68\69\74\65 (white), color:#\66\66\66
//     (#fff), color:\72\67\62(255,255,255) (rgb),
//     var fallback, var paribhasha ka escaped rang,
//     background gradient ka escaped kaala,
//     background-clip:te\78t, filter:opacit\79(.2).
//   - Escaped !important (!import\61nt) cascade mein
//     ginna hi nahi jaata tha — print kaala !important
//     ke baad wala safed !import\61nt jeet-ta tha, guard
//     PASS deta tha. Waisa hi display:\62lock
//     !import\61nt print display:none ko hara deta tha.
//   - Selector: .x\:hover class "x:hover" hai, :hover
//     pseudo nahi — purana guard use print-adrishya maan
//     kar safed PASS deta tha. :\72oot ka color-scheme
//     dark bhi adrishya tha. Ulta, .\78 aur .x ek hi
//     class hain — escaped shield jhootha fail deta tha.
//   - color-scheme:light dar\6b mein escaped dark pin
//     ko jhootha light-only bana deta tha.
//   - @import href ka escape ("w\.css", url(\77.css),
//     \75rl(...)) file-naam nahi maana jaata tha —
//     imported safed rang jaancha hi nahi jaata tha.
//   - Comment hex-escape ko jod nahi sakta:
//     color:\62/**/lack "black" nahi hai (do ident, galat
//     value) — nakli shield nahi banna chahiye; par
//     @medi\61/**/print mein comment asal separator hai.
//
// Saath mein sahi vyavhaar pin kiya gaya hai: hex escape
// bina space terminator ke lalach se khaata hai
// (\62ackground background nahi hai, \74ext text nahi
// hai), string ke andar ka escape rang nahi hai
// (content:"\77hite"), comment ke andar chhupa rang
// nahi chhapta, escaped selector plain shield se
// milta hai.
//
// Asal pages ke CSS mein backslash hai hi nahi (grep se
// jaancha) — koi asal leak nahi mila, koi page CSS nahi
// badla. Sach: asal print abhi UNTESTED hai, users 0,
// revenue ₹0, pilot gate 0/10. Ye CSS-level sim hai,
// kagaz ka saboot nahi. Detail:
// docs/PRINT-ESCAPED-WAVE40.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  findViolationsInCss, findViolationsFromRules,
  inlineStyleViolations, colorSchemeViolations,
  parseStylesheet, newState, BASE_CTX, pageCss, PAGES,
} from './print-guard-core.mjs';

const bad = (css) => findViolationsInCss(css).length >= 1;
const good = (css) => findViolationsInCss(css).length === 0;
const check = (badCases, goodCases) => {
  for (const css of badCases) assert.ok(bad(css), `bad hona chahiye: ${css}`);
  for (const css of goodCases) assert.ok(good(css), `good hona chahiye: ${css}`);
};

test('Wave 40 escaped value/rang (purana guard PASS deta tha)', () => {
  check([
    // Named rang, aadha aur poora escaped.
    String.raw`.x{color:wh\69te}`,
    String.raw`.x{color:\77\68\69\74\65}`,
    String.raw`.x{color:transparen\74}`,
    // Function naam escaped: rgb/var/oklch/url/gradient.
    String.raw`.x{color:\72\67\62(255,255,255)}`,
    String.raw`.x{color:rg\62(255,255,255)}`,
    String.raw`.x{color:\6f\6b\6c\63\68(1 0 0)}`,
    String.raw`.x{background:\75\72\6c(123)}`,
    String.raw`.x{background:linear-gradient(\62lack,\62lack)}`,
    // Hash rang ke ank escaped: #\66\66\66 = #fff.
    String.raw`.x{color:#\66\66\66}`,
    String.raw`.x{color:var(--nope,#\66\66\66)}`,
    // Var: naam, function, fallback aur paribhasha escaped.
    String.raw`:root{--ink:#fff} .x{color:var(--\69nk)}`,
    String.raw`.x{--\31:#fff;color:\76\61\72(--\31)}`,
    String.raw`.x{color:var(--nope,\77\68\69\74\65)}`,
    String.raw`:root{--ink:\77\68\69\74\65} .x{color:var(--ink)}`,
    // Gradient text aur faded filter escaped keyword se.
    String.raw`.x{background-clip:te\78t;color:#000}`,
    String.raw`.x{background-clip:\74 ext;color:#000}`,
    String.raw`.x{color:#000;filter:opacit\79(0.2)}`,
    String.raw`.x{color:#000;filter:\6f\70\61\63\69\74\79(0.2)}`,
    // revert-layer escaped bhi fail-closed hai.
    String.raw`.x{color:#fff} @media print{.x{color:revert-laye\72}}`,
  ], [
    // Escaped kaala asal kaala hai — shield banta hai.
    String.raw`.x{color:\62lack}`,
    String.raw`.x{color:#fff} @media print{.x{color:\62lack}}`,
    String.raw`.x{color:currentColo\72}`,
    String.raw`.x{background:linear-gradient(\77\68\69\74\65,\77\68\69\74\65)}`,
    // \\77hite escaped backslash hai, white nahi — par
    // anjaan shabd fail-closed rehta hai, isliye ye good
    // mein nahi hai; string wala roop neeche pin hai.
    String.raw`.x{font-family:"\77hite";color:#000}`,
  ]);
});

test('Wave 40 escaped property, !important aur keyword value', () => {
  check([
    // Property naam ke roop (Wave 39 se decode hote the,
    // yahan pin hain).
    String.raw`.x{col\6fr:#fff}`,
    String.raw`.x{\63olor:#fff}`,
    String.raw`.x{\63 olor:#fff}`,
    String.raw`.x{\000063olor:#fff}`,
    String.raw`.x{--\69nk:#fff;color:var(--ink)}`,
    // Escaped !important: baad wala safed jeet-ta hai.
    String.raw`@media print{.x{color:#000 !important}} .x{color:#fff !import\61nt}`,
    String.raw`@media print{.x{color:#000 !important}} .x{color:#fff !\69mportant}`,
    // Escaped display/visibility + escaped !important
    // print chhupane ko harata hai.
    String.raw`.x{color:#fff;display:\62lock !import\61nt} @media print{.x{display:none}}`,
    String.raw`.x{color:#fff;visibility:visibl\65 !import\61nt} @media print{.x{visibility:hidden}}`,
  ], [
    // Escaped keyword asal keyword hai: chhupana, exact,
    // important shield — sab sahi kaam karte hain.
    String.raw`.x{color:#fff} @media print{.x{display:\6eone}}`,
    String.raw`.x{color:#fff} @media print{.x{color:#000 !import\61nt}}`,
    String.raw`.bar-fill{background:#000;print-color-adjust:exac\74}`,
    String.raw`.x{color:#fff} @media print{.x{col\6fr:#000}}`,
  ]);
  // color-scheme: escaped dark pin ko todta hai, escaped
  // light asal pin hai, escaped :root bhi ginna jaata hai.
  const cs = (css) => {
    const state = newState(null);
    parseStylesheet(css, BASE_CTX, state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(cs(String.raw`:root{color-scheme:light dar\6b}`).length >= 1);
  assert.ok(cs(String.raw`:root{color-scheme:light \64 ark}`).length >= 1);
  assert.ok(cs(String.raw`:\72oot{color-scheme:dark !important} :root{color-scheme:light}`).length >= 1);
  assert.deepEqual(cs(String.raw`:root{color-scheme:\6cight}`), []);
});

test('Wave 40 escaped selector/class', () => {
  check([
    // Class "x:hover" :hover pseudo nahi hai — safed
    // kagaz par chhapta hai (purana guard PASS deta tha).
    String.raw`.x\:hover{color:#fff}`,
    String.raw`.\78\:hover{color:#fff}`,
    // Escaped class/id/element ka safed rang bhi rang hai.
    String.raw`.\78{color:#fff}`,
    String.raw`#\69 d{color:#fff}`,
    String.raw`\62ody{color:#fff}`,
    String.raw`[class="\78"]{color:#fff}`,
    // Escaped comma/brace class ka hissa hai, selector
    // soochi/block nahi kholta.
    String.raw`.x\,y{color:#fff}`,
    String.raw`.x\{y{color:#fff}`,
    String.raw`.a\ b{color:#fff}`,
  ], [
    // Escaped aur plain ek hi selector hain — shield
    // dono disha mein milta hai.
    String.raw`.\78{color:#fff} @media print{.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print{.\78{color:#000}}`,
    String.raw`.x\:hover{color:#fff} @media print{.x\:hover{color:#000}}`,
    String.raw`.x\,y{color:#fff} @media print{.x\,y{color:#000}}`,
    String.raw`#\69 d{color:#fff} @media print{#id{color:#000}}`,
    String.raw`body{color:#fff} @media print{\62ody{color:#000}}`,
    String.raw`.\61 bc{color:#fff} @media print{.abc{color:#000}}`,
    // Asal :hover/::selection escaped ho tab bhi print
    // mein nahi dikhta.
    String.raw`.\78:hover{color:#fff}`,
    String.raw`.x:hov\65r{color:#fff}`,
    String.raw`.x::selectio\6e{color:#fff}`,
  ]);
});

test('Wave 40 hex escape kinare: bina space terminator', () => {
  check([
    // Terminator space kha jaata hai, ident aage judta hai.
    String.raw`.\61 bc{color:#fff}`,
    String.raw`.x{color:\77 hite}`,
    // CRLF ek hi terminator hai.
    '.x{\\63\r\nolor:#fff}',
    '.x{\\63\tolor:#fff}',
  ], [
    // Hex lalach: \62a ek codepoint hai (a hex ank hai),
    // isliye \62ackground background nahi hai aur
    // \74ext text nahi hai — browser bhi inhe nahi
    // maanta, guard bhi nahi maanta.
    String.raw`.x{\62ackground:#000}`,
    String.raw`.x{background-clip:\74ext;color:#000}`,
    String.raw`.\61bc{color:#000}`,
    // \66ff ek hi codepoint hai, fff rang nahi.
    String.raw`.x{color:\66ff}`,
    // Galat escape: newline ke baad wala, null aur
    // surrogate wala property naam color nahi banta.
    '.x{col\\\nor:#fff}',
    String.raw`.x{col\0or:#fff}`,
    String.raw`.x{col\d800or:#fff}`,
    // Do space: pehla terminator, dusra ident khatm —
    // "c olor" galat declaration hai, rang nahi chhapta.
    String.raw`.x{\63  olor:#fff}`,
  ]);
});

test('Wave 40 escaped @media/@print aur at-rule shabd', () => {
  check([
    String.raw`@medi\61  print{.x{color:#fff}}`,
    String.raw`@media \70rint{.x{color:#fff}}`,
    String.raw`@media only \70rint{.x{color:#fff}}`,
    String.raw`@media \6eot screen{.x{color:#fff}}`,
    String.raw`@media pr\69nt{.x{color:#fff}}`,
    // Shart wala override escaped dark ke saath bhi
    // shield nahi hai.
    String.raw`.x{color:#fff} @media print and (prefers-color-scheme:dar\6b){.x{color:#000}}`,
    String.raw`@suppor\74s (display:grid){.x{color:#fff}}`,
    String.raw`@keyfram\65s k{from{color:#fff}}`,
    String.raw`@keyframe\73  k{from{color:#fff}}`,
    String.raw`@pag\65{color:#fff}`,
    // @property naam aur initial-value escaped.
    String.raw`@property --\69nk{syntax:"<color>";inherits:false;initial-value:#fff} .x{color:var(--ink)}`,
    String.raw`@propert\79  --ink{syntax:"<color>";inherits:false;initial-value:#fff} .x{color:var(--ink)}`,
    String.raw`@property --ink{syntax:"<color>";inherits:false;initial-valu\65:#fff} .x{color:var(--ink)}`,
  ], [
    // Escaped screen kagaz par nahi lagta.
    String.raw`@media scree\6e{.x{color:#fff}}`,
    // Pakki feature escaped naam/unit ke saath bhi
    // pakki hai — shield banta hai.
    String.raw`.x{color:#fff} @media print and (max-widt\68:2000px){.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print and (max-width:2000p\78){.x{color:#000}}`,
    String.raw`@media pr\69nt{.x{color:#000}} .x{color:#000}`,
  ]);
});

test('Wave 40 comment ke andar chhupa escape', () => {
  check([
    // Comment separator hai: @media print asal hai.
    String.raw`@media/**/print{.x{color:#fff}}`,
    String.raw`@medi\61/**/print{.x{color:#fff}}`,
    String.raw`.x{color/**/: #fff}`,
    String.raw`/* } */ .x{color:#fff}`,
    // Comment ke andar ka escape comment khatm nahi
    // karta; pehla */ hi khatm karta hai.
    String.raw`/* \2a/ */ .x{color:#fff}`,
    // Nakli shield: comment ident jod nahi sakta.
    String.raw`.x{color:#fff} @media print{.x{color:\62/**/lack}}`,
    String.raw`.x{color:#fff} @media print{.x{color:bl/**/ack}}`,
    String.raw`.x{color:#fff} /* @media print{.x{color:#000}}`,
    // ! ke baad comment chalti hai, important ke beech
    // comment nahi — nakli important shield nahi hai.
    String.raw`.x{color:#fff !/**/important} @media print{.x{color:#000}}`,
  ], [
    // Comment mein chhupa rang nahi chhapta.
    String.raw`/* .x{color:#fff} */ .y{color:#000}`,
    String.raw`.x{color:#000} /* unterminated .x{color:#fff}`,
    // col/**/or do ident hain — galat declaration,
    // browser bhi phenkta hai.
    String.raw`.x{col/**/or:#fff}`,
    String.raw`.x{color:#fff} @media/*c*/print{.x{color:#000}}`,
  ]);
});

test('Wave 40 string ke andar escape', () => {
  check([
    // String ke andar ka } ya /* rule khatm nahi karta;
    // baad wala safed rang jaancha jaata hai.
    String.raw`.x{content:"\"}";color:#fff}`,
    String.raw`.x{content:"\22}";color:#fff}`,
    String.raw`.x{content:'\27}';color:#fff}`,
    String.raw`.x{content:"/*";color:#fff}`,
    String.raw`.x{content:"}";color:#fff}`,
    // Line-continuation ke baad bhi string chalti hai.
    '.x{content:"abc\\\ndef";color:#fff}',
  ], [
    // String ke andar ka escaped shabd rang nahi hai.
    String.raw`.x{content:"\77hite";color:#000}`,
    String.raw`.x{content:"\3b}";color:#000}`,
  ]);
});

test('Wave 40 inline style, presentation attribute, @import href', () => {
  const inlineBad = [
    String.raw`<p style="color:wh\69te">x</p>`,
    String.raw`<p style="color:\77\68\69\74\65">x</p>`,
    String.raw`<p style="col\6fr:#fff">x</p>`,
    String.raw`<p style="background-clip:te\78t;color:#000">x</p>`,
    String.raw`<svg><text fill="wh\69te">x</text></svg>`,
  ];
  for (const html of inlineBad) {
    assert.ok(inlineStyleViolations(html, []).length >= 1, html);
  }
  const inlineGood = [
    String.raw`<p style="color:\62lack">x</p>`,
    // Escaped display:none asal mein chhupata hai.
    String.raw`<p style="color:#fff;display:\6eone">x</p>`,
  ];
  for (const html of inlineGood) {
    assert.deepEqual(inlineStyleViolations(html, []), [], html);
  }

  const dir = mkdtempSync(`${tmpdir()}/kheluma-escaped-import-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    writeFileSync(`${dir}/w.css`, '.x{color:#fff}');
    writeFileSync(`${dir}/p.css`, '@media print{.x{color:#000 !important}}');
    const run = (head) => {
      writeFileSync(
        `${dir}/page.html`,
        `<!doctype html><html><head>${head}</head><body><p class="x">hi</p></body></html>`
      );
      const got = pageCss({ hidden: {}, file: 'page.html' }, base);
      return {
        missing: got.missingStylesheets,
        violations: [
          ...got.unresolvedImports,
          ...findViolationsFromRules(got.rules, {}),
        ],
      };
    };
    // Escaped href asal file hai — imported safed pakda
    // jaata hai (purana guard missing dekar chhod deta tha).
    for (const head of [
      String.raw`<style>@import "w\.css";</style>`,
      String.raw`<style>@import "w\2e css";</style>`,
      String.raw`<style>@import "\77.css";</style>`,
      String.raw`<style>@import url(w\.css);</style>`,
      String.raw`<style>@import \75rl("w.css");</style>`,
      String.raw`<style>@\69mport "w.css";</style>`,
    ]) {
      const got = run(head);
      assert.deepEqual(got.missing, [], head);
      assert.ok(got.violations.length >= 1, head);
    }
    // Escaped href wala asal print shield bhi milta hai.
    const shield = run(String.raw`<style>@import "p\.css"; .x{color:#fff}</style>`);
    assert.deepEqual(shield.missing, []);
    assert.deepEqual(shield.violations, []);
    // "w\2ecss" w.css nahi hai (\2ec ek codepoint hai) —
    // file nahi milti, fail-closed missing rehta hai.
    const notW = run(String.raw`<style>@import "w\2ecss";</style>`);
    assert.ok(notW.missing.length >= 1, 'w\\2ecss missing fail-closed');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 40 mutation: saaf synthetic page mein escaped leak daalo to guard fail', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-escaped-mutation-`);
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
      String.raw`.x{color:\77\68\69\74\65}`,
      String.raw`.x\:hover{color:#fff}`,
      String.raw`@media print{.x{color:#000 !important}} .x{color:#fff !import\61nt}`,
      String.raw`.x{background-clip:te\78t;color:#000}`,
      String.raw`.x{color:var(--nope,#\66\66\66)}`,
    ];
    for (const leak of leaks) {
      assert.ok(page(leak).length >= 1, `leak pakda: ${leak}`);
      assert.deepEqual(page('.x{color:#000}'), [], 'restore ke baad phir pass');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 40 asal pages: guard unresolved nahi deta', () => {
  // Asal pages ke CSS mein escape hai hi nahi (isiliye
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
