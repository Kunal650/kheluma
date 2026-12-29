// Wave 45 Task 288: print tokenizer aur.
//
// Wave 44 mein meta scan asal browser tokenizer model
// par gaya tha. Is wave mein tokenizer ke aur kinare
// synthetic case se jaanche gaye — har chhed pehle
// saabit hua (purana guard PASS, kagaz par safed ya
// galat chhapta), phir test/print-guard-core.mjs mein
// band hua:
//
//   - Script double-escape: <!--<script> ke andar ka
//     pehla </script> script band nahi karta; uske
//     baad wala nakli meta/style abhi script text hai.
//   - <!-- x --!-> band comment hai; bogus doctype
//     ([ ] subset / quote) pehle > par khatm hota hai
//     — dono ke baad wala meta/style asal hai.
//     PUBLIC/SYSTEM quoted identifier ka > ant nahi.
//   - Template band hone ke baad head wahi hai: uske
//     baad wala late meta asal hai, template ke andar
//     <div>/<svg>/</head> bahar ka head band nahi
//     karte. Entity-space (&#32;, &Tab;) aur null
//     character head band nahi karte, &nbsp; karta
//     hai, </br> karta hai, </p> nahi.
//   - Kai ambiguous meta: pehli se milti asal ghoshna
//     ke peeche doosri alag ambiguous ghoshna chhup
//     nahi sakti (fail-closed).
//   - Style/link/inline ab regex nahi, asal element
//     tokenizer se aate hain: attribute value, bina-
//     band script/template/noscript aur iframe ke
//     andar ka nakli shield asal nahi hai; quote ke
//     andar '>' ke baad wala asal print-safed style,
//     stylesheet link, inline style aur SVG fill
//     dikhta hai. Foreign <link> shield nahi hai,
//     svg <style> (CDATA samet) asal hai, breakout/
//     integration-point ke baad wala link asal hai,
//     rel token se milta hai (x-stylesheet nahi).
//
// Pin: uppercase META/SCRIPT, self-closing roop
// (<meta charset=windows-1252/> value mein slash hai,
// ghoshna nahi; <svg/> ke baad meta asal; <script/>
// raw-text hi hai), duplicate meta/attribute pehla
// jeet-ta hai, attribute quoting ke roop, template
// ke andar late meta ambiguous nahi hai, noscript
// ke andar late meta fail-closed hai.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail: docs/PRINT-TOKENIZER-WAVE45.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-tok45-`);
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
// Café jaal (Wave 42 se): windows-1252 mein screen
// .caf<0xE9> safed hai, print .caf<EF BF BD> kaala
// usse milta nahi — kagaz par safed. Guard galti se
// utf-8 decode kare to dono .caf<U+FFFD> ban kar
// nakli shield PASS de deta tha.
const cafeTrap = (headExtra) => B(
  `<!doctype html><html><head>${headExtra}<style>.caf`,
  [0xe9],
  '{color:#fff}</style><style media="print">.caf',
  [0xef, 0xbf, 0xbd],
  '{color:#000}</style></head><body><p>hi</p></body></html>'
);
const page = (head, body = '<p class="x">hi</p>') =>
  '<!doctype html><html><head><meta charset="utf-8">' +
  `${head}</head><body>${body}</body></html>`;
const white = '<style>.x{color:#fff}</style>';
const shield = '<style media="print">.x{color:#000}</style>';
const cssFiles = {
  'w.css': '.x{color:#fff}',
  's.css': '@media print{.x{color:#000}}',
};

