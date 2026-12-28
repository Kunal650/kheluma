// Kheluma verification harness — Wave 2 Task 32.
// Real-browser checks that Node tests cannot prove: IndexedDB
// save/load/delete, service-worker registration, Cache Storage contents,
// manifest icons — plus a manual offline-reload checklist (Hindi/English).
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
  { id: 'offline-reload', kind: 'manual',
    hi: 'हवाई-जहाज़ मोड चालू करके पेज फिर खोलो — खेलुमा खुलना चाहिए',
    en: 'Turn on airplane mode and reload — Kheluma should still open' },
  { id: 'offline-save', kind: 'manual',
    hi: 'ऑफ़लाइन गेम बनाकर सेव करो, पेज बंद करके फिर खोलो — गेम मिलना चाहिए',
    en: 'Make + save a game offline, close and reopen — the game is still there' },
  { id: 'install-icon', kind: 'manual',
    hi: 'होम स्क्रीन पर ऐप लगाओ — आइकन गोल/चौकोर मास्क में कटा न हो',
    en: 'Install to home screen — icon is not clipped by the round/square mask' },
];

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
      if (check.kind === 'manual') {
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

  document.getElementById('verify-run').addEventListener('click', async () => {
    summary.textContent = 'चल रहा है… / Running…';
    for (const r of await runAutoChecks()) {
      if (CHECKS.find((c) => c.id === r.id)?.kind === 'auto') state.set(r.id, r);
    }
    render();
  });
  render();
}
