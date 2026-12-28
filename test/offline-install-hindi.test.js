// Wave 18 Task 154: offline install guide, Hindi, no screenshots
// (docs/OFFLINE-INSTALL-HINDI.md).
// Run: node --test test/offline-install-hindi.test.js
//
// A creator-facing guide: Android Chrome + iOS Safari install steps,
// airplane-mode test, storage note, troubleshooting. These tests pin
// the honest framing (real phone UNTESTED, first load needs internet,
// install optional, no play-and-earn), the platform steps, and the
// wiring (help-overlay link in index.html, README docs index, service
// worker precache so the guide itself opens offline). They also
// reject fake claims and embedded screenshots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/OFFLINE-INSTALL-HINDI.md', import.meta.url);
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('offline-install Hindi doc exists', () => {
  assert.ok(existsSync(docUrl), 'docs/OFFLINE-INSTALL-HINDI.md missing');
});

const doc = readFileSync(docUrl, 'utf8');

test('doc has descriptor, honest board, play-and-earn ruled out', () => {
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('play-and-earn बिल्कुल नहीं'));
  assert.ok(doc.includes('kunal650.github.io/kheluma'));
});

test('honest limits: real phone UNTESTED, first load online, install optional', () => {
  assert.ok(doc.includes('असली फ़ोन पर यह सब अभी UNTESTED है'));
  assert.ok(doc.includes('पहली बार खोलने के लिए इंटरनेट चाहिए'));
  assert.ok(doc.includes('Install करना ज़रूरी नहीं है'));
  assert.ok(doc.includes('गाइड पढ़ लेने से कुछ'));
  // Incognito/private warning: cache/save there does not survive.
  assert.ok(doc.includes('incognito/private'));
});

test('no screenshots: text-only guide, button names as shown on phone', () => {
  assert.ok(doc.includes('screenshot नहीं हैं'));
  assert.ok(!doc.includes('!['), 'no embedded images');
  assert.ok(!/\.(png|jpe?g|webp|gif)\b/i.test(doc), 'no image files referenced');
});

test('Android Chrome steps: in-app button, menu fallback, button may not show', () => {
  assert.ok(doc.includes('Android — Chrome'));
  assert.ok(doc.includes('📲 ऐप लगाओ'));
  assert.ok(doc.includes('Install app'));
  assert.ok(doc.includes('Add to Home screen'));
  // The button is browser-decided; absence is not a failure.
  assert.ok(doc.includes('यह बटन हर फ़ोन पर नहीं दिखता'));
});

test('iOS Safari steps: share sheet, no install button expected, storage caution', () => {
  assert.ok(doc.includes('iPhone — Safari'));
  assert.ok(doc.includes('Share'));
  assert.ok(doc.includes('Add to Home Screen'));
  assert.ok(doc.includes('iPhone पर **📲 ऐप लगाओ** बटन नहीं आएगा'));
  // Home-screen vs Safari storage can differ; backup export advised.
  assert.ok(doc.includes('अलग-अलग जगह रख सकते'));
  assert.ok(doc.includes('⬇ JSON निकालो'));
});

test('airplane-mode test: PASS/FAIL/UNTESTED, Wi-Fi checked separately', () => {
  assert.ok(doc.includes('हवाई-जहाज़ मोड जाँच'));
  assert.ok(doc.includes('PASS / FAIL / UNTESTED'));
  assert.ok(doc.includes('Wi-Fi भी'));
  assert.ok(doc.includes('झूठा PASS'));
  assert.ok(doc.includes('सेव हो गया'));
  assert.ok(doc.includes('verify.html'));
});

test('storage note: shell under ~1 MB, IndexedDB, clear-data risk, export backup', () => {
  assert.ok(doc.includes('जगह (storage)'));
  assert.ok(doc.includes('लगभग 1 MB से'));
  assert.ok(doc.includes('IndexedDB'));
  assert.ok(doc.includes('docs/PERF-GATE.md'));
  assert.ok(doc.includes('site data साफ़ करने से cache और save'));
  assert.ok(doc.includes('वही असली backup है'));
});

test('troubleshooting covers the common stuck points', () => {
  assert.ok(doc.includes('अटक जाओ तो (troubleshooting)'));
  for (const row of [
    'बटन नहीं दिखा (Android)',
    'iPhone पर install बटन नहीं आया',
    'हवाई-जहाज़ मोड में खेलुमा नहीं खुला',
    'मेरा गेम नहीं मिला',
    'Save किया गेम ग़ायब हो गया',
    'पुराना version ही दिख रहा है',
    'दूसरे फ़ोन पर ऑफ़लाइन नहीं खुला',
  ]) {
    assert.ok(doc.includes(row), `missing troubleshooting row: ${row}`);
  }
});

test('doc links companion guides instead of duplicating them', () => {
  for (const ref of [
    'docs/CREATOR-GUIDE.md',
    'docs/OFFLINE-CLASSROOM-GUIDE.md',
    'docs/PHONE-CHECK-HINDI.md',
  ]) {
    assert.ok(doc.includes(ref), `missing reference ${ref}`);
  }
});

test('wiring: help link in index.html, README docs index, sw precache', () => {
  const html = read('../index.html');
  const helpBlock = html.slice(html.indexOf('id="help-details"'),
    html.indexOf('</details>', html.indexOf('id="help-details"')));
  assert.ok(helpBlock.includes('href="docs/OFFLINE-INSTALL-HINDI.md"'),
    'help overlay links the offline install guide');
  assert.ok(read('../README.md').includes('docs/OFFLINE-INSTALL-HINDI.md'),
    'README docs index lists the guide');
  const sw = read('../sw.js');
  assert.ok(sw.includes("'./docs/OFFLINE-INSTALL-HINDI.md'"),
    'guide precached so it opens offline');
  const version = Number(sw.match(/CACHE_VERSION\s*=\s*'v(\d+)'/)[1]);
  assert.ok(version >= 19, `cache version v${version} (bumped for Task 154)`);
});

test('no fake claims: no guarantee, no counts above zero', () => {
  assert.ok(!/guarantee/i.test(doc));
  for (const match of doc.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of doc.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
  assert.ok(!/(tumhe|aapko|तुम्हें|आपको) (paise|पैसे) (milenge|मिलेंगे)/i.test(doc));
});