test('Wave 45 script double-escape: nakli meta/style script text hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<script><!--<script></script>' +
        '<meta charset="utf-8"></script>' +
        '<meta charset="windows-1252">',
      '<SCRIPT><!--<SCRIPT></SCRIPT>' +
        '<meta charset="utf-8"></SCRIPT>' +
        '<meta charset="windows-1252">',
      '<script><!--<script></script foo=">">' +
        '<meta charset="utf-8"></script>' +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(run(cafeTrap(h)).violations.length >= 1,
        `double-escape ke baad asal windows-1252 hai: ${h}`);
    }
    // Nakli print shield bhi script text hai.
    assert.ok(run(page(
      white + '<script><!--<script></script>' + shield + '</script>'
    )).violations.length >= 1, 'double-escape shield nakli hai');
    // Pin: single-escape </script> asal ant hai,
    // <scriptx> double-escape shuru nahi karta,
    // <!--> abrupt hai, --> double-escape se bahar
    // laata hai — in sab ke baad windows meta asal hai.
    for (const h of [
      '<script><!--</script><meta charset="windows-1252">',
      '<script><!--<scriptx></script>' +
        '<meta charset="windows-1252">',
      '<script><!--><script></script>' +
        '<meta charset="windows-1252">',
      '<script><!--<script>--></script>' +
        '<meta charset="windows-1252">',
      '<script/><meta charset="utf-8"></script>' +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(run(cafeTrap(h)).violations.length >= 1,
        `script ant ke baad meta asal hai: ${h}`);
    }
  });
});

test('Wave 45 comment --!-> aur bogus doctype: baad wala meta/style asal hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<!-- x --!-><meta charset="windows-1252">',
      '<!-- x --!--><meta charset="windows-1252">',
      '<!-- <!-- --><meta charset="windows-1252"> -->',
      '<!DOCTYPE html [ <!ENTITY x "y"> ' +
        '<meta charset="windows-1252"> ]>',
      '<!DOCTYPE html "a> <meta charset="windows-1252">">',
      '<!DOCTYPE html PUBLIC "-//W3C//DTD > x" "http://x">' +
        '<meta charset="windows-1252">',
      '<!DOCTYPE html SYSTEM "about:legacy>compat">' +
        '<meta charset="windows-1252">',
    ]) {
      assert.ok(run(cafeTrap(h)).violations.length >= 1,
        `comment/doctype ke baad meta asal hai: ${h}`);
    }
    // Style bhi asal hai inke baad.
    assert.ok(run(page('<!-- x --!->' + white)).violations.length >= 1,
      '--!-> ke baad safed style asal hai');
    assert.ok(run(page(
      '<!DOCTYPE html [ <!ENTITY x "y"> ' + white + ' ]>'
    )).violations.length >= 1, 'bogus doctype ke baad style asal hai');
    // Pin: --!- ke baad space ho to comment band nahi.
    assert.deepEqual(run(cafeTrap(
      '<!-- x --!- <meta charset="windows-1252"> -->'
    )).violations, [], '--!- space comment band nahi karta');
  });
});

test('Wave 45 late meta: template/entity-space ke baad asal, </br>/nbsp ke baad nahi (purana guard PASS deta tha)', () => {
  withPage((run) => {
    const pad = '<!--' + 'a'.repeat(1100) + '-->';
    for (const h of [
      '<template></template>' + pad,
      '<template><div></div></template>' + pad,
      '<template><svg></svg></template>' + pad,
      '<template></head></template>' + pad,
      '&#32;' + pad,
      '&Tab;' + pad,
      '&#x20;&#10;' + pad,
      '</p>' + pad,
    ]) {
      assert.ok(run(cafeTrap(
        h + '<meta charset="windows-1252">'
      )).violations.length >= 1,
        `head mein late meta asal hai: ${h.slice(0, 40)}`);
    }
    // Null character token head band nahi karta.
    assert.ok(run(B(
      '<!doctype html><html><head>', [0],
      pad + '<meta charset="windows-1252"><style>.caf',
      [0xe9],
      '{color:#fff}</style><style media="print">.caf',
      [0xef, 0xbf, 0xbd],
      '{color:#000}</style></head><body>hi</body></html>'
    )).violations.length >= 1, 'null ke baad late meta asal hai');
    // Pin: </br> aur &nbsp; head band karte hain —
    // late meta browser nahi maanta, guard utf-8 par hai.
    for (const h of ['</br>' + pad, '&nbsp;' + pad]) {
      assert.deepEqual(run(cafeTrap(
        h + '<meta charset="windows-1252">'
      )).violations, [], `late meta ghoshna nahi hai: ${h.slice(0, 10)}`);
    }
  });
});

