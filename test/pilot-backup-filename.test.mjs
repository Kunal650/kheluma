// Wave 30 Task 213 tests: pilot backup file ka naam Hindi-friendly.
// Naam ASCII hai (kheluma-pilot-backup-YYYY-MM-DD.json) taaki har
// phone/filesystem par bina gadbad khule; Hindi samjhaya page par
// jaata hai (naam kya hoga, Downloads folder mein milegi).
// Restore naam par nirbhar nahi: purana naam, badla naam, galat
// extension — content sahi to restore; sahi naam, galat content
// to reject. Naam result/message mein kabhi leak nahi hota.
// Asli phone par download/Downloads jagah UNTESTED hai
// (docs/PILOT-BACKUP-HINDI.md) — ye tests Node logic + page/docs
// wiring pin karte hain, phone ka daava nahi. Test data nakli hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BACKUP_FILENAME_RE,
  BACKUP_LABELS,
  backupFilename,
  describeBackupFilename,
  buildBackup,
  serializeBackup,
  parseBackupFile,
  restoreBackup,
} from '../src/pilot-backup.js';
import { saveTally, loadTally } from '../src/scorecard-tally.js';
import { saveFeedback, loadFeedback } from '../src/feedback.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-backup.html');
const docs = read('docs/PILOT-BACKUP-HINDI.md');
const DEVANAGARI = /[\u0900-\u097F]/;

function fakeStorage() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function backupText() {
  const from = fakeStorage();
  saveTally(
    { tried: 3, published: 2, shared: 1, returned: 0, paid: 0, realPhonePass: false },
    from,
  );
  saveFeedback(
    { rating: 4, easy: '', hard: '', phoneModel: '', returnAgain: true },
    from,
    '2026-12-28T10:00:00.000Z',
  );
  return serializeBackup(buildBackup(from).backup);
}

test('filename pattern: ASCII, taareekh naam mein, padding sahi', () => {
  assert.equal(
    backupFilename(new Date(2026, 11, 28)),
    'kheluma-pilot-backup-2026-12-28.json',
  );
  // Ek-ank mahina/din par zero padding, pattern hamesha wahi.
  assert.equal(
    backupFilename(new Date(2027, 0, 5)),
    'kheluma-pilot-backup-2027-01-05.json',
  );
  // Leap day bhi pattern mein.
  assert.equal(
    backupFilename(new Date(2028, 1, 29)),
    'kheluma-pilot-backup-2028-02-29.json',
  );
  for (const d of [new Date(2026, 11, 28), new Date(2027, 0, 5), new Date()]) {
    const name = backupFilename(d);
    assert.match(name, BACKUP_FILENAME_RE, name);
    // Sirf chhote ASCII akshar/ank/hyphen/dot — koi space,
    // Devanagari ya personal cheez naam mein nahi ja sakti.
    assert.match(name, /^[a-z0-9.-]+$/, name);
    assert.doesNotMatch(name, DEVANAGARI);
  }
  // Galat date do to aaj ki taareekh wala sahi naam banta hai,
  // NaN/undefined naam mein kabhi nahi ghusta.
  for (const bad of [new Date('galat'), '2026-12-28', null, 12345]) {
    const name = backupFilename(bad);
    assert.match(name, BACKUP_FILENAME_RE, String(bad));
    assert.doesNotMatch(name, /NaN|undefined/);
  }
});

test('page par Hindi hint: exact naam + Downloads folder, teeno bhasha', () => {
  const date = new Date(2026, 11, 28);
  const hi = describeBackupFilename(date, 'hi');
  assert.match(hi, DEVANAGARI);
  assert.match(hi, /फ़ाइल का नाम ऐसा होगा: kheluma-pilot-backup-2026-12-28\.json/);
  assert.match(hi, /Downloads \(डाउनलोड\) फ़ोल्डर/);
  assert.match(hi, /अंग्रेज़ी अक्षरों/); // ASCII kyun, Hindi mein wajah
  const en = describeBackupFilename(date, 'en');
  assert.match(en, /kheluma-pilot-backup-2026-12-28\.json/);
  assert.match(en, /Downloads folder/);
  assert.doesNotMatch(en, DEVANAGARI);
  const hinglish = describeBackupFilename(date, 'hinglish');
  assert.match(hinglish, /File ka naam aisa hoga: kheluma-pilot-backup-2026-12-28\.json/);
  assert.match(hinglish, /Downloads folder me milegi/);
  assert.doesNotMatch(hinglish, DEVANAGARI);
  // Galat bhasha par Hindi default.
  assert.equal(describeBackupFilename(date, 'galat'), hi);
  // Restore naam-hint labels bhi teeno bhasha mein, Hindi Devanagari.
  assert.match(BACKUP_LABELS.hi.restoreNameHint, /नाम बदला हुआ हो या पुराना नाम/);
  assert.match(BACKUP_LABELS.hi.restoreNameHint, /अंदर का डेटा जाँचा जाता है/);
  assert.match(BACKUP_LABELS.hi.downloaded, /Downloads/);
});

