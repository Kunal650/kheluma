// Wave 44 Task 283: print meta aur — asal browser
// meta scan.
//
// Wave 42/43 guard HTML spec ke purane prescan
// algorithm par tha. Asal browser (Blink/WebKit/Gecko)
// tokenizer wala meta scan chalate hain. Har chhed
// pehle synthetic café jaal se saabit kiya gaya
// (purana guard PASS, kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band kiya gaya:
//
//   - Entity wala charset/http-equiv/content:
//     charset="windows&#45;1252" parser entity decode
//     karke windows-1252 maanta hai; prescan label
//     anjaan maan kar utf-8 par ruk jaata tha.
//   - Head ke andar 1024 byte ke baad wala meta
//     browser maanta hai, tag seema paar kare tab bhi.
//   - Script/title/style/textarea string ya attribute
//     value ke andar nakli meta ghoshna nahi hai —
//     baad wala asal meta jeet-ta hai. Prescan nakli
//     ko asal maan kar ruk jaata tha.
//   - <!-- ... --!> band comment hai; uske baad wala
//     asal meta maana jaata hai.
//   - <?xml ... encoding="windows-1252"?> ghoshna
//     asal meta na ho to browser maanta hai.
//   - Noscript/template/SVG/MathML ke andar ka meta
//     browseron mein alag-alag hai — guard fail-closed
//     ullanghan deta hai, chupchaap pass nahi.
//
// Pin: head ke baad/body mein 1024 ke baad wala meta
// browser nahi maanta; dohra charset pehla jeet-ta
// hai; bogus charset ke saath content nahi lagta;
// attribute naam/tag naam mein entity ghoshna nahi
// banati; asal meta XML ghoshna par jeet-ta hai.
//
// Wave 43 ke do pin is model mein ulte hain (slash-tag
// attribute ke andar meta, adhoora meta) — woh file
// is task ke area mein nahi thi, boss ko woh teen
// assertion ulta karne hain (mutation wala samet).
//
// Asal pages UTF-8 hain, meta charset line 4 par asal
// hai — koi asal leak nahi mila, koi page CSS nahi
// badla, screen roop untouched. Sach: asal print
// abhi UNTESTED hai, users 0, revenue ₹0, pilot gate
// 0/10. Ye CSS-level sim hai, kagaz ka saboot nahi.
// Detail: docs/PRINT-META-WAVE44.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-meta44-`);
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

test('Wave 44 entity meta: charset/http-equiv/content decode hota hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<meta charset="windows&#45;1252">',
      '<meta charset="windows&#x2d;1252">',
      '<meta charset=windows&#45;1252>',
      '<meta charset="&#9;windows-1252">',
      '<meta http-equiv="content&#45;type" ' +
        'content="text/html;charset=windows-1252">',
      '<meta http-equiv="content-type" ' +
        'content="text/html;charset=windows&#45;1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `entity meta windows-1252 asal hai: ${h}`
      );
      assert.deepEqual(
        run(cafeShield(h)).violations, [],
        `entity meta shield asal hai: ${h}`
      );
    }
    // Naam mein entity ghoshna nahi banati (pin).
    for (const h of [
      '<meta charset&#61;"windows-1252">',
      '<me&#116;a charset="windows-1252">',
    ]) {
      assert.deepEqual(
        run(cafeTrap(h)).violations, [],
        `naam entity ghoshna nahi hai: ${h}`
      );
    }
  });
});

test('Wave 44 late meta: head ke andar 1024 ke baad asal hai, head ke baad nahi (purana guard PASS deta tha)', () => {
  withPage((run) => {
    const pad = '<!--' + 'a'.repeat(1100) + '-->';
    assert.ok(run(cafeTrap(
      pad + '<meta charset="windows-1252">'
    )).violations.length >= 1, 'head mein late meta asal hai');
    assert.deepEqual(run(cafeShield(
      pad + '<meta charset="windows-1252">'
    )).violations, [], 'head mein late shield asal hai');
    // Tag 1024 ki seema paar kare tab bhi asal hai
    // (Wave 43 ka adhoora-meta pin ulta hai).
    const crossing = '<!--' + 'a'.repeat(960) + '-->' +
      '<meta charset="windows-1252" data-x="' +
      'b'.repeat(80) + '">';
    assert.ok(crossing.indexOf('<meta') < 1024);
    assert.ok(run(cafeTrap(crossing)).violations.length >= 1,
      'seema paar karta meta asal hai');
    // Head ke baad/body mein late meta browser nahi
    // maanta (pin): guard utf-8 model par rehta hai.
    const afterHead = B(
      '<!doctype html><html><head>' + pad +
      '</head><meta charset="windows-1252"><body><style>.caf',
      [0xe9],
      '{color:#fff}</style><style media="print">.caf',
      [0xef, 0xbf, 0xbd],
      '{color:#000}</style></body></html>'
    );
    assert.deepEqual(run(afterHead).violations, [],
      'head ke baad late meta ghoshna nahi hai');
    // Body mein 1024 ke andar wala meta asal hai (pin).
    assert.ok(run(cafeTrap(
      '</head><body><meta charset="windows-1252">'
    )).violations.length >= 1, 'body mein early meta asal hai');
  });
});

