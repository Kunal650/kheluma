// Wave 41 Task 268: print escape/encoding kinare aur.
//
// Wave 37-40 guard value/selector/layer/media escape
// decode karta tha, par ye kinare bache the — har chhed
// pehle synthetic case se saabit kiya gaya (purana guard
// PASS, kagaz par safed/adrishya chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Punctuation escape nakli shield tha: \!important
//     important nahi hai, \#000 hash rang nahi hai,
//     rgb\(0,0,0) function nahi hai, rgb(0\,0\,0) aur
//     opacity:100\% galat hain — browser declaration
//     phenk deta hai, guard decode karke kaala shield
//     maan leta tha. Ank escape bhi: opacity:\31 aur
//     rgb(\30,0,0) mein ank ident hai, number nahi.
//   - Media feature mein wahi: (max-width\:2000px) aur
//     (max-width:\32 000px) galat query hain. Aur HTML
//     media attribute mein CSS escape hota hi nahi —
//     media="pr\69nt" print nahi hai, guard shield
//     maan leta tha.
//   - HTML entity: style="color&#X3A;white" (bada X)
//     guard nahi padhta tha; ulta media="&#112rint"
//     bina-semicolon attribute mein decode nahi hota,
//     guard use print shield maan leta tha.
//   - Bad-string: bina-escape newline string khatm kar
//     deta hai, uske baad wala /* shield ko comment mein
//     ghula deta hai — purana scanner agle quote tak
//     string maan kar shield bacha leta tha.
//   - CSS whitespace sirf tab/LF/FF/CR/space hai: VT,
//     NBSP aadi JS trim mein aate hain par CSS mein
//     ident/delim hain — color:\v#000, @media\vprint,
//     !\u00a0important, color-scheme:light junk nakli
//     shield/pin the.
//   - textarea/title/xmp/plaintext, bogus comment
//     (<!- ...>, <?...>) aur script double-escape ke
//     andar ka <style> browser nahi lagata — nakli
//     shield tha.
//   - Encoding: BOM wala UTF-16 page/CSS, @charset aur
//     meta charset — guard utf8 padh kar kuch nahi
//     dekhta tha.
//   - @font-face src/unicode-range (khaali glyph font),
//     @font-palette-values override-colors safed,
//     filter:invert(1)/brightness/contrast/blur aur
//     mix-blend-mode:difference — rang kaala hote hue
//     bhi kagaz khaali/safed chhapta tha.
//
// Asal pages mein inmein se kuch nahi hai (grep/file se
// jaancha) — koi asal leak nahi mila, koi page CSS nahi
// badla. Sach: asal print abhi UNTESTED hai, users 0,
// revenue ₹0, pilot gate 0/10. Ye CSS-level sim hai,
// kagaz ka saboot nahi. Detail:
// docs/PRINT-ESCAPE-WAVE41.md.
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
// Synthetic page chalao (temp folder mein asal file).
const withPage = (fn) => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-escape41-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    const run = (html, files = {}) => {
      writeFileSync(`${dir}/page.html`, html);
      for (const [name, content] of Object.entries(files)) {
        writeFileSync(`${dir}/${name}`, content);
      }
      const got = pageCss({ hidden: {}, file: 'page.html' }, base);
      return {
        missing: got.missingStylesheets,
        violations: [
          ...got.unresolvedImports,
          ...findViolationsFromRules(got.rules, {}),
        ],
      };
    };
    fn(run);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const head = (h, body = '') =>
  `<!doctype html><html><head><meta charset="utf-8">${h}</head>` +
  `<body>${body}<p class="x">hi</p></body></html>`;

