# Kheluma — Wave 19–21 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 167/100,000 PASS
(Waves 19–21: 152 → 167, Tasks 156–170, 15 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE16-18.md` (ledger 152/100,000 par band hua
tha); ye retrospective usi 152 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` ki task rows gin kar check kiya gaya:

- Kul task rows: **170** (Tasks 1–170)
- **PASS: 167** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 19–21 mein naye PASS: 5 + 5 + 5 = **15**
  (152 + 15 = 167 — board number sahi hai)

Test counts jo record mein hain, sirf wahi yahan hain: Wave 18
merge par 1047/1047, Wave 19 par **1091/1091** (commit `9387c7a`).
Wave 20 aur Wave 21 ke full-suite counts ledger mein record nahi
hain, isliye yahan koi number invent nahi kiya gaya. Test badhna
saboot hai ki code par jaanch badhi — ye users, quality-on-phone,
ya demand ka saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 19 | Hindi SRT captions/poster QR decode/share fallback/weekly snapshot/retrospective | 156–160 | 5 | Demo video Hindi SRT captions (`docs/assets/kheluma-demo-hindi.srt`, 14 cues, silence-measured timing, VO exact-match tests — video ab bhi upload nahi), poster QR independent decode verify (`tools/verify-poster-qr.mjs`, exact URL PASS — asal phone scan UNTESTED), share card phone fallback (native→download→copy→manual box hi/en/hinglish, 10 tests — real phone UNTESTED), board weekly snapshot cron-ready (`tools/board-weekly-snapshot.mjs`, duplicate-week guard, seed row 152/0/0/0 sach — cron schedule nahi lagaya), Wave 16–18 retrospective (gate 0/10, UNTESTED list, sign-off invent nahi). 1091/1091, commit `9387c7a`. Ledger 152 → 157. |
| 20 | Weekly snapshot cron docs/demo thumbnail/pilot invite/bade map perf/README demo sach | 161–165 | 5 | Weekly snapshot cron runbook + pehla asal snapshot (`docs/WEEKLY-SNAPSHOT-CRON.md`, asal row 2026-W53 ledger sach — cron laga NAHI), demo video thumbnail PNG (`docs/assets/demo-thumbnail.png` 1280x720, asal gameplay render + Devanagari title, reproducible script), pilot invite Hindi PDF-ready HTML (`pilot-invite.html` ek-page A4, QR inline, safeguarding + sach board, zero external — asal print UNTESTED), editor bade map performance test (48x16 bhara map measured, `validateLevel` >1s aur undo memory flag — real phone UNTESTED, `docs/BIG-MAP-PERF.md`), README demo video section (sach status, video repo/public link par nahi, koi fake link nahi). Ledger 157 → 162. |
| 21 | Validate speed/undo memory/Hindi progress/print-test docs/cron setup taiyaari | 166–170 | 5 | `validateLevel` speed optimize (dense bada warm median 1995ms→168ms, interleaved A/B ~12x, result byte-identical, 650 random levels differential fuzz 0 mismatch), undo memory diff snapshots (71.7KiB→~50–105B per paint entry, cap 1000 par ~70MiB→~52–102KiB, hash-exact undo/redo; external edits ab collateral-revert nahi), validate progress Hindi indicator (tap par sync "जाँच हो रही है…" hi/en/hinglish, double-rAF paint yield, double-tap guard, finally restore, 5 tests), pilot invite print test docs (`docs/PILOT-INVITE-PRINT-TEST-HINDI.md` A4/A5/B&W/font checklist — asal print UNTESTED sach), board snapshot cron setup taiyaari (`docs/BOARD-SNAPSHOT-CRON-SETUP.md` exact spec + two-key gate + rollback — cron laga NAHI). Ledger 162 → 167. |

Teeno waves ka pattern ek hi hai: **pilot-serving taiyaari,
sach-dikhane wale auzaar, aur Wave 20 mein khud naapi gayi
kamzori ka Wave 21 mein fix** — captions, invite, snapshot,
perf naap, phir validate/undo fix. Koi naya genre, nayi mechanic,
account, hosting ya subscription nahi ghusa.

## Perf jeet — validate aur undo (Wave 20 naap → Wave 21 fix)

Ye is period ki asal engineering jeet hai, aur iska kram sahi
tha: pehle naapa, phir fix kiya, semantics badle bina.

- **Naap (Task 164):** 48x16 bhare map (327 entities, 1,708
  non-zero tiles) par `validateLevel` warm ~1.0–1.3s/call
  (cold ~2.8s) aur snapshot undo ~70KiB per paint entry
  (1,000 cap par ~70MiB extrapolation) flag hue. Fix usi task
  mein nahi ghusaya gaya — coordinator decision ke liye flag
  kiya gaya, kyunki dono fix semantics chhoote the.
- **Validate fix (Task 166):** dense bada warm median
  **1995ms → 168ms (~12x)**, interleaved A/B naap ke saath.
  Result byte-identical raha aur 650 random levels par
  differential fuzz mein 0 mismatch — tez hua, jawab nahi badla.
- **Undo fix (Task 167):** full snapshot ki jagah diff entry,
  **71.7KiB → ~50–105B per paint entry**; cap 1000 par
  ~70MiB → ~52–102KiB. Hash-exact undo/redo tests pass, aur
  ek side-effect bhi theek hua: external edits ab
  collateral-revert nahi hote.
- **Progress indicator (Task 168):** validate ab bhi ek tap par
  chalta hai, lekin creator ko turant Hindi "जाँच हो रही है…"
  dikhta hai, double-tap guard ke saath — freeze ab andha nahi
  lagta.

Sach ye bhi hai: ye saare numbers Node/dev VM ke hain. Real
phone par validate kitna lega, paint-stroke kaisa lagega, aur
diff undo 2GB phone par kaisa chalega — sab UNTESTED hai.
~12x Node par hai, phone par daava nahi hai.

## Shell headroom risk — ab sirf ~1.8 KiB

Wave 21 ke ant par total shell **940,252 / 942,080 bytes** hai —
920 KiB total cap (Wave 18 boss decision) ke andar sirf
**~1.8 KiB headroom** bacha hai. Ye risk hai, jeet nahi:

- Agla koi bhi bada module cap tod dega; cap chupke se badhana
  gate ke khilaf hai — badhana ho to boss/co-boss decision
  ledger mein likh kar hi hoga, jaise Wave 18 mein 880 → 920
  KiB likha gaya tha.
- Growth lazy modules mein chhup nahi sakti (total cap isiliye
  hai), lekin initial shell ka phone parse time ab bhi
  UNTESTED hai — byte size measured hai, phone ka asar nahi.
- Pilot-serving kaam ke liye pehla ilaaj shrink/lazy-split hai,
  cap badhana aakhri ilaaj. Shell ghataaye bina naye feature
  jodna is headroom par laparwahi hogi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 19–21 ke 15 tasks sab PASS hue. Lekin
PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein jaan-boojh
kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Board snapshot cron lagana | **Nahi lagaya gaya** | Tasks 159/161/170 teeno taiyaari/runbook/spec tak ruke; setup doc mein two-key gate hai. "Cron-ready" ko "cron chal raha hai" nahi likha gaya. |
| Demo video upload / public link | Nahi hua | Captions (156) aur thumbnail (162) taiyaar hain, README (165) sach likhta hai ki video repo/public link par nahi hai; koi fake link nahi. |
| Pilot invite print / poster QR phone scan | Nahi hua | Invite HTML (163), print-test docs (169) aur QR decode verify (157) taiyaar hain; asal print aur asal phone scan UNTESTED hain. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Follow-up timing plan ke hisaab se hi hoga; bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Paid pack / public lock | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 19–21 ke saare
   15 tasks pilot gate ko serve karte hain (captions, QR verify,
   share fallback, snapshot sach, thumbnail, invite, perf naap
   aur fix, progress indicator, print-test docs, cron taiyaari).
   Scope expansion ek bhi nahi: 104/106/107 deferred hi rahe,
   naya genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** README demo section mein fake link nahi,
   invite/poster mein sach board hai, snapshot rows mein zeros
   dikhte hain; koi fake rating, fake user ya earning vaada
   nahi. Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Cron teen baar
   taiyaar/runbook/spec hua aur teenon baar "cron laga NAHI"
   saaf likha hai; setup doc khud two-key gate maangta hai.
   Print aur scan ke docs UNTESTED ko PASS nahi banate.
5. **Cap chupke se nahi badha.** Shell ~1.8 KiB headroom par
   khada hai aur ledger mein waisa hi likha hai — cap badha kar
   aaram nahi liya gaya.

Ek sach ye bhi hai: ledger mein Waves 19–21 ke liye Captain650 ka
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
hi nahi.** Waves 19–21 ki taiyaari aur perf fix ne gate ko ek bhi
point aage nahi badhaya, aur ye retrospective aisa daava bhi
nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Captions, thumbnail, invite,
  perf fix, snapshot — inmein se kuch bhi kisi criterion mein
  count nahi hota. Outreach, post ki permission, live post,
  like, waitlist, ya "haan, try karunga" bhi nahi.
- Channel status (outreach hai, result nahi): GameDev India —
  permission mili, `#promo` post live; Godot (`smv`) — admins se
  pooch raha hai, permission confirm nahi; Reddit — route band
  (closed); Scratch — no reply; tutor emails — reply pending;
  Kite WhatsApp — reply pending. **Pilot replies abhi awaited
  hain** — ek bhi pilot session nahi hua.
- Dashboard aur scorecard kabhi disagree karein to scorecard rows
  source of truth hain.

## Honest limits — Waves 19–21 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown hai
  aur Waves 19–21 mein bhi nahi hata. Perf numbers Node ke hain;
  phone par FPS, validate samay, paint feel — kuch measured
  nahi.
- **Asal print UNTESTED hai.** Pilot invite, poster aur
  print-qr — teeno ke print-test docs/checklist taiyaar hain
  (Task 169), lekin asal printer par A4/A5, B&W, font, margin,
  ek-page fit — kuch chhapa nahi gaya.
- **Asal QR scan UNTESTED hai.** Poster QR ka independent decode
  (Task 157) exact URL deta hai, lekin asal phone camera se
  screen par, chhape poster par, tirchhe angle, kam roshni aur
  ~50 cm doori par scan — sab UNTESTED
  (`docs/POSTER-QR-SCAN-TEST-HINDI.md` ki table ab bhi khaali
  hai).
- In waves ke naye UNTESTED hisse: share fallback ka asal phone
  native share/clipboard/manual box; captions ka asal player
  mein sync aur kaan-jaanch; thumbnail ka asal platform par
  dikhna; validate progress indicator ka asal phone paint;
  diff undo ka lambe session mein phone memory asar; weekly
  snapshot ka asal cron chalna (cron laga hi nahi hai).
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB, install
  prompt, real screen reader, 320px layout hardware par,
  pinch/pan asal ungliyon se, sticky play layout, native share
  sheet, themes/music asal device par (audio autoplay samet),
  do-tab warning asal browser mein, offline install asal phone
  par, draft recovery asal browser crash ke baad. Saara device
  evidence abhi bhi Node tests, fake-DOM, fake-IndexedDB,
  fake-AudioContext aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, tutorial minutes
  aur validator PASS scripted/estimate hain, insaan ka saboot
  nahi. "Mazedaar hai" jaisa koi daava kahin nahi kiya gaya,
  kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.
- Shell size: total 940,252/942,080 bytes, headroom sirf
  ~1.8 KiB (upar ka section). Growth rukegi nahi to ya shrink
  karna hoga ya cap ka two-key faisla lena hoga — dono mein se
  kuch abhi hua nahi.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof** hai,
aur har kadam pilot ko serve kare:

1. Pilot replies ka intezaar; follow-up timing plan ke hisaab se
   hi (Wave B 4–5 Jan, Wave A 5–7 Jan, reserve review 9 Jan,
   hard stop 14 Jan) — bina fresh agreement ke koi naya touch
   nahi, Reddit route band rahega.
2. Pehla session agree hote hi `docs/PILOT-RUNBOOK.md` aur
   session-day plan se chalao, consent template ke saath, aur
   **real-phone check pehle session ke andar** — creator ke apne
   phone par FPS, validate samay, airplane reload, IndexedDB,
   QR scan, install, sticky layout, native share, themes/music,
   do-tab warning, share fallback. Ye check pilot ka hissa hai,
   formality nahi.
3. Session se pehle invite/poster ka ek asal print aur usi
   chhape page ka phone scan karke print/scan UNTESTED hatao —
   kagaz par jo toote, wahi pehle fix hoga.
4. Shell headroom ke liye shrink/lazy-split pehle; cap badhana
   sirf two-key faisle se, ledger mein likh kar. Naya module
   ~1.8 KiB headroom mein ghusana mana hai jab tak jagah na
   bane.
5. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Dashboard tabhi badle jab scorecard row
   badle; board snapshot sach record karta rahega, cron tabhi
   lagega jab two-key gate se setup approve ho.
6. Deferred 104/106/107, naye genre/account/hosting/subscription,
   paid pack, itch page publish, jam entry aur public lock — sab
   gate ke baad ya alag two-key faisle se. Gate fail ho to pehle
   product/guide fix hoga, extra creators jod kar result dilute
   nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
167/100,000 PASS (Waves 1–21, 3 DEFERRED not counted).**
