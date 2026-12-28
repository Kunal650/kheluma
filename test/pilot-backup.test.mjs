// Wave 28 Task 202 tests: pilot data backup export/restore
// (pilot-backup.html + src/pilot-backup.js).
// Logic tests pin: export shape (sirf maujooda sections), import
// round-trip, galat JSON / galat file par Hindi error aur kuch
// overwrite nahi, purana version 0 handle, naya version reject,
// unknown field (naam waghera) girna, corrupt section skipped,
// restore sirf file wale sections ko chhoona. Page tests pin:
// sach board, confirm wiring, koi external request nahi, precache.
// Asli phone par download/file-picker insaan ka kaam hai (UNTESTED,
// docs/PILOT-BACKUP-HINDI.md); ye tests wahi pin karte hain jo Node
// imaandari se check kar sakta hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BACKUP_KIND,
  BACKUP_VERSION,
  BACKUP_SECTIONS,
  BACKUP_LABELS,
  backupLabels,
  inspectPilotData,
  buildBackup,
  serializeBackup,
  backupFilename,
  parseBackup,
  planRestore,
  restoreBackup,
  describeSections,
  describeCurrent,
} from '../src/pilot-backup.js';
import {
  emptySession,
  setCreatorCode,
  startSession,
  markMilestone,
  addHelp,
  stopSession,
  saveSession,
  loadSession,
  TRACKER_STORAGE_KEY,
} from '../src/pilot-time-tracker.js';
import { saveTally, loadTally, TALLY_STORAGE_KEY } from '../src/scorecard-tally.js';
import { saveFeedback, loadFeedback, FEEDBACK_STORAGE_KEY } from '../src/feedback.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-backup.html');
const docs = read('docs/PILOT-BACKUP-HINDI.md');
const DEVANAGARI = /[\u0900-\u097F]/;
const T0 = 1_800_000_000_000; // fixed ghadi, asli session nahi
const MIN = 60 * 1000;

function fakeStorage() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function seedAll(storage) {
  let s = setCreatorCode(emptySession(), 'C-03').session;
  s = startSession(s, T0).session;
  s = markMilestone(s, 'firstTile', T0 + 2 * MIN).session;
  s = addHelp(s, T0 + 5 * MIN, 'tile kahan lagta hai, bataya').session;
  s = markMilestone(s, 'publish', T0 + 18 * MIN).session;
  s = stopSession(s, T0 + 20 * MIN).session;
  saveSession(s, storage);
  saveTally(
    { tried: 3, published: 2, shared: 1, returned: 0, paid: 0, realPhonePass: false },
    storage,
  );
  saveFeedback(
    { rating: 4, easy: 'tile lagana aasan tha', hard: '', phoneModel: '', returnAgain: true },
    storage,
    '2026-12-28T10:00:00.000Z',
  );
  return s;
}

test('export shape: kind/version/exportedAt + sirf maujooda sections, sanitised', () => {
  const storage = fakeStorage();
  const session = seedAll(storage);
  const result = buildBackup(storage, '2026-12-28T12:00:00.000Z');
  assert.equal(result.ok, true);
  assert.deepEqual(result.present, ['tracker', 'tally', 'feedback']);
  assert.deepEqual(result.skipped, []);
  const { backup } = result;
  assert.equal(backup.kind, BACKUP_KIND);
  assert.equal(backup.version, BACKUP_VERSION);
  assert.equal(backup.exportedAt, '2026-12-28T12:00:00.000Z');
  assert.deepEqual(Object.keys(backup.sections), [...BACKUP_SECTIONS]);
  assert.deepEqual(backup.sections.tracker.session, session);
  assert.equal(backup.sections.tally.tally.tried, 3);
  assert.equal(backup.sections.feedback.feedback.rating, 4);
  assert.equal(backup.sections.feedback.savedAt, '2026-12-28T10:00:00.000Z');
  // Serialized file wapas JSON hai aur naam wala koi field nahi.
  const text = serializeBackup(backup);
  assert.deepEqual(JSON.parse(text), backup);
  assert.doesNotMatch(text, /"name"|"phone"|"email"/i);
});

