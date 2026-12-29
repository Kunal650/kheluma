// Wave 49 Task 309: print namespace aur —
// cross-nested svg/math.
//
// Foreign tatva ke andar <math>/<svg> token apna
// namespace nahi laata, parent ka namespace leta
// hai: svg>math SVG tatva hai (uske andar mtext/
// mi/annotation-xml integration nahi hain, style
// SVG style hai) aur math>svg MathML tatva hai
// (uske andar desc/title/foreignObject integration
// nahi hain, style MathML style hai). Sirf HTML/
// integration jagah mein svg/math apne namespace
// ke hain (desc>math MathML, mtext>svg SVG), aur
// MathML annotation-xml ke andar <svg> hamesha SVG
// hai (encoding kuch bhi ho).
//
// Purana guard token naam se namespace maan leta
// tha, isliye har chhed synthetic case se saabit
// hua (purana guard PASS, kagaz par safed
// chhapta), phir test/print-guard-core.mjs mein
// band hua:
//   - svg>math>mtext aur math>svg>desc ke andar
//     link/style shield asal maan liya jaata tha,
//     CDATA bogus comment maan kar uske peeche
//     chhupa shield bhi asal tha.
//   - math>svg>style ka kaala shield asal tha,
//     svg>math>style ka safed leak dikhta hi
//     nahi tha.
//   - Template ke andar svg>math>mtext CDATA ke
//     andar ka </template> band kar deta tha aur
//     peeche chhupa shield asal maan liya jaata
//     tha; SVG style ke andar math>mtext CDATA
//     ka safed rule adrishya tha.
//   - mglyph ke andar svg>desc ka link shield
//     asal tha (mglyph MathML hai, svg MathML
//     tatva hai, desc integration nahi hai).
// Wave 47 ka ek aur Wave 48 ke teen case isi galat
// dhaarana par the, woh sudhaare gaye (style>math>
// mtext CDATA asal hai, style>math>mtext>mglyph>p
// breakout style band karta hai, math>svg>desc
// style MathML hai leak nahi hai, math>style>svg>
// style shield nakli hai).
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-NAMESPACE-WAVE49.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-ns49-`);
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
const link = '<link rel="stylesheet" href="s.css">';
const cssFiles = {
  'w.css': '.x{color:#fff}',
  's.css': '@media print{.x{color:#000}}',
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

test('Wave 49 cross-nested svg/math: mtext/desc integration nahi hai, link/CDATA shield nakli hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const ip of ['mi', 'mo', 'mn', 'ms', 'mtext']) {
      assert.ok(run(page(white,
        `<svg><math><${ip}>${link}</${ip}></math></svg>` +
        '<p class="x">hi</p>'), cssFiles
      ).violations.length >= 1, `svg>math>${ip} link nakli hai`);
      assert.ok(run(page(white,
        `<svg><math><${ip}><![CDATA[> ${shield} ]]>` +
        `</${ip}></math></svg><p class="x">hi</p>`
      )).violations.length >= 1, `svg>math>${ip} CDATA shield chhupa hai`);
    }
    for (const ip of ['desc', 'title', 'foreignObject']) {
      assert.ok(run(page(white,
        `<math><svg><${ip}>${link}</${ip}></svg></math>` +
        '<p class="x">hi</p>'), cssFiles
      ).violations.length >= 1, `math>svg>${ip} link nakli hai`);
      assert.ok(run(page(white,
        `<math><svg><${ip}><![CDATA[> ${shield} ]]>` +
        `</${ip}></svg></math><p class="x">hi</p>`
      )).violations.length >= 1, `math>svg>${ip} CDATA shield chhupa hai`);
    }
    // Annotation-xml bhi parent namespace se hai:
    // svg>math ke andar woh SVG tatva hai, encoding
    // text/html ho tab bhi integration nahi hai.
    assert.ok(run(page(white,
      '<svg><math><annotation-xml encoding="text/html">' +
      link + '</annotation-xml></math></svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'svg>math>annotation-xml link nakli hai');
    // Dohra cross bhi parent namespace hi rakhta hai,
    // aur mglyph ke andar svg MathML tatva hai.
    for (const body of [
      '<svg><svg><math><mtext>' + link + '</mtext></math></svg></svg>',
      '<math><math><svg><desc>' + link + '</desc></svg></math></math>',
      '<math><mtext><mglyph><svg><desc>' + link +
        '</desc></svg></mglyph></mtext></math>',
      '<svg><desc><svg><math><mtext>' + link +
        '</mtext></math></svg></desc></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `cross link nakli hai: ${body}`);
    }
  });
});

test('Wave 49 pin: integration/annotation ke andar svg/math apne namespace ka hai, cross ke andar asal integration bhi hai', () => {
  withPage((run) => {
    for (const body of [
      // Integration point ke andar token apna
      // namespace laata hai.
      '<svg><desc><math><mtext>' + link + '</mtext></math></desc></svg>',
      '<svg><title><math><mtext>' + link + '</mtext></math></title></svg>',
      '<math><mtext><svg><desc>' + link + '</desc></svg></mtext></math>',
      '<math><mi><svg><desc>' + link + '</desc></svg></mi></math>',
      // MathML annotation-xml ke andar svg SVG hai,
      // encoding bogus ho ya text/html.
      '<math><annotation-xml encoding="bogus"><svg><desc>' +
        link + '</desc></svg></annotation-xml></math>',
      '<math><annotation-xml encoding="text/html"><svg><desc>' +
        link + '</desc></svg></annotation-xml></math>',
      '<math><annotation-xml encoding="bogus"><math><mtext>' +
        link + '</mtext></math></annotation-xml></math>',
      // Cross tatva ke andar parent namespace ka
      // integration asal hai: svg>math ke andar
      // desc/title SVG integration hai, math>svg
      // ke andar mi/mtext/annotation-xml MathML
      // integration hai.
      '<svg><math><desc>' + link + '</desc></math></svg>',
      '<svg><math><title>' + link + '</title></math></svg>',
      '<svg><math><foreignObject>' + link +
        '</foreignObject></math></svg>',
      '<math><svg><mi>' + link + '</mi></svg></math>',
      '<math><svg><mtext>' + link + '</mtext></svg></math>',
      '<math><svg><annotation-xml encoding="text/html">' +
        link + '</annotation-xml></svg></math>',
      // Mglyph ke andar math MathML hai, mtext
      // integration asal hai.
      '<math><mtext><mglyph><math><mtext>' + link +
        '</mtext></math></mglyph></mtext></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `link shield asal hai: ${body}`);
    }
  });
});

test('Wave 49 cross style/script/select/template/noscript: namespace parent se hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // math>svg>style MathML style hai: kaala shield
    // nakli hai, safed style leak bhi nahi hai.
    // svg>math>style SVG style hai: safed leak hai,
    // kaala shield asal hai.
    assert.ok(run(page(white,
      '<math><svg><style media="print">.x{color:#000}</style>' +
      '</svg></math><p class="x">hi</p>'
    )).violations.length >= 1, 'math>svg style shield nakli hai');
    assert.deepEqual(run(page('',
      '<math><svg><desc><style>.x{color:#fff}</style></desc>' +
      '</svg></math><p class="x">hi</p>'
    )).violations, [], 'math>svg>desc style MathML hai, leak nahi');
    assert.ok(run(page('',
      '<svg><math><style>.x{color:#fff}</style></math></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg>math style safed leak hai');
    assert.ok(run(page('',
      '<svg><math><mtext><style>.x{color:#fff}</style></mtext>' +
      '</math></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'svg>math>mtext style safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><math><style media="print">.x{color:#000}</style>' +
      '</math></svg><p class="x">hi</p>'
    )).violations, [], 'svg>math style shield asal hai');
    // Foreign select/template/noscript aam tatva
    // hain, andar ka style parent namespace se hai.
    for (const wrap of ['select', 'template', 'noscript']) {
      assert.deepEqual(run(page(white,
        `<svg><math><${wrap}>` +
        '<style media="print">.x{color:#000}</style>' +
        `</${wrap}></math></svg><p class="x">hi</p>`
      )).violations, [], `svg>math>${wrap} style shield asal hai`);
      assert.ok(run(page(white,
        `<math><svg><${wrap}>` +
        '<style media="print">.x{color:#000}</style>' +
        `</${wrap}></svg></math><p class="x">hi</p>`
      )).violations.length >= 1,
      `math>svg>${wrap} style shield nakli hai`);
    }
    // Script: svg>math ke andar SVG script raw-text
    // hai (shield text hai), math>svg ke andar
    // MathML script ke bachche parse hote hain par
    // andar ka style MathML hi hai (shield nakli).
    // Self-closing script dono jagah khaali hai.
    assert.ok(run(page(white,
      '<svg><math><script>' + shield + '</script></math></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg>math script shield text hai');
    assert.ok(run(page(white,
      '<math><svg><script><svg>' +
      '<style media="print">.x{color:#000}</style></svg>' +
      '</script></svg></math><p class="x">hi</p>'
    )).violations.length >= 1, 'math>svg script style shield nakli hai');
    assert.deepEqual(run(page(white,
      '<svg><math><script/>' +
      '<style media="print">.x{color:#000}</style></math></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'svg>math script khaali, shield asal hai');
    assert.ok(run(page(white,
      '<math><svg><script/>' +
      '<style media="print">.x{color:#000}</style></svg></math>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'math>svg script khaali, shield nakli hai');
    // Title/textarea cross ke andar integration
    // se hai: svg>math>title integration hai,
    // shield style asal hai; desc ke andar textarea
    // RCDATA hai, shield uske andar text hai.
    assert.deepEqual(run(page(white,
      '<svg><math><title>' + shield + '</title></math></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'svg>math>title shield asal hai');
    assert.ok(run(page(white,
      '<svg><math><desc><textarea>' + shield +
      '</textarea></desc></math></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'desc textarea shield text hai');
  });
});

test('Wave 49 SVG style ke andar cross: CDATA/link/breakout parent namespace se (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // style>math SVG tatva hai: mtext foreign hai,
    // CDATA asal hai — safed rule leak hai, kaala
    // rule asal shield hai. desc integration hai,
    // wahan CDATA bogus hai, kaala rule nakli hai.
    assert.ok(run(page('',
      '<svg><style><math><mtext>' +
      '<![CDATA[.x{color:#fff}]]></mtext></math></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style cross CDATA safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><math><mtext>' +
      '<![CDATA[.x{color:#000}]]></mtext></math></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'style cross CDATA shield asal hai');
    assert.ok(run(page(white,
      '<svg><style media="print"><math><desc>' +
      '<![CDATA[.x{color:#000}]]></desc></math></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style cross desc CDATA shield nakli hai');
    // Asal MathML mtext desc ke andar hai: wahan
    // CDATA bogus hai, kaala rule nakli shield hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><desc><math><mtext>' +
      '<![CDATA[.x{color:#000}]]></mtext></math></desc>' +
      '</style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'style desc math CDATA shield nakli hai');
    // Style ke andar cross annotation link nakli
    // hai, cross desc link asal hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><math>' +
      '<annotation-xml encoding="text/html">' + link +
      '</annotation-xml></math></style></svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'style cross annotation link nakli hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><math><desc>' + link +
      '</desc></math></style></svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'style cross desc link asal hai');
    // Breakout cross ke andar se style band kar
    // deta hai: baad wala kaala text CSS nahi hai.
    // Integration ke neeche asal MathML se breakout
    // style band nahi karta (pin).
    assert.ok(run(page(white,
      '<svg><style media="print"><math><mtext><mglyph><p>' +
      '.x{color:#000}</p></mglyph></mtext></math></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style cross breakout shield nakli hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><desc><math><mtext><mglyph><p>' +
      '.x{color:#000}</p></mglyph></mtext></math></desc>' +
      '</style></svg><p class="x">hi</p>'
    )).violations, [], 'style desc math breakout shield asal hai');
  });
});

test('Wave 49 template/meta cross: CDATA asal hai, shield/meta chhupa hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<template><svg><math><mtext><![CDATA[> </template> ' +
        shield + ' ]]></mtext></math></svg></template>',
      '<template><math><svg><desc><![CDATA[> </template> ' +
        shield + ' ]]></desc></svg></math></template>',
      '<svg><template><math><mtext><![CDATA[> ' + shield +
        ' ]]></mtext></math></template></svg>',
      '<math><template><svg><desc><![CDATA[> ' + shield +
        ' ]]></desc></svg></template></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `template cross shield chhupa: ${body}`);
    }
    // Meta scan mein bhi wahi namespace: cross
    // CDATA ke andar ka meta text hai (café jaal
    // saaf hai), asal integration CDATA bogus hai
    // aur meta ghoshna ambiguous hai.
    const meta = '<meta charset="windows-1252">';
    for (const head of [
      `<svg><math><mtext><![CDATA[> ${meta} ]]></mtext></math></svg>`,
      `<math><svg><desc><![CDATA[> ${meta} ]]></desc></svg></math>`,
    ]) {
      assert.deepEqual(run(cafeTrap(head)).violations, [],
        `cross CDATA meta text hai: ${head}`);
    }
    for (const head of [
      `<svg><math><desc><![CDATA[> ${meta} ]]></desc></math></svg>`,
      `<math><svg><mtext><![CDATA[> ${meta} ]]></mtext></svg></math>`,
      '<svg><desc><math><mtext><![CDATA[> ' + meta +
        ' ]]></mtext></math></desc></svg>',
      '<math><annotation-xml encoding="bogus"><svg><desc>' +
        '<![CDATA[> ' + meta +
        ' ]]></desc></svg></annotation-xml></math>',
    ]) {
      assert.ok(run(cafeTrap(head)).violations.length >= 1,
        `integration CDATA meta ghoshna hai: ${head}`);
    }
  });
});

test('Wave 49 breakout/self-closing/color cross pin', () => {
  withPage((run) => {
    // Breakout cross foreign se bahar nikaalta hai,
    // andar ka shield asal hai.
    for (const body of [
      '<svg><math><mtext><p>' + shield + '</p></mtext></math></svg>',
      '<math><svg><desc><font color="black">' + shield +
        '</font></desc></svg></math>',
      '<svg><math><annotation-xml encoding="text/html"><div>' +
        shield + '</div></annotation-xml></math></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `breakout shield asal hai: ${body}`);
    }
    // Self-closing cross integration khaali hai,
    // uske baad wala link foreign hi rehta hai.
    for (const body of [
      '<svg><math><desc/>' + link + '</math></svg>',
      '<math><svg><mi/>' + link + '</svg></math>',
      '<svg><math/><mtext>' + link + '</mtext></svg>',
      '<math><svg/><desc>' + link + '</desc></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `self-closing ke baad link nakli hai: ${body}`);
    }
    // Cross tatva ka apna color presentation
    // attribute jaancha jaata hai.
    for (const body of [
      '<svg><math color="#fff"><text>hi</text></math></svg>',
      '<math><svg color="#fff"><text>hi</text></svg></math>',
      '<svg><math><desc color="#fff">hi</desc></math></svg>',
      '<math><svg><mtext color="#fff">hi</mtext></svg></math>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `cross color safed leak hai: ${body}`);
    }
    assert.deepEqual(run(page('',
      '<svg><math color="#000"><text>hi</text></math></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'cross kaala color saaf hai');
  });
});

test('Wave 49 mutation: saaf synthetic page mein cross-namespace leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<svg><math><mtext>' + link +
        '</mtext></math></svg><p class="x">hi</p>'),
      page(white, '<math><svg><desc><![CDATA[> ' + shield +
        ' ]]></desc></svg></math><p class="x">hi</p>'),
      page(white, '<math><svg>' +
        '<style media="print">.x{color:#000}</style>' +
        '</svg></math><p class="x">hi</p>'),
      page('', '<svg><math><style>.x{color:#fff}</style>' +
        '</math></svg><p class="x">hi</p>'),
      page(white, '<template><svg><math><mtext>' +
        '<![CDATA[> </template> ' + shield +
        ' ]]></mtext></math></svg></template><p class="x">hi</p>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak, cssFiles).violations.length >= 1,
        'leak pakda');
      assert.deepEqual(run(saaf).violations, [],
        'restore ke baad pass');
    }
  });
});

test('Wave 49 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
