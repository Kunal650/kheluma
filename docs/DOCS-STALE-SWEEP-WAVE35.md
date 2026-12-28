# Docs Stale Sweep — Wave 35, Task 240

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ
>
> Board sach wahi hai jo `docs/BOARD.md` par hai: **users 0,
> revenue ₹0, cost ₹0, pilot gate 0/10, real phone UNTESTED.**
> Is sweep ne koi board number nahi badla.

Ye Task 185/200/220/230 wali docs-numbers sweep ke baad ki paanchvi
sweep hai. Is baar ledger/test-count ke **alawa** wale current daave
jaanche gaye: size numbers, feature status ("abhi nahi hai" wale
daave), UNTESTED sach, aur users/revenue 0/₹0. Historical numbers
(retrospectives, wave-dated audits/plans, NOVICE-AUDIT ke snapshot
sections, LEDGER/CHANGELOG wave entries) **nahi chhue gaye** — us
samay ke numbers un jagah sahi hain.

Guard: `test/docs-stale-sweep-wave35.test.mjs` (naya) +
`test/docs-numbers-sweep.test.mjs` ke size pins update. Board
numbers, `docs/LEDGER.md`, `CHANGELOG.md` aur `sw.js` is task mein
nahi chhue gaye; kuch push nahi hua.

## Stale mile aur fix hue

### Feature status (sabse bada stale: CREATOR-GUIDE)

`docs/CREATOR-GUIDE.md` Wave 7–8 ke features se pehle ki haalat
bata raha tha, jabki code mein sab hai:

| Purana daava | Sach (code) | Fix |
| --- | --- | --- |
| Teen template | 6 template (`src/templates.js`: बारिश वाली गली, स्कूल की छत, हवेली से भागो, मेले की रात, बाज़ार सिक्का-दौड़, पहाड़ी रास्ता) | Chhah, naam + difficulty ke saath |
| Naya khaali game / naam badalne ka button nahi | `index.html` mein ➕ नया गेम + ✏️ नाम बदलो wired | Dono button samjhaye |
| चीज़ hatane ka touch button nahi, मिटाओ sirf tile | `src/erase-entity.js`: मिटाओ tap pehle entity hatata hai, aakhri start/goal protected | Naya raasta + seema likhi |
| Rule hatane/badlane ka button nahi | Har rule par हटाओ (confirm ke saath); edit-in-place ab bhi nahi | Hatana likha, edit seema sach rakhi |
| Touch button page ke sabse neeche, scroll karo | `#touch` canvas ke seedha neeche, play mein sticky-bottom | Ek-screen layout likha, real-phone UNTESTED caveat rakha |
| Kuch button Hindi mein hi rehte hain | Poori UI bhasha badalti hai (tool/layer/palette/rules/feedback/help) | Seema hatayi |
| Entity list mein flyer/guardian nahi, board edit-later nahi likha | Palette mein उड़ने वाला + बड़ा रक्षक; board par dobara tap = sandesh badlo | Dono jode |

Wahi "teen template" daava do aur current jagah tha, dono fix:
`docs/ITCH-PAGE-DRAFT.md` (Hindi + English description, "teenon
templates ki gallery") aur `docs/CREATOR-GUIDE-VIDEO-SCRIPT.md`
(Scene 2 screen action + narration).

`README.md`: Wave 3 bullet mein "(57 codes)" bina samay-qualifier
ke current lagta tha — ab "57 codes then; error messages are 66
codes in three languages now" (`src/error-messages.js` mein asal
66). Entity line mein flyer/guardian variants jode (11 types wala
daava sahi tha, variants chhupe the).

### Size daave (disk se dobara naape)

| Jagah | Purana | Disk-naap (2026-12-29) |
| --- | --- | --- |
| `docs/LOAD-TIME-BUDGET.md` boot raw | 588,115 B (574.3 KiB) | **603,950 B (589.8 KiB)** |
| Wahi, boot gzip-sum | 192,468 B (188.0 KiB) | **196,878 B (192.3 KiB)** |
| Wahi, sabse bade module | app.js 71,451 B, rules.js 40,958 B | **app.js 72,748 B, rules.js 42,896 B** |
| `docs/PERF-GATE.md` shell | initial 614.1 / gzip 209.0 / total 869.2 KiB (headroom 50.8) | **627.1 / 212.5 / 882.8 KiB (headroom 37.2)** |
| `docs/PERF-GATE.md` export | demo 92.7, sabse bada 94.8 KiB | **demo 96.6, sabse bada 98.7 KiB** |
| `docs/PERF-GATE.md` per-module | app.js 69.8, rules.js 40.0, sim.js 26.5 KiB | **app.js 71.0, rules.js 41.9, sim.js 29.6 KiB** (share 30.8 / strings 27.2 sahi the) |
| `docs/PERF-GATE.md` lazy list | sirf 5 module naam | **Poore 11** (`LAZY_SHELL_MODULES`) |
| `docs/RELEASE-CHECKLIST.md` export headroom | ~66 KiB | **~61 KiB** (160 − 98.7 = 61.3) |
| `docs/OFFLINE-INSTALL-HINDI.md` demo export | लगभग 92 KiB | **लगभग 97 KiB** |
| `README.md` shell/export | 614.1 / 209.0 / 869.2 / 92.7 KiB | **627.1 / 212.5 / 882.8 / 96.6 KiB** |

