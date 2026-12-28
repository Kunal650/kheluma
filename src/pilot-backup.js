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
// Wave 29 Task 207 (restore ki gehri jaanch): teen aadha-restore /
// smuggling raaste band hue — (1) restoreBackup ab pehle teeno
// section validate karta hai aur likhte waqt storage fail ho to
// pehle likhe section purane raw par rollback hote hain, mixed
// purana/naya data nahi bachta; (2) tracker/tally ke galat-type
// field (creatorCode mein naam, count mein text) ab chupke se
// empty/zero hokar purana data nahi mitate — poori file
// section-bad se rukti hai; (3) exportedAt/savedAt sirf asli ISO
// timestamp rakhta hai, naam/phone wali string gir jaati hai.
//
// Wave 30 Task 213 (file ka naam Hindi-friendly): download file
// ka naam jaan-bujhkar ASCII hai —
// kheluma-pilot-backup-YYYY-MM-DD.json. Devanagari naam kuch
// phones/filesystems/share apps par mangled ya reject ho sakta
// hai, isliye Hindi samjhaya page par jaata hai (describeBackup-
// Filename: naam kya hoga, Downloads folder mein milegi), file
// naam har jagah safe chalta hai. Naam mein sirf taareekh hai —
// creator ka naam/phone kabhi nahi. Restore naam par nirbhar
// bilkul nahi hai (parseBackupFile): purana naam, badla hua naam
// ya galat extension wali file bhi chalegi agar andar ka content
// sahi backup hai, aur sahi naam wali galat file bhi reject
// hogi — jaanch hamesha content ki hoti hai.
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
  CREATOR_CODES,
  MILESTONES,
  MAX_HELP_EVENTS,
  MAX_NOTE_CHARS,
  MAX_ELAPSED_MS,
  normalizeSession,
  saveSession,
} from './pilot-time-tracker.js';
import {
  TALLY_VERSION,
  TALLY_STORAGE_KEY,
  GATE_CRITERIA,
  MAX_TALLY_COUNT,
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
  title: ['पायलट डेटा का बैकअप', 'Pilot data backup', 'Pilot data ka backup'],
  sectionTracker: ['सेशन समय ट्रैकर (क्रिएटर कोड, समय, माइलस्टोन, मदद)', 'Session time tracker (creator code, times, milestones, help)', 'Session time tracker (creator code, samay, milestone, madad)'],
  sectionTally: ['स्कोरकार्ड टैली (गेट की गिनती)', 'Scorecard tally (gate counts)', 'Scorecard tally (gate ki ginti)'],
  sectionFeedback: ['पायलट राय (रेटिंग और लिखी हुई राय)', 'Pilot feedback (rating and written feedback)', 'Pilot feedback (rating aur likhi hui raay)'],
  present: ['इस ब्राउज़र में मिला', 'Found in this browser', 'Is browser me mila'],
  absent: ['इस ब्राउज़र में नहीं है', 'Not in this browser', 'Is browser me nahi hai'],
  corrupt: ['मिला, पर पढ़ा नहीं जा सका (खराब) — बैकअप में नहीं जाएगा', 'Found but unreadable (corrupt) — will not go into the backup', 'Mila, par padha nahi ja saka (corrupt) — backup me nahi jayega'],
  download: ['⬇ बैकअप JSON डाउनलोड करो', '⬇ Download backup JSON', '⬇ Backup JSON download karo'],
  downloaded: ['बैकअप फ़ाइल बन गई — डाउनलोड शुरू हुआ। फ़ाइल Downloads (डाउनलोड) फ़ोल्डर में मिलेगी, अपने पास सुरक्षित रखो।', 'Backup file created — download started. The file will be in the Downloads folder; keep it safe.', 'Backup file ban gayi — download shuru hua. File Downloads folder me milegi, apne paas surakshit rakho.'],
  filenameWillBe: ['फ़ाइल का नाम ऐसा होगा', 'The file name will be', 'File ka naam aisa hoga'],
  filenameWhere: ['ये फ़ाइल फ़ोन/कंप्यूटर के Downloads (डाउनलोड) फ़ोल्डर में मिलेगी। नाम अंग्रेज़ी अक्षरों में रखा है ताकि हर फ़ोन पर बिना गड़बड़ खुले — तारीख़ नाम में है, इसलिए पुरानी और नई फ़ाइल अलग पहचानी जाएगी।', 'The file will be in the Downloads folder on the phone/computer. The name uses English letters so it opens without trouble on every phone — the date is in the name, so old and new files are easy to tell apart.', 'Ye file phone/computer ke Downloads folder me milegi. Naam English aksharon me rakha hai taaki har phone par bina gadbad khule — taareekh naam me hai, isliye purani aur nayi file alag pehchani jayegi.'],
  restoreNameHint: ['फ़ाइल का नाम बदला हुआ हो या पुराना नाम हो, तब भी रीस्टोर चलेगा — नाम नहीं, फ़ाइल के अंदर का डेटा जाँचा जाता है। ग़लत फ़ाइल चुन ली तो हिन्दी में ग़लती बताई जाएगी और कुछ नहीं बदलेगा।', 'Restore works even if the file was renamed or has the old name — the data inside the file is checked, not its name. Choosing a wrong file shows an error and changes nothing.', 'File ka naam badla hua ho ya purana naam ho, tab bhi restore chalega — naam nahi, file ke andar ka data jaancha jaata hai. Galat file chun li to galti batayi jayegi aur kuch nahi badlega.'],
  nothingToBackup: ['बैकअप बनाने के लिए इस ब्राउज़र में कोई पायलट डेटा नहीं मिला। पहले सेशन ट्रैकर या टैली में डेटा दर्ज करो, और ये पेज उसी ब्राउज़र/साइट से खोलो जहाँ सेशन चलाया था।', 'No pilot data found in this browser to back up. Record data in the session tracker or tally first, and open this page from the same browser/site where the session ran.', 'Backup banane ke liye is browser me koi pilot data nahi mila. Pehle session tracker ya tally me data darj karo, aur ye page usi browser/site se kholo jahan session chalaya tha.'],
  chooseFile: ['बैकअप फ़ाइल चुनो (JSON)', 'Choose the backup file (JSON)', 'Backup file chuno (JSON)'],
  restore: ['⬆ चुनी हुई फ़ाइल से रीस्टोर करो', '⬆ Restore from the chosen file', '⬆ Chuni hui file se restore karo'],
  noFileChosen: ['पहले बैकअप फ़ाइल चुनो, फिर रीस्टोर दबाओ।', 'Choose a backup file first, then press restore.', 'Pehle backup file chuno, phir restore dabao.'],
  fileReady: ['फ़ाइल पढ़ ली गई। नीचे देखो क्या-क्या रीस्टोर होगा — रीस्टोर दबाने पर पहले पुष्टि पूछी जाएगी, पुराना डेटा बिना पूछे नहीं बदलेगा।', 'File read. See below what will be restored — pressing restore asks for confirmation first; old data never changes without asking.', 'File padh li gayi. Neeche dekho kya-kya restore hoga — restore dabane par pehle confirm poochha jayega, purana data bina poochhe nahi badlega.'],
  confirmRestore: ['ये पायलट डेटा रीस्टोर होगा:', 'This pilot data will be restored:', 'Ye pilot data restore hoga:'],
  confirmOverwrite: ['इस ब्राउज़र का पुराना डेटा इन हिस्सों में बदल जाएगा और वापस नहीं आएगा। जारी रखें?', 'The old data in this browser for these parts will be replaced and cannot come back. Continue?', 'Is browser ka purana data in hisson me badal jayega aur wapas nahi aayega. Jaari rakhein?'],
  confirmFresh: ['इन हिस्सों में इस ब्राउज़र में अभी कोई डेटा नहीं है। रीस्टोर करें?', 'There is no data in this browser for these parts yet. Restore?', 'In hisson me is browser me abhi koi data nahi hai. Restore karein?'],
  // Wave 40 Task 264: sirf 1 section restore ho to ekvachan —
  // page plan ki lambai dekhkar ye roop chunta hai, 2+ par upar wale.
  confirmOverwriteOne: ['इस ब्राउज़र का पुराना डेटा इस हिस्से में बदल जाएगा और वापस नहीं आएगा। जारी रखें?', 'The old data in this browser for this part will be replaced and cannot come back. Continue?', 'Is browser ka purana data is hisse me badal jayega aur wapas nahi aayega. Jaari rakhein?'],
  confirmFreshOne: ['इस हिस्से में इस ब्राउज़र में अभी कोई डेटा नहीं है। रीस्टोर करें?', 'There is no data in this browser for this part yet. Restore?', 'Is hisse me is browser me abhi koi data nahi hai. Restore karein?'],
  restored: ['रीस्टोर हो गया:', 'Restored:', 'Restore ho gaya:'],
  restoreFailed: ['रीस्टोर पूरा नहीं हुआ — ब्राउज़र में सेव नहीं हो पाया। जो हिस्सा हो गया, वही नीचे लिखा है; बाकी पुराना डेटा वैसा ही है।', 'Restore did not finish — saving in the browser failed. Only what succeeded is listed below; the rest of the old data is unchanged.', 'Restore poora nahi hua — browser me save nahi ho paya. Jo hissa ho gaya, wahi neeche likha hai; baaki purana data waisa hi hai.'],
  errTooBig: ['ये फ़ाइल बहुत बड़ी है — पायलट बैकअप इतना बड़ा नहीं होता। सही बैकअप फ़ाइल चुनो।', 'This file is too big — a pilot backup is never this large. Choose the right backup file.', 'Ye file bahut badi hai — pilot backup itna bada nahi hota. Sahi backup file chuno.'],
  errNotJson: ['ये फ़ाइल JSON नहीं पढ़ी जा सकी — शायद ग़लत फ़ाइल चुन ली। कुछ रीस्टोर नहीं हुआ, पुराना डेटा वैसा ही है।', 'This file could not be read as JSON — perhaps the wrong file was chosen. Nothing was restored; old data is unchanged.', 'Ye file JSON nahi padhi ja saki — shayad galat file chun li. Kuch restore nahi hua, purana data waisa hi hai.'],
  errNotBackup: ['ये खेलुमा पायलट बैकअप फ़ाइल नहीं लगती। वही फ़ाइल चुनो जो इस पेज से डाउनलोड हुई थी। कुछ रीस्टोर नहीं हुआ।', 'This does not look like a Kheluma pilot backup file. Choose the file downloaded from this page. Nothing was restored.', 'Ye Kheluma pilot backup file nahi lagti. Wahi file chuno jo is page se download hui thi. Kuch restore nahi hua.'],
  errTooNew: ['ये बैकअप नए वर्शन का है और ये पेज उसे नहीं पढ़ सकता। खेलुमा का नया पेज खोलकर फिर कोशिश करो। कुछ रीस्टोर नहीं हुआ।', 'This backup is from a newer version and this page cannot read it. Open the newer Kheluma page and try again. Nothing was restored.', 'Ye backup naye version ka hai aur ye page use nahi padh sakta. Kheluma ka naya page kholkar phir koshish karo. Kuch restore nahi hua.'],
  errEmpty: ['इस बैकअप फ़ाइल में कोई पायलट डेटा नहीं है। कुछ रीस्टोर नहीं हुआ।', 'This backup file contains no pilot data. Nothing was restored.', 'Is backup file me koi pilot data nahi hai. Kuch restore nahi hua.'],
  errSectionBad: ['बैकअप फ़ाइल का एक हिस्सा ख़राब है, इसलिए पूरी फ़ाइल रोकी गई — आधा रीस्टोर नहीं होगा। पुराना डेटा वैसा ही है।', 'One part of the backup file is damaged, so the whole file was stopped — no half restore. Old data is unchanged.', 'Backup file ka ek hissa kharab hai, isliye poori file roki gayi — aadha restore nahi hoga. Purana data waisa hi hai.'],
  errNoStorage: ['इस ब्राउज़र में localStorage (ब्राउज़र की सेव-जगह) नहीं मिला, इसलिए बैकअप/रीस्टोर नहीं हो सकता। डेटा कहीं भेजा नहीं गया।', 'localStorage was not found in this browser, so backup/restore cannot work. No data was sent anywhere.', 'Is browser me localStorage nahi mila, isliye backup/restore nahi ho sakta. Data kahin bheja nahi gaya.'],});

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

