// Wave 42 Task 273: print encoding kinare aur.
//
// Wave 41 guard BOM/UTF-16/@charset/meta-charset padhta
// tha, par ye kinare bache the — har chhed pehle synthetic
// case se saabit kiya gaya (purana guard PASS, kagaz par
// safed/adrishya chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Meta charset regex se padha jaata tha: comment ya
//     attribute value ke andar nakli <meta>, data-charset,
//     <meta-charset>, bina http-equiv wala content,
//     name=description ke content mein charset=, aur
//     <meta<null> ...> — sab asal ghoshna maan liye
//     jaate the. Ab browser wala prescan hai.
//   - Anjaan/entity/escape label wala pehla meta browser
//     chhod kar doosra meta padhta hai; purana guard
//     utf-8 par ruk jaata tha. charset=utf-8/ (bina-quote
//     value mein slash) bhi anjaan label hai.
//   - http-equiv="Content-Type" ke content ka asal roop
//     (charset ke aas-paas space/quote, bina-quote content)
//     purana guard nahi padhta tha; ulta galat http-equiv
//     par bhi content ki ghoshna maan leta tha.
//   - utf-16 ke alias label (unicode, ucs-2,
//     iso-10646-ucs-2) meta/@charset mein browser utf-8
//     maanta hai; purana guard page/CSS ko utf-16 decode
//     karke safed rang adrishya kar deta tha.
//   - Anjaan/escaped @charset label par browser page ki
//     encoding (fallback) leta hai, utf-8 nahi.
//   - x-user-defined windows-1252 nahi hai (private-use
//     akshar bante hain); purana decode nakli shield
//     bana deta tha.
//   - Der se aaya, escaped naam wala ya bina-quote wala
//     @charset ke baad @import browser ignore karta hai;
//     purana guard imported shield maan leta tha.
//   - Null/control/U+FFFD kachra value/media type mein:
//     color:<FFFD>#000, opacity:1<FFFD>, @media
//     print<FFFD>, inline display:none<null> — sab nakli
//     shield/chhupana the.
//
// Pin kiye gaye asal roop: script/title ke andar ka
// <meta> prescan sach mein dekhta hai; UTF-32 browser
// encoding nahi hai (FF FE 00 00 = utf-16le + null,
// @charset "utf-32" anjaan label); overlong UTF-8 dono
// taraf U+FFFD banta hai; <style> ke andar entity decode
// nahi hoti, style attribute mein hoti hai.
//
// Asal pages UTF-8 hain, meta charset asal hai — koi
// asal leak nahi mila, koi page CSS nahi badla. Sach:
// asal print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail: docs/PRINT-ENCODING-WAVE42.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  findViolationsInCss, findViolationsFromRules,
  inlineStyleViolations, pageCss, PAGES,
} from './print-guard-core.mjs';

