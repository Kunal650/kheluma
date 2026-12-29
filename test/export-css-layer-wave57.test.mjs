// Wave 57 Task 346: export CSS @layer kinare.
//
// Wave 56 ke @layer dedup fix ke aage jaancha. Asal bug
// mile aur src/exporter.js mein fix hue:
//   1. Named @layer block jiske andar sirf editor rule
//      the, prune ke baad poora gir jaata tha. Layer ka
//      order pehli baar aane se sthaapit hota hai, isliye
//      baad wala same-name block aage khisak kar
//      precedence flip kar deta tha (@layer a{editor}
//      @layer b{.x blue} @layer a{.x red} mein blue
//      jeetna chahiye, red jeet jaata). Ab khaali named
//      layer "@layer a{}" bankar rehta hai — nested,
//      dotted (a.b), @media/@supports/@container/@scope
//      ke andar wala bhi. Anonymous layer dobara naam se
//      nahi milta, woh khaali hone par gir sakta hai.
//   2. At-rule naam case-insensitive hain, par prune
//      sirf chhote akshar pehchaanta tha: @LAYER ke andar
//      editor rule bacha rehta tha aur duplicate @LAYER
//      block dedup se gir kar order flip kar sakta tha.
//      Ab media/supports/layer/container/scope/
//      starting-style/keyframes sab case-insensitive.
// Baaki kinare (nested, anonymous, statement banam
// block, !important reversal, layer ke andar
// @media/@supports) kram samet band hain. Asal
// styles.css mein @layer hai hi nahi, style hissa
// byte-identical. Real phone UNTESTED.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

const PIN_BYTES = 106 * 1024;

function runtimeSources(css) {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = readFileSync(
      new URL(`../src/${name}.js`, import.meta.url),
      'utf8'
    );
  }
  return {
    css: css ?? readFileSync(new URL('../styles.css', import.meta.url), 'utf8'),
    jsModules,
  };
}

function styleOf(css) {
  const out = buildExportHtml(createDemoGame(), runtimeSources(css));
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.equal(out.externalRequests, 0);
  return out.html.match(/<style>([\s\S]*?)<\/style>/)[1];
}

test('wave57 layer: editor-only named layer khaali rehkar order rakhe', () => {
  // a pehle sthaapit, b baad mein: normal rule mein
  // blue (b) jeete. Khaali a gira to red jeet jaata.
  const style = styleOf([
    '@layer a { .toolbar { color: red; } }',
    '@layer b { .x { color: blue; } }',
    '@layer a { .x { color: red; } }',
  ].join('\n'));
  assert.ok(style.startsWith(
    '@layer a{}@layer b{.x{color:blue}}@layer a{.x{color:red}}'),
  `layer order flip: ${style}`);
  assert.ok(!style.includes('.toolbar'), style);

  // @media ke andar editor-only, dotted naam, naam ka
  // case (A aur a alag layer), sirf dead keyframes,
  // named ke andar anonymous editor layer — sab mein
  // khaali named layer apni jagah par rahe.
  const cases = [
    ['@layer a { @media screen { .toolbar { color: red; } } }' +
      '@layer b { .x { color: blue; } } @layer a { .x { color: red; } }',
      '@layer a{}@layer b{.x{color:blue}}@layer a{.x{color:red}}'],
    ['@layer a.b { .toolbar { color: red; } }' +
      '@layer c { .x { color: blue; } } @layer a.b { .x { color: red; } }',
      '@layer a.b{}@layer c{.x{color:blue}}@layer a.b{.x{color:red}}'],
    ['@layer A { .toolbar { color: red; } }' +
      '@layer a { .x { color: blue; } } @layer A { .x { color: red; } }',
      '@layer A{}@layer a{.x{color:blue}}@layer A{.x{color:red}}'],
    ['@layer a { @keyframes toolbar { from { opacity: 0; } } }' +
      '@layer b { .x { color: blue; } } @layer a { .x { color: red; } }',
      '@layer a{}@layer b{.x{color:blue}}@layer a{.x{color:red}}'],
    ['@layer a { @layer { .toolbar { color: red; } } }' +
      '@layer b { .x { color: blue; } } @layer a { .x { color: red; } }',
      '@layer a{}@layer b{.x{color:blue}}@layer a{.x{color:red}}'],
  ];
  for (const [css, prefix] of cases) {
    const out = styleOf(css);
    assert.ok(out.startsWith(prefix), `order badla: ${out}`);
    assert.ok(!out.includes('.toolbar'), out);
  }
});

