// Task 148 backup reminder: share/session-end par JSON/HTML backup yaad dilao.
export const BACKUP_REMINDER_KEY = 'kheluma-backup-reminder-v1';
export const BACKUP_REMINDER_LABELS = Object.freeze({
  hi: Object.freeze({
    aria: 'बैकअप याद दिलाना',
    message: (n) => `💾 “${n}” का backup download कर लो — गेम सिर्फ़ इसी फ़ोन/ब्राउज़र में है; data साफ़ हुआ तो जा सकता है। JSON फिर खोलने के लिए, HTML खेलने के लिए।`,
    json: '⬇ JSON backup', html: '⬇ HTML backup', later: 'बाद में', dismiss: 'दोबारा मत दिखाओ',
  }),
  en: Object.freeze({
    aria: 'Backup reminder',
    message: (n) => `💾 Download a backup of “${n}” — it lives only on this phone/browser; clearing data could lose it. JSON reopens it, HTML is playable.`,
    json: '⬇ JSON backup', html: '⬇ HTML backup', later: 'Later', dismiss: "Don't show again",
  }),
  hinglish: Object.freeze({
    aria: 'Backup reminder',
    message: (n) => `💾 “${n}” ka backup download kar lo — game sirf isi phone/browser mein hai; data saaf hua to ja sakta hai. JSON phir kholne ke liye, HTML khelne ke liye.`,
    json: '⬇ JSON backup', html: '⬇ HTML backup', later: 'Baad mein', dismiss: 'Dobara mat dikhao',
  }),
});
export function backupReminderLabels(lang) {
  return BACKUP_REMINDER_LABELS[lang] ?? BACKUP_REMINDER_LABELS.hi;
}
/** Chhota fingerprint (FNV-1a + lambai); kharab input par ''. */
export function gameFingerprint(game) {
  if (!game || typeof game !== 'object') return '';
  let text;
  try { text = JSON.stringify(game); } catch { return ''; }
  if (!text) return '';
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `${text.length}:${h.toString(36)}`;
}
/** Yaad rakha state; kharab/foreign record = khaali, throw kabhi nahi. */
export function readBackupState(storage) {
  try {
    const p = JSON.parse(storage?.getItem?.(BACKUP_REMINDER_KEY));
    if (p && typeof p === 'object' && p.v === 1) {
      return { dismissed: p.dismissed === true, lastBackup: typeof p.lastBackup === 'string' ? p.lastBackup : '' };
    }
  } catch { /* kharab record / storage nahi */ }
  return { dismissed: false, lastBackup: '' };
}
function writeState(storage, patch) {
  const next = { ...readBackupState(storage), ...patch };
  let persisted = false;
  try {
    storage.setItem(BACKUP_REMINDER_KEY, JSON.stringify({ v: 1, ...next }));
    persisted = true;
  } catch { /* privacy/quota: persisted false, jhooth nahi */ }
  return { ...next, persisted };
}
export function dismissBackupReminder(storage) { return writeState(storage, { dismissed: true }); }
export function noteBackupDone(storage, game) { return writeState(storage, { lastBackup: gameFingerprint(game) }); }
/**
 * Dikhana hai ya nahi. Session-end par `edited` zaroori (sirf khelne
 * wale ko pareshan na karo); share par hamesha mauka hai. `dismissed`
 * = app ki session-yaad jab storage likh na paaye.
 */
export function shouldShowBackupReminder({ storage, game, trigger, edited = false, dismissed = false } = {}) {
  if (trigger !== 'share' && trigger !== 'session-end') return { show: false, reason: 'unknown-trigger' };
  const state = readBackupState(storage);
  if (dismissed || state.dismissed) return { show: false, reason: 'dismissed' };
  if (trigger === 'session-end' && !edited) return { show: false, reason: 'not-edited' };
  const fp = gameFingerprint(game);
  if (fp && fp === state.lastBackup) return { show: false, reason: 'already-backed-up' };
  return { show: true, reason: trigger };
}
/** Banner bharo (sandesh textContent se — injection nahi); kharab el/doc par false. */
export function renderBackupReminder(el, { lang, gameName, onJson, onHtml, onLater, onDismiss } = {}, doc) {
  if (!el || typeof el !== 'object' || typeof el.appendChild !== 'function') return false;
  const owner = doc && typeof doc === 'object' ? doc
    : el.ownerDocument && typeof el.ownerDocument === 'object' ? el.ownerDocument
    : typeof document !== 'undefined' ? document : null;
  if (!owner || typeof owner.createElement !== 'function') return false;
  const code = lang === 'en' || lang === 'hinglish' ? lang : 'hi';
  const L = BACKUP_REMINDER_LABELS[code];
  const name = typeof gameName === 'string' && gameName.trim() ? gameName.trim() : 'Kheluma';
  try {
    if (typeof el.replaceChildren === 'function') el.replaceChildren(); else el.innerHTML = '';
    el.setAttribute?.('aria-label', L.aria);
    el.setAttribute?.('lang', code === 'hinglish' ? 'hi-Latn' : code);
    const msg = owner.createElement('span');
    msg.textContent = L.message(name);
    el.appendChild(msg);
    for (const [action, label, fn] of [
      ['backup-json', L.json, onJson], ['backup-html', L.html, onHtml],
      ['backup-later', L.later, onLater], ['backup-dismiss', L.dismiss, onDismiss],
    ]) {
      const b = owner.createElement('button');
      b.type = 'button';
      if (action === 'backup-json') b.className = 'primary';
      b.dataset.action = action;
      b.textContent = label;
      if (typeof fn === 'function') b.addEventListener('click', fn);
      el.appendChild(b);
    }
    el.hidden = false;
  } catch { return false; }
  return el;
}
