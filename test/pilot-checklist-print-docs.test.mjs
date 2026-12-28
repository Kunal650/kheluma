// Wave 33 Task 228 tests: pilot checklist print-test docs —
// docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md (Wave 32 ke
// pilot-phone-checklist.html A4 Hindi print page ki asal print
// jaanch ki taiyaari) + page ke print CSS ka guard. Static
// contract: doc ke zaroori hisse (A4/A5, B&W, Hindi font,
// kinare/margin, tick-box size, scan/read distance, PASS/FAIL
// mapdand, pilot din se pehle ki jaanch, asal print UNTESTED sach)
// aur page ka print CSS (page size/margin, print media, tick-box
// min size, fixed table overflow guard, B&W-safe rang, zero
// external) pin hote hain, aur doc ke number CSS se milte hain.
// Asli print printer ka kaam hai; ye tests wahi pin karte hain jo
// Node imaandari se check kar sakta hai — doc/CSS padhne se print
// PASS nahi hota, natija table abhi poori UNTESTED hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-phone-checklist.html');
const doc = read('docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md');
const DEVANAGARI = /[\u0900-\u097F]/;

// Print CSS block: '@media print' se </style> tak.
const printCss = html.slice(html.indexOf('@media print'), html.indexOf('</style>'));

test('doc exists, Hindi, Wave 33 Task 228, page ka naam saaf', () => {
  assert.ok(existsSync(new URL('docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md', root)));
  assert.match(doc, DEVANAGARI);
  assert.ok(doc.includes('Wave 33, Task 228'), 'wave/task named');
  assert.ok(doc.includes('pilot-phone-checklist.html'), 'page named');
  assert.ok(
    doc.includes('docs/PILOT-INVITE-PRINT-TEST-HINDI.md'),
    'invite print doc alag, cross-reference'
  );
  assert.ok(
    html.includes('docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md'),
    'page comment mein print-test doc named'
  );
});

test('asal print UNTESTED sach: koi PASS claim nahi, natija table poori UNTESTED', () => {
  for (const s of [
    'सच वाली बात — UNTESTED',
    'असली\n> print अभी तक नहीं हुआ है',
    'छपे काग़ज़ पर नापे **नहीं** गए',
    'इस test को PASS मत लिखो',
    'असली print: **UNTESTED**',
    'Screen पर print preview देख लेना\nprint PASS **नहीं** है',
    'UNTESTED को PASS मत बनाओ',
  ]) {
    assert.ok(doc.includes(s), `untested sach: ${s}`);
  }
  // Natija table ki har data pankti UNTESTED hai, ek bhi PASS/FAIL nahi.
  const rows = doc.split('\n').filter((l) => l.startsWith('| Checklist') || l.startsWith('| PDF') || l.startsWith('| दूसरा printer'));
  assert.equal(rows.length, 8, `natija panktiyaan 8 (${rows.length})`);
  for (const r of rows) {
    assert.ok(r.includes('| UNTESTED |'), `pankti UNTESTED: ${r.slice(0, 40)}`);
  }
  assert.ok(
    html.includes('असली print अभी <strong>UNTESTED</strong> है'),
    'page footer mein bhi asal print UNTESTED'
  );
});

test('sach board: users 0, revenue ₹0, cost ₹0, gate 0/10, no play-and-earn, no fake contact', () => {
  for (const s of [
    'users 0, revenue ₹0, cost ₹0, pilot\n> gate 0/10',
    'play-and-earn बिल्कुल नहीं है',
    'Checklist छपने या भरने से pilot\n  gate नहीं बढ़ता',
    'कोई फ़ोन जाँच PASS नहीं होती',
    'कोई email/phone नहीं छपा है',
    'payment, OTP या personal जानकारी माँगे तो वह खेलुमा नहीं',
  ]) {
    assert.ok(doc.includes(s), `sach board: ${s}`);
  }
  assert.doesNotMatch(doc, /users [1-9]/i);
  assert.doesNotMatch(doc, /₹[1-9]/, 'koi daam/rakam nahi, sirf ₹0');
  assert.doesNotMatch(
    doc,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    'no email address (none confirmed)'
  );
  assert.doesNotMatch(
    doc,
    /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    'no Indian mobile number (none confirmed)'
  );
  assert.doesNotMatch(doc, /guarantee/i);
});

test('A4/A5: A4 tay, A5 layout nahi, shrink hisaab aur alag jaanch', () => {
  for (const s of [
    'काग़ज़ का size — A4 ही तय है, A5 तय नहीं है',
    '@page { size: A4; margin: 8mm; }',
    'A4 (210 × 297 mm)',
    '**A5 के लिए कोई अलग layout नहीं बना है।**',
    'A4 वाला PASS\n  A5 पर लागू नहीं होगा',
    '~71% छोटा',
    '9pt से घटकर ~6.3pt',
    'tick-box 16pt से\n  घटकर ~11.3pt',
    'नोट column 28mm से घटकर ~19.7mm',
    'यह\n  हिसाब है, नापा हुआ नतीजा नहीं',
  ]) {
    assert.ok(doc.includes(s), `A4/A5: ${s}`);
  }
});