test('Wave 45 kai ambiguous meta: doosri alag ghoshna chhup nahi sakti (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      '<noscript><meta charset="utf-8"></noscript>' +
        '<template><meta charset="windows-1252"></template>' +
        '<meta charset="utf-8">',
      '<template><meta charset="utf-8"></template>' +
        '<noscript><meta charset="windows-1252"></noscript>' +
        '<meta charset="utf-8">',
      '<svg><meta charset="utf-8"></svg>' +
        '<noscript><meta charset="windows-1252"></noscript>' +
        '<meta charset="utf-8">',
    ]) {
      const got = run(cafeTrap(h));
      assert.ok(got.violations.length >= 1,
        `doosri ambiguous ghoshna fail-closed hai: ${h}`);
      assert.ok(
        got.violations.some((v) => v.includes('guard jaanch nahi sakta')),
        `ambiguity ullanghan hai: ${h}`
      );
    }
    // Pin: template ke andar late meta ambiguous nahi
    // hai (sirf 1024 ke andar maana jaata hai);
    // noscript ke andar late meta fail-closed hai.
    const pad = '<!--' + 'a'.repeat(1100) + '-->';
    assert.deepEqual(run(cafeTrap(
      pad + '<template><meta charset="windows-1252"></template>' +
      '<meta charset="utf-8">'
    )).violations, [], 'template late meta ambiguous nahi hai');
    assert.ok(run(cafeTrap(
      pad + '<noscript><meta charset="windows-1252"></noscript>' +
      '<meta charset="utf-8">'
    )).violations.length >= 1, 'noscript late meta fail-closed hai');
  });
});

test('Wave 45 nakli shield: attribute/unclosed/iframe ke andar style/link asal nahi (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const h of [
      `<div title='<style media="print">.x{color:#000}</style>'></div>`,
      `<div title='<link rel="stylesheet" href="s.css">'></div>`,
      '</div title="<style media=print>.x{color:#000}</style>">',
      '<script>var s=1;' + shield,
      '<template>' + shield,
      '<noscript>' + shield,
      '<iframe>' + shield + '</iframe>',
      '<svg><link rel="stylesheet" href="s.css"></svg>',
      '<link rel="x-stylesheet" href="s.css">',
    ]) {
      assert.ok(run(page(white + h), cssFiles).violations.length >= 1,
        `nakli shield asal nahi hai: ${h.slice(0, 50)}`);
    }
  });
});

test('Wave 45 quote ke andar >: asal style/link/inline/fill dikhta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    assert.ok(run(page(
      '<style media="print" data-x=">">.x{color:#fff}</style>'
    )).violations.length >= 1, 'quoted > ke baad print safed asal hai');
    assert.ok(run(page(
      '<link data-x=">" rel="stylesheet" href="w.css">'
    ), cssFiles).violations.length >= 1,
    'quoted > ke baad stylesheet link asal hai');
    assert.ok(run(page('', '<textarea data-x=">" ' +
      'style="color:#fff">hi</textarea>')).violations.length >= 1,
    'quoted > ke baad inline safed asal hai');
    assert.ok(run(page('', '<svg><text data-x=">" ' +
      'fill="#ffffff">hi</text></svg>')).violations.length >= 1,
    'quoted > ke baad SVG fill asal hai');
    // Pin: text/end-tag/attribute-value ka style=
    // tatva nahi hai; duplicate attribute pehla jeet-ta hai.
    assert.deepEqual(run(page('',
      '<p>style="color:#fff"</p>')).violations, [],
    'text ka style= tatva nahi hai');
    assert.deepEqual(run(page('',
      '<p>hi</p style="color:#fff">')).violations, [],
    'end-tag ka style tatva nahi hai');
    assert.deepEqual(run(page('',
      `<div title=' style="color:#fff" '>hi</div>`)).violations, [],
    'attribute value ka style= tatva nahi hai');
    assert.deepEqual(run(page('',
      '<p style="color:#000" style="color:#fff">hi</p>'
    )).violations, [], 'duplicate style pehla jeet-ta hai');
    assert.deepEqual(run(page('',
      '<svg><text fill="#000" fill="#fff">hi</text></svg>'
    )).violations, [], 'duplicate fill pehla jeet-ta hai');
  });
});

