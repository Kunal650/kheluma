// Wave 53 Task 329: print p-band aur —
// p-element band hone (implied </p>) se jude aur
// chhed: button/address/article/aside/block-div
// jaise p-band karne wale tatva, scope seema
// (button scope), nakli shield p ke andar/bahar.
//
// Address/article/aside/div samet saare p-band
// tatva aur button/applet/marquee/object scope
// seema synthetic case se jaanche gaye — woh sahi
// the (pin neeche hai). Chhed caption seema se
// mile, pehle saabit hue (purana guard PASS,
// kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band hue:
//   - Caption button-scope seema hai aur uske
//     andar ka p caption band hone par girta hai:
//     caption/col/colgroup/tbody/td/tfoot/th/
//     thead/tr token aur </table> in caption mode
//     mein caption (p samet) band karte hain.
//     Purana guard td/caption ko p ke andar rakh
//     kar </table>/</desc> rok deta tha aur foreign
//     link/CDATA shield asal maan kar PASS deta
//     tha. SVG style ke andar CDATA ka safed rule
//     adrishya tha, kaala rule nakli shield tha.
//     Meta scan mein bhi caption band na hone se
//     CDATA ke andar ka meta text ghoshna maan
//     liya jaata tha.
//   - Table ke andar doosra table (td/th/caption
//     ke bina) purani table beech ke p/div/button
//     samet band karta hai. Purana guard nested
//     table rakh kar ek </table> ke baad bhi
//     </desc> rok deta tha. Td/caption ke andar
//     nested table asal hai.
//   - </table> caption/select/object/marquee/
//     applet ke peeche bhi table band karta hai,
//     aur select in table mein caption/table/
//     tbody/td/tfoot/th/thead/tr token select
//     band karke dobara chalta hai. Purana guard
//     inhe seema maan kar </table> rok deta tha
//     aur nakli shield asal maan kar PASS deta
//     tha; table>select>table ke andar ka asal
//     shield jhootha fail deta tha.
//   - Select ke andar plaintext token ignore hai:
//     meta scan wahan ruk kar </select> ke baad
//     wala meta ghoshna dekh hi nahi paata tha.
// Jhoothe fail bhi band hue: button-button scope
// seema (applet/caption/marquee/object/table/td)
// ke paar nahi girta, doosra form poora ignore
// hai (p nahi girta), option/optgroup sirf
// current node giraata hai, li/dd/dt special
// tatva (address/div/p ke alawa) ke peeche nahi
// girta, a marker seema ke paar nahi girta.
// Pin kiye gaye roop (chhed nahi the): saare
// p-band tatva desc/mtext mein p band karte hain;
// button/applet/marquee/object/isindex/frameset
// p band nahi karte; p ke andar ka shield aur
// p band hone ke baad desc ke andar ka shield
// asal hai; plaintext p band karta hai par uske
// baad sab text hai; foreign address/button aam
// tatva hain, andar ka integration shield asal
// hai; saade select ke andar table token ignore
// hai, wahan ka shield nakli hai.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-P-BAND-WAVE53.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-pband53-`);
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
const P_CLOSERS = [
  'address', 'article', 'aside', 'blockquote', 'center',
  'details', 'dialog', 'dir', 'div', 'dl', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2',
  'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr',
  'listing', 'main', 'menu', 'nav', 'ol', 'p', 'pre',
  'search', 'section', 'summary', 'table', 'ul', 'xmp',
  'li', 'dd', 'dt',
];