test('kinare/margin/overflow: 8mm, scale 100%, ek page, column chaudaai', () => {
  for (const s of [
    'scale **100%** रखो',
    '"Fit to page" / "Shrink\n  to fit" **बंद** रखो',
    'shrink करके एक page मत बनाओ — वह FAIL है',
    'headers/footers बंद',
    'छपने वाली जगह\n  194 × 281 mm',
    'लगभग **8mm**',
    'non-printable area',
    'पूरी sheet **एक ही A4 page** पर आनी चाहिए',
    'toolbar ("Print karo" button वाली पट्टी) काग़ज़ पर\n  **नहीं** आनी चाहिए',
    'नंबर/tick column **15mm**',
    'नतीजा column **29mm**',
    'नोट column **28mm**',
    'कोई column border के बाहर न निकला\n  हो',
  ]) {
    assert.ok(doc.includes(s), `margin/overflow: ${s}`);
  }
});

test('B&W: mukhya jaanch, box alag pehchan, background bharosa nahi', () => {
  for (const s of [
    'काले-सफ़ेद (B&W) print ही मुख्य जाँच है',
    'काला-सफ़ेद (grayscale/black & white) print करके देखो',
    'दोनों box — नियम वाला box और सच board वाला dashed box — B&W\n  में भी **अलग-अलग पहचाने** जाने चाहिए',
    'print-color-adjust',
    '"Background graphics" setting बंद',
    'banding',
    'रंगीन PASS से\n  B&W PASS नहीं बनता',
  ]) {
    assert.ok(doc.includes(s), `B&W: ${s}`);
  }
});

test('Hindi font: stack, matra/nukta, tofu, sabse chhota text', () => {
  for (const s of [
    'कोई font embed नहीं है',
    'system-ui, "Noto Sans Devanagari", "Segoe UI", sans-serif',
    'टूटे अक्षर, खाली चौकोर\n  (□ tofu box)',
    'tick-box वाला ☐ जान-बूझकर है (हर पंक्ति में एक, कुल 10)',
    '"हवाई-जहाज़"',
    '"उँगली घसीटकर"',
    'नुक़्ता वाले अक्षर जाँचो: "फ़ोन", "ग़लती", "ज़रूरत"',
    'footer (8pt)',
    'table का text (9pt)',
    'किसी दूसरे\n  व्यक्ति से पढ़वाकर देखो',
  ]) {
    assert.ok(doc.includes(s), `Hindi font: ${s}`);
  }
});

test('tick-box size + pen trial: 16pt, kam se kam ~4mm, gola, note, TEST sheet', () => {
  for (const s of [
    'Tick-box और pen से लिखने की जगह',
    'कुल **10**, print\n  में **16pt** तय है',
    'tick-box का चौकोर\n  **कम से कम ~4mm** चौड़ा/ऊँचा होना चाहिए',
    'Pen से हर tick-box में tick करके देखो',
    'नतीजा column में "PASS / FAIL / UNTESTED" दो line में छपेगा',
    'गोला सिर्फ़ उसी शब्द के चारों\n  ओर आए',
    'नोट column **28mm** चौड़ा है',
    'लंबी वजह sheet के पीछे लिखो और पंक्ति का\n  नंबर साथ लिखो',
    'सिर्फ़ code नाम\n  (Creator 1, 2…) — असली नाम/नंबर/फ़ोटो कहीं नहीं',
    'उस पर ऊपर बड़े अक्षरों में\n  **TEST** लिख दो',
    'उस पर किया tick किसी जाँच का PASS नहीं है',
  ]) {
    assert.ok(doc.includes(s), `tick/pen: ${s}`);
  }
});

test('scan/read distance: QR nahi hai, 35-50cm padhna, pata type test, kam roshni', () => {
  for (const s of [
    'Scan / पढ़ने की दूरी (read distance)',
    'इस page पर **कोई QR नहीं है** — यहाँ scan test नहीं होगा',
    'QR scan जाँच (पंक्ति 3) PASS नहीं होती',
    '`kunal650.github.io/kheluma` पढ़कर फ़ोन में type करके देखो',
    'सामान्य दूरी **~35–50cm**',
    'footer में ही "असली print UNTESTED"\n  वाली सच बात छपी है',
    'कम रोशनी में भी एक बार पढ़कर देखो',
    'तेज़ रोशनी का PASS कम रोशनी\n  का PASS नहीं है',
  ]) {
    assert.ok(doc.includes(s), `read distance: ${s}`);
  }
});

