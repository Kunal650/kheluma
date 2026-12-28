// Kheluma service worker — Task 23 (PWA offline) + Wave 3 Task 48.
// Versioned cache: bump CACHE_VERSION on every app-shell change so old
// caches are cleaned up on activate. Cache-first for the app shell,
// network fallback + runtime cache for other same-origin GETs.
// No external URLs: everything precached is same-origin and relative.
// Update flow: install does NOT skipWaiting — a new worker waits until
// the page's update prompt is accepted and posts SKIP_WAITING (below),
// or all tabs close. First install still activates on its own.

const CACHE_VERSION = 'v31'; // v31: Wave 29 (Tasks 206-210) board 207
const CACHE_NAME = `kheluma-cache-${CACHE_VERSION}`;

// App shell. MUST cover index, styles, manifest, icon and every src/*.js
// (enforced by test/pwa.test.js against the files on disk).
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './verify.html',
  './pilot-pack.html',
  './pilot-invite.html',
  './pilot-score-sheet.html',
  './pilot-day-checklist.html',
  './pilot-time-tracker.html',
  './pilot-backup.html',
  './scorecard-tally.html',
  './sample-pack.html',
  './docs/OFFLINE-INSTALL-HINDI.md',
  './src/app.js',
  './src/apply-lang.js',
  './src/editor-keys.js',
  './src/editor.js',
  './src/exporter.js',
  './src/feedback.js',
  './src/input.js',
  './src/landing.js',
  './src/onboarding.js',
  './src/pwa.js',
  './src/qr.js',
  './src/remix.js',
  './src/renderer.js',
  './src/rules.js',
  './src/save-indicator.js',
  './src/scorecard-tally.js',
  './src/schema.js',
  './src/share.js',
  './src/session.js',
  './src/sfx.js',
  './src/signboard.js',
  './src/sim.js',
  './src/storage.js',
  './src/strings.js',
  './src/templates.js',
  './src/touch.js',
  './src/transfer.js',
  './src/validator.js',
  './src/verify.js',
  './src/erase-entity.js',
  './src/error-messages.js',
  './src/new-game.js',
  './src/palette-visibility.js',
  './src/pan-mode.js',
  './src/rule-delete.js',
  './src/zoom.js',
  './src/help-overlay.js',
  './src/tutorial-levels.js',
  './src/tutorial-progress.js',
  './src/thumbnail.js',
  './src/draft-recovery.js',
  './src/share-notice.js',
  './src/tab-conflict.js',
  './src/backup-reminder.js',
  './src/share-card.js',
  './src/win-share-prompt.js',
  './src/pilot-time-tracker.js',
  './src/pilot-backup.js',
];

self.addEventListener('install', (event) => {
  // No skipWaiting here (Task 48): updates wait for the user's prompt
  // answer instead of swapping the app mid-session.
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS)),
  );
});

// Page accepted the update prompt (src/pwa.js buildSkipWaitingMessage).
// Task 195: sirf apne scope ke page ka sandesh maano — same-origin
// doosra project bhi registration pakad kar update zabardasti na kare.
const SCOPE_PATH = new URL('./', self.location.href).pathname;
self.addEventListener('message', (event) => {
  const src = event.source && event.source.url ? new URL(event.source.url) : null;
  if (event.data && event.data.type === 'SKIP_WAITING' &&
      src && src.origin === self.location.origin &&
      src.pathname.startsWith(SCOPE_PATH)) {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith('kheluma-cache-') && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // never proxy/cache cross-origin

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached; // cache-first: offline app shell
      return fetch(request)
        .then((response) => {
          // Task 195: runtime cache sirf apne scope ki chhoti text/
          // icon files — bina hadd badi/binary file quota na khaye.
          const cacheable = response && response.ok &&
            url.pathname.startsWith(SCOPE_PATH) &&
            /\.(?:html|css|js|md|json|webmanifest|svg|png|srt|txt)$/i.test(url.pathname) &&
            Number(response.headers.get('content-length') || 0) <= 2 * 1024 * 1024;
          if (cacheable) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          // Offline navigation fallback: serve the cached app shell.
          if (request.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        });
    }),
  );
});
