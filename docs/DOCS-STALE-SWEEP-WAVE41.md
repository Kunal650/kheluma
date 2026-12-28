# Docs Stale Sweep — Wave 41, Task 270

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 262/100,000,
> Waves 1–40, tests pin 2269 — Wave 41 integration par coordinator
> board 267 karega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240/250/260 wali sweep ke baad ki aathvi
sweep hai. Poora repo docs/README/html jaancha gaya: ledger/
test-count/wave-range daave, size daave disk-naap se, templates 6,
users 0 / revenue ₹0, aur "button nahi hai" jaise feature-status
daave. Historical numbers (retrospectives, wave-dated audits/plans,
LEDGER/CHANGELOG wave entries, snapshot seed-row notes) **nahi
chhue gaye** — us samay ke numbers un jagah sahi hain. Wave-dated
docs mein sirf supersede note jude hain, purana record waisa hi hai.

Guard: `test/docs-numbers-sweep.test.mjs` sakht (4 naye test,
Task 270). Board numbers, `docs/LEDGER.md`, `CHANGELOG.md`,
`docs/PROJECT.md`, `docs/IDEA-LOCK.md` aur `sw.js` is task mein
nahi chhue gaye; kuch push nahi hua, commit nahi hua, push-staging
nahi chhua. Naye guard tests judne se suite count tests pin 2269
se badhega — integration par coordinator asal count dobara gin kar
pin update kare, yahan koi naya count daava nahi hai.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/RELEASE-CHECKLIST.md` export line | "Wave 39 naap: sabse bada 101.9 KiB" | 101.9 KiB Wave 40 integration re-naap tha; sweep ke dauraan parallel Wave 41 src badlaav ke baad dobara naap 102.0 KiB | Wave 41 naap attribution (neeche size re-naap ke saath); guard ab RELEASE attribution bhi bandhta hai |
| `docs/PERF-GATE.md` + `docs/LOAD-TIME-BUDGET.md` + `README.md` size daave | Wave 40 re-naap (shell 614.9 / total 868.7 KiB, boot 592,184 B) | Sweep ke dauraan parallel Wave 41 kaam `src/` badal raha tha — shell/boot numbers stale ho gaye | Header + table Wave 41 Task 270 re-naap, saare size numbers disk se dobara naape (neeche); Wave 40 attribution itihaas ke roop mein rakha |
| `docs/COUNT-FORM-WAVE39.md` | Exporter `source(s)`/`import(s)` "sankhya dikhti hi nahi, isliye chhoda" | Wave 40 Task 264 mein asal count roop fix (`docs/COUNT-FORM-WAVE40.md`) | Upar supersede note; purana record nahi chhua |
| `docs/DOOR-ID-REUSE-WAVE39.md` | Editor-mint lambi id ka kaam poora bataya gaya tha | 65–128 char id rule target ban nahi sakti thi (64-char pattern); Wave 40 Task 261 mein fix (`docs/ENTITY-ID-HUGE-WAVE40.md`) | Upar supersede note |
| `docs/LANG-ATTRIBUTE-PAGES-WAVE39.md` | Sab pages lang guard poora bataya gaya tha | Wave 40 Task 262 mutation jaanch mein saat chhed + do asal bug mile/fix hue (`docs/LANG-GUARD-NEW-PAGE-WAVE40.md`) | Upar supersede note; real screen-reader UNTESTED barkaraar |
| `docs/PRINT-LAYER-WAVE39.md` | Print guard escape kinare jaanche gaye (naam ke escape) | Value/selector escape jaancha hi nahi tha; Wave 40 Task 263 mein band hue (`docs/PRINT-ESCAPED-WAVE40.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `test/docs-numbers-sweep.test.mjs` header comment | "252/Waves 1–38", "tests 2154/2154", "2154 ka pin", "Waves 1–38 ho sakta hai", SIZE_PINS par Wave 39/Wave 37 attribution | Current board 262 hai, Waves 1–40 hain, tests pin 2269 hai, size naap Wave 40/41 ka hai — coordinator constants badal gaya tha, comment reh gaya tha | Comment sach kiya (guard file ke andar ka stale daava); ab header comment constants se bandha hai |
| `test/docs-numbers-sweep.test.mjs` `STALE_LEDGER` | 252 par rukta tha, 257 gayab tha | Pichla board 257 hai (Wave 39 ant) | 257 joda; guard ab pichla board (CURRENT-5) hona pin karta hai |
| `test/docs-numbers-sweep.test.mjs` size stale list | Wave 39 naap 615.2 KiB stale list mein nahi tha | Wave 40 re-naap 614.9 KiB ke baad 615.2 purana hai | Stale list mein joda |

## Guard ke chhed jo band hue

- **RELEASE size attribution**: Task 260 ka attribution guard
  PERF/LOAD/README tak tha; RELEASE-CHECKLIST ka "Wave N naap"
  bahar tha aur Wave 39 par atka raha. Ab woh bhi table ke sabse
  naye re-naap wave se bandha hai.
- **Guard header comment**: file ka apna current-sach comment
  constants se bandha nahi tha — board bump par constants badle,
  comment purana reh gaya (252/2154). Ab comment ka
  ledger/wave/tests daava constants se mel khana chahiye, aur
  `STALE_LEDGER` mein pichla board hona hi chahiye (257 gayab tha).
- **Supersede note pin**: Wave 39 ke chaar docs par Wave 41 sweep
  note pin hai — note hate to guard fail.
