// Wave 26 Task 193 tests: pilot session time tracker
// (pilot-time-tracker.html + src/pilot-time-tracker.js).
// Logic tests pin the locked gate-2 sach (publish + <30 min sakht +
// publish se pehle bina madad), khaali/fake-free shuruaat, start/stop
// (pause nahi), milestone pehli-baar-jamta-hai, madad ke samay,
// undo, summary score sheet ke liye, sanitising aur storage
// round-trip. Page tests pin the standalone contract (zero external
// requests, Hindi UI, creator code C-01..C-10, sach board 0/10,
// localStorage sirf local) aur inline logic copy ka drift.
// Asli phone/browser par dabana insaan ka kaam hai; ye tests wahi
// pin karte hain jo Node imaandari se check kar sakta hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  GATE_LIMIT_MS,
  CREATOR_CODES,
  MILESTONES,
  emptySession,
  normalizeSession,
  isRunning,
  elapsedMs,
  setCreatorCode,
  startSession,
  stopSession,
  markMilestone,
  addHelp,
  undoLast,
  verdict,
  formatDuration,
  summaryText,
  saveSession,
  loadSession,
  clearSession,
} from '../src/pilot-time-tracker.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-time-tracker.html');
const DEVANAGARI = /[\u0900-\u097F]/;
const T0 = 1_800_000_000_000; // fixed ghadi, asli session nahi
const MIN = 60 * 1000;

function started(code = 'C-03') {
  let s = setCreatorCode(emptySession(), code).session;
  s = startSession(s, T0).session;
  return s;
}

function inlineTrackerCode() {
  const m = html.match(
    /\/\/ === inline pilot-time-tracker logic \(src\/pilot-time-tracker\.js ki copy\) ===\n([\s\S]*?)\n\/\/ === inline pilot-time-tracker logic khatm ===/
  );
  assert.ok(m, 'inline copy markers present');
  return m[1];
}

test('gate hadd aur milestone locked: 30 min sakht, teen milestone Hindi mein', () => {
  assert.equal(GATE_LIMIT_MS, 30 * MIN);
  assert.deepEqual(
    MILESTONES.map((m) => m.key),
    ['firstTile', 'firstPlaytest', 'publish']
  );
  for (const m of MILESTONES) assert.match(m.labelHi, DEVANAGARI);
  assert.ok(Object.isFrozen(MILESTONES));
  assert.deepEqual([...CREATOR_CODES], [
    'C-01', 'C-02', 'C-03', 'C-04', 'C-05',
    'C-06', 'C-07', 'C-08', 'C-09', 'C-10',
  ]);
});

test('khaali session imaandaar hai: koi fake data nahi', () => {
  const s = emptySession();
  assert.equal(s.creatorCode, '');
  assert.equal(s.startedAt, null);
  assert.equal(s.stoppedAt, null);
  assert.deepEqual(s.milestones, {
    firstTile: null, firstPlaytest: null, publish: null,
  });
  assert.deepEqual(s.help, []);
  assert.equal(elapsedMs(s, T0), 0);
  assert.equal(isRunning(s), false);
  assert.equal(verdict(s).status, 'not-started');
  assert.equal(verdict(s).gate2Pass, false);
});

test('creator code sirf C-01..C-10; naam jaisi value reject', () => {
  assert.equal(setCreatorCode(emptySession(), 'C-10').ok, true);
  for (const bad of ['Rahul', 'C-11', 'c-01', '', 3, null]) {
    const out = setCreatorCode(emptySession(), bad);
    assert.equal(out.ok, false, `bad code reject: ${bad}`);
    assert.equal(out.session.creatorCode, '');
  }
});

test('start/stop: ghadi chalti hai, stop par jamti hai, dobara start nahi', () => {
  let s = started();
  assert.equal(isRunning(s), true);
  assert.equal(elapsedMs(s, T0 + 5 * MIN), 5 * MIN);
  assert.equal(startSession(s, T0 + MIN).ok, false, 'dobara start nahi');
  const stopped = stopSession(s, T0 + 12 * MIN);
  assert.equal(stopped.ok, true);
  s = stopped.session;
  assert.equal(isRunning(s), false);
  assert.equal(elapsedMs(s, T0 + 99 * MIN), 12 * MIN, 'stop ke baad samay jama');
  assert.equal(stopSession(s, T0 + 13 * MIN).ok, false, 'dobara stop nahi');
  assert.equal(stopSession(emptySession(), T0).ok, false, 'bina start stop nahi');
});

