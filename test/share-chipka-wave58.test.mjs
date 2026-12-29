// Wave 58 Task 353: share chipka aur — share link ke
// aas-paas chipki numbering/text ke aur roop: chipka ank
// (aam viram ke saath, 5-6 ank, ank+shabd), bracket
// ([] () {} <> «» quote/backtick/markdown), emoji
// (🎮 ⭐ 🔥 keycap ZWJ skin-tone flag), Hindi vaakya
// (chipka/space/danda/Hinglish), do link chipke (bare-bare,
// url-bare, ank beech mein). Kata/badla link CRC se kabhi
// nahi khulna chahiye — pin barkarar.
// Probe mein asal bug mile: (1) chipka ank/akshar + aam
// viram (<link>1! <link>1, <link>1; <link>1। <link>a🎮)
// sahi link todta tha — sirf . ) ] : chalta
// tha, doosra game chhup jaata tha. (2) 5-6 ank chipka
// shuru/aakhir aur ank+shabd chipka (g1.khelo<body>,
// <link>123khelo) nahi khulta tha. (3) Do bare chipke
// (g1.<body>g1.<body2>) pehle payload ke aakhiri akshar par
// nirbhar tha — kabhi doosra chhup jaata, kabhi wahi game
// do baar bhi invalid; <url>123<url2> mein pehla chhup
// jaata tha. (4) Landing mein #g=g1.<body>1& decode se alag
// invalid tha. Fix src/share.js
// (bareGluedMarkers lamba-token ginati, numberingLens 6 ank
// + aam viram, ank+shabd strip candidate) aur
// src/landing.js (poora input fallback) mein hai — sab
// extra candidate hain, CRC faisla karta hai. Bina viram
// chipka ank (<link>123), 7+ ank aur <link>1= seema hai.
// Sach: real phone/screen-reader UNTESTED, asal chat app
// paste UNTESTED, users 0, ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync} from 'node:fs';
import {
  encodeShareLink, decodeShareHash, sharePasteMarkerCount,
  hasSharePasteMarker, isShareHash,
} from '../src/share.js';
import { parseLandingHash} from '../src/landing.js';
import { formatErrors} from '../src/error-messages.js';

const shareSrc = readFileSync(new URL('../src/share.js', import.meta.url), 'utf8');
const landingSrc = readFileSync(new URL('../src/landing.js', import.meta.url), 'utf8');

function makeGame(name, width = 28) {
  const w = width, h = 8;
  const solid = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) solid[(h - 1) * w + x] = 1;
  return {
    version: 1, name, tileSize: 32, width: w, height: h,
    layers: {
      background: new Array(w * h).fill(0), solid,
      foreground: new Array(w * h).fill(0),
    },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: h - 2},
      { id: 'goal-1', type: 'goal', x: w - 2, y: h - 2},
    ],
    settings: { lives: 3, timeLimitSec: 90, theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.6},
    rules: [],
  };
}
const BASE = 'https://kunal650.github.io/kheluma/';
const url = encodeShareLink(makeGame('Paste Wala'), BASE).url;
const url2 = encodeShareLink(makeGame('Doosra Khel'), BASE).url;
const body = new URL(url).hash.slice(6);
const b2 = new URL(url2).hash.slice(6);
const kata = url.slice(0, -12);
const badlaBody = (b) =>
b.slice(0, -3) + (b.at(-3) === 'A'? 'B': 'A') + b.slice(-2);