// exportedAt/savedAt sirf asli ISO timestamp hai. Koi bhi chhoti
// string maan lene se naam/phone in fieldon mein ghusakar restore
// aur re-export tak persist ho jaata tha (Wave 29 jaanch) — ab
// galat timestamp gir jaata hai (null), data section phir bhi
// restore hota hai.
const ISO_TIMESTAMP_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function cleanIsoTimestamp(value) {
  if (typeof value !== 'string' || value.length > 40) return null;
  if (!ISO_TIMESTAMP_RE.test(value)) return null;
  if (!Number.isFinite(Date.parse(value))) return null;
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const hour = Number(value.slice(11, 13));
  const minute = Number(value.slice(14, 16));
  const second = Number(value.slice(17, 19));
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;
  return value;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isIntIn(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// Session ki ghadi ka sane upper bound (2100-01-01). Isse bada
// epoch corrupt hai — normalizeSession use waise hi rakh deta tha
// aur summary mein NaN ghadi banti thi.
const MAX_EPOCH_MS = 4102444800000;

// Backup file ke liye tracker/tally sanitizer se sakht jaanch:
// sanitizer galat type ko empty/zero bana deta hai, jo storage
// load par sahi hai par restore par purana achha data chupke se
// mita deta. File mein field hai to uska type/range sahi hona
// chahiye; field gayab hai (purana/partial record) to default
// chalega. Unknown extra field yahan nahi rukta — wo sanitizer
// mein gir jaata hai, pehle jaisa.
function validTrackerRaw(raw) {
  if (!isRecord(raw)) return false;
  try {
    if (
      raw.creatorCode !== undefined &&
      raw.creatorCode !== '' &&
      !CREATOR_CODES.includes(raw.creatorCode)
    ) {
      return false; // naam jaisa code = kharab section, empty nahi
    }
    for (const field of ['startedAt', 'stoppedAt']) {
      const value = raw[field];
      if (value !== undefined && value !== null && !isIntIn(value, 1, MAX_EPOCH_MS)) {
        return false;
      }
    }
    if (
      raw.accumulatedMs !== undefined &&
      !isIntIn(raw.accumulatedMs, 0, MAX_ELAPSED_MS)
    ) {
      return false;
    }
    if (raw.nextSeq !== undefined && !isIntIn(raw.nextSeq, 1, 1000000)) {
      return false;
    }
    const milestones = raw.milestones;
    if (milestones !== undefined) {
      if (!isRecord(milestones)) return false;
      for (const { key } of MILESTONES) {
        const entry = milestones[key];
        if (entry === undefined || entry === null) continue;
        if (!isRecord(entry)) return false;
        if (!isIntIn(entry.atMs, 0, MAX_ELAPSED_MS)) return false;
        if (entry.seq !== undefined && !isIntIn(entry.seq, 0, 1000000)) return false;
      }
    }
    const help = raw.help;
    if (help !== undefined) {
      if (!Array.isArray(help) || help.length > MAX_HELP_EVENTS) return false;
      for (const entry of help) {
        if (!isRecord(entry)) return false;
        if (!isIntIn(entry.atMs, 0, MAX_ELAPSED_MS)) return false;
        if (entry.seq !== undefined && !isIntIn(entry.seq, 0, 1000000)) return false;
        if (
          entry.note !== undefined &&
          (typeof entry.note !== 'string' || entry.note.length > MAX_NOTE_CHARS)
        ) {
          return false;
        }
      }
    }
    const started = raw.startedAt !== undefined && raw.startedAt !== null;
    if (!started) {
      // Shuru hi nahi hua session khaali hota hai; milestone/madad
      // ke saath bina startedAt wala record corrupt hai, sanitizer
      // use chupke se khaali karke data mita deta.
      if (raw.stoppedAt !== undefined && raw.stoppedAt !== null) return false;
      if (raw.accumulatedMs !== undefined && raw.accumulatedMs !== 0) return false;
      if (Array.isArray(help) && help.length > 0) return false;
      if (isRecord(milestones)) {
        for (const { key } of MILESTONES) {
          if (milestones[key] !== undefined && milestones[key] !== null) return false;
        }
      }
    } else if (
      raw.stoppedAt !== undefined &&
      raw.stoppedAt !== null &&
      raw.stoppedAt < raw.startedAt
    ) {
      return false;
    }
  } catch {
    return false; // hostile getter wala object (seedha restoreBackup)
  }
  return true;
}

function validTallyRaw(raw) {
  if (!isRecord(raw)) return false;
  try {
    for (const { key } of GATE_CRITERIA) {
      const value = raw[key];
      if (value !== undefined && !isIntIn(value, 0, MAX_TALLY_COUNT)) return false;
    }
    if (raw.realPhonePass !== undefined && typeof raw.realPhonePass !== 'boolean') {
      return false;
    }
  } catch {
    return false;
  }
  return true;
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
    if (!validTrackerRaw(raw)) return null;
    return { version: meta.version, session: normalizeSession(raw) };
  }
  if (key === 'tally') {
    const raw = version === meta.version ? record.tally : record.tally ?? record;
    if (!validTallyRaw(raw)) return null;
    return { version: meta.version, tally: normalizeTally(raw) };
  }
  const raw = version === meta.version ? record.feedback : record.feedback ?? record;
  const { ok, value } = validateFeedback(raw);
  if (!ok) return null;
  const savedAt = cleanIsoTimestamp(record.savedAt);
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
      // Caller galat timestamp de to file mein wahi nahi jayega.
      exportedAt: cleanIsoTimestamp(nowIso) ?? new Date().toISOString(),
      sections,
    },
  };
}