Dhyaan: sweep ke dauraan parallel Wave 35 kaam `src/` badal raha
tha (shell 614.1 → 627.1 KiB sweep ke beech mein hi badla), isliye
upar ke naap 2026-12-29 ke us pal ke hain. Integration par
coordinator ko size numbers ek baar phir naapne honge — guard test
fail hona hi uska signal hai, number chupke se purana nahi rahega.

Share-link range 849–1,482 disk-naap se sahi mila — nahi badla. Boot
number ab naye guard test mein disk se bandha hai: src badle aur
doc purana rahe to test fail hoga, wahi dobara-naapne ka signal
hai (Wave 35 integration par parallel src badlaav aaya ho to
coordinator LOAD-TIME/PERF per-module numbers dobara naape).

## Current mile, nahi badle

- **Users 0 / revenue ₹0 / cost ₹0** har current doc/html mein sahi;
  koi nonzero daava nahi mila (purana guard bhi ye pakadta hai).
- **UNTESTED sach** barkaraar hai: real phone, screen reader,
  speaker, QR scan/print, install prompt — kahin proven nahi likha.
  CREATOR-GUIDE ke touch-layout fix mein bhi UNTESTED caveat rakha.
- Pilot status (Wave A/B, replies awaited, gate 0/10) 2026-12-28
  ke record se mel khata hai; follow-up 2027-01-04 se pehle koi
  naya sach nahi hai jo yahan likhna banta ho.
- `docs/TEMPLATE-GALLERY.md` pehle se chhah template par hai;
  sample-pack counts (9 tiles / 10 sprites / 11 awaazein / 2
  template) disk se sahi; itch screenshot byte sizes disk se sahi.
- Demo video status (recorded, public link nahi, repo mein nahi)
  README aur DEMO-VIDEO docs mein ek jaisa hai.

## Coordinator ke liye: board-number wali jagah (is task ne nahi badli)

Wave 35 integration mein ledger 232 → 237 (aur wave/test-count jo
bhi final ho) update karte samay ye jagah saath badalni hain.
Test-count (1862) kisi doc/html mein chhapa nahi hai — sirf guard
test ke constants mein hai.

- `README.md:24` — Ledger 232/100,000, Wave 1-34
- `docs/BOARD.md:16` — Ledger 232/100,000, Wave 1-34
- `docs/RELEASE-CHECKLIST.md:17-18` — ledger 232/100,000, Waves 1–34
- `index.html:76-77` — Ledger 232/100,000 (comment + board line), Wave 1-34
- `pilot-pack.html:167,258` — Ledger 232/100,000 (do board lines)
- Board-line wale docs (sirf 232/100,000): `docs/CREATOR-GUIDE.md:6`,
  `docs/TUTOR-CHECKLIST.md:6`, `docs/PILOT-SCORECARD.md:6`,
  `docs/FOLLOW-UP-TIMING-PLAN.md:6`, `docs/GODOT-SHOWCASE-DRAFT.md:11`,
  `docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md:6`,
  `docs/PILOT-REPLY-PLAYBOOK.md:6`, `docs/RESERVE-OUTREACH-PACK.md:8`,
  `docs/PERF-GATE.md:5`
- `test/docs-numbers-sweep.test.mjs` — `CURRENT_LEDGER`,
  `CURRENT_TESTS`, `CURRENT_WAVE` constants + header comment +
  do test-naam pins (232 / 1862 / Waves 1–34)
- `docs/LEDGER.md` aur `CHANGELOG.md` coordinator-owned hain, is
  list se bahar rakhe gaye hain (is task ne nahi chhue).

Naye guard test (`docs-stale-sweep-wave35`) mein koi ledger/test
number pin nahi hai, taaki board bump par wo bina wajah na toote.
