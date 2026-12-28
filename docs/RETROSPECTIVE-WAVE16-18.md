# Kheluma — Wave 16–18 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 152/100,000 PASS
(Waves 16–18: 137 → 152, Tasks 141–155, 15 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE9-14.md` (ledger 132/100,000 par band hua
tha). Uske baad Wave 15 (Tasks 136–140) ledger ko 132 → 137 le
gaya; ye retrospective usi 137 se shuru hota hai, taaki number
132 → 152 ko galti se sirf Waves 16–18 ka kaam na samjha jaye.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` ki task rows gin kar check kiya gaya:

- Kul task rows: **155** (Tasks 1–155)
- **PASS: 152** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 16–18 mein naye PASS: 5 + 5 + 5 = **15**
  (137 + 15 = 152 — board number sahi hai)
- Commits: Wave 16 `dc64fd4`, Wave 17 `fe2e0c9`, Wave 18
  `8711b8f` — teeno ke message mein users 0, revenue ₹0 likha hai.

Test counts jo ledger/commit mein record hain, sirf wahi yahan
hain: Wave 15 merge par 927/927, Wave 16 par **970/970**, Wave 17
par **1002/1002**, Wave 18 par **1047/1047** (commit `8711b8f`;
ledger ke Wave 18 section mein sirf "full suite re-run" likha hai,
number commit message se liya gaya hai). Test badhna saboot hai ki
code par jaanch badhi — ye users, quality-on-phone, ya demand ka
saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 16 | Jam demo/screenshots/SEO/tab warning/share notice | 141–145 | 5 | Jam demo game taiyaari (`tools/jam-demo.mjs`, theme-agnostic, validator 0 error/0 warning, bot wins, share/export round-trip — submission nahi, `docs/JAM-DEMO.md` practice-only sach), itch draft ke asal screenshots (software rasterizer + asal renderer/sim se 5 PNG `docs/assets/` mein — DOM/phone shots pending), Hindi landing SEO/meta (meta/OG/Twitter/JSON-LD, sach claims: early prototype, users 0, revenue ₹0, phone test baaki, koi fake rating nahi), do-tab autosave conflict warning (`src/tab-conflict.js` BroadcastChannel + storage fallback, Hindi banner — real browser do-tab UNTESTED), share link expiry notice UI (`src/share-notice.js` hi/en/hinglish, share se pehle + landing par). 970/970. Ledger 137 → 142. |
| 17 | Shell headroom/session plan/backup/VO/security | 146–150 | 5 | Shell headroom (validator lazy dynamic import, initial shell 759.6 → 689.9 KiB, cap 760 ke andar 70.1 KiB headroom, caps unchanged; test-only `perf.js` `tools/` mein), pilot session din ka minute plan Hindi (`docs/PILOT-SESSION-DAY-HINDI.md`, runbook-consistent), backup/export reminder flow (`src/backup-reminder.js`, share/session-end par, dismiss yaad rakhta hai, lazy), demo video Hindi VO script (`docs/DEMO-VIDEO-VO-HINDI.md`, 7 scene ~80s estimate — us wave mein record nahi), security re-audit naye modules par (12 Low findings fix + tests, `docs/SECURITY-AUDIT-WAVE17.md`; koi High/Critical nahi mila). 1002/1002. Ledger 142 → 147. |
| 18 | Demo video/poster/share card/offline guide/board snapshot | 151–155 | 5 | Demo video asal animated render (68.6s, motion gate PASS 0/274 near-static, VO Kokoro hm_omega — file repo ke bahar `media/` mein, upload nahi, binary commit nahi, kaan-jaanch baaki, `docs/DEMO-VIDEO.md`), pilot 1-page Hindi poster (`poster.html` A4 printable, static QR, honest users 0), game naam se share card auto (`src/share-card.js` 1200x630 PNG, download/native share, parity pin), offline install guide Hindi (`docs/OFFLINE-INSTALL-HINDI.md`, screenshots bina, UNTESTED honest), daily board snapshot tool (`tools/board-snapshot.mjs` + `docs/board-history.csv` — abhi sirf ek row: 2026-12-28, 152, 0, 0). Total shell cap boss decision se 880 → 920 KiB (initial 696/760 cap ke andar; `docs/PERF-GATE.md` mein total ~899 KiB record hai). 1047/1047. Ledger 147 → 152. |

Teeno waves ka pattern ek hi hai: **pilot-serving taiyaari aur
sach-dikhane wale auzaar** — demo, poster, guide, notice, audit,
board snapshot. Koi naya genre, nayi mechanic, account, hosting
ya subscription nahi ghusa.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 16–18 ke 15 tasks sab PASS hue. Lekin
PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein jaan-boojh
kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Jam submission / public post | Nahi hua | Demo sirf practice/taiyaari hai (`docs/JAM-DEMO.md`); entry, team, theme-adaptation organizer ke jawab par nirbhar. |
| itch.io page | Create nahi hui | Draft + screenshots taiyaar hain; page publish karna alag faisla hai, kuch bikri par nahi. |
| Demo video upload | Nahi hua | Sirf local file `media/` mein hai; kaan-jaanch baaki, upload ka faisla alag se hoga. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Follow-up timing plan (Wave B 4–5 Jan, Wave A 5–7 Jan, reserve review 9 Jan, hard stop 14 Jan) ke hisaab se hi hoga; bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Paid pack / public lock | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 16–18 ke saare
   15 tasks pilot gate ko serve karte hain (demo, screenshots,
   SEO-sach, tab warning, share notice, shell headroom, session
   plan, backup reminder, VO script, security audit, video,
   poster, share card, offline guide, board snapshot). Scope
   expansion ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** SEO/meta, poster aur jam demo — teeno
   mein "early prototype, users 0, revenue ₹0, phone test baaki"
   jaisa sach likha hai; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D games in
   your browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **Gate ke auzaar khud surakshit kiye gaye.** Wave 17 security
   audit ne scorecard tally ke `GATE_CRITERIA` ko freeze kiya —
   ab koi script target badal kar gate PASS nahi bana sakti.
   Board snapshot tool (Task 155) zeros ko roz record karega,
   chhupayega nahi.
5. **Cap badla to chhupke nahi.** Wave 18 mein total shell cap
   880 → 920 KiB boss decision ke roop mein ledger aur
   `docs/PERF-GATE.md` dono mein likha hai, initial shell cap
   (760 KiB) ke andar rehte hue. Wave 17 audit ne bhi cap
   chupke se badhane se inkaar record kiya tha.

Ek sach ye bhi hai: ledger mein Waves 16–18 ke liye Captain650 ka
alag sign-off record nahi hai — compliance upar ke scope/claims
saboot se padha gaya hai, koi sign-off invent nahi kiya gaya.
100,000 ek ledger hai specialist agent-tasks ka, waves mein, har
ek spec + deliverable + test evidence + boss/co-boss review ke
saath — ek saath chalte 100,000 agents nahi, aur users/downloads/
revenue ka number bilkul nahi.

## Gate status — sach, sab zero

Source: `docs/PILOT-GATE-DASHBOARD.md` aur `docs/BOARD.md`
(2026-12-28). Gate status: **NOT STARTED — 0 creators ne hissa
liya hai. Gate pass bhi nahi hua, fail bhi nahi; pilot data hai
hi nahi.** Waves 16–18 ki taiyaari ne gate ko ek bhi point aage
nahi badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Demo video, poster,
  screenshots, SEO, jam taiyaari — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- Channel status (outreach hai, result nahi): GameDev India —
  permission mili, `#promo` post live; Godot (`smv`) — admins se
  pooch raha hai, permission confirm nahi; Reddit — route band
  (closed); Scratch — no reply; tutor emails — reply pending;
  Kite WhatsApp — reply pending. **Pilot replies abhi awaited
  hain** — ek bhi pilot session nahi hua.
- Dashboard aur scorecard kabhi disagree karein to scorecard rows
  source of truth hain.

## Honest limits — Waves 16–18 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown hai
  aur Waves 16–18 mein bhi nahi hata. Offline install guide
  (Task 154) aur phone-check guide taiyaar hain, check abhi hua
  nahi.
- In waves ke naye UNTESTED hisse: do-tab warning asal browser
  mein do tab khol kar; screenshots ke DOM/phone shots (abhi
  software rasterizer ke PNG hain, device ke nahi); backup
  reminder asal creator ke istemal mein; demo video ki VO
  kaan-jaanch aur asal device par playback; poster ka asal print
  aur QR scan; share card ka asal browser PNG aur native share
  sheet; offline install/airplane reload asal phone par; shell
  ka phone parse time (689.9–696 KiB initial hone ke baad bhi).
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB, QR
  scan, install prompt, real screen reader, 320px layout hardware
  par, pinch/pan asal ungliyon se, sticky play layout, native
  share sheet, print, themes/music asal device par (audio
  autoplay samet), thumbnail ka asal PNG browser mein, share-card
  QR ka real-phone scan, draft recovery asal browser crash ke
  baad. Saara device evidence abhi bhi Node tests, fake-DOM,
  fake-IndexedDB, fake-AudioContext aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Jam demo ka bot win,
  tutorial minutes aur validator PASS scripted/estimate hain,
  insaan ka saboot nahi. "Mazedaar hai" jaisa koi daava kahin
  nahi kiya gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.
- Shell size: initial shell halka hua (759.6 → 689.9 KiB Wave 17
  mein, Wave 18 mein 696 KiB record), lekin kul code ghata nahi —
  total ~899 KiB hai aur total cap 920 KiB tak badhaya gaya.
  Growth lazy modules mein chhup nahi sakti, par phone par iska
  asar UNTESTED hai.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof** hai:

1. Pilot replies ka intezaar; follow-up timing plan ke hisaab se
   hi (Wave B 4–5 Jan, Wave A 5–7 Jan, reserve review 9 Jan,
   hard stop 14 Jan) — bina fresh agreement ke koi naya touch
   nahi, Reddit route band rahega.
2. Pehla session agree hote hi `docs/PILOT-RUNBOOK.md` aur
   session-day plan (Task 147) se chalao, consent template ke
   saath, aur **real-phone check pehle session ke andar** —
   creator ke apne phone par FPS, airplane reload, IndexedDB,
   QR scan, install, sticky layout, native share, themes/music,
   do-tab warning, share card. Ye check pilot ka hissa hai,
   formality nahi.
3. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Dashboard tabhi badle jab scorecard row
   badle; board snapshot tool roz ka sach record karta rahega.
4. Deferred 104/106/107, naye genre/account/hosting/subscription,
   paid pack, itch page publish, jam entry aur public lock — sab
   gate ke baad ya alag two-key faisle se. Gate fail ho to pehle
   product/guide fix hoga, extra creators jod kar result dilute
   nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
152/100,000 PASS (Waves 1–18, 3 DEFERRED not counted).**
