// Kheluma verification harness — Wave 2 Task 32 + Wave 3 Task 42.
// Real-browser checks that Node tests cannot prove: IndexedDB
// save/load/delete, service-worker registration, Cache Storage contents,
// manifest icons — plus a manual offline-reload checklist (Hindi/English)
// and the pilot first-session phone-check (touch, share, QR, export,
// Hindi readability, measured low-end FPS, airplane-mode reload).
//
// Honesty rules:
//  - Every check reports PASS, FAIL or UNTESTED. Nothing defaults to PASS.
//  - Manual steps stay UNTESTED until a human ticks them on the device.
//  - Overall is PASS only when every check (auto + manual) passed.
//  - The IDB check uses its OWN throwaway database ("kheluma-verify"),
//    never the user's real "kheluma" projects database.
// Logic is environment-injected so Node tests can drive it with fakes;
// the browser wiring at the bottom only runs on verify.html.

export const PASS = 'PASS';
export const FAIL = 'FAIL';
export const UNTESTED = 'UNTESTED';
export const VERIFY_DB_NAME = 'kheluma-verify';

// App-shell entries the offline cache must hold (subset of sw.js precache).
export const EXPECTED_CACHE_URLS = [
  './index.html', './styles.css', './manifest.webmanifest',
  './icon.svg', './icon-192.png', './icon-512.png',
  './verify.html', './src/app.js', './src/verify.js',
];

// Checklist shown on verify.html. kind "auto" runs in code; kind "manual"
// can only be confirmed by a person on the real device (airplane mode…).
export const CHECKS = [
  { id: 'idb', kind: 'auto',
    hi: 'IndexedDB: सेव → लोड → हटाओ (अलग जाँच-डेटाबेस में)',
    en: 'IndexedDB: save → load → delete (separate verify database)' },
  { id: 'sw', kind: 'auto',
    hi: 'Service worker रजिस्टर हुआ और सक्रिय है',
    en: 'Service worker registered and active' },
  { id: 'cache', kind: 'auto',
    hi: 'ऑफ़लाइन कैश में ऐप-शेल (index, styles, manifest, icons) है',
    en: 'Offline cache holds the app shell (index, styles, manifest, icons)' },
  { id: 'manifest', kind: 'auto',
    hi: 'Manifest में 192/512 PNG + maskable icon हैं',
    en: 'Manifest lists 192/512 PNG + maskable icons' },
  { id: 'offline-reload', kind: 'manual', group: 'pilot-first-session',
    hi: 'हवाई-जहाज़ मोड: पहले ऑनलाइन एक बार खोलो, फिर हवाई-जहाज़ मोड चालू करके पेज फिर खोलो (रीलोड) — खेलुमा खुलना चाहिए',
    en: 'Airplane mode: open once online first, then turn airplane mode on and reload — Kheluma should still open' },
  { id: 'offline-save', kind: 'manual',
    hi: 'ऑफ़लाइन गेम बनाकर सेव करो, पेज बंद करके फिर खोलो — गेम मिलना चाहिए',
    en: 'Make + save a game offline, close and reopen — the game is still there' },
  { id: 'install-icon', kind: 'manual',
    hi: 'होम स्क्रीन पर ऐप लगाओ — आइकन गोल/चौकोर मास्क में कटा न हो',
    en: 'Install to home screen — icon is not clipped by the round/square mask' },
  // Wave 3 Task 42: pilot first session on a real phone. All manual —
  // they stay UNTESTED until a person does them on that phone. The FPS
  // item is ticked by nobody: only a real rAF measurement on the device
  // (button on verify.html) may turn it PASS/FAIL.
  { id: 'pilot-touch-48', kind: 'manual', group: 'pilot-first-session',
    hi: 'टच बटन टैप-टेस्ट: खेल के बायाँ/दायाँ/कूदो बटन कम-से-कम 48px के हों, अँगूठे से बिना चूके दबें और पेज स्क्रॉल न हो',
    en: 'Touch tap test: left/right/jump buttons are at least 48px, thumb taps land first try, page does not scroll' },
  { id: 'pilot-share-link', kind: 'manual', group: 'pilot-first-session',
    hi: 'शेयर-लिंक खोलो: साझा किया लिंक (दूसरे टैब/फ़ोन में) खोलने पर वही गेम खुले और खेला जा सके',
    en: 'Share link opens: opening the shared link (other tab/phone) loads the same game, playable' },
  { id: 'pilot-qr-scan', kind: 'manual', group: 'pilot-first-session',
    hi: 'QR स्कैन नोट: दूसरे फ़ोन के कैमरे से QR स्कैन करो — सही लिंक खुले (एक ही फ़ोन पर स्कैन नहीं होता, यह नोट लिखो)',
    en: 'QR scan note: scan the QR with another phone camera — the right link opens (note: same phone cannot scan itself)' },
  { id: 'pilot-export-download', kind: 'manual', group: 'pilot-first-session',
    hi: 'एक्सपोर्ट डाउनलोड: HTML/JSON एक्सपोर्ट डाउनलोड हो और डाउनलोड हुई फ़ाइल खुलकर गेम चले',
    en: 'Export download: HTML/JSON export downloads and the downloaded file opens and plays' },
  { id: 'pilot-hindi-readable', kind: 'manual', group: 'pilot-first-session',
    hi: 'हिंदी पढ़ने-योग्य: हिंदी अक्षर बिना ज़ूम किए साफ़ पढ़े जाएँ, मात्राएँ/संयुक्ताक्षर कटे या टूटे न हों',
    en: 'Hindi readability: Hindi text reads clearly without zoom, matras/conjuncts not clipped or broken' },
  { id: 'pilot-lowend-fps', kind: 'manual', group: 'pilot-first-session',
    hi: 'धीमे फ़ोन पर FPS नापो: नीचे वाले FPS बटन से इसी फ़ोन पर नापो — बिना नापे यह UNTESTED रहेगा',
    en: 'Low-end FPS: measure on this phone with the FPS button below — UNTESTED until really measured' },
];