test('Wave 53 pin: p-band tatva, button scope seema, shield p ke andar/bahar', () => {
  withPage((run) => {
    for (const t of P_CLOSERS) {
      const open = t === 'hr' ? '<hr>'
        : t === 'xmp' ? '<xmp></xmp>' : `<${t}></${t}>`;
      assert.ok(run(page(white,
        `<svg><desc><p>${open}</desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} ke baad shield nakli hai`);
      assert.ok(run(page(white,
        `<math><mtext><p>${open}</mtext>${link}</math>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} mtext shield nakli hai`);
    }
    // Button/applet/marquee/object/isindex/frameset
    // p band nahi karte: p </desc> rokta hai, andar
    // ka link asal shield hai.
    for (const t of ['button', 'applet', 'marquee',
                     'object', 'isindex', 'frameset']) {
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}></desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} p shield asal hai`);
    }
    // Scope seema: seema ke bahar wala p andar ke
    // div se band nahi hota; seema ke andar wala p
    // div se band hota hai. Shield p ke andar bhi
    // asal hai, seema ke andar bhi.
    for (const t of ['button', 'applet', 'marquee', 'object']) {
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}><div></div></${t}></desc>${link}` +
        '</svg><p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} seema shield asal hai`);
      assert.ok(run(page(white,
        `<svg><desc><${t}><p><div></div></${t}></desc>${link}` +
        '</svg><p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `${t} andar p shield nakli hai`);
      assert.deepEqual(run(page(white,
        `<svg><desc><${t}><p>${link}</${t}></desc></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `${t} p shield asal hai`);
      assert.deepEqual(run(page(white,
        `<svg><desc><p><${t}>${link}</${t}></desc></svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations, [], `p ${t} shield asal hai`);
    }
    // Shield p ke andar asal hai; p band hone ke
    // baad desc ke andar bhi asal hai; desc band
    // hone ke baad nakli hai. </p> button scope ke
    // paar wala p band nahi karta; </form> sirf
    // form hataata hai, p khula rehta hai.
    assert.deepEqual(run(page(white,
      `<svg><desc><p>${link}</desc></svg><p class="x">hi</p>`
    ), cssFiles).violations, [], 'p andar shield asal hai');
    assert.deepEqual(run(page(white,
      `<svg><desc><p><div>${link}</div></desc></svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'div andar shield asal hai');
    assert.deepEqual(run(page(white,
      `<svg><desc><p><button></p></button></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'button scope p shield asal hai');
    assert.deepEqual(run(page(white,
      `<svg><desc><form><p></form></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'form ant p shield asal hai');
    // Foreign address/button aam tatva hain; desc ke
    // andar nested svg ka address p band nahi karta,
    // div breakout karke p band karta hai.
    assert.deepEqual(run(page(white,
      `<svg><address><desc>${link}</desc></address></svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'foreign address shield asal hai');
    assert.deepEqual(run(page(white,
      '<svg><desc><p><svg><address></address></svg></desc>' +
      `${link}</svg><p class="x">hi</p>`
    ), cssFiles).violations, [], 'nested address shield asal hai');
    assert.ok(run(page(white,
      `<svg><desc><p><svg><div></div></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'breakout div shield nakli hai');
  });
});

test('Wave 53 chhed: caption band hone par andar ka p girta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const t of ['caption', 'colgroup', 'tbody', 'td',
                     'tfoot', 'th', 'thead', 'tr']) {
      assert.ok(run(page(white,
        `<svg><desc><table><caption><p><${t}></${t}></table>` +
        `</desc>${link}</svg><p class="x">hi</p>`
      ), cssFiles).violations.length >= 1,
      `caption p ${t} shield nakli hai`);
      assert.ok(run(page(white,
        `<math><mtext><table><caption><p><${t}></${t}></table>` +
        `</mtext>${link}</math><p class="x">hi</p>`
      ), cssFiles).violations.length >= 1,
      `caption p ${t} mtext shield nakli hai`);
    }
    assert.ok(run(page(white,
      '<svg><desc><table><caption><p><col></table></desc>' +
      `${link}</svg><p class="x">hi</p>`
    ), cssFiles).violations.length >= 1,
    'caption p col shield nakli hai');
    // </table> in caption mode caption samet band
    // karta hai, beech mein button/form/div/object/
    // marquee/applet ho tab bhi.
    for (const mid of ['', '<button>', '<form>', '<div>',
                       '<object>', '<marquee>', '<applet>']) {
      assert.ok(run(page(white,
        `<svg><desc><table><caption><p>${mid}</table></desc>` +
        `${link}</svg><p class="x">hi</p>`
      ), cssFiles).violations.length >= 1,
      `caption ${mid} table ant shield nakli hai`);
    }
    assert.ok(run(page(white,
      '<svg><foreignObject><table><caption><p><caption>' +
      `</caption></table></foreignObject>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'foreignObject caption shield nakli hai');
    assert.ok(run(page(white,
      '<math><annotation-xml encoding="text/html"><table>' +
      '<caption><p><td></td></table></annotation-xml>' +
      `${link}</math><p class="x">hi</p>`
    ), cssFiles).violations.length >= 1,
    'annotation caption shield nakli hai');
    // SVG style ke andar bhi: caption/table band
    // hone ke baad CDATA asal hai — safed rule leak
    // hai, kaala rule asal shield hai.
    assert.ok(run(page(shield,
      '<svg><style><desc><table><caption><p></table></desc>' +
      '<![CDATA[.x{color:#fff}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style caption CDATA safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><desc><table><caption><p>' +
      '</table></desc><![CDATA[.x{color:#000}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'style caption CDATA shield asal hai');
    assert.ok(run(page(shield,
      '<svg><style><desc><table><caption><p><td></td></table>' +
      '</desc><![CDATA[.x{color:#fff}]]></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'style caption td CDATA safed leak hai');
    // Meta scan mein bhi caption band hota hai: CDATA
    // ke andar ka meta text hai; caption band hone
    // se pehle CDATA bogus hai aur meta ghoshna hai.
    assert.deepEqual(run(cafeTrap(
      '<svg><desc><table><caption><p><td></td></table></desc>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]></svg>'
    )).violations, [], 'caption meta CDATA text hai');
    assert.ok(run(cafeTrap(
      '<svg><desc><table><caption><p>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]>' +
      '</table></desc></svg>'
    )).violations.length >= 1, 'caption meta ghoshna hai');
    // Pin: caption ke andar ka shield asal hai;
    // caption ke andar nested table asal hai, uske
    // baad bhi caption desc rokta hai; inner table
    // ke caption ka td inner table mein jaata hai.
    assert.deepEqual(run(page(white,
      `<svg><desc><table><caption><p>${link}</caption></table>` +
      '</desc></svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'caption p shield asal hai');
    assert.deepEqual(run(page(white,
      '<svg><desc><table><caption><p><table></table></desc>' +
      `${link}</svg><p class="x">hi</p>`
    ), cssFiles).violations, [], 'caption nested table shield asal hai');
    assert.ok(run(page(white,
      '<svg><desc><table><tr><td><table><caption><p><td></td>' +
      `</table></td></tr></table></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'inner caption td shield nakli hai');
  });
});

test('Wave 53 chhed: table ke andar table aur </table> seema (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const mid of ['<p>', '<div><p>', '<button>',
                       '<applet>', '<tbody>', '<tr>',
                       '<colgroup>']) {
      assert.ok(run(page(white,
        `<svg><desc><table>${mid}<table></table></desc>${link}` +
        '</svg><p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `table ${mid} table shield nakli hai`);
    }
    // </table> select/object/marquee/applet ke
    // peeche bhi table band karta hai.
    for (const t of ['select', 'object', 'marquee', 'applet']) {
      assert.ok(run(page(white,
        `<svg><desc><table><${t}></table></${t}></desc>${link}` +
        '</svg><p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `table ${t} ant shield nakli hai`);
    }
    // Select in table: table wala token select band
    // karke dobara chalta hai — andar ka shield
    // asal hai, band hone ke baad wala nakli hai.
    assert.deepEqual(run(page(white,
      `<svg><desc><table><select><table>${link}</table></desc>` +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'select table shield asal hai');
    assert.deepEqual(run(page(white,
      '<svg><desc><table><caption><select><td>' + link +
      '</td></table></desc></svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'caption select td shield asal hai');
    assert.ok(run(page(white,
      '<svg><desc><table><caption><select><td></td></table>' +
      `</desc>${link}</svg><p class="x">hi</p>`
    ), cssFiles).violations.length >= 1,
    'caption select td ant shield nakli hai');
    // Pin: td ke andar nested table asal hai; saade
    // select ke andar table token ignore hai, wahan
    // ka shield nakli hai; cell ke andar ka shield
    // asal hai.
    assert.deepEqual(run(page(white,
      '<svg><desc><table><tr><td><table><tr><td>' + link +
      '</td></tr></table></td></tr></table></desc></svg>' +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'cell nested table shield asal hai');
    assert.ok(run(page(white,
      `<svg><desc><select><table>${link}</table></select></desc>` +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'saada select table shield nakli hai');
    assert.deepEqual(run(page(white,
      `<svg><desc><table><tr><td><p>${link}</td></tr></table>` +
      '</desc></svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'cell p shield asal hai');
  });
});

test('Wave 53 jhootha fail band: button/form/option/li/a scope seema, select plaintext meta', () => {
  withPage((run) => {
    // Button scope seema ke paar wala button nahi
    // girta; scope mein ho to girta hai.
    for (const body of [
      `<svg><desc><button><applet><p><button></button></desc>${link}</svg>`,
      `<svg><desc><button><marquee><p><button></button></desc>${link}</svg>`,
      `<svg><desc><button><object><p><button></button></desc>${link}</svg>`,
      `<svg><desc><button><table><caption><p><button></button></desc>${link}</svg>`,
      `<svg><desc><button><table><tr><td><p><button></button></desc>${link}</svg>`,
    ]) {
      assert.deepEqual(run(page(white,
        body + '<p class="x">hi</p>'
      ), cssFiles).violations, [],
      `button seema shield asal hai: ${body}`);
    }
    assert.ok(run(page(white,
      '<svg><desc><button><span><p><button></button></button>' +
      `</desc>${link}</svg><p class="x">hi</p>`
    ), cssFiles).violations.length >= 1,
    'button scope shield nakli hai');
    // Doosra form ignore hai, p nahi girta.
    assert.deepEqual(run(page(white,
      `<svg><desc><form><p><form></form></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'doosra form shield asal hai');
    assert.deepEqual(run(page(white,
      `<form><svg><desc><p><form></desc>${link}</svg></form>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'bahar form shield asal hai');
    // Option/optgroup sirf current node giraata hai.
    assert.deepEqual(run(page(white,
      `<svg><desc><option><p><option></option></desc>${link}` +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'option p shield asal hai');
    assert.deepEqual(run(page(white,
      `<svg><desc><optgroup><p><optgroup></optgroup></desc>${link}` +
      '</svg><p class="x">hi</p>'
    ), cssFiles).violations, [], 'optgroup p shield asal hai');
    // Li/dd/dt special tatva ke peeche nahi girta;
    // address/div/p ke peeche girta hai.
    for (const body of [
      `<svg><desc><li><article><li></li></desc>${link}</svg>`,
      `<svg><desc><dd><article><dd></dd></desc>${link}</svg>`,
      `<svg><desc><dt><section><dt></dt></desc>${link}</svg>`,
      `<svg><desc><li><button><li></li></desc>${link}</svg>`,
    ]) {
      assert.deepEqual(run(page(white,
        body + '<p class="x">hi</p>'
      ), cssFiles).violations, [],
      `li seema shield asal hai: ${body}`);
    }
    for (const t of ['div', 'address', 'p']) {
      assert.ok(run(page(white,
        `<svg><desc><li><${t}><li></li></desc>${link}</svg>` +
        '<p class="x">hi</p>'
      ), cssFiles).violations.length >= 1,
      `li ${t} shield nakli hai`);
    }
    // A marker seema ke paar nahi girta.
    assert.deepEqual(run(page(white,
      `<svg><desc><a><applet><p><a></a></desc>${link}</svg>` +
      '<p class="x">hi</p>'
    ), cssFiles).violations, [], 'a marker shield asal hai');
    // Select ke andar plaintext meta scan nahi
    // rokta: </select> ke baad wala meta ghoshna hai.
    assert.ok(run(cafeTrap(
      '<math><mtext><select><plaintext></select>' +
      '<meta charset="windows-1252"></mtext></math>'
    )).violations.length >= 1, 'select plaintext meta ghoshna hai');
  });
});

test('Wave 53 mutation: saaf synthetic page mein p-band leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<svg><desc><table><caption><p><td></td>' +
        '</table></desc>' + link + '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><table><caption><p></table>' +
        '</desc>' + link + '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><table><p><table></table>' +
        '</desc>' + link + '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><table><object></table>' +
        '</object></desc>' + link + '</svg><p class="x">hi</p>'),
      page(white, '<svg><desc><table><select></table>' +
        '</select></desc>' + link + '</svg><p class="x">hi</p>'),
      page(shield, '<svg><style><desc><table><caption><p>' +
        '</table></desc><![CDATA[.x{color:#fff}]]></style>' +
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

test('Wave 53 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
