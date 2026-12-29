// Task 148 tests: backup/export reminder — share ke baad ya play
// session khatam par Hindi reminder, dismiss yaad rahe, backup ke
// baad usi version par dobara na poochhe, existing export/share wired.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BACKUP_REMINDER_KEY,
  BACKUP_REMINDER_LABELS,
  backupReminderLabels,
  gameFingerprint,
  readBackupState,
  dismissBackupReminder,
  noteBackupDone,
  shouldShowBackupReminder,
  renderBackupReminder,
} from '../src/backup-reminder.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const game = (name = 'मेरी गली') => ({ name, width: 16, height: 9, entities: [] });
function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('148 labels: teeno bhasha, Hindi default, sach sandesh (sirf isi phone/browser)', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const L = backupReminderLabels(lang);
    for (const key of ['aria', 'json', 'html', 'later', 'dismiss']) assert.ok(L[key]?.trim(), `${lang}.${key}`);
    const msg = L.message('मेरी गली');
    assert.match(msg, /मेरी गली/, `${lang} naam dikhaye`);
    assert.match(msg, /JSON/); assert.match(msg, /HTML/);
    assert.match(msg, /backup|बैकअप/i);
  }
  assert.match(backupReminderLabels('hi').message('X'), /सिर्फ़ इसी फ़ोन\/ब्राउज़र में है/);
  assert.equal(backupReminderLabels('hi').dismiss, 'दोबारा मत दिखाओ');
  assert.doesNotMatch(backupReminderLabels('hinglish').message('X'), /[ऀ-ॿ]/);
  assert.equal(backupReminderLabels('xx'), BACKUP_REMINDER_LABELS.hi);
  assert.equal(backupReminderLabels(undefined), BACKUP_REMINDER_LABELS.hi);
  assert.ok(Object.isFrozen(BACKUP_REMINDER_LABELS.hi));
});

test('148 fingerprint: wahi game wahi, badla game alag, kharab input khaali', () => {
  assert.equal(gameFingerprint(game()), gameFingerprint(game()));
  assert.notEqual(gameFingerprint(game()), gameFingerprint(game('दूसरा')));
  for (const bad of [null, undefined, 42, 'x', []]) {
    // Array object hai: JSON banta hai, par game nahi — sirf crash na ho.
    assert.equal(typeof gameFingerprint(bad), 'string');
  }
  assert.equal(gameFingerprint(null), '');
  const circular = {}; circular.self = circular;
  assert.equal(gameFingerprint(circular), '');
});

test('148 faisla: share par dikhao, session-end par sirf edited ho to', () => {
  const storage = fakeStorage();
  assert.deepEqual(shouldShowBackupReminder({ storage, game: game(), trigger: 'share' }),
    { show: true, reason: 'share' });
  assert.deepEqual(shouldShowBackupReminder({ storage, game: game(), trigger: 'session-end', edited: true }),
    { show: true, reason: 'session-end' });
  // Sirf khelne wala (edited nahi) pareshan na ho.
  assert.deepEqual(shouldShowBackupReminder({ storage, game: game(), trigger: 'session-end' }),
    { show: false, reason: 'not-edited' });
  assert.deepEqual(shouldShowBackupReminder({ storage, game: game(), trigger: 'pagehide', edited: true }),
    { show: false, reason: 'unknown-trigger' });
  assert.equal(shouldShowBackupReminder().show, false);
});

test('148 dismiss yaad rehta hai: phir kabhi nahi, dono trigger par', () => {
  const storage = fakeStorage();
  const r = dismissBackupReminder(storage);
  assert.equal(r.dismissed, true);
  assert.equal(r.persisted, true);
  assert.equal(readBackupState(storage).dismissed, true);
  // Naya session = wahi storage, naya faisla: phir bhi chup.
  for (const trigger of ['share', 'session-end']) {
    assert.deepEqual(shouldShowBackupReminder({ storage, game: game('नया गेम'), trigger, edited: true }),
      { show: false, reason: 'dismissed' });
  }
  // Storage likh na paaye to app ki session-yaad (dismissed flag) kaam kare.
  assert.equal(shouldShowBackupReminder({ storage: fakeStorage(), game: game(), trigger: 'share', dismissed: true }).reason,
    'dismissed');
});

test('148 backup ke baad usi version par chup, game badle to phir yaad', () => {
  const storage = fakeStorage();
  const r = noteBackupDone(storage, game());
  assert.equal(r.persisted, true);
  assert.equal(r.lastBackup, gameFingerprint(game()));
  assert.deepEqual(shouldShowBackupReminder({ storage, game: game(), trigger: 'share' }),
    { show: false, reason: 'already-backed-up' });
  assert.equal(shouldShowBackupReminder({ storage, game: game('बदला हुआ'), trigger: 'share' }).show, true);
  // Dismiss aur backup ek dusre ko mitate nahi.
  dismissBackupReminder(storage);
  assert.equal(readBackupState(storage).lastBackup, gameFingerprint(game()));
  noteBackupDone(storage, game('बदला हुआ'));
  assert.equal(readBackupState(storage).dismissed, true);
});

