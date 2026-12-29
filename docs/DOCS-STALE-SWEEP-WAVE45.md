# Docs Stale Sweep — Wave 45, Task 290

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 282/100,000,
> Waves 1–44, tests pin 2488 — Wave 45 integration par coordinator
> board 287 karega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240/250/260/270/280 wali sweep ke baad ki
dasvi sweep hai. Poora repo docs/README/html jaancha gaya:
ledger/test-count/wave-range daave, size daave disk-naap se
(shell initial/total/gzip, boot, demo export), templates 6,
entity types 11, users 0 / revenue ₹0, aur "button nahi hai"
jaise feature-status daave. Historical numbers (retrospectives,
wave-dated audits/plans, LEDGER/CHANGELOG wave entries, snapshot
seed-row notes) **nahi chhue gaye** — us samay ke numbers un
jagah sahi hain. Wave-dated docs mein sirf supersede note jude
hain, purana record waisa hi hai.

Guard: naya `test/docs-stale-wave45.test.mjs` (9 test, Task 290)
aur `test/docs-numbers-sweep.test.mjs` mein is doc ki allowlist
(taaki coordinator ke board bump par ye record stale na lage;
`docs/COUNT-RANGE-WAVE44.md` ke Wave 44 board uddharan ki
allowlist bhi wahi jod di hai). Board numbers, `docs/BOARD.md`,
`docs/LEDGER.md`, `README.md`, `CHANGELOG.md`, `index.html`,
`sw.js` is task mein nahi chhue gaye; kuch push nahi hua,
commit nahi hua, push-staging nahi chhua. Naye guard tests
judne se suite count tests pin 2488 se badhega — integration
par coordinator asal count dobara gin kar pin update kare,
yahan koi naya count daava nahi hai. Naye guard mein koi
282/2488 pin nahi hai; woh constants se bandhe daave
`test/docs-numbers-sweep.test.mjs` mein hi hain.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/PERF-GATE.md` + `docs/LOAD-TIME-BUDGET.md` + `README.md` + `docs/RELEASE-CHECKLIST.md` + `docs/OFFLINE-INSTALL-HINDI.md` size daave | Wave 44 re-naap (shell 613.9 / total 867.8 KiB, boot 591,113 B, demo 100.1 KiB) | Sweep ke dauraan parallel Wave 45 kaam `src/` badal raha tha — shell/boot/export numbers stale ho gaye | Wave 45 Task 290 re-naap, saare size numbers disk se dobara naape (neeche); Wave 44 attribution itihaas ke roop mein rakha |
| `docs/LOAD-TIME-BUDGET.md` + `docs/PERF-GATE.md` sabse-bade module soochi | `share.js` (31,505 B / 30.8 KiB) `sim.js` se upar, teesra bada | `sim.js` 33,196 B / 32.4 KiB bada hai — number sahi the, kram stale tha | Dono soochi utarte kram mein (app, rules, sim, share[, strings]); guard ab kram + disk size bandhta hai |
| `docs/PRINT-CHARSET-WAVE43.md` | Meta prescan model current jaisa | Wave 44 Task 283 mein asal browser tokenizer meta scan, teen pin ulte (`docs/PRINT-META-WAVE44.md`) | Upar Wave 45 sweep note; purana record nahi chhua, asal print UNTESTED barkaraar |
| `docs/COUNT-FORM-WAVE43.md` | Count-form jaanch poori jaisi | Range copy ke teen bug (ulti minute range, exporter `1024 KB`, tools `formatBytes` seema) Wave 44 Task 284 mein fix (`docs/COUNT-RANGE-WAVE44.md`) | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/ARIA-SELECT-WAVE43.md` | Chaar stale-select fix hi poora kinara | Projects jhooth, rule-param picker stale, when/then keep, import reset, fail-resync Wave 44 Task 282 mein fix (`test/select-sync-task282.test.mjs`) | Upar supersede note; screen-reader UNTESTED barkaraar |
| `docs/RULE-PREVIEW-WAVE43.md` | 280-char clamp surrogate pair girata hai, stored 279 | Wave 44 Task 281 mein clamp grapheme-safe (`test/rule-text-grapheme.test.mjs`) | Upar supersede note |
| `docs/PRINT-ENCODING-WAVE42.md` | Meta prescan model, bina note ke | Wave 43 spec prescan, phir Wave 44 tokenizer scan | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/COUNT-FORM-WAVE42.md` | Count-form jaanch, bina note ke | Range kinare Wave 44 Task 284 mein fix | Upar supersede note |
| `docs/LANG-ARIA-WAVE42.md` | Bhasha-select jaanch, bina note ke | Har select Wave 43 mein bandha, Wave 44 Task 282 mein aur kinare fix | Upar supersede note; screen-reader UNTESTED barkaraar |
| `docs/RULE-DANGLING-WAVE42.md` | Preview dangling fix, bina note ke | Preview/add mel Wave 43 mein, grapheme clamp Wave 44 Task 281 mein | Upar supersede note |

Iske alawa koi current size/template/feature daava stale nahi
mila — neeche "Current mile" mein saboot hai.

## Guard ke chhed jo band hue

- **Sabse-bade module ka kram**: per-module size disk se bandhe
  the, par soochi ka kram nahi — sim share se bada ho gaya,
  soochi share ko upar bolti rahi. Ab PERF/LOAD dono soochi
  utarta kram + disk size bandhti hain.
- **LOAD table duplicate**: requests/modules/edges/lazy ke
  table number prose se alag stale ho sakte the, byte→KiB
  hisaab bhi sirf string-pin tha. Ab table import graph
  (modules + 5 boot file = requests, depth, lazy ginati) aur
  ghataav/bhaag hisaab se bandhi hai.
- **PERF budget cap**: 700/245/920 KiB cap aur 1.50 MiB ceiling
  doc mein string the, `tools/perf.js` constants se bandhe
  nahi the; frame split ka yog (16.6 ms) bhi. Ab constants se
  bandhe hain.
- **OFFLINE 1 MB daava**: "लगभग 1 MB से कम" do jagah tha, total
  shell naap se bandha nahi tha. Ab disk total (867.8 KiB)
  1024 KiB se kam hona jaancha jaata hai.
- **Gross math + daam**: README ka 28 × ₹999 / 56 × ₹499 hisaab
  aur ₹199–499 / bundle ₹999 daam ki ekroopata
  (README/BOARD/ITCH/PAID-PACK) ab hisaab se bandhe hain.
- **Demo video cross-doc**: README "about 69 seconds / 7.9 MiB"
  DEMO-VIDEO note (68.6 second, 8,289,343 bytes) se bandha
  nahi tha. Ab samay/size/MiB hisaab teeno doc mein mel khaata
  hai.
- **Sabse bada template kaun**: PERF "largest template
  (pahadi-rasta)" naam asal export naap se bandha nahi tha —
  doosra template bada ho jaata to naam stale rehta. Ab
  argmax export se bandha hai.
- **Supersede note pin**: Wave 42/43 ke aath docs par Wave 45
  sweep note pin hai — note hate to guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, soochi kram ulta karna, LOAD
  requests badalna, PERF cap badalna, gross math badalna) —
  har baar sambandhit naya guard test fail hua, phir restore
  par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 282 / Waves 1–44 / tests pin 2488** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila. `docs/board-history.csv`
  aur `docs/board-weekly-history.csv` dono 2026-12-29 par 282
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता) README,
  guide, itch draft, gallery, video script, html — sab mel
  khata hai.
- **Size daave disk se dobara naape** (sweep ke dauraan
  parallel Wave 45 kaam `src/` badal raha tha, isliye Wave 44
  numbers stale ho gaye the): shell initial 616.2 KiB
  (630,966 B) / gzip-sum 204.8 KiB (209,742 B) / total
  870.0 KiB (890,852 B, headroom 50.0), boot 593,299 B
  (579.4 KiB) / gzip 189,288 B (184.9 KiB) / 38 requests /
  33 modules / 7 edges, demo export 100.6 KiB (103,004 B),
  sabse bada template pahadi-rasta 102.6 KiB (105,091 B),
  per-module app.js 78,110 B / rules.js 43,382 B / sim.js
  33,196 B / share.js 31,505 B / strings.js 26.5 KiB, share
  range 784 demo / 849–1,482 templates, OFFLINE लगभग 101 KiB
  aur 1 MB se kam, RELEASE headroom ~57 KiB.
  Integration par coordinator size numbers ek baar phir naape
  agar parallel Wave 45 kaam ne `src/` badla ho — guard test
  fail hona hi uska signal hai. Cap nahi badhana hai.
- **Baaki ginati daave sahi mile**: entity types 11, error codes
  66 teen bhasha mein, lazy modules 11, tour 6 kadam, signboard
  120 akshar cap, pages 13, contrast ratios palette naap se
  mel khate hain, prices ₹199–499 / bundle ₹999 har jagah ek
  jaise, gross math hisaab sahi.
- **Feature status**: CREATOR-GUIDE ke button daave (नया गेम,
  नाम बदलो, मिटाओ se entity, rule हटाओ, rule edit-in-place
  button nahi hai) code se mel khate hain; koi purana galat
  "button nahi hai" daava current docs mein nahi mila.
- **UNTESTED sach** barkaraar hai: real phone, screen reader,
  speaker, QR scan/print, install prompt — kahin proven nahi
  likha.
- Pilot status (Wave A/B, replies awaited, gate 0/10) 2026-12-28
  ke record se mel khata hai; follow-up 2027-01-04 se pehle koi
  naya sach nahi hai jo yahan likhna banta ho.

## Coordinator ke liye flags (is task ne nahi badle)

Wave 45 integration mein board bump (board 287, Waves 1–45,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 282/100,000, Wave 1-44
- `docs/BOARD.md:16` — Ledger 282/100,000, Wave 1-44
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 282/100,000,
  Waves 1–44
- `index.html:76-77` — Ledger 282/100,000 (comment + board
  line), Wave 1-44
- `pilot-pack.html:183,274` — Ledger 282/100,000 (do board
  lines)
- `CHANGELOG.md:12` — Ledger 282/100,000 (coordinator-owned)
- Board-line wale docs (sirf 282/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`, `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`
  (line 86), `CURRENT_TESTS` (line 87), `CURRENT_WAVE`
  (line 88) constants + header comment current-sach line
  (line 62; guard bandhta hai, bhoolne par fail) + test-naam
  pins (line 225 par 282, line 238 par 2488 aur usi test ke
  andar `assert.equal(CURRENT_TESTS, 2488)`); `STALE_LEDGER`
  mein 282 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc aur
  `docs/COUNT-RANGE-WAVE44.md` ki allowlist wahan pehle se
  jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur `docs/board-weekly-history.csv`
  ki 2026-12-29 wali 282 row — naya snapshot coordinator ke
  board update se aayega, purani row historical hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 45 src badlaav sweep ke baad bhi jaari ho sakta hai) —
  PERF/LOAD/RELEASE/README attribution Wave 45 re-naap par
  hai; size badla ho to attribution aage badha kar SIZE_PINS
  saath badlo. Tab tak size disk-naap guard fail hoga — wahi
  signal hai, pin chupke se mat ghatao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se bahar
  rakhe gaye hain (is task ne nahi chhue).
