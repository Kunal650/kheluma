// Wave 52 Task 324: print basefont aur —
// basefont/bgsound/isindex/frameset ke aur
// integration/foreign sandarbh, band-na-hone wale
// roop, attribute roop, nested combination, aur
// doosre purane tatva (listing, plaintext, xmp,
// noembed, noframes, rb/rtc) jo guard stack rok
// sakte hain.
//
// Wave 51 mein integration point ke andar
// basefont/bgsound/isindex/frameset ka nakli shield
// band hua tha. Is task mein unhi tatvon ke aur
// roop synthetic case se jaanche gaye. Chhed mile,
// pehle saabit hue (purana guard PASS, kagaz par
// safed chhapta), phir test/print-guard-core.mjs
// mein band hue:
//   - Xmp raw-text hai par p band karta hai. Purana
//     guard raw skip mein stack nahi badalta tha,
//     isliye desc/mtext/foreignObject/title/mi/
//     annotation-html ke andar p>xmp ke baad p
//     </desc> rok deta tha aur foreign link/CDATA
//     shield asal maan kar PASS deta tha. SVG style
//     ke andar CDATA ka safed rule adrishya tha,
//     kaala rule nakli shield tha. Meta scan mein
//     CDATA ke andar ka meta text ghoshna maan liya
//     jaata tha.
//   - Li/dd/dt/search bhi p band karte hain (search
//     special tatva bhi hai, dialog/keygen ke saath
//     special soochi mein joda gaya). Purana guard
//     desc>p>li/dd/dt/search ke baad p khula rakh
//     kar nakli shield asal maan leta tha.
//   - Rb/rtc/rp/rt ruby scope mein implied end tag
//     chalate hain: ruby>p/li/dd/dt>rb ke peeche
//     p/li girta hai (rp/rt mein rtc nahi girta).
//     Purana guard p/li khula rakh kar </desc> rok
//     deta tha. Ruby na ho to kuch nahi girta.
//   - Caption/colgroup/tbody/td/tfoot/th/thead/tr
//     integration ke andar ignore hain chahe table
//     foreign seema ke bahar ho (table>svg>desc>td).
//     Purana guard table ancestor dekh kar unhe
//     special tatva rakh kar </desc> rok deta tha.
//     Desc ke andar ke table mein ye tatva bante
//     hain, wahan shield asal hi hai.
//   - Frame frameset ke andar void hai, baaki jagah
//     ignore hai — stack mein kabhi nahi rehta, aur
//     frameset ke andar frame src nested document
//     hai (fail-closed, iframe/object/embed ki
//     tarah). Plain/desc jagah ka frame src nested
//     document nahi hai.
// Pin kiye gaye roop (chhed nahi the):
// basefont/bgsound/isindex/frameset ke self-closing,
// slash-attribute, uppercase, nested, end-tag,
// p/ruby-p/select/table/template ke andar ke roop
// Wave 51 jaise hi hain; basefont color attribute
// aadhunik browser mein inert hai (display:none,
// koi presentational hint nahi); listing raw-text
// nahi hai aur p band karta hai; plaintext ke baad
// sab text hai par foreign plaintext aam tatva
// hai; noembed/noframes/iframe/textarea/title p
// band nahi karte; mglyph aur cross-nested
// svg/math ke andar purane tatva foreign hi hain;
// marquee/applet/object seema ke paar wala p div/
// xmp se band nahi hota.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-BASEFONT-WAVE52.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-base52-`);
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
  's.css': '@media print{.x{color:#000}}',
  'sub/s.css': '.x{color:#fff}',
};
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

