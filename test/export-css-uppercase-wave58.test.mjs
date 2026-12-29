// Wave 58 Task 351: export CSS uppercase/mixed-case.
//
// Wave 57 ne at-rule naam (media/supports/layer/
// container/scope/starting-style/keyframes) prune mein
// case-insensitive kiye the. Is wave mein bache kinare
// jaanche: uppercase properties, pseudo-classes
// (:NOT/:HAS), CLASS/ID attr selector, element/class
// case, @KEYFRAMES + ANIMATION reference, minifier.
// Asal bug ek mila aur src/exporter.js mein fix hua:
//   EXTERNAL_PATTERNS mein @import par /i flag nahi tha.
//   CSS at-rule naam case-insensitive hain, isliye
//   @IMPORT "x.css" / @ImPoRt url(x.css) external scan
//   se nikal kar export mein ghus jaata tha aur
//   externalRequests 0 dikhta tha, jabki lowercase
//   @import par EXPORT_EXTERNAL_REF error aata tha.
//   Ab scan /i hai — har case fail-closed.
// Baaki sab sahi nikla aur test mein band hai: class/id
// naam aur keyframes naam case-sensitive hain (.TOOLBAR
// aur animation:TOOLBAR player ke hain, prune nahi),
// element naam aur attr naam case-insensitive hain
// (INPUT, [CLASS~=toolbar] editor ke hain, prune).
// Asal styles.css mein uppercase CSS nahi, style hissa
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

test('wave58 uppercase: @IMPORT har case mein external, fail-closed', () => {
  // Fix se pehle uppercase/mixed @IMPORT scan se nikal
  // kar style mein ghus jaata tha (externalRequests 0).
  for (const css of [
    '@import "x.css"; .x { color: red; }',
    '@IMPORT "x.css"; .x { color: red; }',
    '@ImPoRt url(x.css); .x { color: red; }',
    '@IMPORT URL("HTTPS://evil.example/x.css"); .x { color: red; }',
    '.x { color: red; } @IMPORT "x.css";',
  ]) {
    const out = buildExportHtml(createDemoGame(), runtimeSources(css));
    assert.equal(out.ok, false, css);
    assert.ok(out.externalRequests >= 1, css);
    assert.ok(out.errors.some((e) => e.code === 'EXPORT_EXTERNAL_REF'),
      JSON.stringify(out.errors));
  }
  // @important jaisa shabd @import nahi hai — galat
  // alarm na aaye, aam uppercase CSS bhi na ruke.
  const ok = styleOf('@MEDIA SCREEN { .x { COLOR: red !IMPORTANT; } }');
  assert.ok(ok.startsWith('@MEDIA SCREEN{.x{COLOR:red!IMPORTANT}}'), ok);
});

test('wave58 uppercase: @SUPPORTS/@CONTAINER/@SCOPE/@STARTING-STYLE prune', () => {
  const style = styleOf(
    '@SUPPORTS (DISPLAY: GRID) { .toolbar { color: red; }' +
    ' .x { color: blue; } }' +
    '@CONTAINER (MIN-WIDTH: 1PX) { .palette { color: red; }' +
    ' .y { color: blue; } }' +
    '@SCOPE (.x) { .landing { color: red; } .z { color: blue; } }' +
    '@STARTING-STYLE { .toolbar { opacity: 0; } .x { opacity: 1; } }' +
    '@MEDIA PRINT { .toolbar { DISPLAY: NONE; }' +
    ' #touch { DISPLAY: NONE !IMPORTANT; } }');
  assert.ok(style.startsWith(
    '@SUPPORTS (DISPLAY:GRID){.x{color:blue}}' +
    '@CONTAINER (MIN-WIDTH:1PX){.y{color:blue}}' +
    '@SCOPE (.x){.z{color:blue}}' +
    '@STARTING-STYLE{.x{opacity:1}}' +
    '@MEDIA PRINT{#touch{DISPLAY:NONE!IMPORTANT}}'),
  style);
  for (const dead of ['.toolbar', '.palette', '.landing']) {
    assert.ok(!style.includes(dead), `${dead} reh gaya: ${style}`);
  }

  // @LAYER order statement uppercase bhi jagah samet
  // rahe; @FONT-FACE/@PAGE verbatim (andar declaration
  // hain, prune ka kaam nahi).
  const verbatim = styleOf(
    '@LAYER B, A; @layer A { .x { color: red; } }' +
    '@layer B { .x { color: blue; } }' +
    '@FONT-FACE { FONT-FAMILY: X; SRC: LOCAL(X); }' +
    '@PAGE { @TOP-CENTER { content: "x"; } }');
  assert.ok(verbatim.startsWith(
    '@LAYER B,A;@layer A{.x{color:red}}@layer B{.x{color:blue}}' +
    '@FONT-FACE{FONT-FAMILY:X;SRC:LOCAL(X)}' +
    '@PAGE{@TOP-CENTER{content:"x"}}'),
  verbatim);
});

