# Docs Stale Sweep — Wave 47, Task 300

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 292/100,000,
> Waves 1–46, tests pin 2597 — Wave 47 integration par coordinator
> board 297 karega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240/250/260/270/280/290 wali sweep ke
baad ki gyarahvi sweep hai. Poora repo docs/README/html jaancha
gaya: ledger/test-count/wave-range daave, size daave disk-naap se
(shell initial/total/gzip, boot, demo export), templates 6,
entity types 11, users 0 / revenue ₹0, aur "button nahi hai"
jaise feature-status daave. Historical numbers (retrospectives,
wave-dated audits/plans, LEDGER/CHANGELOG wave entries, snapshot
seed-row notes) **nahi chhue gaye** — us samay ke numbers un
jagah sahi hain. Wave-dated docs mein sirf supersede note jude
hain, purana record waisa hi hai.

Guard: naya `test/docs-stale-wave47.test.mjs` (8 test, Task 300)
aur `test/docs-numbers-sweep.test.mjs` mein is doc ki allowlist
(taaki coordinator ke board bump par ye record stale na lage).
Board numbers, `docs/BOARD.md`, `docs/LEDGER.md`, `README.md`,
`CHANGELOG.md`, `index.html`, `sw.js` is task mein nahi chhue
gaye; kuch push nahi hua, commit nahi hua, push-staging nahi
chhua. Naye guard tests judne se suite count tests pin 2597 se
badhega — integration par coordinator asal count dobara gin kar
pin update kare, yahan koi naya count daava nahi hai. Naye guard
mein koi ledger/test pin nahi hai; woh constants se bandhe daave
`test/docs-numbers-sweep.test.mjs` mein hi hain.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `test/docs-numbers-sweep.test.mjs` header comment | "docs ke 287/Waves 1–46 daave" aur "2488 ka pin" | Constants 292/2597 hain; coordinator board bump par constants badle, header ki do line reh gayin (guard sirf beech wali ledger line bandhta tha) | Dono line 292/2597 sach ki; naya guard header ke saare number constants se bandhta hai |
| `docs/SIGNBOARD-CLAMP-WAVE45.md` | Clamp fix poora kinara jaisa | Stored kinare (import/share 280 cap, lone surrogate, non-string, generic 1000-kat) Wave 46 Task 291 mein fix (`docs/SIGNBOARD-STORED-WAVE46.md`) | Upar Wave 47 sweep note; purana record nahi chhua, real phone UNTESTED barkaraar |
| `docs/SELECT-SYNC-WAVE45.md` | adoptGame play-mode fix hi poora kinara | Share-link hashchange + load ke baad atke stale hisse Wave 46 Task 292 mein fix (`docs/PLAY-MODE-LOAD-WAVE46.md`) | Upar supersede note; screen-reader UNTESTED barkaraar |
| `docs/PRINT-TOKENIZER-WAVE45.md` | "Noscript ke andar ka style/link guard inert maanta hai" | Wave 46 Task 293 mein noscript leak-only jaancha jaata hai (`docs/PRINT-SCRIPT-ESCAPE-WAVE46.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/RANGE-SEEMA-WAVE45.md` | HUD timer jaancha, "chhua nahi" | Wave 46 Task 294 mein sim dt hang + HUD NaN kinare fix (`docs/NAN-SEEMA-WAVE46.md`) | Upar supersede note; real phone UNTESTED barkaraar |
| `docs/PRINT-META-WAVE44.md` | Meta tokenizer model current jaisa | Style/link tokenizer Wave 45 Task 288, script-escape/noscript Wave 46 Task 293 | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/COUNT-RANGE-WAVE44.md` | Range jaanch poori jaisi | NaN seema kinare Wave 45 Task 289 + Wave 46 Task 294 mein fix | Upar supersede note; board uddharan historical barkaraar |
| `docs/SHARE-COMPRESSION.md` table Total label | "all six templates" | Yog 13,747/7,280 demo samet hai (templates akela yog chhota hai) — label galat tha, number sahi the | Label "all six templates + demo"; guard ab row/percent/total hisaab asal encode naap se bandhta hai |

Iske alawa koi current size/template/feature daava stale nahi
mila — neeche "Current mile" mein saboot hai.

## Guard ke chhed jo band hue

- **Guard header ke baaki number**: beech wali ledger line
  bandhi thi, header ki pehli/aakhri line aur test-naam pin
  nahi — 287/2488 wahi fisle the. Ab saare header number
  CURRENT_LEDGER/CURRENT_TESTS/CURRENT_WAVE constants se
  bandhe hain (value pin nahi, constants padh kar milaan).
- **LOAD budget column**: measured column bandha tha, budget
  cap (650/216 KiB, 40 requests, 8 edges) nahi. Ab
  `LOAD_TIME_BUDGETS` constants se bandhe hain; prose shell
  cap (700/245/920) aur LOAD lazy list bhi (PERF lazy list
  pehle se bandhi thi, LOAD wali nahi).
- **PERF export/share cap**: 160 KiB gate, 2.00 MiB product
  cap, share warn 8,000 aur QR 2,331 doc mein string the,
  constants se bandhe nahi the. Ab `EXPORT_BUDGET_BYTES`,
  `BUDGETS.export`, `SHARE_URL_CAP`, `SHARE_QR_LIMIT_BYTES`
  se bandhe hain (RELEASE/README gate samet).
- **Share-link lambai**: PERF "784 / 849–1,482" mein sirf
  range string-pin tha, demo 784 aur SHARE table ke
  row/percent/total hisaab bandhe nahi the. Ab asal
  `encodeShareLink` naap se demo + har template row, percent
  aur total yog bandha hai.
- **README $19 gross math**: ₹999/₹499 hisaab bandha tha,
  "~16 bundles ≈ $300" nahi. Ab hisaab bandha hai.
- **PERF sim-tick duplicate**: 0.009 ms/tick teen jagah tha,
  ek badle to baaki stale rehte. Timing pin nahi ho sakti,
  par teeno duplicate ek hi number bolna ab bandha hai.
- **Supersede note pin**: Wave 44/45 ke chhah docs par
  Wave 47 sweep note pin hai — note hate to guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, header number purana karna, LOAD
  budget cap badalna, PERF share warn badalna, SHARE table
  percent badalna) — har baar sambandhit naya guard test
  fail hua, phir restore par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 292 / Waves 1–46 / tests pin 2597** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila. `docs/board-history.csv`
  aur `docs/board-weekly-history.csv` dono 2026-12-29 par 292
  hain.
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता) README,
  guide, itch draft, gallery, video script, html — sab mel
  khata hai.
- **Size daave disk se dobara naape** (sweep shuru par Wave 46
  integration re-naap sach tha; sweep ke dauraan parallel
  Wave 47 kaam ne `src/` badal diya — app.js/export badhe hain,
  isliye size disk-naap guard ab fail hoga, wahi integration
  re-naap ka signal hai; neeche wale number Wave 46 naap ke
  hain, coordinator integration par dobara naape):
  shell initial 611.4 KiB / gzip-sum 201.0 KiB / total
  863.6 KiB (headroom 56.4), boot 589,989 B (576.2 KiB) /
  gzip 185,982 B (181.6 KiB) / 38 requests / 33 modules /
  7 edges, demo export 101.6 KiB, sabse bada template
  pahadi-rasta 103.6 KiB, per-module app.js 82,253 B /
  rules.js 43,382 B / sim.js 32,118 B / share.js 31,505 B,
  share range 784 demo / 849–1,482 templates, OFFLINE लगभग
  102 KiB aur 1 MB se kam, RELEASE headroom ~56 KiB.
  Integration par coordinator size numbers ek baar phir naape
  agar parallel Wave 47 kaam ne `src/` badla ho — guard test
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

Wave 47 integration mein board bump (board 297, Waves 1–47,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 292/100,000, Wave 1-46
- `docs/BOARD.md:16` — Ledger 292/100,000, Wave 1-46
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 292/100,000,
  Waves 1–46
- `index.html:69-70` — Ledger 292/100,000 (comment + board
  line), Wave 1-46
- `pilot-pack.html:183,274` — Ledger 292/100,000 (do board
  lines)
- `CHANGELOG.md:12` — Ledger 292/100,000 (coordinator-owned)
- Board-line wale docs (sirf 292/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`, `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  ki teeno current-sach line (guard ab teeno bandhta hai,
  bhoolne par fail) + test-naam pins (292 aur 2597 wale,
  `assert.equal(CURRENT_TESTS, 2597)` samet); `STALE_LEDGER`
  mein 292 jodo; naye guard tests ke baad asal suite count
  dobara ginna hoga. Is sweep doc ki allowlist wahan pehle se
  jod di hai, bump par use hatana nahi hai.
- `docs/board-history.csv` aur `docs/board-weekly-history.csv`
  ki 2026-12-29 wali 292 row — naya snapshot coordinator ke
  board update se aayega, purani row historical hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 47 src badlaav sweep ke baad bhi jaari ho sakta hai) —
  PERF/LOAD/RELEASE/README attribution Wave 46 re-naap par
  hai; size badla ho to attribution aage badha kar SIZE_PINS
  saath badlo. Tab tak size disk-naap guard fail hoga — wahi
  signal hai, pin chupke se mat ghatao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se bahar
  rakhe gaye hain (is task ne nahi chhue).
