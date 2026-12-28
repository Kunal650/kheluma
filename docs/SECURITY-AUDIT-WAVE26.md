# Security re-audit — Wave 26 (Task 195)

Scope: share-link decode, JSON import (HTML import hai hi nahi — import
sirf JSON hai; HTML sirf export hota hai), XSS sinks (`innerHTML` sab),
localStorage/IndexedDB, service worker, export HTML zero-external,
QR/poster, repo secret/personal-data scan.
Regression tests: `test/security-wave26.test.js` (11 naye tests).
Board/ledger/README numbers is audit mein nahi chhue gaye. Push nahi.

## Threat model (sach, bada-chadha kar nahi)

- Hostile game share link / JSON file se aata hai — ye asal boundary hai.
- localStorage/IndexedDB/BroadcastChannel same-origin hain: planted ya
  corrupt record tabhi aata hai jab usi origin par aur code chale
  (GitHub Pages par origin saajha hota hai), ya device par koi data
  badle. In caps ka kaam tab ko hang/crash se bachana hai, same-origin
  XSS ka ilaaj nahi.
- Export runtime sources apne hi repo ki files hain, hostile nahi;
  phir bhi "zero external requests" daava scan + CSP dono se bandha gaya.
- Koi High/Critical nahi mila. Sabse bada asar availability (tab hang/
  OOM) aur daave ki sacchai (export external-load) par tha.

## Findings (sab fix)

| # | Jagah | Finding | Severity | Fix |
|---|--------|---------|----------|-----|
| F1 | app import | File bina size jaanche poori memory mein padhti thi (`file.text()`), cap uske baad lagta tha. Badi hostile `.json` (GB) tab OOM/hang kar sakti thi; read fail par unhandled rejection, koi status nahi. | Medium (user ko file khud chunni padti hai; asar ek tab) | `file.size > MAX_JSON_BYTES` par padhe bina `TOO_LARGE` Hindi status; read error par `BAD_JSON` status. |
| F2 | exporter | "Zero external" scan denylist tha aur bypass hota tha: `new Audio(https://…)`, `createElement('script')` + `s["sr"+"c"]=…`, `window.open`, `location.assign`, form `action=https://…`, meta-refresh string, CSS `image-set("https://…")` — sab `ok:true, externalRequests:0` dete the (measure kiya). | Medium (daava jhootha pad sakta tha; runtime apna hai isliye asal load aaj nahi hota) | Scan mein ye constructs jode + exported HTML mein CSP meta (`default-src 'none'`, connect/img/media/form/base band) taaki scan chooke tab bhi browser bahar load na kare. Navigation CSP nahi rokta — residual mein. |
| F3 | schema | `validateGame` hamesha poora `JSON.stringify` karta tha: 20 MB naam wala game 2.6 s leta tha (measure kiya), planted IDB/draft record har list/open par ye kharcha deta. | Low-Medium | Pehle se invalid game par stringify nahi; props/settings string kul lambai early-bail gin kar `TOO_LARGE`, phir bounded stringify. 20 MB naam ab ~10 ms. |
| F4 | storage | `listProjects` saare records `getAll()` se memory mein + har ek validate karta tha; planted hazaaron records list hang karte. Save-count bhi poora `getAll`. | Low (same-origin planted chahiye) | `MAX_LISTED_PROJECTS = 500`; IDB `getAll(null, limit)`/`getAllKeys(null, limit)`, memory slice; save-count sirf `maxProjects` tak padhta hai. 500 se zyada planted record list mein nahi dikhenge (residual). |
| F5 | localStorage | Draft/session-flag, tutorial-progress, backup-reminder, feedback records bina size cap `JSON.parse` hote the; backup `lastBackup` kitni bhi lambi string wapas likhi jaati thi; feedback text regex/trim cap se pehle poori vishaal string par chalta tha. | Low | Parse se pehle caps (draft 512 KiB = likhne wali cap, flag/tutorial/backup 4 KiB, feedback 8 KiB); fingerprint ≤64; feedback raw text >8 KiB pehle reject. |
| F6 | share encode | `baseUrl` scheme jaancha nahi jaata tha: `javascript:`/`data:`/protocol-relative `//evil…` base share link ko script/phishing URL bana deta. | Low (base app mein `location.href` hai; caller galti/hostile caller chahiye) | Sirf `http(s)://`, `file://` ya relative base; baaki `SHARE_BAD_BASE`. |
| F7 | index | Koi CSP nahi tha — kahin XSS chookta to bahar script/connect khula tha. | Low (defence-in-depth; koi XSS mila nahi) | CSP meta: `default-src 'self'; script-src 'self'`; style `unsafe-inline` (noscript/inline style), img `data:/blob:` (share-card), object/base/form band. Asli browser smoke baaki (residual). |
| F8 | service worker | Runtime cache bina hadd: same-origin koi bhi GET ok response (badi binary bhi) cache mein, quota kha sakta tha. `SKIP_WAITING` koi bhi same-origin page bhej sakta tha (registration pakad kar). | Low | Runtime cache sirf apne scope-path ki text/icon extension + `content-length` ≤2 MiB; `SKIP_WAITING` sirf scope ke page se. `CACHE_VERSION` v28. |

