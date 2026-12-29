# Docs Stale Sweep — Wave 53, Task 330

> **Wave 55 sweep note:** ye sweep Wave 53 integration se
> pehle ki haalat hai — neeche ke coordinator flags us
> integration par poore hue aur board aage badha. Current
> board `docs/BOARD.md` par hai; is doc ke number us samay
> ke historical record hain, badle nahi gaye. Real phone
> ab bhi UNTESTED hai.

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 322/100,000,
> Waves 1–52, tests pin 2887 — Wave 53 integration par
> coordinator board 327 karega, ye doc usse pehle ki haalat
> hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300/310/320
wali sweep ke baad ki chaudahvi sweep hai. Wave 52 ke docs
(EXPORT-DEGRADED, SHARE-BUDGET, SIM-SNAPSHOT, PRINT-BASEFONT,
RETROSPECTIVE-WAVE50-51) aur purane docs jaanche gaye:
ledger/test-count/wave-range daave, size daave disk-naap se
(shell initial/total/gzip, boot, demo export), templates 6,
users 0 / revenue ₹0, aur "button nahi hai" jaise
feature-status daave. Historical numbers (retrospectives,
wave-dated audits/plans, LEDGER/CHANGELOG wave entries,
snapshot seed-row notes) **nahi chhue gaye** — us samay ke
numbers un jagah sahi hain. Wave-dated docs mein sirf
supersede/integration note jude hain, purana record waisa hi
hai. Wave 53 ke doosre tasks parallel chal rahe hain — unke
natije yahan invent nahi kiye gaye, note sirf Wave 52 tak ke
sach par hain.

