// Wave 51 Task 319: print annotation aur —
// annotation-xml encoding roop, math/svg
// integration point, foreignObject, desc/title ke
// andar style, mtext/mi ke andar HTML.
//
// Wave 50 mein annotation-xml breakout pop, nested
// style aur style ke andar noscript band hue the.
// Is task mein annotation/foreign-content ke aur
// kinare synthetic case se jaanche gaye. Ek chhed
// mila, pehle saabit hua (purana guard PASS, kagaz
// par safed chhapta), phir
// test/print-guard-core.mjs mein band hua:
//   - Integration point (svg desc/title/
//     foreignObject, math mi/mo/mn/ms/mtext,
//     annotation-xml encoding text/html) ke andar
//     basefont/bgsound turant band hone wale tatva
//     hain, isindex tatva banta hi nahi (browser
//     form/label/input banata hai) aur frameset
//     token ignore hai (svg/math ancestor
//     frameset-ok band kar chuka hai). Purana guard
//     in chaaron ko special tatva stack mein rakh
//     kar </desc>/</mtext>/</foreignObject>/
//     </title>/</annotation-xml> rok deta tha,
//     isliye uske baad wala foreign link shield aur
//     CDATA ke peeche chhupa shield asal maan kar
//     PASS deta tha. SVG style ke andar bhi yahi
//     tha: desc ke peeche CDATA ka safed rule
//     adrishya tha (purana PASS), kaala rule nakli
//     shield tha. Meta scan mein bhi integration
//     band na hone se CDATA ke andar ka meta text
//     ghoshna maan liya jaata tha. Foreign jagah
//     mein yehi naam aam svg/math tatva hain —
//     wahan desc/mtext integration aur andar ka
//     shield asal hi rehta hai, kuch nahi badla.
// Pin kiye gaye roop (chhed nahi the): encoding ke
// roop (TEXT/HTML aur APPLICATION/XHTML+XML asal,
// trailing-space/tab/charset-param/xlink:encoding/
// duplicate-bogus-pehle nakli, unquoted slash wala
// encoding=text/html/ integration nahi hai par
// annotation khula rehta hai), math>svg ke andar
// annotation-xml encoding asal hai, mtext/desc/
// foreignObject ke andar annotation-xml HTML tatva
// hai (encoding bina bhi link asal), svg title ke
// andar style asal hai par desc/mtext/foreignObject
// ke andar title RCDATA hai (style text hai), svg
// textarea/xmp/iframe/noframes ke andar style asal
// hai par desc ke andar xmp/iframe/noframes/
// noembed raw-text hai, math script/style ke andar
// mtext style asal hai, svg mtext style SVG
// stylesheet hai par math desc/foreignObject style
// MathML hai, select/noscript/template ke andar ka
// shield nakli/leak-only/inert hai, desc/mtext ke
// andar base href asal hai par svg base ignore hai.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-ANNOTATION-WAVE51.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-annot51-`);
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
        violations: [
          ...got.unresolvedImports,
          ...got.missingStylesheets,
          ...got.externalStylesheets,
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
const link = '<link rel="stylesheet" href="s.css">';
const cssFiles = {
  'w.css': '.x{color:#fff}',
  's.css': '@media print{.x{color:#000}}',
  'sub/s.css': '.x{color:#fff}',
};
// Café jaal (Wave 42): windows-1252 ghoshna asal ho
// to screen .caf<0xE9> safed aur print .caf<U+FFFD>
// kaala milta nahi; guard galti se utf-8 maane to
// nakli shield PASS de deta hai.
const B = (...parts) => Buffer.concat(parts.map((p) =>
  Array.isArray(p) ? Buffer.from(p) : Buffer.from(p, 'utf8')));
const cafeTrap = (head) => B(
  `<!doctype html><html><head>${head}<style>.caf`,
  [0xe9],
  '{color:#fff}</style><style media="print">.caf',
  [0xef, 0xbf, 0xbd],
  '{color:#000}</style></head><body><p>hi</p></body></html>'
);
const TOKENS = ['basefont', 'bgsound', 'isindex', 'frameset'];

test('Wave 51 chhed: integration ke andar basefont/bgsound/isindex/frameset end tag nahi rokta (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const tok of TOKENS) {
      for (const body of [
        `<svg><desc><${tok}></desc>${link}</svg>`,
        `<svg><title><${tok}></title>${link}</svg>`,
        `<svg><foreignObject><${tok}></foreignObject>${link}</svg>`,
        `<math><mtext><${tok}></mtext>${link}</math>`,
        `<math><mi><${tok}></mi>${link}</math>`,
        `<math><mo><${tok}></mo>${link}</math>`,
        `<math><mn><${tok}></mn>${link}</math>`,
        `<math><ms><${tok}></ms>${link}</math>`,
        '<math><annotation-xml encoding="text/html">' +
          `<${tok}></annotation-xml>${link}</math>`,
        `<math><mtext><${tok}></mtext>` +
          '<![CDATA[> ' + shield + ' ]]></math>',
        `<svg><desc><${tok}></desc>` +
          '<![CDATA[> ' + shield + ' ]]></svg>',
      ]) {
        assert.ok(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations.length >= 1,
        `${tok} ke baad shield nakli hai: ${body}`);
      }
      // SVG style ke andar bhi: desc band hone ke
      // baad CDATA asal hai — safed rule leak hai,
      // kaala rule asal shield hai.
      assert.ok(run(page(shield,
        `<svg><style><desc><${tok}></desc>` +
        '<![CDATA[.x{color:#fff}]]></style></svg>' +
        '<p class="x">hi</p>'
      )).violations.length >= 1,
      `${tok} style CDATA safed leak hai`);
      assert.deepEqual(run(page(white,
        `<svg><style media="print"><desc><${tok}></desc>` +
        '<![CDATA[.x{color:#000}]]></style></svg>' +
        '<p class="x">hi</p>'
      )).violations, [], `${tok} style CDATA shield asal hai`);
      // Meta scan mein bhi integration band hota
      // hai: CDATA ke andar ka meta text hai, andar
      // (band hone se pehle) CDATA bogus hai aur
      // meta ghoshna hai.
      assert.deepEqual(run(cafeTrap(
        `<math><mtext><${tok}></mtext>` +
        '<![CDATA[> <meta charset="windows-1252"> ]]></math>'
      )).violations, [], `${tok} meta CDATA text hai`);
      assert.ok(run(cafeTrap(
        `<math><mtext><${tok}>` +
        '<![CDATA[> <meta charset="windows-1252"> ]]>' +
        '</mtext></math>'
      )).violations.length >= 1,
      `${tok} meta ghoshna hai`);
    }
  });
});

