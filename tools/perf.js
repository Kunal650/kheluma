// Kheluma perf/a11y gate helpers (Task 29) — pure functions, no DOM, no
// dependencies, deterministic. Used by the coordinator's bundle-size
// table, the UI contrast check, and frame-time reporting. Nothing here
// reads the filesystem or the clock; callers pass measured numbers in.

// 1 MB in these budgets = 1024 * 1024 bytes (MiB). Budgets from the
// Wave 1 plan: editor bundle <= 1.5 MB, a playable game / HTML export
// <= 2 MB, so both stay cheap on low-end phones and slow networks.
export const MB_BYTES = 1024 * 1024;
export const BUDGETS = Object.freeze({
  editor: Math.floor(1.5 * MB_BYTES),
  game: 2 * MB_BYTES,
  export: 2 * MB_BYTES,
});
export const BUNDLE_GROUPS = Object.freeze(Object.keys(BUDGETS));

export function formatBytes(bytes) {
  const n = typeof bytes === 'number' && Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  // Wave 44 Task 284: seema se just neeche rounding "1024 B" /
  // "1024.0 KiB" bolti thi — unit range ki seema paar. Wahan agla
  // unit; baaki sab purana roop byte-barkarar.
  if (n < 1024) {
    const b = Math.round(n);
    return b < 1024 ? `${b} B` : '1.0 KiB';
  }
  if (n < MB_BYTES) {
    const kib = (n / 1024).toFixed(1);
    return Number(kib) < 1024 ? `${kib} KiB` : '1.00 MiB';
  }
  return `${(n / MB_BYTES).toFixed(2)} MiB`;
}

function checkBytes(name, bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    throw new TypeError(`measureBundle: bytes for "${name}" must be a finite number >= 0`);
  }
  return bytes;
}

// Normalise the accepted inputs into [{ name, bytes, group }]:
//   measureBundle([{ name, bytes, group? }, ...])
//   measureBundle({ 'src/app.js': 12345, ... })            (group: editor)
//   measureBundle({ 'game.html': { bytes, group } , ... })
function normaliseFiles(files) {
  const rows = [];
  const push = (name, bytes, group) => {
    const g = group === undefined || group === null ? 'editor' : group;
    if (!BUNDLE_GROUPS.includes(g)) {
      throw new TypeError(
        `measureBundle: group for "${name}" must be one of ${BUNDLE_GROUPS.join(', ')}`);
    }
    rows.push({ name: String(name), bytes: checkBytes(name, bytes), group: g });
  };
  if (Array.isArray(files)) {
    for (const f of files) {
      if (!f || typeof f !== 'object') {
        throw new TypeError('measureBundle: array entries must be { name, bytes, group? }');
      }
      push(f.name, f.bytes, f.group);
    }
  } else if (files && typeof files === 'object') {
    for (const [name, value] of Object.entries(files)) {
      if (value && typeof value === 'object') push(name, value.bytes, value.group);
      else push(name, value, undefined);
    }
  } else {
    throw new TypeError('measureBundle: files must be an array or an object map');
  }
  return rows;
}

/**
 * Measure a bundle against the size budgets.
 * Returns {
 *   rows: [{ name, group, bytes, kib, share }] sorted largest first
 *          (share = fraction of the grand total, 0..1),
 *   totals: { bytes, kib, byGroup: { editor|game|export:
 *          { bytes, kib, budget, headroom, percent, ok } } },
 *   budgets, ok  // ok = every group that has files is within budget
 * }
 * Groups with no files report bytes 0 and ok true, so a partial
 * measurement never fails a group it did not measure.
 */
export function measureBundle(files, budgets = BUDGETS) {
  const entries = normaliseFiles(files);
  const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0);
  if (!Number.isFinite(totalBytes)) {
    throw new TypeError('measureBundle: total bytes must be finite');
  }
  const rows = entries
    .map((e) => ({
      name: e.name,
      group: e.group,
      bytes: e.bytes,
      kib: e.bytes / 1024,
      share: totalBytes > 0 ? e.bytes / totalBytes : 0,
    }))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));

  const byGroup = {};
  const cleanBudgets = {};
  let ok = true;
  for (const group of BUNDLE_GROUPS) {
    const bytes = entries
      .filter((e) => e.group === group)
      .reduce((sum, e) => sum + e.bytes, 0);
    // Wave 45: kharab budget par default (0 asal seema hai).
    const raw = budgets?.[group];
    const budget = Number.isFinite(raw) && raw >= 0 ? raw : BUDGETS[group];
    cleanBudgets[group] = budget;
    const groupOk = bytes <= budget;
    if (!groupOk) ok = false;
    byGroup[group] = {
      bytes,
      kib: bytes / 1024,
      budget,
      headroom: budget - bytes,
      percent: budget > 0 ? (bytes / budget) * 100 : 0,
      ok: groupOk,
    };
  }

  return {
    rows,
    totals: { bytes: totalBytes, kib: totalBytes / 1024, byGroup },
    budgets: cleanBudgets,
    ok,
  };
}

