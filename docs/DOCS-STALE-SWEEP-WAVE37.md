# Docs Stale Sweep — Wave 37, Task 250

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla (ledger 242/100,000,
> Waves 1–36, tests pin 2031 — Wave 37 integration par coordinator
> board aage badhayega, ye doc usse pehle ki haalat hai).

Ye Task 185/200/220/230/240 wali sweep ke baad ki chhathi sweep
hai. Poora repo docs/README/html jaancha gaya: ledger/test-count/
wave-range daave, size daave disk-naap se, templates 6, users 0 /
revenue ₹0, aur "button nahi hai" jaise feature-status daave.
Historical numbers (retrospectives, wave-dated audits/plans,
LEDGER/CHANGELOG wave entries, snapshot seed-row notes) **nahi
chhue gaye** — us samay ke numbers un jagah sahi hain. Wave-dated
docs mein sirf supersede note jude hain, purana record waisa hi hai.

Guard: `test/docs-stale-sweep-wave37.test.mjs` (naya, 5 tests) +
`test/docs-numbers-sweep.test.mjs` sakht (comma-form test-count,
bare-ledger form, PERF 99.8 stale pin). Board numbers,
`docs/LEDGER.md`, `CHANGELOG.md` aur `sw.js` is task mein nahi
chhue gaye; kuch push nahi hua. Naye guard tests judne se suite
count 2031 se badhega — integration par coordinator asal count
dobara gin kar pin update kare, yahan koi naya count daava nahi hai.

## Stale mile aur fix hue

| Jagah | Purana daava | Sach | Fix |
| --- | --- | --- | --- |
| `docs/PERF-GATE.md` largest-template row | 99.8 KiB (Wave 36 re-measure) | Usi doc ki demo row + `docs/RELEASE-CHECKLIST.md` + disk-naap: sabse bada **101.1 KiB** (sweep ke dauraan parallel Wave 37 src badlaav ke baad dobara naap par **101.8 KiB**) | 101.8 KiB (dobara naap); guard ab dono daavon ka mel pin karta hai (disk test sirf sahi number ki maujoodgi dekhta tha, galat duplicate nahi pakadta tha) |
| `docs/PERF-GATE.md` header | "Re-measured … (Wave 35 Task 240 docs stale sweep …)" | Table ke numbers Wave 36 re-measure ke the, phir parallel Wave 37 src badlaav se woh bhi stale ho gaye | Header Wave 37 Task 250 re-naap, saare size numbers disk se dobara naape (neeche) |
| `docs/LOAD-TIME-BUDGET.md` header + table | Wave 35 attribution, "Measured (2026-12-28)" | Boot numbers Wave 36 re-naap ke the, parallel src badlaav ke baad dobara naap 588,438 B / 188,518 B / 38 requests | Header Wave 37 Task 250 re-naap, table date 2026-12-29, numbers dobara naape |
| `README.md` export line | "Wave 34 re-measure" (99.1 KiB demo) | Demo export dobara naap par 99.7 KiB hai | Wave 37 re-measure, 99.7 KiB |
| `docs/HUD-LIVE-TEXT-WAVE35.md` seema | Khula card bhasha badalne par purani bhasha mein rehta hai, fix nahi hua | Wave 36 Task 241 mein fix (`docs/OPEN-CARD-LANGUAGE-WAVE36.md`) | Upar supersede note; purana record nahi chhua |
| `docs/DOOR-INDEX-WAVE35.md` seema | Same-length swap / in-place edit index ko nahi dikhta | Wave 36 Task 242 mein fix (`docs/DOOR-STACKED-WAVE36.md`) | Upar supersede note |
| `docs/PRINT-CONTRAST-GUARD-WAVE35.md` | Nayi page haath-se list mein judti hai (subfolder page guard se bahar thi) | Wave 36 Task 243 auto-discovery (`docs/PRINT-GUARD-NEW-PAGE-WAVE36.md`) | Upar supersede note; asal print UNTESTED barkaraar |
| `docs/WIN-SHARE-PROMPT.md` wiring step 1 | "`CACHE_VERSION` bump karo (abhi `v25` → `v26`)" | Prompt Wave 25 se wired hai, cache version aage badh chuka hai | "(us samay v25 → v26; ab wired hai … current `sw.js` dekho)" |

## Guard ke chhed jo band hue

