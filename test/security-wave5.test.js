// Wave 5 Task 63: security audit regression tests.
// Hostile inputs against every untrusted boundary: share-link decode,
// JSON import, HTML export, landing parse. Covers oversize, zip-bomb
// style expansion, __proto__/constructor pollution, script breakout,
// XSS strings, deeply nested JSON, NaN/Infinity, huge entity counts,
// negative/huge numbers, duplicate ids, and error/warning amplification.
// Existing caps are asserted unchanged: share 8000-char warn cap,
// payload cap, export zero external requests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createEmptyGame,
  validateGame,
  parseGame,
  MAX_JSON_BYTES,
  MAX_ENTITY_ID_CHARS,
  MAX_VALIDATION_ERRORS,
} from '../src/schema.js';
import {
  importGameJSON,
  exportGameJSON,
  gameFilename,
  MAX_SANITIZE_WARNINGS,
} from '../src/transfer.js';
import {
  encodeShareLink,
  decodeShareHash,
  isShareHash,
  SHARE_URL_CAP,
  MAX_SHARE_PAYLOAD_CHARS,
  MAX_SHARE_INPUT_CHARS,
} from '../src/share.js';
import { parseLandingHash, landingDecision } from '../src/landing.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
  EXPORT_MAX_RUNTIME_CHARS,
} from '../src/exporter.js';

const base = () => createEmptyGame({ name: 'test' });
const asJson = (mut) => {
  const g = base();
  mut(g);
  return JSON.stringify(g);
};

function runtimeSources() {
  const jsModules = {};
  for (const name of EXPORT_REQUIRED_MODULES) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8');
  }
  return { jsModules };
}

// ---------------------------------------------------------- oversize
test('oversize import/parse rejected before encoding work, TOO_LARGE', () => {
  const huge = ' '.repeat(MAX_JSON_BYTES + 1);
  assert.equal(importGameJSON(huge).errors[0].code, 'TOO_LARGE');
  assert.equal(parseGame(huge).errors[0].code, 'TOO_LARGE');
  // Multi-byte chars: byte cap still enforced under the length cap.
  const wide = '"' + 'क'.repeat(200000) + '"'; // 600 KB of UTF-8
  assert.equal(importGameJSON(wide).errors[0].code, 'TOO_LARGE');
});

test('share decode caps whole input before trim/split; isShareHash bounded', () => {
  const huge = '#g=g1.' + 'A'.repeat(MAX_SHARE_INPUT_CHARS);
  const r = decodeShareHash(huge);
  assert.equal(r.ok, false);
  assert.equal(r.errors[0].code, 'SHARE_TOO_LARGE');
  assert.equal(isShareHash(huge), false);
  assert.equal(isShareHash('#g=g1.AAAA'), true);
  // Payload cap itself unchanged.
  const overPayload = '#g=g1.' + 'A'.repeat(MAX_SHARE_PAYLOAD_CHARS + 1);
  assert.equal(decodeShareHash(overPayload).errors[0].code, 'SHARE_TOO_LARGE');
  // Landing: raw mega-string rejected, mode invalid, no throw.
  const landing = parseLandingHash('#g=g1.' + 'A'.repeat(5000000));
  assert.equal(landing.mode, 'invalid');
  assert.equal(landing.error.code, 'SHARE_TOO_LARGE');
});

test('share encode: 8000 warn cap unchanged; absurd baseUrl rejected', () => {
  assert.equal(SHARE_URL_CAP, 8000);
  const bad = encodeShareLink(base(), 'https://example.test/' + 'a'.repeat(9000));
  assert.equal(bad.ok, false);
  assert.equal(bad.errors[0].code, 'SHARE_BAD_BASE');
});