Guard: naya `test/docs-stale-sweep-wave53.test.mjs` (5 test,
Task 330) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`sw.js` is task mein nahi chhue gaye; kuch push nahi hua,
commit nahi hua, push-staging nahi chhua. Naye guard tests
judne se suite count tests pin 2887 se badhega — integration
par coordinator asal count dobara gin kar pin update kare,
yahan koi naya count daava nahi hai. Naye guard mein koi
ledger/test value pin nahi hai, isliye board bump par guard
bina wajah nahi tootega.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/EXPORT-RUNTIME-FAIL-WAVE51.md` seema | Degraded sfx/css seema current jaisi | Wave 52 Task 321 mein degraded notice teeno bhasha, toota sfx drop, zehreela css cache band (`docs/EXPORT-DEGRADED-WAVE52.md`) | Upar supersede note; baaki seemaein aur real phone/screen-reader UNTESTED barkaraar |
| `docs/SHARE-DO-LINK-WAVE51.md` seema | Budget ginati "sab roop milakar aath" current jaisi | Wave 52 Task 322 mein percent-encoded `g1` aur `g 1.` roop bhi ginati mein, Hindi wajah sach (`docs/SHARE-BUDGET-WAVE52.md`) | Upar supersede note; kata/badla kabhi nahi khulta aur UNTESTED barkaraar |
| `docs/SIM-INPUT-BOOLEAN-WAVE51.md` seema | Snapshot/input seema current jaisi | Wave 52 Task 323 mein keyboard+touch holder (ek chhodo to doosra daba barkaraar) aur snapshot kinare pin (`docs/SIM-SNAPSHOT-WAVE52.md`) | Upar supersede note; hash aur real phone UNTESTED barkaraar |
| `docs/PRINT-ANNOTATION-WAVE51.md` seema | Basefont/annotation model current jaisa | Wave 52 Task 324 mein xmp/li/rb-rtc/caption-td/frame paanch chhed-parivaar band (`docs/PRINT-BASEFONT-WAVE52.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/EXPORT-DEGRADED-WAVE52.md` seema + test hissa | "Shell headroom pin fail hai — coordinator shrink ya pin-faisla kare" + "poora suite nahi chalaya" | Wave 52 integration par shrink se headroom pin ke andar (cap/pin nahi badhaya); current naap PERF Wave 52 re-naap | Upar integration supersede note; purana record nahi chhua, UNTESTED barkaraar |
| `docs/SHARE-BUDGET-WAVE52.md` seema | "Board/ledger/README numbers coordinator badlega" current jaisa | Wave 52 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; budget/CRC pin aur UNTESTED barkaraar |
| `docs/SIM-SNAPSHOT-WAVE52.md` shuruaat | "Coordinator integrate karega" current jaisa | Wave 52 integration ho gaya; yahan ka largest export naap PERF Wave 52 re-naap se mel khata hai | Upar integration supersede note; real phone UNTESTED barkaraar |
| `docs/PRINT-BASEFONT-WAVE52.md` test hissa | "Board numbers nahi badle, kuch push nahi hua" current jaisa | Wave 52 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; asal print UNTESTED barkaraar |
| `docs/RETROSPECTIVE-WAVE50-51.md` board + "aage kya" flag | Wave 51 ant ka board aur shell headroom/export pin flag bina note ke | Historical record hai; Wave 52 integration par board aur size naap aage badhe (PERF Wave 52 re-naap, cap/pin nahi badhaya) | Upar integration note; historical numbers nahi chhue, UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **PERF total duplicate**: headroom hisaab aur "kul 11"
  ginati pehle bandhe the, par total KiB ki do pankti
  (shell-total aur incl-lazy) ek jaisi bandhi nahi thi.
  Ab duplicate bandha hai.
- **PERF prose duplicate**: initial/gzip/total ke prose
  duplicate table se bandhe nahi the. Ab shell-detail aur
  honest-limits duplicate table ke number se bandhe hain.
- **PERF lazy naam list**: ginati bandhi thi, naam list
  `LAZY_SHELL_MODULES` se nahi. Ab naam-ba-naam mel bandha
  hai.
- **PERF frame hisaab**: slice jod = likha sum bandha nahi
  tha. Ab chaaron slice ka jod aur budget-se-neeche bandha
  hai.
- **README/RELEASE/OFFLINE duplicate**: README ke
  initial/gzip/total/demo PERF se mel, RELEASE ka
  headroom ~N (160 − largest rounding) aur OFFLINE ka
  lagbhag N (demo rounding) bandhe nahi the. Ab teeno
  PERF naap se bandhe hain.
- **Supersede note pin**: Wave 51 ke chaar aur Wave 52 ke
  paanch docs par Wave 53 sweep note pin hai — note hate to
  guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, PERF total-duplicate/lazy-naam/
  frame hisaab badalna, RELEASE/OFFLINE rounding badalna) — har baar
  sambandhit naya guard test fail hua, phir restore par
  saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 322 / Waves 1–52 / tests pin 2887** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 322
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep shuru par
  Wave 52 integration re-naap sach tha; sweep ke dauraan
  parallel Wave 53 kaam `src/` badal raha hai, isliye size
  disk-naap guard ab fail hai — wahi integration re-naap ka
  signal hai; neeche wale number Wave 52 naap ke hain,
  coordinator integration par dobara naape aur headroom pin
  bachane shrink kare, cap/pin chupke se na badhaye): shell
  initial 615.4 KiB / gzip-sum 190.1 KiB / total 867.5 KiB
  (headroom 52.5), boot 600,520 B (586.4 KiB) / gzip
  179,551 B (175.3 KiB) / 38 requests / 33 modules /
  7 edges, demo export 101.3 KiB, sabse bada template
  pahadi-rasta 103.4 KiB, per-module app.js 88.2 KiB /
  share.js 43.1 KiB / rules.js 40.9 KiB / sim.js 39.5 KiB /
  error-messages.js 38.0 KiB / strings.js 26.0 KiB, share
  range 784 demo / 849–1,482 templates, OFFLINE lagbhag
  101 KiB aur 1 MB se kam, RELEASE headroom ~57 KiB. Cap
  nahi badhana hai.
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

Wave 53 integration mein board bump (board 327, Waves 1–53,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 322/100,000, Wave 1-52
- `docs/BOARD.md:16` — Ledger 322/100,000, Wave 1-52
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 322/100,000,
  Waves 1–52
- `index.html:69-70` — Ledger 322/100,000 (comment + board
  line), Wave 1-52
- `pilot-pack.html:183,274` — Ledger 322/100,000 (do board
  lines)
- `src/strings.js:44` — board line teeno bhasha mein
  Ledger 322/100,000 (guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md:12-13` — Ledger 322/100,000, Waves 1–52
  (coordinator-owned)
- Board-line wale docs (sirf 322/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (322 badalna padega):
  `test/hindi-copy.test.js:10`, `test/i18n.test.js:61`,
  `test/integration.test.js:97,106`,
  `test/scaffold.test.js:24,54`, `test/wave1-final.test.js:25,31,34,38`,
  `test/wave7-reply-playbook.test.js:21`,
  `test/wave7-reserve-pack.test.js:27`,
  `test/wave8-frictions.test.js:85,105`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard teeno bandhta hai,
  bhoolne par fail) + test-naam pins (322 aur 2887 wale,
  `assert.equal(CURRENT_TESTS, 2887)` samet); `STALE_LEDGER`
  mein 322 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 322
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai. Guard last row ko
  ledger constant se bandhta hai: bump ke saath snapshot
  row update nahi ki to guard fail hoga (wahi signal hai).
- Naye Wave 53 docs ke sambandhit-batch subset count
  `HISTORICAL_TEST_COUNTS` allowlist mein wajah ke saath
  daalne padenge, warna tests-pin guard fail hoga — ye
  full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 53 src badlaav sweep ke dauraan jaari tha, disk-naap
  guard fail hai) — PERF/LOAD/RELEASE/README attribution
  Wave 52 re-naap par hai; size badla ho to attribution aage
  badha kar SIZE_PINS saath badlo aur headroom pin bachane
  shrink karo. Tab tak size disk-naap guard fail hoga —
  wahi signal hai, pin/cap chupke se mat badhao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
