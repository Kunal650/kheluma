// Wave 22 Task 174: YouTube upload pack DRAFT for the demo video
// (docs/DEMO-VIDEO-UPLOAD-PACK.md). Run:
//   node --test test/demo-upload-pack.test.js
//
// The pack is paper only: nothing has been uploaded, there is no
// YouTube link, and no views/users/downloads may be claimed. These
// tests pin the honest framing (users 0, revenue ₹0, pilot, not
// play-and-earn, animated render + AI voice, real phone untested),
// the copy-paste blocks (titles within YouTube's 100-char limit,
// description within 5000, tags within 500), the URL whitelist
// (only the real maker/source links may appear), the captions
// steps, and the pre-publish checklist (Kunal pass gate first,
// VO listening check still owed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const packUrl = new URL('../docs/DEMO-VIDEO-UPLOAD-PACK.md', import.meta.url);
const srtUrl = new URL('../docs/assets/kheluma-demo-hindi.srt', import.meta.url);
const thumbUrl = new URL('../docs/assets/demo-thumbnail.png', import.meta.url);

const MAKER_LINK = 'https://kunal650.github.io/kheluma/';
const SOURCE_LINK = 'https://github.com/Kunal650/kheluma';
const ALLOWED_URLS = new Set([MAKER_LINK, SOURCE_LINK]);

const pack = readFileSync(packUrl, 'utf8');

// Fenced ```text blocks in document order: description, tags,
// pinned comment. Headings are asserted separately so a reordered
// pack fails loudly instead of silently testing the wrong block.
const blocks = [...pack.matchAll(/```text\n([\s\S]*?)\n```/g)].map((m) => m[1]);
const [description, tagsBlock, pinned] = blocks;

