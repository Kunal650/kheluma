// Wave 43 Task 278: print charset kinare aur.
//
// Wave 42 guard meta prescan aur @charset padhta tha,
// par prescan aam HTML attribute parse tha, spec ka
// asal algorithm nahi. Har chhed pehle synthetic case
// se saabit kiya gaya (purana guard PASS, kagaz par
// safed chhapta), phir test/print-guard-core.mjs mein
// band kiya gaya:
//
//   - <!--> aur <!---> band comment hain (--> ke do -
//     wahi ho sakte hain jo <!-- mein hain); purana
//     guard comment ke andar dhundhta reh jaata tha aur
//     baad wala asal meta use dikhta hi nahi tha.
//   - Generic tag mein tag naam sirf space/> par rukta
//     hai, slash par nahi: <div/title="> <meta ...>">
//     mein prescan quote ke andar wale > par ruk kar
//     meta ko asal dekhta hai.
//   - Attribute naam = se shuru ho sakta hai (naam
//     khaali ho to = naam ka hissa hai), isliye
//     <meta = charset=windows-1252> mein charset asal
//     attribute hai.
//   - Ek hi meta mein bogus charset attribute ho to
//     content wali ghoshna nahi lagti, chahe content
//     pehle aaya ho ya baad mein; asal charset
//     attribute content par jeet-ta hai, dono kram mein.
//   - Content mein charset="utf-8 (unmatched quote)
//     spec kuch nahi deta; purana guard ant tak ka
//     label maan leta tha.
//   - Meta mein x-user-defined browser windows-1252
//     maanta hai; CSS @charset mein woh private-use
//     hi rehta hai. Wave 42 ne meta mein bhi
//     private-use decode kiya tha, isliye meta
//     x-user-defined + @charset x-user-defined shield
//     nakli tha aur PASS deta tha. (Wave 42 test ka
//     woh ek case ab ulta hai: woh shield asal hai.)
//   - @charset label pehle 1024 byte tak padha jaata
//     hai; purana guard 128 byte par rukta tha, isliye
//     space bhara lamba label use dikhta hi nahi tha.
//   - 1024 byte mein adhoora meta tag ghoshna nahi
//     hai; purana guard kata hua charset padh leta tha
//     (ye jhootha fail tha, leak nahi).
//
// Pin kiye gaye asal roop: meta ke baad tab/newline/
// slash separator asal hai; @CHARSET bada naam, ekal
// quote aur do space wali ghoshna encoding nahi
// badalti, fallback lagta hai.
//
// Asal pages UTF-8 hain, meta charset line 4 par asal
// hai — koi asal leak nahi mila, koi page CSS nahi
// badla. Sach: asal print abhi UNTESTED hai, users 0,
// revenue ₹0, pilot gate 0/10. Ye CSS-level sim hai,
// kagaz ka saboot nahi. Detail:
// docs/PRINT-CHARSET-WAVE43.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  findViolationsFromRules, inlineStyleViolations,
  pageCss, PAGES,
} from './print-guard-core.mjs';

