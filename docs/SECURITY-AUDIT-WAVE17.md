# Security re-audit — Wave 17 (Task 150)

Scope: `src/tab-conflict.js`, `src/thumbnail.js`, `src/scorecard-tally.js`
(+ uski inline copy `scorecard-tally.html` mein), `src/share-notice.js`.
Hostile input, XSS/injection, storage corruption, caps — teeno jaanche.
Regression tests: `test/security-wave17.test.js` (13 naye tests).
Ledger/board/README is audit mein nahi chhua gaya.

## Threat model (sach, bada-chadha kar nahi)

- BroadcastChannel aur localStorage **same-origin** hain. In modules tak
  hostile data tabhi pahunchta hai jab usi origin par koi aur page/script
  chale (shared hosting par ek hi origin par kai project aam hain),
  storage corrupt/planted ho, ya caller galat/hostile value de de.
  Kheluma ke andar XSS ho to ye caps usey nahi rokengi — ye audit us
  sthiti ka ilaaj nahi hai, sirf in modules ki apni satah band karta hai.
- Game naam/theme/tile id share-link/import se aa sakte hain, isliye
  thumbnail aur banner mein woh untrusted maane gaye hain.
- Scorecard tally sirf is device par hai; device wala khud counts badal
  sakta hai. Ye gate ka saboot nahi, sirf ginne ka auzaar hai (neeche
  residual risks).

## Findings (sab fix, sab Low — koi High/Critical nahi mila)

| # | Module | Finding | Severity | Fix |
|---|--------|---------|----------|-----|
| F1 | tab-conflict | Peers map bina cap: har naye `tabId` par entry, aur har message par poora snapshot scan. 3,000 nakli peer = ~4.3s CPU, 20,000 par tab atak gaya (measure kiya). Memory bhi bina hadd. | Low (same-origin code chahiye; asar ek tab ki availability) | `MAX_TAB_PEERS = 32`; cap par naya peer nahi ghusta, pehle stale saaf hote hain taaki asli tab ko jagah mile. Fix ke baad 20,000 flood = ~0.5s, peerCount 32. |
| F2 | tab-conflict | `hello` flood amplification: har hello par `here` broadcast + localStorage presence write (200 hello = 200 post + 200 write). | Low | 1s window mein zyada se zyada 4 jawab (ek saath khule asli tab/restart ke liye kaafi; throttled tab heartbeat ping se 2.5s mein pakad lega). |
| F3 | tab-conflict | Raw message/presence value bina size cap `JSON.parse` hota tha — vishaal planted storage value har heartbeat (2.5s) par parse hoti. | Low | `MAX_TAB_MESSAGE_CHARS = 2048` parse se pehle (asli message ~600 chars se chhota). |
| F4 | tab-conflict | `tabConflictLabels('__proto__'/'constructor'/'toString')` prototype se truthy milta tha, `.warning` function na hone par warning **throw** karta tha. | Low (lang andar ki state hai, par unknown-lang = Hindi wala vaada tootta tha) | Allowlist (`Object.hasOwn` + string check), baaki sab Hindi. |
| F5 | tab-conflict | Banner mein gameName bina cap/safai: bidi/control chars se chetaavni ulta dikh sakti thi, vishaal naam DOM phula deta. (XSS nahi tha — `textContent` hai.) | Low | Control/bidi saaf, whitespace ek, 80 code-point cap + ellipsis (schema name cap jaisa), pre-slice 1024. Ids mein bhi control/bidi reject. |
| F6 | tab-conflict | Hostile object crash: getter wala message/event/storage/element/state, `createTabConflict(null)`, throw karti ghadi, 1ms heartbeat (khud flood), vishaal `staleMs` (peer kabhi purana nahi). | Low | Sab jagah try/catch se safe fallback; heartbeat 250ms–60s, stale 100ms–60s clamp. |
| F7 | thumbnail | `settings.theme = '__proto__'/'constructor'` par theme khaali milta tha aur tile id `'__proto__'` par `TILE_COLORS[id]` rang ki jagah object — canvas `fillStyle` ko non-string jaata tha (browser ignore karta hai, card kharab/blank ho sakta tha). | Low | `safeTheme()` har rang string jaanchta hai, warna gali palette; `tileColor()` bhi string-only. |
| F8 | thumbnail | Vishaal naam par regex/`Array.from` poori string ghumta tha; vishaal `shareUrl` trim + UTF-8 encode hota tha QR cap jaanchne se pehle. | Low | Naam pre-slice 1024; URL 8192 chars se bada ho to bina encode `too-large` (share cap 8000, QR max payload 2331 bytes). Filename getter-safe. |
| F9 | scorecard-tally | `GATE_CRITERIA` frozen nahi tha — koi bhi script/caller `target` badal kar gate PASS bana sakta tha, jabki comment kehta hai goalposts band hain. | Low (integrity; same-origin script chahiye) | Array + har entry `Object.freeze`. Inline copy `scorecard-tally.html` mein dobara sync ki gayi (pin test pass). |
| F10 | scorecard-tally | Count bina upar-hadd: `1e308`/`999999999` tally mein ghus jaata, display/storage phulta. | Low | `MAX_TALLY_COUNT = 1,000,000` (sabse bada target 10 hai, "entered count dikhao" niyam nahi tootta). |
| F11 | scorecard-tally | `saveTally`/`clearTally` storage throw (quota/privacy) par **throw** karte the — page ka render/reset toot sakta tha. Vishaal stored record bina cap parse hota tha. Getter wala input/storage crash karta tha. | Low | `{saved:false, reason:'storage-error'}` / `{cleared:false, …}`; record cap 4096 chars parse se pehle; getter-safe normalize/adapter. |
| F12 | share-notice | `renderShareNotice` "kabhi throw nahi" kehta tha, par getter wala `ownerDocument`/`appendChild` throw kar deta tha. `clearChildren` ka loop: `removeChild` kuch na hataye to infinite loop. | Low | Poora entry try/catch → `false`; loop cap 10,000, phir `textContent` fallback. |

