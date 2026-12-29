// Wave 50 Task 314: print cross-nested aur —
// math>svg>math, foreignObject, annotation-xml,
// template ke andar svg, noscript ke andar foreign,
// integration point ke andar style, mglyph/
// malignmark aur gehre nesting.
//
// Wave 49 mein cross-nested svg/math parent ka
// namespace lene laga tha. Is task mein aur kinare
// synthetic case se jaanche gaye (165 + 43 case).
// Teen chhed mile, har ek pehle saabit hua (purana
// guard PASS, kagaz par safed chhapta), phir
// test/print-guard-core.mjs mein band hua:
//   - Breakout pop MathML annotation-xml par rukta
//     hai: encoding na ho tab bhi div/font/table
//     usi ke andar HTML banta hai aur uske band
//     hone ke baad wapas foreign jagah hai (CDATA
//     asal, link/style shield nakli). Purana guard
//     annotation-xml samet sab foreign gira deta
//     tha, isliye math>annotation-xml>div ke baad
//     wala CDATA bogus comment maan kar chhupa
//     shield asal maan leta tha. Yahi roop
//     mglyph/malignmark ke andar annotation, template
//     ke andar annotation, SVG style ke andar
//     desc>math>annotation CDATA safed rule aur
//     meta scan ke café jaal par bhi tha. Breakout
//     tatva khud HTML hai (div ke andar ka shield
//     asal hai, embed nested document hai).
//   - SVG style ke andar ka nested style khud bhi
//     stylesheet hai: uska media outer se alag ho
//     sakta hai. Purana guard sirf descendant text
//     outer media se gin-ta tha, isliye outer screen
//     style ke andar desc/foreignObject/g ka print
//     safed rule adrishya tha. Ab outer text aur
//     nested tatva dono document order mein ginne
//     jaate hain; template/select ke andar ka nested
//     style inert/ignore hi rehta hai, MathML nested
//     style stylesheet nahi hai.
//   - SVG style ke andar integration noscript ka
//     text kaccha markup samet descendant hai:
//     scripting chalu ho to andar ke <style> tag
//     samet kaala rule outer CSS mein galat rule
//     hai, shield nahi hai. Purana guard tag hata
//     kar use outer print style ka shield maan leta
//     tha. Saada text rule dono mahaul mein shield
//     rehta hai; andar ka style/link leak-only
//     jaancha jaata hai.
// Pin kiye gaye roop (chhed nahi the): triple aur
// chaar-gehra cross parent namespace hi rakhta hai
// (math>svg>math>mtext link asal, desc nakli;
// svg>math>svg>desc asal, mtext nakli), foreignObject
// ke andar math/svg apne namespace ke hain, template
// ke andar svg/math inert hai par foreign template
// ke andar integration template inert hai, noscript
// ke andar foreign leak-only hai par foreign
// noscript aam tatva hai, mglyph/malignmark ke
// andar mtext/annotation-html integration asal hai
// aur desc/svg-desc nakli hai.
//
// Asal pages par koi leak nahi mila — koi page CSS
// nahi badla, screen roop untouched. Sach: asal
// print abhi UNTESTED hai, users 0, revenue ₹0,
// pilot gate 0/10. Ye CSS-level sim hai, kagaz ka
// saboot nahi. Detail:
// docs/PRINT-CROSS-NESTED-WAVE50.md.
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
  const dir = mkdtempSync(`${tmpdir()}/kheluma-cross50-`);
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