const withPage = (fn) => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-encoding42-`);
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
          ...inlineStyleViolations(got.html, got.rules),
        ],
      };
    };
    fn(run);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const B = (...parts) => Buffer.concat(parts.map(
  (p) => (Buffer.isBuffer(p) ? p : Buffer.from(p, 'latin1'))
));
// Café jaal: browser windows-1252 mein screen .caf<0xE9>
// (café) safed hai, print .caf<EF BF BD> (ï¿½) kaala usse
// milta nahi — kagaz par safed. Guard agar galti se
// utf-8 decode kare to dono .caf<U+FFFD> ban kar shield
// nakli PASS de deta tha.
const cafeTrap = (headExtra) => B(
  `<!doctype html><html><head>${headExtra}<style>.caf`,
  [0xe9],
  '{color:#fff}</style><style media="print">.caf',
  [0xef, 0xbf, 0xbd],
  '{color:#000}</style></head><body><p>hi</p></body></html>'
);
// Asal windows-1252 shield: dono taraf .caf<0xE9>.
const cafeShield = (headExtra) => B(
  `<!doctype html><html><head>${headExtra}<style>.caf`,
  [0xe9],
  '{color:#fff}</style><style media="print">.caf',
  [0xe9],
  '{color:#000}</style></head><body><p>hi</p></body></html>'
);
const head = (h) =>
  '<!doctype html><html><head><meta charset="utf-8">' +
  `${h}</head><body><p class="x">hi</p></body></html>`;

test('Wave 42 meta prescan: nakli meta ghoshna nahi hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    const fakeHeads = [
      '<!-- <meta charset="utf-8"> --><meta charset="windows-1252">',
      '<div title="<meta charset=utf-8>"></div>' +
        '<meta charset="windows-1252">',
      '<meta data-charset="utf-8"><meta charset="windows-1252">',
      '<meta-charset="utf-8"></meta-charset>' +
        '<meta charset="windows-1252">',
      '<meta content="text/html; charset=utf-8">' +
        '<meta charset="windows-1252">',
      '<meta name="description" content="charset=utf-8">' +
        '<meta charset="windows-1252">',
      '<meta name="x charset=utf-8"><meta charset="windows-1252">',
      '<meta\u0000 charset="utf-8"><meta charset="windows-1252">',
      '<![CDATA[<meta charset="utf-8">]]>' +
        '<meta charset="windows-1252">',
    ];
    for (const h of fakeHeads) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `nakli meta shield nahi: ${h}`
      );
    }
    // Anjaan label wala pehla meta chhod kar doosra padha
    // jaata hai; entity label prescan mein decode nahi
    // hota; bina-quote value ka slash label ka hissa hai.
    for (const h of [
      '<meta charset="bogus-xyz"><meta charset="windows-1252">',
      '<meta charset="windows&#45;1252">' +
        '<meta charset="windows-1252">',
      '<meta charset=utf-8/><meta charset="windows-1252">',
      '<meta charset><meta charset="windows-1252">',
      '<meta charset="iso-2022-cn"><meta charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `anjaan label ke baad doosra meta: ${h}`
      );
    }
    // Dohra meta: pehla jeet-ta hai.
    assert.ok(run(cafeTrap(
      '<meta charset="windows-1252"><meta charset="utf-8">'
    )).violations.length >= 1, 'pehla meta windows-1252 asal hai');
    assert.deepEqual(run(cafeShield(
      '<meta charset="windows-1252"><meta charset="utf-8">'
    )).violations, [], 'windows-1252 shield asal hai');
    // Script/title ke andar ka <meta> prescan sach mein
    // dekhta hai (raw-text nahi jaanta) — ghoshna asal hai.
    assert.deepEqual(run(cafeShield(
      '<script>var s="<meta charset=windows-1252>";</script>'
    )).violations, [], 'script ke andar meta prescan asal hai');
    assert.deepEqual(run(cafeShield(
      '<title><meta charset=windows-1252></title>'
    )).violations, [], 'title ke andar meta prescan asal hai');
  });
});

test('Wave 42 http-equiv content: asal roop padha jaata hai', () => {
  withPage((run) => {
    for (const h of [
      `<meta http-equiv="Content-Type" content='text/html; charset = "windows-1252"'>`,
      '<meta http-equiv=Content-Type ' +
        'content=text/html;charset=windows-1252>',
      '<meta content="text/html; charset=windows-1252" ' +
        'http-equiv="content-type">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `http-equiv windows-1252 asal hai: ${h}`
      );
      assert.deepEqual(
        run(cafeShield(h)).violations, [],
        `http-equiv shield asal hai: ${h}`
      );
    }
    // Galat http-equiv par content ki ghoshna nahi lagti;
    // baad wala asal meta utf-8 hai aur shield asal hai.
    assert.deepEqual(run(cafeTrap(
      '<meta http-equiv="refresh" content="0; charset=windows-1252">' +
      '<meta charset="utf-8">'
    )).violations, [], 'galat http-equiv ghoshna nahi hai');
  });
});

test('Wave 42 utf-16 alias label: meta/@charset mein utf-8 hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const label of [
      'unicode', 'ucs-2', 'iso-10646-ucs-2', 'utf-16',
      'unicodefffe', 'csunicode',
    ]) {
      const page = '<!doctype html><html><head>' +
        `<meta charset="${label}">` +
        '<style>.x{color:#fff}</style></head><body>hi</body></html>';
      assert.ok(
        run(page).violations.length >= 1,
        `meta charset=${label} par safed pakda`
      );
      const css = run(
        head('<link rel="stylesheet" href="u.css">'),
        { 'u.css': `@charset "${label}"; .x{color:#fff}` }
      );
      assert.ok(
        css.violations.length >= 1,
        `@charset ${label} par safed pakda`
      );
    }
  });
});

