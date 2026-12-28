# Docs Stale Sweep — Wave 39, Task 260

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 252/100,000,
> Waves 1–38, tests pin 2154 — Wave 39 integration par coordinator
> board 257 karega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240/250 wali sweep ke baad ki saatvi sweep
hai. Poora repo docs/README/html jaancha gaya: ledger/test-count/
wave-range daave, size daave disk-naap se, templates 6, users 0 /
revenue ₹0, aur "button nahi hai" jaise feature-status daave.
Historical numbers (retrospectives, wave-dated audits/plans,
LEDGER/CHANGELOG wave entries, snapshot seed-row notes) **nahi
chhue gaye** — us samay ke numbers un jagah sahi hain. Wave-dated
docs mein sirf supersede note jude hain, purana record waisa hi hai.

Guard: `test/docs-numbers-sweep.test.mjs` sakht (7 naye test,
Task 260). Board numbers, `docs/LEDGER.md`, `CHANGELOG.md` aur
`sw.js` is task mein nahi chhue gaye; kuch push nahi hua, commit
nahi hua, push-staging nahi chhua. Naye guard tests judne se suite
count tests pin 2154 se badhega — integration par coordinator asal
count dobara gin kar pin update kare, yahan koi naya count daava
nahi hai.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/PERF-GATE.md` header | "Re-measured … (Wave 37 Task 250 docs stale sweep re-naap …)" | Table ke numbers Wave 38 integration re-naap ke the; sweep ke dauraan parallel Wave 39 src badlaav se woh bhi stale ho gaye (shell 613.7 → 615.2 KiB) | Header + table Wave 39 Task 260 re-naap, saare size numbers disk se dobara naape (neeche); Wave 37 attribution itihaas ke roop mein rakha |
| `docs/LOAD-TIME-BUDGET.md` header | "Measured … (Wave 37 Task 250 docs stale sweep re-naap …)" | Boot numbers Wave 38 integration re-naap ke the; sweep ke dauraan parallel src badlaav ke baad dobara naap 592,586 B / 190,351 B / 38 requests | Header Wave 39 Task 260 re-naap, table numbers dobara naape |
| `README.md` export line | "Wave 37 re-measure" (99.8 KiB demo) | 99.8 KiB Wave 38 integration re-naap hai, Wave 39 dobara naap par bhi 99.8 KiB (Wave 37 naap 99.7 KiB tha) | Wave 39 re-measure |
| `docs/DOOR-GHOST-WAVE37.md` | `openDoor` ghost fix poora bataya gaya tha | Ek kinara bacha tha: pehle se ghusa stale opened id dangling `openDoor` saaf nahi karta tha; Wave 38 Task 251 mein fix (`docs/DOOR-RESURRECT-WAVE38.md`) | Upar supersede note; purana record nahi chhua |
| `docs/PRINT-GUARD-CSS-WAVE37.md` | Cascade winner model (`!important`, phir order) current jaisa | Wave 38 Task 253 mein certainty model aaya — shart wala print override shield nahi (`docs/PRINT-CASCADE-WAVE38.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/OPEN-CARD-LANGUAGE-WAVE37.md` | Khula card bhasha kinare jaanche gaye (re-render) | `lang` attribute jaancha hi nahi tha; Wave 38 Task 252 mein paanch lang bug mile/fix hue (`docs/CARD-LANG-ATTRIBUTE-WAVE38.md`) | Upar supersede note; real screen-reader UNTESTED barkaraar |
| `test/docs-numbers-sweep.test.mjs` header comment | "2031 ka pin", 212 wala purana wave-range daava | Current pin 2154 hai, board 252 hai, wave-range 1–38 hai | Comment sach kiya (guard file ke andar ka stale daava) |

## Guard ke chhed jo band hue

- **Size attribution**: header ka wave naam table ke naap se
  bandha nahi tha (Wave 37 header + Wave 38 numbers chupke se
  saath reh gaye). Ab PERF/LOAD header ka pehla Wave table ke
  sabse naye re-naap wave ke barabar hona chahiye, aur README ka
  "Wave N re-measure" bhi wahi — size dobara naapo to header
  saath badalna padega, header akele badlo to bhi fail.
- **Per-module size**: PERF ki rules/share/strings KiB list aur
  LOAD ki app/rules/share byte list disk se bandhi nahi thi
  (app/sim KiB wave35 guard mein the). Ab saari disk-naap se
  bandhi hain.
- **Template ginati positive daava**: sirf purana teen-template
  daava mana tha; "chhah template" / "six templates" / "6
  validator-passed templates" asal `TEMPLATES` ginati se bandha
  nahi tha. Saatva template judta to docs chupke se chhah bolte
  rehte. Ab current docs ke ye daave ginati se bandhe hain
  (sample-pack ke "2 template" subset daave bahar hain).
- **Entity-type ginati**: README ka "11 entity types" daava
  `ENTITY_TYPES` se bandha nahi tha. Ab bandha hai (error-code
  ginati wave35 guard mein pehle se bandhi thi).
- **"tests pin N" form**: sweep docs yahi form istemaal karte
  hain aur ye guard se bahar tha. Ab current docs mein ye form
  bhi current pin se bandha hai; purane sweep docs allowlist
  mein hain (unke pin unke samay ke sach hain).
- **Supersede note pin**: Wave 37 ke teen docs par Wave 39
  sweep note pin hai — note hate to guard fail.
- **Is sweep doc ki allowlist**: ye doc ledger 252 / Waves 1–38 /
  tests pin 2154 bolta hai; teeno allowlist mein hain taaki
  coordinator ke board bump (257) par ye record stale na lage
  aur guard bina wajah na toote.
- **Mutation proof**: saat stale mutation (header attribution
  Wave 37, "7 validator-passed templates", "Saat template",
  "12 entity types", rules.js 99.9 KiB, purana tests-pin form,
  supersede note hatana) ek-ek karke daale gaye — har baar sambandhit
  naya guard test fail hua, phir restore par 26/26 pass
  (docs-numbers + wave35 + wave37 guard teeno milakar).

## Current mile, nahi badle

- **Ledger 252 / Waves 1–38 / tests pin 2154** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila.
- **Templates 6** (बारिश वाली गली, स्कूल की छत, हवेली से भागो,
  मेले की रात, बाज़ार सिक्का-दौड़, पहाड़ी रास्ता) README, guide,
  itch draft, gallery, video script, html — sab mel khata hai;
  sample-pack counts (9 tiles / 10 sprites / 11 awaazein /
  2 template) aur itch screenshot byte sizes disk se sahi mile.
- **Size daave disk se dobara naape** (sweep ke dauraan parallel
  Wave 39 kaam `src/` badal raha tha — shell 613.7 → 615.2 KiB
  sweep ke beech mein hi badla, isliye Wave 38 numbers bhi stale
  ho gaye the): shell 615.2 / gzip 205.8 / total 868.7 KiB
  (headroom 51.3), demo export 99.8 KiB, sabse bada template
  101.9 KiB, boot 592,586 B (578.7 KiB) / gzip 190,351 B
  (185.9 KiB) / 38 requests, per-module app.js 75.1 /
  rules.js 42.3 / share.js 30.8 / sim.js 32.8 / strings.js
  27.2 KiB, share range 784 demo / 849–1,482 templates, OFFLINE
  लगभग 100 KiB, RELEASE headroom ~58 KiB. Integration par
  coordinator size numbers ek baar phir naape — guard test fail
  hona hi uska signal hai.
- **Baaki ginati daave sahi mile**: entity types 11, error codes
  66 teen bhasha mein, lazy modules 11, tour 6 kadam, signboard
  120 akshar cap, contrast ratios (body 14.92, button 15.75,
  selected 11.59, primary 5.35, touch 13.20, card 14.28) palette
  naap se mel khate hain.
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

- `docs/board-history.csv` mein ab 2026-12-29 ki row hai
  (ledger 252) — sahi hai. `docs/board-weekly-history.csv` ki
  W53 row ab bhi 162 par hai (2026-12-28) — board 252 se peeche.
  Ye haath se nahi badalna hai (numbers sirf verified board se
  tool likhta hai); weekly snapshot tool chalana coordinator ka
  kaam hai.
- Wave 39 integration mein board bump (ledger 252 → 257, wave,
  tests jo bhi final ho) par ye jagah saath badalni hain:
  - `README.md:24` — Ledger 252/100,000, Wave 1-38
  - `docs/BOARD.md:16` — Ledger 252/100,000, Wave 1-38
  - `docs/RELEASE-CHECKLIST.md:17-18` — ledger 252/100,000, Waves 1–38
  - `index.html:76-77` — Ledger 252/100,000 (comment + board line), Wave 1-38
  - `pilot-pack.html:183,274` — Ledger 252/100,000 (do board lines)
  - Board-line wale docs (sirf 252/100,000): `docs/CREATOR-GUIDE.md:6`,
    `docs/TUTOR-CHECKLIST.md:6`, `docs/PILOT-SCORECARD.md:6`,
    `docs/FOLLOW-UP-TIMING-PLAN.md:6`, `docs/GODOT-SHOWCASE-DRAFT.md:11`,
    `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
    `docs/PILOT-REPLY-PLAYBOOK.md:6`, `docs/RESERVE-OUTREACH-PACK.md:8`,
    `docs/PERF-GATE.md:5`
  - `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
    `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment +
    test-naam pins (252 / 2154); `STALE_LEDGER` mein 252 jodo;
    naye guard tests ke baad asal suite count dobara ginna hoga.
  - `docs/LEDGER.md` aur `CHANGELOG.md` coordinator-owned hain,
    is list se bahar rakhe gaye hain (is task ne nahi chhue).
