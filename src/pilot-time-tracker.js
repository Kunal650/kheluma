// Kheluma pilot session time tracker logic — Wave 26 Task 193.
//
// Local-only timing tool for one pilot session, jodkar
// pilot-score-sheet.html se: creator code (C-01..C-10, naam kabhi
// nahi), start/stop, milestones (pehla tile, pehla playtest,
// publish/share) aur har "madad maangi" ka samay. Gate wahi hai jo
// docs/PILOT-SCORECARD.md mein locked hai — 10 creators, kam se kam
// 7 publish unaided 30 minute se kam mein; ye tool sirf ek creator
// ke liye gate-2 (publish + <30 min + bina madad) ka sach naapta
// hai, gate badalta nahi.
//
// Honesty rules baked in:
//   - Khaali session mein sab khaali hai. Koi sample/fake data nahi.
//   - Pause button hi nahi hai: ghadi ek baar shuru to chalti
//     rehti hai, taaki 30-minute wala samay sach rahe.
//   - Milestone pehli baar ka samay rakhta hai; dobara dabane se
//     purana samay nahi badalta. Galti ho to undo se aakhiri
//     entry hat ti hai, samay haath se edit nahi hota.
//   - Publish ke baad ki madad gate-2 ko nahi girati (madad
//     publish se pehle ki gini jaati hai), par summary mein dikhti
//     zaroor hai — kuch chhupta nahi.
//   - Bad/corrupt saved data sanitise hokar khaali/safe banta hai,
//     kabhi aadha-bharosa karke samay nahi banata.
//
// Pure functions only; storage caller ka adapter hai (page mein
// localStorage, tests mein Map/fake). Vanilla JS, no dependencies.
// pilot-time-tracker.html is file ki copy inline rakhta hai
// (file:// safe, zero external refs); test/pilot-time-tracker
// .test.mjs copy ko is source se pin karta hai taaki drift na ho.

export const TRACKER_VERSION = 1;
export const TRACKER_STORAGE_KEY = 'kheluma-pilot-time-tracker-v1';

// Locked gate hadd: publish 30 minute se kam mein (sakht <, = nahi).
export const GATE_LIMIT_MS = 30 * 60 * 1000;

// Creator sirf code se — C-01..C-10, score sheet wala hi kram.
export const CREATOR_CODES = Object.freeze([
  'C-01', 'C-02', 'C-03', 'C-04', 'C-05',
  'C-06', 'C-07', 'C-08', 'C-09', 'C-10',
]);

// Session ke teen milestone, usi kram mein jis kram mein aam taur
// par hote hain. Frozen: runtime par milestone badal kar gate ka
// matlab nahi badla ja sakta.
export const MILESTONES = Object.freeze([
  Object.freeze({ key: 'firstTile', labelHi: 'पहला tile लगाया' }),
  Object.freeze({ key: 'firstPlaytest', labelHi: 'पहला playtest (▶ खेलो)' }),
  Object.freeze({ key: 'publish', labelHi: 'Publish / share हुआ' }),
]);

export const MAX_HELP_EVENTS = 100;
export const MAX_NOTE_CHARS = 120;
// Ek session 12 ghante se lamba nahi maana jaayega; isse badi
// value corrupt data hai, asli samay nahi.
export const MAX_ELAPSED_MS = 12 * 60 * 60 * 1000;
const MAX_TRACKER_RECORD_CHARS = 16384;

function cleanMs(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 0) return null;
  return Math.min(MAX_ELAPSED_MS, Math.floor(value));
}

function cleanEpoch(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value <= 0) return null;
  return Math.floor(value);
}

function cleanNote(value) {
  if (typeof value !== 'string') return '';
  // Note ek line ka hai: control chars/newline hatao, hadd rakho.
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, MAX_NOTE_CHARS);
}

function cleanSeq(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return 0;
  return Math.min(100000, Math.floor(value));
}

