// Wave 35 Task 238: print contrast guard — SAB HTML pages.
// Wave 36 Task 243: pages + linked CSS auto-discovery.
// Wave 37 Task 248: CSS kinare (edge cases) — asal parser.
// Wave 38 Task 253: print cascade kinare — shart wala
// override, @layer, dark-var, na-lagne wali stylesheet;
// guard core test/print-guard-core.mjs mein hai, cascade
// synthetic test/print-cascade-wave38.test.mjs mein.
//
// Wave 37 mein jaancha gaya ki purana regex guard kin raaston
// se dhokha kha sakta tha, aur har chhed synthetic case se
// saabit karke band kiya gaya (neeche ke synthetic tests):
//   - @media (prefers-color-scheme: dark) / all / only print /
//     screen,print / not screen / @supports ke andar ke rang
//     purana guard dekhta hi nahi tha (dark-mode rang print
//     mein leak ho sakta tha).
//   - Named/rgb/hsl/alpha-hex rang, Bade-akshar property
//     (COLOR:), transparent text, -webkit-text-fill-color,
//     opacity se faded text — sab adrishya the.
//   - CSS variable: --ink2 (ank wala naam), print mein var
//     ki nayi paribhasha, scoped var shadow, bina-paribhasha
//     var — sab nikal jaate the.
//   - Screen !important print override ko hara deta hai, aur
//     print block ke BAAD wala screen rule bhi — purana guard
//     sirf override ki maujoodgi dekhta tha, cascade nahi.
//   - Inline style single-quote/unquoted/entity/named/var
//     roop mein adrishya tha.
//   - @import comment-trick (@import/*c*/"x.css") aur bina
//     semicolon wala @import fail-closed jaanch se nikal
//     jaata tha; local @import ab asal mein resolve hokar
//     jaancha jaata hai, bahari ab bhi fail-closed hai.
//   - Nested rules (& / andar wala selector) aur string ke
//     andar "}" purane regex ko tod dete the.
//   - background-color override gradient background-image ko
//     nahi hatata — ab dono family alag jaanchi jaati hain.
// Asal page par mila ek leak: button:disabled opacity .45
// index/verify print mein faded chhapta (styles.css print
// mein opacity:1 joda gaya); tracker/backup mein woh button
// print-hidden container mein hai (allowlist mein joda).
// color-scheme: light ab har page par pinned hai (styles.css,
// pilot-pack, scorecard-tally mein joda; baaki par tha).
//
// Mapdand Wave 34/35 wala hi hai: text >= 7:1, border/lakeer
// >= 4.5:1, background sirf safed (ek apvaad: .bar-fill kaala
// + print-color-adjust exact, kyunki ginti/status shabd mein
// bhi likhi hai). Background graphics band hon to safed text
// safed kagaz par gayab hota hai — isiliye text ka rang
// background se alag, safed kagaz ke saapeksh naapa jaata hai.
//
// Ye SIM hai, asal print nahi: toner, kagaz, printer-PC ki
// Hindi font aur ek-page fit kagaz par hi sach honge — asal
// print abhi UNTESTED hai, note
// docs/PRINT-GUARD-CSS-WAVE37.md mein hai. Users 0,
// revenue ₹0. Guard PASS hone se print PASS nahi hota.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  BASE_CTX, PAGES, OVERRIDE_BY_FILE, read, contrastVsWhite,
  discoverHtmlFiles, parseStylesheet, newState,
  findViolations, findViolationsInCss, findViolationsFromRules,
  inlineStyleViolations, colorSchemeViolations, pageCss,
  isSureHidden,
} from './print-guard-core.mjs';

// ---------- Synthetic jaanch: guard khud sahi hai? ----------
test('guard sach mein kam contrast pakadta hai (synthetic fail/pass)', () => {
  assert.ok(contrastVsWhite('#cfd8cf') < 2, 'halki lakeer ~1.5:1');
  assert.ok(contrastVsWhite('#2e9e5b') < 4.5, 'hari border ~3.4:1');
  assert.ok(contrastVsWhite('#1c6b3c') < 7, 'hari heading ~6.5:1 text mapdand se neeche');
  assert.ok(contrastVsWhite('#555') >= 4.5 && contrastVsWhite('#000') >= 7);
  // Bina override: safed-on-rang text + halki border = ullanghan.
  const bad = findViolations(
    '.x { color: #fff; background: #2e9e5b; border: 2px solid #cfd8cf; }',
    ''
  );
  assert.equal(bad.length, 3, bad.join(' | ')); // text + background + border
  // Compliant print override ke saath saaf.
  const good = findViolations(
    '.x { color: #fff; background: #2e9e5b; border: 2px solid #cfd8cf; }',
    '.x { color: #000; background: #fff; border-color: #555; }'
  );
  assert.deepEqual(good, []);
  // Halka override bhi fail — override hona hi kaafi nahi.
  const weak = findViolations(
    '.x { border: 2px solid #cfd8cf; }',
    '.x { border-color: #8aa892; }'
  );
  assert.ok(weak.length >= 1, weak.join(' | '));
});

