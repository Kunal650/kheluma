// Wave 32 Task 223 tests: pilot phone checklist ek-page Hindi
// printable HTML (pilot-phone-checklist.html) —
// docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md ki das jaanchon ka kagaz
// wala roop. Static contract: file exists, zero external
// URL/requests (inline CSS/JS only), Hindi tick-box table das
// jaanchon ke saath (install, offline/airplane, QR scan do-phone,
// touch paint, pinch, share, export download, screen-reader,
// speaker, badi map validate), har jaanch par PASS/FAIL/UNTESTED
// gola karne ki jagah + note column, natija likhne ke niyam, sach
// board gate 0/10 chhota, koi fake contact/price/claim nahi, print
// CSS A4 ek page, SW precache entry, footer mein asal print
// UNTESTED sach. Asli phone jaanch aur asli print phone/printer ka
// kaam hai; ye tests wahi pin karte hain jo Node imaandari se check
// kar sakta hai — page padhne se koi jaanch PASS nahi hoti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-phone-checklist.html');
const DEVANAGARI = /[\u0900-\u097F]/;

test('pilot-phone-checklist.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('pilot-phone-checklist.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    html.includes('Pilot दिन फ़ोन जाँच सूची'),
    'pilot phone checklist headline present'
  );
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
  assert.ok(html.includes('kunal650.github.io/kheluma'), 'asal pata');
  assert.ok(
    html.includes('docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md'),
    'source doc named in page comment'
  );
});

