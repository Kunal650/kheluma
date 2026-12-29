# Docs Stale Sweep — Wave 55, Task 340

> **Wave 57 sweep note:** neeche coordinator flags
> Wave 55 integration par poore hue aur board uske baad
> Wave 56 integration par aage badha — flags pending
> nahi hain, current board `docs/BOARD.md` par hai aur
> current size naap `docs/PERF-GATE.md` ke Wave 56
> re-naap mein hai. Is doc ke number historical record
> hain, badle nahi gaye. Real phone/screen-reader ab
> bhi UNTESTED hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 332/100,000,
> Waves 1–54, tests pin 2984 — Wave 55 integration par
> coordinator board 337 karega, ye doc usse pehle ki haalat
> hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300/310/320/330
wali sweep ke baad ki pandrahvi sweep hai. Wave 53 ke docs
(EXPORT-DEGRADED-NOTICE, SHARE-ENCODED, INPUT-HOLDER,
PRINT-P-BAND, DOCS-STALE-SWEEP-WAVE53), Wave 54 ke docs
(EXPORT-SHRINK, EXPORT-DEGRADED-CACHE, SHARE-ENCODED,
INPUT-BLUR, RETROSPECTIVE-WAVE52-53) aur purane docs jaanche
gaye: ledger/test-count/wave-range daave, size daave
disk-naap se (shell initial/total/gzip, boot, demo export),
templates 6, users 0 / revenue ₹0, aur "button nahi hai"
jaise feature-status daave. Historical numbers
(retrospectives, wave-dated audits/plans, LEDGER/CHANGELOG
wave entries, snapshot seed-row notes) **nahi chhue gaye** —
us samay ke numbers un jagah sahi hain. Wave-dated docs mein
sirf supersede/integration note jude hain, purana record
waisa hi hai. Wave 55 ke doosre tasks parallel chal rahe
hain — unke natije yahan invent nahi kiye gaye, note sirf
Wave 54 tak ke sach par hain.

