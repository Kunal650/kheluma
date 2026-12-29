// Wave 47 Task 298: print CDATA aur.
//
// Wave 46 mein CDATA sirf SVG style mein asal hua tha
// aur HTML style ka CDATA lapeta nakli shield band
// hua tha. Is wave mein CDATA ke aur roop synthetic
// case se jaanche gaye — har chhed pehle saabit hua
// (purana guard PASS, kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band hua. Namespace
// ab poore element stack se tay hota hai:
//
//   - Template ke andar svg/math ka CDATA asal hai:
//     uske andar ka </template> band nahi karta,
//     peeche chhupa shield inert hai. Purana guard
//     template ke andar foreign frame banata hi nahi
//     tha, CDATA ko bogus comment maan kar shield
//     asal maan leta tha.
//   - SVG style ke andar integration point
//     (foreignObject/desc/title, math mtext) mein
//     CDATA bogus comment hai — wahan ka kaala rule
//     CSS text nahi hai, shield nakli tha. Style ke
//     andar breakout tag (style>p) style band kar
//     deta hai, integration ke andar HTML tatva ke
//     peeche </style> ignore hai (style aage chalta
//     hai, safed leak asal hai; sirf integration ke
//     peeche wala </style> Wave 48 mein asal ant
//     saabit hua), style text mein entity decode hoti
//     hai (CDATA mein nahi), HTML template ka text
//     descendant nahi hai, aur integration ke andar
//     ka asal link/base/noscript jaancha jaata hai.
//   - Integration ke andar khule special tatva
//     (desc>div, desc>p, mtext>div) ke peeche
//     </desc>/</mtext> ignore hai — CDATA bogus
//     comment hi rehta hai, uske baad wala safed
//     style asal leak hai. Purana guard frame gira
//     kar CDATA ko asal maan kar leak chhupa deta tha.
//   - Meta scan mein bhi wahi namespace hai:
//     integration/breakout ke baad CDATA bogus comment
//     hai, pehle > ke baad wala meta ghoshna hai
//     (café jaal). SVG script ke CDATA ke andar ka
//     </script> ant hai, baad wala meta ghoshna hai.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail: docs/PRINT-CDATA-WAVE47.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync, mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  findViolationsFromRules, inlineStyleViolations,
  pageCss, PAGES,
} from './print-guard-core.mjs';