test('wave57 layer: @media/@supports/@container/@scope ke andar khaali named', () => {
  // Wrapper ke andar sthaapit layer bhi na gire, aur
  // wrapper bhi wahin rahe (condition ke saath order
  // sthaapit hona asal semantics hai, flatten nahi).
  const tail = '@layer b { .x { color: blue; } }' +
    '@layer a { .x { color: red; } }';
  const cases = [
    [`@media screen { @layer a { .toolbar { color: red; } } } ${tail}`,
      '@media screen{@layer a{}}@layer b{.x{color:blue}}'],
    [`@supports (display: grid) { @layer a { .toolbar { color: red; } } } ${tail}`,
      '@supports (display:grid){@layer a{}}@layer b{.x{color:blue}}'],
    [`@container (min-width: 1px) { @layer a { .toolbar { color: red; } } } ${tail}`,
      '@container (min-width:1px){@layer a{}}@layer b{.x{color:blue}}'],
    [`@scope (.x) { @layer a { .toolbar { color: red; } } } ${tail}`,
      '@scope (.x){@layer a{}}@layer b{.x{color:blue}}'],
    [`@starting-style { @layer a { .toolbar { opacity: 0; } } } ${tail}`,
      '@starting-style{@layer a{}}@layer b{.x{color:blue}}'],
    [`@media screen { @supports (display: grid) {
        @layer a { .toolbar { color: red; } } } } ${tail}`,
      '@media screen{@supports (display:grid){@layer a{}}}'],
    // Anonymous ke andar named: bachaa kar rakho.
    ['@layer { @layer a { .toolbar { color: red; } } }' +
      '@layer b { .x { color: blue; } }',
      '@layer{@layer a{}}@layer b{.x{color:blue}}'],
  ];
  for (const [css, prefix] of cases) {
    const out = styleOf(css);
    assert.ok(out.startsWith(prefix), `wrapper order badla: ${out}`);
    assert.ok(!out.includes('.toolbar'), out);
  }
});

test('wave57 layer: nested @layer aur nested order statement', () => {
  const nested = styleOf([
    '@layer a { @layer b { .toolbar { color: red; } } }',
    '@layer c { .x { color: blue; } }',
    '@layer a { @layer b { .x { color: red; } } }',
  ].join('\n'));
  assert.ok(nested.startsWith(
    '@layer a{@layer b{}}@layer c{.x{color:blue}}' +
    '@layer a{@layer b{.x{color:red}}}'),
  `nested order flip: ${nested}`);

  // Nested statement sublayer order sthaapit kare:
  // c pehle, b baad mein — b wala red jeete.
  const stmt = styleOf(
    '@layer a { @layer c, b;' +
    ' @layer b { .x { color: red; } }' +
    ' @layer c { .x { color: blue; } } }');
  assert.ok(stmt.startsWith(
    '@layer a{@layer c,b;@layer b{.x{color:red}}' +
    '@layer c{.x{color:blue}}}'),
  `nested statement badla: ${stmt}`);

  // Statement block ke aakhir mein: minifier ";}" ko
  // "}" karta hai — CSS Syntax mein nested } at-rule
  // statement khatm kar deta hai, order waisa hi.
  const stmtEnd = styleOf(
    '@layer a { @layer c, b; }' +
    '@layer a { @layer b { .x { color: red; } }' +
    ' @layer c { .x { color: blue; } } }');
  assert.ok(stmtEnd.startsWith(
    '@layer a{@layer c,b}@layer a{@layer b{.x{color:red}}' +
    '@layer c{.x{color:blue}}}'),
  `statement-end badla: ${stmtEnd}`);
});

test('wave57 layer: anonymous layer — khaali gire, duplicate dono rahein', () => {
  // Khaali anonymous dobara naam se nahi milta, girna
  // surakshit hai; bache hue rule ka kram na badle.
  const empty = styleOf(
    '@layer { .toolbar { color: red; } }' +
    '@layer a { .x { color: blue; } } .x { color: green; }');
  assert.ok(empty.startsWith('@layer a{.x{color:blue}}.x{color:green}'),
    empty);

  // Har anonymous alag layer hai: dusra anonymous a ke
  // baad sthaapit hai, isliye uska red jeete. Duplicate
  // dikhne par bhi dedup dono rakhe.
  const dup = styleOf(
    '@layer { .x { color: red; } }' +
    '@layer a { .x { color: blue; } }' +
    '@layer { .x { color: red; } }');
  assert.ok(dup.startsWith(
    '@layer{.x{color:red}}@layer a{.x{color:blue}}' +
    '@layer{.x{color:red}}'),
  `anonymous dedup flip: ${dup}`);
});

