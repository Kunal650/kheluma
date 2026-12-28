// Kheluma pilot data backup export/restore — Wave 28 Task 202.
//
// Pilot data teen jagah isi browser ke localStorage mein rehta hai:
//   - time tracker  (src/pilot-time-tracker.js, creator code C-01..C-10)
//   - scorecard tally (src/scorecard-tally.js, gate ki ginti)
//   - pilot feedback (src/feedback.js, rating + jo creator ne likha)
// pilot-score-sheet.html jaan-bujhkar static/paper hai, wahan koi
// localStorage data nahi hota — isliye backup mein wo nahi hai.
//
// Ye module teeno ko ek JSON file mein bandhta hai (download) aur
// wapas restore karta hai. Safeguarding sach:
//   - Naya kuch collect nahi hota: export mein sirf wahi hai jo
//     pehle se is device ke browser mein pada hai, aur har section
//     apne module ke sanitizer se guzarta hai — unknown field
//     (naam, number, email jaisi cheez file mein ghusayi gayi ho)
//     gir jaata hai, restore par wapas nahi aata.
//   - Data kahin upload nahi hota: file isi device par banti hai,
//     restore isi device par padhta hai. Koi network call nahi.
//   - Jo section browser mein hai hi nahi, wo backup mein nahi
//     jaata; restore par jo section file mein nahi hai, wo purana
//     data chhoota hi nahi. Corrupt section chupke se nahi ghusta:
//     export mein "skipped" bolkar, import mein poori file reject.
//   - Galat file par Hindi error aur kuch overwrite nahi hota.
//     Overwrite se pehle confirm page ka kaam hai (planRestore
//     batata hai kya-kya badlega).
//
// Pure functions; storage caller ka adapter hai (page mein
// localStorage, tests mein Map/fake) — baaki pilot modules wala hi
// pattern. pilot-backup.html ise ES module ki tarah load karta hai
// (verify.html wala pattern), inline copy nahi: backup ko usi
// origin par chalna hai jahan tracker/tally ka data pada hai, aur
// teen modules ke sanitizer inline copy karne se drift pakka tha.

import { triTable } from './strings.js';
import {
  TRACKER_VERSION,
  TRACKER_STORAGE_KEY,
  normalizeSession,
  saveSession,
} from './pilot-time-tracker.js';
import {
  TALLY_VERSION,
  TALLY_STORAGE_KEY,
  normalizeTally,
  saveTally,
} from './scorecard-tally.js';
import {
  FEEDBACK_VERSION,
  FEEDBACK_STORAGE_KEY,
  validateFeedback,
  saveFeedback,
} from './feedback.js';

export const BACKUP_KIND = 'kheluma-pilot-backup';
export const BACKUP_VERSION = 1;
// Asli backup kuch KB ka hota hai; isse badi file backup nahi hai.
export const MAX_BACKUP_CHARS = 256 * 1024;

export const BACKUP_LANGS = ['hi', 'en', 'hinglish'];
export const DEFAULT_BACKUP_LANG = 'hi';

// Teen section, hamesha isi kram mein. Frozen: kram badla to
// confirm/summary ka matlab badlega.
export const BACKUP_SECTIONS = Object.freeze(['tracker', 'tally', 'feedback']);

const SECTION_META = Object.freeze({
  tracker: Object.freeze({
    storageKey: TRACKER_STORAGE_KEY,
    version: TRACKER_VERSION,
    maxRecordChars: 16384,
  }),
  tally: Object.freeze({
    storageKey: TALLY_STORAGE_KEY,
    version: TALLY_VERSION,
    maxRecordChars: 4096,
  }),
  feedback: Object.freeze({
    storageKey: FEEDBACK_STORAGE_KEY,
    version: FEEDBACK_VERSION,
    maxRecordChars: 8192,
  }),
});