// Pilot first-session order (Task 42): the manual steps a pilot runs in
// their first sitting, airplane-mode reload included. Derived, not a
// second copy of the labels, so the two lists can never drift apart.
export const PILOT_FIRST_SESSION_IDS = CHECKS
  .filter((c) => c.group === 'pilot-first-session')
  .map((c) => c.id);

export const result = (id, status, detail = '') => ({ id, status, detail });

/** Overall verdict: FAIL beats UNTESTED beats PASS. Empty = UNTESTED. */
export function summarize(results) {
  const counts = { PASS: 0, FAIL: 0, UNTESTED: 0 };
  for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
  const overall = results.length === 0 ? UNTESTED
    : counts.FAIL > 0 ? FAIL
    : counts.UNTESTED > 0 ? UNTESTED
    : PASS;
  return { overall, counts, total: results.length };
}

// ---- Pilot first-session measurement helpers (Task 42, pure) --------------

/** Minimum touch-target edge in CSS px (matches src/touch.js MIN_TARGET_PX). */
export const MIN_TAP_TARGET_PX = 48;

/**
 * Judge measured tap-target sizes: [{ id?, width, height }, ...] (a bare
 * number means a square of that edge). Empty/unmeasurable input is
 * UNTESTED — never PASS; any edge under 48px is FAIL with the culprits.
 */
export function checkTapTargets(sizes, minPx = MIN_TAP_TARGET_PX) {
  const rows = (Array.isArray(sizes) ? sizes : []).map((s, i) => {
    const width = typeof s === 'number' ? s : s?.width;
    const height = typeof s === 'number' ? s : s?.height;
    return { id: s?.id ?? `target-${i + 1}`, width, height };
  }).filter((r) => Number.isFinite(r.width) && Number.isFinite(r.height));
  if (rows.length === 0) {
    return result('pilot-touch-48', UNTESTED, 'no tap targets measured on a real phone yet');
  }
  const small = rows.filter((r) => r.width < minPx || r.height < minPx);
  return small.length
    ? result('pilot-touch-48', FAIL,
      `under ${minPx}px: ${small.map((r) => `${r.id} ${r.width}x${r.height}`).join(', ')}`)
    : result('pilot-touch-48', PASS,
      `all ${rows.length} tap targets >= ${minPx}px (measured on device)`);
}

// Low-end FPS verdict thresholds. A cheap phone sustaining ~30 FPS
// average with p95 frame <= 50 ms is playable for a 2D platformer;
// smoother than ~50 FPS average / p95 <= 25 ms is labelled "smooth".
// Fewer than minFrames frame deltas proves nothing: UNTESTED.
export const FPS_THRESHOLDS = Object.freeze({
  minFrames: 30,
  passAvgFps: 30,
  passP95Ms: 50,
  smoothAvgFps: 50,
  smoothP95Ms: 25,
  jankMs: 1000 / 30, // slower than two 60 Hz frames
});