test('milestone samay ke saath jamta hai; pehli baar hi, dobara nahi badalta', () => {
  let s = started();
  s = markMilestone(s, 'firstTile', T0 + 2 * MIN).session;
  s = markMilestone(s, 'firstPlaytest', T0 + 9 * MIN).session;
  const again = markMilestone(s, 'firstTile', T0 + 20 * MIN);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already-marked');
  assert.equal(again.session.milestones.firstTile.atMs, 2 * MIN);
  assert.equal(s.milestones.firstPlaytest.atMs, 9 * MIN);
  assert.equal(markMilestone(emptySession(), 'firstTile', T0).ok, false);
  assert.equal(markMilestone(s, 'nope', T0).ok, false);
  const stopped = stopSession(s, T0 + 10 * MIN).session;
  assert.equal(markMilestone(stopped, 'publish', T0 + 11 * MIN).ok, false);
});

test('madad har baar samay + note ke saath; note saaf aur hadd mein', () => {
  let s = started();
  s = addHelp(s, T0 + 4 * MIN, '  tile kahan\nlagta hai  ').session;
  s = addHelp(s, T0 + 7 * MIN).session;
  assert.equal(s.help.length, 2);
  assert.equal(s.help[0].atMs, 4 * MIN);
  assert.equal(s.help[0].note, 'tile kahan lagta hai');
  assert.equal(s.help[1].note, '');
  const long = addHelp(s, T0 + 8 * MIN, 'x'.repeat(500)).session;
  assert.equal(long.help[2].note.length, 120);
  assert.equal(addHelp(emptySession(), T0).ok, false);
});

test('gate-2 pass: publish <30 min, bina madad', () => {
  let s = started();
  s = markMilestone(s, 'publish', T0 + 29 * MIN + 59 * 1000).session;
  const v = verdict(s);
  assert.equal(v.published, true);
  assert.equal(v.under30, true);
  assert.equal(v.unaided, true);
  assert.equal(v.gate2Pass, true);
  assert.equal(v.status, 'published-pass');
});

test('gate-2 fail: thik 30:00 par publish sakht hadd se bahar hai', () => {
  let s = started();
  s = markMilestone(s, 'publish', T0 + GATE_LIMIT_MS).session;
  const v = verdict(s);
  assert.equal(v.under30, false, '30:00 <30 nahi hai');
  assert.equal(v.gate2Pass, false);
  assert.equal(v.status, 'published-fail');
});

test('gate-2 fail: publish se pehle madad mili to bina-madad nahi raha', () => {
  let s = started();
  s = addHelp(s, T0 + 5 * MIN, 'share button dikhaya').session;
  s = markMilestone(s, 'publish', T0 + 15 * MIN).session;
  const v = verdict(s);
  assert.equal(v.under30, true);
  assert.equal(v.unaided, false);
  assert.equal(v.helpBeforePublish, 1);
  assert.equal(v.gate2Pass, false);
});

test('publish ke baad ki madad gate-2 nahi girati, par dikhti zaroor hai', () => {
  let s = started();
  s = markMilestone(s, 'publish', T0 + 15 * MIN).session;
  s = addHelp(s, T0 + 16 * MIN, 'remix samjhaya').session;
  const v = verdict(s);
  assert.equal(v.helpTotal, 1);
  assert.equal(v.helpBeforePublish, 0);
  assert.equal(v.gate2Pass, true);
  assert.match(summaryText(s, T0 + 17 * MIN), /मदद माँगी: 1 बार/);
});

test('bina publish stop: status sach bolta hai, pass nahi', () => {
  let s = started();
  s = stopSession(s, T0 + 30 * MIN).session;
  const v = verdict(s);
  assert.equal(v.status, 'stopped-no-publish');
  assert.equal(v.gate2Pass, false);
  assert.match(summaryText(s, T0 + 31 * MIN), /publish नहीं हुआ/);
});