test('Wave 42 @charset fallback aur x-user-defined (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Page windows-1252, screen .caf<EF BF BD> = ï¿½ safed.
    // CSS mein anjaan/escaped @charset hai, isliye browser
    // page ki encoding leta hai aur shield ke byte
    // (ï¿½ ke utf-8 byte) windows-1252 mein alag selector
    // bante hain — shield nakli hai. Purana guard utf-8
    // decode karke use asal maan leta tha.
    const page = B(
      '<!doctype html><html><head>' +
      '<meta charset="windows-1252"><style>.caf',
      [0xef, 0xbf, 0xbd],
      '{color:#fff}</style>' +
      '<link rel="stylesheet" href="u.css" media="print">' +
      '</head><body>hi</body></html>'
    );
    for (const label of ['bogus-xyz', 'utf-32', 'windows\\2d1252']) {
      const got = run(page, {
        'u.css': B(
          `@charset "${label}"; .caf`,
          Buffer.from('ï¿½', 'utf8'),
          '{color:#000}'
        ),
      });
      assert.ok(
        got.violations.length >= 1,
        `@charset ${label} fallback shield nakli`
      );
    }
    // Asal fallback shield: comment ke baad @charset
    // encoding nahi badalta, page ki windows-1252 lagti
    // hai aur .caf<0xE9> shield asal hai.
    const asal = run(
      B(
        '<!doctype html><html><head>' +
        '<meta charset="windows-1252"><style>.caf',
        [0xe9],
        '{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">' +
        '</head><body>hi</body></html>'
      ),
      { 'u.css': B('/*x*/ @charset "utf-8"; .caf', [0xe9], '{color:#000}') }
    );
    assert.deepEqual(asal.violations, [], 'fallback shield asal hai');
    // Wave 43 Task 278 sudhaar: meta mein x-user-defined =
    // windows-1252 hai, 0xE9 = é, café shield asal hai
    // (CSS @charset mein private-use rehta hai, alag baat).
    const xud = run(
      B(
        '<!doctype html><html><head>' +
        '<meta charset="x-user-defined"><style>.caf',
        [0xe9],
        '{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">' +
        '</head><body>hi</body></html>'
      ),
      { 'u.css': Buffer.from('@charset "utf-8"; .café{color:#000}', 'utf8') }
    );
    assert.equal(xud.violations.length, 0, 'Wave 43 Task 278: meta x-user-defined = windows-1252, café shield asal hai');
  });
});