export const BACKUP_LABELS = triTable({
  title: ['पायलट data का backup', 'Pilot data backup', 'Pilot data ka backup'],
  sectionTracker: ['Session time tracker (creator code, समय, milestone, मदद)', 'Session time tracker (creator code, times, milestones, help)', 'Session time tracker (creator code, samay, milestone, madad)'],
  sectionTally: ['Scorecard tally (gate की गिनती)', 'Scorecard tally (gate counts)', 'Scorecard tally (gate ki ginti)'],
  sectionFeedback: ['Pilot feedback (rating और लिखी हुई राय)', 'Pilot feedback (rating and written feedback)', 'Pilot feedback (rating aur likhi hui raay)'],
  present: ['इस browser में मिला', 'Found in this browser', 'Is browser mein mila'],
  absent: ['इस browser में नहीं है', 'Not in this browser', 'Is browser mein nahi hai'],
  corrupt: ['मिला, पर पढ़ा नहीं जा सका (corrupt) — backup में नहीं जाएगा', 'Found but unreadable (corrupt) — will not go into the backup', 'Mila, par padha nahi ja saka (corrupt) — backup mein nahi jayega'],
  download: ['⬇ Backup JSON download करो', '⬇ Download backup JSON', '⬇ Backup JSON download karo'],
  downloaded: ['Backup file बन गई — download शुरू हुआ। फ़ाइल अपने पास सुरक्षित रखो।', 'Backup file created — download started. Keep the file safe.', 'Backup file ban gayi — download shuru hua. File apne paas surakshit rakho.'],
  nothingToBackup: ['Backup बनाने के लिए इस browser में कोई pilot data नहीं मिला। पहले session tracker या tally में data दर्ज करो, और ये page उसी browser/site से खोलो जहाँ session चलाया था।', 'No pilot data found in this browser to back up. Record data in the session tracker or tally first, and open this page from the same browser/site where the session ran.', 'Backup banane ke liye is browser mein koi pilot data nahi mila. Pehle session tracker ya tally mein data darj karo, aur ye page usi browser/site se kholo jahan session chalaya tha.'],
  chooseFile: ['Backup file चुनो (JSON)', 'Choose the backup file (JSON)', 'Backup file chuno (JSON)'],
  restore: ['⬆ चुनी हुई file से restore करो', '⬆ Restore from the chosen file', '⬆ Chuni hui file se restore karo'],
  noFileChosen: ['पहले backup file चुनो, फिर restore दबाओ।', 'Choose a backup file first, then press restore.', 'Pehle backup file chuno, phir restore dabao.'],
  fileReady: ['File पढ़ ली गई। नीचे देखो क्या-क्या restore होगा — restore दबाने पर पहले confirm पूछा जाएगा, पुराना data बिना पूछे नहीं बदलेगा।', 'File read. See below what will be restored — pressing restore asks for confirmation first; old data never changes without asking.', 'File padh li gayi. Neeche dekho kya-kya restore hoga — restore dabane par pehle confirm poochha jayega, purana data bina poochhe nahi badlega.'],
  confirmRestore: ['ये pilot data restore होगा:', 'This pilot data will be restored:', 'Ye pilot data restore hoga:'],
  confirmOverwrite: ['इस browser का पुराना data इन हिस्सों में बदल जाएगा और वापस नहीं आएगा। जारी रखें?', 'The old data in this browser for these parts will be replaced and cannot come back. Continue?', 'Is browser ka purana data in hisson mein badal jayega aur wapas nahi aayega. Jaari rakhein?'],
  confirmFresh: ['इन हिस्सों में इस browser में अभी कोई data नहीं है। Restore करें?', 'There is no data in this browser for these parts yet. Restore?', 'In hisson mein is browser mein abhi koi data nahi hai. Restore karein?'],
  restored: ['Restore हो गया:', 'Restored:', 'Restore ho gaya:'],
  restoreFailed: ['Restore पूरा नहीं हुआ — browser में save नहीं हो पाया। जो हिस्सा हो गया, वही नीचे लिखा है; बाकी पुराना data वैसा ही है।', 'Restore did not finish — saving in the browser failed. Only what succeeded is listed below; the rest of the old data is unchanged.', 'Restore poora nahi hua — browser mein save nahi ho paya. Jo hissa ho gaya, wahi neeche likha hai; baaki purana data waisa hi hai.'],
  errTooBig: ['ये file बहुत बड़ी है — pilot backup इतना बड़ा नहीं होता। सही backup file चुनो।', 'This file is too big — a pilot backup is never this large. Choose the right backup file.', 'Ye file bahut badi hai — pilot backup itna bada nahi hota. Sahi backup file chuno.'],
  errNotJson: ['ये file JSON नहीं पढ़ी जा सकी — शायद ग़लत file चुन ली। कुछ restore नहीं हुआ, पुराना data वैसा ही है।', 'This file could not be read as JSON — perhaps the wrong file was chosen. Nothing was restored; old data is unchanged.', 'Ye file JSON nahi padhi ja saki — shayad galat file chun li. Kuch restore nahi hua, purana data waisa hi hai.'],
  errNotBackup: ['ये खेलुमा pilot backup file नहीं लगती। वही file चुनो जो इस page से download हुई थी। कुछ restore नहीं हुआ।', 'This does not look like a Kheluma pilot backup file. Choose the file downloaded from this page. Nothing was restored.', 'Ye Kheluma pilot backup file nahi lagti. Wahi file chuno jo is page se download hui thi. Kuch restore nahi hua.'],
  errTooNew: ['ये backup नए version का है और ये page उसे नहीं पढ़ सकता। खेलुमा का नया page खोलकर फिर कोशिश करो। कुछ restore नहीं हुआ।', 'This backup is from a newer version and this page cannot read it. Open the newer Kheluma page and try again. Nothing was restored.', 'Ye backup naye version ka hai aur ye page use nahi padh sakta. Kheluma ka naya page kholkar phir koshish karo. Kuch restore nahi hua.'],
  errEmpty: ['इस backup file में कोई pilot data नहीं है। कुछ restore नहीं हुआ।', 'This backup file contains no pilot data. Nothing was restored.', 'Is backup file mein koi pilot data nahi hai. Kuch restore nahi hua.'],
  errSectionBad: ['Backup file का एक हिस्सा ख़राब है, इसलिए पूरी file रोकी गई — आधा restore नहीं होगा। पुराना data वैसा ही है।', 'One part of the backup file is damaged, so the whole file was stopped — no half restore. Old data is unchanged.', 'Backup file ka ek hissa kharab hai, isliye poori file roki gayi — aadha restore nahi hoga. Purana data waisa hi hai.'],
  errNoStorage: ['इस browser में localStorage नहीं मिला, इसलिए backup/restore नहीं हो सकता। Data कहीं भेजा नहीं गया।', 'localStorage was not found in this browser, so backup/restore cannot work. No data was sent anywhere.', 'Is browser mein localStorage nahi mila, isliye backup/restore nahi ho sakta. Data kahin bheja nahi gaya.'],
});

