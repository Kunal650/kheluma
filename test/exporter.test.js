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
  assert.ok(out.sizeReport.hi.includes('बाहरी रिक्वेस्ट: 0'));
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