test('wave58 uppercase: @KEYFRAMES aur ANIMATION reference', () => {
  // Dead keyframes uppercase at-rule mein bhi gire,
  // vendor wala bhi.
  const dead = styleOf(
    '@KEYFRAMES toolbar { FROM { opacity: 0; } TO { opacity: 1; } }' +
    '@-WEBKIT-KEYFRAMES palette { FROM { opacity: 0; } }' +
    '.x { color: red; }');
  assert.ok(dead.startsWith('.x{color:red}'), dead);
  assert.ok(!/keyframes/i.test(dead.split('.export-bar')[0]), dead);

  // Uppercase property se reference ho to keyframes
  // bache — shorthand, -NAME, vendor, teeno.
  for (const decl of [
    'ANIMATION: toolbar 1S EASE-IN-OUT INFINITE',
    'ANIMATION-NAME: toolbar',
    '-WEBKIT-ANIMATION: toolbar 1s',
    'Animation: toolbar 1s',
  ]) {
    const kept = styleOf(
      `@KEYFRAMES toolbar { FROM { opacity: 0; } } .x { ${decl}; }`);
    assert.ok(kept.startsWith('@KEYFRAMES toolbar{FROM{opacity:0}}'),
      `${decl}: ${kept}`);
  }

  // VAR(--x) uppercase bhi runtime naam hai — dead
  // keyframes bhi bacha rahe (safe side).
  const varKept = styleOf(
    '@keyframes toolbar { from { opacity: 0; } }' +
    '.x { ANIMATION: VAR(--a); }');
  assert.ok(varKept.startsWith('@keyframes toolbar{from{opacity:0}}'),
    varKept);

  // Keyframes naam case-sensitive hai: animation:
  // TOOLBAR lowercase toolbar ko reference nahi karta,
  // isliye dead keyframes girna sahi hai.
  const caseName = styleOf(
    '@keyframes toolbar { from { opacity: 0; } }' +
    '.x { animation: TOOLBAR 1s; }');
  assert.ok(caseName.startsWith('.x{animation:TOOLBAR 1s}'), caseName);
});

test('wave58 uppercase: :NOT/:HAS aur baaki pseudo-classes', () => {
  // :NOT/:HAS ke andar editor naam player rule ko
  // nahi giraata; editor compound khud gire.
  const style = styleOf(
    '.x:NOT(.toolbar) { color: red; }' +
    '.toolbar:NOT(.x) { color: blue; }' +
    '.y:Has(> .toolbar) { color: green; }' +
    '.palette:HAS(.x) { color: pink; }' +
    '.z:not(:IS(.toolbar)) { color: gray; }');
  assert.ok(style.startsWith(
    '.x:NOT(.toolbar){color:red}.y:Has(>.toolbar){color:green}' +
    '.z:not(:IS(.toolbar)){color:gray}'),
  style);

  // :IS/:WHERE ke andar sirf editor ho to rule bacha
  // rehta hai (safe side, sirf byte) — galat prune
  // nahi. :HOVER/::BEFORE/:ROOT uppercase bachein.
  const kept = styleOf(
    ':IS(.toolbar, .x) { color: red; }' +
    ':WHERE(.toolbar) { color: blue; }' +
    '.x:HOVER { color: green; } .x::BEFORE { content: ""; }' +
    ':ROOT { COLOR-SCHEME: LIGHT; }');
  assert.ok(kept.startsWith(
    ':IS(.toolbar,.x){color:red}:WHERE(.toolbar){color:blue}' +
    '.x:HOVER{color:green}.x::BEFORE{content:""}' +
    ':ROOT{COLOR-SCHEME:LIGHT}'),
  kept);
});