test('undo sabse aakhiri entry hatata hai (milestone ya madad)', () => {
  let s = started();
  s = markMilestone(s, 'firstTile', T0 + 2 * MIN).session;
  s = addHelp(s, T0 + 3 * MIN).session;
  s = undoLast(s).session;
  assert.equal(s.help.length, 0, 'aakhiri madad hati');
  assert.ok(s.milestones.firstTile, 'milestone bacha');
  s = undoLast(s).session;
  assert.equal(s.milestones.firstTile, null, 'phir milestone hata');
  assert.equal(undoLast(s).ok, false, 'khaali par undo nahi');
  // Undo ke baad milestone phir se lag sakta hai, naye sach samay par.
  s = markMilestone(s, 'firstTile', T0 + 6 * MIN).session;
  assert.equal(s.milestones.firstTile.atMs, 6 * MIN);
});

test('formatDuration mm:ss aur ghante par h:mm:ss', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65 * 1000), '01:05');
  assert.equal(formatDuration(30 * MIN), '30:00');
  assert.equal(formatDuration(65 * MIN), '1:05:00');
  assert.equal(formatDuration(-5), '00:00');
  assert.equal(formatDuration('x'), '00:00');
});

test('summary score sheet layak: code, milestone, madad, gate-2 sach', () => {
  let s = started('C-07');
  s = markMilestone(s, 'firstTile', T0 + 2 * MIN).session;
  s = addHelp(s, T0 + 5 * MIN, 'tile dikhaya').session;
  s = markMilestone(s, 'publish', T0 + 18 * MIN).session;
  s = stopSession(s, T0 + 20 * MIN).session;
  const text = summaryText(s, T0 + 25 * MIN);
  for (const line of [
    'Creator code: C-07',
    'कुल समय: 20:00',
    'पहला tile लगाया: 02:00',
    'पहला playtest (▶ खेलो): नहीं हुआ',
    'Publish / share हुआ: 18:00',
    'मदद माँगी: 1 बार',
    '05:00 पर — tile dikhaya',
    'Publish 30 मिनट से कम में: हाँ',
    'बिना मदद publish: ना',
    'Gate-2 (publish + <30 मिनट + बिना मदद): pass नहीं',
  ]) {
    assert.ok(text.includes(line), `summary line: ${line}`);
  }
  assert.doesNotMatch(text, /@|\+91/, 'summary mein contact nahi');
});

test('corrupt saved data sanitise hota hai, samay andaze se nahi banta', () => {
  assert.deepEqual(normalizeSession(null), emptySession());
  assert.deepEqual(normalizeSession('junk'), emptySession());
  const s = normalizeSession({
    creatorCode: 'Naam Wala',
    startedAt: 'kal',
    milestones: { publish: { atMs: 1000, seq: 1 } },
    help: [{ atMs: 500, seq: 1, note: 'x' }],
  });
  assert.deepEqual(s, emptySession(), 'bina startedAt sab bekaar');
  const t = normalizeSession({
    creatorCode: 'C-02',
    startedAt: T0,
    stoppedAt: T0 - 1000,
    accumulatedMs: -50,
    milestones: { publish: { atMs: 'jaldi', seq: 1 }, firstTile: { atMs: 120000, seq: 2 } },
    help: [{ atMs: -1, seq: 3 }, { atMs: 60000, seq: 4, note: 42 }],
  });
  assert.equal(t.creatorCode, 'C-02');
  assert.equal(t.stoppedAt, null, 'shuru se pehle ka stop reject');
  assert.equal(t.milestones.publish, null);
  assert.equal(t.milestones.firstTile.atMs, 120000);
  assert.equal(t.help.length, 1);
  assert.equal(t.help[0].note, '');
});

test('storage round-trip local hai; corrupt record khaali deta hai', () => {
  const store = new Map();
  let s = started('C-05');
  s = markMilestone(s, 'firstTile', T0 + 3 * MIN).session;
  assert.equal(saveSession(s, store).saved, true);
  const loaded = loadSession(store);
  assert.equal(loaded.creatorCode, 'C-05');
  assert.equal(loaded.milestones.firstTile.atMs, 3 * MIN);
  assert.equal(isRunning(loaded), true, 'chalta session reload par bhi chalta hai');
  assert.equal(elapsedMs(loaded, T0 + 10 * MIN), 10 * MIN);
  assert.equal(clearSession(store).cleared, true);
  assert.deepEqual(loadSession(store), emptySession());
  store.set('kheluma-pilot-time-tracker-v1', '{toota json');
  assert.deepEqual(loadSession(store), emptySession());
  assert.equal(saveSession(s, null).saved, false);
  assert.deepEqual(loadSession(null), emptySession());
});

