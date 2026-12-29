# Docs Stale Sweep — Wave 51, Task 320

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 312/100,000,
> Waves 1–50, tests pin 2791 — Wave 51 integration par
> coordinator board 317 karega, ye doc usse pehle ki haalat
> hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300/310 wali
sweep ke baad ki terahvi sweep hai. Poora repo docs/README/html
jaancha gaya: ledger/test-count/wave-range daave, size daave
disk-naap se (shell initial/total/gzip, boot, demo export),
templates 6, entity types 11, users 0 / revenue ₹0, aur
"button nahi hai" jaise feature-status daave. Historical
numbers (retrospectives, wave-dated audits/plans,
LEDGER/CHANGELOG wave entries, snapshot seed-row notes)
**nahi chhue gaye** — us samay ke numbers un jagah sahi hain.
Wave-dated docs mein sirf supersede note jude hain, purana
record waisa hi hai.

Guard: naya `test/docs-stale-sweep-wave51.test.mjs` (5 test,
Task 320) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`sw.js` is task mein nahi chhue gaye; kuch push nahi hua,
commit nahi hua, push-staging nahi chhua. Naye guard tests
judne se suite count tests pin 2791 se badhega — integration
par coordinator asal count dobara gin kar pin update kare,
yahan koi naya count daava nahi hai. Naye guard mein koi
ledger/test value pin nahi hai, isliye board bump par guard
bina wajah nahi tootega.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/EXPORT-NOTICE-WAVE49.md` test hissa + seema | "`export-shrink` budget pin ab bhi fail hai" (109122 B > pin 108544 B) + "poora suite nahi chalaya" | Wave 49/50 integration par export shrink se demo/largest pin ke andar (pin nahi badhaya); async stale kinare Wave 50 Task 311 mein band (`docs/EXPORT-STALE-WAVE50.md`); current naap PERF Wave 50 re-naap | Upar Wave 51 sweep note; reference-snapshot seema ab bhi waisi, real phone/screen-reader UNTESTED barkaraar |
| `docs/SIM-SEEMA-WAVE49.md` | Platform `active` band-flag sirf `false/'false'/0` | Wave 50 Task 313 mein `'False'/'FALSE'/' false '/'0'/'off'/'no'` bhi band, boolean kinare bhi band (`docs/SIM-BOOLEAN-WAVE50.md`) | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/SHARE-PASTE-WAVE49.md` | Separator/bullet-skip budget + "do link ek saath nahi khulte" duplicate pin current jaisa | Wave 50 Task 312 mein ek hi sahi game CRC se khulta hai, jod budget payload lambai se (`docs/SHARE-PASTE-WAVE50.md`) | Upar supersede note; kata/badla kabhi nahi khulta barkaraar, UNTESTED barkaraar |
| `docs/PRINT-NAMESPACE-WAVE49.md` | Namespace-stack model current jaisa | Cross-nested kinare Wave 50 Task 314 mein band (`docs/PRINT-CROSS-NESTED-WAVE50.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/EXPORT-STALE-WAVE50.md` test hissa | "poora suite green ka daava nahi hai — coordinator integrate par chalaye" + backup-reminder fail | Wave 50 integration ho gaya; current naap PERF Wave 50 re-naap | Upar integration supersede note; purana record nahi chhua, UNTESTED barkaraar |
| `docs/SHARE-PASTE-WAVE50.md` seema | "`src/share.js` bada hua hai, size pin merge par dobara naapna hoga" | Wave 50 integration par size dobara naapa gaya, PERF Wave 50 re-naap (pin/cap nahi badhaya) | Upar integration supersede note; real phone/browser UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **LOAD duplicate hisaab**: measured byte disk-naap se
  bandhe the, unse nikle duplicate nahi. Ab requests =
  5 boot file + modules, import chain ke naam-1 = edges
  (table aur prose dono), "0 of N" lazy ginati
  `LAZY_SHELL_MODULES` se, aur boot byte ke saath likhi
  KiB unhi byte ka rounding — chaaron bandhe hain.
- **LOAD sim.js byte**: per-module byte list mein app/
  rules/share bandhe the, sim.js nahi. Ab disk-naap se
  bandha hai.
- **PERF export byte hisaab**: demo/largest KiB disk-naap
  se bandhe the, saath likhe byte aur pin-se-neeche hisaab
  nahi. Ab demo/largest byte se KiB rounding aur pin KiB
  minus largest byte = pin-se-neeche bandha hai, largest
  KiB duplicate (do pankti) ek jaisa bhi.
- **Supersede note pin**: Wave 49 ke chaar aur Wave 50 ke
  do docs par Wave 51 sweep note pin hai — note hate to
  guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, LOAD requests/chain/lazy/KiB
  hisaab badalna, PERF pin-se-neeche hisaab badalna) — har
  baar sambandhit naya guard test fail hua, phir restore
  par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 312 / Waves 1–50 / tests pin 2791** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 312
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep shuru par
  Wave 50 integration re-naap sach tha aur maujooda guard
  ka disk-naap test pass hua; sweep ke dauraan parallel
  Wave 51 kaam `src/` badal sakta hai — aisa ho to size
  disk-naap guard fail hoga, wahi integration re-naap ka
  signal hai; neeche wale number Wave 50 naap ke hain,
  coordinator integration par dobara naape): shell initial
  616.0 KiB / gzip-sum 193.5 KiB / total 867.8 KiB
  (headroom 52.2), boot 595,979 B (582.0 KiB) / gzip
  178,905 B (174.7 KiB) / 38 requests / 33 modules /
  7 edges, demo export 100.4 KiB, sabse bada template
  pahadi-rasta 102.4 KiB, per-module app.js 86.5 KiB /
  share.js 42.7 KiB / rules.js 40.9 KiB / sim.js 39.1 KiB /
  strings.js 26.0 KiB, share range 784 demo / 849–1,482
  templates, OFFLINE लगभग 100 KiB aur 1 MB se kam, RELEASE
  headroom ~58 KiB. Cap nahi badhana hai.