test('khaali browser: khaali backup nahi banta, wajah sach bolti hai', () => {
  const result = buildBackup(fakeStorage());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'nothing-to-backup');
  assert.deepEqual(result.present, []);
  assert.equal(buildBackup(null).reason, 'no-storage');
  const current = describeCurrent(fakeStorage(), 'hi');
  assert.equal(current.length, 3);
  assert.ok(current.every((row) => row.state === 'absent'));
});

test('aadha data: jo section nahi hai wo file mein nahi jaata', () => {
  const storage = fakeStorage();
  saveTally({ tried: 1, published: 0, shared: 0, returned: 0, paid: 0 }, storage);
  const result = buildBackup(storage);
  assert.equal(result.ok, true);
  assert.deepEqual(result.present, ['tally']);
  assert.deepEqual(Object.keys(result.backup.sections), ['tally']);
});

test('corrupt section: export mein skipped bolkar, baaki backup banta hai', () => {
  const storage = fakeStorage();
  seedAll(storage);
  storage.setItem(TRACKER_STORAGE_KEY, '{corrupt json');
  const inspected = inspectPilotData(storage);
  assert.equal(inspected.sections.tracker.state, 'corrupt');
  const result = buildBackup(storage);
  assert.equal(result.ok, true);
  assert.deepEqual(result.present, ['tally', 'feedback']);
  assert.deepEqual(result.skipped, ['tracker']);
});

test('import round-trip: download wali file doosre browser mein wahi data laati hai', () => {
  const from = fakeStorage();
  const session = seedAll(from);
  const text = serializeBackup(buildBackup(from).backup);
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.present, ['tracker', 'tally', 'feedback']);

  const to = fakeStorage();
  const plan = planRestore(parsed.backup, to);
  assert.ok(plan.every((p) => p.willOverwrite === false));
  const restored = restoreBackup(parsed.backup, to);
  assert.equal(restored.ok, true);
  assert.deepEqual(restored.restored, ['tracker', 'tally', 'feedback']);
  assert.deepEqual(loadSession(to), session);
  assert.equal(loadTally(to).tried, 3);
  assert.equal(loadFeedback(to).rating, 4);
  // savedAt bhi round-trip hota hai.
  assert.match(to.getItem(FEEDBACK_STORAGE_KEY), /2026-12-28T10:00:00/);
});

test('restore sirf file wale sections chhoota hai, baaki purana data bacha rehta hai', () => {
  const to = fakeStorage();
  const session = seedAll(to);
  const onlyTally = {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    sections: {
      tally: {
        version: 1,
        tally: { tried: 9, published: 7, shared: 3, returned: 2, paid: 1, realPhonePass: true },
      },
    },
  };
  const parsed = parseBackup(JSON.stringify(onlyTally));
  assert.equal(parsed.ok, true);
  const plan = planRestore(parsed.backup, to);
  assert.deepEqual(plan, [{ key: 'tally', willOverwrite: true, existingState: 'present' }]);
  assert.equal(restoreBackup(parsed.backup, to).ok, true);
  assert.equal(loadTally(to).tried, 9);
  assert.deepEqual(loadSession(to), session); // tracker untouched
  assert.equal(loadFeedback(to).rating, 4); // feedback untouched
});

test('galat JSON: Hindi error, kuch restore nahi hota', () => {
  for (const bad of ['ye json nahi hai', '{aadha', '', '   ']) {
    const parsed = parseBackup(bad, 'hi');
    assert.equal(parsed.ok, false, JSON.stringify(bad));
    assert.match(parsed.message, DEVANAGARI);
    assert.match(parsed.message, /कुछ रीस्टोर नहीं हुआ|पुराना डेटा/);
  }
  // Hinglish/English mein bhi error wahi bhasha mein.
  assert.match(parseBackup('nope', 'hinglish').message, /Kuch restore nahi hua/);
  assert.doesNotMatch(parseBackup('nope', 'en').message, DEVANAGARI);
});