test('Wave 42 BOM/UTF-32/overlong pin', () => {
  withPage((run) => {
    const utf16be = (css) => {
      const le = Buffer.from(css, 'utf16le');
      const be = Buffer.alloc(le.length);
      for (let i = 0; i < le.length; i += 2) {
        be[i] = le[i + 1]; be[i + 1] = le[i];
      }
      return Buffer.concat([Buffer.from([0xfe, 0xff]), be]);
    };
    // UTF-16BE BOM shield asal hai.
    assert.deepEqual(run(
      head('<style>.x{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'),
      { 'u.css': utf16be('.x{color:#000}') }
    ).violations, [], 'utf-16be shield asal hai');
    // UTF-32LE BOM asal mein utf-16le + null hai; utf-32
    // mein likha shield browser nahi lagata.
    const utf32le = (s) => {
      const b = Buffer.alloc(s.length * 4);
      [...s].forEach((c, i) => b.writeUInt32LE(c.codePointAt(0), i * 4));
      return b;
    };
    assert.ok(run(
      head('<style>.x{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'),
      {
        'u.css': Buffer.concat([
          Buffer.from([0xff, 0xfe, 0, 0]), utf32le('.x{color:#000}'),
        ]),
      }
    ).violations.length >= 1, 'utf-32 shield nakli hai');
    // Dohra UTF-8 BOM: doosra BOM U+FEFF kachra hai,
    // shield selector nahi milta.
    assert.ok(run(
      head('<style>.x{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'),
      {
        'u.css': Buffer.concat([
          Buffer.from([0xef, 0xbb, 0xbf, 0xef, 0xbb, 0xbf]),
          Buffer.from('.x{color:#000}'),
        ]),
      }
    ).violations.length >= 1, 'dohra BOM shield nakli hai');
    // UTF-8 BOM @charset par jeet-ta hai.
    assert.deepEqual(run(
      head('<style>.café{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'),
      {
        'u.css': Buffer.concat([
          Buffer.from([0xef, 0xbb, 0xbf]),
          Buffer.from('@charset "windows-1252"; .café{color:#000}', 'utf8'),
        ]),
      }
    ).violations, [], 'BOM @charset par jeet-ta hai');
    // Overlong UTF-8 dono taraf U+FFFD U+FFFD banta hai;
    // shield asal mein milta hai (browser bhi wahi karta hai).
    assert.deepEqual(run(B(
      '<!doctype html><html><head><meta charset="utf-8"><style>.caf',
      [0xc0, 0xa9],
      '{color:#fff}</style><style media="print">.caf',
      [0xef, 0xbf, 0xbd, 0xef, 0xbf, 0xbd],
      '{color:#000}</style></head><body>hi</body></html>'
    )).violations, [], 'overlong dono taraf U+FFFD hai');
  });
});

test('Wave 42 @charset kram: der wala @charset @import ko der karta hai', () => {
  withPage((run) => {
    const shieldCss = {
      'u.css': '@media print{.x{color:#000 !important}}',
    };
    const badStyles = [
      // Rule ke baad @charset, phir @import — der se hai.
      '.x{color:#fff} @charset "utf-8"; @import "u.css";',
      // Escaped naam @charset nahi hai.
      String.raw`.x{color:#fff} @charse\74 "utf-8"; @import "u.css";`,
      // Bina-quote @charset galat hai.
      '.x{color:#fff} @charset utf-8; @import "u.css";',
      // @layer ghoshna ke baad @charset pehla nahi raha.
      '.x{color:#fff} @layer a; @charset "utf-8"; @import "u.css";',
    ];
    // Pehle teen mein @charset stylesheet ke shuru mein
    // bhi nahi hai; alag se shuru wala galat roop bhi.
    badStyles.push(
      String.raw`@charse\74 "utf-8"; @import "u.css"; .x{color:#fff}`,
      '@charset utf-8; @import "u.css"; .x{color:#fff}'
    );
    for (const css of badStyles) {
      assert.ok(
        run(head(`<style>${css}</style>`), shieldCss)
          .violations.length >= 1,
        `der wala import shield nahi: ${css}`
      );
    }
    // Asal roop: shuru mein @charset (dohra/ekal quote,
    // bada naam) ke baad @import asal hai.
    for (const css of [
      '@charset "utf-8"; @import "u.css"; .x{color:#fff}',
      "@charset 'utf-8'; @import \"u.css\"; .x{color:#fff}",
      '@CHARSET "utf-8"; @import "u.css"; .x{color:#fff}',
    ]) {
      assert.deepEqual(
        run(head(`<style>${css}</style>`), shieldCss).violations, [],
        `asal @charset ke baad import asal hai: ${css}`
      );
    }
  });
});