## Jaanch kar surakshit paya (badlav nahi)

- **Share decode caps sahi hain:** input/payload cap decode se pehle,
  strict base64url, frame magic/version/method allowlist, original
  length cap decompress se pehle, LZ/Huffman output preallocated +
  offset/length jaanch, CRC, dictionary expansion cap, phir
  `importGameJSON` sanitise + schema. 500 mutated links fuzz: 0 throw.
- **Import sanitiser sahi hai:** size cap parse se pehle, whitelist
  rebuild, `__proto__/constructor/prototype` drop, props depth/string/
  array/key caps, rules whitelist, warnings cap. Deep-nesting JSON
  (250k) reject hota hai, crash nahi.
- **XSS sink nahi mila:** saare `innerHTML` ya constant hain, ya
  `escapeHTML` se guzre naam/text (project list, signboard card, rule
  form/list, template/tutorial/help), ya apne encoder ka QR SVG
  (input text SVG mein seedha nahi jaata; label escaped). `eval`/
  `Function`/`document.write`/`outerHTML`/`insertAdjacentHTML` kahin
  nahi. Export title/h1 escaped, game JSON `\u003c` escaped —
  `</script>` wala signboard inert (test hai).
- **QR/poster:** poster QR static, link fixed
  `https://kunal650.github.io/kheluma/`, print button hi script hai.
  print-qr mein link `textContent` se dikhta hai. SVG assets mein
  script/event-handler/external href nahi.
- **Secret/personal scan saaf:** 304 files mein koi API key/token/
  private key/`.env`/`.pem` nahi (pattern test ab repo mein hai).
  Kunal ka naam/GitHub username jaan-boojh kar public hai.
  `docs/RESERVE-OUTREACH-PACK.md` mein teesre paksh ke public-page
  phone/email hain — doc khud "public page" kehta hai; hatana hai ya
  nahi, coordinator ka faisla (neeche note).
- **Data kahin jaata nahi:** koi analytics/fetch bahar nahi; feedback
  (phone model samet) sirf localStorage mein, share link mein sirf game.

## Coordinator ke liye note (feature area — is audit mein nahi chhua)