test('pilot din se pehle ki taiyaari + test steps', () => {
  for (const s of [
    'Pilot दिन से पहले क्या जाँचना है',
    'एक test print पहले ही करके रखो',
    'हर फ़ोन के लिए एक sheet + **2–3 ख़ाली extra sheet**',
    'Print का ख़र्च जो भी हो वह\n  नोट करो',
    'वही pen साथ रखो जिससे tick/gola trial किया था',
    '"Save as PDF" वाला PDF भी backup रखो',
    'PDF में font बदल सकता है',
    'असली test steps — Kunal / tutor के लिए (~10 मिनट)',
    'guardian/tutor\nकी मौजूदगी में जाँच करें',
    'पुरानी FAIL पंक्ति मिटाओ मत',
  ]) {
    assert.ok(doc.includes(s), `taiyaari/steps: ${s}`);
  }
});

test('PASS/FAIL mapdand: PASS tabhi jab sab sach, FAIL list, alag pankti niyam', () => {
  for (const s of [
    'Pass / Fail criteria (PASS/FAIL mapdand)',
    '**Checklist print PASS तभी, जब एक ही छपे A4 काग़ज़ पर ये सब सच हों:**',
    '10 tick-box पूरे, हर एक कम से कम ~4mm',
    'नतीजा column में एक शब्द पर साफ़ गोला हो सके',
    '**FAIL (कोई एक भी हो तो):** दूसरा page निकलना',
    'tick-box ~4mm से छोटा छपना या pen tick न\nलगना',
    'scale 100% के अलावा किसी setting पर ही sheet का एक\npage में आना',
    'A5, रंगीन, PDF और दूसरे printer का नतीजा हमेशा अलग पंक्ति में',
    '**UNTESTED** तब लिखो',
  ]) {
    assert.ok(doc.includes(s), `mapdand: ${s}`);
  }
});

test('page print CSS: @page A4 8mm, print media, toolbar chhupa, zero external', () => {
  assert.match(printCss, /@media print/);
  assert.match(printCss, /@page\s*\{\s*size:\s*A4;\s*margin:\s*8mm;\s*\}/);
  assert.match(printCss, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /id="print-btn"/);
  assert.match(html, /window\.print\(\)/);
  // Zero external: koi bahari URL/file/font/image nahi.
  assert.doesNotMatch(html, /https?:\/\//i, 'no external URL anywhere');
  assert.doesNotMatch(html, /\b(?:src|href)\s*=/i, 'no src/href attributes');
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /@import\b|url\s*\(/i, 'no CSS imports/fetches');
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
});

test('page print CSS: tick-box min size 16pt, kul 10 tick', () => {
  const m = printCss.match(/\.tick\s*\{\s*font-size:\s*([\d.]+)pt/);
  assert.ok(m, 'print .tick font-size pt mein pinned');
  assert.ok(Number(m[1]) >= 15, `tick-box print size kam se kam 15pt (${m[1]}pt)`);
  assert.equal(Number(m[1]), 16, 'doc se mila hua 16pt');
  const ticks = (html.match(/☐/g) || []).length;
  assert.equal(ticks, 10, `tick-boxes exactly 10 (${ticks})`);
});

test('page print CSS: overflow guard — fixed table, column width, result wrap, note min-width 0', () => {
  assert.match(printCss, /table\s*\{[^}]*table-layout:\s*fixed/);
  assert.match(printCss, /th:nth-child\(1\)\s*\{\s*width:\s*15mm;\s*\}/);
  assert.match(printCss, /th:nth-child\(3\)\s*\{\s*width:\s*29mm;\s*\}/);
  assert.match(printCss, /th:nth-child\(4\)\s*\{\s*width:\s*28mm;\s*\}/);
  assert.match(printCss, /td\.result\s*\{[^}]*white-space:\s*normal/);
  assert.match(printCss, /td\.note\s*\{\s*min-width:\s*0;\s*\}/);
  assert.match(printCss, /overflow-wrap:\s*break-word/);
  // Sheet par break-inside avoid nahi (clip/khali page risk), pankti/box par hai.
  const sheetRule = printCss.match(/\.sheet\s*\{[^}]*\}/)[0];
  assert.doesNotMatch(sheetRule, /break-inside:\s*avoid/, 'sheet clip-risk guard');
  assert.match(printCss, /\.head, \.box, tr\s*\{\s*break-inside:\s*avoid/);
  assert.match(printCss, /thead\s*\{\s*display:\s*table-header-group;\s*\}/);
});

test('page print CSS: B&W-safe rang aur padhne layak size', () => {
  assert.match(printCss, /\.sheet\s*\{[^}]*border-color:\s*#222/);
  assert.match(printCss, /\.safe, \.honest\s*\{\s*background:\s*#fff;\s*border-color:\s*#555;\s*\}/);
  assert.match(printCss, /th\s*\{\s*background:\s*#fff;\s*color:\s*#000;\s*\}/);
  assert.match(printCss, /\.pass\s*\{\s*color:\s*#000;\s*\}/);
  assert.match(printCss, /th, td\s*\{[^}]*font-size:\s*9pt/);
  assert.match(printCss, /\.small\s*\{\s*font-size:\s*8\.5pt/);
  assert.match(printCss, /\.footer\s*\{\s*font-size:\s*8pt/);
});