export function normalizeBackupLang(lang) {
  return BACKUP_LANGS.includes(lang) ? lang : DEFAULT_BACKUP_LANG;
}

export function backupLabels(lang = DEFAULT_BACKUP_LANG) {
  return BACKUP_LABELS[normalizeBackupLang(lang)];
}

function sectionLabel(key, lang) {
  const labels = backupLabels(lang);
  if (key === 'tracker') return labels.sectionTracker;
  if (key === 'tally') return labels.sectionTally;
  return labels.sectionFeedback;
}

// --- Storage adapter (baaki pilot modules wala hi shape) --------------------

function adapterOps(storage) {
  if (!storage || typeof storage !== 'object') return null;
  try {
    if (
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function' &&
      typeof storage.removeItem === 'function'
    ) {
      return {
        get: (k) => storage.getItem(k),
        set: (k, v) => storage.setItem(k, v),
        remove: (k) => storage.removeItem(k),
      };
    }
    if (
      typeof storage.get === 'function' &&
      typeof storage.set === 'function' &&
      typeof storage.delete === 'function'
    ) {
      return {
        get: (k) => storage.get(k),
        set: (k, v) => storage.set(k, v),
        remove: (k) => storage.delete(k),
      };
    }
  } catch {
    return null;
  }
  return null;
}

// Ek section ke raw record ko sanitise karo. Record wahi shape hai jo
// us module ka save* likhta hai: { version, session|tally|feedback }.
// Purana version (0 ya version hi nahi, bare object) bhi sanitizer se
// guzarta hai; naye version ka section yahan null hai (caller faisla
// karta hai: export mein skipped, import mein poori file reject).
function cleanSection(key, record) {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    return null;
  }
  const meta = SECTION_META[key];
  const version = record.version;
  if (version !== undefined && version !== 0 && version !== meta.version) {
    return null; // anjaan/naya version — andaza nahi
  }
  if (key === 'tracker') {
    const raw = version === meta.version ? record.session : record.session ?? record;
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
    return { version: meta.version, session: normalizeSession(raw) };
  }
  if (key === 'tally') {
    const raw = version === meta.version ? record.tally : record.tally ?? record;
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
    return { version: meta.version, tally: normalizeTally(raw) };
  }
  const raw = version === meta.version ? record.feedback : record.feedback ?? record;
  const { ok, value } = validateFeedback(raw);
  if (!ok) return null;
  const savedAt =
    typeof record.savedAt === 'string' && record.savedAt.length <= 40
      ? record.savedAt
      : null;
  return savedAt
    ? { version: meta.version, savedAt, feedback: value }
    : { version: meta.version, feedback: value };
}