test('pilot-time-tracker.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('pilot-time-tracker.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(html.includes('Pilot session time tracker'), 'tracker headline');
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
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
  assert.match(html, /<style>/, 'inline CSS present');
  assert.match(html, /<script>/, 'inline JS present');
});

test('page UI: code, start/stop, milestone, madad, summary, pause nahi', () => {
  for (const s of [
    'Creator code (सिर्फ़ code — नाम कभी नहीं)',
    'नाम, फ़ोन नंबर या email मत लिखो',
    'Session शुरू करो',
    'Session ख़त्म (stop)',
    'Pause नहीं है',
    '30-मिनट वाला समय सच रहे',
    'Milestone — होते ही button दबाओ',
    'आधा बना level publish नहीं गिना जाएगा',
    'मदद माँगी — हर बार दर्ज करो',
    'कोई step करके दिया तो “बिना मदद” नहीं रहा',
    'ग़लती सुधारो (आख़िरी entry हटाओ)',
    'Score sheet के लिए summary',
    'pilot-score-sheet.html',
    'Summary copy करो',
    'नया session (सब साफ़)',
    'लक्ष्य 10 creators में से कम से कम 7',
  ]) {
    assert.ok(html.includes(s), `page text: ${s}`);
  }
  for (const id of [
    'codes', 'timer', 'start-btn', 'stop-btn', 'milestones',
    'help-note', 'help-btn', 'undo-btn', 'summary', 'copy-btn',
    'print-btn', 'reset-btn',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `element id: ${id}`);
  }
  // Shuru ki ghadi 00:00 hai — koi fake session pehle se nahi.
  assert.ok(html.includes('>00:00<'), 'timer starts at 00:00');
  assert.ok(html.includes('अभी कोई मदद दर्ज नहीं है'), 'help starts empty');
});

test('data local hi rehta hai: localStorage, kahin bheja nahi jaata', () => {
  assert.ok(html.includes('localStorage'), 'localStorage named');
  assert.ok(
    html.includes('कहीं भेजा नहीं जाता'),
    'data not sent anywhere, stated'
  );
  assert.match(html, /loadSession\(storage\)/);
  assert.match(html, /saveSession\(session, storage\)/);
  assert.match(html, /clearSession\(storage\)/);
});

test('sach board: users 0, revenue ₹0, pilot gate 0/10, no play-and-earn', () => {
  assert.ok(
    html.includes('Board (ईमानदारी से): users 0 · revenue ₹0 · cost ₹0 ·'),
    'exact sach board line'
  );
  assert.ok(html.includes('pilot gate 0/10'), 'pilot gate 0/10 stated');
  assert.ok(
    html.includes('अभी कोई pilot session पूरा नहीं हुआ'),
    'no pilot session completed yet, honestly stated'
  );
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(html.includes('कमाई का कोई वादा नहीं'), 'no income promise');
  assert.doesNotMatch(html, /users [1-9]/i);
  assert.doesNotMatch(html, /₹[1-9]/);
});

test('koi fake naam/contact nahi: no email, no phone number', () => {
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
  assert.match(html, /koi fake naam ya sampark yahan nahi likha/);
});

test('print-friendly A4 + summary print hoti hai', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /window\.print\(\)/);
});

test('inline tracker copy matches src/pilot-time-tracker.js exactly (export aside)', () => {
  const src = read('src/pilot-time-tracker.js').replace(/^export /gm, '').trim();
  assert.equal(
    inlineTrackerCode().trim(),
    src,
    'inline copy drifted from src/pilot-time-tracker.js — re-inline it into pilot-time-tracker.html'
  );
});

test('offline precache: page + logic sw.js mein hain', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes("'./pilot-time-tracker.html'"), 'page precached');
  assert.ok(sw.includes("'./src/pilot-time-tracker.js'"), 'logic precached');
});

test('inline tracker code actually naapta hai (functional, offline)', () => {
  const make = new Function(
    inlineTrackerCode() +
      '\nreturn { emptySession, setCreatorCode, startSession, markMilestone, verdict };'
  );
  const inline = make();
  let s = inline.setCreatorCode(inline.emptySession(), 'C-01').session;
  s = inline.startSession(s, T0).session;
  s = inline.markMilestone(s, 'publish', T0 + 10 * MIN).session;
  assert.equal(inline.verdict(s).gate2Pass, true);
});