// Markdown table for docs/board updates: per-file rows plus a budget
// verdict line per group. Deterministic for a given measurement.
export function bundleTableMarkdown(result) {
  const lines = [
    '| File | Group | Size | Share |',
    '| --- | --- | ---: | ---: |',
    ...result.rows.map((r) =>
      `| ${r.name} | ${r.group} | ${formatBytes(r.bytes)} | ${(r.share * 100).toFixed(1)}% |`),
    '',
    ...BUNDLE_GROUPS.map((group) => {
      const t = result.totals.byGroup[group];
      const verdict = t.ok ? 'PASS' : 'FAIL';
      return `- ${group}: ${formatBytes(t.bytes)} / ${formatBytes(t.budget)} ` +
        `(${t.percent.toFixed(1)}% of budget, headroom ${formatBytes(Math.max(0, t.headroom))}) — ${verdict}`;
    }),
  ];
  return lines.join('\n');
}

// --- WCAG contrast -------------------------------------------------------

// Parse '#rgb', '#rrggbb' (the leading # is optional) into [r, g, b]
// 0..255. Throws TypeError on anything else — a typo'd colour must fail
// the gate loudly, not silently pass.
export function parseHex(hex) {
  if (typeof hex !== 'string') throw new TypeError('parseHex: expected a string');
  let s = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(s)) throw new TypeError(`parseHex: invalid hex colour "${hex}"`);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}

// WCAG 2.x relative luminance, 0 (black) .. 1 (white).
export function relativeLuminance(hex) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio, 1 (identical) .. 21 (black on white). Symmetric.
export function contrastRatio(hexA, hexB) {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

// Foreground/background pairs actually used by styles.css today, so the
// gate measures the real UI. `large: true` = large/bold text (WCAG AA
// threshold 3:1 instead of 4.5:1).
export const UI_PALETTE_PAIRS = Object.freeze([
  Object.freeze({ name: 'body text on page background', fg: '#2b2118', bg: '#fff8ec' }),
  Object.freeze({ name: 'button text on button background', fg: '#2b2118', bg: '#ffffff' }),
  Object.freeze({ name: 'button text on selected button', fg: '#2b2118', bg: '#ffd97a' }),
  Object.freeze({ name: 'primary button text (bold)', fg: '#ffffff', bg: '#207a44' }),
  Object.freeze({ name: 'touch button text', fg: '#2b2118', bg: '#ffe9b8', large: true }),
  Object.freeze({ name: 'card text on card background', fg: '#2b2118', bg: '#fff3d6' }),
]);

/**
 * Check contrast pairs: [{ name, fg, bg, large? }] (foreground/background
 * also accepted). Options: { minRatio = 4.5, largeMinRatio = 3 } (WCAG AA).
 * Returns { ok, rows: [{ name, fg, bg, ratio, required, ok, aa, aaa }],
 *           failures: [rows that failed] }.
 */
export function checkContrast(pairs, options = {}) {
  const ratioOr = (v, fb) => Number.isFinite(v) && v > 0 ? v : fb;
  const minRatio = ratioOr(options.minRatio, 4.5);
  const largeMinRatio = ratioOr(options.largeMinRatio, 3);
  if (!Array.isArray(pairs)) throw new TypeError('checkContrast: pairs must be an array');
  const rows = pairs.map((pair) => {
    const fg = pair.fg ?? pair.foreground;
    const bg = pair.bg ?? pair.background;
    const ratio = contrastRatio(fg, bg);
    const required = pair.large ? largeMinRatio : minRatio;
    return {
      name: pair.name ?? `${fg} on ${bg}`,
      fg,
      bg,
      large: Boolean(pair.large),
      ratio,
      required,
      ok: ratio >= required,
      aa: ratio >= required,
      aaa: ratio >= (pair.large ? 4.5 : 7),
    };
  });
  const failures = rows.filter((r) => !r.ok);
  return { ok: failures.length === 0, rows, failures };
}

// --- Frame times ---------------------------------------------------------

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  // Nearest-rank method: deterministic and easy to hand-check.
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))];
}

