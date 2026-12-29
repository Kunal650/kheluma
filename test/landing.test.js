// Wave 3 Task 45 tests: share-link landing logic — play first, remix
// button shown, edit only via remix; hostile hashes rejected through
// the share caps. Pure helpers: no DOM, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { gameHash } from '../src/editor.js';
import { validateGame } from '../src/schema.js';
import {
  encodeShareLink,
  MAX_SHARE_PAYLOAD_CHARS,
} from '../src/share.js';
import {
  parseLandingHash,
  landingDecision,
  landingRemix,
  landingStrings,
  normalizeLandingLang,
  LANDING_STRINGS,
  LANDING_LANGS,
  LANDING_MODES,
  LANDING_MAX_HASH_CHARS,
} from '../src/landing.js';

function demoHash() {
  const link = encodeShareLink(createDemoGame());
  assert.equal(link.ok, true);
  return link.hash;
}

test('valid demo share link lands in play mode with the identical game', () => {
  const game = createDemoGame();
  const { hash } = encodeShareLink(game);
  const parsed = parseLandingHash(hash);
  assert.equal(parsed.mode, 'play');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.error, null);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.editRequiresRemix, true);
  assert.equal(parsed.game.name, 'बारिश वाली गली');
  assert.equal(gameHash(parsed.game), gameHash(game));
  assert.equal(validateGame(parsed.game).ok, true);
});

test('landing accepts full URL, g= among params, and bare payload forms', () => {
  const hash = demoHash();
  const payload = hash.slice('#g='.length);
  for (const input of [
    'https://example.test/kheluma/' + hash,
    '#lang=hinglish&g=' + payload,
    'g=' + payload,
    payload,
    '  ' + hash + '  ',
  ]) {
    const parsed = parseLandingHash(input);
    assert.equal(parsed.mode, 'play', input.slice(0, 40));
    assert.equal(parsed.game.name, 'बारिश वाली गली');
  }
  // lang param is picked up; explicit option (stored pref) wins.
  assert.equal(parseLandingHash('#lang=hinglish&g=' + payload).lang, 'hinglish');
  assert.equal(
    parseLandingHash('#lang=hinglish&g=' + payload, { lang: 'en' }).lang,
    'en'
  );
  assert.equal(parseLandingHash(hash, { lang: 'fr' }).lang, 'hi');
});

test('play-first decision: autoPlay, remix shown, no direct edit', () => {
  const decision = landingDecision(demoHash());
  assert.equal(decision.mode, 'play');
  assert.equal(decision.screen, 'play');
  assert.equal(decision.autoPlay, true);
  assert.equal(decision.primaryAction, 'play');
  assert.deepEqual(decision.actions, ['play', 'remix']);
  assert.equal(decision.showPlayButton, true);
  assert.equal(decision.showRemixButton, true);
  assert.equal(decision.showEditButton, false);
  assert.equal(decision.canEditDirectly, false);
  assert.equal(decision.editVia, 'remix');
  assert.equal(decision.title, 'बारिश वाली गली');
  assert.equal(decision.strings.play, '▶ गेम खेलो');
  assert.equal(decision.strings.remix, '♻️ अपना वर्शन बनाओ');
});

test('a hash asking for edit still plays first (edit only via remix)', () => {
  const payload = demoHash().slice('#g='.length);
  for (const input of [
    `#mode=edit&g=${payload}`,
    `#g=${payload}&mode=edit`,
    `#edit&g=${payload}`,
  ]) {
    const parsed = parseLandingHash(input);
    assert.equal(parsed.mode, 'play', input.slice(0, 30));
    assert.equal(parsed.requestedMode, 'edit');
    assert.equal(parsed.editRequiresRemix, true);
    const decision = landingDecision(parsed);
    assert.equal(decision.screen, 'play');
    assert.equal(decision.canEditDirectly, false);
    assert.equal(decision.showEditButton, false);
  }
});

test('landingRemix is the edit path: fresh copy, original untouched', () => {
  const parsed = parseLandingHash(demoHash());
  const out = landingRemix(parsed, { idGen: () => 'my-remix-1' });
  assert.equal(out.ok, true);
  assert.equal(out.mode, 'edit');
  assert.equal(out.game.id, 'my-remix-1');
  assert.equal(out.game.name, 'बारिश वाली गली (रीमिक्स)');
  assert.equal(validateGame(out.game).ok, true);

  // Mutating the remix never touches the shared original.
  out.game.layers.solid[0] = 9;
  out.game.entities[0].x = 99;
  assert.notEqual(parsed.game.layers.solid[0], 9);
  assert.notEqual(parsed.game.entities[0].x, 99);

  // Hinglish/English remix naming follows the landing language.
  const en = landingRemix(demoHash(), { lang: 'en', idGen: () => 'r2' });
  assert.equal(en.game.name, 'बारिश वाली गली (Remix)');

  // No shared game -> nothing to remix, named error, no invention.
  for (const input of ['', '#edit', '#g=g1.!!!']) {
    const none = landingRemix(input);
    assert.equal(none.ok, false, input);
    assert.equal(none.game, null);
    assert.ok(none.errors.length >= 1);
  }
  assert.equal(landingRemix('').error.code, 'LANDING_NO_SHARED_GAME');
});