test('zero external requests: koi external URL hi nahi, inline CSS/JS only', () => {
  assert.doesNotMatch(html, /https?:\/\//i, 'no external URL anywhere');
  assert.doesNotMatch(html, /\b(?:src|href)\s*=/i, 'no src/href attributes');
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /@import\b|url\s*\(/i, 'no CSS imports/fetches');
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
  assert.match(html, /<style>/, 'inline CSS present');
  assert.match(html, /<script>/, 'inline JS present');
});

test('das jaanchen tick-box ke saath, sahi kram mein', () => {
  const checks = [
    '1</td>',
    '<strong>Install</strong>',
    '2</td>',
    '<strong>Offline / हवाई-जहाज़ मोड</strong>',
    '3</td>',
    '<strong>QR scan (दो फ़ोन)</strong>',
    '4</td>',
    '<strong>Touch paint</strong>',
    '5</td>',
    '<strong>Pinch zoom</strong>',
    '6</td>',
    '<strong>Share link</strong>',
    '7</td>',
    '<strong>Export download</strong>',
    '8</td>',
    '<strong>Screen-reader</strong>',
    '9</td>',
    '<strong>Speaker आवाज़</strong>',
    '10</td>',
    '<strong>बड़ी map validate</strong>',
  ];
  let pos = -1;
  for (const s of checks) {
    const i = html.indexOf(s);
    assert.ok(i > pos, `jaanch kram mein: ${s}`);
    pos = i;
  }
  // Har jaanch par ek tick-box: kul 10.
  const ticks = (html.match(/☐/g) || []).length;
  assert.equal(ticks, 10, `tick-boxes exactly 10 (${ticks})`);
  // Har jaanch par PASS tab ki paribhasha.
  const passTabs = (html.match(/PASS तब:/g) || []).length;
  assert.equal(passTabs, 10, `PASS tab paribhasha har jaanch par (${passTabs})`);
});

test('har jaanch par PASS / FAIL / UNTESTED gola + note column', () => {
  const results = (html.match(/PASS \/ FAIL \/ UNTESTED/g) || []).length;
  // Headline + niyam heading ke alawa table ki 10 panktioan mein.
  assert.ok(results >= 10, `result gola har pankti mein (${results})`);
  const rows = (html.match(/<td class="result">PASS \/ FAIL \/ UNTESTED<\/td>/g) || []).length;
  assert.equal(rows, 10, `result cell exactly 10 (${rows})`);
  const notes = (html.match(/<td class="note"><\/td>/g) || []).length;
  assert.equal(notes, 10, `note cell exactly 10 (${notes})`);
  assert.ok(html.includes('नतीजा (गोला करो)'), 'result column heading');
  assert.ok(html.includes('समय / नोट (FAIL की वजह)'), 'note column heading');
});

test('jaanchon ki asal baatein doc se: kya karna, kab UNTESTED', () => {
  for (const s of [
    '📲 ऐप लगाओ',
    'होम स्क्रीन आइकन से खोलो',
    'Prompt ही न आए तो UNTESTED',
    'हवाई-जहाज़ मोड चालू करके reload',
    'बिना internet खुले, सेव किया',
    'बाद में हवाई-जहाज़ मोड बंद करना मत भूलो',
    '🔍 QR बड़ा करो',
    'दूसरा फ़ोन न हो तो UNTESTED',
    'उँगली घसीटकर (drag)',
    'लाइन बिना gap के',
    'सिर्फ़ mouse/computer = UNTESTED',
    'दो उँगली फैलाकर बड़ा',
    'तीसरी उँगली tile न रंगे',
    'दूसरे फ़ोन या दूसरे browser में खोलकर खेलो',
    'बनाकर खोला ही न हो तो UNTESTED',
    'HTML export download करो',
    'फ़ाइल खोलकर देखी न हो तो UNTESTED',
    'TalkBack / VoiceOver चालू करो',
    'Creator को ज़बरदस्ती मत चलवाओ',
    'headphone हटाकर, silent mode',
    'आधे volume पर भी सुनाई दें',
    'आकार बड़ा (48×16) चुनो',
    '🔍 जाँचो (Validate)',
    'गेम में कमी निकलना इस जाँच का FAIL नहीं है',
    'सिर्फ़ छोटी map = UNTESTED',
  ]) {
    assert.ok(html.includes(s), `jaanch text: ${s}`);
  }
});

test('natija likhne ke niyam: PASS/FAIL/UNTESTED matlab, code naam, kab kis phone par', () => {
  for (const s of [
    'नतीजा कैसे लिखना है — उसी दिन, याद से नहीं',
    '<strong>PASS</strong> = “PASS तब” वाली बात सच में हुई, उसी फ़ोन पर,',
    '<strong>FAIL</strong> = कोशिश की और नहीं हुआ — वजह एक line में',
    'FAIL छुपाना नहीं है',
    '<strong>UNTESTED</strong> = किया ही नहीं,',
    'टिक मत करो,',
    'PASS मत लिखो',
    'एक फ़ोन का PASS दूसरे फ़ोन का PASS नहीं बनता; हर फ़ोन',
    'Notes में सिर्फ़ code नाम (Creator 1, 2…) — असली',
    'नाम/नंबर/फ़ोटो कहीं नहीं',
    'Session से पहले अपने/backup फ़ोन पर: install, offline,',
    'ज़बरदस्ती हर',
    'जाँच हर creator से मत करवाओ',
    'दिन के आख़िर में दसों पंक्तियाँ भरो — कुछ नहीं छुपाया',
  ]) {
    assert.ok(html.includes(s), `niyam text: ${s}`);
  }
});

test('sach board chhota: users 0, revenue ₹0, pilot gate 0/10, no play-and-earn', () => {
  assert.ok(
    html.includes('सच board: users 0 · revenue ₹0 · cost ₹0 ·'),
    'exact sach board line'
  );
  assert.ok(html.includes('pilot gate 0/10'), 'pilot gate 0/10 stated');
  assert.ok(
    html.includes('अभी कोई pilot session पूरा नहीं हुआ'),
    'no pilot session completed yet, honestly stated'
  );
  assert.ok(
    html.includes('असली फ़ोन पर\n    हर जाँच अभी <strong>UNTESTED</strong> है'),
    'real phone checks UNTESTED'
  );
  assert.ok(
    html.includes('computer\n    पर test चल जाने या simulation से कोई जाँच PASS नहीं होती'),
    'test/simulation se PASS nahi'
  );
  assert.ok(
    html.includes('यह सूची\n    भरने से pilot gate नहीं बढ़ता'),
    'phone jaanch se gate nahi badhta'
  );
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(html.includes('कमाई का कोई\n    वादा नहीं'), 'no income promise');
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(html, /users [1-9]/i);
  assert.doesNotMatch(html, /₹[1-9]/);
  assert.doesNotMatch(html, /guarantee/i);
});

test('koi fake contact/price/claim nahi: no email, no phone number, no price', () => {
  assert.doesNotMatch(
    html,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    'no email address printed (none confirmed)'
  );
  assert.doesNotMatch(
    html,
    /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    'no Indian mobile number printed (none confirmed)'
  );
  assert.match(html, /koi fake naam ya sampark yahan nahi\s+likha/);
  assert.match(html, /koi price nahi/);
  // Koi daam wala daava nahi: ₹ sirf sach board ke ₹0 mein hai.
  const rupees = (html.match(/₹/g) || []).length;
  assert.equal(rupees, 2, `rupee sign only in sach board zeros (${rupees})`);
});

test('print-friendly A4 one page + footer mein asal print UNTESTED sach', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /break-inside:\s*avoid/, 'sheet stays one page');
  assert.match(html, /id="print-btn"/);
  assert.match(html, /window\.print\(\)/);
  assert.ok(html.includes('Save as PDF'), 'PDF-ready note present');
  assert.ok(
    html.includes('असली print अभी <strong>UNTESTED</strong> है'),
    'real print UNTESTED stated in footer'
  );
  assert.ok(
    html.includes('सब एक ही A4 page पर आया है या नहीं'),
    'first-print check asked for, honestly'
  );
});

test('precache: phone checklist page sw.js mein (version coordinator ka)', () => {
  const sw = read('sw.js');
  assert.ok(
    sw.includes("'./pilot-phone-checklist.html'"),
    'page precached for offline pilot day'
  );
});