test('galat file (doosra JSON): not-backup error, aadha restore kabhi nahi', () => {
  const cases = [
    JSON.stringify({ kind: 'kheluma-game', version: 1, sections: {} }),
    JSON.stringify({ hello: 'world' }),
    JSON.stringify([1, 2, 3]),
    JSON.stringify('sirf string'),
    JSON.stringify({ kind: BACKUP_KIND, version: 'ek', sections: {} }),
  ];
  for (const text of cases) {
    const parsed = parseBackup(text);
    assert.equal(parsed.ok, false, text);
    assert.match(parsed.message, DEVANAGARI);
  }
  // Ek section kharab ho to poori file rukti hai, sahi section bhi nahi aata.
  const mixed = JSON.stringify({
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    sections: {
      tally: { version: 1, tally: { tried: 5 } },
      feedback: { version: 1, feedback: { rating: 99, returnAgain: true } },
    },
  });
  const parsed = parseBackup(mixed);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.code, 'section-bad');
  // Khaali sections bhi reject.
  assert.equal(
    parseBackup(JSON.stringify({ kind: BACKUP_KIND, version: 1, sections: {} })).code,
    'empty',
  );
  // Bahut badi file reject.
  assert.equal(parseBackup('x'.repeat(300 * 1024)).code, 'too-big');
});

test('purana version 0: bare sections sanitise hokar restore hote hain', () => {
  const legacy = JSON.stringify({
    kind: BACKUP_KIND,
    version: 0,
    sections: {
      tracker: {
        creatorCode: 'C-07',
        startedAt: T0,
        stoppedAt: T0 + 10 * MIN,
        accumulatedMs: 10 * MIN,
        milestones: { firstTile: { atMs: MIN, seq: 1 }, firstPlaytest: null, publish: null },
        help: [],
        nextSeq: 2,
      },
      tally: { tried: 2, published: 1, shared: 0, returned: 0, paid: 0, realPhonePass: false },
      feedback: { rating: 5, easy: '', hard: '', phoneModel: '', returnAgain: false },
    },
  });
  const parsed = parseBackup(legacy);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.backup.version, BACKUP_VERSION); // aage hamesha naya shape
  const to = fakeStorage();
  assert.equal(restoreBackup(parsed.backup, to).ok, true);
  assert.equal(loadSession(to).creatorCode, 'C-07');
  assert.equal(loadTally(to).tried, 2);
  assert.equal(loadFeedback(to).rating, 5);
});

test('naya version: reject, Hindi mein naya page kholne ko kehta hai', () => {
  const future = JSON.stringify({
    kind: BACKUP_KIND,
    version: BACKUP_VERSION + 1,
    sections: { tally: { version: 1, tally: { tried: 1 } } },
  });
  const parsed = parseBackup(future);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.code, 'too-new');
  assert.match(parsed.message, /नए वर्शन/);
  // Section ka naya version bhi andaze se nahi padha jaata.
  const futureSection = JSON.stringify({
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    sections: { tally: { version: 99, tally: { tried: 1 } } },
  });
  assert.equal(parseBackup(futureSection).ok, false);
});