/** The honest starting point: kuch shuru nahi, kuch record nahi. */
export function emptySession(creatorCode = '') {
  return {
    creatorCode: CREATOR_CODES.includes(creatorCode) ? creatorCode : '',
    startedAt: null,
    stoppedAt: null,
    accumulatedMs: 0,
    milestones: { firstTile: null, firstPlaytest: null, publish: null },
    help: [],
    nextSeq: 1,
  };
}

/**
 * Sanitise raw input (saved record ya haath ka object) into a
 * session. Unknown fields gir jaate hain; galat samay null/0 banta
 * hai — kabhi andaze se samay nahi banta.
 */
export function normalizeSession(input) {
  const session = emptySession();
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return session;
  }
  try {
    if (CREATOR_CODES.includes(input.creatorCode)) {
      session.creatorCode = input.creatorCode;
    }
    session.startedAt = cleanEpoch(input.startedAt);
    session.stoppedAt = cleanEpoch(input.stoppedAt);
    const acc = cleanMs(input.accumulatedMs);
    session.accumulatedMs = acc === null ? 0 : acc;
    if (session.startedAt === null) {
      // Shuru hi nahi hua to baaki sab bekaar hai.
      session.stoppedAt = null;
      session.accumulatedMs = 0;
      return session;
    }
    if (session.stoppedAt !== null && session.stoppedAt < session.startedAt) {
      session.stoppedAt = null;
    }
    const rawMilestones =
      input.milestones && typeof input.milestones === 'object'
        ? input.milestones
        : {};
    let maxSeq = 0;
    for (const { key } of MILESTONES) {
      const raw = rawMilestones[key];
      if (raw && typeof raw === 'object') {
        const atMs = cleanMs(raw.atMs);
        if (atMs !== null) {
          const seq = cleanSeq(raw.seq);
          session.milestones[key] = { atMs, seq };
          if (seq > maxSeq) maxSeq = seq;
        }
      }
    }
    if (Array.isArray(input.help)) {
      for (const raw of input.help.slice(0, MAX_HELP_EVENTS)) {
        if (!raw || typeof raw !== 'object') continue;
        const atMs = cleanMs(raw.atMs);
        if (atMs === null) continue;
        const seq = cleanSeq(raw.seq);
        session.help.push({ atMs, seq, note: cleanNote(raw.note) });
        if (seq > maxSeq) maxSeq = seq;
      }
      session.help.sort((a, b) => a.seq - b.seq || a.atMs - b.atMs);
    }
    const next = cleanSeq(input.nextSeq);
    session.nextSeq = Math.max(next, maxSeq + 1, 1);
  } catch {
    return emptySession();
  }
  return session;
}

export function isRunning(session) {
  const s = normalizeSession(session);
  return s.startedAt !== null && s.stoppedAt === null;
}

/** Ab tak ka samay (ms). Ghadi peeche jaaye to bhi negative nahi. */
export function elapsedMs(session, now = Date.now()) {
  const s = normalizeSession(session);
  if (s.startedAt === null) return 0;
  if (s.stoppedAt !== null) return s.accumulatedMs;
  const end = cleanEpoch(now);
  if (end === null) return s.accumulatedMs;
  const delta = Math.max(0, end - s.startedAt);
  return Math.min(MAX_ELAPSED_MS, delta);
}

function result(session, ok, reason) {
  return reason ? { session, ok, reason } : { session, ok };
}

/** Creator code chuno/badlo (sirf C-01..C-10; naam kabhi nahi). */
export function setCreatorCode(session, code) {
  const s = normalizeSession(session);
  if (!CREATOR_CODES.includes(code)) return result(s, false, 'bad-code');
  s.creatorCode = code;
  return result(s, true);
}

/** Session shuru karo. Ek baar shuru, ghadi rukti nahi (no pause). */
export function startSession(session, now = Date.now()) {
  const s = normalizeSession(session);
  if (s.startedAt !== null) return result(s, false, 'already-started');
  const at = cleanEpoch(now);
  if (at === null) return result(s, false, 'bad-clock');
  s.startedAt = at;
  s.accumulatedMs = 0;
  return result(s, true);
}