test('Wave 51 pin: foreign jagah mein wahi naam aam tatva hai, integration ke andar shield asal hai', () => {
  withPage((run) => {
    for (const tok of TOKENS) {
      for (const body of [
        `<svg><desc><${tok}>${shield}</desc></svg>`,
        `<svg><${tok}><desc>${link}</desc></${tok}></svg>`,
        `<math><${tok}><mtext>${link}</mtext></${tok}></math>`,
        `<svg><desc></${tok}>${link}</desc></svg>`,
        // Div special hai: woh </desc> rokta hai,
        // token kuch bhi ho — link div ke andar
        // asal hai.
        `<svg><desc><div><${tok}></desc>${link}</svg>`,
      ]) {
        assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations, [],
        `${tok} shield asal hai: ${body}`);
      }
      // Annotation ke andar token MathML tatva hai:
      // style MathML hai (shield nakli), mtext ke
      // andar ka shield asal hai.
      assert.ok(run(page(white,
        `<math><annotation-xml><${tok}>${shield}` +
        `</${tok}></annotation-xml></math><p class="x">hi</p>`
      )).violations.length >= 1,
      `${tok} annotation style nakli hai`);
      assert.deepEqual(run(page(white,
        `<math><annotation-xml><${tok}><mtext>${shield}` +
        `</mtext></${tok}></annotation-xml></math>` +
        '<p class="x">hi</p>'
      )).violations, [], `${tok} annotation mtext shield asal hai`);
    }
    // Form ke andar isindex ignore hai, form khud
    // </desc> rokta hai — link asal hai.
    assert.deepEqual(run(page(white,
      '<svg><desc><form><isindex></desc>' + link +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'form isindex link asal hai');
  });
});

test('Wave 51 annotation-xml encoding roop pin', () => {
  withPage((run) => {
    for (const body of [
      '<math><annotation-xml encoding="TEXT/HTML">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding="APPLICATION/XHTML+XML">' +
        link + '</annotation-xml></math>',
      '<math><annotation-xml encoding=text/html>' + link +
        '</annotation-xml></math>',
      "<math><annotation-xml encoding='text/html'>" + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding="text&sol;html">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml/encoding="text/html">' + link +
        '</annotation-xml></math>',
      '<math><svg><annotation-xml encoding="text/html">' + link +
        '</annotation-xml></svg></math>',
      // Integration ke andar annotation-xml HTML
      // tatva hai: encoding bina bhi link asal hai.
      '<math><mtext><annotation-xml>' + link +
        '</annotation-xml></mtext></math>',
      '<svg><desc><annotation-xml>' + link +
        '</annotation-xml></desc></svg>',
      '<svg><foreignObject><annotation-xml>' + link +
        '</annotation-xml></foreignObject></svg>',
      '<math><annotation-xml><annotation-xml ' +
        'encoding="text/html">' + link +
        '</annotation-xml></annotation-xml></math>',
      '<math><annotation-xml encoding="text/html">' +
        '<annotation-xml>' + link +
        '</annotation-xml></annotation-xml></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `shield asal hai: ${body}`);
    }
    for (const body of [
      '<math><annotation-xml encoding="text/html ">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding=" text/html">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding="&#9;text/html">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml ' +
        'encoding="text/html;charset=utf-8">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml xlink:encoding="text/html">' +
        link + '</annotation-xml></math>',
      '<math><annotation-xml ENCODING="bogus" ' +
        'encoding="text/html">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding="">' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml encoding="text&solhtml">' + link +
        '</annotation-xml></math>',
      // Unquoted slash value ka hissa hai:
      // encoding "text/html/" integration nahi hai,
      // par annotation khula hai — div breakout ke
      // baad CDATA asal hai, shield nakli hai.
      '<math><annotation-xml encoding=text/html/><div></div>' +
        '<![CDATA[> ' + shield + ' ]]></annotation-xml></math>',
      '<svg><desc:foo>' + link + '</desc:foo></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `shield nakli hai: ${body}`);
    }
  });
});

test('Wave 51 desc/title/foreignObject/mtext ke andar style pin', () => {
  withPage((run) => {
    for (const body of [
      '<svg><title>' + shield + '</title></svg>',
      '<svg><foreignObject><desc>' + shield +
        '</desc></foreignObject></svg>',
      '<svg><textarea>' + shield + '</textarea></svg>',
      '<svg><xmp>' + shield + '</xmp></svg>',
      '<svg><iframe src="x">' + shield + '</iframe></svg>',
      '<svg><noframes><desc>' + shield +
        '</desc></noframes></svg>',
      '<math><noembed><mtext>' + shield +
        '</mtext></noembed></math>',
      '<math><script><mtext>' + shield +
        '</mtext></script></math>',
      '<math><annotation-xml><style><mtext>' + shield +
        '</mtext></style></annotation-xml></math>',
      '<svg><mtext>' + shield + '</mtext></svg>',
      '<svg><select><desc>' + shield + '</desc></select></svg>',
      '<math><select><mtext>' + shield + '</mtext></select></math>',
      '<math><annotation-xml><select><mtext>' + shield +
        '</mtext></select></annotation-xml></math>',
      '<math><annotation-xml><noscript><mtext>' + shield +
        '</mtext></noscript></annotation-xml></math>',
      '<math><annotation-xml><template><mtext>' + shield +
        '</mtext></template></annotation-xml></math>',
      '<svg><template shadowrootmode="open"><desc>' + shield +
        '</desc></template></svg>',
      '<svg><desc><svg><iframe src="x">' + shield +
        '</iframe></svg></desc></svg>',
      '<svg><desc><svg><g><div></div><![CDATA[> ' + shield +
        ' ]]></desc></svg>',
      '<math><mtext><mglyph/>' + link + '</mtext></math>',
      '<math><mtext><mglyph><div></div><![CDATA[> ' + shield +
        ' ]]></mtext></math>',
      '<svg><desc a=b/>' + link + '</desc></svg>',
      '<svg><desc / >' + link + '</desc></svg>',
      '<math><annotation-xml><font color="black">' + shield +
        '</font></annotation-xml></math>',
      '<svg><body>' + link + '</svg>',
      '<svg><desc><svg><body>' + link + '</desc></svg>',
      '<math><annotation-xml><table>' + shield +
        '</table></annotation-xml></math>',
      '<svg><style media="screen"><title>' +
        '<style media="print">.x{color:#000}</style>' +
        '</title></style></svg>',
      '<svg><style media="screen"><mtext>' +
        '<style media="print">.x{color:#000}</style>' +
        '</mtext></style></svg>',
      '<svg><style media="screen"><annotation-xml>' +
        '<style media="print">.x{color:#000}</style>' +
        '</annotation-xml></style></svg>',
      '<svg><base href="sub/"></svg>' + link,
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `shield asal hai: ${body}`);
    }
    for (const t of ['mi', 'mo', 'mn', 'ms', 'mtext']) {
      assert.deepEqual(run(page(white,
        `<math><${t}>${shield}</${t}></math><p class="x">hi</p>`
      )).violations, [], `${t} style shield asal hai`);
      assert.ok(run(page(white,
        `<math><${t}><mglyph>${link}</mglyph></${t}></math>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} mglyph link nakli hai`);
    }
    for (const body of [
      '<svg><desc><title>' + shield + '</title></desc></svg>',
      '<math><mtext><title>' + shield + '</title></mtext></math>',
      '<svg><foreignObject><title>' + shield +
        '</title></foreignObject></svg>',
      '<math><textarea>' + shield + '</textarea></math>',
      '<svg><desc><xmp>' + shield + '</xmp></desc></svg>',
      '<svg><desc><iframe>' + shield + '</iframe></desc></svg>',
      '<svg><desc><noframes>' + shield +
        '</noframes></desc></svg>',
      '<svg><desc><noembed>' + shield + '</noembed></desc></svg>',
      '<math><desc>' + shield + '</desc></math>',
      '<math><foreignObject>' + shield + '</foreignObject></math>',
      '<math><mtext><select>' + shield + '</select></mtext></math>',
      '<svg><desc><select><svg><desc>' + shield +
        '</desc></svg></select></desc></svg>',
      '<math><mtext><noscript>' + shield +
        '</noscript></mtext></math>',
      '<svg><desc><template shadowrootmode="open">' + shield +
        '</template></desc></svg>',
      '<svg><desc><iframe srcdoc="x"></iframe></desc></svg>' +
        shield,
      '<math><mtext><plaintext>' + shield + '</mtext></math>',
      '<math><annotation-xml><plaintext><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<svg><desc><span></desc><![CDATA[> ' + shield +
        ' ]]></svg>',
      '<math><annotation-xml><span></annotation-xml>' +
        '<![CDATA[> ' + shield + ' ]]></math>',
      '<math><annotation-xml><svg><desc></annotation-xml>' +
        '<![CDATA[> ' + shield + ' ]]></math>',
      '<svg><desc><math><mtext></desc><![CDATA[> ' + shield +
        ' ]]></svg>',
      '<math><annotation-xml><svg><g><div></div>' +
        '<![CDATA[> ' + shield + ' ]]></annotation-xml></math>',
      '<svg><desc><math><annotation-xml><div></div>' +
        '<![CDATA[> ' + shield +
        ' ]]></annotation-xml></math></desc></svg>',
      '<svg><desc></desc foo><![CDATA[> ' + shield +
        ' ]]></svg>',
      '<math><annotation-xml><font>' + shield +
        '</font></annotation-xml></math>',
      '<math><annotation-xml><body>' + link +
        '</annotation-xml></math>',
      '<svg><style media="screen"><desc><title>' +
        '<style media="print">.x{color:#000}</style>' +
        '</title></desc></style></svg>',
      '<svg><desc><col></desc>' + link + '</svg>',
      '<svg><desc><wbr></desc>' + link + '</svg>',
      '<svg><desc><keygen></desc>' + link + '</svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `shield nakli hai: ${body}`);
    }
    // Base href integration ke andar asal hai:
    // sub/ wali safed sheet shield ke baad leak hai.
    assert.ok(run(page(shield,
      '<svg><desc><base href="sub/"></desc></svg>' + link +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'desc base safed sheet leak hai');
    assert.ok(run(page(shield,
      '<math><mtext><base href="sub/"></mtext></math>' + link +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'mtext base safed sheet leak hai');
    assert.ok(run(page(shield,
      '<math><annotation-xml><div><base href="sub/"></div>' +
      '</annotation-xml></math>' + link + '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'annotation div base safed sheet leak hai');
    // Safed leak roop: desc/mi/title style leak hai,
    // annotation/foreignObject-math style leak nahi.
    assert.ok(run(page('',
      '<svg><desc><style>.x{color:#fff}</style></desc></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'desc style safed leak hai');
    assert.ok(run(page('',
      '<math><mi><style>.x{color:#fff}</style></mi></math>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'mi style safed leak hai');
    assert.ok(run(page('',
      '<svg><title><style>.x{color:#fff}</style></title></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg title style safed leak hai');
    assert.deepEqual(run(page('',
      '<math><annotation-xml><style>.x{color:#fff}</style>' +
      '</annotation-xml></math><p class="x">hi</p>'
    )).violations, [], 'annotation style leak nahi hai');
    assert.ok(run(page('',
      '<math><annotation-xml><svg>' +
      '<style>.x{color:#fff}</style></svg></annotation-xml>' +
      '</math><p class="x">hi</p>'
    )).violations.length >= 1, 'annotation svg style leak hai');
    assert.deepEqual(run(page('',
      '<svg><foreignObject><math>' +
      '<style>.x{color:#fff}</style></math></foreignObject>' +
      '</svg><p class="x">hi</p>'
    )).violations, [], 'foreignObject math style leak nahi hai');
  });
});

test('Wave 51 mutation: saaf synthetic page mein annotation leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<svg><desc><basefont></desc>' + link +
        '</svg><p class="x">hi</p>'),
      page(white, '<math><mtext><isindex></mtext>' +
        '<![CDATA[> ' + shield + ' ]]></math>' +
        '<p class="x">hi</p>'),
      page(white,
        '<math><annotation-xml encoding="text/html">' +
        '<frameset></annotation-xml>' + link +
        '</math><p class="x">hi</p>'),
      page(shield, '<svg><style><desc><bgsound></desc>' +
        '<![CDATA[.x{color:#fff}]]></style></svg>' +
        '<p class="x">hi</p>'),
      page(white, '<svg><foreignObject><basefont>' +
        '</foreignObject>' + link +
        '</svg><p class="x">hi</p>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak, cssFiles).violations.length >= 1,
        'leak pakda');
      assert.deepEqual(run(saaf).violations, [],
        'restore ke baad pass');
    }
  });
});

test('Wave 51 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