function khule(input, label, name = 'Paste Wala') {
  const d = decodeShareHash(input);
  assert.equal(d.ok, true, `${label}: decode ${d.errors[0]?.code}`);
  assert.equal(d.game.name, name, label);
  const p = parseLandingHash(input, { lang: 'hi'});
  assert.equal(p.mode, 'play', `${label}: landing ${p.errors[0]?.code}`);
  assert.equal(p.game.name, name, label);
}
function duplicate(input, label) {
  const d = decodeShareHash(input);
  assert.equal(d.ok, false, `${label}: decode khul gaya`);
  assert.equal(d.errors[0].code, 'LANDING_DUPLICATE_GAME', label);
  const p = parseLandingHash(input, { lang: 'hi'});
  assert.equal(p.mode, 'invalid', `${label}: landing chup edit nahi`);
  assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME', label);
  assert.match(formatErrors(p.errors, 'hi'),
    /दो गेम या बहुत सारी चिपकी चीज़ें/, `${label}: Hindi wajah sach`);
}
function naKhule(input, label) {
  assert.equal(decodeShareHash(input).ok, false, `${label}: decode`);
  assert.equal(parseLandingHash(input, { lang: 'hi'}).mode, 'invalid',
    `${label}: landing wajah ke saath invalid, chup edit nahi`);
}
function ekParat(label, form) {
  khule(form(b2), `${label} akele khule`, 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(form(b2)), 1, `${label} count 1`);
  assert.equal(hasSharePasteMarker(form(b2)), true, `${label} has`);
  assert.equal(isShareHash(form(b2)), true, `${label} isShareHash`);
  duplicate(`${url} ${form(b2)}`, `sahi + ${label} doosra chhupa nahi`);
  duplicate(`${form(b2)} ${url}`, `${label} doosra + sahi chhupa nahi`);
  khule(`${url} ${form(body)}`, `sahi + ${label} wahi khule`);
  khule(`${kata} ${form(body)}`, `kata + ${label} sahi khule`);
  khule(`${url} ${form(b2.slice(0, -12))}`, `sahi + ${label} kata khule`);
  naKhule(form(b2.slice(0, -12)), `${label} kata akele`);
  naKhule(form(badlaBody(b2)), `${label} badla akele`);
}
function halka(label, form) {
  khule(form(b2), `${label} akele khule`, 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(form(b2)), 1, `${label} count 1`);
  assert.equal(hasSharePasteMarker(form(b2)), true, `${label} has`);
  assert.equal(isShareHash(form(b2)), true, `${label} isShareHash`);
  duplicate(`${url} ${form(b2)}`, `sahi + ${label} doosra chhupa nahi`);
  naKhule(form(b2.slice(0, -12)), `${label} kata akele`);
}

test('bug fix: chipka ank/akshar + aam viram', () => {
    for (const p of ['!', '?', ',', ';', '।', '॥', '…', '~', '|', '@',
        '#', '$', '%', '^', '*', '<', '>', '"', "'", '🎮', 'खेलो',
        '}', '&']) {
      halka(`ank1-aakhir-${JSON.stringify(p)}`, (b) => `#g=g1.${b}1${p}`);
    }
    for (const p of ['!', '?', ',', ';', '।', '🎮']) {
      halka(`akshar-aakhir-${JSON.stringify(p)}`, (b) => `#g=g1.${b}a${p}`);
    }
    ekParat('ank1-bang', (b) => `#g=g1.${b}1!`);
    ekParat('ank1-comma', (b) => `#g=g1.${b}1,`);
    ekParat('akshar-bang', (b) => `#g=g1.${b}a!`);
    khule(`${url2}12! khelo`, 'ank + bang + shabd', 'Doosra Khel');
    khule(`${url2}१२३!`, 'dev ank + bang', 'Doosra Khel');
  });

test('bug fix: 5-6 ank chipka aur ank+shabd chipka', () => {
    halka('ank-shuru-123456', (b) => `#g=g1.123456${b}`);
    halka('ank-aakhir-12345dot', (b) => `#g=g1.${b}12345.`);
    ekParat('ank-shuru-12345', (b) => `#g=g1.12345${b}`);
    ekParat('ank-aakhir-123456dot', (b) => `#g=g1.${b}123456.`);
    ekParat('prefix-khelo', (b) => `#g=g1.khelo${b}`);
    ekParat('prefix-123khelo', (b) => `#g=g1.123khelo${b}`);
    ekParat('suffix-123khelo', (b) => `#g=g1.${b}123khelo`);
    khule(`#g=g1.2026${body}`, 'saal chipka shuru');
    khule(`${url}2026!`, 'saal chipka aakhir bang');
  });