- **Is sweep doc ki allowlist**: ye doc ledger 262 / Waves 1–40 /
  tests pin 2269 bolta hai; teeno allowlist mein hain taaki
  coordinator ke board bump par ye record stale na lage aur guard
  bina wajah na toote. Parallel Wave 41 docs
  (`docs/COUNT-FORM-CLI-WAVE41.md`,
  `docs/RULE-ENTITY-REF-WAVE41.md`) ke sambandhit-batch subset
  count bhi allowlist mein hain — full-suite daava nahi hain.
- **Mutation proof**: chaar stale mutation (RELEASE attribution
  purana wave, supersede note hatana, header comment purana board,
  STALE_LEDGER se pichla board hatana) ek-ek karke daale gaye — har
  baar sambandhit naya guard test fail hua, phir restore par
  30/30 pass (docs-numbers + wave35 + wave37 guard teeno milakar).

## Current mile, nahi badle

- **Ledger 262 / Waves 1–40 / tests pin 2269** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila.
- **Templates 6** (बारिश वाली गली, स्कूल की छत, हवेली से भागो,
  मेले की रात, बाज़ार सिक्का-दौड़, पहाड़ी रास्ता) README, guide,
  itch draft, gallery, video script, html — sab mel khata hai;
  sample-pack counts (9 tiles / 10 sprites / 11 awaazein /
  2 template) manifest se aur itch screenshot byte
  sizes/dimensions disk se sahi mile.
- **Size daave disk se dobara naape** (sweep ke dauraan parallel
  Wave 41 kaam `src/` badal raha tha, isliye Wave 40 numbers stale
  ho gaye the): shell 616.8 / gzip 206.3 / total 870.6 KiB
  (headroom 49.4), demo export 100.0 KiB, sabse bada template
  102.0 KiB, boot 594,112 B (580.2 KiB) / gzip 190,887 B
  (186.4 KiB) / 38 requests, per-module app.js 74.9 /
  rules.js 42.9 / share.js 30.8 / sim.js 32.8 / strings.js
  27.3 KiB, share range 784 demo / 849–1,482 templates, OFFLINE
  लगभग 100 KiB, RELEASE headroom ~58 KiB. Integration par coordinator size
  numbers ek baar phir naape — guard test fail hona hi uska
  signal hai. Dhyaan: total shell headroom 50 KiB pin ke paas/
  neeche ja sakta hai parallel growth se — cap nahi badhana hai,
  comment condense/shrink coordinator ka kaam hai.
- **Baaki ginati daave sahi mile**: entity types 11, error codes
  66 teen bhasha mein, lazy modules 11, tour 6 kadam, signboard
  120 akshar cap, entity cap 2000, rule cap 100, pages 13,
  contrast ratios (body 14.92, button 15.75, selected 11.59,
  primary 5.35, touch 13.20, card 14.28) palette naap se mel
  khate hain, prices ₹199–499 / bundle ₹999 har jagah ek jaise.
- **Feature status**: CREATOR-GUIDE ke button daave (नया गेम,
  नाम बदलो, मिटाओ se entity, rule हटाओ, edit-in-place seema)
  code se mel khate hain; koi "button nahi hai" wala purana
  galat daava current docs mein nahi mila.
- **UNTESTED sach** barkaraar hai: real phone, screen reader,
  speaker, QR scan/print, install prompt — kahin proven nahi likha.
- Pilot status (Wave A/B, replies awaited, gate 0/10) 2026-12-28
  ke record se mel khata hai; follow-up 2027-01-04 se pehle koi
  naya sach nahi hai jo yahan likhna banta ho.

## Coordinator ke liye flags (is task ne nahi badle)

- `docs/board-history.csv` mein 2026-12-29 ki row hai (262) —
  sahi hai. `docs/board-weekly-history.csv` ki W53 row ab bhi 162
  par hai (2026-12-28) — board 262 se peeche. Ye haath se nahi
  badalna hai (numbers sirf verified board se tool likhta hai);
  weekly snapshot tool chalana coordinator ka kaam hai.
- Wave 41 integration mein board bump (board 267, wave, tests jo
  bhi final ho) par ye jagah saath badalni hain:
  - `README.md:24` — Ledger 262/100,000, Wave 1-40
  - `docs/BOARD.md:16` — Ledger 262/100,000, Wave 1-40
  - `docs/RELEASE-CHECKLIST.md:17-18` — ledger 262/100,000, Waves 1–40
  - `index.html:76-77` — Ledger 262/100,000 (comment + board line), Wave 1-40
  - `pilot-pack.html:183,274` — Ledger 262/100,000 (do board lines)
  - Board-line wale docs (sirf 262/100,000): `docs/CREATOR-GUIDE.md:6`,
    `docs/TUTOR-CHECKLIST.md:6`, `docs/PILOT-SCORECARD.md:6`,
    `docs/FOLLOW-UP-TIMING-PLAN.md:6`, `docs/GODOT-SHOWCASE-DRAFT.md:11`,
    `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
    `docs/PILOT-REPLY-PLAYBOOK.md:6`, `docs/RESERVE-OUTREACH-PACK.md:8`,
    `docs/PERF-GATE.md:5`
  - `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
    `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment
    current-sach line (ab guard bandhta hai, bhoolne par fail) +
    test-naam pins (262 / 2269); `STALE_LEDGER` mein 262 jodo;
    naye guard tests ke baad asal suite count dobara ginna hoga.
  - Size numbers integration par ek baar phir naapo (parallel
    Wave 41 src badlaav sweep ke baad bhi jaari tha) — PERF/LOAD/
    README/RELEASE attribution Wave 41 re-naap par hai, numbers
    badle to chaaron saath badlo, guard fail signal hai.
  - `docs/LEDGER.md`, `CHANGELOG.md`, `docs/PROJECT.md` aur
    `docs/IDEA-LOCK.md` coordinator-owned hain, is list se bahar
    rakhe gaye hain (is task ne nahi chhue).
