// Wave 48 Task 304: print namespace aur.
//
// Wave 47 mein namespace poore element stack se tay
// hua tha. Is wave mein namespace ke aur kinare
// synthetic case se jaanche gaye — har chhed pehle
// saabit hua (purana guard PASS, kagaz par safed
// chhapta), phir test/print-guard-core.mjs mein
// band hua:
//
//   - MathML text integration point (mi/mo/mn/ms/
//     mtext) ke andar mglyph/malignmark MathML
//     tatva hain, HTML nahi: unke andar CDATA asal
//     hai aur link/style nakli shield hai. Purana
//     guard unhe HTML maan kar CDATA bogus comment
//     aur link asal shield maan leta tha.
//     Annotation-xml/desc ke andar mglyph HTML hai
//     (pin), self-closing mglyph khaali hai (pin).
//   - Foreign end tag integration/special foreign
//     tatva ke peeche bhi band karta hai: svg>g>desc
//     mein </g>, svg>math>mtext mein </math> ke baad
//     wapas foreign jagah hai, CDATA asal hai aur
//     shield chhupa hai. Purana guard special naam
//     dekh kar end tag ignore karke CDATA bogus
//     maan kar nakli shield PASS deta tha. Beech
//     mein HTML tatva ho (desc>div mein </svg>) to
//     end tag ignore hai (pin). Isi niyam se SVG
//     style ke andar desc/select/template ke peeche
//     </style> asal ant hai — uske baad wala kaala
//     text CSS nahi hai (Wave 47 ka ek case isiliye
//     sudhaara gaya: sirf desc ke peeche </style>
//     ke baad wala safed text leak nahi hai, par
//     kaala text shield bhi nahi hai).
//   - Template/noscript seema: andar ka end tag ya
//     implied band bahar ka tatva band nahi karta.
//     Purana guard bahar ka desc/div pop karke
//     snapshot restore par stack bigaad deta tha
//     (crash bhi hota tha) aur meta CDATA ke andar
//     chhup jaata tha.
//   - Integration ke andar body/head/html/caption/
//     colgroup/tbody/td/tr/frame token tatva bante
//     hi nahi (table ke bina), doosra form ignore
//     hai, </h2> khule h1 ko band karta hai aur
//     </form> sirf form hataata hai. Purana guard
//     inhe stack mein rakh kar </desc>/</mtext> rok
//     deta tha. svg ke andar ka <html> foreign
//     tatva hai, uska </html> band karta hai.
//   - SVG style ke andar integration ke neeche
//     nested foreign se breakout style band nahi
//     karta (style>desc>svg>p ke baad kaala text
//     asal shield hai), select ke andar svg/math
//     token ignore hai (select>svg mein CDATA bogus
//     hai, kaala rule nakli shield tha) aur
//     input/textarea select band karta hai. Style
//     ke andar ka embed/iframe/object/shadowroot
//     nested document fail-closed hai.
//   - svg/math tatva ka apna color presentation
//     attribute jaancha jaata hai (purana guard
//     parent namespace dekh kar use chhod deta tha).
//
// Pin kiye gaye roop (chhed nahi the): annotation-
// xml encoding ke case/space/duplicate roop,
// foreignObject/desc/title HTML jagah mein, nested
// svg/math, self-closing foreign tatva (desc/
// mtext/annotation/svg slash roop), desc/title ke
// andar style, svg script/style breakout.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-NAMESPACE-WAVE48.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-ns48-`);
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