// ---------------------------------------------------------- zip-bomb
test('share zip-bomb frames rejected from header / overrun / bad offset', () => {
  const frame = (bytes) => '#g=g1.' + Buffer.from(bytes).toString('base64url');
  // Header claims ~4 GB original from a tiny payload.
  const bomb = frame([0x4b, 1, 1, 0xff, 0xff, 0xff, 0xff, 0x0f, 0, 0, 0, 0, 0xff, 0, 1, 255]);
  assert.equal(decodeShareHash(bomb).errors[0].code, 'SHARE_TOO_LARGE');
  // Match length expands past the declared original length.
  const overrun = frame([0x4b, 1, 1, 0x80, 0x80, 0x20, 0, 0, 0, 0, 0x01, 65, 0x00, 0, 1, 255, 0xff, 0xff, 0x03]);
  assert.equal(decodeShareHash(overrun).errors[0].code, 'SHARE_CORRUPT');
  // Match offset points before the start of output.
  const badOffset = frame([0x4b, 1, 1, 10, 0, 0, 0, 0, 0x00, 0, 5, 2]);
  assert.equal(decodeShareHash(badOffset).errors[0].code, 'SHARE_CORRUPT');
  // Trailing garbage after a valid link breaks the CRC/length checks.
  const good = encodeShareLink(base());
  assert.equal(decodeShareHash(good.hash + 'AAAA').ok, false);
  // Wave 48 Task 302: paste safai percent-code kholti hai jo
  // payload alphabet bante hain (%41 = 'A'), isliye '%41%41' ab
  // 'AA' bankar frame/CRC jaanch par SHARE_CORRUPT deta hai,
  // pehle wala SHARE_BAD_ENCODING nahi. Surakshit hai: khula
  // payload bhi poori base64 + frame + CRC + schema jaanch se
  // guzarta hai — kata/badla payload kabhi nahi khulta (poora
  // percent-encoded sahi link khulta hai, ek akshar badla to
  // SHARE_CORRUPT; %3C jaisa gair-alphabet code ab bhi reject).
  assert.equal(decodeShareHash('#g=g1.%41%41').ok, false);
  assert.equal(decodeShareHash('#g=g1.%41%41').errors[0].code, 'SHARE_CORRUPT');
  assert.equal(decodeShareHash('#g=g1.%3C%3C').errors[0].code, 'SHARE_BAD_ENCODING');
});

// ------------------------------------------------- prototype pollution
test('__proto__/constructor/prototype everywhere: no pollution', () => {
  const raw =
    JSON.stringify(base()).slice(0, -1) +
    ',"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":2}}}';
  const r = importGameJSON(raw);
  assert.equal(r.ok, true);
  assert.equal({}.polluted, undefined);
  assert.ok(r.warnings.some((w) => w.code === 'HOSTILE_KEY'));

  const raw2 = asJson((g) => {
    g.entities[0].props = { textHi: 'hi' };
    g.settings = { lives: 3 };
  })
    .replace('"textHi":"hi"', '"__proto__":{"polluted":3},"constructor":{"prototype":{"polluted":4}},"textHi":"hi"')
    .replace('"lives":3', '"__proto__":{"polluted":5},"lives":3');
  const r2 = importGameJSON(raw2);
  assert.equal(r2.ok, true);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);

  // Share-link path goes through the same boundary.
  const enc = encodeShareLink(r2.game);
  assert.equal(decodeShareHash(enc.hash).ok, true);
  assert.equal({}.polluted, undefined);
});

// ------------------------------------------------------- script breakout
test('export: </script> in name/signboard/rules cannot break out', () => {
  const g = base();
  g.name = '</script><script>alert(1)</script>';
  g.entities.push({
    id: 'sign-1',
    type: 'signboard',
    x: 2,
    y: 9,
    props: { textHi: '</script><img src=x onerror=alert(1)><!--<script>alert(2)</script>' },
  });
  // Rule text with markup is rejected by the rules whitelist itself.
  const badRule = base();
  badRule.rules = [
    { id: 'rule-1', when: { event: 'gameStart' }, then: { action: 'showText', textHi: '</script><svg onload=alert(3)>' } },
  ];
  assert.equal(validateGame(badRule).ok, false);
  assert.ok(validateGame(badRule).errors.some((e) => e.code === 'DANGEROUS_STRING'));
  g.rules = [
    { id: 'rule-1', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'शाबाश!' } },
  ];
  const out = buildExportHtml(g, runtimeSources());
  assert.equal(out.ok, true);
  assert.equal(out.externalRequests, 0);
  // Exactly one real script close (the bundle's own).
  assert.equal((out.html.match(/<\/script/gi) || []).length, 1);
  assert.ok(!out.html.includes('<img'));
  assert.ok(!out.html.includes('<svg'));
  assert.ok(!out.html.includes('<!--'));
  // Title/h1 carry the escaped form, not raw markup.
  assert.ok(out.html.includes('&lt;/script&gt;'));
});

test('export: </title> and attribute breakout in name are escaped', () => {
  const g = base();
  g.name = 'x</title><script>alert(1)</script>" onmouseover="alert(2)';
  const out = buildExportHtml(g, runtimeSources());
  assert.equal(out.ok, true);
  assert.equal((out.html.match(/<\/title>/gi) || []).length, 1);
  assert.equal((out.html.match(/<\/script/gi) || []).length, 1);
  assert.ok(!out.html.includes('" onmouseover="'));
});

test('export: CSS </style> breakout stays inert inside the style block', () => {
  const css = 'a{color:red}</style ><script>alert(1)</script>';
  const out = buildExportHtml(base(), { ...runtimeSources(), css });
  assert.equal(out.ok, true);
  // The only real </style> is the exporter's own, after the escaped one.
  assert.equal((out.html.match(/<\/style>/gi) || []).length, 1);
  assert.ok(out.html.includes('<\\/style'));
  assert.ok(out.html.indexOf('<\\/style') < out.html.indexOf('</style>'));
});