/**
 * Summarise frame times (milliseconds per frame, e.g. from
 * requestAnimationFrame deltas). Invalid entries (<= 0, NaN, non-number)
 * are ignored. Returns counts and stats; an empty input yields zeros,
 * never NaN. `fps` is 1000/meanMs; `p95Fps` is 1000/p95Ms (the frame
 * rate the slowest 5% of frames sustain). `jankFrames` counts frames
 * slower than two 60 Hz frames (> 33.4 ms).
 */
export function fpsEstimate(frameTimes) {
  const times = (Array.isArray(frameTimes) ? frameTimes : [])
    .filter((t) => typeof t === 'number' && Number.isFinite(t) && t > 0)
    .sort((a, b) => a - b);
  if (times.length === 0) {
    return {
      frames: 0, meanMs: 0, medianMs: 0, p95Ms: 0, minMs: 0, maxMs: 0,
      fps: 0, medianFps: 0, p95Fps: 0, jankFrames: 0,
    };
  }
  const meanMs = times.reduce((sum, t) => sum + t / times.length, 0);
  const mid = Math.floor(times.length / 2);
  const medianMs = times.length % 2 === 1
    ? times[mid]
    : times[mid - 1] / 2 + times[mid] / 2;
  const p95Ms = percentile(times, 95);
  return {
    frames: times.length,
    meanMs,
    medianMs,
    p95Ms,
    minMs: times[0],
    maxMs: times[times.length - 1],
    fps: 1000 / meanMs,
    medianFps: 1000 / medianMs,
    p95Fps: 1000 / p95Ms,
    jankFrames: times.filter((t) => t > 1000 / 30).length,
  };
}

// --- Wave 5 Task 64: shell regression + frame budget ----------------------
// Tighter than BUDGETS.editor (1.5 MiB product ceiling) — growth past
// these caps is a conscious review decision, not silent drift.
// test/perf-wave5.test.js measures the files on disk.
//
// Task 131 shell shrink: Wave 13 tak shell (index + styles + manifest +
// icons + sw + saare src/*.js) 815.6 KiB raw / 272.0 KiB gzip-sum ho gaya
// tha aur cap 880 KiB tak badhana pada tha. Kam-use modules
// (qr/feedback/thumbnail/exporter/help-overlay, Task 146 mein
// validator bhi — sirf apne button ya band help-details par chahiye;
// shell 759.6/760 KiB par tha, headroom 40+ KiB wapas, cap wahi)
// app.js mein dynamic import() se lazy load hote hain, isliye initial
// shell = upar wali files minus LAZY_SHELL_MODULES. Lazy modules service
// worker precache mein rehte hain (offline kaam kare), aur total
// (initial + lazy) par alag cap hai taaki growth lazy mein chhup na sake.
export const LAZY_SHELL_MODULES = Object.freeze([
  'exporter', 'feedback', 'help-overlay', 'qr', 'thumbnail', 'validator', 'backup-reminder', 'share-card',
  // Task 171: templates + tutorial levels sirf list render par, remix
  // sirf apne button par (remix validator ko static import karta tha,
  // isliye validator bhi asal mein boot par load ho raha tha).
  'templates', 'tutorial-levels', 'remix',
]);
export const SHELL_REGRESSION_BUDGETS = Object.freeze({
  // Task 171: caps re-tightened (gate ka drift rule) — initial shell
  // 650,085 B raw / 224,288 B gzip-sum naapa gaya, caps usse ~10% upar.
  raw: 700 * 1024,
  gzip: 245 * 1024,
});
// Initial + lazy milakar total shell cap (purana 880 KiB cap): lazy
// split size chhupa nahi sakta, total growth bhi gate mein hai.
export const SHELL_TOTAL_RAW_BUDGET = 920 * 1024; // Wave 18 boss decision: total 899 KiB, initial 696/760 cap ke andar; lazy growth conscious review se

// 60 fps frame budget. The split is a planning estimate, NOT a
// measurement: sim is measured in Node only (~0.01 ms/tick on the dev
// machine, docs/PERF-GATE.md); canvas render on a low-end phone is
// UNTESTED. Slices must sum to <= FRAME_BUDGET_MS (tested).
export const FRAME_BUDGET_MS = 1000 / 60; // 16.666... ms
export const FRAME_BUDGET_SPLIT_MS = Object.freeze({
  sim: 2, // fixed 1/60 steps, usually 1 per frame (app.js accumulator)
  render: 8, // canvas draw, DPR capped at 2 (renderer capDpr)
  inputLayout: 3, // touch/keyboard handling, DOM status updates
  headroom: 3.6, // GC, browser compositing, slower CPUs
});
