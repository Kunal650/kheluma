// Wave 29 Task 207: pilot backup restore ki gehri/adversarial jaanch.
// Wave 28 ke test/pilot-backup.test.mjs basic round-trip, galat
// JSON/file, version 0/naya, aur naam-field girna pehle se pin
// karte hain — ye file unhe dohrati nahi, restore path par hamla
// karti hai: aadha/corrupt JSON, version matrix, har level par
// extra field, naam/phone smuggling (timestamp fieldon samet),
// bahut badi file ki hadd, duplicate keys, teeno section mein se
// ek kharab ho to poora restore rukna, storage beech mein fail ho
// to rollback, aur restore ke baad export round-trip identical.
//
// Is jaanch mein mile bug src/pilot-backup.js mein fix hue:
// aadha restore (seedha restoreBackup / storage fail), tracker/
// tally galat-type ka chupke se zero hona, savedAt/exportedAt
// mein naam/phone persist hona. Test data sab nakli hai.
// Asli phone par file-picker/download UNTESTED hai
// (docs/PILOT-BACKUP-HINDI.md) — ye tests sirf Node logic pin
// karte hain, phone ka daava nahi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_KIND,
  BACKUP_VERSION,
  MAX_BACKUP_CHARS,
  inspectPilotData,
  buildBackup,
  serializeBackup,
  parseBackup,
  restoreBackup,
} from '../src/pilot-backup.js';
import {
  emptySession,
  setCreatorCode,
  startSession,
  markMilestone,
  stopSession,
  saveSession,
  loadSession,
  TRACKER_STORAGE_KEY,
} from '../src/pilot-time-tracker.js';
import { saveTally, loadTally, TALLY_STORAGE_KEY } from '../src/scorecard-tally.js';
import { saveFeedback, loadFeedback, FEEDBACK_STORAGE_KEY } from '../src/feedback.js';

const DEVANAGARI = /[\u0900-\u097F]/;
const T0 = 1_800_000_000_000; // fixed ghadi, asli session nahi
const MIN = 60 * 1000;
const EXPORTED_AT = '2026-12-28T12:00:00.000Z';