/**
 * Pure frame-time measurement from requestAnimationFrame timestamps
 * (ms, e.g. performance.now() values). Non-finite stamps and
 * non-positive deltas (duplicate/backwards stamps) are dropped and
 * counted, never averaged in. Returns avg/p95 frame time + FPS and an
 * honest verdict: UNTESTED below minFrames, else PASS/FAIL by
 * FPS_THRESHOLDS. No clock is read here — callers pass real stamps, so
 * Node tests cannot fake a device PASS into existence.
 */
export function measureFrameTimes(timestamps, thresholds = FPS_THRESHOLDS) {
  const t = { ...FPS_THRESHOLDS, ...(thresholds ?? {}) };
  const stamps = (Array.isArray(timestamps) ? timestamps : [])
    .filter((s) => typeof s === 'number' && Number.isFinite(s));
  const deltas = [];
  let dropped = 0;
  for (let i = 1; i < stamps.length; i += 1) {
    const d = stamps[i] - stamps[i - 1];
    if (d > 0) deltas.push(d); else dropped += 1;
  }
  const base = {
    frames: deltas.length, dropped, durationMs: deltas.reduce((a, b) => a + b, 0),
    avgFrameMs: 0, avgFps: 0, medianFrameMs: 0, p95FrameMs: 0, p95Fps: 0,
    minFrameMs: 0, maxFrameMs: 0, jankFrames: 0,
  };
  if (deltas.length === 0) {
    return { ...base, status: UNTESTED, verdict: 'untested',
      detail: 'no frame timestamps measured yet — run the FPS button on the phone' };
  }
  const sorted = [...deltas].sort((a, b) => a - b);
  const avgFrameMs = base.durationMs / deltas.length;
  const mid = Math.floor(sorted.length / 2);
  const medianFrameMs = sorted.length % 2 === 1
    ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  // Nearest-rank p95: deterministic and easy to hand-check in tests.
  const p95FrameMs = sorted[Math.min(sorted.length - 1,
    Math.max(0, Math.ceil(0.95 * sorted.length) - 1))];
  const m = {
    ...base,
    avgFrameMs, avgFps: 1000 / avgFrameMs,
    medianFrameMs, p95FrameMs, p95Fps: 1000 / p95FrameMs,
    minFrameMs: sorted[0], maxFrameMs: sorted[sorted.length - 1],
    jankFrames: deltas.filter((d) => d > t.jankMs + 1e-6).length,
  };
  if (m.frames < t.minFrames) {
    return { ...m, status: UNTESTED, verdict: 'untested',
      detail: `only ${m.frames} frames measured (need >= ${t.minFrames}) — measure longer on the phone` };
  }
  // 1e-6 epsilon: exactly-30-FPS stamps must not fail on float dust.
  const pass = m.avgFps + 1e-6 >= t.passAvgFps && m.p95FrameMs <= t.passP95Ms + 1e-6;
  const verdict = !pass ? 'janky'
    : (m.avgFps + 1e-6 >= t.smoothAvgFps && m.p95FrameMs <= t.smoothP95Ms + 1e-6)
      ? 'smooth' : 'ok';
  return { ...m, status: pass ? PASS : FAIL, verdict,
    detail: `${m.frames} frames on this device: avg ${m.avgFps.toFixed(1)} FPS `
      + `(${avgFrameMs.toFixed(1)} ms), p95 ${p95FrameMs.toFixed(1)} ms `
      + `(${m.p95Fps.toFixed(1)} FPS), jank ${m.jankFrames} — ${verdict} `
      + `(pass needs avg >= ${t.passAvgFps} FPS and p95 <= ${t.passP95Ms} ms)` };
}

/** Checklist result for the FPS item, from real measured timestamps. */
export function frameTimeResult(timestamps, thresholds) {
  const m = measureFrameTimes(timestamps, thresholds);
  return result('pilot-lowend-fps', m.status, m.detail);
}

// ---- IndexedDB save/load/delete ------------------------------------------
function idbRequest(makeRequest) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = makeRequest(); } catch (e) { reject(e); return; }
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
  });
}