test('bracket roop: [] () {} <> «» quote markdown', () => {
    const forms = {
      'square-url': (b) => `[${BASE}#g=g1.${b}]`,
      'paren-url': (b) => `(${BASE}#g=g1.${b})`,
      'curly-url': (b) => `{${BASE}#g=g1.${b}}`,
      'angle-url': (b) => `<${BASE}#g=g1.${b}>`,
      'guil-url': (b) => `«${BASE}#g=g1.${b}»`,
      'cjk-url': (b) => `【${BASE}#g=g1.${b}】`,
      'double-square': (b) => `[[${BASE}#g=g1.${b}]]`,
      'double-paren': (b) => `((${BASE}#g=g1.${b}))`,
      'mixed-bracket': (b) => `([${BASE}#g=g1.${b}])`,
      'square-hash': (b) => `[#g=g1.${b}]`,
      'paren-hash': (b) => `(#g=g1.${b})`,
      'curly-bare': (b) => `{g1.${b}}`,
      'angle-bare': (b) => `<g1.${b}>`,
      'square-bare': (b) => `[g1.${b}]`,
      'paren-bare': (b) => `(g1.${b})`,
      'close-only': (b) => `${BASE}#g=g1.${b})`,
    'close-dot': (b) => `${BASE}#g=g1.${b}).`,
  'open-only': (b) => `(${BASE}#g=g1.${b}`,
    'payload-square': (b) => `#g=g1.[${b}]`,
    'payload-paren': (b) => `#g=g1.(${b})`,
    'payload-angle': (b) => `#g=g1.<${b}>`,
    'payload-curly': (b) => `#g=g1.{${b}}`,
    'quote-hindi': (b) => `“${BASE}#g=g1.${b}”`,
    'quote-single': (b) => `'${BASE}#g=g1.${b}'`,
    'quote-double': (b) => `"${BASE}#g=g1.${b}"`,
    'backtick': (b) => `\`${BASE}#g=g1.${b}\``,
    'backtick3': (b) => `\`\`\`${BASE}#g=g1.${b}\`\`\``,
    'md-bold': (b) => `**${BASE}#g=g1.${b}**`,
    'md-italic': (b) => `*${BASE}#g=g1.${b}*`,
    'md-strike': (b) => `~~${BASE}#g=g1.${b}~~`,
    'md-link-bare': (b) => `[khelo](g1.${b})`,
    'md-link-hash': (b) => `[khelo](#g=g1.${b})`,
    'md-img': (b) => `![khelo](${BASE}#g=g1.${b})`,
    'ank-bracket': (b) => `(123)${BASE}#g=g1.${b}(456)`,
  };
  for (const [label, form] of Object.entries(forms)) halka(label, form);
  ekParat('square-url-ek', forms['square-url']);
  ekParat('angle-bare-ek', forms['angle-bare']);
});

test('emoji roop: 🎮 ⭐ 🔥 keycap ZWJ skin flag', () => {
    const forms = {
      'emoji-pehle': (b) => `🎮${BASE}#g=g1.${b}`,
      'emoji-aakhir': (b) => `${BASE}#g=g1.${b}🎮`,
      'emoji-dono': (b) => `🎮🎮${BASE}#g=g1.${b}🎮🎮`,
      'emoji-hash': (b) => `🎮#g=g1.${b}🎮`,
      'emoji-bare': (b) => `🎮g1.${b}🎮`,
      'emoji-dot-baad': (b) => `#g=g1.🎮${b}`,
      'emoji-zwj': (b) => `👨‍👩‍👧${BASE}#g=g1.${b}`,
      'emoji-skin': (b) => `👍🏽${BASE}#g=g1.${b}`,
      'emoji-flag': (b) => `🇮🇳${BASE}#g=g1.${b}🇮🇳`,
      'emoji-star': (b) => `⭐${BASE}#g=g1.${b}⭐`,
      'emoji-fire-bare': (b) => `🔥g1.${b}🔥`,
      'emoji-beech': (b) => `#g=g1.${b.slice(0, 20)}🎮${b.slice(20)}`,
      'keycap-pehle': (b) => `1️⃣${BASE}#g=g1.${b}`,
      'keycap-aakhir': (b) => `${BASE}#g=g1.${b}1️⃣`,
      'keycap-bare': (b) => `1️⃣g1.${b}`,
      'emoji-ank-bracket': (b) => `🎮[1]${BASE}#g=g1.${b}[2]🎮`,
    };
    for (const [label, form] of Object.entries(forms)) halka(label, form);
    ekParat('emoji-bare-ek', forms['emoji-bare']);
    ekParat('keycap-pehle-ek', forms['keycap-pehle']);
  });