test('Wave 50 gehra cross pin: triple/chaar-gehra parent namespace, foreignObject ke andar asal namespace', () => {
  withPage((run) => {
    for (const body of [
      '<math><svg><math><desc>' + link + '</desc></math></svg></math>',
      '<svg><math><svg><mtext>' + link + '</mtext></svg></math></svg>',
      '<svg><math><svg><math><mtext>' + link +
        '</mtext></math></svg></math></svg>',
      '<math><svg><math><svg><desc>' + link +
        '</desc></svg></math></svg></math>',
      '<math><svg><math><desc><![CDATA[> ' + shield +
        ' ]]></desc></math></svg></math>',
      '<math><svg><math>' +
        '<style media="print">.x{color:#000}</style></math></svg></math>',
      '<svg><foreignObject><math><desc>' + link +
        '</desc></math></foreignObject></svg>',
      '<math><svg><foreignObject>' + link +
        '</foreignObject></svg></math>',
      '<svg><foreignObject><template>' + shield +
        '</template></foreignObject></svg>',
      '<svg><foreignObject><select>' + shield +
        '</select></foreignObject></svg>',
      '<svg><foreignObject><select><svg><desc>' + link +
        '</desc></svg></select></foreignObject></svg>',
      '<svg><foreignObject><noscript>' + shield +
        '</noscript></foreignObject></svg>',
      '<svg><foreignObject><title>' + shield +
        '</title></foreignObject></svg>',
      '<svg><foreignObject><textarea>' + shield +
        '</textarea></foreignObject></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `shield nakli hai: ${body}`);
    }
    for (const body of [
      '<math><svg><math><mtext>' + link + '</mtext></math></svg></math>',
      '<svg><math><svg><desc>' + link + '</desc></svg></math></svg>',
      '<svg><math><svg><math><desc>' + link +
        '</desc></math></svg></math></svg>',
      '<math><svg><math><svg><mtext>' + link +
        '</mtext></svg></math></svg></math>',
      '<math><svg><math><mtext><![CDATA[> ' + shield +
        ' ]]></mtext></math></svg></math>',
      '<svg><math><svg>' +
        '<style media="print">.x{color:#000}</style></svg></math></svg>',
      '<svg><foreignObject><math><mtext>' + link +
        '</mtext></math></foreignObject></svg>',
      '<svg><foreignObject><svg><desc>' + link +
        '</desc></svg></foreignObject></svg>',
      '<svg><math><foreignObject>' + link +
        '</foreignObject></math></svg>',
      '<svg><foreignObject><template>' + shield +
        '</template>' + shield + '</foreignObject></svg>',
      '<svg><foreignObject><select></select>' + shield +
        '</foreignObject></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `shield asal hai: ${body}`);
    }
    // Safed leak gehre cross mein namespace se hai.
    assert.ok(run(page('',
      '<svg><math><svg><style>.x{color:#fff}</style></svg></math></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'svg>math>svg style safed leak hai');
    assert.deepEqual(run(page('',
      '<math><svg><math><style>.x{color:#fff}</style></math></svg></math>' +
      '<p class="x">hi</p>'
    )).violations, [], 'math>svg>math style MathML hai, leak nahi');
    assert.ok(run(page('',
      '<svg><foreignObject><style>.x{color:#fff}</style>' +
      '</foreignObject></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'foreignObject style safed leak hai');
  });
});

test('Wave 50 annotation-xml breakout: pop annotation par rukta hai, CDATA/link shield nakli hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<math><annotation-xml><div></div><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<math><annotation-xml><div></div>' + link +
        '</annotation-xml></math>',
      '<math><annotation-xml><div></div>' + shield +
        '</annotation-xml></math>',
      '<math><annotation-xml><foo><div></div><![CDATA[> ' +
        shield + ' ]]></annotation-xml></math>',
      '<math><svg><annotation-xml><div></div><![CDATA[> ' +
        shield + ' ]]></annotation-xml></svg></math>',
      '<math><annotation-xml><font color="black"></font>' +
        '<![CDATA[> ' + shield + ' ]]></annotation-xml></math>',
      '<math><annotation-xml><table></table><![CDATA[> ' +
        shield + ' ]]></annotation-xml></math>',
      '<math><annotation-xml><p></p><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<math><annotation-xml><br><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<math><annotation-xml><img><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<template><math><annotation-xml><div></div>' +
        '<![CDATA[> </template> ' + shield +
        ' ]]></annotation-xml></math></template>',
      '<math><annotation-xml><svg><style><div></div></style>' +
        '</svg><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math>',
      '<svg><desc><math><annotation-xml><svg><style>' +
        '<div></div><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math></desc></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `annotation breakout ke baad shield nakli hai: ${body}`);
    }
    for (const mg of ['mglyph', 'malignmark']) {
      assert.ok(run(page(white,
        `<math><mtext><${mg}><annotation-xml><div></div>` +
        '<![CDATA[> ' + shield +
        ` ]]></annotation-xml></${mg}></mtext></math>` +
        '<p class="x">hi</p>'
      )).violations.length >= 1,
      `${mg} annotation breakout shield nakli hai`);
      assert.deepEqual(run(page(white,
        `<math><mtext><${mg}><annotation-xml><div>` + shield +
        `</div></annotation-xml></${mg}></mtext></math>` +
        '<p class="x">hi</p>'
      )).violations, [], `${mg} annotation div shield asal hai`);
    }
    // Breakout tatva khud HTML hai: div ke andar ka
    // shield asal hai, div ka color presentation
    // attribute nahi hai, inline safed leak hai, aur
    // embed nested document fail-closed hai.
    assert.deepEqual(run(page(white,
      '<math><annotation-xml><div>' + shield +
      '</div></annotation-xml></math><p class="x">hi</p>'
    )).violations, [], 'annotation div shield asal hai');
    assert.deepEqual(run(page('',
      '<math><annotation-xml><div color="#fff">x</div>' +
      '</annotation-xml></math><p class="x">hi</p>'
    )).violations, [], 'annotation div color leak nahi hai');
    assert.ok(run(page('',
      '<math><annotation-xml><div style="color:#fff">x</div>' +
      '</annotation-xml></math><p class="x">hi</p>'
    )).violations.length >= 1, 'annotation div inline safed leak hai');
    assert.ok(run(page(white,
      '<math><annotation-xml><embed src="x"></annotation-xml>' +
      '</math>' + shield + '<p class="x">hi</p>'
    )).violations.length >= 1, 'annotation embed fail-closed hai');
    // Pin: annotation-html aur svg annotation mein
    // breakout ke baad CDATA bogus hai, shield asal
    // hai; div ke peeche </annotation-xml> ignore hai.
    for (const body of [
      '<math><annotation-xml encoding="text/html"><div></div>' +
        '<![CDATA[> ' + shield + ' ]]></annotation-xml></math>',
      '<svg><math><annotation-xml encoding="text/html">' +
        '<div></div><![CDATA[> ' + shield +
        ' ]]></annotation-xml></math></svg>',
      '<math><annotation-xml><div></annotation-xml>' +
        '<![CDATA[> ' + shield +
        ' ]]></div></annotation-xml></math>',
      '<math><annotation-xml><div><svg><desc>' + link +
        '</desc></svg></div></annotation-xml></math>',
      '<math><annotation-xml><div></div><svg><desc>' + link +
        '</desc></svg></annotation-xml></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `shield asal hai: ${body}`);
    }
    // SVG style ke andar desc>math>annotation:
    // breakout ke baad CDATA asal hai — safed rule
    // leak hai, kaala rule asal shield hai.
    assert.ok(run(page('',
      '<svg><style><desc><math><annotation-xml><div></div>' +
      '<![CDATA[.x{color:#fff}]]></annotation-xml></math>' +
      '</desc></style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'style annotation CDATA safed leak hai');
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><desc><math><annotation-xml>' +
      '<div></div><![CDATA[.x{color:#000}]]></annotation-xml>' +
      '</math></desc></style></svg><p class="x">hi</p>'
    )).violations, [], 'style annotation CDATA shield asal hai');
  });
});

test('Wave 50 nested style: SVG style ke andar ka style khud stylesheet hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    // Outer screen, nested print safed: shield ke
    // baad aaye to kagaz par safed chhapta hai.
    for (const body of [
      '<svg><style media="screen"><desc>' +
        '<style media="print">.x{color:#fff}</style>' +
        '</desc></style></svg>',
      '<svg><style media="screen"><foreignObject>' +
        '<style media="print">.x{color:#fff}</style>' +
        '</foreignObject></style></svg>',
      '<svg><style media="screen"><g>' +
        '<style media="print">.x{color:#fff}</style>' +
        '</g></style></svg>',
      '<svg><style media="screen"><g><style media="screen">' +
        '<desc><style media="print">.x{color:#fff}</style>' +
        '</desc></style></g></style></svg>',
      '<svg><style media="screen"><desc>' +
        '<style media="print"/>.x{color:#fff}</style>' +
        '</desc></style></svg>',
      '<svg><style media="screen"><g>' +
        '<style media="print">.x{color:#fff}<p>hi</p>' +
        '</style></g></style></svg>',
      '<svg><style media="screen"><desc><math><style><mtext>' +
        '<style media="print">.x{color:#fff}</style>' +
        '</mtext></style></math></desc></style></svg>',
    ]) {
      assert.ok(run(page(shield, body + '<p class="x">hi</p>'))
        .violations.length >= 1,
      `nested print safed leak hai: ${body}`);
    }
    // Ulta roop bhi asal hai: nested print kaala
    // shield hai, chahe outer screen ho.
    for (const body of [
      '<svg><style media="screen"><desc>' +
        '<style media="print">.x{color:#000}</style>' +
        '</desc></style></svg>',
      '<svg><style media="screen"><g><style media="screen">' +
        '<desc><style media="print">.x{color:#000}</style>' +
        '</desc></style></g></style></svg>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'))
        .violations, [], `nested print shield asal hai: ${body}`);
    }
    // Pin: type text/plain nested style stylesheet
    // nahi hai, template/select ke andar ka nested
    // shield inert/ignore hai, MathML nested style
    // shield nahi hai, self-closing nested khaali hai.
    assert.deepEqual(run(page(shield,
      '<svg><style media="screen"><desc>' +
      '<style type="text/plain" media="print">.x{color:#fff}</style>' +
      '</desc></style></svg><p class="x">hi</p>'
    )).violations, [], 'nested type plain leak nahi hai');
    for (const body of [
      '<svg><style media="screen"><desc><template>' +
        '<style media="print">.x{color:#000}</style>' +
        '</template></desc></style></svg>',
      '<svg><style media="screen"><desc><select>' +
        '<style media="print">.x{color:#000}</style>' +
        '</select></desc></style></svg>',
      '<svg><style media="screen"><desc><math>' +
        '<style media="print">.x{color:#000}</style>' +
        '</math></desc></style></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1,
      `nested shield nakli hai: ${body}`);
    }
    assert.deepEqual(run(page(shield,
      '<svg><style media="screen"><g><style media="print"/>' +
      '.x{color:#fff}</g></style></svg><p class="x">hi</p>'
    )).violations, [], 'self-closing nested style khaali hai');
  });
});