test('wave57 layer: order statement banam block', () => {
  // Statement pehle: b, a order — block ka kram ulta
  // hone par bhi blue (b) jeete.
  const first = styleOf(
    '@layer b, a; @layer a { .x { color: red; } }' +
    '@layer b { .x { color: blue; } }');
  assert.ok(first.startsWith(
    '@layer b,a;@layer a{.x{color:red}}@layer b{.x{color:blue}}'),
  first);

  // Statement baad mein order nahi badalta (pehli baar
  // aana hi order hai) — jagah samet waisa hi rahe.
  const after = styleOf(
    '@layer a { .x { color: red; } }' +
    '@layer b { .x { color: blue; } } @layer b, a;');
  assert.ok(after.startsWith(
    '@layer a{.x{color:red}}@layer b{.x{color:blue}}@layer b,a;'),
  after);

  // Duplicate statement bhi na gire (Wave 56), aur
  // @media ke andar statement wrapper samet rahe,
  // editor rule usi block se gire.
  const inMedia = styleOf(
    '@media screen { @layer b, a; .toolbar { color: red; } }' +
    '@layer a { .x { color: red; } } @layer b { .x { color: blue; } }');
  assert.ok(inMedia.startsWith(
    '@media screen{@layer b,a}@layer a{.x{color:red}}' +
    '@layer b{.x{color:blue}}'),
  inMedia);
  assert.ok(!inMedia.includes('.toolbar'), inMedia);
});

test('wave57 layer: !important reversal — kram aur flag na badle', () => {
  // !important mein layer order ulta chalta hai: pehle
  // layer (a) ka important jeetta hai, unlayered
  // important sabse peeche. Transform sirf kram/flag
  // barkarar rakhe, jeet browser tay karega.
  const style = styleOf([
    '@layer a { .x { color: red !important; } }',
    '@layer b { .x { color: blue !important; } }',
    '.x { color: green !important; }',
    '.x { color: yellow; }',
  ].join('\n'));
  assert.ok(style.startsWith(
    '@layer a{.x{color:red!important}}' +
    '@layer b{.x{color:blue!important}}' +
    '.x{color:green!important}.x{color:yellow}'),
  `important kram badla: ${style}`);

  // "! important" space aur !IMPORTANT case bhi valid
  // hain — flag gira ya judaa nahi.
  const spaced = styleOf(
    '@layer a { .x { color: red ! important; } }' +
    '@layer b { .x { color: blue !IMPORTANT; } }');
  assert.ok(spaced.startsWith(
    '@layer a{.x{color:red! important}}' +
    '@layer b{.x{color:blue!IMPORTANT}}'),
  spaced);

  // Ek hi layer mein duplicate important rule: aakhri
  // copy rahe, beech wala blue usse pehle — red jeete.
  const dup = styleOf(
    '@layer a { .x { color: red !important; }' +
    ' .x { color: blue !important; }' +
    ' .x { color: red !important; } }');
  assert.ok(dup.startsWith(
    '@layer a{.x{color:blue!important}.x{color:red!important}}'),
  dup);
});

test('wave57 layer: layer ke andar @media/@supports, bache rule ka kram', () => {
  const style = styleOf([
    '@layer a {',
    '  @media screen { .toolbar { color: red; } .x { color: red; } }',
    '  @supports (display: grid) { .palette { color: red; }',
    '    .y { color: red; } }',
    '}',
    '@layer b { .x { color: blue; } }',
  ].join('\n'));
  assert.ok(style.startsWith(
    '@layer a{@media screen{.x{color:red}}' +
    '@supports (display:grid){.y{color:red}}}' +
    '@layer b{.x{color:blue}}'),
  style);

  // Editor rule beech se gire to bache hue rule ka
  // aapas ka kram waisa hi (aakhri .x green jeete).
  const order = styleOf(
    '@layer a { .x { color: red; } .toolbar { color: red; }' +
    ' .y { color: blue; } .palette { color: red; }' +
    ' .x { color: green; } }');
  assert.ok(order.startsWith(
    '@layer a{.x{color:red}.y{color:blue}.x{color:green}}'),
  order);

  // Shared selector list layer ke andar: editor selector
  // gire, player selector usi layer mein rahe.
  const shared = styleOf(
    '@layer a { .toolbar, .x { color: red; } }' +
    '@layer b { .x { color: blue; } }');
  assert.ok(shared.startsWith(
    '@layer a{.x{color:red}}@layer b{.x{color:blue}}'),
  shared);

  // Layer ka naam editor shabd ho to bhi layer player
  // ka hai — naam dekh kar rule na gire.
  const named = styleOf(
    '@layer toolbar { .x { color: red; } }' +
    '@layer palette { .x { color: blue; } }');
  assert.ok(named.startsWith(
    '@layer toolbar{.x{color:red}}@layer palette{.x{color:blue}}'),
  named);

  // Print layer: editor print rule gire, #touch chhupana
  // layer ke andar bhi bacha rahe.
  const print = styleOf(
    '@media print { @layer a { .toolbar { display: none; }' +
    ' #touch { display: none !important; } } }' +
    '@layer b { .x { color: blue; } }');
  assert.ok(print.startsWith(
    '@media print{@layer a{#touch{display:none!important}}}' +
    '@layer b{.x{color:blue}}'),
  print);
});