test('Hindi vaakya roop: chipka space danda Hinglish', () => {
    const forms = {
      'hindi-pehle': (b) => `मेरा गेम खेलो: ${BASE}#g=g1.${b}`,
      'hindi-aakhir': (b) => `${BASE}#g=g1.${b} खेलो दोस्त`,
      'hindi-chipka-pehle': (b) => `खेलो${BASE}#g=g1.${b}`,
      'hindi-chipka-aakhir': (b) => `${BASE}#g=g1.${b}खेलो`,
      'hindi-chipka-bare': (b) => `खेलोg1.${b}खेलो`,
      'hindi-danda': (b) => `।${BASE}#g=g1.${b}।`,
      'hindi-double-danda': (b) => `॥${BASE}#g=g1.${b}॥`,
      'hindi-dot-baad': (b) => `#g=g1.खेलो${b}`,
      'hindi-vaakya-dono': (b) =>
      `दोस्त मेरा गेम खेलो ${BASE}#g=g1.${b} बहुत मज़ा आएगा`,
      'hindi-ank-vaakya': (b) => `पहला गेम १. ${BASE}#g=g1.${b} दूसरा बाद में`,
      'hindi-prashn': (b) => `क्या खेलोगे? ${BASE}#g=g1.${b}`,
      'hinglish-colon': (b) => `khelo:${BASE}#g=g1.${b}`,
      'hinglish-dash': (b) => `khelo-${BASE}#g=g1.${b}-khelo`,
      'hinglish-under': (b) => `khelo_${BASE}#g=g1.${b}_khelo`,
      'hinglish-chipka': (b) => `khelo${BASE}#g=g1.${b}khelo`,
      'hindi-emoji-bracket': (b) =>
      `🎮[खेलो १] ${BASE}#g=g1.${b} [धन्यवाद]🎮`,
    };
    for (const [label, form] of Object.entries(forms)) halka(label, form);
    ekParat('hindi-chipka-bare-ek', forms['hindi-chipka-bare']);
    ekParat('hindi-danda-ek', forms['hindi-danda']);
  });

test('bug fix: do link chipke CRC faisla', () => {
    duplicate(`g1.${body}g1.${b2}`, 'bare-bare chipke duplicate');
    assert.equal(sharePasteMarkerCount(`g1.${body}g1.${b2}`), 2,
      'bare-bare count 2');
    khule(`g1.${body}g1.${body}`, 'bare-bare wahi khule');
    khule(`g1.${body}g1.${b2.slice(0, -12)}`, 'bare sahi + kata khule');
    khule(`g1.${body.slice(0, -12)}g1.${b2}`, 'bare kata + sahi khule',
      'Doosra Khel');
    duplicate(`${url}g1.${b2}`, 'url-bare chipka duplicate');
    duplicate(`${url}123g1.${b2}`, 'url-ank-bare duplicate');
    duplicate(`g1.${body}123g1.${b2}`, 'bare-ank-bare duplicate');
    khule(`${url}g1.${b2.slice(0, -12)}`, 'url + bare kata khule');
    duplicate(`${url}123${url2}`, 'url-ank-url duplicate, pehla chhupa nahi');
    assert.equal(sharePasteMarkerCount(`${url}123${url2}`), 2,
      'url-ank-url count 2');
    khule(`${url}123${url2.slice(0, -12)}`, 'url-ank-kata sahi khule');
    khule(`${kata}123${url2}`, 'kata-ank-url sahi khule', 'Doosra Khel');
    khule(`${url}123${url}`, 'url-ank-wahi khule');
    duplicate(`${url}1${url2}`, 'url-1-url duplicate');
    duplicate(`🎮[पहला] ${url} 🎮[दूसरा] ${url2}`,
      'bracket emoji Hindi do link duplicate');
    khule(`🎮[पहला] ${url} 🎮[दूसरा] ${url2.slice(0, -12)}`,
      'bracket emoji Hindi sahi + kata khule');
    duplicate(`1️⃣ ${url}\n2️⃣ ${url2}`, 'keycap list do link duplicate');
    khule(`1️⃣ ${url}\n2️⃣ ${url2.slice(0, -12)}`,
      'keycap list sahi + kata khule');
    duplicate(`पहला: ${url}\nदूसरा: ${url2}`, 'Hindi list do link duplicate');
    khule(`पहला: ${url}\nदूसरा: ${url2.slice(0, -12)}`,
      'Hindi list sahi + kata khule');
    duplicate(`(${url})(${url2})`, 'bracket do link duplicate');
    khule(`(${url})(${url2.slice(0, -12)})`, 'bracket sahi + kata khule');
    duplicate(`${url}🎮${url2}`, 'emoji beech do link duplicate');
    duplicate(`${url}और${url2}`, 'Hindi chipka beech do link duplicate');
  });

