// Tasks 21-22 tests: share-link codec (round-trip, over-cap, hostile
// input) + remix copy independence. Pure JS codec: no network, no DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, validateGame, MAX_JSON_BYTES } from '../src/schema.js';
import { gameHash } from '../src/editor.js';
import { createDemoGame } from '../src/app.js';
import {
  encodeShareLink,
  decodeShareHash,
  isShareHash,
  remixCopy,
  SHARE_URL_CAP,
  MAX_SHARE_PAYLOAD_CHARS,
} from '../src/share.js';

function richGame() {
  const g = createEmptyGame({ name: 'मेरा ख़ज़ाना गेम', width: 40, height: 15 });
  g.entities.push(
    { id: 'coin-1', type: 'coin', x: 3, y: 12, props: { value: 10, sparkle: true } },
    {
      id: 'sign-1',
      type: 'signboard',
      x: 4,
      y: 12,
      props: { textHi: 'आगे ख़तरा है! </script> भी लिखा है', textEn: 'Danger ahead!' },
    },
    { id: 'key-1', type: 'key', x: 8, y: 12, props: { keyId: 'darwaza' } }
  );
  g.settings = { lives: 3, timeLimitSec: 90 };
  g.rules = [
    { id: 'rule-1', when: { event: 'coinCollected', count: 3 }, then: { action: 'addLife', n: 1 } },
    { id: 'rule-2', when: { event: 'keyCollected' }, then: { action: 'showText', textHi: 'शाबाश!' } },
  ];
  return g;
}

/** Deterministic pseudo-random tiles: incompressible, forces a long link. */
function bigGame() {
  const g = createEmptyGame({ name: 'बड़ा लेवल', width: 128, height: 64 });
  let seed = 123456789;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return (seed >>> 0) % 100;
  };
  for (const layer of ['background', 'solid', 'foreground']) {
    g.layers[layer] = g.layers[layer].map(() => rand());
  }
  // Keep the floor + start/goal valid.
  for (let x = 0; x < g.width; x++) g.layers.solid[(g.height - 1) * g.width + x] = 1;
  return g;
}

/** Hand-craft a share payload around raw JSON text (hostile-input tests). */
function craftPayload(jsonText, { method = 0, declaredLength, crcOverride } = {}) {
  const bytes = new TextEncoder().encode(jsonText);
  const header = [0x4b, 1, method];
  let v = declaredLength ?? bytes.length;
  do {
    let b = v & 0x7f;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    header.push(b);
  } while (v > 0);
  // CRC32 (same polynomial as share.js) so crafted frames pass checksum.
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  crc = (crc ^ -1) >>> 0;
  if (crcOverride !== undefined) crc = crcOverride;
  header.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  const frame = Buffer.concat([Buffer.from(header), Buffer.from(bytes)]);
  return '#g=g1.' + frame.toString('base64url');
}

test('round-trip: Hindi name, rules, props, script-looking text -> identical hash', () => {
  const g = richGame();
  const link = encodeShareLink(g, 'https://example.test/kheluma/');
  assert.equal(link.ok, true);
  assert.deepEqual(link.errors, []);
  assert.deepEqual(link.warnings, []);
  assert.equal(link.overCap, false);
  assert.equal(link.warning, null);
  assert.ok(link.hash.startsWith('#g=g1.'));
  assert.equal(link.url, 'https://example.test/kheluma/' + link.hash);
  assert.equal(link.bytes, new TextEncoder().encode(link.url).length);
  assert.ok(link.url.length < SHARE_URL_CAP);

  const back = decodeShareHash(link.url);
  assert.equal(back.ok, true);
  assert.deepEqual(back.warnings, []);
  assert.equal(gameHash(back.game), gameHash(g));
  assert.equal(back.game.name, 'मेरा ख़ज़ाना गेम');
  assert.deepEqual(back.game.rules, g.rules);
});

test('round-trip: demo game link is short enough to share', () => {
  const g = createDemoGame();
  const link = encodeShareLink(g);
  assert.equal(link.ok, true);
  assert.equal(link.url, link.hash); // no baseUrl -> hash only
  assert.ok(link.url.length < 4000, `demo link ${link.url.length} chars`);
  const back = decodeShareHash(link.hash);
  assert.equal(back.ok, true);
  assert.equal(gameHash(back.game), gameHash(g));
});