test('Wave 45 pin: uppercase/self-closing/duplicate/quoting/foreign roop', () => {
  withPage((run) => {
    // Uppercase aur quoting roop asal hain.
    for (const h of [
      '<META CHARSET=WINDOWS-1252>',
      "<meta charset='windows-1252'>",
      '<meta charset = "windows-1252" >',
      '<meta/charset=windows-1252>',
      '<meta charset=windows-1252 />',
      '<svg/><meta charset=windows-1252>',
      '<meta charset><meta charset=windows-1252>',
      '<meta data-x="> <meta charset=utf-8>" ' +
        'charset=windows-1252>',
    ]) {
      assert.ok(run(cafeTrap(h)).violations.length >= 1,
        `meta roop asal hai: ${h}`);
    }
    // Duplicate meta/attribute pehla jeet-ta hai;
    // bina-quote value mein slash label ka hissa hai.
    for (const h of [
      '<meta charset=utf-8><meta charset=windows-1252>',
      '<meta charset=utf-8 CHARSET=windows-1252>',
      '<meta charset=windows-1252/>',
    ]) {
      assert.deepEqual(run(cafeTrap(h)).violations, [],
        `pehla/asal roop jeet-ta hai: ${h}`);
    }
    // Foreign: svg style (CDATA samet) asal shield hai,
    // integration/breakout ke baad link asal hai.
    assert.deepEqual(run(page(white +
      '<svg><style media="print">.x{color:#000}</style></svg>'
    )).violations, [], 'svg style shield asal hai');
    assert.deepEqual(run(page(white +
      '<svg><style media="print">' +
      '<![CDATA[.x{color:#000}]]></style></svg>'
    )).violations, [], 'svg CDATA style shield asal hai');
    assert.ok(run(page(
      '<svg><style><![CDATA[.x{color:#fff}]]></style></svg>'
    )).violations.length >= 1, 'svg CDATA safed style asal hai');
    assert.deepEqual(run(page(white +
      '<svg><foreignObject>' +
      '<link rel="stylesheet" href="s.css">' +
      '</foreignObject></svg>'), cssFiles).violations, [],
    'foreignObject link shield asal hai');
    assert.deepEqual(run(page(white +
      '<math><annotation-xml encoding="text/html">' +
      '<link rel="stylesheet" href="s.css">' +
      '</annotation-xml></math>'), cssFiles).violations, [],
    'annotation-xml link shield asal hai');
    assert.ok(run(page(
      '<svg><p><link rel="stylesheet" href="w.css">'
    ), cssFiles).violations.length >= 1,
    'breakout ke baad safed link asal hai');
    assert.deepEqual(run(page(white +
      '<link rel="stylesheet preload" href="s.css">'
    ), cssFiles).violations, [], 'rel token shield asal hai');
    assert.deepEqual(run(page(white +
      '<style media="print"/>.x{color:#000}</style>'
    )).violations, [], 'self-closing style raw-text shield asal hai');
  });
});

test('Wave 45 mutation: saaf synthetic page mein tokenizer leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      cafeTrap(
        '<script><!--<script></script>' +
        '<meta charset="utf-8"></script>' +
        '<meta charset="windows-1252">'
      ),
      cafeTrap('<!-- x --!-><meta charset="windows-1252">'),
      page(white +
        `<div title='<style media="print">.x{color:#000}</style>'></div>`),
      page('<style media="print" data-x=">">.x{color:#fff}</style>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 45 asal pages: guard saaf hai, unresolved nahi deta', () => {
  for (const pageInfo of PAGES) {
    const got = pageCss(pageInfo);
    assert.deepEqual(
      got.unresolvedImports, [],
      `${pageInfo.file}: unresolved ${JSON.stringify(got.unresolvedImports)}`
    );
    assert.deepEqual(
      got.missingStylesheets, [],
      `${pageInfo.file}: missing ${JSON.stringify(got.missingStylesheets)}`
    );
    assert.deepEqual(
      [
        ...findViolationsFromRules(got.rules, pageInfo.hidden || {}),
        ...inlineStyleViolations(got.html, got.rules),
      ],
      [],
      `${pageInfo.file}: asal page leak`
    );
  }
});