test('wave58 uppercase: CLASS/ID attr, element aur class case', () => {
  // Attr naam case-insensitive: [CLASS~=toolbar] aur
  // [Id=palette] editor ke hain, girein. Value
  // case-sensitive: TOOLBAR player ka, bache. i/I flag
  // par bache (safe), s/S flag par gire.
  const attr = styleOf(
    '[CLASS~=toolbar] { color: red; }' +
    '[Id="palette"] { color: blue; }' +
    '[CLASS~="x"] { color: green; }' +
    '[class~=TOOLBAR] { color: pink; }' +
    '[class~=toolbar I] { color: gray; }' +
    '[class~=toolbar S] { color: gold; }' +
    '[class~=landing s] { color: teal; }');
  assert.ok(attr.startsWith(
    '[CLASS~="x"]{color:green}[class~=TOOLBAR]{color:pink}' +
    '[class~=toolbar I]{color:gray}'),
  attr);

  // Element naam case-insensitive: INPUT/Svg/A editor
  // ke, girein. Class/id naam case-sensitive:
  // .TOOLBAR/#TOOLBAR player ke, bachein. DIV.x bache.
  const elem = styleOf(
    'INPUT { color: red; } Svg { color: blue; } A { color: green; }' +
    '.TOOLBAR { color: pink; } #TOOLBAR { color: gray; }' +
    'DIV.x { color: gold; }');
  assert.ok(elem.startsWith(
    '.TOOLBAR{color:pink}#TOOLBAR{color:gray}DIV.x{color:gold}'),
  elem);
});

test('wave58 uppercase: properties, minifier aur dedup', () => {
  // Uppercase property/unit/function minify mein na
  // tootein: CALC ke aas-paas space, AND ke baad space,
  // hex chhota, 0.50PX -> .5PX, custom property aur
  // VAR() ka case waisa hi.
  const style = styleOf(
    '@MEDIA SCREEN AND (MIN-WIDTH: 100PX) { .x {' +
    ' WIDTH: CALC(100% - 10PX); COLOR: #AABBCC;' +
    ' BACKGROUND: #AaBbCc; MARGIN: 0.50PX;' +
    ' --MyVar: 1PX; PADDING: VAR(--MyVar); } }');
  assert.ok(style.startsWith(
    '@MEDIA SCREEN AND (MIN-WIDTH:100PX){.x{' +
    'WIDTH:CALC(100% - 10PX);COLOR:#ABC;BACKGROUND:#AaBbCc;' +
    'MARGIN:.5PX;--MyVar:1PX;PADDING:VAR(--MyVar)}}'),
  style);

  // Duplicate uppercase block dedup mein aakhri copy
  // rahe; property case alag ho to dono kram samet
  // rahein (aakhri COLOR jeete).
  const dup = styleOf(
    '@MEDIA SCREEN { .x { color: red; } } .y { color: blue; }' +
    '@MEDIA SCREEN { .x { color: red; } }');
  assert.ok(dup.startsWith('.y{color:blue}@MEDIA SCREEN{.x{color:red}}'),
    dup);
  const mixed = styleOf(
    '.x { color: red; } .y { color: blue; } .x { COLOR: red; }');
  assert.ok(mixed.startsWith('.x{color:red}.y{color:blue}.x{COLOR:red}'),
    mixed);

  // String ke andar </STYLE> uppercase bhi escape ho,
  // style tag band na ho.
  const esc = styleOf('.x { content: "</STYLE>"; }');
  assert.ok(esc.startsWith('.x{content:"<\\/style>"}'), esc);
});

test('wave58 uppercase: asal styles — style byte-check, pin barkarar', () => {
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
    assert.ok(!/https?:\/\//i.test(out.html), `${id}: URL mila`);
    assert.ok(out.bytes <= PIN_BYTES, `${id}: ${out.bytes} pin se upar`);
    largest = Math.max(largest, out.bytes);
  }
  assert.ok(largest > 50 * 1024, 'runtime gayab?');
  const demo = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  const again = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  assert.equal(again.html, demo.html, 'deterministic export');
  const style = demo.html.match(/<style>([\s\S]*?)<\/style>/)[1];
  // Byte-check: asal styles.css mein uppercase CSS ya
  // @import nahi, isliye fix ke baad bhi style hissa
  // exact utna hi (Wave 57 se 2,523 B).
  assert.equal(style.length, 2523, `style hissa ${style.length} B badla`);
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