test('encode is deterministic; baseUrl fragment is replaced, query kept', () => {
  const g = richGame();
  const a = encodeShareLink(g, 'https://example.test/play?lang=hi#old-stuff');
  const b = encodeShareLink(g, 'https://example.test/play?lang=hi#old-stuff');
  assert.equal(a.url, b.url);
  assert.ok(a.url.startsWith('https://example.test/play?lang=hi#g=g1.'));
  assert.ok(!a.url.includes('old-stuff'));
});

test('decode accepts full URL, hash, g= param among others, and bare payload', () => {
  const g = richGame();
  const { hash } = encodeShareLink(g);
  const payload = hash.slice('#g='.length);
  for (const input of [
    'https://example.test/kheluma/' + hash,
    hash,
    'g=' + payload,
    '#lang=hi&g=' + payload,
    payload,
    '  ' + hash + '  ',
  ]) {
    const back = decodeShareHash(input);
    assert.equal(back.ok, true, `input form: ${input.slice(0, 30)}`);
    assert.equal(gameHash(back.game), gameHash(g));
  }
  assert.equal(isShareHash(hash), true);
  assert.equal(isShareHash('#g=g1.'), false);
  assert.equal(isShareHash('#section-2'), false);
  assert.equal(isShareHash(''), false);
  assert.equal(isShareHash(null), false);
});

test('compression actually shrinks tile-heavy games', () => {
  const g = createEmptyGame({ name: 'खाली मैदान', width: 100, height: 50 });
  const jsonBytes = new TextEncoder().encode(JSON.stringify(g)).length;
  const link = encodeShareLink(g);
  assert.equal(link.ok, true);
  assert.ok(
    link.hash.length < jsonBytes / 4,
    `hash ${link.hash.length} vs json ${jsonBytes} bytes`
  );
  assert.equal(decodeShareHash(link.hash).ok, true);
});

test('over-cap: huge incompressible game warns hi/en but still round-trips', () => {
  const g = bigGame();
  assert.equal(validateGame(g).ok, true);
  const link = encodeShareLink(g, 'https://example.test/kheluma/');
  assert.equal(link.ok, true);
  assert.ok(link.url.length > SHARE_URL_CAP, `url ${link.url.length} chars`);
  assert.equal(link.overCap, true);
  assert.ok(link.warning.hi.includes('लिंक'));
  assert.ok(link.warning.en.includes('long'));
  const back = decodeShareHash(link.url);
  assert.equal(back.ok, true);
  assert.equal(gameHash(back.game), gameHash(g));
});

test('encode rejects invalid games and bad base URLs with named errors', () => {
  const bad = createEmptyGame();
  bad.entities = []; // no start
  const link = encodeShareLink(bad);
  assert.equal(link.ok, false);
  assert.equal(link.url, null);
  assert.ok(link.errors.some((e) => e.code === 'START_COUNT'));

  const badBase = encodeShareLink(richGame(), 'https://example.test/a b');
  assert.equal(badBase.ok, false);
  assert.equal(badBase.errors[0].code, 'SHARE_BAD_BASE');
});

test('hostile hashes are rejected with named errors, never throw', () => {
  const cases = [
    ['', 'SHARE_EMPTY'],
    ['   ', 'SHARE_EMPTY'],
    [null, 'SHARE_EMPTY'],
    [42, 'SHARE_EMPTY'],
    ['#g=hello', 'SHARE_BAD_FORMAT'],
    ['#g=g2.abc', 'SHARE_BAD_FORMAT'],
    ['#g=g1.', 'SHARE_BAD_ENCODING'],
    ['#g=g1.!!!not-base64!!!', 'SHARE_BAD_ENCODING'],
    ['#g=g1.A', 'SHARE_BAD_ENCODING'], // length % 4 == 1
    ['#g=g1.AAAA', 'SHARE_CORRUPT'], // valid base64, bogus frame
  ];
  for (const [input, code] of cases) {
    const back = decodeShareHash(input);
    assert.equal(back.ok, false, JSON.stringify(input));
    assert.equal(back.game, null);
    assert.equal(back.errors[0].code, code, JSON.stringify(input));
  }
});

test('oversize payload is rejected before decoding (pre-decode cap)', () => {
  const huge = '#g=g1.' + 'A'.repeat(MAX_SHARE_PAYLOAD_CHARS + 1);
  const back = decodeShareHash(huge);
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, 'SHARE_TOO_LARGE');
});

test('frame header claiming >512KiB is rejected before decompression', () => {
  const payload = craftPayload('{}', { declaredLength: MAX_JSON_BYTES + 1 });
  const back = decodeShareHash(payload);
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, 'SHARE_TOO_LARGE');
});

