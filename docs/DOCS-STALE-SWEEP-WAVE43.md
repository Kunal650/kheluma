# Docs Stale Sweep — Wave 43, Task 280

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 272/100,000,
> Waves 1–42, tests pin 2383 — Wave 43 integration par coordinator
> board 277 karega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240/250/260/270 wali sweep ke baad ki
nauvi sweep hai. Poora repo docs/README/html jaancha gaya:
ledger/test-count/wave-range daave, size daave disk-naap se,
templates 6, users 0 / revenue ₹0, aur "button nahi hai" jaise
feature-status daave. Historical numbers (retrospectives,
wave-dated audits/plans, LEDGER/CHANGELOG wave entries, snapshot
seed-row notes) **nahi chhue gaye** — us samay ke numbers un
jagah sahi hain. Wave-dated docs mein sirf supersede note jude
hain, purana record waisa hi hai.

Guard: naya `test/docs-stale-wave43.test.mjs` (9 test, Task 280)
aur `test/docs-numbers-sweep.test.mjs` mein is doc ki allowlist
(taaki coordinator ke board bump par ye record stale na lage).
Board numbers, `docs/BOARD.md`, `docs/LEDGER.md`, `README.md`,
`CHANGELOG.md`, `index.html`, `sw.js` is task mein nahi chhue
gaye; kuch push nahi hua, commit nahi hua, push-staging nahi
chhua. Naye guard tests judne se suite count tests pin 2383 se
badhega — integration par coordinator asal count dobara gin kar
pin update kare, yahan koi naya count daava nahi hai.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/LANG-ARIA-WAVE41.md` | Theme/music/size option Hinglish mein Devanagari/English label lete hain; user-text (game naam) apna lang nahi leta | Wave 42 Task 272 mein `labelHinglish` + script-lang fix (`docs/LANG-ARIA-WAVE42.md`) | Upar Wave 43 sweep note; purana record nahi chhua, screen-reader UNTESTED barkaraar |
| `docs/PRINT-ESCAPE-WAVE41.md` | Encoding guard poora bataya gaya tha (meta charset regex se padha jaata tha) | Meta prescan, utf-16 alias, anjaan `@charset` fallback aur kram ke chhed Wave 42 Task 273 mein band hue (`docs/PRINT-ENCODING-WAVE42.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/RULE-ENTITY-REF-WAVE41.md` | Picker-add dangling fix hi poora kinara bataya gaya tha | Preview dangling gira deta tha, adoptGame picker purana rehta tha, `validateRuleParams` do virodhi error deta tha — Wave 42 Task 271 mein fix (`docs/RULE-DANGLING-WAVE42.md`) | Upar supersede note; stored dangling valid wala faisla barkaraar |
| `docs/COUNT-FORM-CLI-WAVE41.md` | Sirf `tools/` CLI output jaancha gaya tha, seema wahi lagti thi | CLI ke alawa src/pilot/exporter/verify/snapshot kinare Wave 42 Task 274 mein jaanche gaye, remix error ekvachan fix samet (`docs/COUNT-FORM-WAVE42.md`) | Upar supersede note |

| `docs/PERF-GATE.md` + `docs/LOAD-TIME-BUDGET.md` size daave | Wave 42 re-naap (shell 615.1 / total 869.6 KiB, boot 592,303 B) | Sweep ke dauraan parallel Wave 43 kaam `src/` badal raha tha (app/rules/strings bade) — shell/boot numbers stale ho gaye | Wave 43 Task 280 re-naap, saare size numbers disk se dobara naape (neeche); Wave 42 attribution itihaas ke roop mein rakha. `README.md` ke wahi number is task ke area se bahar hain — coordinator flag neeche hai |
| `docs/RELEASE-CHECKLIST.md` export line | "Wave 42 naap: sabse bada 102.1 KiB" | Number wahi hai, par naap ab Wave 43 sweep ka hai | Wave 43 naap attribution; guard ab bhi RELEASE attribution bandhta hai |

Iske alawa koi current template/feature daava stale nahi mila —
neeche "Current mile" mein saboot hai.

## Guard ke chhed jo band hue

- **PERF prose duplicate size**: table ke number disk se bandhe
  the, par prose mein dohraaye initial/total/gzip number
  table se alag ho sakte the —
  Task 250 wala largest-duplicate bug isi tarah ka tha. Ab
  prose duplicate table se bandhe hain.
- **Headroom hisaab**: PERF headroom (920 − total),
  RELEASE headroom ~58 KiB (160 − 102.1) aur OFFLINE लगभग
  100 KiB (demo 100.1) sirf string-pin the; size badle aur
  hisaab purana rahe to pakda nahi jaata tha. Ab ghataav
  jaancha jaata hai.
- **Contrast ratio**: PERF ke chhah ratio (body 14.92, button
  15.75, selected 11.59, primary 5.35, touch 13.20, card
  14.28) kisi docs guard se bandhe nahi the. Ab
  `checkContrast(UI_PALETTE_PAIRS)` ke asal naap se bandhe hain.
- **Template ginati ke bache roop**: Task 260 ka guard
  chhah/six/validator-passed roop 8 doc mein dekhta tha;
  Devanagari छह (`TEMPLATE-GALLERY`, `TEMPLATE-BALANCE-AUDIT`)
  aur numeric "6 templates" (`SHARE-QR-SCAN-SIM`) bahar the.
  Ab woh bhi `TEMPLATES` se bandhe hain, gallery ke pehle teen
  level-size (36×14 / 40×14 / 44×14) samet.
- **Screenshot byte/dimension**: ITCH draft ke paanch screenshot
  (2304x896 30,167 B samet) aur demo-thumbnail 1280×720 disk se
  bandhe nahi the. Ab PNG header + byte size se bandhe hain.
- **Chhote current daave**: WIN-SHARE module 5,310 B,
  CREATOR-GUIDE tour 6 kadam + signboard 120 akshar cap,
  LOAD-TIME 33 modules / 7 edges / import chain — sab ab
  disk/code/import-graph se bandhe hain.
- **Supersede note pin**: Wave 41 ke chaar docs par Wave 43
  sweep note pin hai — note hate to guard fail.
- **Mutation proof**: stale mutation ek-ek karke daale gaye
  (supersede note hatana, PERF prose duplicate badalna,
  contrast ratio badalna, screenshot byte badalna, tour kadam
  badalna) — har baar sambandhit naya guard test fail hua,
  phir restore par saare pass (neeche test count).

## Current mile, nahi badle

- **Ledger 272 / Waves 1–42 / tests pin 2383** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
  Board-number wale doc coordinator ke bump ke liye neeche
  ginaye hain — is task ne unhe nahi chhua.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila. `docs/board-history.csv`
  aur `docs/board-weekly-history.csv` dono 2026-12-29 par 272
  hain (Wave 41 sweep wala weekly-peeche flag ab nahi hai).
- **Templates 6** (बारिश वाली गली, हवेली से भागो, बाज़ार
  सिक्का-दौड़, स्कूल की छत, मेले की रात, पहाड़ी रास्ता) README,
  guide, itch draft, gallery, video script, html — sab mel
  khata hai; sample-pack counts (9 tiles / 10 sprites /
  11 awaazein / 2 template) manifest se aur itch screenshot
  byte sizes/dimensions disk se sahi mile.
- **Size daave disk se dobara naape** (sweep ke dauraan
  parallel Wave 43 kaam `src/` badal raha tha, isliye Wave 42
  numbers stale ho gaye the): shell 618.0 / gzip 206.1 / total
  872.6 KiB (headroom 47.4), demo export 100.1 KiB, sabse bada
  template 102.1 KiB, boot 595,340 B (581.4 KiB) / gzip
  190,668 B (186.2 KiB) / 38 requests / 33 modules / 7 edges,
  per-module app.js 77.1 / rules.js 42.7 / share.js 30.8 /
  sim.js 32.4 / strings.js 26.5 KiB, share range 784 demo /
  849–1,482
  templates, OFFLINE लगभग 100 KiB, RELEASE headroom ~58 KiB.
  Integration par coordinator size numbers ek baar phir naape
  agar parallel Wave 43 kaam ne `src/` badla ho — guard test
  fail hona hi uska signal hai. Cap nahi badhana hai.
- **Baaki ginati daave sahi mile**: entity types 11, error codes
  66 teen bhasha mein, lazy modules 11, tour 6 kadam, signboard
  120 akshar cap, entity cap 2000, rule cap 100, pages 13,
  contrast ratios palette naap se mel khate hain, prices
  ₹199–499 / bundle ₹999 har jagah ek jaise.
- **Feature status**: CREATOR-GUIDE ke button daave (नया गेम,
  नाम बदलो, मिटाओ se entity, rule हटाओ, edit-in-place seema)
  code se mel khate hain; koi "button nahi hai" wala purana
  galat daava current docs mein nahi mila. Wave 42 ke
  theme/music/size Hinglish label guide mein purani seema ke
  roop mein kahin nahi likhe the.
- **UNTESTED sach** barkaraar hai: real phone, screen reader,
  speaker, QR scan/print, install prompt — kahin proven nahi
  likha.
- Pilot status (Wave A/B, replies awaited, gate 0/10) 2026-12-28
  ke record se mel khata hai; follow-up 2027-01-04 se pehle koi
  naya sach nahi hai jo yahan likhna banta ho.

## Coordinator ke liye flags (is task ne nahi badle)

Wave 43 integration mein board bump (board 277, Waves 1–43,
tests jo bhi final ho) par ye jagah saath badalni hain:

- `README.md:24` — Ledger 272/100,000, Wave 1-42
- `docs/BOARD.md:16` — Ledger 272/100,000, Wave 1-42
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 272/100,000,
  Waves 1–42
- `index.html:76-77` — Ledger 272/100,000 (comment + board
  line), Wave 1-42
- `pilot-pack.html:183,274` — Ledger 272/100,000 (do board
  lines)
- Board-line wale docs (sirf 272/100,000):
  `docs/CREATOR-GUIDE.md:6`, `docs/TUTOR-CHECKLIST.md:6`,
  `docs/PILOT-SCORECARD.md:6`, `docs/FOLLOW-UP-TIMING-PLAN.md:6`,
  `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`,
  `docs/RESERVE-OUTREACH-PACK.md:8`, `docs/PERF-GATE.md:5`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
  current-sach line (guard bandhta hai, bhoolne par fail) +
  test-naam pins (272 / 2383); `STALE_LEDGER` mein 272 jodo;
  naye guard tests ke baad asal suite count dobara ginna hoga.
  Is sweep doc ki allowlist wahan pehle se jod di hai, bump par
  use hatana nahi hai.
- Size numbers integration par ek baar phir naapo (parallel
  Wave 43 src badlaav sweep ke baad bhi jaari tha) —
  PERF/LOAD/RELEASE attribution Wave 43 re-naap par hai.
  `README.md` is task ke area se bahar tha, isliye wahan ab bhi
  purana naap hai: coordinator `README.md:151-152` par
  "Wave 42 re-measure" → Wave 43, aur `README.md:175-176` par
  615.1 / 205.1 / 869.6 KiB → integration ke asal naap (sweep
  ke samay 618.0 / 206.1 / 872.6 KiB) badle, saath mein
  `test/docs-numbers-sweep.test.mjs` ke README SIZE_PINS.
  Tab tak size disk-naap + attribution guard README par fail
  hoga — wahi signal hai, pin chupke se mat ghatao.
- `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
  `docs/IDEA-LOCK.md` coordinator-owned hain, is list se bahar
  rakhe gaye hain (is task ne nahi chhue).
