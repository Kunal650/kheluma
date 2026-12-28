// Task 219 tests: pilot din asal phone checklist Hindi doc
// (docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md). Static contract: doc
// exists, Hindi + exact descriptor, sach board gate 0/10, das jaanchen
// (install, offline/airplane, QR scan do-phone, touch paint, pinch,
// share, export download, screen-reader, speaker, badi map validate),
// har jaanch ke PASS/FAIL/UNTESTED matlab, natija likhne ki table,
// UNTESTED sach, koi fake contact/claim nahi. Asli phone jaanch phone
// ka kaam hai; ye tests wahi pin karte hain jo Node imaandari se
// check kar sakta hai — doc padhne se kuch PASS nahi hota.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const doc = read('docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md');
const DEVANAGARI = /[\u0900-\u097F]/;

test('doc exists, Hindi, headline + exact descriptor', () => {
  assert.ok(
    existsSync(new URL('docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md', root))
  );
  assert.match(doc, DEVANAGARI);
  assert.ok(doc.includes('खेलुमा — पायलट दिन फ़ोन जाँच सूची'));
  assert.ok(doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(
    doc.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
  assert.ok(doc.includes('kunal650.github.io/kheluma'), 'asal pata');
});

test('sach board: users 0, revenue ₹0, pilot gate 0/10, no play-and-earn', () => {
  assert.ok(
    doc.includes('सच board: users 0 · revenue ₹0 · cost ₹0 · pilot gate 0/10'),
    'exact sach board line'
  );
  assert.ok(doc.includes('अभी कोई\n> pilot session पूरा नहीं हुआ'));
  assert.ok(doc.includes('play-and-earn बिल्कुल\n> नहीं'));
  assert.ok(doc.includes('कमाई का कोई वादा नहीं'), 'no income promise');
  assert.ok(
    doc.includes('pilot gate नहीं बढ़ता'),
    'phone jaanch se gate nahi badhta'
  );
  assert.doesNotMatch(doc, /users [1-9]/i);
  assert.doesNotMatch(doc, /₹[1-9]/);
  assert.doesNotMatch(doc, /guarantee/i);
});

test('UNTESTED sach: doc/test/simulation se PASS nahi', () => {
  for (const s of [
    'असली फ़ोन पर अभी UNTESTED है',
    'यह सूची पढ़ लेने, computer पर test चल जाने या simulation से कोई जाँच\n> PASS नहीं होती',
    'PASS सिर्फ़ वही जो पायलट दिन असली फ़ोन पर सच में\n> हुआ',
    'जो किया ही न गया वह **UNTESTED** रहेगा',
    'बिना असली फ़ोन पर किए हर चीज़ UNTESTED है',
  ]) {
    assert.ok(doc.includes(s), `UNTESTED sach: ${s}`);
  }
});

test('kab/kis phone par + maujooda docs se sambandh', () => {
  for (const s of [
    'pilot-day-checklist.html',
    'docs/PHONE-CHECK-HINDI.md',
    'docs/OFFLINE-INSTALL-HINDI.md',
    'docs/PILOT-SESSION-DAY-HINDI.md',
    'Session से पहले',
    'Creator के फ़ोन पर',
    'ज़बरदस्ती\n  हर जाँच हर creator से मत करवाओ',
    'सिर्फ़ code नाम (Creator 1, 2…)',
    'असली नाम/नंबर/फ़ोटो\n  कहीं नहीं',
  ]) {
    assert.ok(doc.includes(s), `kab/kis par: ${s}`);
  }
});

test('natija likhna: PASS/FAIL/UNTESTED matlab + das panktio wali table', () => {
  for (const s of [
    '## नतीजा कैसे लिखना है — PASS / FAIL / UNTESTED',
    '| # | जाँच | नतीजा | फ़ोन/browser (code नाम से) | समय/नोट |',
    '**PASS** = नीचे लिखा "PASS तब" सच में हुआ, उसी फ़ोन पर, उसी दिन।',
    '**FAIL** = कोशिश की और नहीं हुआ — वजह एक लाइन में नोट करो',
    'FAIL छुपाना नहीं है',
    '**UNTESTED** = किया ही नहीं, दूसरा फ़ोन नहीं मिला',
    'टिक मत करो, PASS मत लिखो',
    'एक फ़ोन का PASS\n  दूसरे फ़ोन का PASS नहीं बनता',
    'मिसाल वाली पंक्ति असली नतीजा नहीं है',
  ]) {
    assert.ok(doc.includes(s), `natija likhna: ${s}`);
  }
  // Table mein das jaanchen, har ek ke saath teeno natije.
  const rows = doc.match(/^\| \d+ \| .+ \| PASS \/ FAIL \/ UNTESTED \|/gm) || [];
  assert.equal(rows.length, 10, `das table panktiyan (${rows.length})`);
  // Har jaanch section mein teeno haalatein likhi hain.
  assert.equal((doc.match(/\*\*PASS तब:\*\*/g) || []).length, 10);
  assert.equal((doc.match(/\*\*FAIL तब:\*\*/g) || []).length, 10);
  assert.equal((doc.match(/\*\*UNTESTED तब:\*\*/g) || []).length, 10);
});

test('das jaanchen maujood: install se badi map validate tak', () => {
  for (const s of [
    '### 1) Install — होम स्क्रीन पर लगाओ',
    '### 2) Offline / हवाई-जहाज़ मोड — सबसे आख़िर में',
    '### 3) QR scan — दो फ़ोन',
    '### 4) Touch paint — उँगली से रंगो',
    '### 5) Pinch zoom — दो उँगली',
    '### 6) Share link — बनाओ और खोलो',
    '### 7) Export download — फ़ाइल उतारो और खोलो',
    '### 8) Screen-reader — TalkBack / VoiceOver',
    '### 9) Speaker — असली फ़ोन की आवाज़',
    '### 10) बड़ी map validate — बड़ा 48×16',
  ]) {
    assert.ok(doc.includes(s), `jaanch heading: ${s}`);
  }
});

test('install + offline/airplane ke asal kadam aur seema', () => {
  for (const s of [
    '📲 ऐप लगाओ',
    'Add to Home\nscreen',
    'आइकन गोल/चौकोर mask में\n  कटा न हो',
    'Install ज़रूरी नहीं है — prompt न आना creator की ग़लती नहीं है',
    'हवाई-जहाज़ मोड **चालू** करके\nपेज reload करो',
    'बिना internet खेलुमा खुले, सेव किया गेम वापस मिले',
    '"internet नहीं है" वाला पेज आए',
    'हवाई-जहाज़ मोड बंद करना मत भूलो',
  ]) {
    assert.ok(doc.includes(s), `install/offline: ${s}`);
  }
});

test('QR do-phone, touch paint, pinch ke asal kadam', () => {
  for (const s of [
    '🔍 QR बड़ा करो',
    'दूसरे\nफ़ोन के कैमरे से scan करो',
    'एक ही फ़ोन खुद को scan नहीं\n  कर सकता',
    'उँगली **घसीटकर** (drag) एक लाइन रंगो',
    'लाइन बिना gap के रंगे',
    'paint करते समय\n  पेज scroll न हो',
    'सिर्फ़ mouse/computer पर किया हो — वह touch नहीं है',
    'दो उँगली फैलाकर बड़ा और सिकोड़कर छोटा करो',
    'उँगली उठने पर झटके से paint\n  न हो जाए',
    'तीन उँगली से कोई tile न रंगे',
    'सिर्फ़ **🔍 बड़ा करो** बटन\n  दबाना pinch जाँच नहीं है',
  ]) {
    assert.ok(doc.includes(s), `QR/touch/pinch: ${s}`);
  }
});

test('share, export download ke asal kadam', () => {
  for (const s of [
    'दूसरे फ़ोन या दूसरे browser',
    'वही गेम खुले और खेला जा सके',
    'Link बहुत लंबा हो तो चेतावनी आ सकती है और QR नहीं\nबनेगा — वह नोट करो, वह अपने-आप FAIL नहीं है',
    'बनाना ही काफ़ी नहीं',
    'HTML export download करो (समय हो तो JSON भी)',
    'फ़ाइल download हो, खुले और गेम चले',
    'फ़ाइल खोलकर देखी न हो',
  ]) {
    assert.ok(doc.includes(s), `share/export: ${s}`);
  }
});

test('screen-reader, speaker, badi map validate ke asal kadam', () => {
  for (const s of [
    'Android पर TalkBack, iPhone पर VoiceOver चालू करो (बंद करना पहले\nसीख लो)',
    'किसी creator को screen-reader ज़बरदस्ती मत चलवाओ',
    'बटनों के नाम सुनाई दें (Hindi नाम समझ आए)',
    'code में label\n  होना PASS नहीं है',
    'Headphone हटाकर, silent mode बंद करके, फ़ोन के अपने speaker पर',
    'कूद, सिक्का, दरवाज़ा/जीत की आवाज़ सुनो',
    'सिर्फ़ headphone पर\n  सुना हो — वह speaker जाँच नहीं है',
    'लेवल का आकार **बड़ा (48×16)** चुनो',
    '🔍 जाँचो (Validate)',
    'कितना समय\nलगा (अंदाज़न सेकंड) नोट करो',
    'गेम में कमी निकलना — जैसे झंडे\n  तक रास्ता न होना — इस जाँच का FAIL नहीं है',
    'सिर्फ़ छोटी map पर जाँचो दबाया हो — बड़ी map\n  वाली जाँच अलग है',
  ]) {
    assert.ok(doc.includes(s), `SR/speaker/validate: ${s}`);
  }
});

test('din ke aakhir mein: sab bhara, kuch chhupaya nahi, gate alag sach', () => {
  for (const s of [
    'दसों पंक्तियाँ उसी दिन भरो — PASS/FAIL/UNTESTED समेत, कुछ नहीं\n  छुपाया',
    'जो नहीं हुआ वहाँ UNTESTED, परिभाषा मत बदलो',
    'फ़ोन जाँच का PASS creator का PASS नहीं है',
    'दोनों अलग-अलग सच हैं',
  ]) {
    assert.ok(doc.includes(s), `aakhiri sach: ${s}`);
  }
});

test('koi fake contact/claim nahi: no email, no phone number', () => {
  assert.doesNotMatch(
    doc,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    'no email address printed (none confirmed)'
  );
  assert.doesNotMatch(
    doc,
    /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    'no Indian mobile number printed (none confirmed)'
  );
  assert.ok(
    doc.includes('कोई\n> fake नाम या संपर्क यहाँ नहीं लिखा है'),
    'no fake contact stated'
  );
});