- **Baaki ginati daave sahi mile**: entity types 11, error
  codes 66 teen bhasha mein, lazy modules 11, tour 6 kadam,
  signboard 120 akshar cap, pages 13, contrast ratios
  palette naap se mel khate hain, prices ₹199–499 / bundle
  ₹999 har jagah ek jaise, gross math hisaab sahi.
- **Feature status**: CREATOR-GUIDE ke button daave (नया
  गेम, नाम बदलो, मिटाओ se entity, rule हटाओ, rule
  edit-in-place button nahi hai) code se mel khate hain;
  koi purana galat "button nahi hai" daava current docs
  mein nahi mila.
- **UNTESTED sach** barkaraar hai: real phone, screen
  reader, speaker, QR scan/print, install prompt — kahin
  proven nahi likha.
- Pilot status (Wave A/B, replies awaited, gate 0/10)
  2026-12-28 ke record se mel khata hai; follow-up
  2027-01-04 se pehle koi naya sach nahi hai jo yahan
  likhna banta ho.

## Coordinator ke liye flags (is task ne nahi badle)

Wave 51 integration mein board bump (board 317, Waves 1–51,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 312/100,000, Wave 1-50
- `docs/BOARD.md:16` — Ledger 312/100,000, Wave 1-50
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 312/100,000,
  Waves 1–50
- `index.html:69-70` — Ledger 312/100,000 (comment + board
  line), Wave 1-50
- `pilot-pack.html:183,274` — Ledger 312/100,000 (do board
  lines)
- `src/strings.js:44` — board line teeno bhasha mein
  Ledger 312/100,000 (guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md:12-13` — Ledger 312/100,000, Waves 1–50
  (coordinator-owned)
- Board-line wale docs (sirf 312/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (312 badalna padega):
  `test/hindi-copy.test.js:10`, `test/i18n.test.js:61`,
  `test/integration.test.js:97,106`,
  `test/scaffold.test.js:24,54`, `test/wave1-final.test.js:25,31,34,38`,
  `test/wave7-reply-playbook.test.js:21`,
  `test/wave7-reserve-pack.test.js:27`,
  `test/wave8-frictions.test.js:85,105`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard teeno bandhta hai,
  bhoolne par fail) + test-naam pins (312 aur 2791 wale,
  `assert.equal(CURRENT_TESTS, 2791)` samet); `STALE_LEDGER`
  mein 312 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 312
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai. Guard last row ko
  ledger constant se bandhta hai: bump ke saath snapshot
  row update nahi ki to guard fail hoga (wahi signal hai).
- Naye Wave 51 docs ke sambandhit-batch subset count
  `HISTORICAL_TEST_COUNTS` allowlist mein wajah ke saath
  daalne padenge, warna tests-pin guard fail hoga — ye
  full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 51 src badlaav sweep ke baad bhi jaari ho sakta
  hai) — PERF/LOAD/RELEASE/README attribution Wave 50
  re-naap par hai; size badla ho to attribution aage badha
  kar SIZE_PINS saath badlo. Tab tak size disk-naap guard
  fail hoga — wahi signal hai, pin chupke se mat ghatao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