test('no share payload is the normal editor landing', () => {
  for (const input of ['', '#', null, undefined, '#templates', '#edit', '#mode=edit', '#lang=en']) {
    const parsed = parseLandingHash(input);
    assert.equal(parsed.mode, 'edit', JSON.stringify(input));
    assert.equal(parsed.ok, true);
    assert.equal(parsed.game, null);
    assert.equal(parsed.editRequiresRemix, false);
    const decision = landingDecision(parsed);
    assert.equal(decision.screen, 'edit');
    assert.equal(decision.autoPlay, false);
    assert.equal(decision.primaryAction, 'edit');
    assert.deepEqual(decision.actions, ['edit']);
    assert.equal(decision.showRemixButton, false);
    assert.equal(decision.canEditDirectly, true);
    assert.equal(decision.editVia, 'direct');
  }
  assert.equal(parseLandingHash('#lang=en').lang, 'en');
  assert.equal(parseLandingHash('#mode=edit').requestedMode, 'edit');
  // Play request without a game has nothing to play: editor landing.
  const playOnly = parseLandingHash('#mode=play');
  assert.equal(playOnly.mode, 'edit');
  assert.equal(playOnly.requestedMode, 'play');
  // Full URL without a fragment is just the site.
  assert.equal(parseLandingHash('https://example.test/kheluma/').mode, 'edit');
});

test('hostile / broken share hashes are invalid with named codes, never throw', () => {
  const cases = [
    ['#g=', 'SHARE_EMPTY'],
    ['#g=hello', 'SHARE_BAD_FORMAT'],
    ['#g=g2.abc', 'SHARE_BAD_FORMAT'],
    ['#g2.abc', 'SHARE_BAD_FORMAT'],
    ['#g=g1.', 'SHARE_BAD_ENCODING'],
    ['#g=g1.!!!not-base64!!!', 'SHARE_BAD_ENCODING'],
    ['#g=g1.A', 'SHARE_BAD_ENCODING'],
    ['#g=g1.AAAA', 'SHARE_CORRUPT'],
    ['#g=g1.%3Cscript%3E', 'SHARE_BAD_ENCODING'],
    ['javascript:alert(1)', 'LANDING_BAD_INPUT'],
    ['data:text/html,<script>alert(1)</script>', 'LANDING_BAD_INPUT'],
    [42, 'LANDING_BAD_INPUT'],
    [{}, 'LANDING_BAD_INPUT'],
    [['#g=g1.x'], 'LANDING_BAD_INPUT'],
  ];
  for (const [input, code] of cases) {
    const parsed = parseLandingHash(input);
    assert.equal(parsed.mode, 'invalid', JSON.stringify(input));
    assert.equal(parsed.ok, false);
    assert.equal(parsed.game, null);
    assert.equal(parsed.error.code, code, JSON.stringify(input));
    assert.equal(parsed.errors[0].code, code);
    const decision = landingDecision(parsed);
    assert.equal(decision.screen, 'error');
    assert.equal(decision.autoPlay, false);
    assert.equal(decision.primaryAction, 'make-own');
    assert.deepEqual(decision.actions, ['make-own']);
    assert.equal(decision.showRemixButton, false);
    assert.equal(decision.showPlayButton, false);
    assert.equal(decision.canEditDirectly, false);
    assert.equal(decision.editVia, null);
    assert.equal(decision.title, decision.strings.invalidTitle);
  }
});

test('tampered and truncated demo links are invalid, not silently the demo', () => {
  const hash = demoHash();
  assert.equal(parseLandingHash(hash.slice(0, -12)).mode, 'invalid');
  const i = Math.floor(hash.length / 2);
  const flipped = hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
  const parsed = parseLandingHash(flipped);
  assert.equal(parsed.mode, 'invalid');
  assert.ok(['SHARE_CORRUPT', 'SHARE_BAD_ENCODING'].includes(parsed.error.code));
});