test('restore naam par nirbhar nahi: purana/badla/galat naam, content sahi to restore', () => {
  const text = backupText();
  const names = [
    'kheluma-pilot-backup-2026-12-28.json', // aaj ka naam
    'kheluma-pilot-backup.json', // purana naam, bina taareekh
    'kheluma-pilot-backup-2026-12-28 (1).json', // browser ka joda (1)
    'meri-file.json', // badla hua naam
    'पायलट-बैकअप.json', // Devanagari naam
    'backup.txt', // galat extension
    'backup', // bina extension
    'photo.jpg', // bilkul galat naam, content sahi
    '', // khaali naam
    undefined, // naam hai hi nahi
  ];
  for (const name of names) {
    const parsed = parseBackupFile({ name, text }, 'hi');
    assert.equal(parsed.ok, true, String(name));
    assert.deepEqual(parsed.present, ['tally', 'feedback'], String(name));
    const to = fakeStorage();
    assert.equal(restoreBackup(parsed.backup, to).ok, true, String(name));
    assert.equal(loadTally(to).tried, 3, String(name));
    assert.equal(loadFeedback(to).rating, 4, String(name));
  }
});

test('sahi naam, galat content: reject — naam bharosa nahi hai', () => {
  const goodName = 'kheluma-pilot-backup-2026-12-28.json';
  for (const text of ['ye json nahi hai', '{"hello":"world"}', '']) {
    const parsed = parseBackupFile({ name: goodName, text }, 'hi');
    assert.equal(parsed.ok, false, text);
    assert.match(parsed.message, DEVANAGARI);
  }
  // File hi nahi / text nahi — Hindi error, crash nahi.
  for (const file of [null, undefined, {}, { name: goodName }, 'string', 42]) {
    const parsed = parseBackupFile(file, 'hi');
    assert.equal(parsed.ok, false, String(file));
    assert.match(parsed.message, DEVANAGARI);
  }
});

test('file naam mein personal cheez ho to result/message mein leak nahi hoti', () => {
  const text = backupText();
  const secretName = 'KoiNaam-0000000000-backup.json'; // nakli naam/number
  const parsed = parseBackupFile({ name: secretName, text }, 'hi');
  assert.equal(parsed.ok, true);
  assert.doesNotMatch(JSON.stringify(parsed), /KoiNaam|0000000000/);
  const to = fakeStorage();
  restoreBackup(parsed.backup, to);
  for (const value of to.map.values()) {
    assert.doesNotMatch(value, /KoiNaam|0000000000/);
  }
  // Galat content par error mein bhi naam nahi aata.
  const bad = parseBackupFile({ name: secretName, text: 'galat' }, 'hi');
  assert.equal(bad.ok, false);
  assert.doesNotMatch(bad.message, /KoiNaam|0000000000/);
});

test('page wiring: Hindi naam-hint, restore hint, naam-independent picker', () => {
  // Static Hindi hint (JS se pehle bhi sach dikhe) + pattern.
  assert.match(html, /id="filename-hint"/);
  assert.match(html, /फ़ाइल का नाम ऐसा होगा:\s*kheluma-pilot-backup-YYYY-MM-DD\.json/);
  assert.match(html, /Downloads \(डाउनलोड\)\s*फ़ोल्डर में मिलेगी/);
  assert.match(html, /id="restore-name-hint"/);
  assert.match(html, /नाम बदला हुआ हो या\s*पुराना नाम हो, तब भी रीस्टोर चलेगा/);
  // JS exact aaj-wala naam aur bhasha ke hisaab se hint bharta hai.
  assert.match(html, /describeBackupFilename\(new Date\(\), lang\)/);
  assert.match(html, /labels\.restoreNameHint/);
  // Download naam ek hi variable se: a.download aur status dono.
  assert.match(html, /const filename = backupFilename\(\);/);
  assert.match(html, /a\.download = filename;/);
  assert.match(html, /labels\.downloaded\} \(\$\{filename\}\)/);
  // Restore parseBackupFile se, naam jaanch mein nahi jaata;
  // picker par accept pabandi nahi (badla naam chuna ja sakta hai).
  assert.match(html, /parseBackupFile\(\{ name: file\.name, text \}, lang\)/);
  assert.doesNotMatch(html, /<input type="file"[^>]*accept=/);
  // Safeguarding/sach board barkarar.
  assert.match(html, /users 0 · revenue ₹0 · cost ₹0/);
  assert.match(html, /कहीं upload नहीं होती/);
});

test('docs: naam wala hissa, Downloads, badla naam restore, UNTESTED sach', () => {
  assert.match(docs, /## फ़ाइल का नाम — Hindi में समझो/);
  assert.match(docs, /kheluma-pilot-backup-YYYY-MM-DD\.json/);
  assert.match(docs, /Downloads \(डाउनलोड\) फ़ोल्डर/);
  assert.match(docs, /अंग्रेज़ी अक्षरों \(ASCII\)/);
  assert.match(docs, /नाम बदल भी दो तो restore चलेगा/);
  assert.match(docs, /सही नाम वाली ग़लत file/);
  assert.match(docs, /नाम या फ़ोन नंबर कभी नहीं/);
  assert.match(docs, /UNTESTED/);
  assert.match(docs, /users 0 · revenue ₹0 · cost ₹0 · pilot gate/);
  assert.doesNotMatch(docs, /https?:\/\//);
});
