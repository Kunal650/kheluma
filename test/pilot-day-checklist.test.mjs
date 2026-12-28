// Wave 24 Task 183 tests: pilot din checklist ek-page Hindi
// printable HTML (pilot-day-checklist.html). Static contract: file
// exists, zero external URL/requests (inline CSS/JS only), Hindi
// tick-box checklist session se pehle / shuru / beech / baad
// (docs/PILOT-SESSION-DAY-HINDI.md + docs/PILOT-RUNBOOK.md wala
// 30-minute kram), consent + recording consent alag, guardian/tutor
// safeguarding, phone-check, score sheet yaad, offline backup plan,
// sach board 0/10 chhota, koi fake contact/claim nahi, print CSS
// A4 ek page, footer mein asal print UNTESTED sach. Asli print
// printer ka kaam hai; ye tests wahi pin karte hain jo Node
// imaandari se check kar sakta hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-day-checklist.html');
const DEVANAGARI = /[\u0900-\u097F]/;

test('pilot-day-checklist.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('pilot-day-checklist.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    html.includes('Pilot दिन checklist'),
    'pilot day checklist headline present'
  );
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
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

test('chaar hisse tick-box ke saath: pehle / shuru / beech / baad, kul samay 30 minute', () => {
  for (const s of [
    'कुल समय 30 मिनट',
    '1) Session से पहले',
    '2) शुरू (मिनट 0–8)',
    '3) बीच (मिनट 8–27)',
    '4) बाद (मिनट 27–30 + उसी दिन)',
    'Handout +',
    'pen + timer तैयार',
    'kunal650.github.io/kheluma',
    'load time नोट किया',
    'Offline cache के लिए पेज online खुला',
    'backup device चार्ज, charger पास',
    'कौन लिखेगा, कौन मदद देगा',
    'हर मदद (assist) लिखनी है',
  ]) {
    assert.ok(html.includes(s), `checklist text: ${s}`);
  }
  // Tick-box bharpoor hain: pehle 7 + shuru 6 + beech 6 + baad 7
  // + backup 3 = 29.
  const ticks = (html.match(/☐/g) || []).length;
  assert.ok(ticks >= 28, `tick-boxes present (${ticks})`);
});

test('consent yaad + safeguarding: guardian/tutor, recording consent alag', () => {
  for (const s of [
    'Consent script पढ़ लिया',
    'Consent</strong> script ज़ोर से',
    'Minor सिर्फ़',
    'guardian/tutor',
    'consent उन्हीं से — guardian न हो तो minor शुरू नहीं',
    'Recording consent अलग',
    'screen/आवाज़/चेहरा अलग-अलग',
    'चुप्पी हाँ नहीं, मना पर भी session होगा',
    'कोई DM/private message नहीं, कोई payment नहीं माँगा',
    'Recording हो तो delete तारीख़ लिखी',
    'बिना इजाज़त share नहीं',
  ]) {
    assert.ok(html.includes(s), `consent/safeguarding text: ${s}`);
  }
});

test('phone-check, beech ka kram aur score sheet yaad', () => {
  for (const s of [
    'Phone-check',
    'creator ने <em>अपने</em> फ़ोन पर link खोला',
    'load time + Wi-Fi/data नोट',
    '▶ खेलो चला, touch button',
    'Edit में tile सही जगह लगा',
    'Explore (5–8 मिनट)',
    'शुरुआत → सिक्के → कूद → चाबी → दरवाज़ा → झंडा',
    'मिनट ~15 पर एक बार समय याद दिलाया',
    'Share link बना / publish (22–25 मिनट)',
    'कुल मिनट + बिना मदद हाँ/ना नोट',
    'Link दूसरे फ़ोन/browser में खुला',
    'internet बंद करके offline reload जाँचा',
    'Runbook के 7 सवाल पूछे',
    'score sheet',
    'हर creator के लिए एक',
    'Score sheet उसी दिन पूरी भरी',
    'zero/टूट-फूट समेत, कुछ नहीं छुपाया',
    'Notes में सिर्फ़ code नाम; personal',
  ]) {
    assert.ok(html.includes(s), `phone-check/score-sheet text: ${s}`);
  }
});

test('backup plan offline: net, load fail, battery/bug', () => {
  for (const s of [
    'Backup plan — net/फ़ोन fail हो तो (offline)',
    'Net चला जाए:',
    'खुले/cached',
    'offline reload आज़माओ — वही offline check है',
    'publish न हुआ तो मत लिखो',
    'Creator के फ़ोन पर load न हो:',
    'एक reload, फिर दूसरा device',
    'अपने',
    'फ़ोन पर load नहीं हुआ; यही असली नतीजा है',
    'Battery/bug:',
    'bug पर creator को दोष नहीं',
    'timing दोबारा सिर्फ़ creator की रज़ामंदी से',
  ]) {
    assert.ok(html.includes(s), `backup text: ${s}`);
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
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(html.includes('कमाई का कोई वादा नहीं'), 'no income promise');
  assert.ok(html.includes('असली फ़ोन अभी UNTESTED है'), 'real phone UNTESTED');
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(html, /users [1-9]/i);
  assert.doesNotMatch(html, /₹[1-9]/);
});

test('koi fake contact/claim nahi: no email, no phone number', () => {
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
  assert.match(html, /koi fake naam ya sampark\s+yahan nahi likha/);
  assert.ok(
    html.includes('असली नाम/नंबर कहीं नहीं'),
    'code names only, no personal data'
  );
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
