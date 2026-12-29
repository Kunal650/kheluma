# Docs Stale Sweep — Wave 57, Task 350

> **Wave 59 sweep note:** neeche ke coordinator flags poore
> ho chuke hain aur board uske baad aage badha hai — current
> board `docs/BOARD.md` par hai. Is doc ke number historical
> record hain, nahi chhue gaye; UNTESTED sach barkaraar hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 342/100,000,
> Waves 1–56, tests pin 3086 — Wave 57 integration par
> coordinator board 347 karega, ye doc usse pehle ki haalat
> hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300/310/320/330/340
wali sweep ke baad ki solahvi sweep hai. Wave 55 ke docs
(EXPORT-DEGRADED-SFX, EXPORT-SHRINK, INPUT-SHORTCUT,
SHARE-LIPI, DOCS-STALE-SWEEP-WAVE55,
RETROSPECTIVE-WAVE54-55), Wave 56 ke docs (EXPORT-CSS,
SFX-CRASH, SHARE-ANK, INPUT-FOCUS) aur purane docs jaanche
gaye: ledger/test-count/wave-range daave, size daave
disk-naap se (shell initial/total/gzip, boot, demo export),
templates 6, users 0 / revenue ₹0, aur "button nahi hai"
jaise feature-status daave. Historical numbers
(retrospectives, wave-dated audits/plans, LEDGER/CHANGELOG
wave entries, snapshot seed-row notes) **nahi chhue gaye** —
us samay ke numbers un jagah sahi hain. Wave-dated docs mein
sirf supersede/integration note jude hain, purana record
waisa hi hai. Wave 57 ke doosre tasks parallel chal rahe
hain — unke natije yahan invent nahi kiye gaye, note sirf
Wave 56 tak ke sach par hain.

Guard: naya `test/docs-stale-sweep-wave57.test.mjs` (6 test,
Task 350) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`src/strings.js`, `sw.js` is task mein nahi chhue gaye; kuch
push nahi hua, commit nahi hua, push-staging nahi chhua.
Naye guard tests judne se suite count tests pin 3086 se
badhega — integration par coordinator asal count dobara gin
kar pin update kare, yahan koi naya count daava nahi hai.
Naye guard mein koi ledger/test value pin nahi hai, isliye
board bump par guard bina wajah nahi tootega.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/EXPORT-DEGRADED-SFX-WAVE55.md` seema + test hissa | Shell headroom pin fail + export naap + "poora suite nahi chalaya" current jaisa | Wave 56 Task 342 mein asal sfx crash kinare band (`docs/SFX-CRASH-WAVE56.md`); integration par comment condense se headroom pin ke andar, cap/pin nahi badhaya | Upar supersede note; ajnabi return seema aur real phone/screen-reader UNTESTED barkaraar |
| `docs/EXPORT-SHRINK-WAVE55.md` khula flag | Shell headroom pin fail + degraded test fail + export naap current jaisa | Wave 56 Task 341 mein CSS prune kinare band (`docs/EXPORT-CSS-WAVE56.md`); integration par headroom pin ke andar, export pin se 12 KiB se zyada neeche | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/INPUT-SHORTCUT-WAVE55.md` seema + pin note | Role dabba seema + touch pin 5→8 pending + export naap current jaisa | Wave 56 Task 344 mein ARIA role guard, card/QR/export focus fix (`docs/INPUT-FOCUS-WAVE56.md`); touch pin integration par update (8) | Upar supersede note; detach seema aur real phone UNTESTED barkaraar |
| `docs/SHARE-LIPI-WAVE55.md` seema | Circled/superscript seema + "board numbers coordinator badlega" current jaisa | Wave 56 Task 343 mein mile-jula numbering, keycap/combining viram, separator, purane ank chipka roop khulte hain (`docs/SHARE-ANK-WAVE56.md`); integration ho gaya | Upar supersede note; marker seema aur UNTESTED barkaraar |
| `docs/DOCS-STALE-SWEEP-WAVE55.md` coordinator flags | Flags pending jaise khade the | Wave 55 integration par flags poore hue, board Wave 56 par aage badha; doc ke number historical record hain | Upar integration supersede note; historical numbers nahi chhue |
| `docs/RETROSPECTIVE-WAVE54-55.md` board + "agla kadam" flag | Wave 55 ant ka board aur shell headroom/export pin flag bina note ke | Historical record hai; Wave 56 integration par board aur size naap aage badhe (PERF Wave 56 re-naap, cap/pin nahi badhaya) | Upar integration note; historical numbers nahi chhue, UNTESTED barkaraar |
| `docs/EXPORT-CSS-WAVE56.md` naap + test hissa | Shrink headroom lock fail (largest 97,364 B) + "headroom coordinator ka kaam" current jaisa | Wave 56 integration par comment condense se largest pin se 12 KiB se zyada neeche, lock phir pass; current naap PERF Wave 56 re-naap | Upar integration supersede note; fail-safe kinare aur UNTESTED barkaraar |
| `docs/INPUT-FOCUS-WAVE56.md` pin note | Help-card pin badalna hai + export shrink pin fail, dono pending jaise | Integration par help-card pin naye focus vyavhaar se mel khaata hai, shrink lock phir pass; woh fail vyavhaar ke nahi the | Upar integration supersede note; seema aur UNTESTED barkaraar |
| `docs/SFX-CRASH-WAVE56.md` seema + test hissa | "Shell headroom pin fail hai" + "poora suite nahi chalaya" current jaisa | Wave 56 integration par comment condense se headroom pin ke andar (cap/pin nahi badhaya); current naap PERF Wave 56 re-naap | Upar integration supersede note; purana record nahi chhua, UNTESTED barkaraar |
| `docs/SHARE-ANK-WAVE56.md` seema | "Board/ledger/README numbers coordinator badlega" current jaisa | Wave 56 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; seema aur UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **PERF headroom hisaab + prose duplicate**: table size
  disk-naap se bandhe the, par headroom (total cap − total)
  aur prose mein dohraaye initial/gzip/total bandhe nahi
  the. Ab headroom hisaab `tools/perf.js` ke total cap se
  aur teeno prose duplicate table se bandhe hain.