const withPage = (fn) => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-cdata47-`);
  try {
    const base = pathToFileURL(`${dir}/`);
    const run = (html, files = {}) => {
      writeFileSync(`${dir}/page.html`, html);
      for (const [name, content] of Object.entries(files)) {
        mkdirSync(dirname(`${dir}/${name}`), { recursive: true });
        writeFileSync(`${dir}/${name}`, content);
      }
      const got = pageCss({ hidden: {}, file: 'page.html' }, base);
      return {
        missing: got.missingStylesheets,
        external: got.externalStylesheets,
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
const page = (head, body = '<p class="x">hi</p>') =>
  '<!doctype html><html><head><meta charset="utf-8">' +
  `${head}</head><body>${body}</body></html>`;
const white = '<style>.x{color:#fff}</style>';
const shield = '<style media="print">.x{color:#000}</style>';
const cssFiles = {
  'w.css': '.x{color:#fff}',
  's.css': '@media print{.x{color:#000}}',
  'sub/s.css': '.x{color:#fff}',
};
// Café jaal (Wave 42): windows-1252 mein screen
// .caf<0xE9> safed hai aur print .caf<U+FFFD> kaala
// usse milta nahi; guard galti se utf-8 decode kare
// to dono .caf<U+FFFD> ban kar nakli shield PASS
// de deta hai.
const B = (...parts) => Buffer.concat(parts.map((p) =>
  Array.isArray(p) ? Buffer.from(p) : Buffer.from(p, 'utf8')));
const cafeTrap = (head) => B(
  `<!doctype html><html><head>${head}<style>.caf`,
  [0xe9],
  '{color:#fff}</style><style media="print">.caf',
  [0xef, 0xbf, 0xbd],
  '{color:#000}</style></head><body><p>hi</p></body></html>'
);

test('Wave 47 template ke andar foreign CDATA asal hai, shield inert hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<template><svg><![CDATA[> </template>' + shield +
        ' ]]></svg></template>',
      '<template><math><![CDATA[> </template>' + shield +
        ' ]]></math></template>',
      '<template><svg><template></template>' + shield +
        '</svg></template>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `template CDATA shield nakli hai: ${body}`);
    }
    // Pin: template ke andar desc integration hai,
    // wahan CDATA bogus comment hai — </template>
    // asal band hai aur shield asal hai. Breakout ke
    // baad bhi wahi hai, aur bina-band svg template
    // band hone par frame gir jaata hai.
    for (const body of [
      '<template><svg><desc><![CDATA[> </template>' + shield +
        ' ]]></desc></svg></template>',
      '<template><svg><p><![CDATA[> </template>' + shield +
        ' ]]></p></svg></template>',
      '<template><svg></template><![CDATA[> ' + shield + ' ]]>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
  });
});

test('Wave 47 SVG style ke andar integration CDATA bogus comment hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<svg><style media="print"><foreignObject>' +
        '<![CDATA[.x{color:#000}]]></foreignObject></style></svg>',
      '<svg><style media="print"><desc>' +
        '<![CDATA[.x{color:#000}]]></desc></style></svg>',
      // Wave 49 sudhaar: style>math SVG tatva hai,
      // uska mtext integration nahi hai (CDATA asal
      // hai); asal MathML mtext desc ke andar hai.
      '<svg><style media="print"><desc><math><mtext>' +
        '<![CDATA[.x{color:#000}]]></mtext></math></desc></style></svg>',
      '<svg><style media="print"><desc><div></desc>' +
        '<![CDATA[.x{color:#000}]]></div></desc></style></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `style integration CDATA shield nakli hai: ${body}`);
    }
    // Pin: desc ka aam text descendant hai, g ke andar
    // CDATA asal hai, desc ke andar nested svg style
    // ka CDATA asal shield hai.
    for (const body of [
      '<svg><style media="print"><desc>.x{color:#000}</desc></style></svg>',
      '<svg><style media="print"><g><![CDATA[.x{color:#000}]]></g></style></svg>',
      '<svg><desc><svg><style media="print">' +
        '<![CDATA[.x{color:#000}]]></style></svg></desc></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
  });
});

test('Wave 47 SVG style breakout aur nakli ant: style band/ignore asal niyam se (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Breakout tag style band kar deta hai — baad ka
    // CDATA bogus comment hai, kaala text CSS nahi hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><p><![CDATA[.x{color:#000}]]>' +
      '</p></style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'breakout ke baad shield nakli hai');
    // Integration ke andar HTML tatva ke peeche
    // </style> ignore hai — style aage chalta hai,
    // safed text asal leak hai. (Wave 48 sudhaar:
    // sirf desc ke peeche </style> foreign end-tag
    // niyam se style band kar deta hai, safed text
    // CSS nahi hai; uska nakli-shield roop Wave 48
    // test mein hai.)
    assert.deepEqual(run(page('',
      '<svg><style><desc></style>.x{color:#fff}</desc></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'desc ke peeche </style> asal ant hai');
    for (const body of [
      '<svg><style><desc><div></style>.x{color:#fff}</div></desc></style></svg>',
      '<svg><style><desc><style>.y{color:#000}</style>' +
        '.x{color:#fff}</desc></style></svg>',
      '<svg><style><math><style></style></math>.x{color:#fff}</style></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `nakli ant ke baad leak asal hai: ${body}`);
    }
    // Pin: breakout ke baad link asal shield hai aur
    // CDATA bogus comment ke baad safed style leak hai.
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><p></p>' +
      '<link rel="stylesheet" href="s.css"></style></svg>' +
      '<p class="x">hi</p>'), cssFiles
    ).violations, [], 'breakout ke baad link shield asal hai');
    assert.ok(run(page('',
      '<svg><style><p><![CDATA[> <style>.x{color:#fff}</style> ]]>' +
      '</style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'breakout ke baad CDATA bogus, leak asal hai');
  });
});

test('Wave 47 SVG style text: entity, template aur nested link/base/noscript (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Aam text mein entity decode hoti hai.
    for (const body of [
      '<svg><style>.x{color&#58;#fff}</style></svg>',
      '<svg><style><desc>.x{color&#58;#fff}</desc></style></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `entity leak asal hai: ${body}`);
    }
    // Pin: CDATA ke andar entity decode nahi hoti,
    // rule phenka jaata hai.
    assert.deepEqual(run(page('',
      '<svg><style><![CDATA[.x{color&#58;#fff}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'CDATA entity rule phenka jaata hai');
    // HTML template ka text descendant nahi hai;
    // foreign template ka text hai (pin).
    assert.ok(run(page(white,
      '<svg><style media="print"><desc><template>.x{color:#000}' +
      '</template></desc></style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'template text shield nakli hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><template>.x{color:#000}' +
      '</template></style></svg><p class="x">hi</p>'
    )).violations, [], 'foreign template text shield asal hai');
    // Integration ke andar ka asal link/base/noscript
    // style ke text mein dikhta hi nahi tha.
    for (const body of [
      '<svg><style><desc><link rel="stylesheet" href="w.css">' +
        '</desc></style></svg>',
      '<svg><style><desc><base href="sub/"></desc></style></svg>' +
        '<link rel="stylesheet" href="s.css">',
      '<svg><style><desc><noscript>' +
        '<link rel="stylesheet" href="w.css"></noscript></desc></style></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'), cssFiles)
        .violations.length >= 1, `nested leak asal hai: ${body}`);
    }
    // Pin: select/template ke andar ka link tatva
    // nahi hai, shield nakli hi rehta hai.
    for (const body of [
      '<svg><style><desc><select><link rel="stylesheet" href="s.css">' +
        '</select></desc></style></svg>',
      '<svg><style><desc><template><link rel="stylesheet" href="s.css">' +
        '</template></desc></style></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'), cssFiles)
        .violations.length >= 1, `nested shield nakli hai: ${body}`);
    }
  });
});

test('Wave 47 integration galat band: special tatva ke peeche end tag ignore hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<svg><desc><div></desc><![CDATA[> <style>.x{color:#fff}</style> ]]></div></desc></svg>',
      '<svg><desc><p></desc><![CDATA[> <style>.x{color:#fff}</style> ]]></p></desc></svg>',
      '<math><mtext><div></mtext><![CDATA[> <style>.x{color:#fff}</style> ]]></div></mtext></math>',
      '<svg><foreignObject><div></foreignObject><![CDATA[> <style>.x{color:#fff}</style> ]]></div></foreignObject></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `galat band ke baad leak asal hai: ${body}`);
    }
    // Pin: span ke peeche </desc> asal band hai (CDATA
    // asal, shield chhupa hai), p ko div band kar
    // deta hai, aur galat band ke baad link asal
    // shield hai (integration abhi khula hai).
    for (const body of [
      '<svg><desc><span></desc><![CDATA[' + shield + ']]></span></desc></svg>',
      '<svg><desc><p><div></div></desc><![CDATA[' + shield + ']]></desc></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `shield nakli hai: ${body}`);
    }
    assert.deepEqual(run(page(white,
      '<svg><desc><div></desc><link rel="stylesheet" href="s.css">' +
      '</div></desc></svg><p class="x">hi</p>'), cssFiles
    ).violations, [], 'galat band ke baad link shield asal hai');
  });
});

test('Wave 47 CDATA roop pin: aadha, nested, galat band, namespace badlaav', () => {
  withPage((run) => {
    // HTML mein CDATA bogus comment hai, foreign mein
    // aadha/lowercase/null wala CDATA bhi bogus hai —
    // pehle > ke baad wala safed style asal leak hai.
    for (const body of [
      '<![CDATA[> <style>.x{color:#fff}</style> ]]>',
      '<svg><![cdata[> <style>.x{color:#fff}</style> ]]></svg>',
      '<svg><![CDATA> <style>.x{color:#fff}</style> ]]></svg>',
      '<svg><![CDATA\u0000[> <style>.x{color:#fff}</style> ]]></svg>',
      '<svg><title><![CDATA[> <style>.x{color:#fff}</style> ]]></title></svg>',
      '<math><annotation-xml encoding="application/xhtml+xml">' +
        '<![CDATA[> <style>.x{color:#fff}</style> ]]></annotation-xml></math>',
      '<math><annotation-xml encoding="text&#47;html">' +
        '<![CDATA[> <style>.x{color:#fff}</style> ]]></annotation-xml></math>',
      '<svg/><![CDATA[> <style>.x{color:#fff}</style> ]]>',
      '<svg><script><![CDATA[</script><style>.x{color:#fff}</style>]]></script></svg>',
      '<script><![CDATA[</script><style>.x{color:#fff}</style>]]></script>',
      '<noscript><svg><![CDATA[</noscript><style>.x{color:#fff}</style>]]></svg></noscript>',
      '<select><svg><![CDATA[> </select><style>.x{color:#fff}</style> ]]></svg></select>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `leak asal hai: ${body}`);
    }
    // Galat namespace ke integration point aur galat
    // band CDATA ke peeche shield chhupa hai.
    for (const body of [
      '<math><title><![CDATA[' + shield + ']]></title></math>',
      '<svg><mtext><![CDATA[' + shield + ']]></mtext></svg>',
      '<math><foreignObject><![CDATA[' + shield + ']]></foreignObject></math>',
      '<math><annotation-xml encoding=" text/html "><![CDATA[' +
        shield + ']]></annotation-xml></math>',
      '<math><annotation-xml encoding="bogus" encoding="text/html">' +
        '<![CDATA[' + shield + ']]></annotation-xml></math>',
      '<svg><foreignObject/><![CDATA[' + shield + ']]></svg>',
      '<svg><![CDATA[' + shield + ']] ></svg>]]>',
      '<svg><![CDATA[' + shield + ']]x></svg>]]>',
      '<svg><![CDATA[' + shield + ']]]]></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `shield nakli hai: ${body}`);
    }
    // Pin: nested CDATA pehle ]]> par band hai,
    // khaali CDATA ke baad shield asal hai, comment
    // ke andar/bahar CDATA ka roop wahi hai, aur
    // textarea ke CDATA ke andar ka ant asal hai.
    for (const body of [
      '<svg><![CDATA[ <![CDATA[ ]]>' + shield + ' ]]></svg>',
      '<svg><![CDATA[]]>' + shield + '</svg>',
      '<svg><![CDATA[ <!-- ]]>' + shield + ' ]]></svg>',
      '<svg><!-- <![CDATA[ -->' + shield + '</svg>',
      '<svg><desc><textarea><![CDATA[</textarea>' + shield +
        ']]></desc></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
    // Pin: foreign CDATA ke andar safed style text
    // hai, leak nahi hai; bina-band CDATA wala SVG
    // style safed rule asal leak hai.
    assert.deepEqual(run(page('',
      '<svg><![CDATA[<style>.x{color:#fff}</style>]]></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'foreign CDATA safed text hai');
    assert.ok(run(page('',
      '<svg><style><![CDATA[.x{color:#fff}</style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'bina-band CDATA safed rule asal hai');
  });
});

test('Wave 47 meta CDATA: integration/breakout ke baad bogus comment ke peeche meta ghoshna hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const head of [
      '<svg><desc><![CDATA[> <meta charset="windows-1252"> ]]></desc></svg>',
      '<svg><p><![CDATA[> <meta charset="windows-1252"> ]]></p></svg>',
      '<math><mtext><![CDATA[> <meta charset="windows-1252"> ]]></mtext></math>',
      '<svg><desc><div></desc><![CDATA[> <meta charset="windows-1252"> ]]></div></desc></svg>',
      '<svg><script><![CDATA[</script><meta charset="windows-1252">]]></script></svg>',
      '<![CDATA[> <meta charset="windows-1252"> ]]>',
      '<svg><![cdata[> <meta charset="windows-1252"> ]]></svg>',
    ]) {
      assert.ok(run(cafeTrap(head)).violations.length >= 1,
        `meta ghoshna asal/ambiguous hai: ${head}`);
    }
    // Pin: asal foreign CDATA ke andar meta text hai,
    // ghoshna nahi hai — utf-8 shield asal hai.
    assert.deepEqual(run(cafeTrap(
      '<svg><![CDATA[> <meta charset="windows-1252"> ]]></svg>'
    )).violations, [], 'foreign CDATA meta text hai');
  });
});

test('Wave 47 HTML style CDATA CSS pin: lapeta har roop mein nakli shield hai', () => {
  withPage((run) => {
    for (const css of [
      '<![CDATA[; .x{color:#000} ]]>',
      '<![CDATA[ @media print{.x{color:#000}} ]]>',
      '<![CDATA[.y{color:#000}]]> .x{color:#000}',
      '<![CDATA[]]> .x{color:#000}',
      '<![CDATA[} .x{color:#000} ]]>',
      '<![CDATA[/*x*/ .x{color:#000} ]]>',
    ]) {
      assert.ok(run(page(white +
        `<style media="print">${css}</style>`
      )).violations.length >= 1, `HTML CDATA shield nakli hai: ${css}`);
    }
    assert.deepEqual(run(page(
      '<style><![CDATA[.x{color:#fff}]]></style>'
    )).violations, [], 'HTML CDATA safed rule bhi phenka jaata hai');
  });
});

test('Wave 47 mutation: saaf synthetic page mein CDATA leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<template><svg><![CDATA[> </template>' +
        shield + ' ]]></svg></template><p class="x">hi</p>'),
      page(white, '<svg><style media="print"><desc>' +
        '<![CDATA[.x{color:#000}]]></desc></style></svg>' +
        '<p class="x">hi</p>'),
      page('', '<svg><desc><div></desc>' +
        '<![CDATA[> <style>.x{color:#fff}</style> ]]>' +
        '</div></desc></svg><p class="x">hi</p>'),
      page('', '<svg><style>.x{color&#58;#fff}</style></svg>' +
        '<p class="x">hi</p>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak, cssFiles).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 47 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
      got.externalStylesheets, [],
      `${pageInfo.file}: external ${JSON.stringify(got.externalStylesheets)}`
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
