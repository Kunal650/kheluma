# Docs Stale Sweep — Wave 49, Task 310

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 302/100,000,
> Waves 1–48, tests pin 2690 — Wave 49 integration par
> coordinator board 307 karega, ye doc usse pehle ki haalat
> hai).

Ye Task 185/200/220/230/240/250/260/270/280/290/300 wali sweep
ke baad ki baarahvi sweep hai. Poora repo docs/README/html
jaancha gaya: ledger/test-count/wave-range daave, size daave
disk-naap se (shell initial/total/gzip, boot, demo export),
templates 6, entity types 11, users 0 / revenue ₹0, aur
"button nahi hai" jaise feature-status daave. Historical
numbers (retrospectives, wave-dated audits/plans,
LEDGER/CHANGELOG wave entries, snapshot seed-row notes)
**nahi chhue gaye** — us samay ke numbers un jagah sahi hain.
Wave-dated docs mein sirf supersede note jude hain, purana
record waisa hi hai.

Guard: naya `test/docs-stale-sweep-wave49.test.mjs` (8 test,
Task 310) aur `test/docs-numbers-sweep.test.mjs` mein is doc
ki allowlist (taaki coordinator ke board bump par ye record
stale na lage). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`sw.js` is task mein nahi chhue gaye; kuch push nahi hua,
commit nahi hua, push-staging nahi chhua. Naye guard tests
judne se suite count tests pin 2690 se badhega — integration
par coordinator asal count dobara gin kar pin update kare,
yahan koi naya count daava nahi hai. Naye guard mein koi
ledger/test value pin nahi hai; woh constants
`test/docs-numbers-sweep.test.mjs` se padhe jaate hain, isliye
board bump par guard bina wajah nahi tootega (CSV/strings
board bump ke saath badalna neeche coordinator list mein hai).

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/SIGNBOARD-WARNING-WAVE47.md` seema | "Export JSON/HTML par kata board ki warning ab bhi user ko nahi dikhti" | Wave 48 Task 301 mein sthir `export-notice` aria-live par warning aati hai (`docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md`) | Upar Wave 49 sweep note; rules-loss notice seema ab bhi waisi, real phone UNTESTED barkaraar |
| `docs/SHARE-LANDING-WAVE47.md` | "`;`/`?` wala hissa ab bhi invalid hai" + `cleanPayload` model current jaisa | Wave 48 Task 302 mein `;lang=`/`?utm=` param alag hokar link khulta hai (pin ulta hua), vaakya/wrapper/zero-width/fullwidth safai `normalizeSharePaste` se (`docs/SHARE-PASTE-SAAF-WAVE48.md`) | Upar supersede note; kata/badla kabhi nahi khulta barkaraar, UNTESTED barkaraar |
| `docs/SIM-DT-SEEMA-WAVE47.md` | dt/coord/tileSize seema poori jaisi | Velocity/entity w-h/invuln/lives-state/camera/theme kinare Wave 48 Task 303 mein fix (`docs/SIM-COORD-SEEMA-WAVE48.md`) | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/PRINT-CDATA-WAVE47.md` | Namespace-stack model current jaisa | mglyph/foreign end tag/template-noscript/meta namespace chhed Wave 48 Task 304 mein band (`docs/PRINT-NAMESPACE-WAVE48.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md` test hissa | "120 pass, 1 fail" (`export-shrink` budget) + "poora suite nahi chalaya, coordinator integrate par jaanche" | Wave 48 integration par coordinator export DCE shrink se demo/largest pin ke andar laaya (pin nahi badhaya), poora suite boss re-run pass; current naap PERF Wave 48 re-naap | Upar integration supersede note; purana record nahi chhua, UNTESTED barkaraar |
| `docs/SIM-COORD-SEEMA-WAVE48.md` seema | Shell headroom pin fail 33739 B, "coordinator ko shrink karna hoga" | Wave 48 integration par comment condense se headroom pin wapas pass, cap nahi badhaya; current naap PERF Wave 48 re-naap | Upar integration supersede note; real phone UNTESTED barkaraar |

Iske alawa koi current ledger/test/size/template/feature
daava stale nahi mila — neeche "Current mile" mein saboot
hai. Wave-dated docs ke "coordinator integrate karega" jaise
task-samay ke bayaan historical record hain, nahi chhue.

## Guard ke chhed jo band hue

- **strings.js board line**: board line docs/index.html mein
  bandhi thi, app ke andar dikhne wali `src/strings.js` wali
  copy (teeno bhasha) nahi. Ab docs-numbers constant se
  bandhi hai, users/revenue/cost 0 samet.
- **Board-history CSV**: `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki last row guard se bahar
  thi. Ab ledger constant se bandhi hai (board bump par
  snapshot row saath badalni padegi, warna guard fail —
  wahi signal hai), users/revenue/cost 0 samet.
- **PERF kul lazy ginati**: lazy list bandhi thi, prose ki
  "kul 11" ginati nahi. Ab `LAZY_SHELL_MODULES` lambai se
  bandhi hai.
- **Headroom hisaab**: measured size disk-naap se bandhe
  the, unse nikla hisaab nahi. Ab PERF total cap minus
  total = headroom, RELEASE gate minus sabse bada =
  headroom round, aur OFFLINE "lagbhag" demo rounding —
  teeno hisaab bandhe hain.
- **Deferred set duplicate**: deferred task set
  README/BOARD/CHANGELOG teen jagah tha, kahin bandha nahi
  tha. Ab teeno ek jaisa hona bandha hai.
- **Supersede note pin**: Wave 47 ke chaar aur Wave 48 ke
  do docs par Wave 49 sweep note pin hai — note hate to
  guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, strings.js ledger purana karna,
  CSV last row purani karna, PERF kul ginati badalna,
  headroom hisaab badalna, deferred set ek jagah badalna)
  — har baar sambandhit naya guard test fail hua, phir
  restore par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 302 / Waves 1–48 / tests pin 2690** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har
  jagah sahi; koi nonzero daava nahi mila.
  `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` dono 2026-12-29 par 302
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता)
  README, guide, itch draft, gallery, video script, html —
  sab mel khata hai.
- **Size daave disk se dobara naape** (sweep shuru par
  Wave 48 integration-fix re-naap sach tha aur maujooda
  guard ka disk-naap test pass hua; sweep ke dauraan
  parallel Wave 49 kaam `src/` badal sakta hai — aisa ho to
  size disk-naap guard fail hoga, wahi integration re-naap
  ka signal hai; neeche wale number Wave 48 naap ke hain,
  coordinator integration par dobara naape): shell initial
  617.1 KiB / gzip-sum 196.2 KiB / total 869.9 KiB
  (headroom 50.1), boot 596,947 B (583.0 KiB) / gzip
  181,655 B (177.4 KiB) / 38 requests / 33 modules /
  7 edges, demo export 103.9 KiB, sabse bada template
  pahadi-rasta 105.9 KiB, per-module app.js 85.8 KiB /
  rules.js 40.7 KiB / sim.js 37.1 KiB / share.js 35.3 KiB /
  strings.js 26.5 KiB, share range 784 demo / 849–1,482
  templates, OFFLINE लगभग 104 KiB aur 1 MB se kam, RELEASE
  headroom ~54 KiB. Cap nahi badhana hai.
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

Wave 49 integration mein board bump (board 307, Waves 1–49,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 302/100,000, Wave 1-48
- `docs/BOARD.md:16` — Ledger 302/100,000, Wave 1-48
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 302/100,000,
  Waves 1–48
- `index.html:69-70` — Ledger 302/100,000 (comment + board
  line), Wave 1-48
- `pilot-pack.html:183,274` — Ledger 302/100,000 (do board
  lines)
- `src/strings.js:44` — board line teeno bhasha mein
  Ledger 302/100,000 (naya guard constant se bandhta hai,
  bhoolne par fail)
- `CHANGELOG.md:12-13` — Ledger 302/100,000, Waves 1–48
  (coordinator-owned)
- Board-line wale docs (sirf 302/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- Literal pin wale test (302 badalna padega):
  `test/hindi-copy.test.js:10`, `test/i18n.test.js:61`,
  `test/integration.test.js:97,106`,
  `test/scaffold.test.js:24,54`, `test/wave1-final.test.js:25,31`,
  `test/wave7-reply-playbook.test.js:21`,
  `test/wave7-reserve-pack.test.js:27`,
  `test/wave8-frictions.test.js:85,105`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard teeno bandhta hai,
  bhoolne par fail) + test-naam pins (302 aur 2690 wale,
  `assert.equal(CURRENT_TESTS, 2690)` samet); `STALE_LEDGER`
  mein 302 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle
  se jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur
  `docs/board-weekly-history.csv` ki 2026-12-29 wali 302
  row — naya snapshot coordinator ke board update se
  aayega, purani row historical hai. Naya guard last row ko
  ledger constant se bandhta hai: bump ke saath snapshot
  row update nahi ki to guard fail hoga (wahi signal hai).
- Naye Wave 49 docs ke sambandhit-batch subset count
  (jaise sweep ke dauraan aaya `docs/SIM-SEEMA-WAVE49.md`
  ka 260/260 pass) `HISTORICAL_TEST_COUNTS` allowlist mein
  wajah ke saath daalne padenge, warna tests-pin guard fail
  hoga — ye full-suite daava nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 49 src badlaav sweep ke baad bhi jaari ho sakta
  hai) — PERF/LOAD/RELEASE/README attribution Wave 48
  re-naap par hai; size badla ho to attribution aage badha
  kar SIZE_PINS saath badlo. Tab tak size disk-naap guard
  fail hoga — wahi signal hai, pin chupke se mat ghatao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se
  bahar rakhe gaye hain (is task ne nahi chhue).