test('export: external-load and dynamic-code constructs rejected', () => {
  const attacks = [
    "export const go = () => eval('1');",
    "export const go = () => Function('return 1')();",
    "export const go = () => document.write('<p>x</p>');",
    "export const go = () => { const i = new Image(); i.src = 'x'; };",
    "export const go = () => fetch('https://evil.example/');",
  ];
  for (const source of attacks) {
    const sources = runtimeSources();
    sources.jsModules.extra = source;
    const out = buildExportHtml(base(), sources);
    assert.equal(out.ok, false, source);
    assert.equal(out.errors[0].code, 'EXPORT_EXTERNAL_REF', source);
    assert.equal(out.html, null);
  }
  const cssAttack = buildExportHtml(base(), {
    ...runtimeSources(),
    css: 'a{background:url(javascript:alert(1))}',
  });
  assert.equal(cssAttack.ok, false);
  assert.equal(cssAttack.errors[0].code, 'EXPORT_EXTERNAL_REF');
});

test('export: absurd runtime source size rejected, not minified', () => {
  const sources = runtimeSources();
  sources.css = 'a{}'.repeat(EXPORT_MAX_RUNTIME_CHARS);
  const out = buildExportHtml(base(), sources);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_TOO_LARGE');
});

// ----------------------------------------------------- deeply nested JSON
test('deeply nested JSON: no crash, bounded sanitisation', () => {
  for (const depth of [100, 1000, 10000, 50000]) {
    const deep = '['.repeat(depth) + ']'.repeat(depth);
    const inSettings = JSON.stringify(base()).replace('"settings":{}', `"settings":{"a":${deep}}`);
    const r = importGameJSON(inSettings);
    assert.equal(r.ok, true, `settings depth ${depth}`);
    const inX = JSON.stringify(base()).replace('"x":1', `"x":${deep}`);
    const r2 = importGameJSON(inX);
    assert.equal(r2.ok, false, `entity.x depth ${depth}`);
    assert.ok(r2.errors.some((e) => e.code === 'BAD_ENTITY_POS'));
  }
});

// ------------------------------------------------------- numbers / counts
test('NaN/Infinity/negative/huge numbers rejected or dropped safely', () => {
  const cases = [
    ['x=1e999', JSON.stringify(base()).replace('"x":1', '"x":1e999'), 'BAD_ENTITY_POS'],
    ['x=NaN literal', JSON.stringify(base()).replace('"x":1', '"x":NaN'), 'BAD_JSON'],
    ['width=1e999', JSON.stringify(base()).replace('"width":20', '"width":1e999'), 'BAD_SIZE'],
    ['width=-5', asJson((g) => { g.width = -5; }), 'BAD_SIZE'],
    ['width=257', asJson((g) => { g.width = 257; }), 'BAD_SIZE'],
    ['height=0', asJson((g) => { g.height = 0; }), 'BAD_SIZE'],
    ['lives=-1', asJson((g) => { g.settings = { lives: -1 }; }), 'BAD_SETTINGS'],
    ['lives=1e9', asJson((g) => { g.settings = { lives: 1e9 }; }), 'BAD_SETTINGS'],
    ['tile=-1', asJson((g) => { g.layers.solid[0] = -1; }), 'BAD_TILE'],
    ['tile=100', asJson((g) => { g.layers.solid[0] = 100; }), 'BAD_TILE'],
    ['x=-1', asJson((g) => { g.entities[0].x = -1; }), 'ENTITY_OUT_OF_BOUNDS'],
    ['y=99999', asJson((g) => { g.entities[0].y = 99999; }), 'ENTITY_OUT_OF_BOUNDS'],
  ];
  for (const [name, raw, code] of cases) {
    const r = importGameJSON(raw);
    assert.equal(r.ok, false, name);
    assert.ok(r.errors.some((e) => e.code === code), `${name}: expected ${code}, got ${r.errors.map((e) => e.code)}`);
  }
  // Infinity in free-form settings is dropped with a warning, import ok.
  const inf = JSON.stringify(base()).replace('"settings":{}', '"settings":{"timeLimitSec":1e999}');
  const r = importGameJSON(inf);
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => w.code === 'DROPPED_VALUE'));
});

