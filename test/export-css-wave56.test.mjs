// Wave 56 Task 341: export CSS prune kinare.
//
// Wave 55 prune ko gehrai se jaancha; asal bug mile aur
// src/exporter.js mein fix hue:
//   1. Functional pseudo wala editor rule bacha tha
//      (.toolbar:not(.x), select:not([hidden])) — ab
//      [...]/(...) ke andar ka naam shart nahi, bahar
//      ka dead naam rule giraata hai. :not(.toolbar)
//      aur .x:not(.landing) player ke hain, bache.
//   2. Comment ko space banaane se .a/**/.b compound
//      descendant ban jaata tha (comment whitespace
//      nahi hai) — ab space sirf token judne par.
//   3. @layer order statement/block dedup se layer
//      precedence flip ho sakti thi — woh ab dedup
//      se bahar hain; aam duplicate rule ab bhi ek.
//   4. @keyframes toolbar jaisa editor-naam wala
//      keyframes player animation ke saath kat jaata
//      tha — ab bache hue rule ka animation reference
//      dekha jaata hai; sirf editor use kare to gira.
//   5. Escape-aware scan: [data-x=a\].toolbar].a aur
//      .\{ jaise selector ab galat nahi kat-te.
// Asal styles.css par style hissa byte-identical
// (2,523 B), pin 106 KiB waisa hi. Real phone UNTESTED.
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

