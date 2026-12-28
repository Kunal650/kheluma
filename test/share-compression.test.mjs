// Task 182: share-link compression improvement (dictionary
// substitution + lazy LZ77 + static Huffman, frame version 2).
// Pins: measured before/after hash lengths per template, old
// (pre-182, frame v1) links still decode, round-trips incl. big
// maps, hostile v2 payloads rejected. See docs/SHARE-COMPRESSION.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, MAX_JSON_BYTES } from '../src/schema.js';
import { createDemoGame } from '../src/app.js';
import { gameHash } from '../src/editor.js';
import { TEMPLATES, getTemplate } from '../src/templates.js';
import {
  encodeShareLink,
  decodeShareHash,
  isShareHash,
  SHARE_QR_LIMIT_BYTES,
} from '../src/share.js';

const BASE = 'https://kunal650.github.io/kheluma/';

// Hash lengths measured with the pre-Task-182 encoder (frame v1,
// greedy LZ77) and the Task 182 encoder, same base URL. Encoding is
// deterministic, so exact lengths are pinned as a regression gate:
// a future codec change must update docs/SHARE-COMPRESSION.md too.
const MEASURED = {
  'monsoon-gali': { before: 1816, after: 945 },
  'haveli-escape': { before: 1902, after: 1032 },
  'bazaar-coin-run': { before: 2158, after: 1158 },
  'school-ki-chhat': { before: 1596, after: 849 },
  'mela-ki-raat': { before: 1941, after: 1030 },
  'pahadi-rasta': { before: 2740, after: 1482 }, // Wave 28 signboard grammar fix: +2,
  demo: { before: 1594, after: 784 },
};

// A genuine pre-Task-182 share link for the demo game (frame v1,
// method 1), produced by the old greedy-LZ encoder. Old links shared
// in chats/QR codes must keep opening forever.
const OLD_DEMO_LINK =
  '#g=g1.SwEBkSByPx7m_3sidmVyc2lv_24iOjEsInRp_2xlU2l6ZSI6_zMyLCJ3aWR0_WgACwNoZWlnaHR-ACQANCwibmFtAC' +
  'EA_yLgpKzgpL7g_6Sw4KS_4KS27yDgpLUAEAKy4KX1gAANAJcACgMiLCJs_2F5ZXJzIjp7_yJiYWNrZ3Jv_3VuZCI6WzAsgg' +
  'AC_7wCMwACAAAIOwBIBQAIMwACvF3_LCJzb2xpZCJrOlsATD4sAAL_mgEyLAACAzAASj8AAicAdBUAjEsxLAAUEQAWEeAAPh' +
  'MAKiUAAh0ASgEAAjhdLCLPZm9yZQcZ_8cCAAL_PV19_ywiZW50aXRp_2VzIjpbeyJp_2QiOiJzdGFy_3QtMSIsInR5_XAK_w' +
  'FzdGFydCLXLCJ4CzkCeQAGADJ9vyx7ImlkIgAcAGl_Z25ib2FyZAAxCuoAFQUiADUCMwA1BCwicN9yb3BzIgsfAHRl33h0SG' +
  'kiC1sBleDfpYLgpKYACQGksFILTgC4C2UCABYAjQAGAocAEwBWC14AiywACACaC3YCrAt2A_u44AAcAqbgpLDge6S1ABoCnO' +
  'CkvAAJAPIAFgCWADIAADgDISIsIv4AbgFFbiI6Ikp1_21wIGZvciBj_29pbnMsIG9w_2VuIHRoZSBkfW8AFQB3aXRoIAAOAf' +
  '9rZXkhIn19LH97ImlkIjoiAC0B1ADfCQAQASIA2gI2ANoDMH2_LHsiaWQiACsEMtsiLAArDzEwACwCOH1_LHsiaWQiOgF5AC' +
  'dlbXkAVwkAEQIiAC0DASwA_XkBMwxiZWhhdmn_b3VyIjoicGH_dHJvbCIsInLnYW5nADwAACgAc3Bl_2VkIjo1MH19vyx7Im' +
  'lkIgCNBDPzIiwAjRAAuQM2fSx7_yJpZCI6ImtlrXkAiwlrZQCJBTcAKQMs-yJwAIgFa2V5SWT_IjoiZ2FsaSL_fX0seyJpZC' +
  'L-AF0AaGVja3BvaSluAjsKABYHIgBQAzkCQQ4BdgBTY2gCPgoAEgIiADACMgE2A74CPAthcmdldACEAnB_bGF0Zm9ybQA_AP' +
  '99fSx7ImlkIq4A9wQ0IiwA9w8yAVcDOH99LHsiaWQiAEAK_SwALwVtb3ZpbmfVUAAaBCIAOQMzAIcDMSz7InAAhwVheGlzIv' +
  '06AB4ALCJkaXN0V2FuYwA-ADEBiQY0ALoA_3dUaWxlcyI6_zJ9fSx7Imlk_yI6ImhhemFyVWQAcAloABICIgBoAzUBHw2uAM' +
  '0CNSIsAM0QOAAsAjn_fSx7ImlkIjpRIgLEAQBZCQAQASIAKwM5AUYPvWsBxxNnb2FsAEUJZ89vYWwiA8YDAYsFfV1uAOUAZX' +
  'R0ASYAcyIASgDfbGl2ZXMD5gJ0af9tZUxpbWl0UyNlYwAqAQAyAANPAG0ASAIAZwE_LCJtdXNpABsAAA8Cfy1kaHVuIiwAFA' +
  'PfVm9sdW0AKQAwLr82fSwicnUBOAJbP3siaWQiOgAPAgCVAt93aGVuIgBzAGV2-WUCUgABDgNDb2xsZZdjdGUBQwFjCFgAAB' +
  'gAM7d9LCIAeQBuIgGnAWP_dGlvbiI6ImF_ZGRMaWZlIg_WAB4AnAB9fV19';