Guard: naya `test/docs-stale-sweep-wave55.test.mjs` (6 test,
Task 340) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage), Wave 54 ke teen subset-count docs ki
allowlist, aur ek dead duplicate allowlist entry
(RETROSPECTIVE-WAVE52-53 ka pehla entry doosre se overwrite
hota tha) hatayi gayi. Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`src/strings.js`, `sw.js` is task mein nahi chhue gaye; kuch
push nahi hua, commit nahi hua, push-staging nahi chhua.
Naye guard tests judne se suite count tests pin 2984 se
badhega — integration par coordinator asal count dobara gin
kar pin update kare, yahan koi naya count daava nahi hai.
Naye guard mein koi ledger/test value pin nahi hai, isliye
board bump par guard bina wajah nahi tootega.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/EXPORT-DEGRADED-NOTICE-WAVE53.md` seema | Degraded/cache seema + shell headroom pin fail current jaisa | Wave 54 Task 332 mein css zehreela roop, `createSfx` non-function aur kata source degraded/fail + heal (`docs/EXPORT-DEGRADED-CACHE-WAVE54.md`); Task 331 shrink + integration shrink se headroom pin ke andar (`docs/EXPORT-SHRINK-WAVE54.md`) | Upar supersede note; baaki seemaein aur real phone/screen-reader UNTESTED barkaraar |
| `docs/SHARE-ENCODED-WAVE53.md` seema | Encoded roop seema + "board numbers coordinator badlega" current jaisa | Wave 54 Task 333 mein markdown-escape, 9 Bharatiya lipi + Urdu ank, QP soft-break/UTF-8, unicode-space encoded, keycap, bina-semicolon entity khulte + gine jaate hain (`docs/SHARE-ENCODED-WAVE54.md`) | Upar supersede note; circled/math-bold aur gehri parat seema barkaraar, UNTESTED barkaraar |
| `docs/INPUT-HOLDER-WAVE53.md` seema | Holder/blur seema current jaisi, "anjaan action be-asar" | Wave 54 Task 334 mein pagehide, Ctrl/Meta/Alt + IME, inherited action throw, right/middle mouse, `lostpointercapture`, rebind sync fix (`docs/INPUT-BLUR-WAVE54.md`) | Upar supersede note; detach seema aur real phone UNTESTED barkaraar |
| `docs/PRINT-P-BAND-WAVE53.md` test hissa | "Board numbers nahi badle, kuch push nahi hua" current jaisa | Wave 54 mein print kinara nahi badla; Wave 53 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; seema aur asal print UNTESTED barkaraar |
| `docs/DOCS-STALE-SWEEP-WAVE53.md` coordinator flags | Flags pending jaise khade the | Wave 53 integration par flags poore hue, board aage badha; doc ke number historical record hain | Upar integration supersede note; historical numbers nahi chhue |
| `docs/EXPORT-SHRINK-WAVE54.md` dhyaan | Naap/headroom dhyaan bina integration note ke | Wave 54 integration ho gaya, naap PERF Wave 54 re-naap se mel khata hai; agli growth par headroom assert consciously fail karega | Upar integration supersede note; pin na badhane wala dhyaan aur UNTESTED barkaraar |
| `docs/EXPORT-DEGRADED-CACHE-WAVE54.md` seema + test hissa | "Shell headroom pin fail hai" + Task 331 takraav + "poora suite nahi chalaya" current jaisa | Wave 54 integration par shrink se headroom pin ke andar (cap/pin nahi badhaya); current naap PERF Wave 54 re-naap | Upar integration supersede note; purana record nahi chhua, UNTESTED barkaraar |
| `docs/SHARE-ENCODED-WAVE54.md` seema | "Board/ledger/README numbers coordinator badlega" current jaisa | Wave 54 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; seema aur UNTESTED barkaraar |
| `docs/INPUT-BLUR-WAVE54.md` pin note | Touch listener pin 4 se 5 integration par karna hai, ek fail pending jaisa | Integration par pin update ho gaya (5, `lostpointercapture` samet); woh fail vyavhaar ka nahi tha | Upar integration supersede note; seema aur UNTESTED barkaraar |
| `docs/RETROSPECTIVE-WAVE52-53.md` board + "agla kadam" flag | Wave 53 ant ka board aur shell headroom/export pin flag bina note ke | Historical record hai; Wave 54 integration par board aur size naap aage badhe (PERF Wave 54 re-naap, cap/pin nahi badhaya) | Upar integration note; historical numbers nahi chhue, UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **PERF export hisaab**: demo/largest KiB disk-naap se
  bandhe the, par unke byte, pin se neeche wala hisaab
  (pin KiB × 1024 − largest B) aur largest ki doosri
  pankti bandhi nahi thi. Ab byte→KiB rounding, pin hisaab,
  demo < largest < pin kram aur largest duplicate bandha
  hai.
- **LOAD hisaab**: byte→KiB rounding, requests hisaab
  (5 boot files + modules ginati), lazy "0 of N" ginati aur
  LOAD ki lazy naam list (PERF list pehle bandhi thi, LOAD
  list bahar thi) aur import-chain edges duplicate
  (table = prose = chain naam − 1) bandhe nahi the. Ab sab
  bandha hai.
- **Shell cap constants**: PERF table/prose aur LOAD prose
  ke cap duplicate `tools/perf.js` ke
  `SHELL_REGRESSION_BUDGETS` / `SHELL_TOTAL_RAW_BUDGET` se
  bandhe nahi the — cap re-tighten ho to docs chupke se
  purane reh sakte the. Ab teeno cap dono docs mein
  constants se bandhe hain.
- **Supersede note pin**: Wave 53 ke paanch aur Wave 54 ke
  paanch docs par Wave 55 sweep note pin hai — note hate to
  guard fail. Input-blur note ka touch pin asal test file
  se bhi bandha hai.
- **Dead allowlist entry**: `docs-numbers-sweep` mein
  RETROSPECTIVE-WAVE52-53 ka pehla HISTORICAL_LEDGER entry
  doosre se chupke se overwrite hota tha — hataya gaya,
  vyavhaar wahi hai.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, PERF pin-hisaab/largest-duplicate
  badalna, LOAD requests/lazy-naam/chain badalna, cap
  duplicate badalna) — har baar sambandhit naya guard test
  fail hua, phir restore par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 332 / Waves 1–54 / tests pin 2984** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 332
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep ke samay Wave
  54 integration re-naap sach tha; parallel Wave 55 kaam
  `src/` badal sakta hai, isliye size disk-naap guard fail
  ho to wahi integration re-naap ka signal hai — neeche
  wale number Wave 54 naap ke hain, coordinator integration
  par dobara naape aur headroom pin bachane shrink kare,
  cap/pin chupke se na badhaye): shell initial 606.7 KiB /
  gzip-sum 185.5 KiB / total 863.9 KiB (headroom 56.1),
  boot 591,708 B (577.8 KiB) / gzip 174,815 B (170.7 KiB) /
  38 requests / 33 modules / 7 edges, demo export 100.6 KiB
  (103,060 B), sabse bada template pahadi-rasta 102.7 KiB
  (105,147 B, pin se 3,397 B neeche), per-module app.js
  88.4 KiB / share.js 43.9 KiB / rules.js 40.7 KiB / sim.js
  39.4 KiB / error-messages.js 37.9 KiB / strings.js
  26.0 KiB, share range 784 demo / 849–1,482 templates,
  OFFLINE lagbhag 101 KiB aur 1 MB se kam, RELEASE headroom
  ~57 KiB. Cap nahi badhana hai.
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

Wave 55 integration mein board bump (board 337, Waves 1–55,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 332/100,000, Wave 1-54
- `docs/BOARD.md:16` — Ledger 332/100,000, Wave 1-54
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 332/100,000,
  Waves 1–54
- `index.html:64-65` — Ledger 332/100,000 (comment + board
  line), Wave 1-54
- `pilot-pack.html:183,274` — Ledger 332/100,000 (do board
  lines)
- `src/strings.js:40` — board line teeno bhasha mein
  Ledger 332/100,000 (guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md:12-13` — Ledger 332/100,000, Waves 1–54
  (coordinator-owned)
- Board-line wale docs (sirf 332/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (332 badalna padega):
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
  bhoolne par fail) + test-naam pins (332 aur 2984 wale,
  `assert.equal(CURRENT_TESTS, 2984)` samet); `STALE_LEDGER`
  mein 332 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 332
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai.
- Naye Wave 55 docs ke sambandhit-batch subset count
  `HISTORICAL_TEST_COUNTS` allowlist mein wajah ke saath
  daalne padenge, warna tests-pin guard fail hoga — ye
  full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 55 src badlaav sweep ke dauraan jaari ho sakta hai)
  — PERF/LOAD/RELEASE/README attribution Wave 54 re-naap par
  hai; size badla ho to attribution aage badha kar SIZE_PINS
  saath badlo aur headroom pin bachane shrink karo. Tab tak
  size disk-naap guard fail ho sakta hai — wahi signal hai,
  pin/cap chupke se mat badhao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
