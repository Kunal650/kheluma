// Wave 59 Task 356: CSS @import aur url() ke kinare.
//
// Wave 58 ne uppercase @IMPORT pakda tha, par scan tab
// bhi regex tha. Is wave mein mixed-case, escaped,
// @import url() roop, comment/string ke andar, nested
// @media/@layer, data: URI aur protocol-relative
// jaanche. Asal bug mile aur src/exporter.js mein fix
// hue (CSS-aware scanExternalCss):
//   1. Escaped naam scan se nikal jaate the —
//      @\69mport "https://...", u\72l(https://...),
//      image\2d set(...) export mein ghus jaate the aur
//      externalRequests 0 dikhta tha. CSS ident escape
//      decode karke naam banta hai, browser load karta.
//   2. Escaped/ajeeb URL value bhi nikal jaati thi —
//      url("\68ttps://..."), url(https\3a\2f...),
//      scheme-only url("https:evil") (file:// base par
//      asal external), url("\\\\evil") protocol-relative
//      backslash roop, tab/C0 chhupa scheme, aur
//      ftp:/file:/javascript: scheme.
//   3. cross-fade()/image()/src() string se load karte
//      hain, woh bhi scan mein nahi the.
//   4. Ulta jhootha alarm: comment/string ke andar ka
//      @import/url()/image-set() aur [href="https://"]
//      selector export rok deta tha, jabki woh load
//      kuch nahi karte. Ab woh chalte hain.
// Policy waisi hi fail-closed: har asal @import token
// reject (nested @media/@layer/@supports ke andar bhi,
// data:/relative bhi — browser nested ko ignore karta
// hai, par output mein @import rakhkar "0 external"
// kehna saaf nahi), image-set() har roop mein reject.
// data:/blob:/relative/fragment url() chalte hain.
// Asal styles.css par style hissa byte-identical.
// Real phone UNTESTED.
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

function rejected(css) {
  const out = buildExportHtml(createDemoGame(), runtimeSources(css));
  assert.equal(out.ok, false, css);
  assert.ok(out.externalRequests >= 1, css);
  assert.ok(out.errors.some((e) => e.code === 'EXPORT_EXTERNAL_REF'),
    JSON.stringify(out.errors));
  return out;
}

test('wave59 import: escaped aur mixed-case @import har roop reject', () => {
  // Fix se pehle escaped @import scan se nikal kar style
  // mein ghus jaata tha (externalRequests 0).
  for (const css of [
    String.raw`@\69mport "https://evil.example/x.css"; .x { color: red; }`,
    String.raw`@i\mport "x.css"; .x { color: red; }`,
    String.raw`@\69\6d\70\6f\72\74 "x.css"; .x { color: red; }`,
    String.raw`@\49MPORT "x.css"; .x { color: red; }`,
    '@ImPoRt UrL(x.css) layer; .x { color: red; }',
    '@import"x.css"; .x { color: red; }',
    '@import/**/"x.css"; .x { color: red; }',
    '@import url("x.css") supports(display: grid) screen;' +
      ' .x { color: red; }',
    "@import 'x.css' layer; .x { color: red; }",
    '.x { color: red; } @import "x.css";',
    '@charset "UTF-8"; @import "x.css"; .x { color: red; }',
    '@layer a; @import "x.css"; .x { color: red; }',
  ]) rejected(css);

  // @import jaisa par alag naam asal @import nahi:
  // @important, escaped hyphen wala @import-foo, aur
  // beech mein space/comment wala @ import (galat
  // at-rule, browser load nahi karta; minify use
  // @import bhi nahi banaata).
  const ok = styleOf(
    String.raw`@import\2d foo "x.css"; @ import "y.css";` +
    ' @/**/import "z.css"; .x { color: red !important; }');
  assert.ok(!ok.includes('@import "'), ok);
  assert.ok(ok.includes('@ import "y.css"'), ok);
  assert.ok(ok.includes('.x{color:red!important}'), ok);
});

test('wave59 import: escaped url()/image-set/cross-fade/image/src reject', () => {
  for (const css of [
    String.raw`.x { background: u\72l(https://evil.example/a.png); }`,
    String.raw`.x { background: \75rl(https://evil.example/a.png); }`,
    String.raw`@font-face { font-family: X; src: u\72l(https://evil.example/f.woff2); } .x { color: red; }`,
    String.raw`.x { background: image\2d set("https://evil.example/a.png" 1x); }`,
    '.x { background: IMAGE-SET("data:image/png;base64,AAAA" 1x); }',
    '.x { background: cross-fade("https://evil.example/a.png" 50%); }',
    '.x { background: cross-fade(url(data:image/png;base64,AAAA) 50%,' +
      ' "https://evil.example/a.png"); }',
    '.x { background: image("https://evil.example/a.png"); }',
    '@font-face { font-family: X; src: src("https://evil.example/f.woff2"); }' +
      ' .x { color: red; }',
    // url( ke andar comment spec mein bad-url hai, phir
    // bhi safe side reject.
    '.x { background: url(/*x*/"https://evil.example/a.png"); }',
  ]) rejected(css);
});