## Jaanch kar surakshit paya (badlav nahi)

- **XSS surface nahi hai:** chaaro modules mein `innerHTML`/`eval`/
  `Function`/`document.write` nahi. Banner aur notice `textContent` se
  lagte hain; notice text frozen table se, lang/context allowlist se
  (`__proto__` lang bhi Hindi fallback — test hai). `scorecard-tally.html`
  ke do `innerHTML` sirf constant `PASS/pending` strings jodte hain,
  koi user data nahi jaata.
- **Prototype pollution nahi:** stored tally / tab message mein
  `__proto__`/`constructor` keys se `Object.prototype` saaf rehta hai
  (sirf jaane-pehchane keys padhe jaate hain) — test hai.
- **Thumbnail caps pehle se sahi:** size 16–2048 clamp, level scan
  140×90 sample, entities scan 2000/draw 500, naam 48 cap, filename
  traversal-proof (`../../etc/passwd` → `etc-passwd-share.png`).
- **Tab-conflict pehle se sahi:** message `v`/type allowlist, id 256 cap,
  sender ki ghadi par bharosa nahi (apni ghadi), stale presence reject,
  quota par editor nahi rukta.
- **Scorecard pehle se sahi:** negative/fraction/NaN/text count 0,
  `realPhonePass` sirf exactly `true`, version mismatch par khaali
  tally, corrupt record aadha bharosa nahi karta.

## Residual risks (jaane hue, is audit mein fix nahi)

1. **Peer spoofing band nahi ho sakti:** same-origin koi bhi page nakli
   peer bhej kar jhoothi "doosra tab" chetaavni dikha sakta hai, ya
   presence key kuchal sakta hai. Koi auth sambhav nahi hai is design
   mein; asar sirf chetaavni tak hai — autosave rukta nahi, data nahi
   jaata. Isiliye chetaavni salah hai, taala nahi.
2. **Tally device par forge ho sakta hai:** localStorage badalne wala
   gate PASS dikha sakta hai. Freeze/caps galti aur doosri script se
   bachate hain, device ke malik se nahi. Gate ka faisla asal pilot
   saboot se hoga, is page se akela nahi.
3. **QR URL ki scheme jaanch nahi hoti:** thumbnail caller ka diya
   `shareUrl` jaisa hai waisa QR mein daalta hai. App hamesha
   `encodeShareLink` wala link deta hai; koi aur caller `javascript:`
   jaisa URL de to QR wahi banega (phone camera aise QR ko chalata
   nahi, par caller ki zimmedari hai).
4. **Hostile game object (getter wala)** `drawThumbnail` ko ab bhi
   throw kara sakta hai; `thumbnailCard`/`thumbnailDataUrl` use pakad
   kar `null` dete hain, aur asli game validated JSON se aata hai.
   Isi tarah `themeFor` (renderer.js) prototype theme par khaali theme
   deta hai — thumbnail ab khud bacha leta hai, renderer ka fix is
   audit ke scope se bahar rakha gaya.

## Tests

- Naye: `test/security-wave17.test.js` — 13 tests, har finding ke liye
  kam se kam ek hostile case (flood, prototype keys, vishaal input,
  storage throw/corruption, getter object, freeze).
- Purane targeted suite (tab-conflict/thumbnail/scorecard/share-notice)
  49/49 pehle bhi pass, fix ke baad naye samet 62/62 pass. Ek purana
  restart test pehle throttle design (1 jawab/s) se toota tha; throttle
  4 jawab/s window kiya gaya taaki asli restart turant pakde — test
  badla nahi gaya, design sudhara gaya.
- Poora suite chalaya gaya: sirf ek fail — `perf-wave5` total shell
  cap (880 KiB) se ~12 KiB upar. Ye is audit akela ka nahi hai:
  Wave 17 ke saath-saath chalte kaam (naye module, app/strings badlav)
  aur in fixes ki growth milakar cap toota hai; initial shell ab bhi
  cap ke andar hai (701.7/760 KiB). Cap chupke se nahi badhaya gaya —
  shrink ya conscious cap-review boss ka faisla hai.