test('budget ginati chipka mix exact 8/9', () => {
    const forms = [
      (b) => `#g=g1.${b}1!`,
      (b) => `[${BASE}#g=g1.${b}]`,
      (b) => `🎮g1.${b}🎮`,
      (b) => `मेरा गेम खेलो: #g=g1.${b}`,
      (b) => `#g=g1.12345${b}`,
      (b) => `#g=g1.khelo${b}`,
      (b) => `(${BASE}#g=g1.${b})`,
      (b) => `।${BASE}#g=g1.${b}।`,
    ];
    const eight = forms.map((f) => f(body)).join('\n');
    khule(eight, 'aath chipka roop wahi game khule');
    assert.equal(sharePasteMarkerCount(eight), 8, 'mix count 8');
    duplicate(`${eight}\n9. ${url}`, 'mix aath + ek = 9 duplicate');
    assert.equal(sharePasteMarkerCount(`${eight}\n9. ${url}`), 9,
      'mix count 9');
    const sevenPlusOther = [...forms.slice(0, 7).map((f) => f(body)),
      forms[7](b2)].join('\n');
    duplicate(sevenPlusOther, 'saat wahi + aathvaan doosra duplicate');
  });

test('kata/badla chipka roop mein kabhi nahi (CRC pin)', () => {
    const forms = {
      'ank-bang': (b) => `#g=g1.${b}1!`,
      'ank-comma': (b) => `#g=g1.${b}12,`,
      'akshar-bang': (b) => `#g=g1.${b}a!`,
      'ank-shuru-12345': (b) => `#g=g1.12345${b}`,
      'prefix-khelo': (b) => `#g=g1.khelo${b}`,
      'suffix-123khelo': (b) => `#g=g1.${b}123khelo`,
      'bracket-square': (b) => `[${BASE}#g=g1.${b}]`,
      'bracket-angle-bare': (b) => `<g1.${b}>`,
      'emoji-bare': (b) => `🎮g1.${b}🎮`,
      'keycap': (b) => `1️⃣${BASE}#g=g1.${b}`,
      'hindi-chipka': (b) => `खेलोg1.${b}खेलो`,
      'hindi-danda': (b) => `।${BASE}#g=g1.${b}।`,
    };
    for (const [label, form] of Object.entries(forms)) {
      for (const cut of [1, 3, 8, 20, 40]) {
        naKhule(form(b2.slice(0, -cut)), `${label} kata cut ${cut}`);
      }
      naKhule(form(badlaBody(b2)), `${label} badla`);
      khule(`${url} ${form(b2.slice(0, -8))}`,
        `sahi + ${label} kata khule`);
    }
  });

test('innocent chipka text + seema pin', () => {
    for (const input of ['🎮 khel khelo', '[note] kuch hai',
        '(123) score hai', 'मेरा गेम खेलो', 'score 12345 hai',
        '1️⃣ pehla', '⭐⭐⭐', '{json:1}', '<div>hi</div>',
        '«namaste»', '।।।', 'level1g1. hai', '[123] note hai',
        'खेलो दोस्तों', 'khelo-khelo 123']) {
      assert.equal(parseLandingHash(input, { lang: 'hi'}).mode, 'edit',
        `editor landing ${JSON.stringify(input)}`);
      assert.equal(hasSharePasteMarker(input), false,
        `nishan nahi ${JSON.stringify(input)}`);
    }
    // Seema: bina viram chipka ank payload ka ank ho sakta
    // hai (Wave 57 pin), 7+ ank aur ank= bhi seema hai;
    // sahi link ko ye roop nahi rokte.
    naKhule(`${url}123`, 'bina viram ank seema');
    khule(`${url} ${url2}123`, 'sahi + bina-viram-ank kata-jaisa');
    naKhule(`#g=g1.1234567${body}`, '7 ank shuru seema');
    naKhule(`#g=g1.${body}1234567.`, '7 ank aakhir seema');
    naKhule(`#g=g1.${body}1=`, 'ank barabar seema');
    naKhule(`#g=g🎮1.${body}`, 'marker beech emoji seema');
  naKhule(`${url}khelo123`, 'shabd+ank chipka Wave 50 pin');
  naKhule(`${url}A khelo`, 'akshar + space shabd Wave 48 pin');
  naKhule(`${url}ABC`, 'all-caps chipka Wave 50 pin');
    assert.match(shareSrc, /Wave 58: do bare chipke/);
    assert.match(shareSrc, /Wave 58: aam viram/);
    assert.match(shareSrc, /Wave 58: chipka shabd/);
    assert.match(landingSrc, /Wave 58: chipka ank viram/);
  });