test('wave59 import: escaped/scheme-only/backslash URL value reject', () => {
  for (const css of [
    String.raw`.x { background: url("\68ttps://evil.example/a.png"); }`,
    String.raw`.x { background: url(https\3a\2f\00002fevil.example/a.png); }`,
    String.raw`.x { background: url(\6a avascript:alert(1)); }`,
    // Scheme-only: // nahi, phir bhi file:// base par
    // https://evil.example banta hai.
    '.x { background: url("https:evil.example/a.png"); }',
    '.x { background: url("https:/evil.example/a.png"); }',
    '.x { background: url("https: //evil.example/a.png"); }',
    '.x { background: url("ftp://evil.example/a.png"); }',
    '.x { background: url("file:///etc/passwd"); }',
    '.x { background: url(javascript:alert(1)); }',
    // Protocol-relative ke backslash roop (CSS string
    // decode ke baad \\evil, /\evil, \/evil).
    String.raw`.x { background: url("\\\\evil.example/a.png"); }`,
    String.raw`.x { background: url("/\\evil.example/a.png"); }`,
    String.raw`.x { background: url("\\/evil.example/a.png"); }`,
    String.raw`.x { background: url("\2f \2f evil.example/a.png"); }`,
    String.raw`.x { background: url(\00002f\00002fevil.example/a.png); }`,
    '.x { background: url(//evil.example/a.png); }',
    '.x { background: url( " //evil.example/a.png" ); }',
    // Tab/newline-escape/C0 se chhupa scheme — URL
    // parser inhein hata deta hai.
    '.x { background: url("ht\ttps://evil.example/a.png"); }',
    String.raw`.x { background: url("https:/\a/evil.example/a.png"); }`,
    '.x { background: url("\u0001https://evil.example/a.png"); }',
  ]) rejected(css);
});

test('wave59 import: comment/string ke andar load nahi, jhootha alarm nahi', () => {
  // Fix se pehle ye sab EXPORT_EXTERNAL_REF se rukte
  // the, jabki comment/string/selector kuch load nahi
  // karte.
  const style = styleOf(
    '/* @import "https://evil.example/x.css";' +
    ' url(https://evil.example/a.png) image-set("x") */' +
    '.x { content: "@import url(https://evil.example)"; color: red; }' +
    '[href="https://evil.example"] { color: blue; }');
  assert.ok(style.startsWith(
    '.x{content:"@import url(https://evil.example)";color:red}' +
    '[href="https://evil.example"]{color:blue}'),
  style);
  assert.ok(!style.includes('evil.example/x.css'), style);

  // Adhoora comment aakhir tak comment hi hai.
  const tail = styleOf('.x { color: red; } /* @import "x.css";');
  assert.ok(tail.startsWith('.x{color:red}'), tail);
});

test('wave59 import: nested @media/@layer/@supports ke andar @import reject', () => {
  // Browser nested @import ignore karta hai, par policy
  // fail-closed hai: output mein @import nahi rahega.
  for (const css of [
    '@media screen { @import "https://evil.example/x.css";' +
      ' .x { color: red; } }',
    '@layer a { @import "x.css"; .x { color: red; } }',
    String.raw`@supports (display: grid) { @\69mport "x.css"; .x { color: red; } }`,
    '@media screen { .x { background: url(//evil.example/a.png); } }',
    '@layer a { .x { background: url("https:evil.example/a.png"); } }',
  ]) rejected(css);

  // Nested ke andar data:/relative url chale.
  const ok = styleOf(
    '@media screen { .x { background: url(data:image/png;base64,AAAA); } }' +
    '@layer a { .y { background: url(a.png); } }');
  assert.ok(ok.includes('url(data:image/png;base64,AAAA)'), ok);
  assert.ok(ok.includes('url(a.png)'), ok);
});

test('wave59 import: data: URI chale, @import data: phir bhi reject', () => {
  const style = styleOf(
    '.x { background: url(data:image/png;base64,iVBORw0KGgo=); }' +
    '.y { background: URL(DATA:image/png;base64,AAAA); }' +
    String.raw`.z { background: url(d\61ta:image/png;base64,AAAA); }` +
    '.w { background: cross-fade("data:image/png;base64,AAAA" 50%); }' +
    '.v { background: url("data:image/svg+xml,' +
    "<svg><a href='https://evil.example'/></svg>\"); }");
  assert.ok(style.includes('url(data:image/png;base64,iVBORw0KGgo=)'), style);
  assert.ok(style.includes('cross-fade("data:image/png;base64,AAAA" 50%)'),
    style);

  // @import ka har roop reject, data: bhi; image-set
  // ki purani policy bhi waisi hi (data: bhi reject).
  rejected('@import "data:text/css,.y{color:blue}"; .x { color: red; }');
  rejected(String.raw`@\69mport "data:text/css,.y{}"; .x { color: red; }`);
  rejected('.x { background: image-set("data:image/png;base64,AAAA" 1x); }');
});

test('wave59 import: relative/fragment/empty url chale', () => {
  const style = styleOf(
    '.x { background: url(a.png); }' +
    '.y { background: url(/a.png); }' +
    '.z { background: url(#gradient); }' +
    '.w { background: url(); }' +
    '.v { background: url("blob:https://evil.example/id"); }');
  assert.ok(style.startsWith(
    '.x{background:url(a.png)}.y{background:url(/a.png)}' +
    '.z{background:url(#gradient)}.w{background:url()}' +
    '.v{background:url("blob:https://evil.example/id")}'),
  style);
});

test('wave59 import: asal styles — style byte-check, pin barkarar', () => {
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
  // Byte-check: asal styles.css mein @import/url() nahi,
  // isliye scan badalne ke baad bhi style hissa exact
  // utna hi (Wave 57/58 se 2,523 B).
  assert.equal(style.length, 2523, `style hissa ${style.length} B badla`);
  console.log(`wave59 naap: demo ${demo.bytes} B, largest ${largest} B, ` +
    `style ${style.length} B, pin ${PIN_BYTES} B`);
});