/**
 * Is browser mein kya-kya pilot data pada hai — bina kuch badle.
 * Returns { ok, sections: { tracker: {state, record?}, ... } }
 * state: 'present' | 'absent' | 'corrupt'. Record sanitised hai.
 */
export function inspectPilotData(storage = null) {
  const ops = adapterOps(storage);
  const sections = {};
  if (!ops) {
    for (const key of BACKUP_SECTIONS) sections[key] = { state: 'absent' };
    return { ok: false, reason: 'no-storage', sections };
  }
  for (const key of BACKUP_SECTIONS) {
    const meta = SECTION_META[key];
    let raw;
    try {
      raw = ops.get(meta.storageKey);
    } catch {
      sections[key] = { state: 'corrupt' };
      continue;
    }
    if (raw === null || raw === undefined || raw === '') {
      sections[key] = { state: 'absent' };
      continue;
    }
    if (typeof raw !== 'string' || raw.length > meta.maxRecordChars) {
      sections[key] = { state: 'corrupt' };
      continue;
    }
    let record;
    try {
      record = JSON.parse(raw);
    } catch {
      sections[key] = { state: 'corrupt' };
      continue;
    }
    const cleaned = cleanSection(key, record);
    sections[key] = cleaned
      ? { state: 'present', record: cleaned }
      : { state: 'corrupt' };
  }
  return { ok: true, sections };
}

/**
 * Backup object banao sirf maujooda (present) sections se.
 * Khaali backup nahi banta: kuch na mile to ok:false aur wajah,
 * taaki khaali file ko asal backup samajhne ki galti na ho.
 * Corrupt section skipped mein naam ke saath aata hai, chupta nahi.
 */
export function buildBackup(storage = null, nowIso = null) {
  const inspected = inspectPilotData(storage);
  if (!inspected.ok) {
    return { ok: false, reason: 'no-storage', present: [], skipped: [] };
  }
  const sections = {};
  const present = [];
  const skipped = [];
  for (const key of BACKUP_SECTIONS) {
    const entry = inspected.sections[key];
    if (entry.state === 'present') {
      sections[key] = entry.record;
      present.push(key);
    } else if (entry.state === 'corrupt') {
      skipped.push(key);
    }
  }
  if (present.length === 0) {
    return { ok: false, reason: 'nothing-to-backup', present, skipped };
  }
  return {
    ok: true,
    present,
    skipped,
    backup: {
      kind: BACKUP_KIND,
      version: BACKUP_VERSION,
      exportedAt: nowIso ?? new Date().toISOString(),
      sections,
    },
  };
}