/** Hand-craft a frame around raw payload bytes (hostile/legacy tests). */
function craftFrame(version, method, original, payload) {
  const header = [0x4b, version, method];
  let v = original.length;
  do {
    let b = v & 0x7f;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    header.push(b);
  } while (v > 0);
  let crc = -1;
  for (const byte of original) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  crc = (crc ^ -1) >>> 0;
  header.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  const frame = Buffer.concat([Buffer.from(header), Buffer.from(payload)]);
  return '#g=g1.' + frame.toString('base64url');
}

test('templates: measured before/after lengths, all QR-fit, round-trip', () => {
  for (const tpl of TEMPLATES) {
    const link = encodeShareLink(tpl.game, BASE);
    assert.equal(link.ok, true, tpl.id);
    assert.equal(link.hash.length, MEASURED[tpl.id].after, `${tpl.id} after-length`);
    assert.ok(
      link.hash.length < MEASURED[tpl.id].before * 0.6,
      `${tpl.id}: ${link.hash.length} vs before ${MEASURED[tpl.id].before}`
    );
    assert.equal(link.qrFits, true, `${tpl.id} fits one QR code`);
    assert.ok(link.bytes <= SHARE_QR_LIMIT_BYTES, tpl.id);
    assert.equal(link.warning, null, tpl.id);
    const back = decodeShareHash(link.url);
    assert.equal(back.ok, true, tpl.id);
    assert.equal(gameHash(back.game), gameHash(tpl.game), tpl.id);
  }
  const demo = encodeShareLink(createDemoGame(), BASE);
  assert.equal(demo.hash.length, MEASURED.demo.after);
  assert.ok(demo.hash.length < MEASURED.demo.before * 0.6);
});

test('old pre-182 link (frame v1) still decodes to the same game', () => {
  assert.equal(OLD_DEMO_LINK.length, MEASURED.demo.before);
  assert.equal(isShareHash(OLD_DEMO_LINK), true);
  const back = decodeShareHash(BASE + OLD_DEMO_LINK);
  assert.equal(back.ok, true);
  assert.equal(gameHash(back.game), gameHash(createDemoGame()));
  // Re-sharing the decoded game produces the new, shorter link.
  const reshared = encodeShareLink(back.game, BASE);
  assert.equal(reshared.hash.length, MEASURED.demo.after);
});

test('hand-crafted v1 raw and v1 LZ frames still decode', () => {
  const game = getTemplate('monsoon-gali').game;
  const jsonBytes = new TextEncoder().encode(JSON.stringify(game));
  // v1 method 0: raw JSON bytes.
  const raw = decodeShareHash(craftFrame(1, 0, jsonBytes, jsonBytes));
  assert.equal(raw.ok, true);
  assert.equal(gameHash(raw.game), gameHash(game));
  // v1 method 1: literal-only LZ token stream (flag byte per 8 lits).
  const payload = [];
  for (let i = 0; i < jsonBytes.length; i += 8) {
    const chunk = jsonBytes.slice(i, i + 8);
    payload.push((1 << chunk.length) - 1, ...chunk);
  }
  const lz = decodeShareHash(craftFrame(1, 1, jsonBytes, payload));
  assert.equal(lz.ok, true);
  assert.equal(gameHash(lz.game), gameHash(game));
});

