# Export Runtime Fail Kinare — Wave 51 Task 316

> **Wave 53 sweep note:** degraded sfx/css ki seema Wave 52
> Task 321 mein aage band hui (`docs/EXPORT-DEGRADED-WAVE52.md`):
> degraded export pehle chup tha (notice nahi milta tha), toota
> sfx optional hote hue export bigaadta tha, aur comment-only/
> JSON css cache zehreela kar deti thi — teeno fix, notice teeno
> bhasha mein sach bolta hai. Neeche ki baaki seemaein (partial
> syntax, per-fetch timeout, session cache) ab bhi waisi hain.
> Ye doc us samay ka record hai. Real phone/screen-reader ab
> bhi UNTESTED hai.

Wave 50 Task 311 ne 404/khaali runtime par tooti file
"safal" download hona fix kiya tha
(`docs/EXPORT-STALE-WAVE50.md`). Ye task uske aage ke
fetch-fail kinare jaanchta hai: 200 HTML error page
(SPA fallback/captive portal) module ki jagah, galat
content-type, partial/comment-only module, optional
sfx/css fail, ek module fail baaki cache, retry/self-
heal, timeout/abort, do click ek load, stale runtime-
fail, aur JSON dono haal mein. Jaanch asal `boot()`
fake-DOM + seedha `buildExportHtml` chalakar hui
(`test/export-runtime-fail-wave51.test.mjs`, 17 test) —
download blob ka script parse bhi kiya gaya (file
chalegi ya nahi, ye andaza nahi saboot hai).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone, asal captive-portal/
SPA-fallback server, aur screen-reader ghoshna jaanchi
nahi gayi. Board/ledger/README/CHANGELOG is task mein
nahi chhue — coordinator integrate karega. Commit/push
nahi kiya. Pricing/claims nahi badle, scope nahi badha.

## Teen asal bug (probe se saabit, fix se pehle 3/17)

1. **200 HTML/whitespace/partial module par tooti file
   "safal" download hoti thi.** Wave 50 ka `res.ok`
   jaanch 200 wale error page ko nahi pakadta: SPA
   fallback ya captive portal `src/sim.js` par
   `index.html` 200 mein de de to HTML text module ban
   jaata, `buildExportHtml` ok bolta, script syntax-
   error wali file size-report ke saath download hoti.
   Whitespace-only aur comment-only (koi export nahi)
   module par bhi file banti thi jo runtime par
   toot-ti; partial module jisme import kiya naam
   gayab ho (jaise stub `sim` bina `createSim`) bhi
   chup-chaap nikal jaata tha.
   Fix do parat mein:
   - `src/app.js` fetch: content-type `text/html` ya
     `application/json` ho to throw; body khaali ya
     `<` se shuru ho to throw (content-type jhootha/
     gayab ho tab bhi HTML pakda jaaye).
   - `src/exporter.js`: khaali/`<`-shuru required
     module missing gina jaata hai
     (`EXPORT_MISSING_RUNTIME`); export-shunya required
     module fail; har import kiya naam dep ke exports
     mein hona chahiye, warna `name -> dep.export`
     ke saath fail. Syntax-check `new Function` se
     nahi kiya — editor CSP (`script-src 'self'`,
     bina `unsafe-eval`) asal browser mein use rok
     deta, har export toot jaata.
2. **Optional sfx/css fail par poora export fail hota
   tha.** Exporter mein `sfx` optional hai (mute button
   chhup jaata hai) aur css ka `FALLBACK_CSS` hai, par
   `loadRuntimeSources` dono ka fetch fail hone par
   throw kar deta tha — sirf awaaz/style ke liye game
   file hi nahi milti thi. Fix: sfx/css fetch fail par
   degraded export (awaaz bina / fallback css), aur
   exporter taraf bhi HTML/khaali/comment-only sfx
   drop, HTML css par fallback. Degraded hissa cache
   nahi hota — agle export par sirf wahi dobara manga
   jaata hai, server theek ho to self-heal (test pin:
   sfx wapas file mein, required refetch nahi).