- **RELEASE/OFFLINE hisaab**: RELEASE ka "~66 KiB
  headroom" aur largest duplicate, OFFLINE ka "lagbhag
  92 KiB" sirf string-pin the. Ab headroom = 160 − largest
  rounding, RELEASE largest = PERF largest, OFFLINE
  lagbhag = demo KiB rounding bandha hai.
- **Per-module bache naam**: per-module guard
  app/rules/share/strings bandhta tha; PERF list ke
  sim/error-messages KiB aur LOAD list ka sim byte bahar
  the. Ab teeno disk-naap se bandhe hain.
- **Supersede note pin**: Wave 55 ke chhah aur Wave 56 ke
  chaar docs par Wave 57 sweep note pin hai — note hate to
  guard fail. Input-shortcut note ka touch pin asal test
  file se bhi bandha hai.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, PERF headroom/prose duplicate
  badalna, RELEASE headroom/largest badalna, OFFLINE
  lagbhag badalna, per-module sim badalna) — har baar
  sambandhit naya guard test fail hua, phir restore par
  saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 342 / Waves 1–56 / tests pin 3086** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 342
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep ke samay Wave
  56 integration re-naap sach tha; parallel Wave 57 kaam
  `src/` badal sakta hai, isliye size disk-naap guard fail
  ho to wahi integration re-naap ka signal hai — neeche
  wale number Wave 56 naap ke hain, coordinator integration
  par dobara naape aur headroom pin bachane shrink kare,
  cap/pin chupke se na badhaye): shell initial 598.6 KiB /
  gzip-sum 179.5 KiB / total 855.9 KiB (headroom 64.1),
  boot 584,016 B (570.3 KiB) / gzip 169,091 B (165.1 KiB) /
  38 requests / 33 modules / 7 edges, demo export 91.9 KiB
  (94,090 B), sabse bada template pahadi-rasta 93.9 KiB
  (96,177 B, pin se 12,367 B neeche), per-module app.js
  87.4 KiB / share.js 48.6 KiB / rules.js 39.5 KiB / sim.js
  38.6 KiB / error-messages.js 36.9 KiB / strings.js
  25.3 KiB, share range 784 demo / 849–1,482 templates,
  OFFLINE lagbhag 92 KiB aur 1 MB se kam, RELEASE headroom
  ~66 KiB. README ka size daava bhi yahi hai (598.6/179.5/
  855.9 KiB, demo 91.9 KiB, Wave 56 re-measure) — stale
  nahi hai, is task ne README nahi chhua. Cap nahi badhana
  hai.
- **Feature status**: CREATOR-GUIDE ka "rule seedha badalne
  ka button nahi hai" daava code se mel khata hai; koi
  purana galat "button nahi hai" / "wired nahi" daava
  current docs mein nahi mila (WIN-SHARE ka size hissa
  historical label ke saath hai, current naap PERF ki taraf
  ishara karta hai).
- **UNTESTED sach** barkaraar hai: real phone, screen
  reader, speaker, QR scan/print, install prompt — kahin
  proven nahi likha.
- Pilot status (Wave A/B, replies awaited, gate 0/10)
  2026-12-28 ke record se mel khata hai; follow-up
  2027-01-04 se pehle koi naya sach nahi hai jo yahan
  likhna banta ho.

## Coordinator ke liye flags (is task ne nahi badle)

Wave 57 integration mein board bump (board 347, Waves 1–57,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 342/100,000, Wave 1-56
- `docs/BOARD.md:16` — Ledger 342/100,000, Wave 1-56
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 342/100,000,
  Waves 1–56
- `index.html:64-65` — Ledger 342/100,000 (comment + board
  line), Wave 1-56
- `pilot-pack.html:183,274` — Ledger 342/100,000 (do board
  lines)
- `src/strings.js:38` — board line teeno bhasha mein
  Ledger 342/100,000 (guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md:12-13` — Ledger 342/100,000, Waves 1–56
  (coordinator-owned)
- Board-line wale docs (sirf 342/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (342 badalna padega):
  `test/hindi-copy.test.js:10`, `test/i18n.test.js:61`,
  `test/integration.test.js:97,106`,
  `test/perf-wave5.test.js:238`, `test/scaffold.test.js:24,54`,
  `test/wave1-final.test.js:25,31,34,38`,
  `test/wave7-reply-playbook.test.js:21`,
  `test/wave7-reserve-pack.test.js:27`,
  `test/wave8-frictions.test.js:85,105`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard teeno bandhta hai,
  bhoolne par fail) + test-naam pins (342 aur 3086 wale,
  `assert.equal(CURRENT_TESTS, 3086)` samet); `STALE_LEDGER`
  mein 342 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 342
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai.
- Naye Wave 57 docs ke sambandhit-batch subset count
  `HISTORICAL_TEST_COUNTS` allowlist mein wajah ke saath
  daalne padenge, warna tests-pin guard fail hoga — ye
  full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 57 src badlaav sweep ke dauraan jaari ho sakta hai)
  — PERF/LOAD/RELEASE/README attribution Wave 56 re-naap par
  hai; size badla ho to attribution aage badha kar SIZE_PINS
  saath badlo aur headroom pin bachane shrink karo. Tab tak
  size disk-naap guard fail ho sakta hai — wahi signal hai,
  pin/cap chupke se mat badhao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