test('Wave 50 noscript style ke andar: tag samet kaala rule shield nahi hai (purana guard PASS deta tha)', () => {
  withPage((run) => {
    for (const body of [
      '<svg><style media="print"><desc><noscript>' +
        '<style media="print">.x{color:#000}</style>' +
        '</noscript></desc></style></svg>',
      '<svg><style media="print"><desc><noscript>' +
        '<b>.x{color:#000}</b></noscript></desc></style></svg>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'))
        .violations.length >= 1,
      `noscript shield nakli hai: ${body}`);
    }
    // Saada text rule dono mahaul mein descendant
    // text hai: kaala shield hai, safed leak hai.
    assert.deepEqual(run(page(white,
      '<svg><style media="print"><desc><noscript>' +
      '.x{color:#000}</noscript></desc></style></svg>' +
      '<p class="x">hi</p>'
    )).violations, [], 'noscript saada kaala shield asal hai');
    assert.ok(run(page('',
      '<svg><style media="print"><desc><noscript>' +
      '.x{color:#fff}</noscript></desc></style></svg>' +
      '<p class="x">hi</p>'
    )).violations.length >= 1, 'noscript saada safed leak hai');
    // Andar ka safed style/link leak-only hai.
    assert.ok(run(page(shield,
      '<svg><style media="screen"><desc><noscript>' +
      '<style media="print">.x{color:#fff}</style>' +
      '</noscript></desc></style></svg><p class="x">hi</p>'
    )).violations.length >= 1, 'noscript nested safed leak hai');
    assert.ok(run(page(shield,
      '<svg><style media="screen"><desc><noscript>' +
      '<link rel="stylesheet" href="w.css">' +
      '</noscript></desc></style></svg><p class="x">hi</p>'
    ), cssFiles).violations.length >= 1,
    'noscript safed sheet leak hai');
  });
});