test('naam/personal field file mein ghusaya jaye to gir jaata hai, restore nahi hota', () => {
  const smuggled = JSON.stringify({
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    sections: {
      tracker: {
        version: 1,
        session: {
          creatorCode: 'C-01',
          name: 'Koi Naam',
          phone: 'PHONE-NUMBER',
          startedAt: T0,
          stoppedAt: null,
          accumulatedMs: 0,
          milestones: {},
          help: [],
          nextSeq: 1,
        },
      },
      feedback: {
        version: 1,
        feedback: { rating: 3, easy: '', hard: '', phoneModel: '', returnAgain: true, email: 'x@y.z' },
      },
      secretSection: { kuch: 'bhi' },
    },
  });
  const parsed = parseBackup(smuggled);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.present, ['tracker', 'feedback']); // unknown section gaya
  const text = serializeBackup(parsed.backup);
  assert.doesNotMatch(text, /Koi Naam|PHONE-NUMBER|x@y\.z|secretSection/);
  const to = fakeStorage();
  restoreBackup(parsed.backup, to);
  assert.doesNotMatch(to.getItem(TRACKER_STORAGE_KEY), /Koi Naam/);
  assert.doesNotMatch(to.getItem(FEEDBACK_STORAGE_KEY), /x@y\.z/);
});

test('labels hi/en/hinglish teeno poori, Hindi Devanagari mein', () => {
  const keys = Object.keys(BACKUP_LABELS.hi);
  assert.ok(keys.length >= 15);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.deepEqual(Object.keys(BACKUP_LABELS[lang]), keys, lang);
    for (const key of keys) {
      assert.ok(BACKUP_LABELS[lang][key].trim().length > 0, `${lang}.${key}`);
    }
  }
  for (const key of keys) assert.match(BACKUP_LABELS.hi[key], DEVANAGARI, `hi.${key}`);
  assert.equal(backupLabels('galat-bhasha'), BACKUP_LABELS.hi);
});

test('filename aur summary: code/ginti/rating, naam kabhi nahi', () => {
  assert.equal(
    backupFilename(new Date(2026, 11, 28)),
    'kheluma-pilot-backup-2026-12-28.json',
  );
  const storage = fakeStorage();
  seedAll(storage);
  const lines = describeSections(buildBackup(storage).backup, 'hi');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /C-03/);
  assert.match(lines[1], /3\/2\/1\/0\/0/);
  assert.match(lines[2], /4\/5/);
});

test('page: sach board, confirm wiring, koi external request nahi', () => {
  assert.match(html, /users 0 · revenue ₹0 · cost ₹0/);
  assert.match(html, /pilot gate 0\/10/);
  assert.match(html, /play-and-earn/);
  assert.match(html, /window\.confirm/);
  assert.match(html, /planRestore/);
  assert.match(html, /कहीं upload नहीं होती/);
  assert.match(html, /नाम, फ़ोन नंबर या email collect नहीं होता/);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /fetch\(|XMLHttpRequest|sendBeacon/);
  assert.match(html, /from '\.\/src\/pilot-backup\.js'/);
  // Wave 30 Task 213: restore naam par nirbhar nahi — file input
  // par accept pabandi nahi, taaki badla naam/galat extension
  // wali sahi file bhi chuni ja sake. Jaanch content ki hai.
  assert.doesNotMatch(html, /<input type="file"[^>]*accept=/);
  // Tracker/tally standalone hain (koi href nahi, unke tests pin
  // karte hain) — wahan backup page ka naam text mein milta hai.
  assert.match(read('pilot-time-tracker.html'), /pilot-backup\.html/);
  assert.match(read('scorecard-tally.html'), /pilot-backup\.html/);
});

test('precache: backup page aur module sw.js mein, version coordinator ka', () => {
  const sw = read('sw.js');
  assert.match(sw, /'\.\/pilot-backup\.html'/);
  assert.match(sw, /'\.\/src\/pilot-backup\.js'/);
});

test('docs: Hindi guide, backup kab/restore kaise, UNTESTED sach', () => {
  assert.match(docs, /Backup कब लें/);
  assert.match(docs, /Restore कैसे करें/);
  assert.match(docs, /confirm/);
  assert.match(docs, /कहीं upload नहीं होती/);
  assert.match(docs, /UNTESTED/);
  assert.match(docs, /users 0 · revenue ₹0 · cost ₹0 · pilot gate/);
  assert.doesNotMatch(docs, /https?:\/\//);
});
