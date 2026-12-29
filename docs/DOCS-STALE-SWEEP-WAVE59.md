# Docs Stale Sweep — Wave 59, Task 360

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 352/100,000,
> Waves 1–58, tests pin 3178 — Wave 59 integration par
> coordinator board aage badhayega, ye doc usse pehle ki
> haalat hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300/310/320/330/340/350
wali sweep ke baad ki satrahvi sweep hai. Wave 57 ke docs
(EXPORT-CSS-LAYER, SFX-VOICE, SHARE-NUMBERING, FOCUS-TRAP,
DOCS-STALE-SWEEP-WAVE57), Wave 58 ke docs
(EXPORT-CSS-UPPERCASE, SFX-MUSIC-VOICE, SHARE-CHIPKA,
DIALOG-ESCAPE, RETROSPECTIVE-WAVE56-57) aur purane docs
jaanche gaye: ledger/test-count/wave-range daave, size daave
disk-naap se (shell initial/total/gzip, boot, demo export),
templates 6, users 0 / revenue ₹0, aur "button nahi hai"
jaise feature-status daave. Historical numbers
(retrospectives, wave-dated audits/plans, LEDGER/CHANGELOG
wave entries, snapshot seed-row notes) **nahi chhue gaye** —
us samay ke numbers un jagah sahi hain. Wave-dated docs mein
sirf supersede/integration note jude hain, purana record
waisa hi hai. Wave 59 ke doosre tasks parallel chal rahe
hain — unke natije yahan invent nahi kiye gaye, note sirf
Wave 58 tak ke sach par hain.

Guard: naya `test/docs-stale-sweep-wave59.test.mjs` (5 test,
Task 360) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`src/strings.js`, `sw.js` is task mein nahi chhue gaye; kuch
push nahi hua, commit nahi hua, push-staging nahi chhua.
Naye guard tests judne se suite count tests pin 3178 se
badhega — integration par coordinator asal count dobara gin
kar pin update kare, yahan koi naya count daava nahi hai.
Naye guard mein koi ledger/test value pin nahi hai, isliye
board bump par guard bina wajah nahi tootega.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/EXPORT-CSS-LAYER-WAVE57.md` naap + test hissa | Export naap 94,565/96,652 B + "poora suite coordinator ke paas" current jaisa | Wave 58 Task 351 mein uppercase `@IMPORT` external-scan kinara band (`docs/EXPORT-CSS-UPPERCASE-WAVE58.md`); current naap PERF Wave 58 re-naap | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/SFX-VOICE-WAVE57.md` seema | Headroom/suite pending + music voice seema current jaisa | Wave 58 Task 352 mein tick-timer zombie kinara band (`docs/SFX-MUSIC-VOICE-WAVE58.md`); integration par headroom pin ke andar, cap/pin nahi badhaya | Upar supersede note; awaaz/phone UNTESTED barkaraar |
| `docs/SHARE-NUMBERING-WAVE57.md` seema | Chipka seema + "board numbers coordinator badlega" current jaisa | Wave 58 Task 353 mein chipka ank/viram, 5–6 ank, do-bare-link kinare band (`docs/SHARE-CHIPKA-WAVE58.md`); integration ho gaya | Upar supersede note; marker seema aur UNTESTED barkaraar |
| `docs/FOCUS-TRAP-WAVE57.md` seema | Escape vyavhaar + "poora suite coordinator par" current jaisa | Wave 58 Task 354 mein focus-bahar/repeat/modal-trap Escape kinare band (`docs/DIALOG-ESCAPE-WAVE58.md`) | Upar supersede note; real phone/screen-reader UNTESTED barkaraar |
| `docs/DOCS-STALE-SWEEP-WAVE57.md` coordinator flags | Flags pending jaise khade the | Wave 57/58 integration par flags poore hue, board aage badha; doc ke number historical record hain | Upar integration supersede note; historical numbers nahi chhue |
| `docs/EXPORT-CSS-UPPERCASE-WAVE58.md` test hissa | "Poora suite aur board coordinator ke paas" current jaisa | Wave 58 integration ho gaya; naap ab bhi current hai, current naap PERF Wave 58 re-naap | Upar integration supersede note; UNTESTED barkaraar |
| `docs/SFX-MUSIC-VOICE-WAVE58.md` header | "Coordinator integrate karega" current jaisa | Wave 58 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; awaaz UNTESTED barkaraar |
| `docs/SHARE-CHIPKA-WAVE58.md` seema | "Board numbers coordinator badlega" current jaisa | Wave 58 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; seema aur UNTESTED barkaraar |
| `docs/DIALOG-ESCAPE-WAVE58.md` header | "Poora suite coordinator integration par" current jaisa | Wave 58 integration ho gaya, current board `docs/BOARD.md` par hai | Upar integration supersede note; UNTESTED barkaraar |
| `docs/RETROSPECTIVE-WAVE56-57.md` board | Wave 57 ant ka board bina note ke | Historical record hai; Wave 58 integration par board aur size naap aage badhe (PERF Wave 58 re-naap, cap/pin nahi badhaya) | Upar integration note; historical numbers nahi chhue, UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **PERF export byte hisaab**: demo/largest KiB disk-naap
  se bandhe the, par usi pankti ke byte count aur "pin se
  N B neeche" (pin − largest) bandha nahi tha. Ab byte→KiB
  conversion aur pin-se-neeche hisaab bandha hai.