test('Wave 50 template/noscript/mglyph gehre pin', () => {
  withPage((run) => {
    for (const body of [
      '<template><svg><desc>' + shield + '</desc></svg></template>',
      '<template><math><mtext>' + shield +
        '</mtext></math></template>',
      '<template><svg><foreignObject><template>' + shield +
        '</template></foreignObject></svg></template>',
      '<svg><template><desc><template>' + shield +
        '</template></desc></template></svg>',
      '<math><template><mtext><template>' + shield +
        '</template></mtext></template></math>',
      '<noscript><svg><desc>' + shield +
        '</desc></svg></noscript>',
      '<svg><math><noscript><mtext>' + link +
        '</mtext></noscript></math></svg>',
      '<math><svg><noscript><desc>' + link +
        '</desc></noscript></svg></math>',
    ]) {
      assert.ok(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations.length >= 1,
      `shield nakli hai: ${body}`);
    }
    for (const body of [
      '<svg><template><desc>' + shield + '</desc></template></svg>',
      '<svg><template><desc><template>' + shield +
        '</template>' + shield + '</desc></template></svg>',
      '<svg><noscript><desc>' + link + '</desc></noscript></svg>',
      '<math><noscript><mtext>' + link +
        '</mtext></noscript></math>',
      '<svg><math><noscript><desc>' + link +
        '</desc></noscript></math></svg>',
      '<math><svg><noscript><mtext>' + link +
        '</mtext></noscript></svg></math>',
    ]) {
      assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
        cssFiles).violations, [], `shield asal hai: ${body}`);
    }
    assert.deepEqual(run(page('',
      '<template><svg><style>.x{color:#fff}</style></svg></template>' +
      '<p class="x">hi</p>'
    )).violations, [], 'template safed style inert hai');
    assert.ok(run(page('',
      '<noscript><svg><desc><style>.x{color:#fff}</style></desc>' +
      '</svg></noscript><p class="x">hi</p>'
    )).violations.length >= 1, 'noscript safed style leak hai');
    for (const mg of ['mglyph', 'malignmark']) {
      for (const body of [
        `<math><mtext><${mg}><svg><desc>` + link +
          `</desc></svg></${mg}></mtext></math>`,
        `<math><mtext><${mg}><desc>` + link +
          `</desc></${mg}></mtext></math>`,
        `<math><mtext><${mg}><annotation-xml>` + link +
          `</annotation-xml></${mg}></mtext></math>`,
        `<math><mtext><${mg}>` + shield + `</${mg}></mtext></math>`,
        `<svg><math><${mg}><mtext>` + link +
          `</mtext></${mg}></math></svg>`,
        `<math><svg><${mg}><desc>` + link +
          `</desc></${mg}></svg></math>`,
      ]) {
        assert.ok(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations.length >= 1,
        `${mg} shield nakli hai: ${body}`);
      }
      for (const body of [
        `<math><mtext><${mg}><math><mtext>` + link +
          `</mtext></math></${mg}></mtext></math>`,
        `<math><mtext><${mg}><mtext>` + link +
          `</mtext></${mg}></mtext></math>`,
        `<math><mtext><${mg}>` +
          '<annotation-xml encoding="text/html">' + link +
          `</annotation-xml></${mg}></mtext></math>`,
        `<svg><math><${mg}><desc>` + link +
          `</desc></${mg}></math></svg>`,
        `<math><svg><${mg}><mtext>` + link +
          `</mtext></${mg}></svg></math>`,
      ]) {
        assert.deepEqual(run(page(white, body + '<p class="x">hi</p>'),
          cssFiles).violations, [],
        `${mg} shield asal hai: ${body}`);
      }
    }
  });
});