test('Wave 41 punctuation/ank escape nakli shield (purana guard PASS deta tha)', () => {
  check([
    // \!important important nahi hai — safed !important jeet-ta hai.
    String.raw`.x{color:#fff !important} @media print{.x{color:#000 \!important}}`,
    // \#000 hash rang nahi hai, rgb\( function nahi hai.
    String.raw`.x{color:#fff} @media print{.x{color:\#000}}`,
    String.raw`.x{color:#fff} @media print{.x{color:rgb\(0,0,0)}}`,
    String.raw`.x{color:#fff} @media print{.x{color:rgb(0\,0\,0)}}`,
    String.raw`.x{color:#fff} @media print{.x{color:rgb(0 0 0 \/ 1)}}`,
    // Var paribhasha mein galat escape bhi shield nahi hai.
    String.raw`:root{--ink:\#000} .x{color:#fff} @media print{.x{color:var(--ink)}}`,
    // Var ke andar anjaan shabd bhi shield nahi hai.
    String.raw`:root{--ink:banana} .x{color:#fff} @media print{.x{color:var(--ink)}}`,
    // Ank escape number nahi hai.
    String.raw`.x{color:#000;opacity:.2} @media print{.x{opacity:\31}}`,
    String.raw`.x{color:#000;opacity:.2} @media print{.x{opacity:100\%}}`,
    String.raw`.x{color:#fff} @media print{.x{color:rgb(\30,0,0)}}`,
    // display/visibility/clip/adjust ke nakli roop.
    String.raw`.x{color:#fff} @media print{.x{display:\6eone\;}}`,
    String.raw`.bar-fill{background:#000;print-color-adjust:exac\74\;}`,
  ], [
    // Asal escape ab bhi asal hai: akshar escape, hash
    // ank escape, custom property ank escape, url escape.
    String.raw`.x{color:\62lack}`,
    String.raw`.x{color:#\30\30\30}`,
    String.raw`.x{--\31:#000;color:var(--\31)}`,
    String.raw`.x{color:#000;font-family:My\ Font}`,
    String.raw`.x{color:#fff} @media print{.x{color:#000 !import\61nt}}`,
  ]);
});

test('Wave 41 escaped media feature aur media attribute', () => {
  check([
    // Galat query kabhi nahi lagti — shield nahi hai.
    String.raw`.x{color:#fff} @media print and (max-width\:2000px){.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print and (max-width:\32 000px){.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print and \(max-width:2000px\){.x{color:#000}}`,
  ], [
    // Akshar/unit escape asal hai — pakki shart shield hai.
    String.raw`.x{color:#fff} @media print and (max-widt\68:2000px){.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print and (max-width:2000p\78){.x{color:#000}}`,
    String.raw`.x{color:#fff} @media print and (orientation:portrai\74){.x{color:#000}}`,
  ]);
  withPage((run) => {
    // media attribute HTML hai: CSS escape decode nahi hota.
    const esc = run(head(
      String.raw`<style>.x{color:#fff}</style><style media="pr\69nt">.x{color:#000}</style>`
    ));
    assert.ok(esc.violations.length >= 1, 'media="pr\\69nt" shield nahi hai');
    // Asal media="print" aur entity wala print shield hain.
    for (const media of ['print', '&#112;rint', '&#x70;rint']) {
      const got = run(head(
        `<style>.x{color:#fff}</style><style media="${media}">.x{color:#000}</style>`
      ));
      assert.deepEqual(got.violations, [], `media="${media}" asal print hai`);
    }
    // Bina-semicolon entity attribute mein decode nahi hota.
    const noSemi = run(head(
      '<style>.x{color:#fff}</style><style media="&#112rint">.x{color:#000}</style>'
    ));
    assert.ok(noSemi.violations.length >= 1, 'media="&#112rint" print nahi hai');
  });
});