test('wave56 css: nested @media/@supports/@layer/@container, print, dark', () => {
  const style = styleOf([
    '@media screen { @supports (display: grid) {',
    '  @media (min-width: 1px) { .toolbar { color: red; } .a { color: blue; } }',
    '} }',
    '@supports selector(.a) { .palette { color: red; } .b { color: blue; } }',
    '@supports not (display: grid) { .landing { color: red; } .c { color: blue; } }',
    '@layer player { .rules { color: red; } .d { color: blue; } }',
    '@container (min-width: 1px) { .tutorial { color: red; } .e { color: blue; } }',
    '@scope (.a) { .feedback { color: red; } .f { color: blue; } }',
    '@starting-style { .toolbar { opacity: 0; } .g { opacity: 1; } }',
    '@media print { @page { margin: 1cm; } .toolbar { display: none; }',
    '  #touch { display: none !important; } }',
    '@media (prefers-color-scheme: dark) {',
    '  .toolbar { background: #000; } body { background: #111; } }',
    '@media (prefers-reduced-motion: reduce) {',
    '  .skeleton-block { animation: none; } * { transition: none; } }',
  ].join('\n'));
  for (const live of [
    '@media screen{@supports (display:grid){@media (min-width:1px){.a{color:blue}}}}',
    '@supports selector(.a){.b{color:blue}}',
    '@supports not (display:grid){.c{color:blue}}',
    '@layer player{.d{color:blue}}',
    '@container (min-width:1px){.e{color:blue}}',
    '@scope (.a){.f{color:blue}}',
    '@starting-style{.g{opacity:1}}',
    '@media print{@page{margin:1cm}#touch{display:none!important}}',
    '@media (prefers-color-scheme:dark){body{background:#111}}',
    '@media (prefers-reduced-motion:reduce){*{transition:none}}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  for (const dead of ['.toolbar', '.palette', '.landing', '.rules{',
    '.tutorial', '.feedback', '.skeleton-block']) {
    assert.ok(!style.includes(dead), `editor css ${dead} reh gaya: ${style}`);
  }
});

test('wave56 css: :not/:is/:has/:where aur pseudo-element', () => {
  const style = styleOf([
    '.toolbar:not(.x) { color: red; }',
    '.landing:is(.x) { color: red; }',
    'select:not([hidden]) { color: red; }',
    '.palette:has(> button) { color: red; }',
    '.toolbar:nth-child(2) { color: red; }',
    '.toolbar::before { content: "x"; }',
    'li::marker { color: red; }',
    '.x:not(.landing) { color: blue; }',
    ':not(.toolbar) { color: blue; }',
    ':is(.toolbar, .touch-btn) { color: blue; }',
    'main:has(.toolbar) { color: blue; }',
    '.touch-btn:not(.toolbar) { color: blue; }',
    'button:not(.on) { color: blue; }',
    '.touch-btn::after { content: "y"; }',
    '*, *::before, *::after { box-sizing: border-box; }',
  ].join('\n'));
  for (const live of [
    '.x:not(.landing){color:blue}',
    ':not(.toolbar){color:blue}',
    ':is(.toolbar,.touch-btn){color:blue}',
    'main:has(.toolbar){color:blue}',
    '.touch-btn:not(.toolbar){color:blue}',
    'button:not(.on){color:blue}',
    '.touch-btn::after{content:"y"}',
    '*,*::before,*::after{box-sizing:border-box}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  for (const dead of ['.toolbar:not', '.landing:is', 'select:not',
    '.palette:has', '.toolbar:nth-child', '.toolbar::before', 'li::marker']) {
    assert.ok(!style.includes(dead), `editor css ${dead} reh gaya: ${style}`);
  }
});

test('wave56 css: attribute selector — editor class/id gira, baaki bacha', () => {
  const style = styleOf([
    '[class~="toolbar"] { color: red; }',
    '[class="palette x"] { color: red; }',
    '[id="share-link"] { color: red; }',
    '.toolbar[hidden] { display: none; }',
    '[class~="toolbar" i] { color: blue; }',
    '.a[data-x=".toolbar"] { color: blue; }',
    '[data-x=a\\].toolbar].a { color: blue; }',
    '[data-x="a].toolbar"] .b { color: blue; }',
    'button[aria-pressed="true"] { color: blue; }',
    '[hidden] { display: none; }',
  ].join('\n'));
  for (const live of [
    '[class~="toolbar" i]{color:blue}',
    '.a[data-x=".toolbar"]{color:blue}',
    '[data-x=a\\].toolbar].a{color:blue}',
    '[data-x="a].toolbar"] .b{color:blue}',
    'button[aria-pressed="true"]{color:blue}',
    '[hidden]{display:none}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  for (const dead of ['[class~="toolbar"]{', '[class="palette x"]',
    '[id="share-link"]', '.toolbar[hidden]']) {
    assert.ok(!style.includes(dead), `editor css ${dead} reh gaya: ${style}`);
  }
});

test('wave56 css: CSS variable, @property, calc', () => {
  const style = styleOf([
    ':root { --accent: #ff0000; }',
    'body.cb-safe { --accent: #00ff00; }',
    '.toolbar { --accent: #0000ff; }',
    '.touch-btn { color: var(--accent, #0000ff); }',
    '@property --accent { syntax: "<color>"; inherits: false;',
    '  initial-value: #ff0000; }',
    '.a { width: calc(100% - 10px); margin: min(1px, 2px); }',
  ].join('\n'));
  for (const live of [
    ':root{--accent:#f00}',
    '.touch-btn{color:var(--accent,#00f)}',
    '@property --accent{syntax:"<color>";inherits:false;initial-value:#f00}',
    '.a{width:calc(100% - 10px);margin:min(1px,2px)}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  assert.ok(!style.includes('cb-safe'), style);
  assert.ok(!style.includes('.toolbar'), style);
  assert.ok(!style.includes('#0f0'), 'editor variable value reh gaya');
});

test('wave56 css: @keyframes naam takraav — reference dekho', () => {
  const style = styleOf([
    '@keyframes toolbar { from { opacity: 0; } }',
    '.a { animation: toolbar 1s ease infinite; }',
    '@keyframes landing { from { opacity: 0; } }',
    '@keyframes skeleton-shimmer { from { opacity: 0; } }',
    '.skeleton-block { animation: skeleton-shimmer 1s; }',
    '@keyframes spin { from { opacity: 0; } }',
    '@media screen { @keyframes feedback { from { opacity: 0; } }',
    '  .b { animation-name: feedback; } }',
    '@-webkit-keyframes palette { from { opacity: 0; } }',
  ].join('\n'));
  assert.ok(style.includes('@keyframes toolbar'), 'player animation kata');
  assert.ok(style.includes('@keyframes spin'), 'custom keyframes kata');
  assert.ok(style.includes('@keyframes feedback'),
    'media ke andar referenced keyframes kata');
  for (const dead of ['@keyframes landing', 'skeleton-shimmer',
    '.skeleton-block', '@-webkit-keyframes palette']) {
    assert.ok(!style.includes(dead), `editor keyframes ${dead} reh gaya`);
  }

  // Quoted naam aur var() naam: fail-safe rakho.
  const quoted = styleOf(
    '@keyframes landing { from { opacity: 0; } }' +
    '.a { animation-name: "landing"; }');
  assert.ok(quoted.includes('@keyframes landing'), quoted);
  const viaVar = styleOf(
    '@keyframes toolbar { from { opacity: 0; } }' +
    ':root { --anim: toolbar; } .a { animation: var(--anim) 1s; }');
  assert.ok(viaVar.includes('@keyframes toolbar'), viaVar);
});

test('wave56 css: comment/string ke andar braces, compound comment', () => {
  const style = styleOf([
    '.signboard-card/**/.help { color: red; }',
    'button/**/:hover { color: red; }',
    '.a { border: 1px/**/solid red; margin: 0/**/0; }',
    '@media/**/screen and (min-width: 1px) { .b { color: red; } }',
    '.c { content: "/* } .toolbar { */"; }',
    '/* } .toolbar { */ .d { color: red; }',
    '.e::after { content: "}"; } .toolbar { color: blue; }',
    '.f::after { content: "\\"}"; } .palette { color: blue; }',
  ].join('\n'));
  for (const live of [
    '.signboard-card.help{color:red}',
    'button:hover{color:red}',
    '.a{border:1px solid red;margin:0 0}',
    '@media screen and (min-width:1px){.b{color:red}}',
    '.c{content:"/* } .toolbar { */"}',
    '.d{color:red}',
    '.e::after{content:"}"}',
    '.f::after{content:"\\"}"}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  assert.ok(!style.includes('.toolbar{color:blue}'), style);
  assert.ok(!style.includes('.palette'), style);
  assert.ok(!style.includes('.signboard-card .help'),
    'comment descendant ban gaya');

  // url(...) par prune fail-safe hai, par minifier
  // comment ko compound hi rakhe.
  const withUrl = styleOf('.a/**/.b { background: url(#g); }');
  assert.ok(withUrl.includes('.a.b{background:url(#g)}'), withUrl);
});

test('wave56 css: editor vs shared, case, escaped selector', () => {
  const style = styleOf([
    '.text-card, .signboard-card { color: red; }',
    'header, main, footer { color: red; }',
    'p, li, h1, h2, .descriptor { color: red; }',
    '.TOOLBAR { color: blue; } SELECT { color: red; }',
    '.tool\\62 ar { color: blue; }',
    '.\\74 ouch-btn { color: blue; }',
    '#share\\-link { color: blue; }',
    '.a\\,b, .toolbar { color: blue; }',
    '.\\{ { color: blue; } .palette { color: red; }',
  ].join('\n'));
  for (const live of [
    '.signboard-card{color:red}',
    'header,main,footer{color:red}',
    'p,h1,.descriptor{color:red}',
    '.TOOLBAR{color:blue}',
    '.tool\\62 ar{color:blue}',
    '.\\74 ouch-btn{color:blue}',
    '#share\\-link{color:blue}',
    '.a\\,b{color:blue}',
    '.\\{{color:blue}',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab: ${style}`);
  }
  for (const dead of ['.text-card', 'SELECT', '.toolbar{color:blue}',
    '.palette']) {
    assert.ok(!style.includes(dead), `editor css ${dead} reh gaya: ${style}`);
  }
});

test('wave56 css: @layer order dedup se na flip ho, duplicate rule ek', () => {
  const style = styleOf([
    '@layer b, a;',
    '@layer a { .x { color: red; } }',
    '@layer b { .x { color: blue; } }',
    '@layer b, a;',
    '.dup { color: red; } .dup { color: blue; } .dup { color: red; }',
  ].join('\n'));
  assert.ok(style.startsWith(
    '@layer b,a;@layer a{.x{color:red}}@layer b{.x{color:blue}}@layer b,a;'),
  `layer order badla: ${style}`);
  assert.equal(style.split('.dup{color:red}').length - 1, 1,
    'duplicate rule ek baar, baad wali copy');

  const blocks = styleOf([
    '@layer a { .x { color: red; } }',
    '@layer b { .x { color: blue; } }',
    '@layer a { .x { color: red; } }',
  ].join('\n'));
  assert.equal(blocks.split('@layer a{').length - 1, 2,
    'duplicate @layer block order ke liye rakho');
});

test('wave56 css: nesting/unbalanced fail-safe waisa hi', () => {
  const nested = styleOf('.a { color: red; & .toolbar { color: blue; } }');
  assert.ok(nested.includes('.toolbar'), 'nesting verbatim raha');
  const bad = styleOf('.a { color: red; } } .landing { color: blue; }');
  assert.ok(bad.includes('.landing{color:blue}'),
    'unbalanced par prune nahi laga');
});

test('wave56 css: asal styles — player bacha, editor gira, pin barkarar', () => {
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
