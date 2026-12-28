# Kheluma — Wave 22–24 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 182/100,000 PASS
(Waves 22–24: 167 → 182, Tasks 171–185, 15 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE19-21.md` (ledger 167 par band hua tha);
ye retrospective usi 167 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 22–24 rows se:

- Kul task rows: **185** (Tasks 1–185)
- **PASS: 182** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 22–24 mein naye PASS: 5 + 5 + 5 = **15**
  (167 + 15 = 182 — board number sahi hai)
- Wave 24 merge par coordinator record: **1268 tests**, commit
  `439c70f`. Test badhna saboot hai ki code par jaanch badhi —
  ye users, quality-on-phone, ya demand ka saboot bilkul nahi
  hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 22 | Shell shrink/phone-sim/consent/upload pack/retrospective | 171–175 | 5 | Shell shrink lazy-load (templates/tutorial/remix lazy, validator boot-leak band, total 940,268→921,177B, headroom 20.4KiB, initial 724,040→650,085B, caps re-tighten, exports deep-equal), bade map undo/validate phone-sim test (48x16 dense, 200 paint/undo/redo hash-exact, undo 50.5B/entry, 4x/8x throttle estimate — real phone UNTESTED), pilot recording consent Hindi form (`docs/PILOT-RECORDING-CONSENT-HINDI.md`, alag haan/na, guardian, mana par session phir bhi, 30-din delete, legal advice nahi), demo video YouTube upload pack DRAFT (`docs/DEMO-VIDEO-UPLOAD-PACK.md`, AI disclosure/checklist, Kunal pass gate — upload NAHI), Wave 19–21 retrospective (gate 0/10 sach, sign-off invent nahi). Ledger 167 → 172. |
| 23 | Load budget/score sheet/share warning/template balance/a11y | 176–180 | 5 | Editor load-time budget test (asal boot graph naapa: 37 requests, ~590KiB raw/650KiB budget, gzip ~196/216KiB, lazy leak guard, `docs/LOAD-TIME-BUDGET.md` — real phone UNTESTED), pilot session score sheet printable Hindi (`pilot-score-sheet.html` ek A4, C-01..C-10, gate tick-box, consent/guardian, sach board 0/10, zero external — asal print UNTESTED), share link lamba warning Hindi (do tier: >2,331 bytes QR nahi banega, >8,000 chars long; hi/en/hinglish, HTML file salah, share rukta nahi), templates balance dobara jaanch (6 templates validator+bot jeet 0 death; easy puddle 1 tile fix, `docs/TEMPLATE-BALANCE-AUDIT.md`), accessibility dobara audit fixes (game keys form hijack fix, border contrast 3.30:1, skip link, dialog focus, keyboard cursor, `docs/ACCESSIBILITY-AUDIT-WAVE23.md` — asal screen-reader/phone UNTESTED). Ledger 172 → 177. |
| 24 | Keyboard test/share compression/pilot checklist/sound audit/docs sweep | 181–185 | 5 | Keyboard editor pura test (`test/keyboard-editor-full.test.mjs` 28 tests; 2 bug fix: text-input hijack guard, Flyer/Guardian variant props — asal keyboard/screen-reader UNTESTED), share link compression sudhaar (frame v2 dictionary+LZ77+Huffman, templates total 13,747→7,278 chars, -47%, sab 6 templates QR-fit, purane v1 links decode barkarar, hostile caps), pilot din checklist ek page Hindi (`pilot-day-checklist.html` A4, 29 tick-box, consent/guardian/score-sheet/offline backup, sach board 0/10, SW precache — asal print UNTESTED), sound mobile speaker sim jaanch (bass ek octave upar, phone par ~3x level, stomp/door freqEnd >=150Hz, limiter compressor, sample-pack sounds sync — real phone UNTESTED), docs purane numbers sweep (10 stale current numbers fix, historical allowlist, `test/docs-numbers-sweep.test.mjs` guard). Ledger 177 → 182. |

Teeno waves ka pattern ek hi hai: **pilot-serving taiyaari aur
pichhle risk ka ilaaj** — shell shrink, consent/score-sheet/
checklist, load budget, share warning phir compression, a11y aur
keyboard jaanch, docs sach sweep. Koi naya genre, nayi mechanic,
account, hosting ya subscription nahi ghusa.

## Perf jeet — sahi wave mein rakhi hui

Sach pehle: **`validateLevel` ka ~12x sudhaar Wave 22–24 ka
nahi hai.** Wo Wave 21 Task 166 mein hua tha (dense bada warm
median 1995ms → 168ms, interleaved A/B ~12x, result
byte-identical, 650 random levels differential fuzz 0 mismatch)
aur diff undo bhi Wave 21 Task 167 ka tha. Is retrospective mein
use dobara jeet nahi ginna gaya — sirf isliye likha hai taaki
galat wave mein credit na chala jaye.

Waves 22–24 ki asal perf kahani usi fix ki **jaanch aur aas-paas
ka bojh ghataana** hai:

- **Phone-sim jaanch (Task 172):** 48x16 dense map par warm
  validate median budget ke andar, 200 paint/undo/redo
  hash-exact, undo 50.5B/entry, aur 4x/8x throttle estimate.
  Ye simulation hai — real phone UNTESTED hai, throttle number
  asal device ka vaada nahi hai.
- **Load budget (Task 176):** asal boot graph naapa gaya —
  37 requests, ~590KiB raw 650KiB budget ke andar, gzip
  ~196/216KiB, lazy leak guard ke saath. Pehli baar "halka
  hai" ki jagah number aur budget dono hain.
- **Share compression (Task 182):** frame v2
  (dictionary+LZ77+Huffman) se templates ke share link total
  13,747 → 7,278 chars (**-47%**), sab 6 templates QR-fit,
  purane v1 links decode barkarar. Wave 23 ka lamba-link
  warning (Task 178) ab kam baar bajega — pehle warning,
  phir ilaaj, sahi kram.
- **Sound sim (Task 184):** bass ek octave upar (phone speaker
  par ~3x level), limiter compressor — simulation mein behtar,
  asal phone speaker par UNTESTED.

## Shell headroom ki kahani — 1.8KiB se 23.7KiB, cap wahi

Wave 21 ke ant par total shell 940,252 / 942,080 bytes tha —
920 KiB total cap ke andar sirf ~1.8 KiB headroom, aur pichhle
retrospective ne saaf likha tha: pehla ilaaj shrink/lazy-split,
cap badhana aakhri ilaaj. Waves 22–23 mein wahi hua:

- **Wave 22 Task 171:** templates/tutorial/remix lazy-load,
  validator boot-leak band — total **940,268 → 921,177B**,
  headroom **20.4KiB**, initial shell **724,040 → 650,085B**.
  Caps re-tighten hue aur exports deep-equal rahe — shrink
  semantics badle bina hua.
- **Wave 23:** comment shrink se headroom **23.7KiB** ho gaya,
  **cap nahi badhaya** gaya.
- **Wave 24:** ledger mein naya headroom number record nahi
  hai, isliye yahan koi number invent nahi kiya gaya.

Risk khatm nahi hua, sirf saans mili hai: ~23.7KiB bhi bada
module nahi samaayega, cap chupke se badhana ab bhi gate ke
khilaf hai (badhana ho to boss/co-boss decision ledger mein likh
kar hi), aur initial shell ka phone parse time ab bhi UNTESTED
hai — byte size measured hai, phone ka asar nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 22–24 ke 15 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack (174) DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / print / scan | Nahi hua | Consent form (173), score sheet (177), din checklist (183) taiyaar hain; asal print, asal QR scan aur asal session — teeno abhi nahi hue. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 22–24 ke
   saare 15 tasks pilot gate ko serve karte hain (shell shrink,
   phone-sim, consent, upload pack draft, load budget, score
   sheet, share warning/compression, template balance, a11y,
   keyboard test, din checklist, sound sim, docs sweep). Scope
   expansion ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Upload pack DRAFT likha hai, invite/
   score-sheet/checklist mein sach board 0/10 hai, docs sweep
   ne 10 stale numbers theek kiye; koi fake rating, fake user
   ya earning vaada nahi. Descriptor wahi hai: "Kheluma: make
   2D games in your browser"; play-and-earn positioning kahin
   nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Upload pack ke saath
   "upload NAHI", printables ke saath "asal print UNTESTED",
   sim tests ke saath "real phone UNTESTED" — har jagah saaf
   likha hai.
5. **Cap chupke se nahi badha.** Headroom shrink se bana
   (1.8KiB → 20.4KiB → 23.7KiB), cap badha kar aaram nahi liya
   gaya.

Ek sach ye bhi hai: ledger mein Waves 22–24 ke liye Captain650
ka alag sign-off record nahi hai — compliance upar ke
scope/claims saboot se padha gaya hai, koi sign-off invent nahi
kiya gaya. 100,000 ek ledger hai specialist agent-tasks ka,
waves mein, har ek spec + deliverable + test evidence +
boss/co-boss review ke saath — ek saath chalte 100,000 agents
nahi, aur users/downloads/revenue ka number bilkul nahi.

## Gate status — sach, sab zero

Gate status: **NOT STARTED — 0 creators ne hissa liya hai. Gate
pass bhi nahi hua, fail bhi nahi; pilot data hai hi nahi.**
Waves 22–24 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Shell shrink, consent form,
  score sheet, compression, checklist — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 22–24 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 22–24 mein bhi nahi hata. Phone-sim, load
  budget aur sound sim — teeno Node/simulation evidence hain;
  phone par FPS, validate samay, paint feel, speaker awaaz —
  kuch measured nahi.
- **Asal screen reader UNTESTED hai.** A11y audit fixes (180)
  aur keyboard pura test (181) code/test level par hain; asal
  screen reader aur asal keyboard ke saath editor chalana abhi
  baaki hai.
- **Asal print UNTESTED hai.** Score sheet (177), din
  checklist (183), pilot invite aur poster — sab print-ready
  hain, lekin asal printer par A4, B&W, font, margin, ek-page
  fit — kuch chhapa nahi gaya.
- **Asal QR scan UNTESTED hai.** Share link ab chhote aur
  QR-fit hain (182), poster QR decode verify purana hai,
  lekin asal phone camera se screen/chhape poster par, tirchhe
  angle, kam roshni aur ~50 cm doori par scan — sab UNTESTED.
- In waves ke naye UNTESTED hisse: lazy-load ka asal phone
  par pehla-load asar; consent form ka asal guardian ke saath
  istemaal; share warning ka asal creator par asar; template
  balance ka asal novice ke haath mein; sound ka asal phone
  speaker par sunna; upload pack ka asal upload (hua hi nahi).
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad. Saara device
  evidence abhi bhi Node tests, fake-DOM, fake-IndexedDB,
  fake-AudioContext aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, tutorial
  minutes aur validator PASS scripted/estimate hain, insaan ka
  saboot nahi. "Mazedaar hai" jaisa koi daava kahin nahi kiya
  gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof**
hai, aur har kadam pilot ko serve kare:

1. **Pilot replies ka intezaar**; follow-up timing plan ke
   hisaab se hi — bina fresh agreement ke koi naya touch nahi,
   Reddit route band rahega.
2. Pehla session agree hote hi runbook aur din checklist
   (`pilot-day-checklist.html`) se chalao, consent template ke
   saath, aur **real-phone check pehle session ke andar** —
   creator ke apne phone par FPS, validate samay, airplane
   reload, IndexedDB, QR scan, install, sticky layout, native
   share, sound, screen reader jahan mumkin ho. Ye check pilot
   ka hissa hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga.
4. Shell headroom (~23.7KiB) ki raksha karo: shrink/lazy-split
   pehle; cap badhana sirf two-key faisle se, ledger mein likh
   kar.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
182/100,000 PASS (Waves 1–24, 3 DEFERRED not counted).**