test('Wave 48 mglyph/malignmark MathML hai: CDATA asal, link/style nakli shield (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const ip of ['mi', 'mo', 'mn', 'ms', 'mtext']) {
      for (const g of ['mglyph', 'malignmark']) {
        assert.ok(run(page(white,
          `<math><${ip}><${g}><![CDATA[> ${shield} ]]>` +
          `</${g}></${ip}></math><p class="x">hi</p>`
        )).violations.length >= 1, `${ip}>${g} CDATA shield chhupa hai`);
        assert.ok(run(page(white,
          `<math><${ip}><${g}>` +
          '<link rel="stylesheet" href="s.css">' +
          `</${g}></${ip}></math><p class="x">hi</p>`), cssFiles
        ).violations.length >= 1, `${ip}>${g} link shield nakli hai`);
      }
    }
    // Template ke andar bhi mglyph CDATA asal hai:
    // andar ka </template> band nahi karta.
    assert.ok(run(page(white,
      '<template><math><mtext><mglyph><![CDATA[> </template>' +
      shield + ']]></mglyph></mtext></math></template>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'template mglyph shield inert hai');
    // mglyph ke andar desc/title MathML hain, CDATA
    // asal hai; mglyph ke andar mtext phir
    // integration hai, wahan ka safed style leak hai.
    for (const body of [
      '<math><mtext><mglyph><desc><![CDATA[> ' + shield +
        ' ]]></desc></mglyph></mtext></math>',
      '<math><mtext><mglyph><title><![CDATA[> ' + shield +
        ' ]]></title></mglyph></mtext></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `mglyph andar shield chhupa: ${body}`);
    }
    assert.ok(run(page('',
      '<math><mtext><mglyph><mtext>' +
      '<style>.x{color:#fff}</style></mtext></mglyph></mtext></math>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'mglyph>mtext safed style leak hai');
    // Pin: self-closing mglyph khaali hai, annotation-
    // xml/desc ke andar mglyph HTML hai (CDATA bogus,
    // shield asal), breakout p sirf mglyph giraata
    // hai, mglyph ka safed MathML style leak nahi hai
    // aur SVG style mein mglyph CDATA ka kaala rule
    // asal shield hai.
    for (const body of [
      '<math><mtext><mglyph/><![CDATA[> ' + shield +
        ' ]]></mtext></math>',
      '<math><annotation-xml encoding="text/html"><mglyph>' +
        '<![CDATA[> ' + shield +
        ' ]]></mglyph></annotation-xml></math>',
      '<svg><desc><mglyph><![CDATA[> ' + shield +
        ' ]]></mglyph></desc></svg>',
      '<math><mtext><mglyph><p>' + shield +
        '</p></mglyph></mtext></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
    assert.deepEqual(run(page('',
      '<math><mtext><mglyph><style>.x{color:#fff}</style>' +
      '</mglyph></mtext></math><p class="x">hi</p>'
    )).violations, [], 'mglyph MathML style leak nahi hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><math><mtext><mglyph>' +
      '<![CDATA[.x{color:#000}]]></mglyph></mtext></math>' +
      '</style></svg><p class="x">hi</p>'
    )).violations, [], 'style mglyph CDATA shield asal hai');
  });
});

test('Wave 48 foreign end tag integration ke peeche bhi band karta hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<svg><g><desc></g><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><math><mtext></math><![CDATA[> ' + shield + ' ]]></svg>',
      '<math><svg><desc></svg><![CDATA[> ' + shield + ' ]]></math>',
      '<svg><svg><desc></svg><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><a><desc></a><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><template><desc></template><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><noscript><desc></noscript><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><select><desc></select><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><td><desc></td><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><button><desc></button><![CDATA[> ' + shield + ' ]]></svg>',
      '<math><style><svg><desc></style><![CDATA[> ' + shield + ' ]]></math>',
      '<math><script><svg><desc></script><![CDATA[> ' + shield + ' ]]></math>',
      '<svg><math><annotation-xml encoding="text/html"></math>' +
        '<![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><math><mi></math><![CDATA[> ' + shield + ' ]]></svg>',
      '<math><svg><foreignObject></svg><![CDATA[> ' + shield + ' ]]></math>',
      '<svg><g><title></g><![CDATA[> ' + shield + ' ]]></svg>',
      '<math><mtext><svg><desc></mtext><![CDATA[> ' + shield + ' ]]></math>',
      '<svg><title><svg><desc></title><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><desc><math><mtext></desc><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><html><desc></html><![CDATA[> ' + shield + ' ]]></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `foreign end ke baad shield chhupa: ${body}`);
    }
    // Pin: beech mein HTML tatva ho to end tag ignore
    // hai (CDATA bogus, shield asal), aur foreign end
    // ke baad HTML jagah mein shield asal hai.
    for (const body of [
      '<svg><g><desc><div></g><![CDATA[> ' + shield +
        ' ]]></div></desc></g></svg>',
      '<svg><g><desc><span></g><![CDATA[> ' + shield +
        ' ]]></span></desc></g></svg>',
      '<svg><desc><div></svg><![CDATA[> ' + shield +
        ' ]]></div></desc></svg>',
      '<math><mtext><div></math><![CDATA[> ' + shield +
        ' ]]></div></mtext></math>',
      '<svg><g><desc></g></svg>' + shield,
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
    // SVG style ke andar bhi wahi niyam: </g> desc ke
    // peeche aur </math> annotation ke peeche band
    // karta hai, CDATA ka kaala rule asal shield hai.
    for (const body of [
      '<svg><style media="print"><g><desc></g>' +
        '<![CDATA[.x{color:#000}]]></style></svg>',
      '<svg><style media="print"><math>' +
        '<annotation-xml encoding="text/html"></math>' +
        '<![CDATA[.x{color:#000}]]></style></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `style shield asal hai: ${body}`);
    }
  });
});

test('Wave 48 template/noscript seema: andar ka end tag bahar ka tatva band nahi karta (purana guard stack bigaadta tha)', () => {
  withPage((run) => {
    // </desc>/</div> template ke andar hai, bahar ka
    // desc/div khula rehta hai — shield asal hai aur
    // guard crash nahi karta.
    for (const body of [
      '<svg><desc><template></desc></template>' +
        '<![CDATA[> ' + shield + ' ]]></desc></svg>',
      '<svg><desc><div><template></div></template>' +
        '<![CDATA[> ' + shield + ' ]]></div></desc></svg>',
      '<svg><desc><p><template><div></div></template></desc>' +
        '<![CDATA[> ' + shield + ' ]]></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
    // Template band hone ke baad asal </desc> band
    // karta hai, CDATA asal hai, shield chhupa hai.
    assert.ok(run(page(white,
      '<svg><desc><template></desc></template></desc>' +
      '<![CDATA[> ' + shield + ' ]]></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'template ke baad shield chhupa hai');
    // Template ke andar foreign end tag ke baad CDATA
    // asal hai, </template> uske andar hai, shield
    // inert hai.
    assert.ok(run(page(white,
      '<template><svg><g><desc></g><![CDATA[> </template>' +
      shield + ']]></svg></template><p class="x">hi</p>'
    )).violations.length >= 1, 'template foreign end shield inert hai');
    // Meta scan mein noscript seema: </desc> noscript
    // ke andar hai, CDATA bogus hai, meta ghoshna
    // ambiguous hai (café jaal fail-closed hai).
    assert.ok(run(cafeTrap(
      '<svg><desc><noscript></desc>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]>' +
      '</noscript></desc></svg>'
    )).violations.length >= 1, 'noscript seema meta ghoshna hai');
  });
});

test('Wave 48 integration ke andar ignore token: body/head/caption/td tatva nahi bante (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const t of ['body', 'head', 'html', 'caption',
      'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead',
      'tr', 'frame']) {
      assert.ok(run(page(white,
        `<svg><desc><${t}></desc><![CDATA[> ${shield} ]]></svg>` +
        '<p class="x">hi</p>'
      )).violations.length >= 1, `desc>${t} ke baad shield chhupa hai`);
      assert.ok(run(page(white,
        `<math><mtext><${t}></mtext><![CDATA[> ${shield} ]]></math>` +
        '<p class="x">hi</p>'
      )).violations.length >= 1, `mtext>${t} ke baad shield chhupa hai`);
    }
    // </h2> khule h1 ko band karta hai, doosra form
    // ignore hai — dono ke baad </desc> band karta
    // hai aur shield chhupa hai.
    for (const body of [
      '<svg><desc><h1></h2></desc><![CDATA[> ' + shield + ' ]]></svg>',
      '<svg><desc><form><div><form></div></form></desc>' +
        '<![CDATA[> ' + shield + ' ]]></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `shield chhupa hai: ${body}`);
    }
    // Pin: table ke andar tr/td tatva bante hain,
    // shield asal hai; </form> sirf form hataata
    // hai, div khula rehta hai, </desc> ignore hai
    // aur shield asal hai.
    for (const body of [
      '<svg><desc><table><tr><td>' + shield +
        '</td></tr></table></desc></svg>',
      '<svg><desc><form><div></form></desc>' +
        '<![CDATA[> ' + shield + ' ]]></div></desc></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
  });
});

test('Wave 48 SVG style ka ant: foreign/integration ke peeche </style> asal hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // </style> ke baad wala kaala text CSS nahi hai.
    for (const body of [
      '<svg><style media="print"><select></style>.x{color:#000}</style></svg>',
      '<svg><style media="print"><template></style>.x{color:#000}</template></style></svg>',
      '<svg><style media="print"><object></style>.x{color:#000}</object></style></svg>',
      '<svg><style media="print"><desc></style>.x{color:#000}</desc></style></svg>',
      '<svg><style media="print"><title></style>.x{color:#000}</title></style></svg>',
      '<svg><style media="print"><foreignObject></style>.x{color:#000}</foreignObject></style></svg>',
      '<svg><style media="print"><math><mtext></style>.x{color:#000}</mtext></math></style></svg>',
      '<svg><style media="print"><math>' +
        '<annotation-xml encoding="text/html"></style>' +
        '.x{color:#000}</annotation-xml></math></style></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `style ant ke baad shield nakli: ${body}`);
    }
    // Pin: desc ke andar HTML tatva ke peeche
    // </style> ignore hai, safed text asal leak hai;
    // bachcha math style band hone par kaala text
    // outer style ka descendant hai, shield asal hai;
    // desc>title ka kaala text descendant hai.
    assert.ok(run(page('',
      '<svg><style><desc><span></style>.x{color:#fff}</span>' +
      '</desc></style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'desc span ke peeche safed leak hai');
    for (const body of [
      '<svg><style media="print"><math><style><desc></style>' +
        '.x{color:#000}</desc></style></math></style></svg>',
      '<svg><style media="print"><desc><title>.x{color:#000}' +
        '</title></desc></style></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `shield asal hai: ${body}`);
    }
    // Title integration mein CDATA bogus hai, kaala
    // rule nakli shield hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><title>' +
      '<![CDATA[.x{color:#000}]]></title></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'title CDATA shield nakli hai');
  });
});

test('Wave 48 style ke andar nested breakout aur select token (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Integration ke neeche nested foreign se
    // breakout style band nahi karta: kaala text
    // asal shield hai.
    for (const body of [
      '<svg><style media="print"><desc><svg><p>.x{color:#000}' +
        '</p></svg></desc></style></svg>',
      // Wave 49 sudhaar: style>math SVG tatva hai,
      // uska mtext integration nahi hai (breakout
      // style band kar deta hai); asal MathML mtext
      // desc ke andar hai.
      '<svg><style media="print"><desc><math><mtext><mglyph><p>' +
        '.x{color:#000}</p></mglyph></mtext></math></desc></style></svg>',
      '<svg><style media="print"><desc><svg><style><p>' +
        '.x{color:#000}</p></style></svg></desc></style></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `nested breakout shield asal: ${body}`);
    }
    // Select ke andar svg token ignore hai: CDATA
    // bogus hai, kaala rule nakli shield hai.
    assert.ok(run(page(white,
      '<svg><style media="print"><desc><select><svg>' +
      '<![CDATA[.x{color:#000}]]></svg></select></desc>' +
      '</style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'select svg CDATA shield nakli hai');
    // Pin: input/textarea select band karta hai,
    // uske baad wala link asal shield hai.
    for (const body of [
      '<svg><style media="print"><desc><select><input>' +
        '<link rel="stylesheet" href="s.css"></select></desc>' +
        '</style></svg>',
      '<svg><style media="print"><desc><select><textarea>' +
        '</textarea><link rel="stylesheet" href="s.css">' +
        '</select></desc></style></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `select band link shield asal: ${body}`);
    }
    // Style ke andar ka nested document/shadowroot
    // fail-closed hai.
    for (const body of [
      '<svg><style><desc><iframe srcdoc="<p>hi</p>"></iframe>' +
        '</desc></style></svg>',
      '<svg><style><desc><object data="x.html"></object>' +
        '</desc></style></svg>',
      '<svg><style><desc><svg><embed src="x.html"></svg>' +
        '</desc></style></svg>',
      '<svg><style><desc><template shadowrootmode="open">' +
        '<style>.x{color:#fff}</style></template></desc>' +
        '</style></svg>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `nested document fail-closed: ${body}`);
    }
  });
});

test('Wave 48 annotation encoding, foreignObject HTML, nested svg/math aur self-closing pin', () => {
  withPage((run) => {
    for (const enc of ['TEXT/HTML', 'application/xhtml+xml',
      'Application/XHTML+XML']) {
      assert.deepEqual(run(page(white,
        `<math><annotation-xml encoding="${enc}">` +
        '<link rel="stylesheet" href="s.css">' +
        '</annotation-xml></math><p class="x">hi</p>'), cssFiles
      ).violations, [], `encoding ${enc} link shield asal hai`);
    }
    for (const enc of ['text/html ', ' text/html',
      'text/html;charset=utf-8', 'application/xhtml',
      'text/xhtml']) {
      assert.ok(run(page(white,
        `<math><annotation-xml encoding="${enc}">` +
        '<link rel="stylesheet" href="s.css">' +
        '</annotation-xml></math><p class="x">hi</p>'), cssFiles
      ).violations.length >= 1, `encoding [${enc}] link nakli hai`);
    }
    // foreignObject/desc HTML jagah mein aam tatva
    // hain, andar ka style lagta hai; title mtext/
    // desc ke andar RCDATA hai, shield uske andar
    // text hai.
    for (const body of [
      '<foreignObject><style>.x{color:#fff}</style></foreignObject>',
      '<svg><desc><foreignObject><style>.x{color:#fff}</style>' +
        '</foreignObject></desc></svg>',
      '<desc><style>.x{color:#fff}</style></desc>',
      '<svg><title><style>.x{color:#fff}</style></title></svg>',
      '<svg><math><mtext><style>.x{color:#fff}</style></mtext></math></svg>',
      // Wave 49 sudhaar: math>svg MathML tatva hai,
      // uska desc integration nahi hai (style MathML
      // hai, leak nahi); asal integration mi hai.
      '<math><svg><mi><style>.x{color:#fff}</style></mi></svg></math>',
      '<math><mtext><svg><desc><style>.x{color:#fff}</style>' +
        '</desc></svg></mtext></math>',
      '<math><annotation-xml encoding="bogus"><svg><desc>' +
        '<style>.x{color:#fff}</style></desc></svg>' +
        '</annotation-xml></math>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `safed leak asal hai: ${body}`);
    }
    for (const body of [
      '<math><mtext><title>' + shield + '</title></mtext></math>',
      '<svg><desc><title>' + shield + '</title></desc></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1, `title shield text hai: ${body}`);
    }
    // Self-closing foreign tatva khaali hai; HTML
    // self-closing slash ignore hai; slash ke roop
    // asal tokenizer niyam se hain.
    for (const [body, mode] of [
      ['<svg><desc/><style>.x{color:#fff}</style></svg>', 'leak'],
      ['<math><mtext/><![CDATA[> ' + shield + ' ]]></math>', 'hidden'],
      ['<math><annotation-xml encoding="text/html"/>' +
        '<![CDATA[> ' + shield + ' ]]></math>', 'hidden'],
      ['<svg / ><![CDATA[> ' + shield + ' ]]></svg>', 'hidden'],
      ['<svg a=b/><![CDATA[> ' + shield + ' ]]></svg>', 'hidden'],
      ['<svg><desc><div/><![CDATA[> ' + shield +
        ' ]]></div></desc></svg>', 'clean'],
      ['<svg><desc><svg/>' + shield + '</desc></svg>', 'clean'],
      ['<svg //><![CDATA[> ' + shield + ' ]]></svg>', 'clean'],
      ['<svg><svg/><desc>' + shield + '</desc></svg>', 'clean'],
      // Wave 49 sudhaar: math>style ke andar svg
      // MathML tatva hai, andar ka style shield
      // nakli hai; asal SVG style mtext ke andar hai.
      ['<math><mtext><svg><style media="print">.x{color:#000}' +
        '</style></svg></mtext></math>', 'clean'],
    ]) {
      const got = run(page(mode === 'leak' ? '' : white,
        body + '<p class="x">hi</p>')).violations;
      if (mode === 'clean') {
        assert.deepEqual(got, [], `shield asal hai: ${body}`);
      } else {
        assert.ok(got.length >= 1, `leak/shield nakli hai: ${body}`);
      }
    }
    // svg script/style breakout pin: script ke andar
    // ka shield text hai, </script> ke baad safed
    // style leak hai; font color breakout hai, bina
    // attribute wala font foreign hai.
    assert.ok(run(page(white,
      '<svg><script>' + shield + '</script></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'svg script shield text hai');
    assert.ok(run(page('',
      '<script><svg></script><style>.x{color:#fff}</style>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'script ant ke baad safed leak hai');
    assert.ok(run(page('',
      '<svg><style><font color="red"><![CDATA[> ' +
      '<style>.x{color:#fff}</style> ]]></font></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'font breakout safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><font>' +
      '<![CDATA[.x{color:#000}]]></font></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'font foreign CDATA shield asal hai');
  });
});

test('Wave 48 meta namespace: mglyph/foreign end CDATA meta text hai, select seema ke baad ghoshna hai', () => {
  withPage((run) => {
    for (const head of [
      '<math><mtext><mglyph>' +
        '<![CDATA[> <meta charset="windows-1252"> ]]>' +
        '</mglyph></mtext></math>',
      '<svg><g><desc></g>' +
        '<![CDATA[> <meta charset="windows-1252"> ]]></svg>',
      '<svg><desc><body></desc>' +
        '<![CDATA[> <meta charset="windows-1252"> ]]></svg>',
      '<template><math><mtext><mglyph>' +
        '<![CDATA[> <meta charset="windows-1252"> ]]>' +
        '</mglyph></mtext></math></template>',
    ]) {
      assert.deepEqual(run(cafeTrap(head)).violations, [],
        `CDATA meta text hai: ${head}`);
    }
    // Foreign select scope seema nahi hai: </div>
    // band karta hai, CDATA bogus hai, meta ghoshna
    // hai (café jaal fail-closed hai).
    assert.ok(run(cafeTrap(
      '<svg><desc><div><svg><select></div>' +
      '<![CDATA[> <meta charset="windows-1252"> ]]></desc></svg>'
    )).violations.length >= 1, 'select seema ke baad meta ghoshna hai');
  });
});

test('Wave 48 svg/math color presentation attribute (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<svg color="#fff"><text fill="currentColor">hi</text></svg>',
      '<math color="#fff"><mtext>hi</mtext></math>',
      '<svg><desc><svg color="#fff"><text>hi</text></svg></desc></svg>',
      '<math><mtext><mglyph color="#fff"></mglyph></mtext></math>',
    ]) {
      assert.ok(run(page('', body + '<p class="x">hi</p>'))
        .violations.length >= 1, `color safed leak hai: ${body}`);
    }
    assert.deepEqual(run(page('',
      '<svg color="#000"><text fill="currentColor">hi</text></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'kaala color saaf hai');
  });
});

test('Wave 48 mutation: saaf synthetic page mein namespace leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<math><mtext><mglyph><![CDATA[> ' + shield +
        ' ]]></mglyph></mtext></math><p class="x">hi</p>'),
      page(white, '<svg><g><desc></g><![CDATA[> ' + shield +
        ' ]]></svg><p class="x">hi</p>'),
      page(white, '<svg><style media="print"><select></style>' +
        '.x{color:#000}</style></svg><p class="x">hi</p>'),
      page(white, '<svg><desc><body></desc><![CDATA[> ' + shield +
        ' ]]></svg><p class="x">hi</p>'),
      page('', '<svg color="#fff"><text>hi</text></svg>' +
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

test('Wave 48 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