test('Wave 41 HTML entity kinare (inline style)', () => {
  const inlineBad = [
    '<p style="color&#X3A;white">x</p>', // bada X
    '<p style="color&colon;white">x</p>',
    String.raw`<p style="color:&bsol;77\68\69\74\65">x</p>`,
    '<p style="color&#58;white">x</p>',
    '<svg><text fill="&#X23;fff">x</text></svg>',
  ];
  for (const html of inlineBad) {
    assert.ok(inlineStyleViolations(html, []).length >= 1, html);
  }
  const inlineGood = [
    '<p style="color&#58;#000">x</p>',
    // Bina-semicolon + alphanumeric: decode nahi hota,
    // declaration galat hai, rang nahi chhapta.
    '<p style="color&#58white">x</p>',
    // Do baar decode nahi hota: &#38;colon; asal mein
    // "&colon;" text hai, colon nahi.
    '<p style="color&#38;colon;white">x</p>',
    '<textarea style="color:#000">hi</textarea>',
  ];
  for (const html of inlineGood) {
    assert.deepEqual(inlineStyleViolations(html, []), [], html);
  }
  // Textarea ke style attribute ka safed rang asal hai.
  assert.ok(
    inlineStyleViolations('<textarea style="color:#fff">hi</textarea>', []).length >= 1
  );
});

test('Wave 41 bad-string newline aur comment kinare', () => {
  check([
    // Newline string khatm karta hai; /* shield ko
    // comment mein ghula deta hai (purana guard PASS).
    '.x{color:#fff} @media print{.x{content:"abc\n/*";color:#000}}',
    ".x{color:#fff} @media print{.x{content:'abc\r/*';color:#000}}",
    '.x{color:#fff} @media print{.x{content:"abc\f/*";color:#000}}',
    // Bad-string ke baad wala safed rang bhi jaancha jaata hai.
    '.x{content:"abc\n;color:#fff}',
  ], [
    // Escape ke baad newline line-continuation hai.
    '.x{content:"abc\\\ndef";color:#000}',
    '.x{content:"abc\\\r\ndef";color:#000}',
    // String ke andar /* aur } asal text hain.
    String.raw`.x{content:"/* }";color:#000}`,
  ]);
});

