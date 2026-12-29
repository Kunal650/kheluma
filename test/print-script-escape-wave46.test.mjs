// Wave 46 Task 293: print script escape aur.
//
// Wave 45 mein style/link/inline asal element
// tokenizer par aaya tha. Is wave mein script/style
// raw-text escape ke aur roop, comment/CDATA/
// textarea/title ke andar nakli shield, template/
// noscript aur CSS escape ke aur kinare synthetic
// case se jaanche gaye — har chhed pehle saabit hua
// (purana guard PASS, kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band hua:
//
//   - CDATA sirf SVG style mein asal hai (mila-jula
//     text/CDATA/comment jud kar CSS banta hai, CDATA/
//     comment ke andar ka </style> ant nahi hai);
//     HTML style mein CDATA lapeta nakli shield tha.
//     MathML style/script aam foreign tatva hain,
//     SVG script/style self-closing khaali hai.
//   - Noscript raw-text hai: comment/script/textarea
//     ke andar ka </noscript> asal ant hai. Scripting
//     band mahaul ke liye andar ka style/link/inline
//     leak-only jaancha jaata hai — andar ka kaala
//     bahar ke safed ka shield kabhi nahi banta.
//   - SVG/MathML ke andar template/noscript aam
//     tatva hain, andar ka style lagta hai. Integration
//     point namespace se hai (svg foreignObject/desc/
//     title, math annotation-xml aur mtext/mi aadi);
//     math desc/title aur svg annotation-xml ka link
//     nakli shield tha, mtext ka asal link adrishya tha.
//   - Select ke andar style/link/base/meta/title/
//     noscript token ignore hote hain — wahan ka
//     shield nakli hai, title/noscript ke peeche ka
//     </select> asal ant hai. Script/template chalte
//     hain, input/textarea select band karte hain.
//   - shadowrootmode template aur iframe/object/
//     embed nested document fail-closed hain.
//   - <base href> baad wale link/@import ka raasta
//     badalta hai (pehla base jeet-ta hai, template/
//     select ke andar ka base tatva nahi hai).
//   - <font color>, <body link> aur SVG color/
//     stop-color presentation attribute jaanche
//     jaate hain. CSS top-level CDO/CDC ignore hota
//     hai, @media/@layer ke andar nahi.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-SCRIPT-ESCAPE-WAVE46.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, writeFileSync, rmSync, mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  findViolationsFromRules, findViolationsInCss,
  inlineStyleViolations, pageCss, PAGES,
} from './print-guard-core.mjs';