test('Wave 42 null/control/U+FFFD kachra nakli shield (purana guard PASS deta tha)', () => {
  const badCss = [
    '.x{color:#fff} @media print{.x{color:\uFFFD#000}}',
    '.x{color:#fff} @media print{.x{color:\u0001#000}}',
    '.x{color:#fff} @media print{.x{color:\\0 #000}}',
    '.x{color:#000;opacity:.2} @media print{.x{opacity:1\uFFFD}}',
    '.x{color:#fff} @media print\uFFFD{.x{color:#000}}',
    '.x{color:#fff} @media print\u0000{.x{color:#000}}',
    '.x{color:#fff} @media \uFFFDprint{.x{color:#000}}',
    // Anjaan feature mein U+FFFD value asal ident hai —
    // query lag sakti hai, safed chhupna nahi chahiye.
    '@media print and (unknown-x:\uFFFD){.x{color:#fff}}',
  ];
  for (const css of badCss) {
    assert.ok(
      findViolationsInCss(css).length >= 1, `bad hona chahiye: ${css}`
    );
  }
  // String ke andar U+FFFD asal text hai, kachra nahi.
  assert.deepEqual(
    findViolationsInCss('.x{color:#000;content:"\uFFFD"}'), []
  );
  // Inline null chhupana nahi hai; entity se bana null
  // bhi U+FFFD hai.
  for (const html of [
    '<p style="color:#fff;display:none\u0000">x</p>',
    '<p style="color:#fff;visibility:hidden\u0000">x</p>',
    '<p style="color:#fff;display:none&#0;">x</p>',
  ]) {
    assert.ok(
      inlineStyleViolations(html, []).length >= 1,
      `inline null chhupana nahi: ${html}`
    );
  }
  assert.deepEqual(
    inlineStyleViolations('<p style="color:#fff;display:none">x</p>', []),
    [], 'asal display:none chhupana hai'
  );
});

test('Wave 42 entity pin: style tatva mein nahi, attribute mein haan', () => {
  withPage((run) => {
    // <style> raw text hai: entity decode nahi hoti,
    // shield nakli hai.
    assert.ok(run(head(
      '<style>.x{color:#fff}</style>' +
      '<style media="print">.x{color&#58;#000}</style>'
    )).violations.length >= 1, 'style ke andar entity shield nahi');
    // Media attribute mein entity decode hoti hai.
    assert.deepEqual(run(head(
      '<style>.x{color:#fff}</style>' +
      '<style media="&#112;rint">.x{color:#000}</style>'
    )).violations, [], 'media entity print asal hai');
  });
  // Style attribute mein entity tab/backslash asal hai.
  assert.ok(inlineStyleViolations(
    '<p style="color&Tab;:white">x</p>', []
  ).length >= 1, 'entity Tab safed pakda');
  assert.ok(inlineStyleViolations(
    String.raw`<p style="color:wh&#92;69te">x</p>`, []
  ).length >= 1, 'entity backslash escape safed pakda');
});

test('Wave 42 mutation se mila: title ke baad inline style dikhta hai', () => {
  // Poster mutation mein mila: keepTags wala strip
  // <title> ke khulne wale tag ko bina-band tatva maan
  // kar baaki page kha jaata tha — title ke baad ka har
  // inline safed rang PASS de deta tha.
  assert.ok(inlineStyleViolations(
    '<html><head><title>x</title></head>' +
    '<body><p style="color:#fff">x</p></body></html>', []
  ).length >= 1, 'title ke baad inline safed pakda');
  assert.ok(inlineStyleViolations(
    '<textarea style="color:#fff">x</textarea>' +
    '<p style="color:#fff">y</p>', []
  ).length >= 1, 'textarea ka apna style bhi pakda');
});

test('Wave 42 mutation: saaf synthetic page mein encoding leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = head(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      cafeTrap(
        '<!-- <meta charset="utf-8"> --><meta charset="windows-1252">'
      ),
      '<!doctype html><html><head><meta charset="unicode">' +
        '<style>.x{color:#fff}</style></head><body>hi</body></html>',
      head('<style>.x{color:#fff} @media print\uFFFD' +
        '{.x{color:#000}}</style>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 42 asal pages: guard unresolved nahi deta', () => {
  for (const page of PAGES) {
    const got = pageCss(page);
    assert.deepEqual(
      got.unresolvedImports, [],
      `${page.file}: unresolved ${JSON.stringify(got.unresolvedImports)}`
    );
    assert.deepEqual(
      got.missingStylesheets, [],
      `${page.file}: missing ${JSON.stringify(got.missingStylesheets)}`
    );
  }
});