test('truncated or tampered links fail checksum/length checks', () => {
  const { hash } = encodeShareLink(richGame());
  const truncated = decodeShareHash(hash.slice(0, -12));
  assert.equal(truncated.ok, false);
  assert.ok(['SHARE_CORRUPT', 'SHARE_BAD_ENCODING'].includes(truncated.errors[0].code));

  // Flip one payload character in the middle.
  const i = Math.floor(hash.length / 2);
  const flipped =
    hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
  const tampered = decodeShareHash(flipped);
  assert.equal(tampered.ok, false);
  assert.ok(['SHARE_CORRUPT', 'SHARE_BAD_ENCODING'].includes(tampered.errors[0].code));

  const badCrc = decodeShareHash(
    craftPayload(JSON.stringify(richGame()), { crcOverride: 0xdeadbeef })
  );
  assert.equal(badCrc.ok, false);
  assert.equal(badCrc.errors[0].code, 'SHARE_CORRUPT');
});

test('hostile JSON inside a valid frame is sanitised like file import', () => {
  const g = richGame();
  const hostile = JSON.parse(JSON.stringify(g));
  hostile.evil = '<script>alert(1)</script>';
  hostile.entities[0].onclick = 'alert(1)';
  // __proto__ must be an own key in the JSON text (assignment would set
  // the prototype instead), so splice it in textually.
  const hostileText =
    '{"__proto__":{"polluted":true},' + JSON.stringify(hostile).slice(1);
  const back = decodeShareHash(craftPayload(hostileText));
  assert.equal(back.ok, true);
  assert.equal({}.polluted, undefined); // no prototype pollution
  assert.equal('evil' in back.game, false);
  assert.equal('onclick' in back.game.entities[0], false);
  const codes = back.warnings.map((w) => w.code);
  assert.ok(codes.includes('HOSTILE_KEY'));
  assert.ok(codes.includes('STRIPPED_KEY'));
});

test('valid frame carrying a non-game or bad JSON gets schema/BAD_JSON errors', () => {
  const notGame = decodeShareHash(craftPayload('{"hello":"world"}'));
  assert.equal(notGame.ok, false);
  assert.ok(notGame.errors.some((e) => e.code === 'BAD_VERSION'));

  const badJson = decodeShareHash(craftPayload('not json at all'));
  assert.equal(badJson.ok, false);
  assert.equal(badJson.errors[0].code, 'BAD_JSON');
});

test('remixCopy: Hindi suffix by default, English on request, new id', () => {
  const g = richGame();
  g.id = 'original-project';
  const remix = remixCopy(g);
  assert.equal(remix.name, 'मेरा ख़ज़ाना गेम (रीमिक्स)');
  assert.ok(typeof remix.id === 'string' && remix.id.length > 0);
  assert.notEqual(remix.id, 'original-project');
  assert.equal(validateGame(remix).ok, true);
  assert.equal(g.name, 'मेरा ख़ज़ाना गेम'); // original untouched

  const english = remixCopy(g, { lang: 'en', idGen: () => 'fixed-id' });
  assert.equal(english.name, 'मेरा ख़ज़ाना गेम (Remix)');
  assert.equal(english.id, 'fixed-id');
});

test('remixCopy: 80-char name cap respected, copy fully independent', () => {
  const g = richGame();
  g.name = 'क'.repeat(80);
  const remix = remixCopy(g);
  assert.ok(remix.name.length <= 80);
  assert.ok(remix.name.endsWith('(रीमिक्स)'));

  const original = richGame();
  const copy = remixCopy(original);
  copy.layers.solid[0] = 9;
  copy.entities[2].props.value = 999;
  copy.entities.push({ id: 'coin-x', type: 'coin', x: 1, y: 1 });
  copy.rules[0].then.n = 5;
  copy.settings.lives = 1;
  assert.equal(original.layers.solid[0], 0);
  assert.equal(original.entities[2].props.value, 10);
  assert.equal(original.entities.length, richGame().entities.length);
  assert.equal(original.rules[0].then.n, 1);
  assert.equal(original.settings.lives, 3);
  // And the remix itself still shares/validates cleanly (id stripped).
  const link = encodeShareLink(copy);
  assert.equal(link.ok, true);
  const back = decodeShareHash(link.hash);
  assert.equal(back.ok, true);
  assert.equal('id' in back.game, false);
  assert.equal(back.game.name, copy.name);
});

test('remixCopy rejects non-objects', () => {
  assert.throws(() => remixCopy(null), TypeError);
  assert.throws(() => remixCopy('game'), TypeError);
  assert.throws(() => remixCopy([]), TypeError);
});