export async function runIdbCheck({ indexedDB: idb = globalThis.indexedDB } = {}) {
  if (!idb || typeof idb.open !== 'function') {
    return result('idb', UNTESTED, 'IndexedDB not available in this browser/context');
  }
  const probe = { id: 'verify-probe', value: `kheluma-${Date.now()}` };
  let db;
  try {
    db = await new Promise((resolve, reject) => {
      const req = idb.open(VERIFY_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('probe')) {
          req.result.createObjectStore('probe', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
      req.onblocked = () => reject(new Error('IndexedDB open blocked'));
    });
    const store = (mode) => db.transaction('probe', mode).objectStore('probe');
    await idbRequest(() => store('readwrite').put(probe));
    const loaded = await idbRequest(() => store('readonly').get(probe.id));
    if (!loaded || loaded.value !== probe.value) {
      return result('idb', FAIL, 'saved record did not load back identically');
    }
    await idbRequest(() => store('readwrite').delete(probe.id));
    const afterDelete = await idbRequest(() => store('readonly').get(probe.id));
    if (afterDelete !== undefined) {
      return result('idb', FAIL, 'record still present after delete');
    }
    return result('idb', PASS, 'save/load/delete round-trip ok (verify database)');
  } catch (e) {
    return result('idb', FAIL, String(e?.message ?? e));
  } finally {
    try { db?.close?.(); } catch { /* closing is best-effort */ }
  }
}

// ---- Service worker --------------------------------------------------------
export async function runServiceWorkerCheck({
  navigator: nav = globalThis.navigator, swUrl = 'sw.js',
} = {}) {
  if (!nav || !nav.serviceWorker || typeof nav.serviceWorker.register !== 'function') {
    return result('sw', UNTESTED, 'serviceWorker unsupported here (needs HTTPS or localhost)');
  }
  try {
    const reg = await nav.serviceWorker.register(swUrl, { scope: './' });
    const worker = reg.active || reg.waiting || reg.installing;
    if (!worker) return result('sw', FAIL, 'registered but no active/waiting/installing worker');
    const controlled = Boolean(nav.serviceWorker.controller);
    return result('sw', PASS,
      `worker state=${worker.state ?? 'unknown'}, page controlled=${controlled}`
      + (controlled ? '' : ' (reload once so the worker controls the page)'));
  } catch (e) {
    return result('sw', FAIL, String(e?.message ?? e));
  }
}

// ---- Cache Storage ---------------------------------------------------------
export async function runCacheCheck({
  caches: cacheStorage = globalThis.caches, expected = EXPECTED_CACHE_URLS,
} = {}) {
  if (!cacheStorage || typeof cacheStorage.match !== 'function') {
    return result('cache', UNTESTED, 'Cache Storage not available in this browser/context');
  }
  try {
    const names = typeof cacheStorage.keys === 'function' ? await cacheStorage.keys() : [];
    const ours = names.filter((n) => n.startsWith('kheluma-cache-'));
    if (ours.length === 0) {
      return result('cache', FAIL, 'no kheluma-cache-* cache yet (open the app once online)');
    }
    const missing = [];
    for (const url of expected) {
      if (!(await cacheStorage.match(url, { ignoreSearch: true }))) missing.push(url);
    }
    return missing.length
      ? result('cache', FAIL, `missing from cache: ${missing.join(', ')}`)
      : result('cache', PASS, `${ours.join(', ')} holds all ${expected.length} shell entries`);
  } catch (e) {
    return result('cache', FAIL, String(e?.message ?? e));
  }
}

// ---- Manifest icons --------------------------------------------------------
export function checkManifestIcons(manifest) {
  const icons = Array.isArray(manifest?.icons) ? manifest.icons : [];
  const has = (sizes, purpose) => icons.some((i) =>
    i.type === 'image/png' && String(i.sizes).includes(sizes)
    && String(i.purpose ?? 'any').split(/\s+/).includes(purpose));
  const missing = [];
  if (!has('192x192', 'any')) missing.push('192 any');
  if (!has('512x512', 'any')) missing.push('512 any');
  if (!has('512x512', 'maskable')) missing.push('512 maskable');
  return missing.length
    ? result('manifest', FAIL, `missing PNG icons: ${missing.join(', ')}`)
    : result('manifest', PASS, '192/512 PNG + maskable icons listed');
}

export async function runManifestCheck({ fetchFn = globalThis.fetch } = {}) {
  if (typeof fetchFn !== 'function') return result('manifest', UNTESTED, 'fetch unavailable');
  try {
    const res = await fetchFn('manifest.webmanifest');
    if (!res?.ok) return result('manifest', FAIL, `manifest fetch HTTP ${res?.status ?? '?'}`);
    return checkManifestIcons(await res.json());
  } catch (e) {
    return result('manifest', FAIL, String(e?.message ?? e));
  }
}

/** Run every auto check; manual checks come back UNTESTED, always. */
export async function runAutoChecks(env = {}) {
  const auto = await Promise.all([
    runIdbCheck(env), runServiceWorkerCheck(env),
    runCacheCheck(env), runManifestCheck(env),
  ]);
  const manual = CHECKS.filter((c) => c.kind === 'manual')
    .map((c) => result(c.id, UNTESTED, 'manual step — not run yet'));
  return [...auto, ...manual];
}

// ---- Browser wiring (verify.html only; inert in Node) ----------------------
if (typeof document !== 'undefined' && document.getElementById?.('verify-run')) {
  const list = document.getElementById('verify-list');
  const summary = document.getElementById('verify-summary');
  const state = new Map(CHECKS.map((c) => [c.id, result(c.id, UNTESTED, 'not run yet')]));

  const render = () => {
    list.textContent = '';
    for (const check of CHECKS) {
      const r = state.get(check.id);
      const li = document.createElement('li');
      const badge = document.createElement('strong');
      badge.textContent = `[${r.status}] `;
      badge.className = `verify-${r.status.toLowerCase()}`;
      li.append(badge, `${check.hi} · ${check.en}`);
      if (r.detail) li.append(document.createElement('br'), r.detail);
      if (check.id === 'pilot-lowend-fps') {
        // No tick-box: only a real rAF measurement on this phone (FPS
        // button below) may move this off UNTESTED.
        li.append(document.createElement('br'),
          '👇 FPS बटन से नापो / Measure with the FPS button below — no manual tick.');
      } else if (check.kind === 'manual') {
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = r.status === PASS;
        box.setAttribute('aria-label', `${check.hi} / ${check.en}`);
        box.addEventListener('change', () => {
          state.set(check.id, box.checked
            ? result(check.id, PASS, 'confirmed by hand on this device')
            : result(check.id, UNTESTED, 'manual step — not confirmed'));
          render();
        });
        label.append(box, ' हो गया / Done on this device');
        li.append(document.createElement('br'), label);
      }
      list.append(li);
    }
    const { overall, counts } = summarize([...state.values()]);
    summary.textContent = `कुल / Overall: ${overall} `
      + `(PASS ${counts.PASS} · FAIL ${counts.FAIL} · UNTESTED ${counts.UNTESTED})`;
  };

  // Pilot FPS measurement: collect real rAF timestamps for ~3 s on THIS
  // device, then judge them with the pure helper. No rAF = UNTESTED.
  const fpsBtn = document.getElementById('verify-fps-run');
  const fpsOut = document.getElementById('verify-fps-result');
  fpsBtn?.addEventListener('click', () => {
    if (typeof requestAnimationFrame !== 'function') {
      state.set('pilot-lowend-fps',
        result('pilot-lowend-fps', UNTESTED, 'requestAnimationFrame unavailable here'));
      if (fpsOut) fpsOut.textContent = 'FPS: UNTESTED — requestAnimationFrame नहीं है / unavailable';
      render();
      return;
    }
    fpsBtn.disabled = true;
    if (fpsOut) fpsOut.textContent = 'FPS नाप रहे हैं… फ़ोन को ऐसे ही रखो / Measuring FPS for ~3s…';
    const stamps = [];
    const step = (now) => {
      stamps.push(now);
      if (stamps.length < 240 && now - stamps[0] < 3000) {
        requestAnimationFrame(step);
        return;
      }
      const r = frameTimeResult(stamps);
      state.set('pilot-lowend-fps', r);
      if (fpsOut) fpsOut.textContent = `FPS: ${r.status} — ${r.detail}`;
      fpsBtn.disabled = false;
      render();
    };
    requestAnimationFrame(step);
  });

  document.getElementById('verify-run').addEventListener('click', async () => {
    summary.textContent = 'चल रहा है… / Running…';
    for (const r of await runAutoChecks()) {
      if (CHECKS.find((c) => c.id === r.id)?.kind === 'auto') state.set(r.id, r);
    }
    render();
  });
  render();
}