function fakeStorage() {
  const map = new Map();
  const storage = {
    map,
    failKeys: new Set(), // in key par setItem throw karega (quota jaisa)
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (storage.failKeys.has(k)) throw new Error('quota (nakli)');
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
  return storage;
}

// Storage ka byte-sach: restore fail ho to ye bilkul nahi badalna chahiye.
function snapshot(storage) {
  return JSON.stringify([...storage.map.entries()].sort());
}

function seedOld(storage) {
  let s = setCreatorCode(emptySession(), 'C-03').session;
  s = startSession(s, T0).session;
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
}

// File wala naya data — purane se har section mein alag, taaki
// aadha restore turant dikhe.
function goodSections() {
  return {
    tracker: {
      version: 1,
      session: {
        creatorCode: 'C-01',
        startedAt: T0,
        stoppedAt: T0 + 10 * MIN,
        accumulatedMs: 10 * MIN,
        milestones: {
          firstTile: { atMs: MIN, seq: 1 },
          firstPlaytest: null,
          publish: { atMs: 9 * MIN, seq: 2 },
        },
        help: [],
        nextSeq: 3,
      },
    },
    tally: {
      version: 1,
      tally: { tried: 9, published: 7, shared: 3, returned: 2, paid: 1, realPhonePass: true },
    },
    feedback: {
      version: 1,
      savedAt: '2026-12-28T11:00:00.000Z',
      feedback: { rating: 5, easy: '', hard: '', phoneModel: '', returnAgain: false },
    },
  };
}

function backupText(sections, extra = {}) {
  return JSON.stringify({
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: EXPORTED_AT,
    sections,
    ...extra,
  });
}

// Page wala flow: parse fail ho to restore bulaya hi nahi jaata.
function tryRestoreFile(text, storage) {
  const parsed = parseBackup(text, 'hi');
  if (!parsed.ok) return parsed;
  return { ...restoreBackup(parsed.backup, storage), parsed };
}

test('aadha/corrupt JSON: kata hua, peeche kachra, do JSON — sab rukta hai, purana data byte-identical', () => {
  const storage = fakeStorage();
  seedOld(storage);
  const before = snapshot(storage);
  const whole = backupText(goodSections());
  const cases = [
    whole.slice(0, 40),
    whole.slice(0, Math.floor(whole.length / 2)),
    whole.slice(0, -1),
    `${whole} kachra`,
    `${whole}${whole}`,
    `${whole}\u0000`,
    '{"kind":"kheluma-pilot-backup",}',
    "{'kind':'kheluma-pilot-backup'}",
    '\uFEFF\uFEFF' + whole, // do BOM = kachra, ek BOM neeche chalega
  ];
  for (const text of cases) {
    const result = tryRestoreFile(text, storage);
    assert.equal(result.ok, false, text.slice(0, 60));
    assert.equal(result.code, 'not-json', text.slice(0, 60));
    assert.match(result.message, DEVANAGARI);
    assert.equal(snapshot(storage), before, 'purana data nahi badla');
  }
  // Aas-paas ki whitespace aur ek BOM (kuch editor lagate hain) sahi file hai.
  for (const text of [`  \n${whole}\n`, `\uFEFF${whole}`]) {
    const fresh = fakeStorage();
    assert.equal(tryRestoreFile(text, fresh).ok, true);
    assert.equal(loadTally(fresh).tried, 9);
  }
});

test('text hi nahi / bahut badi file: sahi code, Hindi error, hadd exact', () => {
  for (const bad of [null, undefined, 42, true, {}, []]) {
    const parsed = parseBackup(bad, 'hi');
    assert.equal(parsed.ok, false);
    assert.equal(parsed.code, 'not-json', String(bad)); // "bahut badi" jhooth nahi
    assert.match(parsed.message, DEVANAGARI);
  }
  // Exact hadd par sahi backup chalta hai, ek akshar zyada to too-big —
  // chahe zyada hissa sirf whitespace/extra pad hi kyun na ho.
  const base = backupText(goodSections(), { pad: '' });
  const exact = backupText(goodSections(), {
    pad: 'x'.repeat(MAX_BACKUP_CHARS - base.length),
  });
  assert.equal(exact.length, MAX_BACKUP_CHARS);
  assert.equal(parseBackup(exact).ok, true);
  assert.equal(parseBackup(`${exact} `).code, 'too-big');
  const bigPad = backupText(goodSections(), { pad: 'x'.repeat(MAX_BACKUP_CHARS) });
  const parsed = parseBackup(bigPad, 'hi');
  assert.equal(parsed.code, 'too-big');
  assert.match(parsed.message, /बहुत बड़ी/);
  // Gehri nesting crash nahi karti: extra field girta hai ya file rukti hai.
  const deepPad =
    `{"kind":"${BACKUP_KIND}","version":1,"pad":${'['.repeat(5000)}${']'.repeat(5000)},` +
    '"sections":{"tally":{"version":1,"tally":{"tried":1}}}}';
  assert.equal(parseBackup(deepPad).ok, true);
  assert.equal(parseBackup('['.repeat(50000) + ']'.repeat(50000)).ok, false);
});

test('version matrix: top-level aur section-level, galat type bhi', () => {
  const tallyOnly = { tally: goodSections().tally };
  const topCases = [
    [-1, 'not-backup'],
    [0, null], // purana version chalta hai (Wave 28 test detail mein)
    [1, null],
    [2, 'too-new'],
    [99, 'too-new'],
    [1.5, 'not-backup'],
    ['1', 'not-backup'],
    [null, 'not-backup'],
    [true, 'not-backup'],
  ];
  for (const [version, code] of topCases) {
    const parsed = parseBackup(
      JSON.stringify({ kind: BACKUP_KIND, version, sections: tallyOnly }),
    );
    assert.equal(parsed.ok, code === null, `version ${String(version)}`);
    if (code) assert.equal(parsed.code, code, `version ${String(version)}`);
  }
  // Kind exact chahiye: case/space badla to doosri file hai.
  for (const kind of ['Kheluma-Pilot-Backup', ' kheluma-pilot-backup', 'kheluma-pilot-backup ']) {
    assert.equal(
      parseBackup(JSON.stringify({ kind, version: 1, sections: tallyOnly })).code,
      'not-backup',
      kind,
    );
  }
  // Section version: gayab/0/1 chalta hai, baaki sab section-bad.
  for (const [version, ok] of [
    [undefined, true],
    [0, true],
    [1, true],
    [2, false],
    ['1', false],
    [null, false],
    [1.5, false],
  ]) {
    const section = { tally: { tried: 2 } };
    if (version !== undefined) section.version = version;
    const parsed = parseBackup(backupText({ tally: section }));
    assert.equal(parsed.ok, ok, `section version ${String(version)}`);
    if (!ok) assert.equal(parsed.code, 'section-bad');
  }
});

test('ek section kharab ho to baaki bhi restore nahi hote — teeno ki baari, purana data byte-identical', () => {
  const badByKey = {
    tracker: { version: 1, session: { creatorCode: 'NAKLI-NAAM', startedAt: T0 } },
    tally: { version: 1, tally: { tried: 'bahut', published: 7 } },
    feedback: { version: 1, feedback: { rating: 99, returnAgain: true } },
  };
  for (const badKey of Object.keys(badByKey)) {
    const storage = fakeStorage();
    seedOld(storage);
    const before = snapshot(storage);
    const sections = { ...goodSections(), [badKey]: badByKey[badKey] };
    // Page flow (parse pehle):
    const viaFile = tryRestoreFile(backupText(sections), storage);
    assert.equal(viaFile.ok, false, badKey);
    assert.equal(viaFile.code, 'section-bad', badKey);
    assert.match(viaFile.message, /आधा (restore|रीस्टोर) नहीं होगा/, badKey);
    assert.equal(snapshot(storage), before, `${badKey}: kuch nahi badla`);
    // parseBackup bypass karke seedha restoreBackup bhi aadha nahi karta:
    const direct = restoreBackup(
      { kind: BACKUP_KIND, version: BACKUP_VERSION, sections },
      storage,
    );
    assert.equal(direct.ok, false, badKey);
    assert.equal(direct.reason, 'section-bad', badKey);
    assert.deepEqual(direct.restored, [], badKey);
    assert.deepEqual(direct.failed, [badKey], badKey);
    assert.equal(snapshot(storage), before, `${badKey}: direct bhi kuch nahi badla`);
  }
  // Section ki shape hi galat (null/string/array/number) — har section par.
  for (const key of ['tracker', 'tally', 'feedback']) {
    for (const value of [null, 'x', 42, [], true]) {
      const sections = { ...goodSections(), [key]: value };
      assert.equal(parseBackup(backupText(sections)).code, 'section-bad', `${key}=${value}`);
    }
  }
});

test('tracker galat-type data chupke se empty nahi hota — har kharab field poori file rokta hai', () => {
  const good = goodSections().tracker.session;
  const badSessions = [
    { ...good, creatorCode: 'NAKLI-NAAM' },
    { ...good, creatorCode: 'C-11' },
    { ...good, creatorCode: 3 },
    { ...good, startedAt: 'kal' },
    { ...good, startedAt: -5 },
    { ...good, startedAt: T0 + 0.5 },
    { ...good, startedAt: 9999999999999999 }, // saal 2100 se aage = corrupt ghadi
    { ...good, stoppedAt: T0 - MIN }, // khatm shuru se pehle
    { ...good, accumulatedMs: 'das minute' },
    { ...good, accumulatedMs: 13 * 60 * MIN }, // 12 ghante ki hadd se zyada
    { ...good, nextSeq: 0 },
    { ...good, nextSeq: 'teen' },
    { ...good, milestones: 'publish ho gaya' },
    { ...good, milestones: { publish: { atMs: 'nau minute', seq: 2 } } },
    { ...good, milestones: { publish: { atMs: 9 * MIN, seq: 'do' } } },
    { ...good, help: 'ek baar madad maangi' },
    { ...good, help: [{ atMs: MIN, seq: 1, note: 'x'.repeat(121) }] },
    { ...good, help: Array.from({ length: 101 }, () => ({ atMs: MIN, seq: 1, note: '' })) },
    // Shuru hi nahi hua, par milestone hai — sanitizer mita deta, file rukegi:
    { creatorCode: 'C-01', startedAt: null, milestones: { publish: { atMs: MIN, seq: 1 } } },
    { creatorCode: 'C-01', startedAt: null, help: [{ atMs: MIN, seq: 1, note: '' }] },
  ];
  for (const session of badSessions) {
    const sections = { ...goodSections(), tracker: { version: 1, session } };
    assert.equal(
      parseBackup(backupText(sections)).code,
      'section-bad',
      JSON.stringify(session).slice(0, 80),
    );
  }
  // Hadd ke andar wala sach chalta hai: 100 madad, 120 akshar note.
  const atLimit = {
    ...good,
    help: Array.from({ length: 100 }, () => ({ atMs: MIN, seq: 1, note: 'x'.repeat(120) })),
  };
  assert.equal(
    parseBackup(backupText({ tracker: { version: 1, session: atLimit } })).ok,
    true,
  );
  // Khaali session (code chuna, shuru nahi) asli haalat hai, kharab nahi —
  // confirm summary mein code dikhta hai, isliye ye restore hota hai.
  const empty = parseBackup(
    backupText({ tracker: { version: 1, session: { creatorCode: 'C-02' } } }),
  );
  assert.equal(empty.ok, true);
  assert.equal(empty.backup.sections.tracker.session.creatorCode, 'C-02');
  assert.equal(empty.backup.sections.tracker.session.startedAt, null);
});

test('tally/feedback galat-type data zero/reject ka sach: tally rukta hai, feedback rukta hai', () => {
  const badTallies = [
    { tried: 'bahut' },
    { tried: -1 },
    { tried: 1.9 },
    { tried: 1000001 }, // MAX_TALLY_COUNT se zyada
    { tried: null },
    { tried: {} },
    { tried: 5, realPhonePass: 'haan' },
  ];
  for (const tally of badTallies) {
    assert.equal(
      parseBackup(backupText({ tally: { version: 1, tally } })).code,
      'section-bad',
      JSON.stringify(tally),
    );
  }
  // Hadd exact aur partial tally (purana record) chalta hai, gayab count 0.
  assert.equal(
    parseBackup(backupText({ tally: { version: 1, tally: { tried: 1000000 } } })).ok,
    true,
  );
  const partial = parseBackup(backupText({ tally: { version: 1, tally: { tried: 5 } } }));
  assert.equal(partial.ok, true);
  assert.deepEqual(partial.backup.sections.tally.tally, {
    tried: 5, published: 0, shared: 0, returned: 0, paid: 0, realPhonePass: false,
  });
  const badFeedbacks = [
    { rating: 0, returnAgain: true },
    { rating: 6, returnAgain: true },
    { rating: 4.5, returnAgain: true },
    { rating: '5', returnAgain: true },
    { rating: 5, returnAgain: 'shayad' },
    { rating: 5, returnAgain: true, easy: 'x'.repeat(501) },
    { rating: 5, returnAgain: true, phoneModel: 'x'.repeat(61) },
    { rating: 5, returnAgain: true, easy: 42 },
  ];
  for (const feedback of badFeedbacks) {
    const sections = { ...goodSections(), feedback: { version: 1, feedback } };
    assert.equal(
      parseBackup(backupText(sections)).code,
      'section-bad',
      JSON.stringify(feedback).slice(0, 60),
    );
  }
});

test('extra field har level par girta hai, prototype pollution nahi hota', () => {
  const text =
    `{"kind":"${BACKUP_KIND}","version":1,"exportedAt":"${EXPORTED_AT}",` +
    '"name":"NAKLI-NAAM","phone":"NAKLI-PHONE","email":"nakli@example.invalid",' +
    '"__proto__":{"polluted":"yes"},"constructor":{"polluted":"yes"},' +
    '"sections":{' +
    '"tracker":{"version":1,"name":"NAKLI-NAAM","session":{"creatorCode":"C-01",' +
    `"startedAt":${T0},"stoppedAt":null,"accumulatedMs":0,` +
    '"milestones":{"publish":{"atMs":60000,"seq":1,"name":"NAKLI-NAAM"}},' +
    '"help":[{"atMs":1000,"seq":2,"note":"madad","phone":"NAKLI-PHONE"}],' +
    '"nextSeq":3,"email":"nakli@example.invalid"}},' +
    '"tally":{"version":1,"tally":{"tried":2,"name":"NAKLI-NAAM","__proto__":{"polluted":"yes"}}},' +
    '"feedback":{"version":1,"feedback":{"rating":5,"returnAgain":true,"name":"NAKLI-NAAM"}},' +
    '"secretSection":{"name":"NAKLI-NAAM"},"__proto__":{"polluted":"yes"}}}';
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.present, ['tracker', 'tally', 'feedback']);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  const storage = fakeStorage();
  assert.equal(restoreBackup(parsed.backup, storage).ok, true);
  const allStored = [...storage.map.values()].join('\n');
  assert.doesNotMatch(allStored, /NAKLI|nakli@example|polluted|secretSection/);
  assert.doesNotMatch(serializeBackup(parsed.backup), /NAKLI|nakli@example|polluted/);
});

