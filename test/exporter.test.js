// Task 22 tests: single-file HTML export — contains the game, zero
// external requests, <2MiB for the demo, script-breakout escaped,
// deterministic, and the exported file actually boots + plays against
// a fake DOM (no network, no real browser needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createDemoGame } from '../src/app.js';
import { sanitizeGame } from '../src/transfer.js';
import {
  buildExportHtml,
  exportFilename,
  normalizeExportLang,
  EXPORT_LANGS,
  EXPORT_MAX_BYTES,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

const srcUrl = (name) => new URL(`../src/${name}.js`, import.meta.url);
function runtimeSources({ withSfx = true, css = true } = {}) {
  const names = withSfx ? [...EXPORT_REQUIRED_MODULES, 'sfx'] : EXPORT_REQUIRED_MODULES;
  const jsModules = {};
  for (const name of names) jsModules[name] = readFileSync(srcUrl(name), 'utf8');
  return {
    css: css ? readFileSync(new URL('../styles.css', import.meta.url), 'utf8') : undefined,
    jsModules,
  };
}

function extractScript(html) {
  const match = html.match(/<script>\n([\s\S]*)\n<\/script>/);
  assert.ok(match, 'export has one inline script block');
  return match[1];
}

test('export contains the game, is <2MiB, zero external refs (demo game)', () => {
  const game = createDemoGame();
  const out = buildExportHtml(game, runtimeSources());
  assert.equal(out.ok, true);
  assert.deepEqual(out.errors, []);
  assert.equal(out.externalRequests, 0);
  assert.equal(out.overCap, false);
  assert.ok(out.bytes < EXPORT_MAX_BYTES, `export ${out.bytes} bytes`);
  assert.equal(out.bytes, new TextEncoder().encode(out.html).length);
  assert.ok(out.html.includes('बारिश वाली गली'));
  assert.ok(out.html.includes('Kheluma: make 2D games in your browser'));
  assert.ok(!/https?:\/\//.test(out.html), 'no http/https URLs anywhere');
  assert.ok(!/<link\b/.test(out.html), 'no external stylesheet');
  assert.ok(!/\bsrc\s*=/.test(out.html), 'no external src attributes');
  assert.ok(out.sizeReport.hi.includes('बाहर से लोड: 0'));
  assert.ok(out.sizeReport.en.includes('External requests: 0'));
  assert.equal(out.filename, 'kheluma-game.html'); // Hindi name -> fallback

  // Embedded game JSON round-trips to the sanitised game.
  const script = extractScript(out.html);
  const jsonMatch = script.match(/const __KHELUMA_GAME__ = (\{.*\});/);
  assert.ok(jsonMatch);
  assert.deepEqual(JSON.parse(jsonMatch[1]), sanitizeGame(game).game);
});

test('export is deterministic and the inline script parses', () => {
  const game = createDemoGame();
  const a = buildExportHtml(game, runtimeSources());
  const b = buildExportHtml(game, runtimeSources());
  assert.equal(a.html, b.html);
  const script = extractScript(a.html);
  assert.doesNotThrow(() => new Function(script));
  // No module syntax survives the transform.
  assert.ok(!/^\s*import[\s({]/m.test(script));
  assert.ok(!/^\s*export[\s{]/m.test(script));
});

test('script breakout via game name/signboard text is escaped inert', () => {
  const game = createEmptyGame({
    name: 'x</title><script>alert(1)</script>',
    width: 20,
    height: 12,
  });
  game.entities.push({
    id: 'sign-1',
    type: 'signboard',
    x: 3,
    y: 10,
    props: { textHi: '</script><script>alert(2)</script><!--', textEn: 'hi' },
  });
  const out = buildExportHtml(game, runtimeSources());
  assert.equal(out.ok, true);
  // Exactly one real script element: the export's own.
  assert.equal((out.html.match(/<script>/g) || []).length, 1);
  assert.equal((out.html.match(/<\/script>/g) || []).length, 1);
  assert.ok(!out.html.includes('alert(1)</script>'));
  assert.ok(!out.html.includes('alert(2)</script>'));
  assert.ok(out.html.includes('\\u003c/script\\u003e')); // escaped in JSON
  assert.ok(out.html.includes('&lt;/title&gt;')); // escaped in <title>/<h1>
  assert.doesNotThrow(() => new Function(extractScript(out.html)));
});

test('export works without sfx and without css (fallback styling)', () => {
  const out = buildExportHtml(
    createDemoGame(),
    runtimeSources({ withSfx: false, css: false })
  );
  assert.equal(out.ok, true);
  assert.ok(out.html.includes('canvas#game'));
  assert.doesNotThrow(() => new Function(extractScript(out.html)));
});

test('missing runtime modules and unresolved imports are named errors', () => {
  const sources = runtimeSources();
  delete sources.jsModules.sim;
  const missing = buildExportHtml(createDemoGame(), sources);
  assert.equal(missing.ok, false);
  assert.equal(missing.html, null);
  assert.equal(missing.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.ok(missing.errors[0].message.includes('sim'));

  const empty = buildExportHtml(createDemoGame(), {});
  assert.equal(empty.ok, false);
  assert.equal(empty.errors[0].code, 'EXPORT_MISSING_RUNTIME');

  const unresolved = runtimeSources();
  unresolved.jsModules.extra = "import { nope } from './does-not-exist.js';\nexport const x = nope;";
  const bad = buildExportHtml(createDemoGame(), unresolved);
  assert.equal(bad.ok, false);
  assert.equal(bad.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.ok(bad.errors[0].message.includes('does-not-exist'));
});

test('unsupported module syntax is rejected, not silently broken', () => {
  for (const [label, source] of [
    ['default export', 'export default 42;'],
    ['default import', "import thing from './sim.js';\nexport const x = thing;"],
    ['dynamic import', "export const load = () => import('./sim.js');"],
    ['top-level await', "const sim = await import('./sim.js');\nexport const x = sim;"],
  ]) {
    const sources = runtimeSources();
    sources.jsModules.extra = source;
    const out = buildExportHtml(createDemoGame(), sources);
    assert.equal(out.ok, false, label);
    assert.equal(out.errors[0].code, 'EXPORT_UNSUPPORTED_SOURCE', label);
  }
});

test('external-loading constructs in sources are rejected', () => {
  const cssAttack = runtimeSources();
  cssAttack.css = '@import url("https://evil.example/x.css");';
  const a = buildExportHtml(createDemoGame(), cssAttack);
  assert.equal(a.ok, false);
  assert.equal(a.errors[0].code, 'EXPORT_EXTERNAL_REF');
  assert.ok(a.externalRequests >= 1);

  const jsAttack = runtimeSources();
  jsAttack.jsModules.extra = "export const go = () => fetch('https://evil.example/');";
  const b = buildExportHtml(createDemoGame(), jsAttack);
  assert.equal(b.ok, false);
  assert.equal(b.errors[0].code, 'EXPORT_EXTERNAL_REF');
});

test('invalid game is rejected with schema errors', () => {
  const game = createEmptyGame();
  game.entities = [];
  const out = buildExportHtml(game, runtimeSources());
  assert.equal(out.ok, false);
  assert.equal(out.html, null);
  assert.ok(out.errors.some((e) => e.code === 'START_COUNT'));
});

test('exportFilename slugs ASCII names, falls back for Hindi', () => {
  assert.equal(exportFilename({ name: 'My Cool Game!' }), 'my-cool-game.html');
  assert.equal(exportFilename({ name: 'मेरा गेम' }), 'kheluma-game.html');
  assert.equal(exportFilename({ name: 'Gali Run 2' }), 'gali-run-2.html');
  assert.equal(exportFilename(null), 'kheluma-game.html');
  assert.equal(exportFilename({}), 'kheluma-game.html');
});

/** Minimal fake DOM: enough for the exported player to boot and play. */
function bootExported(html) {
  const script = extractScript(html);
  const ctxCalls = { fillRect: 0 };
  const ctx = new Proxy(
    {},
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return () => {
          if (prop === 'fillRect') ctxCalls.fillRect++;
        };
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      },
    }
  );
  const makeEl = (id) => ({
    id,
    hidden: false,
    textContent: '',
    innerHTML: '',
    width: 1024,
    height: 448,
    listeners: {},
    dismissBtn: null,
    getContext: () => ctx,
    addEventListener(type, fn) {
      (this.listeners[type] ??= []).push(fn);
    },
    removeEventListener() {},
    setAttribute(name, value) {
      this[name] = value;
    },
    querySelector() {
      // Signboard dismiss button, created on demand like a real DOM.
      if (!this.dismissBtn) this.dismissBtn = makeEl('dismiss');
      return this.dismissBtn;
    },
    querySelectorAll: () => [],
    click() {
      for (const fn of this.listeners.click || []) fn({ preventDefault() {} });
    },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute']) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
  const fakeWindow = {
    devicePixelRatio: 1,
    addEventListener(type, fn) {
      (winListeners[type] ??= []).push(fn);
    },
    removeEventListener() {},
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
  };
  let rafCallback = null;
  const run = new Function(
    'document',
    'window',
    'performance',
    'requestAnimationFrame',
    'navigator',
    script
  );
  run(fakeDocument, fakeWindow, performance, (cb) => {
    rafCallback = cb;
  }, {});
  let now = performance.now();
  const frames = (count) => {
    for (let i = 0; i < count; i++) {
      now += 1000 / 60;
      const cb = rafCallback;
      rafCallback = null;
      cb(now);
    }
  };
  const key = (type, code) => {
    for (const fn of winListeners[type] || []) fn({ code, preventDefault() {} });
  };
  return { els, ctxCalls, frames, key };
}

test('exported file boots offline and plays: HUD, touch, signboard, timer', () => {
  const out = buildExportHtml(createDemoGame(), runtimeSources());
  assert.equal(out.ok, true);
  const { els, ctxCalls, frames, key } = bootExported(out.html);

  // Booted straight into play mode with Hindi HUD + touch controls.
  assert.ok(els.status.textContent.includes('सिक्के: 0'));
  assert.ok(els.touch.innerHTML.includes('data-touch="jump"'));
  assert.ok(els.restart.textContent.includes('फिर से'));
  assert.equal(els.mute.hidden, false); // sfx module was included

  // Walk right: the demo signboard card opens and pauses the sim.
  key('keydown', 'ArrowRight');
  frames(90);
  assert.equal(els.card.hidden, false);
  assert.ok(els.card.innerHTML.includes('कूदकर सिक्के लो'));
  const pausedStatus = els.status.textContent;

  // Dismiss the card, keep walking: timer runs down, canvas keeps drawing.
  els.card.dismissBtn.click();
  assert.equal(els.card.hidden, true);
  const rectsBefore = ctxCalls.fillRect;
  frames(180);
  key('keyup', 'ArrowRight');
  assert.notEqual(els.status.textContent, pausedStatus);
  assert.ok(ctxCalls.fillRect > rectsBefore);

  // Restart resets to a fresh run.
  els.restart.click();
  assert.ok(els.status.textContent.includes('सिक्के: 0'));
  assert.ok(els.status.textContent.includes('⏱ 120'));
});

// --- Wave 2 Task 33: exported player language follows lang param ---

test('Task33: static chrome is in the requested lang (hi/en/hinglish)', () => {
  const game = createDemoGame();
  const cases = {
    hi: {
      htmlLang: 'lang="hi"',
      present: ['🔁 फिर से शुरू करो', 'ऑफ़लाइन खेलो, बिना खाता बनाए', 'aria-label="आवाज़"',
        'कीबोर्ड: ← → चलो', 'खेलुमा से बनाया गया', 'aria-label="गेम की जगह"'],
      absent: ['Phir se shuru karo', 'Play offline, no account'],
    },
    en: {
      htmlLang: 'lang="en"',
      present: ['🔁 Restart', 'Play offline, no account needed', 'aria-label="Sound"',
        'Keyboard: ← → move', 'Made with Kheluma', 'aria-label="Game canvas"'],
      absent: ['फिर से शुरू करो', 'ऑफ़लाइन खेलो', 'Phir se shuru karo'],
    },
    hinglish: {
      htmlLang: 'lang="hi-Latn"',
      present: ['🔁 Phir se shuru karo', 'Offline khelo, bina khata banaye', 'aria-label="Awaaz"',
        'Keyboard: ← → chalo', 'Kheluma se banaya gaya', 'aria-label="Game ki jagah"'],
      absent: ['फिर से शुरू करो', 'ऑफ़लाइन खेलो', 'Play offline, no account'],
    },
  };
  assert.deepEqual(EXPORT_LANGS, ['hi', 'en', 'hinglish']);
  for (const [lang, expected] of Object.entries(cases)) {
    const out = buildExportHtml(game, runtimeSources(), { lang });
    assert.equal(out.ok, true, lang);
    assert.equal(out.lang, lang);
    // Static chrome only: the bundled strings module legitimately
    // contains every language table inside the script.
    const chrome = out.html.split('<script>')[0];
    assert.ok(chrome.includes(`<html ${expected.htmlLang}>`), lang);
    assert.ok(chrome.includes('Kheluma: make 2D games in your browser'), lang);
    for (const text of expected.present) assert.ok(chrome.includes(text), `${lang}: ${text}`);
    for (const text of expected.absent) assert.ok(!chrome.includes(text), `${lang} must not show: ${text}`);
    // Zero external refs + size cap preserved in every language.
    assert.equal(out.externalRequests, 0, lang);
    assert.equal(out.overCap, false, lang);
    assert.ok(out.bytes < EXPORT_MAX_BYTES, `${lang}: ${out.bytes} bytes`);
    assert.ok(!/https?:\/\//.test(out.html), lang);
    assert.ok(!/\bsrc\s*=/.test(out.html), lang);
    assert.ok(out.sizeReport.hinglish.includes('Bahar se load: 0'), lang);
    assert.doesNotThrow(() => new Function(extractScript(out.html)), lang);
  }
});

test('Task33: lang fallback is Hindi; options beat runtimeSources.lang', () => {
  const game = createDemoGame();
  for (const bad of [undefined, null, '', 'fr', 'EN', 42, {}]) {
    assert.equal(normalizeExportLang(bad), 'hi', String(bad));
    const out = buildExportHtml(game, runtimeSources(), { lang: bad });
    assert.equal(out.lang, 'hi', String(bad));
    assert.ok(out.html.split('<script>')[0].includes('🔁 फिर से शुरू करो'), String(bad));
  }
  const viaSources = buildExportHtml(game, { ...runtimeSources(), lang: 'en' });
  assert.equal(viaSources.lang, 'en');
  const overridden = buildExportHtml(
    game, { ...runtimeSources(), lang: 'en' }, { lang: 'hinglish' },
  );
  assert.equal(overridden.lang, 'hinglish');
  const bareString = buildExportHtml(game, runtimeSources(), 'en');
  assert.equal(bareString.lang, 'en');
  // Deterministic per lang, and languages actually differ.
  const en1 = buildExportHtml(game, runtimeSources(), { lang: 'en' });
  const en2 = buildExportHtml(game, runtimeSources(), { lang: 'en' });
  const hi = buildExportHtml(game, runtimeSources(), { lang: 'hi' });
  assert.equal(en1.html, en2.html);
  assert.notEqual(en1.html, hi.html);
});

test('Task33: exported player boots in English (HUD/touch/signboard)', () => {
  const out = buildExportHtml(createDemoGame(), runtimeSources(), { lang: 'en' });
  const { els, frames, key } = bootExported(out.html);
  assert.ok(els.status.textContent.includes('Coins: 0'), els.status.textContent);
  assert.ok(els.restart.textContent.includes('Restart'));
  assert.ok(els.touch.innerHTML.includes('>Jump<'), els.touch.innerHTML);
  assert.ok(els.touch.innerHTML.includes('aria-label="Left"'));
  assert.ok(!els.touch.innerHTML.includes('कूदो'), 'no Hindi touch labels in en export');
  assert.equal(els.mute['aria-label'], 'Sound');

  key('keydown', 'ArrowRight');
  frames(90);
  assert.equal(els.card.hidden, false);
  assert.ok(els.card.innerHTML.includes('Jump for coins'), els.card.innerHTML);
  assert.ok(els.card.innerHTML.includes('>OK<'));
  assert.ok(!els.card.innerHTML.includes('ठीक है'));
});

test('Task33: exported player boots in Hinglish (HUD/touch/signboard)', () => {
  const out = buildExportHtml(createDemoGame(), runtimeSources(), { lang: 'hinglish' });
  const { els, frames, key } = bootExported(out.html);
  assert.ok(els.status.textContent.includes('Sikke: 0'), els.status.textContent);
  assert.ok(els.restart.textContent.includes('Phir se shuru karo'));
  assert.ok(els.touch.innerHTML.includes('>Koodo<'), els.touch.innerHTML);
  assert.ok(els.touch.innerHTML.includes('aria-label="Baayaan"'));
  assert.ok(!els.touch.innerHTML.includes('कूदो'), 'no Devanagari touch labels in hinglish export');
  assert.equal(els.mute['aria-label'], 'Awaaz');

  key('keydown', 'ArrowRight');
  frames(90);
  assert.equal(els.card.hidden, false);
  // Game content has textHi/textEn only: hinglish shows the Hindi text,
  // but the card chrome (dismiss/aria) is Hinglish.
  assert.ok(els.card.innerHTML.includes('कूदकर सिक्के लो'), els.card.innerHTML);
  assert.ok(els.card.innerHTML.includes('>Theek hai<'), els.card.innerHTML);
  assert.ok(els.card.innerHTML.includes('aria-label="Board ka sandesh"'));
  assert.ok(!els.card.innerHTML.includes('>ठीक है<'));
});

// --- Wave 4 Task 51: export runtime minified, behaviour identical ---

test('Task51: minified export preserves tricky literals/ASI/regex semantics', () => {
  const sources = runtimeSources();
  // Extra module runs inside the exported bundle before boot; it
  // records probe values on the card element for assertion. Every
  // line is a minifier trap: comment-like strings, nested templates,
  // regex vs division, ASI, restricted productions, labels, classes.
  sources.jsModules.probe = [
    '// probe comment gone',
    "const s = 'a // not /* comment */ </script> end';",
    'const t = `tpl ${ { a: 41 }.a + 1 } ${`nested ${2 + 3}`} ${/}/.test(\'}\')}`;',
    'const re = /a\\/b{2,3}c/gi;',
    'const reClass = /[/}]/;',
    'const div = 10 / 2 / 5;',
    'const parenDiv = (10 + 2) / 3;',
    'function retRe() { return /ab+c/; }',
    'let p = 1',
    'let q = 2',
    'p = p + q',
    'let inc = 1;',
    'inc',
    '++inc;',
    'function retNl() { return',
    '  42; }',
    'function retComment() { return /*',
    '  */ 7; }',
    'const neg = - -5;',
    'const plus = 1 + +2;',
    'const subNeg = 5 - -3;',
    "const/**/joined = 'x';",
    'let hits = 0;',
    'outer: for (let i = 0; i < 5; i++) { if (i === 2) continue outer; hits += i; }',
    "let sw = ''; switch (2) { case 1: sw = 'one'; break; case 2: sw = 'two'; break; default: sw = 'other'; }",
    "let swRe = ''; switch (true) { case /x/.test('x'): swRe = 'yes'; break; default: swRe = 'no'; }",
    'const numStr = 1 .toString();',
    'const nums = 0x10 + 1e3 + .5;',
    'const ltRe = 1 < /22/.source.length;',
    'const ltDiv = 10 / 2 < 6;',
    'let afterBlock = 0;',
    'if (afterBlock === 0) { afterBlock = 1; }',
    "/x/.test('x') && (afterBlock = 2);",
    'const objDiv = { v: 10 }.v / 2;',
    "const strEsc = 'it\\'s // fine';",
    'const strEsc2 = "quote \\" /* fine */";',
    'const o = { get v() { return 9; }, m(x) { return x * 2; } };',
    'const oc = { a: { b: 5 } };',
    'const opt = (oc?.a?.b ?? 0) + (oc?.x?.y ?? 7);',
    'const tern = true ? .5 : 1;',
    'const arr = [1, ...[2, 3]];',
    'class Box { #v; constructor(v) { this.#v = v; } get v() { return this.#v; } static make() { return new Box(4); } }',
    'async function af() { return await Promise.resolve(1); }',
    'function* gen() { yield',
    '  1; yield 2; }',
    'document.getElementById(\'card\').probe = {',
    '  s, t, re: String(re), reClassSlash: reClass.test(\'/\'),',
    '  reClassBrace: reClass.test(\'}\'), div, parenDiv, retRe: String(retRe()),',
    '  asi: p, inc, retNl: retNl() === undefined,',
    '  retComment: retComment() === undefined, neg, plus, subNeg, joined,',
    '  hits, sw, swRe, numStr, nums, ltRe, ltDiv, afterBlock, objDiv,',
    '  strEsc, strEsc2, getterMethod: o.v + o.m(3), opt, tern,',
    '  arrMax: Math.max(...arr), box: Box.make().v, afType: typeof af,',
    '  gen: JSON.stringify([...gen()]),',
    '};',
    'export const probeDone = true;',
  ].join('\n');
  sources.css = [
    '/* css comment gone */',
    '.a :hover { color: red; margin: calc(100% - 10px); content: "a  b /* keep */"; }',
    '@media (max-width: 420px) { .a { display: none; } }',
  ].join('\n');

  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  // Comments stripped, string contents untouched, breakout escaped.
  assert.ok(!out.html.includes('probe comment gone'));
  assert.ok(!out.html.includes('css comment gone'));
  assert.ok(out.html.includes('a // not /* comment */ <\\/script> end'));
  assert.equal((out.html.match(/<\/script>/g) || []).length, 1);
  assert.equal(out.externalRequests, 0);
  // CSS: descendant-pseudo space, calc spaces and string kept.
  assert.ok(
    out.html.includes('.a :hover{color:red;margin:calc(100% - 10px);content:"a  b /* keep */"}'),
    out.html.split('</style>')[0].slice(-300)
  );
  assert.ok(out.html.includes('@media (max-width:420px){.a{display:none}}'));

  const { els } = bootExported(out.html);
  assert.deepEqual(els.card.probe, {
    s: 'a // not /* comment */ </script> end',
    t: 'tpl 42 nested 5 true',
    re: '/a\\/b{2,3}c/gi',
    reClassSlash: true,
    reClassBrace: true,
    div: 1,
    parenDiv: 4,
    retRe: '/ab+c/',
    asi: 3,
    inc: 2,
    retNl: true,
    retComment: true,
    neg: 5,
    plus: 3,
    subNeg: 8,
    joined: 'x',
    hits: 8,
    sw: 'two',
    swRe: 'yes',
    numStr: '1',
    nums: 1016.5,
    ltRe: true,
    ltDiv: true,
    afterBlock: 2,
    objDiv: 5,
    strEsc: "it's // fine",
    strEsc2: 'quote " /* fine */',
    getterMethod: 15,
    opt: 12,
    tern: 0.5,
    arrMax: 3,
    box: 4,
    afType: 'function',
    gen: '[null,2]',
  });
  // Player still booted normally alongside the probe module.
  assert.ok(els.status.textContent.includes('सिक्के: 0'));
});