/** Session khatm karo; kul samay wahin jam jaata hai. */
export function stopSession(session, now = Date.now()) {
  const s = normalizeSession(session);
  if (s.startedAt === null) return result(s, false, 'not-started');
  if (s.stoppedAt !== null) return result(s, false, 'already-stopped');
  const at = cleanEpoch(now);
  if (at === null || at < s.startedAt) return result(s, false, 'bad-clock');
  s.accumulatedMs = elapsedMs(s, at);
  s.stoppedAt = at;
  return result(s, true);
}

/**
 * Milestone dabao — pehli baar ka samay jam jaata hai. Session
 * chalte hue hi chalega; dobara dabane se purana samay nahi badlega.
 */
export function markMilestone(session, key, now = Date.now()) {
  const s = normalizeSession(session);
  if (!MILESTONES.some((m) => m.key === key)) return result(s, false, 'bad-milestone');
  if (s.startedAt === null) return result(s, false, 'not-started');
  if (s.stoppedAt !== null) return result(s, false, 'already-stopped');
  if (s.milestones[key] !== null) return result(s, false, 'already-marked');
  s.milestones[key] = { atMs: elapsedMs(s, now), seq: s.nextSeq };
  s.nextSeq += 1;
  return result(s, true);
}

/** "Madad maangi" — har baar ka samay aur chhota note (chaaho to). */
export function addHelp(session, now = Date.now(), note = '') {
  const s = normalizeSession(session);
  if (s.startedAt === null) return result(s, false, 'not-started');
  if (s.stoppedAt !== null) return result(s, false, 'already-stopped');
  if (s.help.length >= MAX_HELP_EVENTS) return result(s, false, 'too-many');
  s.help.push({ atMs: elapsedMs(s, now), seq: s.nextSeq, note: cleanNote(note) });
  s.nextSeq += 1;
  return result(s, true);
}

/** Galti sudhaaro: sabse aakhiri entry (milestone ya madad) hatao. */
export function undoLast(session) {
  const s = normalizeSession(session);
  let best = null;
  for (const { key } of MILESTONES) {
    const m = s.milestones[key];
    if (m && (best === null || m.seq > best.seq)) best = { kind: 'milestone', key, seq: m.seq };
  }
  for (let i = 0; i < s.help.length; i++) {
    if (best === null || s.help[i].seq > best.seq) {
      best = { kind: 'help', index: i, seq: s.help[i].seq };
    }
  }
  if (best === null) return result(s, false, 'nothing-to-undo');
  if (best.kind === 'milestone') s.milestones[best.key] = null;
  else s.help.splice(best.index, 1);
  return result(s, true);
}

/**
 * Is creator ka gate-2 sach: publish hua? 30 minute se kam mein?
 * Publish se pehle madad mili? Teenon sahi tabhi pass.
 */
export function verdict(session) {
  const s = normalizeSession(session);
  const publish = s.milestones.publish;
  const publishMs = publish ? publish.atMs : null;
  const helpBeforePublish =
    publishMs === null
      ? s.help.length
      : s.help.filter((h) => h.atMs <= publishMs).length;
  const under30 = publishMs !== null && publishMs < GATE_LIMIT_MS;
  const unaided = publishMs !== null && helpBeforePublish === 0;
  const gate2Pass = publishMs !== null && under30 && unaided;
  let status;
  if (s.startedAt === null) status = 'not-started';
  else if (publishMs !== null) status = gate2Pass ? 'published-pass' : 'published-fail';
  else if (s.stoppedAt !== null) status = 'stopped-no-publish';
  else status = 'running';
  return {
    status,
    published: publishMs !== null,
    publishMs,
    under30,
    unaided,
    helpBeforePublish,
    helpTotal: s.help.length,
    gate2Pass,
  };
}

/** ms ko "MM:SS" (ghante ho to "H:MM:SS") mein dikhao. */
export function formatDuration(ms) {
  const clean = cleanMs(ms);
  const totalSec = Math.floor((clean === null ? 0 : clean) / 1000);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60) % 60;
  const hours = Math.floor(totalSec / 3600);
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0
    ? `${hours}:${pad(min)}:${pad(sec)}`
    : `${pad(min)}:${pad(sec)}`;
}