3. **Ek module fail = retry par sab dobara; do click =
   do poore load.** Cache sirf poori safalta par banta
   tha. Fix: safal module alag-alag cache (retry sirf
   bacha hua maangta hai, ginati test pin hai), aur
   pending load ek hi promise — do click ek saath hon
   to har file ek baar fetch, dono download phir bhi
   milte hain. Saath mein har fetch par 30s
   `AbortSignal.timeout` (hang hua server export ko
   hamesha pending na rakhe); abort/timeout rejection
   par error status, download nahi, retry safal.

## Kinare jo sahi nikle (test pin)

| Kinara | Vyavhaar |
|---|---|
| Content-type HTML/JSON 200 | Error status, download nahi; theek karke retry safal — kharab text cache zehreela nahi karta |
| `res.text()` beech mein toote (partial body) | Error, download nahi; pehle wale module cache se, retry safal |
| Abort/timeout | Error, download nahi, retry safal; signal wiring source pin |
| Poora safal ke baad doosra export | Zero fetch (cache) |
| Stale runtime-fail | HTML pending + JSON safal, phir der wala HTML fail: JSON ka notice/status nahi kuchalta, HTML download nahi |
| JSON dono haal mein | HTML fetch atka ho tab bhi JSON download; runtime fail ke baad bhi JSON escape hatch chalta hai |
| sfx/css dono degraded | Export safal, script parse hota hai, fallback css lagti hai |

## Seema / note (sach, chhupaya nahi)

- Partial module jisme saare import kiye naam maujood
  hon par beech mein syntax toota ho — ye ab bhi nahi
  pakda jaata (upar CSP wajah). Asal fetch mein aadha
  body aane par `res.text()` khud reject karta hai
  (pin hai); ye seema sirf kata-hua-par-200 file ki
  hai jo server jaan-boojh kar de.
- `AbortSignal.timeout` purane browser mein na ho to
  signal `undefined` jaata hai — export chalta hai,
  bas timeout nahi lagta. 30s har fetch par hai,
  poore load par nahi; dheema network sequential
  10 fetch mein isse zyada le sakta hai, error nahi
  aayega jab tak ek fetch 30s na atke.
- Degraded sfx/css har export par 1–2 fetch dobara
  maangta hai (self-heal ke liye). Offline + required
  cache mein hon to degraded export phir bhi banta hai.
- Session cache purana vyavhaar hai: page khula rehte
  deploy ho jaaye to export purane runtime se banta
  hai, page reload par naya milta hai. Is task mein
  nahi badla.
- **Shell size badha:** `src/app.js` 88,619 → 89,727
  byte (+1,108 raw); `src/exporter.js` (lazy)
  62,942 → 64,109 byte (+1,167 raw). Load-time/perf
  budget test pass hain.
- Asal phone download, asal captive portal, dheema
  2G timeout, screen-reader ghoshna — **UNTESTED**.

## Test

- Naye 17 test (`test/export-runtime-fail-wave51.test.mjs`):
  exporter seedha 6 (HTML/whitespace/comment-only/
  partial required, sfx drop, css fallback) + fake-DOM
  11 (content-type dono, sfx/css degraded + self-heal,
  ek-module-fail cache ginati, partial body, abort,
  do-click ek load, zero-fetch cache, stale fail,
  JSON dono haal). Fix se pehle **3 pass / 14 fail**,
  fix ke baad **17/17**.
- Sambandhit purane set alag runs mein: export-stale-
  wave50, export-notice-more, export-signboard-warning-
  wave48, exporter, export-regression, export-door-more,
  export-play-sim, export-win-lose-copy, export-shrink,
  backup-reminder — **103/103**. Load-time/perf budget
  **17/17**. Security/exporter-consumer set
  (security-wave5/26, wave9-depth, game-name-hindi,
  jam-demo, wave1-final, app) **74/74**.
- Poora suite nahi chalaya (parallel kaam ke beech
  count saaf nahi milte) — "poora suite green" ka
  daava nahi hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/app.js` — `loadRuntimeSources`: content-type/
  body jaanch, per-module cache, ek in-flight load,
  sfx/css degraded + self-heal, 30s timeout signal
- `src/exporter.js` — khaali/HTML module missing/drop,
  export-shunya jaanch, import-naam jaanch, HTML css
  par fallback
- `test/export-runtime-fail-wave51.test.mjs` — naya,
  17 test
- `docs/EXPORT-RUNTIME-FAIL-WAVE51.md` — ye doc
