// Wave 25 Task 188 tests: pilot FAQ tutor version Hindi
// (docs/PILOT-FAQ-TUTOR-HINDI.md). Static contract: file exists,
// Devanagari Hindi, tutor ke sawaal-jawaab (session lambaai, kitne
// bacche, phone/computer, internet/offline, paisa nahi, data phone
// par, guardian consent, recording consent alag, tutor taiyaari,
// session ke baad, gate 0/10 sach), board sach (users 0, revenue
// ₹0), real phone UNTESTED, koi fake phone/email/price claim nahi,
// play-and-earn ruled out, kids kabhi payer nahi. Creator version
// docs/PILOT-FAQ-HINDI.md aur docs/TUTOR-CHECKLIST.md se alag file
// hai; ye tests wahi pin karte hain jo Node imaandari se check kar
// sakta hai.
// Run: node --test test/pilot-faq-tutor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const docUrl = new URL('docs/PILOT-FAQ-TUTOR-HINDI.md', root);

test('tutor FAQ doc exists, Hindi Devanagari, headline + exact descriptor', () => {
  assert.ok(existsSync(docUrl), 'docs/PILOT-FAQ-TUTOR-HINDI.md missing');
  const doc = readFileSync(docUrl, 'utf8');
  assert.match(doc, /[\u0900-\u097F]/, 'Devanagari text present');
  assert.ok(doc.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    doc.includes('ट्यूटर के सवाल-जवाब'),
    'tutor FAQ headline present'
  );
  assert.ok(
    doc.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
  assert.ok(
    doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'),
    'Hindi descriptor present'
  );
  assert.ok(doc.includes('kunal650.github.io/kheluma'), 'open link present');
});

const doc = readFileSync(docUrl, 'utf8');

test('board sach: users 0, revenue ₹0, cost ₹0, pilot gate 0/10', () => {
  assert.ok(doc.includes('Users 0'), 'users 0 stated');
  assert.ok(doc.includes('Revenue ₹0'), 'revenue ₹0 stated');
  assert.ok(doc.includes('Cost ₹0'), 'cost ₹0 stated');
  assert.ok(doc.includes('Pilot gate 0/10'), 'pilot gate 0/10 stated');
  assert.ok(doc.includes('**0/10**'), 'gate 0/10 repeated honestly');
  assert.ok(
    doc.includes('अभी कोई pilot session पूरा नहीं हुआ'),
    'no pilot session completed yet, honestly stated'
  );
  assert.ok(doc.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(doc.includes('असली फ़ोन अभी UNTESTED है'), 'real phone UNTESTED');
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(doc, /users [1-9]/i, 'no non-zero user claim');
  assert.doesNotMatch(doc, /₹[1-9]/, 'no non-zero rupee/price claim');
  for (const match of doc.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
});

test('saath wale docs ke reference: creator FAQ, checklist, runbook, handout, scorecard', () => {
  for (const ref of [
    'docs/PILOT-FAQ-HINDI.md',
    'docs/TUTOR-CHECKLIST.md',
    'docs/PILOT-RUNBOOK.md',
    'docs/PILOT-HANDOUT.md',
    'docs/PILOT-SCORECARD.md',
  ]) {
    assert.ok(doc.includes(ref), `missing reference ${ref}`);
  }
});

test('session lambaai aur kitne bacche: 30 minute, chhota batch sujhaav, gate 10', () => {
  for (const s of [
    'सेशन कितना लंबा होगा?',
    'सेशन लगभग 30 मिनट का है',
    'तैयारी के ~10 मिनट',
    '10–30 मिनट का अंदाज़ा (ESTIMATE)',
    'नापा हुआ समय नहीं है',
    'एक सेशन में कितने बच्चे रखूँ?',
    'कोई fixed संख्या तय नहीं है',
    '3–5 बच्चे',
    'सुझाव (नियम नहीं)',
    'Pilot gate कुल **10 creators** का है',
    'एक device पर एक बच्चा',
  ]) {
    assert.ok(doc.includes(s), `session/batch text: ${s}`);
  }
});

test('phone/computer aur internet/offline: install nahi, pehli baar net, offline UNTESTED', () => {
  for (const s of [
    'फ़ोन चाहिए या computer?',
    'Browser वाला फ़ोन या computer',
    'कुछ install नहीं करना है',
    'अपने ही फ़ोन',
    '"हर फ़ोन पर चलेगा" का वादा',
    'इंटरनेट चाहिए या offline चलेगा?',
    'पहली बार खोलने के लिए इंटरनेट चाहिए',
    'बिना इंटरनेट के भी',
    'offline reload अभी **UNTESTED**',
  ]) {
    assert.ok(doc.includes(s), `device/internet text: ${s}`);
  }
});

test('paisa nahi: pilot free, kuch bikri par nahi, kids kabhi payer nahi', () => {
  for (const s of [
    'पैसा लगेगा क्या?',
    'पायलट बिल्कुल मुफ़्त है, और अभी कुछ भी बेचा नहीं जा रहा',
    'किसी से कोई payment नहीं माँगा जाएगा',
    'बच्चे कभी payer नहीं होते',
    'Editor हमेशा मुफ़्त रहेगा',
    'कोई checkout, कोई payment link, कोई दुकान नहीं है',
    'कुछ\n  भी बिक्री पर नहीं है',
    'कोई certificate, prize या कमाई का वादा भी नहीं है',
  ]) {
    assert.ok(doc.includes(s), `money text: ${s}`);
  }
});

test('baccho ka data: koi account nahi, data usi device par, share link sach', () => {
  for (const s of [
    'बच्चों का data कहाँ जाता है?',
    'कोई account नहीं',
    'नाम, email, password, OTP कुछ नहीं माँगा',
    'उसी device पर',
    'किसी server पर upload\n  नहीं होता',
    'Share link के अंदर ही गेम का data होता है',
    'कोई chat/DM नहीं, कोई comment नहीं, कोई ads',
    'code नाम (Creator 1, Creator 2…)',
    'असली नाम, फ़ोन नंबर, school\n  का नाम या पता कहीं नहीं लिखा जाता',
  ]) {
    assert.ok(doc.includes(s), `data text: ${s}`);
  }
});

test('guardian consent: minor sirf guardian/tutor ke saath, mana = manana nahi', () => {
  for (const s of [
    'Guardian की सहमति (consent) कैसे लेनी है?',
    '18 साल से कम उम्र के बच्चे सिर्फ़ guardian या tutor की मौजूदगी\nमें हिस्सा लें',
    'यह नियम बदला नहीं जा सकता',
    'consent वाली lines ज़ोर से पढ़कर सुनाएँ',
    'नाबालिग़ (minor) के लिए सहमति **guardian/tutor से** ली जाए',
    'Guardian या tutor मौजूद न हो तो वह बच्चा सेशन शुरू नहीं करेगा',
    'मनाएँ नहीं',
    '"withdrew"',
    'private\n  message (DM) बिल्कुल नहीं, सेशन के बाद भी नहीं',
  ]) {
    assert.ok(doc.includes(s), `guardian consent text: ${s}`);
  }
});

test('recording consent alag: saaf haan, chuppi haan nahi, 30 din delete', () => {
  for (const s of [
    'Recording कर सकते हैं क्या? उसकी सहमति अलग है क्या?',
    'recording की सहमति बिल्कुल अलग से लेनी है',
    'सेशन में हिस्सा लेने की सहमति और recording की सहमति दो अलग',
    'Screen, आवाज़ और चेहरा — तीनों के लिए अलग-अलग साफ़ "हाँ"',
    'चुप्पी हाँ नहीं है',
    'मना करने पर भी बच्चा सेशन में\n  हिस्सा ले सकता है',
    'ज़्यादा से ज़्यादा 30 दिन के अंदर\n  recording delete',
    'तुरंत delete करें, बिना सवाल पूछे',
    'बिना इजाज़त share\n  कभी नहीं',
  ]) {
    assert.ok(doc.includes(s), `recording consent text: ${s}`);
  }
});

test('tutor taiyaari: handout, link jaanch, scorecard, coding nahi, assist note', () => {
  for (const s of [
    'ट्यूटर को क्या तैयारी करनी है? Coding आनी चाहिए क्या?',
    'Coding नहीं चाहिए',
    'तैयारी ~10 मिनट की है',
    'देखना और note करना है',
    'एक पन्ना print',
    'Session वाले network पर link एक बार खोलकर देखें',
    'Devices charge रखें, charger',
    'pen और timer',
    'कौन observe करेगा (लिखेगा) और कौन मदद देगा',
    '~2 मिनट अटका',
    'हर मदद (assist) note',
  ]) {
    assert.ok(doc.includes(s), `tutor prep text: ${s}`);
  }
});

test('session ke baad: usi din scorecard, ek reminder, koi bandhan/payment nahi', () => {
  for (const s of [
    'सेशन के बाद क्या करना है?',
    'उसी दिन scorecard भरकर सारांश भेज दे',
    'शून्य और टूट-फूट समेत, सच-सच',
    'handout घर ले जाता है',
    'ज़्यादा से ज़्यादा **एक reminder**',
    'बार-बार\n  पीछे पड़ना मना है',
    'सेशन के बाद भी कोई payment नहीं माँगा जाएगा',
    'कोई तारीख़ या वादा नहीं है',
  ]) {
    assert.ok(doc.includes(s), `after-session text: ${s}`);
  }
});

test('gate 0/10 sach: shuruaat hui hi nahi, pehla anubhav, koi inaam nahi', () => {
  for (const s of [
    'Pilot gate 0/10 का मतलब क्या है?',
    'gate अभी 0/10 है, यानी शुरुआत हुई ही नहीं है',
    '10 creators** खेलुमा आज़माएँ',
    '30 मिनट में बिना मदद गेम publish',
    'users **0**',
    'revenue **₹0** है',
    'आपका सेशन सच में पहला अनुभव होगा',
    'कोई इनाम, certificate या ख़ास\n  फ़ायदा नहीं है',
  ]) {
    assert.ok(doc.includes(s), `gate text: ${s}`);
  }
});

test('koi fake contact/claim nahi: no email, no phone number, no guarantee', () => {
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
  assert.doesNotMatch(doc, /guarantee/i, 'no guarantee claim');
  assert.doesNotMatch(doc, /₹[1-9]/, 'no price claim (kuch bikri par nahi)');
});