test('naam/phone smuggling: timestamp fieldon se bhi persist nahi hota', () => {
  const sections = goodSections();
  sections.feedback.savedAt = 'NAKLI-PHONE-000';
  const parsed = parseBackup(backupText(sections, { exportedAt: 'NAKLI-NAAM' }));
  assert.equal(parsed.ok, true); // data restore hota hai, smuggled string nahi
  assert.equal(parsed.backup.exportedAt, null);
  assert.equal('savedAt' in parsed.backup.sections.feedback, false);
  const storage = fakeStorage();
  assert.equal(restoreBackup(parsed.backup, storage).ok, true);
  assert.doesNotMatch([...storage.map.values()].join('\n'), /NAKLI/);
  // Restore par savedAt asli ISO stamp banta hai, smuggled wala nahi.
  const stored = JSON.parse(storage.getItem(FEEDBACK_STORAGE_KEY));
  assert.match(stored.savedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  // Galat calendar timestamp bhi girta hai, sahi ISO rakha jaata hai.
  for (const bad of ['2026-13-28T10:00:00Z', '2026-12-28T99:00:00Z', '2026-12-28', 12345, {}]) {
    const p = parseBackup(backupText({ tally: goodSections().tally }, { exportedAt: bad }));
    assert.equal(p.backup.exportedAt, null, JSON.stringify(bad));
  }
  assert.equal(
    parseBackup(backupText({ tally: goodSections().tally })).backup.exportedAt,
    EXPORTED_AT,
  );
  // Export taraf bhi: caller galat nowIso de to file mein wahi nahi jaata.
  const storage2 = fakeStorage();
  seedOld(storage2);
  const built = buildBackup(storage2, 'NAKLI-NAAM');
  assert.match(built.backup.exportedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.doesNotMatch(serializeBackup(built.backup), /NAKLI/);
});

test('duplicate keys: aakhiri value jeet-ti hai (JSON.parse sach), sanitizer wahi dekhta hai', () => {
  const tally = '"tally":{"version":1,"tally":{"tried":2}}';
  // version pehle naya, phir sahi — sahi jeet-ta hai:
  assert.equal(
    parseBackup(`{"kind":"${BACKUP_KIND}","version":99,"version":1,"sections":{${tally}}}`).ok,
    true,
  );
  // version pehle sahi, phir naya — naya jeet-ta hai, file rukti hai:
  assert.equal(
    parseBackup(`{"kind":"${BACKUP_KIND}","version":1,"version":99,"sections":{${tally}}}`).code,
    'too-new',
  );
  // Section pehle sahi, phir kharab — kharab jeet-ta hai, aadha restore nahi:
  const badTally = '"tally":{"version":99,"tally":{"tried":2}}';
  assert.equal(
    parseBackup(`{"kind":"${BACKUP_KIND}","version":1,"sections":{${tally},${badTally}}}`).code,
    'section-bad',
  );
  // Smuggled pehle, saaf baad mein — saaf jeet-ta hai, naam kahin nahi:
  const smuggledFirst =
    `{"kind":"${BACKUP_KIND}","version":1,"sections":{` +
    '"tally":{"version":1,"tally":{"tried":2,"name":"NAKLI-NAAM"}},' +
    `${tally}}}`;
  const parsed = parseBackup(smuggledFirst);
  assert.equal(parsed.ok, true);
  assert.doesNotMatch(serializeBackup(parsed.backup), /NAKLI/);
  // Duplicate rating: aakhiri (kharab) jeet-ta hai.
  const dupRating =
    `{"kind":"${BACKUP_KIND}","version":1,"sections":{"feedback":{"version":1,` +
    '"feedback":{"rating":5,"rating":99,"returnAgain":true}}}}';
  assert.equal(parseBackup(dupRating).code, 'section-bad');
});

test('storage beech mein fail ho to rollback: purana data byte-identical, teeno key ki baari', () => {
  const keyBySection = {
    tracker: TRACKER_STORAGE_KEY,
    tally: TALLY_STORAGE_KEY,
    feedback: FEEDBACK_STORAGE_KEY,
  };
  const order = ['tracker', 'tally', 'feedback'];
  for (const failSection of order) {
    const storage = fakeStorage();
    seedOld(storage);
    const before = snapshot(storage);
    storage.failKeys.add(keyBySection[failSection]);
    const parsed = parseBackup(backupText(goodSections()));
    assert.equal(parsed.ok, true);
    const result = restoreBackup(parsed.backup, storage);
    assert.equal(result.ok, false, failSection);
    assert.equal(result.reason, 'storage-error', failSection);
    assert.deepEqual(result.failed, [failSection], failSection);
    assert.deepEqual(result.restored, [], `${failSection}: net kuch restore nahi`);
    assert.deepEqual(
      result.rolledBack,
      order.slice(0, order.indexOf(failSection)),
      failSection,
    );
    assert.deepEqual(result.rollbackFailed, [], failSection);
    assert.equal(snapshot(storage), before, `${failSection}: purana data waisa hi`);
    // Fail hat-te hi wahi file poori restore hoti hai (file kharab nahi thi).
    storage.failKeys.clear();
    assert.equal(restoreBackup(parsed.backup, storage).ok, true, failSection);
    assert.equal(loadSession(storage).creatorCode, 'C-01');
    assert.equal(loadTally(storage).tried, 9);
    assert.equal(loadFeedback(storage).rating, 5);
  }
  // Khaali browser mein fail: likha hua section hat jaata hai, aadha nahi bachta.
  const fresh = fakeStorage();
  fresh.failKeys.add(FEEDBACK_STORAGE_KEY);
  const parsed = parseBackup(backupText(goodSections()));
  const result = restoreBackup(parsed.backup, fresh);
  assert.equal(result.ok, false);
  assert.deepEqual(result.rolledBack, ['tracker', 'tally']);
  assert.equal(fresh.map.size, 0);
});

test('rollback bhi fail ho to sach report hota hai, jhoothi safai nahi', () => {
  const map = new Map();
  let trackerWrites = 0;
  const storage = {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (k === TALLY_STORAGE_KEY) throw new Error('quota (nakli)');
      if (k === TRACKER_STORAGE_KEY && ++trackerWrites > 1) {
        throw new Error('rollback bhi fail (nakli)');
      }
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
  // Purana tracker haath se (seed wala write gin-ti bigaad dega).
  map.set(
    TRACKER_STORAGE_KEY,
    JSON.stringify({ version: 1, session: { creatorCode: 'C-03', startedAt: T0 } }),
  );
  const parsed = parseBackup(backupText(goodSections()));
  const result = restoreBackup(parsed.backup, storage);
  assert.equal(result.ok, false);
  assert.deepEqual(result.failed, ['tally']);
  assert.deepEqual(result.rollbackFailed, ['tracker']);
  assert.deepEqual(result.restored, ['tracker']); // sach: tracker naya data par atka hai
  assert.equal(loadSession(storage).creatorCode, 'C-01');
});

test('snapshot hi na mile to likhna shuru hi nahi hota', () => {
  let writes = 0;
  const storage = {
    getItem: () => {
      throw new Error('storage band (nakli)');
    },
    setItem: () => {
      writes += 1;
    },
    removeItem: () => {
      writes += 1;
    },
  };
  const parsed = parseBackup(backupText(goodSections()));
  const result = restoreBackup(parsed.backup, storage);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'storage-error');
  assert.deepEqual(result.restored, []);
  assert.deepEqual(result.failed, ['tracker', 'tally', 'feedback']);
  assert.equal(writes, 0);
});

test('restore ke baad export round-trip identical: fresh browser, purane data ke upar, do baar', () => {
  const from = fakeStorage();
  seedOld(from);
  const first = buildBackup(from, EXPORTED_AT).backup;
  const text = serializeBackup(first);

  // Fresh browser: raw storage bhi identical, re-export bhi identical.
  const fresh = fakeStorage();
  assert.equal(tryRestoreFile(text, fresh).ok, true);
  assert.equal(snapshot(fresh), snapshot(from));
  const second = buildBackup(fresh, EXPORTED_AT).backup;
  assert.deepEqual(second, first);
  assert.equal(serializeBackup(second), text);

  // Alag purane data ke upar restore: sections source jaise hi.
  const over = fakeStorage();
  const parsed = parseBackup(backupText(goodSections()));
  assert.equal(restoreBackup(parsed.backup, over).ok, true);
  saveTally({ tried: 1, published: 0, shared: 0, returned: 0, paid: 0 }, over);
  assert.equal(tryRestoreFile(text, over).ok, true);
  assert.deepEqual(buildBackup(over, EXPORTED_AT).backup, first);

  // Doosra round bhi stable: identical ka identical.
  const again = fakeStorage();
  assert.equal(tryRestoreFile(serializeBackup(second), again).ok, true);
  assert.equal(serializeBackup(buildBackup(again, EXPORTED_AT).backup), text);
});

test('legacy version 0 restore ke baad export naya shape, phir round-trip stable', () => {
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
  const storage = fakeStorage();
  assert.equal(tryRestoreFile(legacy, storage).ok, true);
  // Feedback mein savedAt nahi tha — restore asli ISO stamp lagata hai,
  // isliye pehla export legacy file jaisa nahi, par uske baad stable hai.
  const exported = buildBackup(storage, EXPORTED_AT).backup;
  assert.equal(exported.version, BACKUP_VERSION);
  assert.match(exported.sections.feedback.savedAt, /^\d{4}-\d{2}-\d{2}T/);
  const text = serializeBackup(exported);
  const fresh = fakeStorage();
  assert.equal(tryRestoreFile(text, fresh).ok, true);
  assert.equal(serializeBackup(buildBackup(fresh, EXPORTED_AT).backup), text);
  assert.equal(snapshot(fresh), snapshot(storage));
});

test('stored garbage-type record export mein corrupt bolkar skipped, baaki backup banta hai', () => {
  const storage = fakeStorage();
  seedOld(storage);
  // JSON sahi hai par type kharab — pehle ye empty session bankar
  // backup mein chala jaata tha, ab corrupt sach bolta hai.
  storage.setItem(
    TRACKER_STORAGE_KEY,
    JSON.stringify({ version: 1, session: { creatorCode: 'NAKLI-NAAM', startedAt: 'kal' } }),
  );
  storage.setItem(
    TALLY_STORAGE_KEY,
    JSON.stringify({ version: 1, tally: { tried: 'bahut' } }),
  );
  const inspected = inspectPilotData(storage);
  assert.equal(inspected.sections.tracker.state, 'corrupt');
  assert.equal(inspected.sections.tally.state, 'corrupt');
  assert.equal(inspected.sections.feedback.state, 'present');
  const built = buildBackup(storage, EXPORTED_AT);
  assert.equal(built.ok, true);
  assert.deepEqual(built.present, ['feedback']);
  assert.deepEqual(built.skipped, ['tracker', 'tally']);
  assert.doesNotMatch(serializeBackup(built.backup), /NAKLI/);
});

test('restoreBackup khaali/unknown/no-storage shape sach bolte hain, kuch likhte nahi', () => {
  const storage = fakeStorage();
  seedOld(storage);
  const before = snapshot(storage);
  for (const backup of [null, undefined, {}, { sections: null }, { sections: [] }, { sections: {} }, { sections: { unknown: {} } }]) {
    const result = restoreBackup(backup, storage);
    assert.equal(result.ok, false, JSON.stringify(backup));
    assert.deepEqual(result.restored, []);
  }
  assert.equal(snapshot(storage), before);
  const noStorage = restoreBackup(parseBackup(backupText(goodSections())).backup, null);
  assert.deepEqual(noStorage, {
    ok: false, reason: 'no-storage', restored: [], failed: [],
  });
  // Unknown section ke saath sahi section restore hota hai, unknown ignore.
  const mixed = restoreBackup(
    { sections: { unknown: { name: 'NAKLI-NAAM' }, tally: goodSections().tally } },
    storage,
  );
  assert.equal(mixed.ok, true);
  assert.deepEqual(mixed.restored, ['tally']);
  assert.doesNotMatch([...storage.map.values()].join('\n'), /NAKLI/);
});

test('har error code ka Hindi message Devanagari mein, restore na hone ka sach saath', () => {
  const cases = [
    ['x'.repeat(MAX_BACKUP_CHARS + 1), 'too-big'],
    ['ye json nahi', 'not-json'],
    [JSON.stringify({ hello: 'world' }), 'not-backup'],
    [backupText(goodSections(), { version: 99 }), 'too-new'],
    [backupText({}), 'empty'],
    [backupText({ feedback: { version: 1, feedback: { rating: 99, returnAgain: true } } }), 'section-bad'],
  ];
  for (const [text, code] of cases) {
    const parsed = parseBackup(text, 'hi');
    assert.equal(parsed.ok, false, code);
    assert.equal(parsed.code, code);
    assert.match(parsed.message, DEVANAGARI, code);
    if (code !== 'too-big') {
      assert.match(parsed.message, /कुछ (restore|रीस्टोर) नहीं हुआ|पुराना (data|डेटा)/, code);
    }
  }
});