test('Wave 44 nakli meta: script/title/style/textarea/attribute ke baad asal meta jeet-ta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<script>var s="<meta charset=utf-8>";</script>' +
        '<meta charset="windows-1252">',
      '<title><meta charset=utf-8></title>' +
        '<meta charset="windows-1252">',
      '<style>/*<meta charset=utf-8>*/</style>' +
        '<meta charset="windows-1252">',
      '<textarea><meta charset=utf-8></textarea>' +
        '<meta charset="windows-1252">',
      '<div/title="> <meta charset=utf-8>"></div>' +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(
        run(cafeTrap(h)).violations.length >= 1,
        `nakli meta ke baad asal windows-1252 hai: ${h}`
      );
    }
    // Ulta pin: nakli windows-1252 ke baad asal utf-8
    // jeet-ta hai (Wave 43 ka slash-tag pin ulta hai).
    assert.deepEqual(run(cafeTrap(
      '<div/title="> <meta charset=windows-1252>"></div>' +
      '<meta charset="utf-8">'
    )).violations, [], 'attribute nakli meta ghoshna nahi hai');
    assert.deepEqual(run(cafeTrap(
      '<script>var s="<meta charset=windows-1252>";</script>' +
      '<meta charset="utf-8">'
    )).violations, [], 'script nakli meta ghoshna nahi hai');
  });
});

test('Wave 44 comment --!> band hai, uske baad meta asal hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    assert.ok(run(cafeTrap(
      '<!-- x --!><meta charset="windows-1252">'
    )).violations.length >= 1, '--!> ke baad meta asal hai');
    assert.ok(run(cafeTrap(
      '<!-- <meta charset="utf-8"> --!>' +
      '<meta charset="windows-1252">'
    )).violations.length >= 1, 'comment ke andar meta nakli hai');
    assert.deepEqual(run(cafeShield(
      '<!-- x --!><meta charset="windows-1252">'
    )).violations, [], '--!> shield asal hai');
  });
});

test('Wave 44 XML ghoshna: asal meta na ho to encoding lagti hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    const xmlTrap = (decl, headExtra = '') => B(
      `${decl}<!doctype html><html><head>${headExtra}<style>.caf`,
      [0xe9],
      '{color:#fff}</style><style media="print">.caf',
      [0xef, 0xbf, 0xbd],
      '{color:#000}</style></head><body>hi</body></html>'
    );
    for (const decl of [
      '<?xml version="1.0" encoding="windows-1252"?>',
      "<?xml version='1.0' encoding='windows-1252' standalone='yes'?>",
    ]) {
      assert.ok(run(xmlTrap(decl)).violations.length >= 1,
        `XML ghoshna asal hai: ${decl}`);
    }
    // Asal meta XML ghoshna par jeet-ta hai (pin).
    assert.deepEqual(run(xmlTrap(
      '<?xml version="1.0" encoding="windows-1252"?>',
      '<meta charset="utf-8">'
    )).violations, [], 'meta XML ghoshna par jeet-ta hai');
  });
});

test('Wave 44 ambiguous meta: noscript/template/foreign fail-closed hai', () => {
  withPage((run) => {
    for (const h of [
      '<noscript><meta charset="utf-8"></noscript>' +
        '<meta charset="windows-1252">',
      '<template><meta charset="utf-8"></template>' +
        '<meta charset="windows-1252">',
      '<noscript><meta charset="windows-1252"></noscript>',
      '<template><meta charset="windows-1252"></template>',
      '<svg><meta charset="windows-1252"></svg>',
      '<math><meta charset="windows-1252"></math>',
    ]) {
      const got = run(cafeTrap(h));
      assert.ok(got.violations.length >= 1,
        `ambiguous meta fail-closed hai: ${h}`);
      assert.ok(
        got.violations.some((v) => v.includes('guard jaanch nahi sakta')),
        `ambiguity ullanghan hai: ${h}`
      );
    }
    // Asal meta pehle ho to baad wala noscript meta
    // koi browser nahi maanta — ambiguity nahi hai.
    assert.deepEqual(run(cafeTrap(
      '<meta charset="utf-8">' +
      '<noscript><meta charset="windows-1252"></noscript>'
    )).violations, [], 'asal meta ke baad noscript meta inert hai');
  });
});

test('Wave 44 pin: dohra charset pehla, bogus charset par content nahi', () => {
  withPage((run) => {
    assert.deepEqual(run(cafeTrap(
      '<meta charset="utf-8" charset="windows-1252">'
    )).violations, [], 'dohra charset pehla utf-8 jeet-ta hai');
    assert.ok(run(cafeTrap(
      '<meta charset="windows-1252" charset="utf-8">'
    )).violations.length >= 1, 'dohra charset pehla windows jeet-ta hai');
    assert.deepEqual(run(cafeTrap(
      '<meta charset="bogus-xyz" http-equiv="content-type" ' +
      'content="text/html;charset=windows-1252">'
    )).violations, [], 'bogus charset par content nahi lagta');
    assert.ok(run(cafeTrap(
      '<meta charset="bogus-xyz" http-equiv="content-type" ' +
      'content="text/html;charset=windows-1252">' +
      '<meta charset="windows-1252">'
    )).violations.length >= 1, 'baad wala asal meta jeet-ta hai');
  });
});

test('Wave 44 mutation: saaf synthetic page mein meta leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = head(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      cafeTrap('<meta charset="windows&#45;1252">'),
      cafeTrap(
        '<script>var s="<meta charset=utf-8>";</script>' +
        '<meta charset="windows-1252">'
      ),
      cafeTrap('<!-- x --!><meta charset="windows-1252">'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 44 asal pages: guard unresolved nahi deta', () => {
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