test('oversize hash is rejected by the share cap before decoding', () => {
  // Cap is derived from share.js, not a second invented limit.
  assert.ok(LANDING_MAX_HASH_CHARS > MAX_SHARE_PAYLOAD_CHARS);
  assert.ok(LANDING_MAX_HASH_CHARS - MAX_SHARE_PAYLOAD_CHARS <= 4096);
  const huge = '#g=g1.' + 'A'.repeat(MAX_SHARE_PAYLOAD_CHARS + 1);
  const parsed = parseLandingHash(huge);
  assert.equal(parsed.mode, 'invalid');
  assert.equal(parsed.error.code, 'SHARE_TOO_LARGE');
  const absurd = '#' + 'x'.repeat(LANDING_MAX_HASH_CHARS + 1);
  assert.equal(parseLandingHash(absurd).error.code, 'SHARE_TOO_LARGE');
});

test('duplicate game params: wahi game khule, alag game ambiguous', () => {
  const payload = demoHash().slice('#g='.length);
  // Task 312 pin badla: wahi payload do baar ho to ek hi
  // game CRC se sabit hai, woh khulta hai.
  for (const input of [
    `#g=${payload}&g=${payload}`,
    `#g=${payload}&${payload}`,
  ]) {
    const parsed = parseLandingHash(input);
    assert.equal(parsed.mode, 'play', input.slice(0, 30));
    assert.equal(parsed.game.name, 'बारिश वाली गली');
  }
  // Do alag sahi game hon to andaza nahi, duplicate wajah.
  const doosraGame = createDemoGame();
  doosraGame.name = 'Doosra Khel';
  const doosra = encodeShareLink(doosraGame).hash.slice('#g='.length);
  const parsed = parseLandingHash(`#g=${payload}&g=${doosra}`);
  assert.equal(parsed.mode, 'invalid');
  assert.equal(parsed.error.code, 'LANDING_DUPLICATE_GAME');
  assert.equal(parsed.game, null);
  // Junk/proto-looking params alongside a valid game are inert.
  const ok = parseLandingHash(`#__proto__=polluted&constructor=x&g=${payload}`);
  assert.equal(ok.mode, 'play');
  assert.equal({}.polluted, undefined);
});

test('hi/en/hinglish strings: same keys, play + remix copy present', () => {
  assert.deepEqual([...LANDING_LANGS], ['hi', 'en', 'hinglish']);
  assert.deepEqual([...LANDING_MODES], ['play', 'edit', 'invalid']);
  const hiKeys = Object.keys(LANDING_STRINGS.hi).sort();
  for (const lang of LANDING_LANGS) {
    assert.deepEqual(Object.keys(LANDING_STRINGS[lang]).sort(), hiKeys, lang);
    for (const value of Object.values(LANDING_STRINGS[lang])) {
      assert.equal(typeof value, 'string', lang);
      assert.ok(value.trim().length > 0, lang);
      // Maker-tool positioning only: no play-and-earn promises.
      assert.ok(!/earn|kamai|कमाई/i.test(value), `${lang}: ${value}`);
    }
    assert.equal(
      LANDING_STRINGS[lang].subtitle,
      'Kheluma: make 2D games in your browser'
    );
  }
  assert.ok(LANDING_STRINGS.hi.play.includes('गेम खेलो'));
  assert.ok(LANDING_STRINGS.hi.remix.includes('अपना वर्शन बनाओ'));
  assert.equal(LANDING_STRINGS.en.play, '▶ Play the game');
  assert.equal(LANDING_STRINGS.en.remix, '♻️ Make your own version');
  assert.ok(LANDING_STRINGS.hinglish.play.includes('Game khelo'));
  assert.ok(LANDING_STRINGS.hinglish.remix.includes('Apna version banao'));

  // Decision strings follow the requested language end to end.
  const hinglish = landingDecision(demoHash(), { lang: 'hinglish' });
  assert.equal(hinglish.lang, 'hinglish');
  assert.ok(hinglish.strings.play.includes('Game khelo'));
  assert.ok(hinglish.strings.remix.includes('Apna version banao'));
  const invalidEn = landingDecision('#g=g1.!!!', { lang: 'en' });
  assert.equal(invalidEn.title, 'This link could not be opened');
  assert.ok(invalidEn.strings.makeOwn.includes('Make your own game'));

  assert.equal(normalizeLandingLang('hinglish'), 'hinglish');
  assert.equal(normalizeLandingLang('fr'), 'hi');
  assert.equal(normalizeLandingLang(undefined), 'hi');
  assert.equal(landingStrings('nope'), LANDING_STRINGS.hi);
});

test('landing module never evaluates hash content as code', () => {
  const source = readFileSync(new URL('../src/landing.js', import.meta.url), 'utf8');
  assert.ok(!/\beval\s*\(/.test(source), 'no eval call');
  assert.ok(!/\bFunction\s*\(/.test(source), 'no Function constructor');
  assert.ok(!/innerHTML/.test(source), 'no HTML injection surface');
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(source), 'no network');
});