function clockText(epoch) {
  const d = new Date(epoch);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Score sheet par utaarne layak summary — sirf code, samay aur
 * sach. Jo nahi hua, wo "नहीं हुआ" likha aayega, khaali nahi.
 */
export function summaryText(session, now = Date.now()) {
  const s = normalizeSession(session);
  const v = verdict(s);
  const lines = [];
  lines.push(`Creator code: ${s.creatorCode || '(code नहीं चुना)'}`);
  if (s.startedAt === null) {
    lines.push('Session: अभी शुरू नहीं हुआ');
    return lines.join('\n');
  }
  lines.push(`Session शुरू (घड़ी): ${clockText(s.startedAt)}`);
  if (s.stoppedAt !== null) {
    lines.push(`Session ख़त्म (घड़ी): ${clockText(s.stoppedAt)}`);
  }
  lines.push(`कुल समय: ${formatDuration(elapsedMs(s, now))} (mm:ss)`);
  for (const { key, labelHi } of MILESTONES) {
    const m = s.milestones[key];
    lines.push(`${labelHi}: ${m ? formatDuration(m.atMs) : 'नहीं हुआ'}`);
  }
  lines.push(`मदद माँगी: ${s.help.length} बार`);
  for (const h of s.help) {
    lines.push(`  - ${formatDuration(h.atMs)} पर${h.note ? ` — ${h.note}` : ''}`);
  }
  lines.push(
    `Publish 30 मिनट से कम में: ${v.published ? (v.under30 ? 'हाँ' : 'ना') : 'publish नहीं हुआ'}`
  );
  lines.push(
    `बिना मदद publish: ${v.published ? (v.unaided ? 'हाँ' : 'ना') : 'publish नहीं हुआ'}`
  );
  lines.push(`Gate-2 (publish + <30 मिनट + बिना मदद): ${v.gate2Pass ? 'PASS' : 'pass नहीं'}`);
  return lines.join('\n');
}

// --- Optional storage adapter -------------------------------------------------
// Wahi adapter shape jo src/scorecard-tally.js ka hai:
// getItem/setItem/removeItem (localStorage) ya get/set/delete (Map).
// Adapter na ho to kuch save nahi hota aur caller ko sach pata chalta hai.

function adapterOps(storage) {
  if (!storage || typeof storage !== 'object') return null;
  try {
    return adapterOpsInner(storage);
  } catch {
    return null;
  }
}

function adapterOpsInner(storage) {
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
  return null;
}

/** Session ko storage mein save karo. Returns { saved, reason? }. */
export function saveSession(session, storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { saved: false, reason: 'no-storage' };
  const record = { version: TRACKER_VERSION, session: normalizeSession(session) };
  try {
    ops.set(TRACKER_STORAGE_KEY, JSON.stringify(record));
  } catch {
    return { saved: false, reason: 'storage-error' };
  }
  return { saved: true, key: TRACKER_STORAGE_KEY };
}

/**
 * Saved session load karo. Adapter na ho, kuch saved na ho, ya
 * record corrupt ho to khaali session — corrupt record par aadha
 * bharosa kabhi nahi.
 */
export function loadSession(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return emptySession();
  let raw;
  try {
    raw = ops.get(TRACKER_STORAGE_KEY);
  } catch {
    return emptySession();
  }
  if (typeof raw !== 'string' || raw === '' || raw.length > MAX_TRACKER_RECORD_CHARS) {
    return emptySession();
  }
  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return emptySession();
  }
  if (!record || typeof record !== 'object' || record.version !== TRACKER_VERSION) {
    return emptySession();
  }
  return normalizeSession(record.session);
}

/** Saved session hatao. Returns { cleared }. */
export function clearSession(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { cleared: false, reason: 'no-storage' };
  try {
    ops.remove(TRACKER_STORAGE_KEY);
  } catch {
    return { cleared: false, reason: 'storage-error' };
  }
  return { cleared: true, key: TRACKER_STORAGE_KEY };
}