- **PERF editor-total duplicate**: editor shell total row
  ka size total-row ka duplicate tha, bandha nahi tha. Ab
  dono barabar hone chahiye.
- **LOAD byte→KiB conversion**: raw/gzip byte string-pin
  the, saath chhapa KiB conversion bandha nahi tha. Ab
  dono conversion hisaab se bandhe hain.
- **Supersede note pin**: Wave 57 ke paanch, Wave 58 ke
  chaar docs aur Wave 56–57 retrospective par Wave 59
  sweep note pin hai — note hate to guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, PERF pin-se-neeche/demo byte
  badalna, editor-total duplicate badalna, LOAD KiB
  conversion badalna) — har baar sambandhit naya guard test
  fail hua, phir restore par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 352 / Waves 1–58 / tests pin 3178** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 352
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep ke samay Wave
  58 integration re-naap sach tha; parallel Wave 59 kaam
  `src/` badal sakta hai, isliye size disk-naap guard fail
  ho to wahi integration re-naap ka signal hai — neeche
  wale number Wave 58 naap ke hain, coordinator integration
  par dobara naape aur headroom pin bachane shrink kare,
  cap/pin chupke se na badhaye): shell initial 605.3 KiB /
  gzip-sum 181.1 KiB / total 869.8 KiB (headroom 50.2),
  boot 590,921 B (577.1 KiB) / gzip 170,720 B (166.7 KiB) /
  38 requests / 33 modules / 7 edges, demo export 91.4 KiB
  (93,573 B), sabse bada template pahadi-rasta 93.4 KiB
  (95,660 B, pin se 12,884 B neeche), per-module app.js
  89.8 KiB / share.js 52.1 KiB / rules.js 39.5 KiB / sim.js
  38.6 KiB / error-messages.js 36.9 KiB / strings.js
  25.3 KiB, share range 784 demo / 849–1,482 templates,
  OFFLINE lagbhag 91 KiB aur 1 MB se kam, RELEASE headroom
  ~67 KiB. README ka size daava bhi yahi hai (605.3/181.1/
  869.8 KiB, demo 91.4 KiB, Wave 58 re-measure) — stale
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

Wave 59 integration mein board bump (Waves 1–59, tests jo
bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 352/100,000, Wave 1-58
- `docs/BOARD.md:16` — Ledger 352/100,000, Wave 1-58
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 352/100,000,
  Waves 1–58
- `index.html:64-65` — Ledger 352/100,000 (comment + board
  line), Wave 1-58
- `pilot-pack.html:183,274` — Ledger 352/100,000 (do board
  lines)
- `src/strings.js:38` — board line teeno bhasha mein
  Ledger 352/100,000 (guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md` — Ledger 352/100,000, Waves 1–58
  (coordinator-owned)
- Board-line wale docs (sirf 352/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (352 badalna padega): jo bhi
  `352` pin karein — `test/docs-numbers-sweep.test.mjs`
  ke constants samet grep karke badlo.
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard teeno bandhta hai,
  bhoolne par fail) + test-naam pins (352 aur 3178 wale,
  `assert.equal(CURRENT_TESTS, 3178)` samet); `STALE_LEDGER`
  mein 352 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 352
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai.
- Naye Wave 59 docs ke sambandhit-batch subset count
  `HISTORICAL_TEST_COUNTS` allowlist mein wajah ke saath
  daalne padenge, warna tests-pin guard fail hoga — ye
  full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 59 src badlaav sweep ke dauraan jaari ho sakta hai)
  — PERF/LOAD/RELEASE/README attribution Wave 58 re-naap par
  hai; size badla ho to attribution aage badha kar SIZE_PINS
  saath badlo aur headroom pin bachane shrink karo. Tab tak
  size disk-naap guard fail ho sakta hai — wahi signal hai,
  pin/cap chupke se mat badhao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