test('Wave 50 meta cross: annotation breakout CDATA meta text hai, integration CDATA meta ghoshna hai', () => {
  withPage((run) => {
    const meta = '<meta charset="windows-1252">';
    for (const head of [
      '<math><annotation-xml><div></div><![CDATA[> ' + meta +
        ' ]]></annotation-xml></math>',
      '<math><svg><math><desc><![CDATA[> ' + meta +
        ' ]]></desc></math></svg></math>',
      '<svg><math><svg><mtext><![CDATA[> ' + meta +
        ' ]]></mtext></svg></math></svg>',
    ]) {
      assert.deepEqual(run(cafeTrap(head)).violations, [],
        `cross CDATA meta text hai: ${head}`);
    }
    for (const head of [
      '<math><annotation-xml><div><![CDATA[> ' + meta +
        ' ]]></div></annotation-xml></math>',
      '<math><svg><math><mtext><![CDATA[> ' + meta +
        ' ]]></mtext></math></svg></math>',
      '<svg><math><svg><desc><![CDATA[> ' + meta +
        ' ]]></desc></svg></math></svg>',
    ]) {
      assert.ok(run(cafeTrap(head)).violations.length >= 1,
        `integration CDATA meta ghoshna hai: ${head}`);
    }
  });
});

test('Wave 50 mutation: saaf synthetic page mein cross-nested leak daalo to guard fail', () => {
  withPage((run) => {
    const saaf = page(
      '<style>:root{color-scheme:light} ' +
      'body{color:#000;background:#fff} .x{color:#000} ' +
      '@media print{.x{color:#000}}</style>'
    );
    assert.deepEqual(run(saaf).violations, [], 'saaf page pass');
    const leaks = [
      page(white, '<math><annotation-xml><div></div>' +
        '<![CDATA[> ' + shield +
        ' ]]></annotation-xml></math><p class="x">hi</p>'),
      page(shield, '<svg><style media="screen"><desc>' +
        '<style media="print">.x{color:#fff}</style>' +
        '</desc></style></svg><p class="x">hi</p>'),
      page(white, '<svg><style media="print"><desc><noscript>' +
        '<style media="print">.x{color:#000}</style>' +
        '</noscript></desc></style></svg><p class="x">hi</p>'),
      page('', '<svg><style><desc><math><annotation-xml>' +
        '<div></div><![CDATA[.x{color:#fff}]]>' +
        '</annotation-xml></math></desc></style></svg>' +
        '<p class="x">hi</p>'),
      page(white, '<math><mtext><mglyph><annotation-xml>' +
        '<div></div><![CDATA[> ' + shield +
        ' ]]></annotation-xml></mglyph></mtext></math>' +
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

test('Wave 50 asal pages: guard saaf hai, unresolved nahi deta', () => {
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