test('pack exists, referenced assets exist, draft-only framing', () => {
  assert.ok(existsSync(packUrl), 'docs/DEMO-VIDEO-UPLOAD-PACK.md missing');
  assert.ok(existsSync(srtUrl), 'docs/assets/kheluma-demo-hindi.srt missing');
  assert.ok(existsSync(thumbUrl), 'docs/assets/demo-thumbnail.png missing');
  assert.ok(pack.includes('DRAFT ONLY'));
  assert.ok(pack.includes('upload bilkul nahi hua'));
  assert.ok(pack.includes('Kheluma: make 2D games in your browser'));
  assert.ok(pack.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(pack.includes('Users 0'));
  assert.ok(pack.includes('Revenue ₹0'));
  // Real file facts, matching docs/DEMO-VIDEO.md.
  assert.ok(pack.includes('kheluma-demo-hindi.mp4'));
  assert.ok(pack.includes('68.6'));
  assert.ok(pack.includes('docs/assets/kheluma-demo-hindi.srt'));
  assert.ok(pack.includes('docs/assets/demo-thumbnail.png'));
  assert.ok(pack.includes('1280×720'));
});

test('no fake links: only the real maker/source URLs, no YouTube link', () => {
  const urls = pack.match(/https?:\/\/[^\s)`\]]+/g) ?? [];
  assert.ok(urls.length > 0, 'pack carries the real links');
  for (const url of urls) {
    assert.ok(ALLOWED_URLS.has(url), `unwhitelisted URL in pack: ${url}`);
  }
  assert.ok(urls.includes(MAKER_LINK), 'maker link present');
  assert.ok(urls.includes(SOURCE_LINK), 'source link present');
  // Nothing uploaded => no watch/short/channel link may be invented.
  assert.ok(!/youtube\.com\/(watch|shorts|channel|@)/i.test(pack));
  assert.ok(!/youtu\.be/i.test(pack));
});

test('no fake numbers: users/revenue/views/downloads never above zero', () => {
  for (const m of pack.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(m[1].replaceAll(',', ''), '0', `fake user count: ${m[0]}`);
  }
  for (const m of pack.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(m[1].replaceAll(',', ''), '0', `fake revenue: ${m[0]}`);
  }
  // Views/downloads/subscribers may only be mentioned as "no claim",
  // never with a count attached.
  assert.ok(!/[0-9][0-9,]*\s*(views|downloads|subscribers)/i.test(pack),
    'no counted views/downloads/subscribers claim');
  assert.ok(!/(views|downloads|subscribers)\s*[:\-]?\s*[0-9]/i.test(pack),
    'no views/downloads/subscribers figure');
  assert.ok(!/guarantee/i.test(pack));
  assert.ok(!/viral hoga|paise kamao/i.test(pack.replace(/bilkul nahi[^\n]*/g, '')),
    'no viral/earning promise outside the banned-words note');
});

test('title options: Hindi, within 100 chars, no clickbait claims', () => {
  const section = pack.split('## 1. Title options')[1].split('## 2.')[0];
  const titles = [...section.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim());
  assert.ok(titles.length >= 3, `at least 3 title options, got ${titles.length}`);
  for (const title of titles) {
    assert.match(title, /[\u0900-\u097F]/, `Hindi (Devanagari) title: ${title}`);
    assert.ok([...title].length <= 100,
      `title within YouTube 100-char limit (${[...title].length}): ${title}`);
    assert.ok(!/(पैसे|कमाई|इनाम|प्राइज़|prize|viral|best|3D|multiplayer|android|steam)/i
      .test(title), `no fake claim in title: ${title}`);
  }
});

test('description block: honest, complete, within YouTube limits', () => {
  assert.ok(description, 'description ```text block present');
  assert.ok([...description].length <= 5000,
    `description within 5000 chars (${[...description].length})`);
  assert.ok(description.includes(MAKER_LINK), 'maker link in description');
  assert.ok(description.includes(SOURCE_LINK), 'source link in description');
  // Sach: pilot, zero users, zero earning, not play-and-earn.
  assert.ok(description.includes('शुरुआती पायलट'));
  assert.ok(description.includes('यूज़र शून्य हैं'));
  assert.ok(description.includes('कमाई शून्य है'));
  assert.ok(description.includes('प्ले-एंड-अर्न बिल्कुल नहीं'));
  // Open source + limits + what the video actually is.
  assert.ok(description.includes('ओपन सोर्स'));
  assert.ok(description.includes('MIT'));
  assert.ok(description.includes('असली फ़ोन पर जाँच'));
  assert.ok(description.includes('एनिमेटेड रेंडर है, स्क्रीन रिकॉर्डिंग नहीं'));
  assert.ok(description.includes('आवाज़ AI टेक्स्ट-टू-स्पीच है'));
  assert.ok(description.includes('Kheluma: make 2D games in your browser'));
  assert.ok(description.includes('users 0, revenue ₹0'));
  // At most 3 hashtags, and no earning promise.
  const hashtags = description.match(/#\S+/g) ?? [];
  assert.ok(hashtags.length >= 1 && hashtags.length <= 3,
    `1-3 hashtags, got ${hashtags.length}`);
  assert.ok(!/(पैसे कमाओ|कमाई होगी|इनाम मिलेगा)/.test(description));
});

test('tags block: within 500 chars, on-topic, no misleading tags', () => {
  assert.ok(tagsBlock, 'tags ```text block present');
  assert.ok(tagsBlock.length <= 500,
    `tags within YouTube 500-char limit (${tagsBlock.length})`);
  const tags = tagsBlock.split(',').map((t) => t.trim()).filter(Boolean);
  assert.ok(tags.length >= 8, `a real tag list, got ${tags.length}`);
  assert.ok(tags.some((t) => t.toLowerCase() === 'kheluma'));
  assert.ok(tags.some((t) => /[\u0900-\u097F]/.test(t)), 'Hindi tag present');
  for (const tag of tags) {
    assert.ok(!/(paise|earning|roblox|minecraft|scratch|3d|multiplayer|android)/i
      .test(tag), `misleading tag: ${tag}`);
  }
});

test('pinned comment draft: sach, link, no personal-info ask', () => {
  assert.ok(pinned, 'pinned comment ```text block present');
  assert.ok(pinned.includes(MAKER_LINK));
  assert.ok(pinned.includes('शुरुआती पायलट'));
  assert.ok(pinned.includes('यूज़र शून्य'));
  assert.ok(pinned.includes('प्ले-एंड-अर्न बिल्कुल नहीं'));
  assert.ok(pinned.includes('निजी जानकारी'));
  assert.ok(pinned.includes('मत लिखो'));
  // Draft only: it goes up after publish, not before.
  assert.ok(pack.includes('publish hone ke **baad**'));
});

test('AI disclosure: TTS voice + animated render, answer Yes', () => {
  assert.ok(pack.includes('Kokoro'));
  assert.ok(pack.includes('hm_omega'));
  assert.ok(pack.includes('screen recording nahi'));
  assert.ok(/disclosure[\s\S]{0,200}"Yes"/.test(pack),
    'disclosure question answered Yes');
  assert.ok(pack.includes('real-phone test UNTESTED'));
  assert.ok(pack.includes('play-and-earn bilkul nahi'));
  // Settings that ride along with the upload.
  assert.ok(pack.includes('Education'));
  assert.ok(pack.includes('Private ya Unlisted'));
});

test('captions steps: Hindi SRT, with timing, preview, publish', () => {
  const section = pack.split('## 6. Captions')[1].split('## 7.')[0];
  assert.ok(section.includes('Subtitles'));
  assert.ok(section.includes('Hindi'));
  assert.ok(section.includes('Upload'));
  assert.ok(section.includes('With timing'));
  assert.ok(section.includes('docs/assets/kheluma-demo-hindi.srt'));
  assert.ok(section.includes('14 cues'));
  assert.ok(/preview/i.test(section), 'preview check before publish');
  assert.ok(section.includes('Publish'));
  assert.ok(section.includes('Auto-captions par bharosa nahi'));
  // Stale-SRT rule if the video is ever re-rendered.
  assert.ok(section.includes('dobara naapo'));
});

test('checklist: Kunal pass gate first, VO listening check owed', () => {
  const section = pack.split('## 7. Publish se pehle')[1];
  const items = [...section.matchAll(/^- \[ \] /gm)];
  assert.ok(items.length >= 10, `a real checklist, got ${items.length} items`);
  const passAt = section.indexOf('Kunal pass gate');
  const voAt = section.indexOf('VO kaan-jaanch');
  assert.ok(passAt >= 0, 'Kunal pass gate in checklist');
  assert.ok(voAt > passAt, 'pass gate listed before VO check');
  assert.ok(section.includes('Bina pass ke upload/Public bilkul nahi'));
  // The listening check is still owed, with the risky words named.
  assert.ok(section.includes('abhi **baaki** hai'));
  for (const word of ['खेलुमा', 'रीमिक्स', 'प्ले-एंड-अर्न']) {
    assert.ok(section.includes(word), `pronunciation check names ${word}`);
  }
  assert.ok(section.includes('AI disclosure "Yes"'));
  assert.ok(section.includes('pinned comment'));
  // No link gets written anywhere until a public link exists.
  assert.ok(section.includes('link hai hi nahi'));
});