export function serializeBackup(backup) {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/**
 * Download file ka naam: kheluma-pilot-backup-YYYY-MM-DD.json
 * (Wave 30 Task 213). Naam ASCII hi rakha hai: Devanagari naam
 * kuch phones/filesystems/share apps par mangled ya reject ho
 * sakta hai, aur file har jagah khulni chahiye. Hindi user ko
 * naam page par Hindi mein samjhaya jaata hai
 * (describeBackupFilename). Naam mein sirf taareekh hai — kisi
 * ka naam/phone kabhi nahi, taaki file kahin bhi jaaye to naam
 * se kuch personal na khule.
 */
export const BACKUP_FILENAME_RE = /^kheluma-pilot-backup-\d{4}-\d{2}-\d{2}\.json$/;

export function backupFilename(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const year = String(d.getFullYear()).padStart(4, '0');
  return `kheluma-pilot-backup-${year}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

/**
 * Page ke liye Hindi (ya chuni bhasha) mein: file ka naam kya
 * hoga aur kahan milegi. Naam aaj ki taareekh ke saath exact
 * dikhta hai, taaki Downloads folder mein wahi file pehchani
 * jaaye. Ek hi din doosra download ho to browser naam ke peeche
 * (1) jod sakta hai — wo browser ka kaam hai, yahan daava nahi.
 */
export function describeBackupFilename(date = new Date(), lang = DEFAULT_BACKUP_LANG) {
  const labels = backupLabels(lang);
  return `${labels.filenameWillBe}: ${backupFilename(date)} — ${labels.filenameWhere}`;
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
  if (typeof text !== 'string') {
    // Text hi nahi hai to "bahut badi file" jhooth hoga.
    return parseFail('not-json', lang);
  }
  if (text.length > MAX_BACKUP_CHARS) {
    return parseFail('too-big', lang);
  }
  // Kuch editor file ke shuru mein BOM laga dete hain; download
  // wali file mein nahi hota, par BOM wali sahi backup reject
  // karna bekaar ki rukawat hai. Ek hi BOM, uske baad sakht JSON.
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  let data;
  try {
    data = JSON.parse(body);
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
      exportedAt: cleanIsoTimestamp(data.exportedAt),
      sections,
    },
  };
}

/**
 * Chuni hui file ({ name, text }) ko restore ke liye jaancho —
 * naam bilkul nahi dekha jaata (Wave 30 Task 213). Purana naam
 * (bina taareekh wala, ya browser ka joda (1) wala), badla hua
 * naam, Devanagari naam, galat extension (.txt) ya bina
 * extension wali file — sab chalegi agar andar ka content sahi
 * backup hai. Ulta bhi sach hai: sahi naam wali galat file
 * reject hogi, kyunki jaanch content ki hai, naam ki nahi.
 * Naam result/message mein kabhi wapas nahi aata, taaki file
 * naam mein kuch personal (naam/phone) ho to wo page par ya
 * storage mein leak na ho. Sanitizer parseBackup wala hi hai.
 */
export function parseBackupFile(file, lang = DEFAULT_BACKUP_LANG) {
  let text;
  try {
    text = file && typeof file === 'object' ? file.text : undefined;
  } catch {
    text = undefined; // hostile getter — galat file, Hindi error
  }
  return parseBackup(text, lang);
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
 *
 * Aadha restore kabhi nahi (Wave 29): pehle saare section
 * validate hote hain — ek bhi kharab ho to kuch nahi likhta,
 * chahe caller ne parseBackup bypass kiya ho. Likhte waqt storage
 * fail ho (quota/privacy) to ruk kar pehle likhe section purane
 * raw value par rollback hote hain (purana tha hi nahi to key
 * hat jaati hai), taaki mixed purana/naya data na bache.
 * Rollback bhi fail ho to restored mein wahi section sach-sach
 * rehte hain jo naye data par atke hain, aur rollbackFailed
 * unka naam deta hai.
 */
export function restoreBackup(backup, storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { ok: false, reason: 'no-storage', restored: [], failed: [] };
  const sections =
    backup && typeof backup === 'object' && isRecord(backup.sections)
      ? backup.sections
      : null;
  if (!sections) return { ok: false, reason: 'empty', restored: [], failed: [] };
  const keys = BACKUP_SECTIONS.filter((key) => key in sections);
  if (keys.length === 0) {
    return { ok: false, reason: 'empty', restored: [], failed: [] };
  }
  const cleanedByKey = {};
  const failed = [];
  for (const key of keys) {
    const cleaned = cleanSection(key, sections[key]);
    if (cleaned) cleanedByKey[key] = cleaned;
    else failed.push(key);
  }
  if (failed.length > 0) {
    return { ok: false, reason: 'section-bad', restored: [], failed };
  }
  // Rollback ke liye purane raw value pehle utha lo; snapshot hi
  // na mile to likhna shuru hi mat karo.
  const snapshot = {};
  try {
    for (const key of keys) snapshot[key] = ops.get(SECTION_META[key].storageKey);
  } catch {
    return { ok: false, reason: 'storage-error', restored: [], failed: [...keys] };
  }
  const written = [];
  for (const key of keys) {
    const cleaned = cleanedByKey[key];
    let result;
    try {
      if (key === 'tracker') result = saveSession(cleaned.session, storage);
      else if (key === 'tally') result = saveTally(cleaned.tally, storage);
      else result = saveFeedback(cleaned.feedback, storage, cleaned.savedAt ?? null);
    } catch {
      result = { saved: false };
    }
    if (result && result.saved) {
      written.push(key);
      continue;
    }
    const rolledBack = [];
    const rollbackFailed = [];
    for (const prev of [...written].reverse()) {
      try {
        const old = snapshot[prev];
        if (old === null || old === undefined) {
          ops.remove(SECTION_META[prev].storageKey);
        } else {
          ops.set(SECTION_META[prev].storageKey, old);
        }
        rolledBack.push(prev);
      } catch {
        rollbackFailed.push(prev);
      }
    }
    return {
      ok: false,
      reason: 'storage-error',
      // Jo rollback nahi ho paya, wahi sach mein naya data hai.
      restored: written.filter((k) => rollbackFailed.includes(k)),
      failed: [key],
      rolledBack: rolledBack.reverse(),
      rollbackFailed: rollbackFailed.reverse(),
    };
  }
  return { ok: true, restored: written, failed: [] };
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