test('Wave 37 kinare: media query leak (dark/all/only-print/supports)', () => {
  const leakCases = [
    // Dark-mode rang print mein leak (prefers-color-scheme
    // print par bhi dark ho sakta hai).
    'body{color:#111;background:#fff} @media (prefers-color-scheme: dark){body{color:#eee;background:#111}} @media print{body{color:#000}}',
    '@media only print{.x{color:#ffffff}}',
    '@media screen, print{.x{color:#ffffff;background:#2e9e5b}}',
    '@media all{.x{color:#ffffff}}',
    '@media not screen{.x{color:#ffffff}}',
    '@supports (display:grid){.x{color:#ffffff}}',
    '@supports (display:grid){@media print{.x{color:#ffffff}}}',
    '@layer base{.x{color:#ffffff}}',
    '@media (max-width:2000px){.x{color:#ffffff}}',
    '@media (min-width:100px){.x{color:#ffffff}}',
    '@media (forced-colors: active){.x{color:CanvasText;background:Canvas}}',
  ];
  for (const css of leakCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const safeCases = [
    '@media screen{.x{color:#ffffff;background:#2e9e5b}}',
    '@media (max-width:640px){.x{color:#ffffff}}', // A4 chaudaai par nahi lagta
    '@media (hover:hover){.x{color:#ffffff}}',
    '@media (orientation:landscape){.x{color:#ffffff}}',
    '@media not print{.x{color:#ffffff}}',
    // Dark leak par print override ho to saaf.
    '@media (prefers-color-scheme: dark){body{color:#eee;background:#111}} @media print{body{color:#000;background:#fff}}',
    // only print override bhi override hai.
    '.x{color:#ffffff} @media only print{.x{color:#000}}',
  ];
  for (const css of safeCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: rang ke roop (named/rgb/hsl/alpha/uppercase)', () => {
  const badCases = [
    '.x{color:white;background:green;border:1px solid lightgrey}',
    '.x{color:rgb(255,255,255)}',
    '.x{color:rgb(255 255 255 / 1)}',
    '.x{color:hsl(0 0% 100%)}',
    '.x{color:#00000040}', // alpha wala kaala = halka grey
    '.x{background:#2e9e5bff}',
    '.x{color:rgba(0,0,0,.25)}',
    '.x{COLOR:#ffffff;BACKGROUND:#2e9e5b}',
    '.x{color:transparent}',
    '.x{color:#000;-webkit-text-fill-color:#ffffff}',
    '.x{color:oklch(1 0 0)}', // guard naap nahi sakta — fail-closed
    '.x{color:light-dark(#000,#fff)}',
    '.x{color:#12345}', // galat hex
    '.x{opacity:.2;color:#000}',
    '.x{background:linear-gradient(#111,#111);color:#fff}',
    '.x{background-clip:text;color:transparent}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    '.x{color:rgb(0,0,0);background:white;border:1px solid dimgray}',
    '.x{color:hsl(0 0% 0%)}',
    '.x{color:#000;background:transparent}',
    '.x{opacity:.85;color:#000}',
    // background-color override gradient ko NAHI hatata:
    // ye fail hona chahiye, neeche alag se jaancha hai.
    '.x{background:linear-gradient(#fff,#fff);color:#000}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
  assert.ok(
    findViolationsInCss(
      '.x{color:#fff;background:linear-gradient(#111,#111)} @media print{.x{color:#000;background-color:#fff}}'
    ).length >= 1,
    'background-color override gradient image nahi hatata'
  );
  assert.deepEqual(
    findViolationsInCss(
      '.x{color:#fff;background:linear-gradient(#111,#111)} @media print{.x{color:#000;background:#fff}}'
    ),
    [],
    'background shorthand override dono family dhakta hai'
  );
});

test('Wave 37 kinare: CSS variable (print redef/scoped/fallback)', () => {
  const badCases = [
    ':root{--ink2:#ffffff} .x{color:var(--ink2)}', // ank wala naam
    ':root{--ink:#111111} body{color:var(--ink)} @media print{:root{--ink:#ffffff}}',
    '.card{--ink:#ffffff} :root{--ink:#111111} .card{color:var(--ink)}', // scoped shadow
    '.x{color:var(--missing)}', // bina paribhasha
    '.x{color:var(--missing,#ffffff)}', // fallback halka
    ':root{--a:var(--b);--b:#ffffff} .x{color:var(--a)}', // chain
    '@property --ink { syntax:"<color>"; inherits:false; initial-value:#ffffff; } .x{color:var(--ink)}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    ':root{--ink:#111111} .x{color:var(--ink,#ffffff)}', // fallback istemal nahi hota
    ':root{--ink:#ffffff} .x{color:#fff} @media print{.x{color:var(--ink2,#000)}}',
    'body.cb-safe{--ink:#0072b2} body.cb-safe button{border-color:var(--ink)} @media print{body.cb-safe button{border-color:#555}}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: cascade (!important/order/hidden)', () => {
  const badCases = [
    // Screen !important print override ko harata hai.
    '.x{color:#ffffff !important} @media print{.x{color:#000}}',
    // Print block ke BAAD wala screen rule jeet-ta hai.
    '@media print{.x{color:#000}} .x{color:#ffffff}',
    // Chhupana bhi cascade se: display:block !important
    // print display:none ko harata hai — rang dikhega.
    '.x{color:#ffffff;display:block !important} @media print{.x{display:none}}',
    // Opacity print mein bhi faded (override nahi).
    'button:disabled{opacity:.45}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    '.x{color:#ffffff !important} @media print{.x{color:#000 !important}}',
    '.x{color:#ffffff} .x{color:#000}', // baad wala compliant jeet-ta hai
    '.x{color:#ffffff} @media print{.x{display:none}}', // sach mein chhupa
    '.x{color:#ffffff;display:none}', // screen+print dono chhupa
    'button:disabled{opacity:.45} @media print{button:disabled{opacity:1}}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: nested rule + string ke andar brace', () => {
  assert.ok(
    findViolationsInCss('.card{color:#111;.title{color:#ffffff;background:#2e9e5b}}').length >= 1,
    'nested screen rule'
  );
  assert.ok(
    findViolationsInCss('.card{&.title{color:#ffffff}}').length >= 1,
    '& nested rule'
  );
  assert.deepEqual(
    findViolationsInCss('.wrap{.x{color:#ffffff}} @media print{.wrap{.x{color:#000}}}'),
    [],
    'nested print override wahi descendant selector'
  );
  assert.deepEqual(
    findViolationsInCss('.x{color:#ffffff; @media print{color:#000}}'),
    [],
    'rule ke andar @media print'
  );
  assert.ok(
    findViolationsInCss('.x{color:#ffffff} @media print{.wrap{.x{color:#000}}}').length >= 1,
    '.wrap .x override akele .x ko nahi dhakta (fail-closed)'
  );
  assert.ok(
    findViolationsInCss('.x{content:"}";color:#ffffff}').length >= 1,
    'string ke andar } ke baad wala rang bhi dikhta hai'
  );
});

test('Wave 37 kinare: inline style ke saare roop', () => {
  const badHtml = [
    "<p style='color:#ffffff'>x</p>",
    '<p style=color:#ffffff>x</p>',
    '<p style="color:white">x</p>',
    '<p style="color:var(--ink)">x</p>',
    '<p style="color&#58;#ffffff">x</p>',
    '<p style="opacity:.2">x</p>',
    '<p style="background:#2e9e5b;color:#fff">x</p>',
    '<svg><text fill="#ffffff">x</text></svg>',
    '<body bgcolor="#2e9e5b">x</body>',
  ];
  for (const html of badHtml) {
    assert.ok(inlineStyleViolations(html).length >= 1, html);
  }
  const goodHtml = [
    '<p style="color:#000;background:#fff">x</p>',
    '<p style="display:none;color:#ffffff">x</p>',
    '<svg><rect fill="#ffffff"/><rect fill="#000000"/></svg>',
  ];
  for (const html of goodHtml) {
    assert.deepEqual(inlineStyleViolations(html), [], html);
  }
});

test('Wave 37 kinare: color-scheme light pinned', () => {
  const stateOf = (css) => {
    const state = newState(null);
    parseStylesheet(css, BASE_CTX, state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(stateOf('body{color:#000}').length >= 1, 'pinned nahi');
  assert.ok(stateOf(':root{color-scheme:dark}').length >= 1, 'dark');
  assert.ok(stateOf(':root{color-scheme:light dark}').length >= 1, 'light dark');
  assert.deepEqual(stateOf(':root{color-scheme:light}'), []);
  assert.deepEqual(stateOf(':root{color-scheme:only light}'), []);
});

test('auto-discovery: repo ki har HTML page (subfolder samet) guard ke andar hai', () => {
  const onDisk = discoverHtmlFiles();
  assert.deepEqual(PAGES.map((p) => p.file), onDisk);
  assert.ok(onDisk.length >= 13, `kam se kam 13 pages, mile ${onDisk.length}`);
  for (const file of OVERRIDE_BY_FILE.keys()) {
    assert.ok(onDisk.includes(file), `override wali page disk par hai: ${file}`);
  }
});

test('auto-discovery: nayi page bina print CSS ke apne aap fail hoti hai (synthetic)', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-print-guard-`);
  try {
    mkdirSync(`${dir}/sub`);
    mkdirSync(`${dir}/node_modules`);
    const badPage =
      '<!doctype html><html><head><style>' +
      'body { color: #8aa892; background: #2e9e5b; }' +
      '</style></head><body>nayi page, print CSS nahi</body></html>';
    writeFileSync(`${dir}/nayi-page.html`, badPage);
    writeFileSync(`${dir}/sub/andheri-page.html`, badPage);
    writeFileSync(`${dir}/node_modules/bahari.html`, badPage);
    const base = pathToFileURL(`${dir}/`);
    assert.deepEqual(discoverHtmlFiles(base), [
      'nayi-page.html',
      'sub/andheri-page.html',
    ]);
    for (const file of discoverHtmlFiles(base)) {
      const page = { hidden: {}, file };
      const got = pageCss(page, base);
      assert.equal(got.hasPrintRules, false, `${file}: print rule nahi hai`);
      assert.equal(got.pageRules.length, 0, `${file}: @page nahi hai`);
      assert.ok(
        findViolationsFromRules(got.rules, page.hidden).length >= 2,
        `${file}: bina override rang ullanghan pakde gaye`
      );
      assert.ok(colorSchemeViolations(got.rules).length >= 1, `${file}: color-scheme pinned nahi`);
    }
    // Wahi page sahi print CSS ke saath saaf nikalti hai.
    writeFileSync(
      `${dir}/nayi-page.html`,
      '<!doctype html><html><head><style>' +
        ':root { color-scheme: light; }' +
        'body { color: #8aa892; background: #2e9e5b; }' +
        '@page { size: A4; margin: 12mm; }' +
        '@media print { body { color: #000; background: #fff; } }' +
        '</style></head><body>nayi page, print CSS ke saath</body></html>'
    );
    const good = pageCss({ hidden: {}, file: 'nayi-page.html' }, base);
    assert.ok(good.hasPrintRules, 'print rule mila');
    assert.ok(good.pageRules.some((b) => /size:\s*A4/.test(b.body)), '@page A4 mila');
    assert.deepEqual(findViolationsFromRules(good.rules, {}), []);
    assert.deepEqual(colorSchemeViolations(good.rules), []);
    // Linked local stylesheet bhi apne aap padhi jaati hai,
    // bahari CSS fail-closed soochi mein aati hai.
    writeFileSync(`${dir}/sub/print.css`, '@media print { body { color: #000; } }');
    writeFileSync(
      `${dir}/sub/andheri-page.html`,
      '<!doctype html><html><head>' +
        '<link rel="stylesheet" href="print.css">' +
        '<link rel="stylesheet" href="https://example.invalid/x.css">' +
        '</head><body>linked CSS wali page</body></html>'
    );
    const linked = pageCss({ hidden: {}, file: 'sub/andheri-page.html' }, base);
    assert.match(linked.print, /color: #000/, 'linked print CSS padhi gayi');
    assert.deepEqual(linked.externalStylesheets, ['https://example.invalid/x.css']);
    assert.deepEqual(linked.missingStylesheets, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 37 kinare: @import resolution (linked CSS ke andar bhi)', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-print-import-`);
  try {
    mkdirSync(`${dir}/css`);
    const base = pathToFileURL(`${dir}/`);
    const pageWith = (head) => {
      writeFileSync(
        `${dir}/page.html`,
        `<!doctype html><html><head>${head}</head><body>x</body></html>`
      );
      return pageCss({ hidden: {}, file: 'page.html' }, base);
    };
    // Linked CSS ke andar local @import: print rang jaancha
    // jaata hai (achha ho to pass, bura ho to ullanghan).
    // Imported print rule order mein pehle aata hai, isliye
    // use !important chahiye warna baad wala base rule
    // cascade jeet jaata hai (guard ye bhi pakadta hai).
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #000 !important; background: #fff !important; } }');
    writeFileSync(`${dir}/css/main.css`,
      '@import "print.css"; :root{color-scheme:light} body{color:#8aa892;background:#2e9e5b}');
    let got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(got.unresolvedImports, []);
    assert.deepEqual(got.externalStylesheets, []);
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'imported print override kaam karta hai');
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #ffffff; } }');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(findViolationsFromRules(got.rules, {}).length >= 1, 'imported bura print rang pakda gaya');
    // @import media query: print-only import override hai,
    // screen-only import kagaz par nahi lagta.
    writeFileSync(`${dir}/css/print.css`, 'body { color: #000 !important; background: #fff !important; }');
    writeFileSync(`${dir}/css/main.css`,
      '@import "print.css" print; body{color:#8aa892;background:#2e9e5b}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'print-media import');
    // Bahari @import: comment-trick aur bina-semicolon bhi
    // fail-closed (purana guard dono se dhokha khata tha).
    for (const css of [
      '@import "https://example.invalid/x.css"; body{color:#000}',
      '@import/*c*/"https://example.invalid/x.css"; body{color:#000}',
      '@import "https://example.invalid/x.css"',
      '@import url(https://example.invalid/x.css); body{color:#000}',
    ]) {
      writeFileSync(`${dir}/css/main.css`, css);
      got = pageWith('<link rel="stylesheet" href="css/main.css">');
      assert.ok(got.externalStylesheets.length >= 1, css);
    }
    // Der se @import (browser ignore karta hai) aur cycle:
    // fail-closed, chupchaap pass nahi.
    writeFileSync(`${dir}/css/main.css`,
      'body{color:#000} @import "print.css";');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(got.unresolvedImports.length >= 1, 'der se @import');
    writeFileSync(`${dir}/css/main.css`, '@import "main.css"; body{color:#000}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(got.unresolvedImports.length >= 1, '@import cycle');
    // Gayab imported file bhi fail-closed.
    writeFileSync(`${dir}/css/main.css`, '@import "nahi-hai.css"; body{color:#000}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(got.missingStylesheets, ['nahi-hai.css']);
    // Inline <style> ke andar local @import bhi resolve hota hai.
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #000 !important; background: #fff !important; } }');
    got = pageWith('<style>@import "css/print.css"; body{color:#8aa892;background:#2e9e5b}</style>');
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'inline style @import');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const page of PAGES) {
  const got = pageCss(page);
  const { html, print, screen, pageRules } = got;

  test(`${page.file}: print-effective contrast mapdand paar (text 7:1, lakeer 4.5:1, bg safed)`, () => {
    assert.ok(got.hasPrintRules, '@media print rule hai');
    assert.deepEqual(
      got.externalStylesheets, [],
      'bahari stylesheet guard jaanch nahi sakta — local CSS rakho'
    );
    assert.deepEqual(got.missingStylesheets, [], 'linked/imported stylesheet disk par hai');
    assert.deepEqual(got.unresolvedImports, [], '@import resolve hona chahiye');
    assert.deepEqual(findViolationsFromRules(got.rules, page.hidden), []);
    assert.deepEqual(inlineStyleViolations(html, got.rules), []);
    assert.deepEqual(colorSchemeViolations(got.rules), []);
  });

  test(`${page.file}: hidden allowlist sach hai (container print mein chhupa hai)`, () => {
    for (const [sel, container] of Object.entries(page.hidden)) {
      // Wave 38: container pakka chhupa hona chahiye —
      // shart wala (dark-only) display:none kaafi nahi.
      if (container === '.no-print') {
        assert.match(html, /class="[^"]*no-print/, `${sel} ka container no-print hai`);
      }
      assert.ok(
        isSureHidden(got.rules, container),
        `${sel} ka container ${container} print mein pakka chhupa`
      );
    }
  });

  test(`${page.file}: @page hai, print chaudaai page se bahar nahi (overflow guard)`, () => {
    const inPrint = /@page \{[^}]*size:\s*A4/.test(print);
    const outside = pageRules.some((b) => /size:\s*A4/.test(b.body));
    assert.ok(inPrint || outside, '@page A4 pinned');
    for (const m of print.matchAll(/(?:^|[;{]\s*)width:\s*([\d.]+)mm/g)) {
      assert.ok(Number(m[1]) <= 190, `print width ${m[1]}mm A4 ke andar`);
    }
    if (html.includes('<table')) {
      assert.match(
        print,
        /overflow-wrap: break-word|table-layout: fixed/,
        'table overflow guard print mein hai'
      );
    }
    if (html.includes('<pre')) {
      assert.match(print, /pre \{[^}]*white-space: pre-wrap/, 'pre print mein lapet-ta hai');
    }
  });

  const hasTicks = page.ticks ?? ((html.match(/☐/g) || []).length >= 10);
  if (hasTicks) {
    test(`${page.file}: tick-box pen ke layak (16pt pinned)`, () => {
      const m = print.match(/\.tick \{[^}]*font-size:\s*([\d.]+)pt/);
      assert.ok(m && Number(m[1]) >= 15, `tick font-size ${m?.[1]}pt >= 15pt`);
      assert.ok((html.match(/☐/g) || []).length >= 10, 'tick-box maujood hain');
    });
  }

  const checkboxSel =
    page.checkbox ?? (html.includes('type="checkbox"') ? 'input[type="checkbox"]' : null);
  if (checkboxSel) {
    test(`${page.file}: checkbox print mein kaali border, pen ke layak size`, () => {
      const esc = checkboxSel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = print.match(new RegExp(`${esc} \\{([^}]*)\\}`));
      assert.ok(m, 'print checkbox rule hai');
      assert.match(m[1], /border:[^;]*#000/, 'checkbox border kaali');
      assert.match(m[1], /background: #fff/, 'checkbox background safed');
      const mm = m[1].match(/width:\s*([\d.]+)mm/);
      if (mm) {
        assert.ok(Number(mm[1]) >= 4, `checkbox ${mm[1]}mm >= 4mm`);
      } else {
        const em = screen.match(new RegExp(`${esc} \\{[^}]*width:\\s*([\\d.]+)em`));
        const bodyPt = print.match(/body \{[^}]*font-size:\s*([\d.]+)pt/);
        assert.ok(em && bodyPt, 'checkbox em size + print body pt pinned');
        const sizeMm = Number(em[1]) * Number(bodyPt[1]) * (25.4 / 72);
        assert.ok(sizeMm >= 4, `checkbox andaza ${sizeMm.toFixed(2)}mm >= 4mm`);
      }
    });
  }
}

test('index/verify (styles.css): app print mein touch/skip/overlay chhupe, QR chhapta hai', () => {
  const { print } = pageCss(PAGES.find((p) => p.file === 'index.html'));
  assert.match(print, /\.skip-link, #touch, #loading-skeleton, #share-qr-overlay \{[^}]*display: none/);
  assert.doesNotMatch(print, /#share-qr \{[^}]*display: none/, 'QR print se chhupa nahi');
  assert.match(print, /header, main, footer \{[^}]*max-width: none/, 'column page chaudaai par');
});

test('sach board: guard doc UNTESTED + users 0 + revenue ₹0 kehta hai', () => {
  for (const path of [
    'docs/PRINT-CONTRAST-GUARD-WAVE35.md',
    'docs/PRINT-GUARD-NEW-PAGE-WAVE36.md',
    'docs/PRINT-GUARD-CSS-WAVE37.md',
    'docs/PRINT-CASCADE-WAVE38.md',
  ]) {
    const doc = read(path);
    assert.match(doc, /UNTESTED/, path);
    assert.match(doc, /users 0/, path);
    assert.match(doc, /revenue ₹0/, path);
    assert.doesNotMatch(doc, /users [1-9]/i, path);
  }
});