export function serializeBackup(backup) {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/** Download file ka naam: kheluma-pilot-backup-YYYY-MM-DD.json */
export function backupFilename(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `kheluma-pilot-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

function parseFail(code, lang) {
  const labels = backupLabels(lang);
  const message =
    code === 'too-big' ? labels.errTooBig
    : code === 'not-json' ? labels.errNotJson
    : code === 'too-new' ? labels.errTooNew
    : code === 'empty' ? labels.errEmpty
    : code === 'section-bad' ? labels.errSectionBad
    : labels.errNotBackup;
  return { ok: false, code, message };
}

/**
 * Backup file ka text padho aur sanitise karo. Kuch bhi galat ho to
 * poori file reject (aadha restore kabhi nahi) aur Hindi error.
 * Purana version 0: sections bare object ho sakte hain
 * ({ tracker: {...session}, tally: {...}, feedback: {...} }) —
 * wahi sanitizer se guzarte hain. Naya version reject hota hai.
 * Unknown section/field gir jaata hai.
 */
export function parseBackup(text, lang = DEFAULT_BACKUP_LANG) {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) {
    return parseFail('too-big', lang);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return parseFail('not-json', lang);
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return parseFail('not-backup', lang);
  }
  if (data.kind !== BACKUP_KIND) return parseFail('not-backup', lang);
  const version = data.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
    return parseFail('not-backup', lang);
  }
  if (version > BACKUP_VERSION) return parseFail('too-new', lang);
  const rawSections = data.sections;
  if (rawSections === null || typeof rawSections !== 'object' || Array.isArray(rawSections)) {
    return parseFail('empty', lang);
  }
  const sections = {};
  const present = [];
  for (const key of BACKUP_SECTIONS) {
    if (!(key in rawSections)) continue;
    const cleaned = cleanSection(key, rawSections[key]);
    if (!cleaned) return parseFail('section-bad', lang);
    sections[key] = cleaned;
    present.push(key);
  }
  if (present.length === 0) return parseFail('empty', lang);
  return {
    ok: true,
    present,
    backup: {
      kind: BACKUP_KIND,
      version: BACKUP_VERSION,
      exportedAt:
        typeof data.exportedAt === 'string' && data.exportedAt.length <= 40
          ? data.exportedAt
          : null,
      sections,
    },
  };
}

/**
 * Restore se pehle ka sach: kaun sa section aayega aur kahan purana
 * data badlega. Page isi se confirm ka text banata hai.
 */
export function planRestore(backup, storage = null) {
  const inspected = inspectPilotData(storage);
  const plan = [];
  const sections = backup && typeof backup === 'object' ? backup.sections : null;
  for (const key of BACKUP_SECTIONS) {
    if (!sections || !(key in sections)) continue;
    plan.push({
      key,
      willOverwrite: inspected.sections[key].state !== 'absent',
      existingState: inspected.sections[key].state,
    });
  }
  return plan;
}

/**
 * Sanitised backup ko storage mein likho — sirf file wale sections,
 * baaki purana data untouched. Har section usi module ke save* se
 * jaata hai jisne use likha tha. Confirm caller (page) ka kaam hai;
 * ye function bina confirm ke seedha likhta hai, isliye page pehle
 * planRestore dikhakar confirm leta hai.
 */
export function restoreBackup(backup, storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { ok: false, reason: 'no-storage', restored: [], failed: [] };
  const sections = backup && typeof backup === 'object' ? backup.sections : null;
  if (!sections) return { ok: false, reason: 'empty', restored: [], failed: [] };
  const restored = [];
  const failed = [];
  for (const key of BACKUP_SECTIONS) {
    if (!(key in sections)) continue;
    const cleaned = cleanSection(key, sections[key]);
    if (!cleaned) {
      failed.push(key);
      continue;
    }
    let result;
    try {
      if (key === 'tracker') result = saveSession(cleaned.session, storage);
      else if (key === 'tally') result = saveTally(cleaned.tally, storage);
      else result = saveFeedback(cleaned.feedback, storage, cleaned.savedAt ?? null);
    } catch {
      result = { saved: false };
    }
    if (result && result.saved) restored.push(key);
    else failed.push(key);
  }
  return { ok: failed.length === 0 && restored.length > 0, restored, failed };
}

/**
 * Insaan ke padhne layak section summary (confirm/status ke liye).
 * Sirf code, ginti aur rating — naam/personal kuch nahi, kyunki
 * sanitised data mein hai hi nahi.
 */
export function describeSections(backup, lang = DEFAULT_BACKUP_LANG) {
  const lines = [];
  const sections = backup && typeof backup === 'object' ? backup.sections : null;
  if (!sections) return lines;
  for (const key of BACKUP_SECTIONS) {
    if (!(key in sections)) continue;
    const record = sections[key];
    let detail = '';
    if (key === 'tracker' && record.session) {
      const s = record.session;
      detail = s.creatorCode ? ` (${s.creatorCode})` : '';
    } else if (key === 'tally' && record.tally) {
      const t = record.tally;
      detail = ` (${t.tried}/${t.published}/${t.shared}/${t.returned}/${t.paid})`;
    } else if (key === 'feedback' && record.feedback) {
      detail = ` (${record.feedback.rating}/5)`;
    }
    lines.push(`${sectionLabel(key, lang)}${detail}`);
  }
  return lines;
}

/** Is browser mein kya mila — page ki pehli list ke liye. */
export function describeCurrent(storage = null, lang = DEFAULT_BACKUP_LANG) {
  const labels = backupLabels(lang);
  const inspected = inspectPilotData(storage);
  return BACKUP_SECTIONS.map((key) => {
    const state = inspected.sections[key].state;
    const stateText =
      state === 'present' ? labels.present
      : state === 'corrupt' ? labels.corrupt
      : labels.absent;
    return { key, state, text: `${sectionLabel(key, lang)} — ${stateText}` };
  });
}