1. **QR-display:** `print-qr.html?link=<koi bhi URL>` auto QR bana deta
   hai — Kheluma branding wali sheet par kisi aur ka QR print ho sakta
   hai (link neeche dikhta hai, isliye Low). **Fix status:** scheme
   check Wave 27 Task 197 mein laga (sirf https/http, userinfo bhi
   reject); host allowlist Wave 28 Task 201 mein laga — sirf
   `kunal650.github.io` aur dev ke liye `localhost`/`127.0.0.1`
   (exact match; subdomain trick, trailing-dot, homograph, LAN IP
   sab reject, trilingual error, purana QR saaf; dono raaste
   `?link=` + paste covered, `test/print-qr-scheme.test.mjs`).
   Bacha hua sach: allowed host ke andar kisi bhi path/query ka QR
   ban sakta hai, aur localhost wala QR scan karne wale ke apne
   device par jayega — ye jaan-boojh kar dev ke liye hai. Asal
   phone scan/print abhi bhi **UNTESTED** hai (Node/fake-DOM saboot
   hi hai). `qrToSVG` ke
   `dark/light` rang verbatim SVG mein jaate hain (doc mein "trusted
   literals" likha hai) — hostile opts mile to SVG injection; aaj koi
   caller hostile opts nahi deta.
2. **Game-naam validation:** naam/signboard/endText mein bidi/control
   chars (U+202A–E, U+2066–69) saaf nahi hote — display ulta/spoof ho
   sakta hai, XSS nahi. Naam-validation kaam ke saath band karna sahi.
3. **Autosave/pilot-tracker:** Wave 26 ke saath-saath chalte kaam
   (Task 192 draft projectId cap, Task 193 pilot tracker) is audit ke
   baad ke badlav hain — unki apni jaanch unke task ki hai; draft par
   sirf upar wala parse-cap (F5) joda gaya.
4. **RESERVE outreach contacts:** upar dekho — public-page daave par
   rakhe hain; repo public hai, isliye ek baar phir soch lena.

## Residual risks (jaane hue, fix nahi)

1. Export CSP navigation nahi rokta: runtime kharab ho to
   `location`/`window.open` bahar le ja sakta hai. Scan ab inhe
   pakadta hai, par denylist kabhi poora saboot nahi — asal bharosa
   apne runtime + CSP par hai.
2. Index CSP asli browser/phone par smoke nahi hua (JSON-LD, share
   card, SW update, install prompt). Node/fake-DOM saboot hi hai;
   real-phone test waise bhi baaki hai.
3. SW runtime cache: `content-length` na ho to badi file phir bhi
   cache ho sakti hai (extension bandish phir bhi hai). IDB
   `getAll(null, count)` purane browser par asal-device saboot baaki.
4. 500 se zyada planted project record list mein chhupenge; delete
   ke liye clear-all hi raasta rahega. Asli seema 50 hai, isliye
   asli user par asar nahi.
5. `parseGame` (schema) sanitise nahi karta — aaj src mein caller
   nahi hai; bhavishya ka caller `importGameJSON` hi use kare.
   Hostile getter wala game object `sanitizeGame` ko throw kara
   sakta hai (validate pehle hota hai, par getter doosri baar badal
   sakta hai) — JSON se aaya game aisa nahi hota.
6. Wave 17 residuals waise ke waise: tab-conflict peer spoofing,
   tally device par forge, thumbnail QR URL scheme caller ki
   zimmedari. `file://` base wala share link local path dikhata hai.
7. Baaki static pages (pilot/poster/print-qr/scorecard) par CSP
   nahi hai — inline script hai, user-data sink nahi mila.

## Tests

- Naye: `test/security-wave26.test.js` — 11 tests pass.
- Targeted (schema/exporter/export-regression/share/storage/
  draft-recovery/tutorial-progress/backup-reminder/feedback/pwa/
  security-wave5+17/transfer/landing/seo-meta/integration/app):
  227 tests pass.
- Poora suite usi samay chalaya jab Wave 26 ke doosre kaam aadhe the:
  1281 pass / 16 fail. Fail mere badlav se nahi: perf shell caps
  (total 939/920 KiB, headroom −19 KiB — audit se pehle bhi toota
  tha), docs test-count pin (naye tests se count badla; board numbers
  badalna is task mein mana tha), QR inline-copy drift + help-overlay
  coverage (QR-display ka chalta kaam), aur kuch file-level fail jo
  alag chalane par pass hue (parallel badlav/load). Cap chupke se
  nahi badhaya — shrink ya cap-review boss ka faisla hai.