test('Wave 52 chhed: xmp p band karta hai, integration band hota hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      `<svg><desc><p><xmp></xmp></desc>${link}</svg>`,
      `<svg><title><p><xmp></xmp></title>${link}</svg>`,
      `<svg><foreignObject><p><xmp></xmp></foreignObject>${link}</svg>`,
      `<math><mtext><p><xmp></xmp></mtext>${link}</math>`,
      `<math><mi><p><xmp></xmp></mi>${link}</math>`,
      `<math><mo><p><xmp></xmp></mo>${link}</math>`,
      '<math><annotation-xml encoding="text/html">' +
        `<p><xmp></xmp></annotation-xml>${link}</math>`,
      `<svg><desc><p><span><xmp></xmp></desc>${link}</svg>`,
      '<svg><desc><p><xmp></xmp></desc>' +
        '<![CDATA[> ' + shield + ' ]]></svg>',
      '<math><mtext><p><xmp></xmp></mtext>' +
        '<![CDATA[> ' + shield + ' ]]></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `xmp ke baad shield nakli hai: ${body}`);
    }
    // SVG style ke andar bhi: desc band hone ke baad
    // CDATA asal hai — safed rule leak hai, kaala
    // rule asal shield hai.
    assert.ok(run(page(shield,
      '<svg><style><desc><p><xmp></xmp></desc>' +
      '<![CDATA[.x{color:#fff}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style xmp CDATA safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><desc><p><xmp></xmp></desc>' +
      '<![CDATA[.x{color:#000}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'style xmp CDATA shield asal hai');
    // Meta scan mein bhi mtext band hota hai: CDATA
    // ke andar ka meta text hai, andar (band hone se
    // pehle) CDATA bogus hai aur meta ghoshna hai.
    assert.deepEqual(run(cafeTrap(
      '<math><mtext><p><xmp></xmp></mtext>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]></math>'
    )).violations, [], 'xmp meta CDATA text hai');
    assert.ok(run(cafeTrap(
      '<math><mtext><p><xmp></xmp>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]>' +
      '</mtext></math>'
    )).violations.length >= 1, 'xmp meta ghoshna hai');
    // Foreign xmp aam tatva hai: andar desc/mtext
    // integration hai, shield asal hai. Integration
    // ke andar xmp raw-text hai, andar ka shield
    // text hai.
    for (const body of [
      `<svg><xmp><desc>${link}</desc></xmp></svg>`,
      `<math><xmp><mtext>${link}</mtext></xmp></math>`,
      '<math><annotation-xml><xmp><mtext>' + link +
        '</mtext></xmp></annotation-xml></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [],
      `foreign xmp shield asal hai: ${body}`);
    }
    for (const body of [
      `<svg><desc><xmp>${shield}</xmp></desc></svg>`,
      `<svg><desc><xmp a=">">${shield}</xmp></desc></svg>`,
      `<svg><desc><xmp/>${link}</desc></svg>`,
      `<svg><desc><xmp>${shield}</desc></svg>`,
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `xmp shield nakli hai: ${body}`);
    }
  });
});