test('round-trip: dictionary-looking signboard text and Hindi survive', () => {
  const g = createEmptyGame({ name: 'परीक्षण {"id":"x"}', width: 30, height: 12 });
  g.entities.push(
    {
      id: 'sign-1',
      type: 'signboard',
      x: 3,
      y: 10,
      props: {
        textHi: '{"id":"coin-1","type":"coin","x":1,"y":2} यही लिखा है',
        textEn: '],"settings":{},"rules":[]} not json, just text',
      },
    },
    { id: 'coin-1', type: 'coin', x: 5, y: 10, props: { value: 10 } }
  );
  const link = encodeShareLink(g, BASE);
  assert.equal(link.ok, true);
  const back = decodeShareHash(link.url);
  assert.equal(back.ok, true);
  assert.equal(gameHash(back.game), gameHash(g));
});

test('round-trip: big random map (128x64) and max empty map (256x256)', () => {
  const big = createEmptyGame({ name: 'बड़ा लेवल', width: 128, height: 64 });
  let seed = 123456789;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return (seed >>> 0) % 100;
  };
  for (const layer of ['background', 'solid', 'foreground']) {
    big.layers[layer] = big.layers[layer].map(() => rand());
  }
  for (let x = 0; x < big.width; x++) big.layers.solid[(big.height - 1) * big.width + x] = 1;
  const bigLink = encodeShareLink(big, BASE);
  assert.equal(bigLink.ok, true);
  const bigBack = decodeShareHash(bigLink.url);
  assert.equal(bigBack.ok, true);
  assert.equal(gameHash(bigBack.game), gameHash(big));

  const empty = createEmptyGame({ width: 256, height: 256 });
  const emptyLink = encodeShareLink(empty, BASE);
  assert.equal(emptyLink.ok, true);
  assert.equal(emptyLink.qrFits, true);
  const emptyBack = decodeShareHash(emptyLink.url);
  assert.equal(emptyBack.ok, true);
  assert.equal(gameHash(emptyBack.game), gameHash(empty));
});

test('encode is deterministic across calls', () => {
  const game = getTemplate('pahadi-rasta').game;
  assert.equal(encodeShareLink(game, BASE).url, encodeShareLink(game, BASE).url);
});

test('hostile v2 payloads are rejected with named errors, never throw', () => {
  const jsonBytes = new TextEncoder().encode('{}');
  const cases = [
    // Unknown version / method combinations.
    [craftFrame(3, 4, jsonBytes, jsonBytes), 'SHARE_BAD_FORMAT'],
    [craftFrame(2, 9, jsonBytes, jsonBytes), 'SHARE_BAD_FORMAT'],
    [craftFrame(1, 4, jsonBytes, jsonBytes), 'SHARE_BAD_FORMAT'],
    [craftFrame(2, 0, jsonBytes, jsonBytes), 'SHARE_BAD_FORMAT'],
    // Huffman payload that is not a valid token stream.
    [craftFrame(2, 4, jsonBytes, new Uint8Array([0xff, 0xff, 0xff])), 'SHARE_CORRUPT'],
    // Dictionary expansion bomb: 60k token bytes, each expanding to
    // a 10-char fragment, would balloon past the JSON cap.
    [
      craftFrame(2, 2, new Uint8Array(60000).fill(5), new Uint8Array(60000).fill(5)),
      'SHARE_TOO_LARGE',
    ],
  ];
  for (const [input, code] of cases) {
    const back = decodeShareHash(input);
    assert.equal(back.ok, false, input.slice(0, 40));
    assert.equal(back.game, null);
    assert.equal(back.errors[0].code, code, input.slice(0, 40));
  }
  assert.ok(60000 * 10 > MAX_JSON_BYTES); // bomb really exceeds the cap
});

test('truncated, tampered, or extended new links are rejected', () => {
  const { hash } = encodeShareLink(getTemplate('bazaar-coin-run').game, BASE);
  for (const bad of [
    hash.slice(0, -8),
    hash.slice(0, Math.floor(hash.length / 2)),
    hash + 'A',
    hash.slice(0, 20) + (hash[20] === 'A' ? 'B' : 'A') + hash.slice(21),
  ]) {
    const back = decodeShareHash(bad);
    assert.equal(back.ok, false, bad.slice(0, 40));
    assert.ok(
      ['SHARE_CORRUPT', 'SHARE_BAD_ENCODING', 'SHARE_BAD_FORMAT'].includes(
        back.errors[0].code
      ),
      back.errors[0].code
    );
  }
});