test('148 kharab/throwing storage: throw nahi, persisted sach bolta hai', () => {
  const corrupt = fakeStorage({ [BACKUP_REMINDER_KEY]: '{kharab json' });
  assert.deepEqual(readBackupState(corrupt), { dismissed: false, lastBackup: '' });
  const foreign = fakeStorage({ [BACKUP_REMINDER_KEY]: JSON.stringify({ v: 99, dismissed: true }) });
  assert.equal(readBackupState(foreign).dismissed, false);
  const throwing = {
    getItem() { throw new Error('privacy'); },
    setItem() { throw new Error('quota'); },
  };
  assert.equal(dismissBackupReminder(throwing).persisted, false);
  assert.equal(noteBackupDone(throwing, game()).persisted, false);
  assert.equal(shouldShowBackupReminder({ storage: throwing, game: game(), trigger: 'share' }).show, true);
  assert.equal(dismissBackupReminder(undefined).persisted, false);
  assert.deepEqual(readBackupState(undefined), { dismissed: false, lastBackup: '' });
});

// --- render: fake DOM (share-notice wala pattern) -------------------
class FakeElement {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.className = '';
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this.hidden = true;
    this._textContent = '';
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  addEventListener(type, fn) { this.listeners.set(type, fn); }
  click() { this.listeners.get('click')?.(); }
  set textContent(value) { this._textContent = String(value); this.children = []; }
  get textContent() { return this._textContent; }
}
class FakeDocument {
  createElement(tagName) { return new FakeElement(tagName, this); }
}

test('148 render: Hindi sandesh + JSON/HTML/Baad me/Dobara buttons, click wired', () => {
  const doc = new FakeDocument();
  const host = doc.createElement('div');
  const clicked = [];
  const out = renderBackupReminder(host, {
    lang: 'hi', gameName: '<b>मेरी गली</b>',
    onJson: () => clicked.push('json'), onHtml: () => clicked.push('html'),
    onLater: () => clicked.push('later'), onDismiss: () => clicked.push('dismiss'),
  }, doc);
  assert.equal(out, host);
  assert.equal(host.hidden, false);
  assert.equal(host.getAttribute('lang'), 'hi');
  assert.equal(host.getAttribute('aria-label'), 'बैकअप याद दिलाना');
  assert.equal(host.children.length, 5);
  // Naam textContent se: HTML injection nahi, naam jaisa hai waisa.
  assert.match(host.children[0].textContent, /<b>मेरी गली<\/b>/);
  assert.match(host.children[0].textContent, /बैकअप डाउनलोड कर लो/);
  const buttons = host.children.slice(1);
  assert.deepEqual(buttons.map((b) => b.dataset.action),
    ['backup-json', 'backup-html', 'backup-later', 'backup-dismiss']);
  assert.deepEqual(buttons.map((b) => b.textContent),
    ['⬇ JSON बैकअप', '⬇ HTML बैकअप', 'बाद में', 'दोबारा मत दिखाओ']);
  assert.ok(buttons.every((b) => b.type === 'button'));
  assert.equal(buttons[0].className, 'primary');
  buttons.forEach((b) => b.click());
  assert.deepEqual(clicked, ['json', 'html', 'later', 'dismiss']);
  // Dobara render (bhasha badli) = replace, do banner nahi.
  renderBackupReminder(host, { lang: 'hinglish', gameName: 'X' }, doc);
  assert.equal(host.children.length, 5);
  assert.equal(host.getAttribute('lang'), 'hi-Latn');
  assert.match(host.children[0].textContent, /backup download kar lo/);
  // Khaali naam par bhi sandesh banta hai; kharab el/doc par false.
  renderBackupReminder(host, { lang: 'en', gameName: '  ' }, doc);
  assert.match(host.children[0].textContent, /Kheluma/);
  assert.equal(renderBackupReminder(null, {}, doc), false);
  assert.equal(renderBackupReminder({}, {}, doc), false);
});

test('148 wiring: banner, lazy import, share/session-end trigger, export hooks', () => {
  const html = read('index.html');
  assert.match(html, /id="backup-banner"[^>]*hidden/);
  const app = read('src/app.js');
  // Lazy hai, static import nahi (shell cap).
  assert.doesNotMatch(app, /^import[^\\n]*from '\.\/backup-reminder\.js'/m);
  assert.match(app, /import\('\.\/backup-reminder\.js'\)/);
  assert.match(app, /maybeBackupReminder\('share'\)/);
  assert.match(app, /res\.method !== 'cancelled'\) maybeBackupReminder\('share'\)/);
  assert.match(app, /maybeBackupReminder\('session-end'\)/);
  assert.match(app, /backupEdited = true/);
  // Reminder ke buttons existing export buttons ko hi chalate hain.
  assert.match(app, /onJson: \(\) => doc\.getElementById\('export'\)\?\.click\(\)/);
  assert.match(app, /onHtml: \(\) => doc\.getElementById\('export-html'\)\?\.click\(\)/);
  // Dono export success par backup note hota hai; dismiss storage mein.
  // Task 311: HTML wala note file (click) wale game par lage.
  assert.equal((app.match(/noteBackupDone\(\); \/\/ Task 148/g) || []).length, 1);
  assert.match(app, /noteBackupDone\(gameAtClick\); \/\/ Task 148 \+ 311/);
  assert.match(app, /m\.dismissBackupReminder\(localStore\)/);
  assert.match(app, /backupSnoozed = true/);
  const sw = read('sw.js');
  assert.ok(sw.includes("'./src/backup-reminder.js'"), 'sw precache mein backup-reminder');
  assert.match(read('tools/perf.js'), /'backup-reminder'/, 'lazy shell list mein');
  assert.match(read('styles.css'), /#backup-banner/);
});