test('duplicate ids and huge entity counts rejected with bounded errors', () => {
  const dup = asJson((g) => {
    g.entities.push({ id: 'start-1', type: 'coin', x: 2, y: 2 });
  });
  const r = importGameJSON(dup);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.code === 'DUPLICATE_ID'));

  const g = base();
  g.entities = [{ id: 's', type: 'start', x: 1, y: 1 }];
  for (let i = 0; i < 7000; i++) g.entities.push({ id: 'c', type: 'bogus', x: -1, y: -1 });
  const raw = JSON.stringify(g);
  assert.ok(raw.length < MAX_JSON_BYTES);
  const r2 = importGameJSON(raw);
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => e.code === 'TOO_MANY_ENTITIES'));
  // Error amplification capped: 7000 bad entities, bounded report.
  assert.ok(r2.errors.length <= MAX_VALIDATION_ERRORS, `errors=${r2.errors.length}`);
});

test('warning amplification capped (tens of thousands of junk keys)', () => {
  const g = base();
  g.entities = [{ id: 's', type: 'start', x: 1, y: 1 }];
  for (let i = 0; i < 1999; i++) {
    const e = { id: 'c' + i, type: 'coin', x: 1, y: 1 };
    for (let k = 0; k < 20; k++) e['junk' + k] = 1;
    g.entities.push(e);
  }
  const r = importGameJSON(JSON.stringify(g));
  assert.ok(r.warnings.length <= MAX_SANITIZE_WARNINGS + 1, `warnings=${r.warnings.length}`);
  assert.ok(r.warnings.some((w) => w.code === 'WARNINGS_TRUNCATED'));
});

test('huge entity id/type cannot amplify into huge error messages', () => {
  const big = 'A'.repeat(200000);
  const dup = asJson((g) => {
    g.entities.push({ id: big, type: 'coin', x: 2, y: 2 }, { id: big, type: 'coin', x: 3, y: 3 });
  });
  const r = importGameJSON(dup);
  assert.equal(r.ok, false);
  for (const e of r.errors) assert.ok(e.message.length <= 256 && e.path.length <= 256);

  const single = asJson((g) => { g.entities[0].id = big; });
  const r2 = importGameJSON(single);
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => e.code === 'BAD_ENTITY_ID'));

  const atCap = asJson((g) => { g.entities[0].id = 'a'.repeat(MAX_ENTITY_ID_CHARS); });
  assert.equal(importGameJSON(atCap).ok, true);
});

// ---------------------------------------------------- hostile objects
test('validateGame never throws: getters, proxies, circular, bigint', () => {
  const g = base();
  Object.defineProperty(g, 'entities', {
    get() { throw new Error('boom'); },
  });
  const r = validateGame(g);
  assert.equal(r.ok, false);
  assert.equal(r.errors[0].code, 'BAD_GAME');

  const circular = base();
  circular.settings = {};
  circular.settings.self = circular.settings;
  assert.equal(validateGame(circular).ok, false);

  const bigint = base();
  bigint.entities[0].props = { n: 10n };
  assert.equal(validateGame(bigint).ok, false);
  assert.equal(exportGameJSON(bigint).ok, false);
});

test('gameFilename survives hostile name values', () => {
  assert.equal(gameFilename({ toString() { throw new Error('x'); } }), 'kheluma-game.json');
  assert.equal(gameFilename('a'.repeat(1000000)), 'a'.repeat(60) + '.json');
  assert.equal(gameFilename(undefined), 'kheluma-game.json');
});

// ------------------------------------------------------------- landing
test('landing: script schemes, duplicate g, forged parsed title', () => {
  assert.equal(parseLandingHash('javascript:alert(1)').mode, 'invalid');
  assert.equal(parseLandingHash('data:text/html,<script>alert(1)</script>').mode, 'invalid');
  assert.equal(parseLandingHash('#g=g1.AAAA&g=g1.BBBB').error.code, 'LANDING_DUPLICATE_GAME');
  const forged = landingDecision({
    mode: 'play',
    game: { name: { toString: () => '<script>alert(1)</script>' } },
    errors: [],
    error: null,
    warnings: [],
    lang: 'hi',
    requestedMode: null,
  });
  assert.equal(typeof forged.title, 'string');
  assert.ok(!forged.title.includes('<script>'));
});

test('XSS strings in signboard props stay inert data through import+share', () => {
  const raw = asJson((g) => {
    g.entities.push({
      id: 'sign-1',
      type: 'signboard',
      x: 2,
      y: 9,
      props: { textHi: '<img src=x onerror=alert(1)>', textEn: '"><svg onload=alert(2)>' },
    });
  });
  const r = importGameJSON(raw);
  assert.equal(r.ok, true);
  const sign = r.game.entities.find((e) => e.id === 'sign-1');
  assert.equal(sign.props.textHi, '<img src=x onerror=alert(1)>'); // plain string data
  const decoded = decodeShareHash(encodeShareLink(r.game).hash);
  assert.equal(decoded.ok, true);
  assert.equal({}.polluted, undefined);
});