test('Wave 52 chhed: li/dd/dt/search p band karte hain, rb/rtc/rp/rt implied end tag chalate hain', () => {
  withPage((run) => {
    for (const t of ['li', 'dd', 'dt', 'search']) {
      assert.ok(run(page(white,
        `<svg><desc><p><${t}></${t}></desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} ke baad shield nakli hai`);
      assert.ok(run(page(white,
        `<math><mtext><p><span><${t}></${t}></mtext>${link}</math>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} mtext shield nakli hai`);
      // P na ho to tatva khud desc rokta hai, andar
      // ka shield asal hai.
      assert.deepEqual(run(page(white,
        `<svg><desc><${t}>${link}</${t}></desc></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} shield asal hai`);
    }
    for (const t of ['rb', 'rtc', 'rp', 'rt']) {
      for (const inner of ['p', 'li', 'dd', 'dt']) {
        assert.ok(run(page(white,
          `<svg><desc><ruby><${inner}><${t}></${t}></desc>` +
          `${link}</svg><p class="x">hi</p>`
        ), cssFiles).violations.length >= 1,
        `ruby ${inner} ${t} shield nakli hai`);
      }
      // Ruby na ho to implied end tag nahi chalta:
      // p desc rokta hai, link asal hai.
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}></${t}></desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `bina ruby ${t} shield asal hai`);
      // Foreign rb/rtc aam tatva hai.
      assert.deepEqual(run(page(white,
        `<svg><${t}><desc>${link}</desc></${t}></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `foreign ${t} shield asal hai`);
    }
    // Implied chain: rb ke andar p, rtc dono giraata
    // hai; rp/rt rtc nahi giraata par p giraata hai;
    // span beech mein ho to kuch nahi girta.
    assert.ok(run(page(white,
      '<svg><desc><ruby><rb><p><rtc></rtc></desc>' + link +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1, 'rtc chain shield nakli hai');
    assert.ok(run(page(white,
      '<svg><desc><ruby><rtc><p><rt></rt></desc>' + link +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1, 'rt chain shield nakli hai');
    assert.deepEqual(run(page(white,
      '<svg><desc><ruby><p><span><rb></rb></desc>' + link +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'span rb shield asal hai');
  });
});

test('Wave 52 chhed: caption/td seema ke paar ignore hai, frame void aur frame src nested document hai', () => {
  withPage((run) => {
    for (const t of ['caption', 'colgroup', 'tbody', 'td',
                     'tfoot', 'th', 'thead', 'tr']) {
      assert.ok(run(page(white,
        `<table><svg><desc><${t}></desc>${link}</svg></table>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `seema ke paar ${t} shield nakli hai`);
      assert.ok(run(page(white,
        `<table><caption><svg><desc><${t}></desc>${link}</svg>` +
        '</caption></table><p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `caption seema ke paar ${t} shield nakli hai`);
      // Desc ke andar ke table mein tatva banta hai,
      // andar ka shield asal hai.
      assert.deepEqual(run(page(white,
        `<svg><desc><table><${t}>${link}</desc></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `desc table ${t} shield asal hai`);
    }
    // Frame stack mein nahi rehta; frameset ke andar
    // frame src nested document hai, plain/desc
    // jagah ka frame token ignore hai.
    assert.ok(run(page('',
      '<frameset><frame src="white.html"></frameset>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'frame src nested document hai');
    assert.ok(run(page(white,
      '<div><frameset><svg><desc><frame></desc>' + link +
      '</svg></frameset></div><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'seema ke paar frame shield nakli hai');
    for (const body of [
      '<frame src="white.html"><p class="x">hi</p>',
      '<svg><desc><frame src="white.html"></desc></svg>' +
        '<p class="x">hi</p>',
      '<svg><frame src="white.html"></svg><p class="x">hi</p>',
      '<template><frameset><frame src="white.html">' +
        '</frameset></template><p class="x">hi</p>',
    ]) {
      assert.deepEqual(run(page('', body)).violations, [],
        `frame nested nahi hai: ${body}`);
    }
  });
});

test('Wave 52 pin: basefont/bgsound/isindex/frameset aur purane tatvon ke aur roop', () => {
  withPage((run) => {
    for (const tok of TOKENS) {
      for (const body of [
        `<svg><desc><${tok}/></desc>${link}</svg>`,
        `<svg><desc><${tok}/color="#fff"></desc>${link}</svg>`,
        `<svg><desc><${tok.toUpperCase()}></desc>${link}</svg>`,
        `<svg><desc><${tok}><${tok}></desc>${link}</svg>`,
        `<svg><desc><select><${tok}>${shield}</select></desc></svg>`,
      ]) {
        assert.ok(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations.length >= 1,
        `${tok} shield nakli hai: ${body}`);
      }
      for (const body of [
        `<svg><desc></${tok}>${link}</desc></svg>`,
        `<svg><desc><p><${tok}></desc>${link}</svg>`,
        `<svg><desc><ruby><p><${tok}></desc>${link}</svg>`,
        `<svg><desc><table><${tok}>${shield}</table></desc></svg>`,
        `<svg><desc><template><${tok}></template>${link}</desc></svg>`,
        `<math><mtext><mglyph><${tok}><mtext>${link}</mtext>` +
          '</mglyph></mtext></math>',
      ]) {
        assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations, [],
        `${tok} shield asal hai: ${body}`);
      }
    }
    // Cross-nested foreign mein purane tatva foreign
    // hi hain, andar ka integration shield asal hai.
    assert.deepEqual(run(page(white,
      '<svg><math><basefont><desc>' + link +
      '</desc></basefont></math></svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'cross basefont shield asal hai');
    assert.deepEqual(run(page(white,
      '<math><svg><xmp><mtext>' + link +
      '</mtext></xmp></svg></math><p class="x">hi</p>'
    ), cssFiles).violations, [], 'cross xmp shield asal hai');
    // Basefont color inert hai, font color asal hai.
    assert.deepEqual(run(page('',
      '<basefont color="#fff"><p class="x">hi</p>'
    )).violations, [], 'basefont color inert hai');
    assert.ok(run(page('',
      '<font color="#fff"><p class="x">hi</p></font>'
    )).violations.length >= 1, 'font color safed hai');
    // Listing raw-text nahi hai, p band karta hai;
    // plaintext ke baad sab text hai, foreign
    // plaintext aam tatva hai; noembed/noframes/
    // iframe/textarea/title p band nahi karte.
    assert.deepEqual(run(page(white,
      `<svg><desc><listing>${shield}</listing></desc></svg>` +
      '<p class="x">hi</p>'
    )).violations, [], 'listing shield asal hai');
    assert.ok(run(page(white,
      `<svg><desc><p><listing></listing></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'listing p shield nakli hai');
    assert.ok(run(page(white,
      `<svg><desc><plaintext>${shield}</desc></svg>` +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'plaintext shield nakli hai');
    assert.deepEqual(run(page(white,
      `<svg><plaintext><desc>${link}</desc></plaintext></svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'foreign plaintext shield asal hai');
    assert.deepEqual(run(page(white,
      '<math><mtext><mglyph><plaintext><mtext>' + link +
      '</mtext></mglyph></mtext></math><p class="x">hi</p>'
    ), cssFiles).violations, [], 'mglyph plaintext shield asal hai');
    for (const t of ['noembed', 'noframes', 'iframe',
                     'textarea', 'title']) {
      assert.ok(run(page(white,
        `<svg><desc><${t}>${shield}</${t}></desc></svg>` +
        '<p class="x">hi</p>'
      )).violations.length >= 1, `${t} shield nakli hai`);
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}></${t}></desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} p shield asal hai`);
      assert.deepEqual(run(page(white,
        `<svg><${t}><desc>${link}</desc></${t}></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `foreign ${t} shield asal hai`);
    }
    // Dialog/search special hain: </desc> unke peeche
    // ignore hai, CDATA bogus hai, shield asal hai.
    // Marquee/applet/object seema ke paar wala p
    // band nahi hota.
    for (const t of ['dialog', 'search']) {
      assert.deepEqual(run(page(white,
        `<svg><desc><${t}></desc><![CDATA[> ${shield} ]]></svg>` +
        '<p class="x">hi</p>'
      )).violations, [], `${t} CDATA shield asal hai`);
    }
    for (const t of ['marquee', 'applet', 'object']) {
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}><div></div></${t}></desc>${link}` +
        '</svg><p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} seema shield asal hai`);
    }
  });
});

test('Wave 52 mutation: saaf synthetic page mein basefont-aur leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<svg><desc><p><xmp></xmp></desc>' + link +
        '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><p><li></li></desc>' + link +
        '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><ruby><p><rb></rb></desc>' + link +
        '</svg><p class="x">hi</p>'),
      page(white, '<table><svg><desc><td></desc>' + link +
        '</svg></table><p class="x">hi</p>'),
      page(shield, '<svg><style><desc><p><xmp></xmp></desc>' +
        '<![CDATA[.x{color:#fff}]]></style></svg>' +
        '<p class="x">hi</p>'),
      page('', '<frameset><frame src="white.html"></frameset>' +
        '<p class="x">hi</p>'),
    ];
    for (const leak of leaks) {
      assert.ok(run(leak, cssFiles).violations.length >= 1,
        'leak pakda');
      assert.deepEqual(run(saaf).violations, [],
        'restore ke baad pass');
    }
  });
});

test('Wave 52 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