test('wave57 layer: uppercase @LAYER/@MEDIA — prune aur dedup dono sahi', () => {
  // Duplicate @LAYER block dedup se na gire (order flip).
  const dup = styleOf(
    '@LAYER a { .x { color: red; } }' +
    '@layer b { .x { color: blue; } }' +
    '@LAYER a { .x { color: red; } }');
  assert.ok(dup.startsWith(
    '@LAYER a{.x{color:red}}@layer b{.x{color:blue}}' +
    '@LAYER a{.x{color:red}}'),
  `uppercase dedup flip: ${dup}`);

  // @LAYER ke andar editor rule gire, player bache.
  const editor = styleOf(
    '@LAYER a { .toolbar { color: red; } .x { color: blue; } }');
  assert.ok(editor.startsWith('@LAYER a{.x{color:blue}}'), editor);
  assert.ok(!editor.includes('.toolbar'), editor);

  // Mixed-case khaali named layer bhi order rakhe, aur
  // @MEDIA ke andar wala named layer bhi.
  const mixed = styleOf(
    '@LaYeR a { .toolbar { color: red; } }' +
    '@layer b { .x { color: blue; } } @layer a { .x { color: red; } }');
  assert.ok(mixed.startsWith(
    '@LaYeR a{}@layer b{.x{color:blue}}@layer a{.x{color:red}}'),
  mixed);
  const media = styleOf(
    '@MEDIA screen { @layer a { .toolbar { color: red; } } }' +
    '@layer b { .x { color: blue; } } @layer a { .x { color: red; } }');
  assert.ok(media.startsWith(
    '@MEDIA screen{@layer a{}}@layer b{.x{color:blue}}' +
    '@layer a{.x{color:red}}'),
  media);
});

test('wave57 layer: asal styles — player bacha, editor gira, pin barkarar', () => {
  const sources = runtimeSources();
  const cases = [
    { id: 'demo', game: createDemoGame() },
    ...TEMPLATES.map((tpl) => ({
      id: tpl.id,
      game: JSON.parse(JSON.stringify(tpl.game)),
    })),
  ];
  let largest = 0;
  for (const { id, game } of cases) {
    const out = buildExportHtml(game, sources, { lang: 'hi' });
    assert.equal(out.ok, true, `${id}: ${JSON.stringify(out.errors)}`);
    assert.equal(out.externalRequests, 0, id);
    assert.ok(!/https?:\/\//.test(out.html), `${id}: URL mila`);
    assert.ok(out.bytes <= PIN_BYTES, `${id}: ${out.bytes} pin se upar`);
    largest = Math.max(largest, out.bytes);
  }
  assert.ok(largest > 50 * 1024, 'runtime gayab?');
  const demo = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  const again = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  assert.equal(again.html, demo.html, 'deterministic export');
  const style = demo.html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.ok(style.length <= 2600, `style hissa ${style.length} B bada`);
  assert.ok(!style.includes('@layer'), 'asal CSS mein layer aaya?');
  for (const live of [':root{color-scheme:light}', 'canvas#game{',
    '.touch-controls{', '.touch-btn{', '.signboard-card{', '#touch{',
    '@media print{', '#touch{display:none!important}']) {
    assert.ok(style.includes(live), `player css ${live} gayab`);
  }
  for (const dead of ['.toolbar', '.palette', '.landing', 'cb-safe',
    'skeleton-shimmer', '.template-card']) {
    assert.ok(!style.includes(dead), `editor css ${dead} reh gaya`);
  }
});