const withPage = (fn) => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-charset43-`);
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
// Café jaal (Wave 42 se): browser windows-1252 mein
// screen .caf<0xE9> (café) safed hai, print
// .caf<EF BF BD> kaala usse milta nahi — kagaz par
// safed. Guard galti se utf-8 decode kare to dono
// .caf<U+FFFD> ban kar shield nakli PASS de deta tha.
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

test('Wave 43 comment overlap: <!--> aur <!---> band comment hain (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<!--><meta charset="windows-1252">',
      '<!---><meta charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `overlap comment ke baad meta asal hai: ${h}`
      );
      assert.deepEqual(
        run(cafeShield(h)).violations, [],
        `overlap comment ke baad shield asal hai: ${h}`
      );
    }
    // Aam band comment ke andar ka meta nakli rehta hai.
    assert.deepEqual(run(cafeTrap(
      '<!-- <meta charset="windows-1252"> -->' +
      '<meta charset="utf-8">'
    )).violations, [], 'comment ke andar meta ghoshna nahi hai');
  });
});

test('Wave 43 generic tag slash aur = wala attribute naam (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Tag naam slash par nahi rukta: prescan quote ke
    // andar wale > par ruk kar meta asal dekhta hai.
    assert.ok(run(cafeTrap(
      '<div/title="> <meta charset=windows-1252>"></div>' +
      '<meta charset="utf-8">'
    )).violations.length >= 1, 'slash wale tag ke baad meta asal hai');
    // = se shuru attribute naam: charset asal hai.
    assert.ok(run(cafeTrap(
      '<meta = charset=windows-1252><meta charset="utf-8">'
    )).violations.length >= 1, '= ke baad charset asal hai');
    assert.deepEqual(run(cafeShield(
      '<meta = charset=windows-1252><meta charset="utf-8">'
    )).violations, [], '= ke baad shield asal hai');
  });
});

test('Wave 43 ek meta mein charset aur content: bogus charset content ko rokta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<meta charset="bogus-xyz" http-equiv="content-type" ' +
        'content="text/html;charset=utf-8">' +
        '<meta charset="windows-1252">',
      '<meta http-equiv="content-type" ' +
        'content="text/html;charset=utf-8" charset="bogus-xyz">' +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `bogus charset ke baad doosra meta asal hai: ${h}`
      );
    }
    // Asal charset attribute content par jeet-ta hai,
    // dono kram mein.
    for (const h of [
      '<meta charset="windows-1252" http-equiv="content-type" ' +
        'content="text/html;charset=utf-8">',
      '<meta http-equiv="content-type" ' +
        'content="text/html;charset=utf-8" ' +
        'charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `charset attribute jeet-ta hai: ${h}`
      );
      assert.deepEqual(
        run(cafeShield(h)).violations, [],
        `charset attribute shield asal hai: ${h}`
      );
    }
  });
});

test('Wave 43 content unmatched quote ghoshna nahi hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      `<meta http-equiv="content-type" ` +
        `content='text/html; charset="utf-8'>` +
        '<meta charset="windows-1252">',
      `<meta http-equiv="content-type" ` +
        `content="text/html; charset='utf-8">` +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `unmatched quote ke baad doosra meta asal hai: ${h}`
      );
    }
    // Band quote wala content asal rehta hai.
    assert.ok(run(cafeTrap(
      `<meta http-equiv="content-type" ` +
      `content='text/html; charset="windows-1252"'>`
    )).violations.length >= 1, 'band quote content asal hai');
  });
});

test('Wave 43 x-user-defined: meta mein windows-1252, @charset mein private-use (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Meta x-user-defined = windows-1252, screen café
    // safed; @charset x-user-defined shield private-use
    // akshar hai, café se milta nahi — nakli shield.
    const leak = run(
      B(
        '<!doctype html><html><head>' +
        '<meta charset="x-user-defined"><style>.caf',
        [0xe9],
        '{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">' +
        '</head><body>hi</body></html>'
      ),
      { 'u.css': B('@charset "x-user-defined"; .caf', [0xe9], '{color:#000}') }
    );
    assert.ok(leak.violations.length >= 1, 'x-user-defined shield nakli hai');
    // Wahi page, utf-8 café shield asal hai (Wave 42
    // ka woh case ab ulta hai).
    const asal = run(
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
    assert.deepEqual(asal.violations, [], 'meta x-user-defined windows-1252 hai');
    // Content wali ghoshna mein bhi wahi badlaav hai.
    assert.ok(run(cafeTrap(
      '<meta http-equiv="content-type" ' +
      'content="text/html;charset=x-user-defined">'
    )).violations.length >= 1, 'content x-user-defined windows-1252 hai');
  });
});

test('Wave 43 @charset lamba label: pehle 1024 byte (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Space bhara label 128 byte se lamba hai. Page
    // windows-1252, screen café safed; CSS utf-8 hai
    // isliye shield ka 0xE9 U+FFFD banta hai, milta
    // nahi. Purana guard label dekh hi nahi paata tha
    // aur fallback windows-1252 se shield asal maan
    // leta tha.
    const longUtf8 = '@charset "' + ' '.repeat(200) + 'utf-8"; ';
    const leak = run(
      B(
        '<!doctype html><html><head>' +
        '<meta charset="windows-1252"><style>.caf',
        [0xe9],
        '{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">' +
        '</head><body>hi</body></html>'
      ),
      { 'u.css': B(longUtf8 + '.caf', [0xe9], '{color:#000}') }
    );
    assert.ok(leak.violations.length >= 1, 'lamba @charset label asal hai');
    // Ulta pin: lamba windows-1252 label asal shield
    // banata hai (page utf-8, screen café).
    const longWin = '@charset "' + ' '.repeat(200) + 'windows-1252"; ';
    const asal = run(
      head(
        '<style>.café{color:#fff}</style>' +
        '<link rel="stylesheet" href="u.css" media="print">'
      ),
      { 'u.css': B(longWin + '.caf', [0xe9], '{color:#000}') }
    );
    assert.deepEqual(asal.violations, [], 'lamba windows-1252 shield asal hai');
  });
});

test('Wave 43 @charset galat roop encoding nahi badalta (pin)', () => {
  withPage((run) => {
    // Bada naam, ekal quote, do space: ghoshna hai hi
    // nahi, page ki windows-1252 fallback lagti hai
    // aur .caf<0xE9> shield asal hai.
    for (const decl of [
      '@CHARSET "utf-8"; ',
      "@charset 'utf-8'; ",
      '@charset  "utf-8"; ',
    ]) {
      const got = run(
        B(
          '<!doctype html><html><head>' +
          '<meta charset="windows-1252"><style>.caf',
          [0xe9],
          '{color:#fff}</style>' +
          '<link rel="stylesheet" href="u.css" media="print">' +
          '</head><body>hi</body></html>'
        ),
        { 'u.css': B(decl + '.caf', [0xe9], '{color:#000}') }
      );
      assert.deepEqual(
        got.violations, [], `galat roop fallback hai: ${decl}`
      );
    }
  });
});

test('Wave 43 meta separator pin: tab/newline/slash asal hai', () => {
  withPage((run) => {
    for (const h of [
      '<meta\tcharset="windows-1252">',
      '<meta\ncharset="windows-1252">',
      '<meta/charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `separator asal hai: ${JSON.stringify(h)}`
      );
      assert.deepEqual(
        run(cafeShield(h)).violations, [],
        `separator shield asal hai: ${JSON.stringify(h)}`
      );
    }
  });
});

test('Wave 43 adhoora meta 1024 byte mein ghoshna nahi hai', () => {
  withPage((run) => {
    // Meta tag 1024 byte ki seema ke paar jaata hai:
    // prescan abort hota hai, ghoshna nahi lagti.
    // Guard ka model bina ghoshna utf-8 hai (asal mein
    // HTTP header/locale tay karta hai — seema doc
    // mein hai), isliye café jaal ka shield yahan asal
    // milta hai. Purana guard kata hua windows-1252
    // padh kar jhootha fail deta tha.
    const pad = '<!--' + 'a'.repeat(960) + '-->';
    const incomplete = pad +
      '<meta charset="windows-1252" data-x="' +
      'b'.repeat(80) + '">';
    assert.ok(incomplete.indexOf('<meta') < 1024);
    assert.ok(incomplete.length > 1024);
    assert.deepEqual(
      run(cafeTrap(incomplete)).violations, [],
      'adhoora meta ghoshna nahi hai'
    );
    // Wahi meta poora 1024 ke andar ho to asal hai.
    assert.ok(run(cafeTrap(
      pad + '<meta charset="windows-1252">'
    )).violations.length >= 1, 'poora meta asal hai');
  });
});

test('Wave 43 mutation: saaf synthetic page mein charset leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = head(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      cafeTrap('<!--><meta charset="windows-1252">'),
      cafeTrap(
        '<meta charset="bogus-xyz" http-equiv="content-type" ' +
        'content="text/html;charset=utf-8">' +
        '<meta charset="windows-1252">'
      ),
      cafeTrap(
        '<div/title="> <meta charset=windows-1252>"></div>' +
        '<meta charset="utf-8">'
      ),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 43 asal pages: guard unresolved nahi deta', () => {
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