- **Comma-form test-count**: comma-form wala test-count daava (jaise 1,972 ke baad tests shabd) `\d{4}`
  pattern se fisal jaata tha. Ab docs + html dono mein comma form
  bhi current pin (2031) se bandha hai.
- **Bare-ledger form**: "ledger 237" (bina `/100,000`) guard se
  bahar tha. Ab current docs mein bare form bhi current ledger se
  bandha hai; snapshot seed-row note (ledger 152, pehli asal row)
  aur historical allowlist wali files bahar hain.
- **Duplicate size daava**: PERF-GATE mein sahi number ke saath
  galat duplicate reh sakta tha. Ab largest row = demo row ka
  sabse-bada number = RELEASE-CHECKLIST ka number, teeno pin.
- **Size header attribution**: PERF/LOAD header ka wave naam pin
  hai — agli wave size dobara naape to header saath badalna padega.
- **Html teen-template**: Wave 35 guard sirf current md docs
  dekhta tha; ab root html bhi jaancha jaata hai.

## Current mile, nahi badle

- **Ledger 242 / Waves 1–36 / tests pin 2031** har current
  doc/html mein sahi; aage ka koi board daava nahi mila.
- **Users 0 / revenue ₹0 / cost ₹0 / pilot gate 0/10** har jagah
  sahi; koi nonzero daava nahi mila.
- **Templates 6** (बारिश वाली गली, स्कूल की छत, हवेली से भागो,
  मेले की रात, बाज़ार सिक्का-दौड़, पहाड़ी रास्ता) README, guide,
  itch draft, gallery, video script, html — sab mel khata hai;
  sample-pack counts (9 tiles / 10 sprites / 11 awaazein /
  2 template) aur itch screenshot byte sizes/dimensions disk se
  sahi mile.
- **Size daave disk se dobara naape** (sweep ke dauraan parallel
  Wave 37 kaam `src/` badal raha tha — shell 608.3 → 611.0 KiB
  sweep ke beech mein hi badla, isliye Wave 36 numbers bhi stale
  ho gaye the): shell 611.0 / gzip 203.9 / total 864.2 KiB
  (headroom 55.8), demo export 99.7 KiB, sabse bada template
  101.8 KiB, boot 588,438 B (574.6 KiB) / gzip 188,518 B
  (184.1 KiB) / 38 requests, per-module app.js 74.8 / rules.js
  40.6 / share.js 30.8 / sim.js 32.8 / strings.js 27.2 KiB,
  share range 849–1,482, OFFLINE लगभग 100 KiB, RELEASE headroom
  ~58 KiB. Integration par coordinator size numbers ek baar phir
  naape — guard test fail hona hi uska signal hai.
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

- `docs/board-history.csv` mein sirf 2026-12-28 ki row hai
  (ledger 152) aur `docs/board-weekly-history.csv` ki W53 row
  162 par hai — board 242 se peeche. Ye haath se nahi badalna
  hai (numbers sirf verified board se tool likhta hai); snapshot
  tool chalana coordinator ka kaam hai.
- Wave 37 integration mein board bump (ledger/wave/tests jo bhi
  final ho) par ye jagah saath badalni hain:
  - `README.md:24` — Ledger 242/100,000, Wave 1-36
  - `docs/BOARD.md:16` — Ledger 242/100,000, Wave 1-36
  - `docs/RELEASE-CHECKLIST.md:17-18` — ledger 242/100,000, Waves 1–36
  - `index.html:76-77` — Ledger 242/100,000 (comment + board line), Wave 1-36
  - `pilot-pack.html:176,267` — Ledger 242/100,000 (do board lines)
  - Board-line wale docs (sirf 242/100,000): `docs/CREATOR-GUIDE.md:6`,
    `docs/TUTOR-CHECKLIST.md:6`, `docs/PILOT-SCORECARD.md:6`,
    `docs/FOLLOW-UP-TIMING-PLAN.md:6`, `docs/GODOT-SHOWCASE-DRAFT.md:11`,
    `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
    `docs/PILOT-REPLY-PLAYBOOK.md:6`, `docs/RESERVE-OUTREACH-PACK.md:8`,
    `docs/PERF-GATE.md:5`
  - `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
    `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment +
    test-naam pins (242 / 2031); naye guard tests ke baad asal
    suite count dobara ginna hoga.
  - `docs/LEDGER.md` aur `CHANGELOG.md` coordinator-owned hain,
    is list se bahar rakhe gaye hain (is task ne nahi chhue).