const withPage = (fn) => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-esc46-`);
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
  'sub/w.css': '@media print{.x{color:#000}}',
};

test('Wave 46 CDATA style: HTML lapeta nakli shield, SVG mila-jula leak asal (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // HTML style mein CDATA CSS text hai, browser
    // rule phenk deta hai — shield nakli hai.
    assert.ok(run(page(white +
      '<style media="print"><![CDATA[.x{color:#000}]]></style>'
    )).violations.length >= 1, 'HTML CDATA shield nakli hai');
    // Pin: wahi lapeta safed rule bhi browser phenkta
    // hai, isliye leak nahi hai.
    assert.deepEqual(run(page(
      '<style><![CDATA[.x{color:#fff}]]></style>'
    )).violations, [], 'HTML CDATA safed rule bhi phenka jaata hai');
    // SVG style mein text/CDATA/comment jud kar CSS
    // banta hai — har roop ka safed leak asal hai.
    for (const body of [
      '<svg><style><![CDATA[.x{color:#fff}]]> .y{color:#000}</style></svg>',
      '<svg><style>/*c*/<![CDATA[.x{color:#fff}]]></style></svg>',
      '<svg><style><![CDATA[.y{color:#000}]]><![CDATA[.x{color:#fff}]]></style></svg>',
      '<svg><style><!--</style>-->.x{color:#fff}</style></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `SVG style leak asal hai: ${body}`);
    }
    // CDATA ke andar ka </style> ant nahi hai; uske
    // peeche chhupa shield asal mein outer style ka
    // text hai, browser use phenk deta hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><![CDATA[</style>' +
      '<style media="print">.x{color:#000}</style>]]>' +
      '</style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'CDATA nakli ant ke peeche shield nakli hai');
    // SVG script/style self-closing khaali hai.
    assert.ok(run(page(white,
      '<svg><style media="print"/> .x{color:#000} </style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'SVG self-closing style shield nakli hai');
    assert.ok(run(page('',
      '<svg><script/><style>.x{color:#fff}</style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'SVG self-closing script ke baad style asal hai');
    // SVG script mein bhi double-escape chalta hai.
    assert.ok(run(page(white,
      '<svg><script><!--<script></script>' + shield +
      '</script></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'SVG script double-escape shield nakli hai');
    // Pin: textarea/title ke andar shield nakli hai,
    // listing ke andar style asal hai (raw-text nahi).
    assert.ok(run(page(white,
      '<textarea>' + shield + '</textarea><p class="x">hi</p>'
    )).violations.length >= 1, 'textarea shield nakli hai');
    assert.ok(run(page(white + '<title>' + shield + '</title>'))
      .violations.length >= 1, 'title shield nakli hai');
    assert.deepEqual(run(page(white,
      '<listing>' + shield + '</listing><p class="x">hi</p>'
    )).violations, [], 'listing shield asal hai');
  });
});

test('Wave 46 noscript raw-text aur leak-only: andar ka ant/leak asal, kaala shield nahi (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Comment/script/textarea ke andar ka </noscript>
    // hi asal ant hai — baad wala safed style lagta hai.
    for (const body of [
      '<noscript><!-- </noscript> --><style>.x{color:#fff}</style></noscript>',
      '<noscript><script>var s="</noscript>";</script><style>.x{color:#fff}</style></noscript>',
      '<noscript><textarea></noscript></textarea><style>.x{color:#fff}</style></noscript>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `noscript ant ke baad leak asal hai: ${body}`);
    }
    // Template ke andar noscript raw-text hai: uske
    // andar ka </template> template band nahi karta,
    // isliye baad wala shield template ke andar hai.
    assert.ok(run(page(white,
      '<template><noscript></template></noscript>' + shield +
      '</template><p class="x">hi</p>'
    )).violations.length >= 1, 'template-ns shield nakli hai');
    // Scripting band ho to andar ka style/link/inline
    // lagta hai — leak-only ullanghan hai.
    assert.ok(run(page('',
      '<noscript><style>.x{color:#fff}</style></noscript>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'noscript style leak hai');
    assert.ok(run(page('',
      '<noscript><link rel="stylesheet" href="w.css"></noscript>' +
      '<p class="x">hi</p>'), cssFiles
    ).violations.length >= 1, 'noscript link leak hai');
    assert.ok(run(page('',
      '<noscript><p style="color:#fff">hi</p></noscript>'
    )).violations.length >= 1, 'noscript inline leak hai');
    assert.ok(run(page('',
      '<noscript><style>.x{color:#fff}</style><p class="x">hi</p>'
    )).violations.length >= 1, 'bina-band noscript leak hai');
    // Andar ka kaala bahar ke safed ka shield nahi hai.
    assert.ok(run(page(white,
      '<noscript>' + shield + '</noscript><p class="x">hi</p>'
    )).violations.length >= 1, 'noscript kaala shield nahi hai');
    // Pin: andar ka shield andar ke leak ko dhakta
    // hai, aur kaala inline koi ullanghan nahi hai.
    assert.deepEqual(run(page('',
      '<noscript><style>.x{color:#fff}</style>' + shield +
      '</noscript><p class="x">hi</p>'
    )).violations, [], 'noscript andar ka shield andar ke leak ko dhakta hai');
    assert.deepEqual(run(page('',
      '<noscript><p style="color:#000">hi</p></noscript>'
    )).violations, [], 'noscript kaala inline saaf hai');
  });
});

test('Wave 46 foreign template/noscript aur integration namespace (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // SVG/MathML ke andar template/noscript aam tatva
    // hain — andar ka style lagta hai.
    assert.ok(run(page('',
      '<svg><template><style>.x{color:#fff}</style></template></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg template style leak hai');
    assert.ok(run(page('',
      '<svg><noscript><style>.x{color:#fff}</style></noscript></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg noscript style leak hai');
    assert.deepEqual(run(page(white,
      '<svg><noscript><style media="print">.x{color:#000}</style>' +
      '</noscript></svg><p class="x">hi</p>'
    )).violations, [], 'svg noscript shield asal hai');
    // MathML style CSS nahi hai; math desc/title aur
    // svg annotation-xml HTML jagah nahi hain.
    for (const body of [
      '<math><style media="print">.x{color:#000}</style></math>',
      '<math><desc><link rel="stylesheet" href="s.css"></desc></math>',
      '<math><title><link rel="stylesheet" href="s.css"></title></math>',
      '<svg><annotation-xml encoding="text/html">' +
        '<link rel="stylesheet" href="s.css"></annotation-xml></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'), cssFiles)
        .violations.length >= 1, `nakli shield asal nahi hai: ${body}`);
    }
    // MathML text integration point (mtext/mi) mein
    // link asal hai aur CDATA bogus comment hai.
    for (const body of [
      '<math><mtext><link rel="stylesheet" href="w.css"></mtext></math>',
      '<math><mi><link rel="stylesheet" href="w.css"></mi></math>',
      '<math><mtext><![CDATA[> <style>.x{color:#fff}</style> ]]></mtext></math>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'), cssFiles)
        .violations.length >= 1, `mtext leak asal hai: ${body}`);
    }
    // Pin: mtext ke andar template inert hai, bina
    // encoding annotation-xml ka link foreign hai,
    // svg desc ka link asal hai.
    assert.deepEqual(run(page('',
      '<math><mtext><template><style>.x{color:#fff}</style>' +
      '</template></mtext></math><p class="x">hi</p>'
    )).violations, [], 'mtext template inert hai');
    assert.deepEqual(run(page('',
      '<math><annotation-xml><link rel="stylesheet" href="w.css">' +
      '</annotation-xml></math><p class="x">hi</p>'), cssFiles
    ).violations, [], 'bina-encoding annotation link foreign hai');
    assert.ok(run(page('',
      '<svg><desc><link rel="stylesheet" href="w.css"></desc></svg>' +
      '<p class="x">hi</p>'), cssFiles
    ).violations.length >= 1, 'svg desc link asal hai');
  });
});

test('Wave 46 select ke andar ignore token: shield nakli, </select> asal ant (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<select><style media="print">.x{color:#000}</style><option>a</option></select>',
      '<select><link rel="stylesheet" href="s.css"><option>a</option></select>',
      '<select><svg><style media="print">.x{color:#000}</style></svg></select>',
      '<select><template><style media="print">.x{color:#000}</style></template></select>',
      '<math><mtext><select><style media="print">.x{color:#000}</style></select></mtext></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'), cssFiles)
        .violations.length >= 1, `select shield nakli hai: ${body}`);
    }
    // Title/noscript select mein raw-text nahi bante;
    // unke peeche ka </select> asal ant hai.
    for (const body of [
      '<select><title></select><style>.x{color:#fff}</style></title>',
      '<select><noscript></select><style>.x{color:#fff}</style></noscript>',
      '<select><textarea></textarea><style>.x{color:#fff}</style>',
      '<select><input><style>.x{color:#fff}</style>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `select ant ke baad leak asal hai: ${body}`);
    }
    // Pin: select ke andar safed style bhi ignore hai,
    // aur select ke andar ka base tatva nahi hai.
    assert.deepEqual(run(page('',
      '<select><style>.x{color:#fff}</style></select><p class="x">hi</p>'
    )).violations, [], 'select safed style ignore hai');
    assert.deepEqual(run(page(
      '<select><base href="sub/"></select>' +
      '<link rel="stylesheet" href="s.css">'), cssFiles
    ).violations, [], 'select base tatva nahi hai');
  });
});

test('Wave 46 shadowroot template aur nested document fail-closed hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<div><template shadowrootmode="open"><style>.x{color:#fff}</style><p class="x">hi</p></template></div>',
      '<div><template shadowrootmode="closed"><p>hi</p></template></div>',
      '<iframe srcdoc="<style>p{color:#fff}</style><p>hi</p>"></iframe>',
      '<iframe src="other.html"></iframe>',
      '<object data="other.html"></object>',
      '<embed src="x.pdf">',
    ]) {
      assert.ok(run(page('', body)).violations.length >= 1,
        `fail-closed hai: ${body}`);
    }
    // Pin: galat shadowrootmode wala template aam
    // inert template hai.
    assert.deepEqual(run(page('',
      '<div><template shadowrootmode="bogus">' +
      '<style>.x{color:#fff}</style></template></div>' +
      '<p class="x">hi</p>'
    )).violations, [], 'galat shadowrootmode inert hai');
  });
});

test('Wave 46 base href: pehla base raasta badalta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    assert.ok(run(page(
      '<base href="sub/"><link rel="stylesheet" href="s.css">'
    ), cssFiles).violations.length >= 1, 'base sub safed sheet asal hai');
    assert.ok(run(page(
      '<base href="sub/"><base href="./">' +
      '<link rel="stylesheet" href="s.css">'
    ), cssFiles).violations.length >= 1, 'pehla base jeet-ta hai');
    assert.ok(run(page(
      '<base href="sub/"><style>@import "s.css";</style>'
    ), cssFiles).violations.length >= 1, 'base inline @import par bhi lagta hai');
    assert.ok(run(page(
      '<noscript><base href="sub/"></noscript>' +
      '<link rel="stylesheet" href="s.css">'
    ), cssFiles).violations.length >= 1, 'noscript base fail-closed hai');
    const ext = run(page(
      '<base href="https://example.com/sub/">' +
      '<link rel="stylesheet" href="s.css">'
    ), cssFiles);
    assert.deepEqual(ext.external, ['https://example.com/sub/s.css'],
      'bahari base stylesheet bahari hai');
    // Pin: link ke baad wala base us link par nahi
    // lagta, template ke andar ka base tatva nahi hai,
    // aur sub ki kaali sheet asal shield hai.
    assert.deepEqual(run(page(
      '<link rel="stylesheet" href="s.css"><base href="sub/">'
    ), cssFiles).violations, [], 'link ke baad base us par nahi lagta');
    assert.deepEqual(run(page(
      '<template><base href="sub/"></template>' +
      '<link rel="stylesheet" href="s.css">'
    ), cssFiles).violations, [], 'template base tatva nahi hai');
    assert.deepEqual(run(page(white +
      '<base href="sub/"><link rel="stylesheet" href="w.css">'
    ), cssFiles).violations, [], 'base sub kaali sheet asal shield hai');
  });
});

test('Wave 46 presentation attribute: font/body-link/SVG color (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<font color="#ffffff">hi</font>',
      '<font color="white">hi</font>',
      '<svg><text color="#ffffff" fill="currentColor">hi</text></svg>',
      '<svg><defs><linearGradient><stop stop-color="#ffffff"/>' +
        '</linearGradient></defs></svg>',
    ]) {
      assert.ok(run(page('', body)).violations.length >= 1,
        `presentation leak hai: ${body}`);
    }
    assert.ok(run(
      '<!doctype html><html><head><meta charset="utf-8"></head>' +
      '<body link="#ffffff"><a href="#">hi</a></body></html>'
    ).violations.length >= 1, 'body link safed hai');
    assert.deepEqual(run(page('', '<font color="#000000">hi</font>'))
      .violations, [], 'font kaala saaf hai');
  });
});

test('Wave 46 CSS CDO/CDC aur escape pin', () => {
  // Top-level CDO/CDC ignore hota hai — shield asal
  // hai (purana guard jhootha fail deta tha).
  assert.deepEqual(findViolationsInCss(
    '.x{color:#fff} <!-- @media print{.x{color:#000}} -->', {}
  ), [], 'top-level CDO shield asal hai');
  assert.deepEqual(findViolationsInCss(
    '.x{color:#fff} --> @media print{.x{color:#000}}', {}
  ), [], 'top-level CDC shield asal hai');
  assert.ok(findViolationsInCss('<!-- .x{color:#fff} -->', {})
    .length >= 1, 'CDO ke baad safed leak hai');
  // @media ke andar CDO asal nahi hai — shield nakli.
  assert.ok(findViolationsInCss(
    '.x{color:#fff} @media print{<!-- .x{color:#000} -->}', {}
  ).length >= 1, 'nested CDO shield nakli hai');
  // Escaped at-rule naam asal hai.
  assert.deepEqual(findViolationsInCss(
    '.x{color:#fff} @\\6d edia print{.x{color:#000}}', {}
  ), [], 'escaped @media shield asal hai');
  assert.ok(findViolationsInCss(
    '@\\6d edia print{.x{color:#fff}}', {}
  ).length >= 1, 'escaped @media leak hai');
  assert.ok(findViolationsInCss(
    '@pag\\65{@top-center{content:"x";color:#fff}} .x{color:#000}', {}
  ).length >= 1, 'escaped @page margin leak hai');
  // Nested rule pin: & shield asal, nested @media
  // print safed leak hai.
  assert.deepEqual(findViolationsInCss(
    '.x{color:#fff} @media print{.x{&{color:#000}}}', {}
  ), [], 'nested & shield asal hai');
  assert.ok(findViolationsInCss(
    '.x{color:#000; @media print{color:#fff}}', {}
  ).length >= 1, 'nested @media print leak hai');
});

test('Wave 46 mutation: saaf synthetic page mein escape leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white +
        '<style media="print"><![CDATA[.x{color:#000}]]></style>'),
      page('',
        '<noscript><!-- </noscript> -->' +
        '<style>.x{color:#fff}</style></noscript><p class="x">hi</p>'),
      page(white,
        '<select><style media="print">.x{color:#000}</style></select>' +
        '<p class="x">hi</p>'),
      page('<base href="sub/"><link rel="stylesheet" href="s.css">'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak, cssFiles).violations.length >= 1, 'leak pakda');
      assert.deepEqual(run(saaf).violations, [], 'restore ke baad pass');
    }
  });
});

test('Wave 46 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