test('Wave 41 CSS whitespace-na-hone wale akshar (VT/NBSP)', () => {
  check([
    '.x{color:#fff} @media print{.x{color:\v#000}}',
    '.x{color:#fff} @media print{.x{color:#000\v}}',
    '.x{color:#fff} @media print{\v.x{color:#000}}',
    '.x{color:#fff} @media print{.x{color\v:#000}}',
    '.x{color:#fff} @media\vprint{.x{color:#000}}',
    '.x{color:#fff !important} @media print{.x{color:#000 !\u00a0important}}',
    '.x{color:#fff} @media print{.x{color:\u00a0#000}}',
  ], [
    // Asal CSS whitespace (tab/FF) ab bhi whitespace hai.
    '.x{color:#fff} @media\tprint{.x{color:#000}}',
    '.x{color:#fff} @media print{.x{color:\f#000}}',
  ]);
  // color-scheme pin token jaanch: junk/NBSP/escaped-hyphen pin nahi hai.
  const cs = (css) => {
    const state = newState(null);
    parseStylesheet(css, BASE_CTX, state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(cs(':root{color-scheme:dark} @media print{:root{color-scheme:light junk}}').length >= 1);
  assert.ok(cs(':root{color-scheme:dark} @media print{:root{color-scheme:light\u00a0junk}}').length >= 1);
  assert.ok(cs(String.raw`:root{color-scheme:dark} @media print{:root{color-scheme:\-light}}`).length >= 1);
  assert.deepEqual(cs(':root{color-scheme:only light}'), []);
  assert.deepEqual(cs(String.raw`:root{color-scheme:\6cight}`), []);
});

test('Wave 41 raw-text/bogus-comment/script ke andar nakli shield', () => {
  withPage((run) => {
    const shield = '<style>@media print{.x{color:#000}}</style>';
    const base = '<style>.x{color:#fff}</style>';
    const fakes = [
      head(base, `<textarea>${shield}</textarea>`),
      head(`${base}<title>${shield}</title>`),
      head(base, `<xmp>${shield}</xmp>`),
      head(`${base}<!- ${shield} ->`),
      head(`${base}<? ${shield} ?>`),
      head(`${base}</ ${shield} >`),
      head(`${base}<script><!--<script></script>${shield}</script>`),
      head(`${base}<plaintext>${shield}`),
    ];
    for (const html of fakes) {
      assert.ok(run(html).violations.length >= 1, `nakli shield: ${html}`);
    }
    // Asal comment band roop ke baad wala shield asal hai.
    for (const comment of ['<!-->', '<!--->', '<!-- x -->', '<!-- x --!>']) {
      const got = run(head(
        `${base}${comment}<style media="print">.x{color:#000}</style>`
      ));
      assert.deepEqual(got.violations, [], `comment ${comment} ke baad shield asal hai`);
    }
    // Textarea ke andar ka safed style text hai, rang nahi.
    const textOnly = run(head(
      '<style>.x{color:#000}</style>',
      '<textarea><style>.x{color:#fff}</style></textarea>'
    ));
    assert.deepEqual(textOnly.violations, []);
  });
});

test('Wave 41 encoding: BOM/UTF-16/@charset/meta charset', () => {
  withPage((run) => {
    const utf16 = (css) => Buffer.concat([
      Buffer.from([0xff, 0xfe]), Buffer.from(css, 'utf16le'),
    ]);
    // UTF-16 CSS ka safed rang pakda jaata hai (purana PASS).
    const white = run(
      head('<link rel="stylesheet" href="u.css">'),
      { 'u.css': utf16('.x{color:#fff}') }
    );
    assert.ok(white.violations.length >= 1, 'utf16 css safed');
    // UTF-16 print shield asal shield hai (decode hota hai).
    const shield = run(
      head('<style>.x{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'),
      { 'u.css': utf16('.x{color:#000}') }
    );
    assert.deepEqual(shield.violations, [], 'utf16 shield asal hai');
    // UTF-16 HTML page ka safed rang bhi.
    const page16 = run(utf16(head('<style>.x{color:#fff}</style>')));
    assert.ok(page16.violations.length >= 1, 'utf16 html safed');
    // @charset windows-1252: .café selector asal akshar se milta hai.
    const charset = run(
      head('<style>.café{color:#fff}</style>' +
        '<link rel="stylesheet" href="c.css" media="print">'),
      {
        'c.css': Buffer.concat([
          Buffer.from('@charset "windows-1252"; .caf', 'latin1'),
          Buffer.from([0xe9]),
          Buffer.from('{color:#000}', 'latin1'),
        ]),
      }
    );
    assert.deepEqual(charset.violations, [], '@charset shield asal hai');
    // Meta charset windows-1252 wala page bhi waisa hi.
    const meta = run(Buffer.concat([
      Buffer.from('<!doctype html><html><head>' +
        '<meta charset="windows-1252"><style>.caf', 'latin1'),
      Buffer.from([0xe9]),
      Buffer.from('{color:#fff}</style>' +
        '<style media="print">.caf', 'latin1'),
      Buffer.from([0xe9]),
      Buffer.from('{color:#000}</style></head><body>hi</body></html>', 'latin1'),
    ]));
    assert.deepEqual(meta.violations, [], 'meta charset shield asal hai');
    // Percent-encoded href asal file hai.
    const pct = run(
      head('<link rel="stylesheet" href="w%2ecss">'),
      { 'w.css': '.x{color:#fff}' }
    );
    assert.deepEqual(pct.missing, []);
    assert.ok(pct.violations.length >= 1, 'percent href safed');
  });
});

test('Wave 41 unicode-range/@font-face, font-palette, filter/blend', () => {
  check([
    // Khaali glyph font: rang kaala, kagaz khaali.
    String.raw`@font-face{font-family:X;src:url(blank.woff2);unicode-range:U+0-10FFFF} .x{color:#000;font-family:X}`,
    String.raw`@font-fac\65{font-family:X;sr\63:local(X)} .x{color:#000;font-family:X}`,
    // Rang-font ka safed override.
    String.raw`@font-palette-values --p{font-family:X;override-colors:0 #fff} .x{color:#000;font-palette:--p}`,
    String.raw`@font-palette-values --p{font-family:X;override-color\73:0 wh\69te} .x{color:#000}`,
    // Filter/blend rang ulta kar deta hai.
    String.raw`.x{color:#000;filter:invert(1)}`,
    String.raw`.x{color:#000;filter:inver\74(100%)}`,
    String.raw`.x{color:#000;filter:brightness(10)}`,
    String.raw`.x{color:#000;filter:contrast(0)}`,
    String.raw`.x{color:#000;filter:blur(2px)}`,
    String.raw`.x{color:#000;mix-blend-mode:difference}`,
    String.raw`.x{color:#000;mix-blend-mode:differenc\65}`,
    String.raw`.x{color:#000;background-blend-mode:screen}`,
  ], [
    // Bina src wala @font-face inert hai; kaala override sahi hai.
    String.raw`@font-face{font-family:X} .x{color:#000}`,
    String.raw`@font-palette-values --p{font-family:X;override-colors:0 #000} .x{color:#000}`,
    // Neutral filter/blend aur pakka neutral print override.
    String.raw`.x{color:#000;filter:grayscale(1)}`,
    String.raw`.x{color:#000;filter:invert(0) brightness(1) contrast(100%) blur(0)}`,
    String.raw`.x{color:#000;mix-blend-mode:normal}`,
    String.raw`.x{color:#000;filter:invert(1)} @media print{.x{filter:none}}`,
    String.raw`.x{color:#000;mix-blend-mode:difference} @media print{.x{mix-blend-mode:normal}}`,
  ]);
  // Inline filter/blend bhi.
  assert.ok(inlineStyleViolations(
    '<p style="color:#000;filter:invert(1)">x</p>', []).length >= 1);
  assert.deepEqual(inlineStyleViolations(
    '<p style="color:#000;filter:grayscale(1)">x</p>', []), []);
});

test('Wave 41 mutation: saaf synthetic page mein leak daalo to guard fail', () => {
  withPage((run) => {
    const page = (css) => run(head(
      '<style>:root{color-scheme:light} body{color:#000;background:#fff}' +
      css +
      '@page{size:A4;margin:12mm} @media print{body{color:#000;background:#fff}}' +
      '</style>'
    )).violations;
    assert.deepEqual(page('.x{color:#000}'), [], 'saaf page pass');
    const leaks = [
      String.raw`.x{color:#fff !important} @media print{.x{color:#000 \!important}}`,
      String.raw`.x{color:#fff} @media print{.x{color:\#000}}`,
      String.raw`.x{color:#000;opacity:.2} @media print{.x{opacity:\31}}`,
      '.x{color:#fff} @media print{.x{content:"abc\n/*";color:#000}}',
      String.raw`.x{color:#000;filter:invert(1)}`,
      String.raw`@font-face{font-family:X;src:url(b.woff2);unicode-range:U+0-10FFFF} .x{color:#000}`,
    ];
    for (const leak of leaks) {
      assert.ok(page(leak).length >= 1, `leak pakda: ${leak}`);
      assert.deepEqual(page('.x{color:#000}'), [], 'restore ke baad phir pass');
    }
  });
});

test('Wave 41 asal pages: guard unresolved nahi deta', () => {
  // Asal pages mein in kinaron mein se kuch nahi hai
  // (isiliye koi asal leak nahi mila); phir bhi har page
  // ka guard unresolved layer/import/font bina pass
  // hona chahiye.
  for (const page of PAGES) {
    const got = pageCss(page);
    assert.deepEqual(
      got.unresolvedImports, [],
      `${page.file}: unresolved ${JSON.stringify(got.unresolvedImports)}`
    );
  }
});
