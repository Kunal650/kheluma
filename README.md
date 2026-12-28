# खेलुमा — ब्राउज़र में 2D गेम बनाओ

# Kheluma: make 2D games in your browser

> Hindi-first, offline, no-account 2D platformer maker that runs in the browser.
> हिन्दी पहले, ऑफ़लाइन, बिना अकाउंट — ब्राउज़र में चलने वाला 2D प्लेटफ़ॉर्मर मेकर।

Kheluma is a **maker tool** — a tool for making your own 2D games. It is
**never** a play-and-earn product and never a real-money gaming product:
no prizes for playing, no cash-out, no wagering, no earnings promised to
players or creators.

खेलुमा एक **गेम बनाने का टूल** है। यह कभी play-and-earn या असली पैसे वाला
गेमिंग प्रोडक्ट नहीं है — खेलने पर कोई इनाम नहीं, कोई कैश-आउट नहीं, कोई
सट्टा नहीं, और खिलाड़ियों या बनाने वालों को कमाई का कोई वादा नहीं।

## ईमानदार बोर्ड / Honest board

| Metric | Value |
| --- | --- |
| Users | 0 |
| Revenue | ₹0 |
| Cost | ₹0 |
| Ledger | 207/100,000 PASS (Wave 1-29; 104/106/107 deferred, not counted) |

Zeros are shown on purpose. The code is public on GitHub, but the product
is not launched for the public yet, no one has paid for anything, and no
income is promised. The ledger counts
specialist agent-tasks in waves (100,000 total, built over time — not all
at once), each checked PASS / REWORK / REJECT before it counts.

शून्य जानबूझकर दिखाए गए हैं। अभी कुछ भी जनता के लिए लाइव नहीं है, किसी ने
कुछ खरीदा नहीं है, और कमाई का कोई वादा नहीं है।

## Pilot status / पायलट की स्थिति (2026-12-28)

- **Wave A:** outreach sent to 5 tutors on 2026-12-28 — replies still
  pending. No one from this outreach is counted as a user yet.
- **Wave B replies (2026-12-28):** GameDev India admin gave #promo
  permission (post live, replies handled by co-boss); Godot India staff
  is asking their admins; r/GameDevelopersOfIndia mod said AI-written
  messages are ignored — that route is closed, no retry; Indian
  Scratchverse studio — no reply yet.
- **Users: 0. Revenue: ₹0.** Nothing is for sale yet and no paid
  commitment has been received.
- **Real phone: UNTESTED.** Low-end Android checks (FPS, touch,
  offline reload, IndexedDB persistence) are still owed; desktop or
  emulator results do not count as real-phone proof.
- **Pilot gate** (must pass before any public lock or paid pack):
  10 creators try the maker; ≥7 publish a playable game unaided in
  under 30 minutes; ≥3 share or remix a game; ≥2 return for a second
  session; ≥1 makes a real paid commitment. A waitlist signup or
  "would you pay?" answer alone does not pass the gate.

पायलट शुरू हुआ है, पर अभी कोई यूज़र या कमाई नहीं है — जवाबों का इंतज़ार है
और असली फ़ोन पर टेस्ट बाकी है।

## Demo video / डेमो वीडियो

![Kheluma demo video thumbnail](docs/assets/demo-thumbnail.png)

A short Hindi demo video (about 69 seconds) has been recorded. It shows
opening a ready template and making your own copy, painting tiles, coins
and a signboard in the editor, play-testing and fixing what gets stuck,
and sharing the game as a link — ending with the honest pilot status.

एक छोटा हिन्दी डेमो वीडियो (लगभग 69 सेकंड) रिकॉर्ड किया गया है। इसमें
तैयार टेम्पलेट खोलकर अपनी कॉपी बनाना, एडिटर में ईंटें, सिक्के और बोर्ड
लगाना, खेलकर जाँचना और अटकने पर ठीक करना, और गेम को लिंक से भेजना
दिखाया गया है — आख़िर में पायलट की सच्ची स्थिति के साथ।

**Honest status / सच्ची स्थिति:** the video is **not uploaded to any
public link yet** and is **not committed in this repo** (it is a large
binary file, about 7.9 MiB), so there is deliberately no "watch" link
here yet. This section will be updated when a public link exists.
वीडियो अभी किसी पब्लिक लिंक पर नहीं है और इस repo में भी नहीं है,
इसलिए यहाँ कोई देखने का लिंक नहीं दिया गया है।

- Voice-over script: [`docs/DEMO-VIDEO-VO-HINDI.md`](docs/DEMO-VIDEO-VO-HINDI.md)
- Hindi captions (SRT): [`docs/assets/kheluma-demo-hindi.srt`](docs/assets/kheluma-demo-hindi.srt)

Don't wait for the video — try the maker yourself at
**https://kunal650.github.io/kheluma/** : open a template, change one
thing, and send your game to a friend. (Real-phone testing is still
owed — see Pilot status above.)
वीडियो का इंतज़ार मत करो — खुद आज़माओ, एक चीज़ बदलो, और अपना गेम
किसी दोस्त को भेजो।

## V1 scope / V1 का दायरा

- **2D platformer only.** One genre, done properly, before anything else.
- Hindi-first UI, touch-friendly, works offline, no account needed.
- Vanilla JavaScript (ES modules) + Canvas 2D. No dependencies, no build step.
- **No claims** of Android, Steam, or app-store publishing in V1. No accounts
  system in V1.
- सिर्फ़ 2D प्लेटफ़ॉर्मर। हिन्दी पहले, टच-फ्रेंडली, ऑफ़लाइन, बिना अकाउंट।

## Pricing plan / कीमत की योजना (roadmap, not yet live)

- **Editor: free forever**, including single-file HTML export (shipped in
  Wave 1; no export limits, no watermark).
- Optional asset/template **packs: ₹199–499** each. **Bundle: ₹999.**
- एडिटर हमेशा मुफ़्त रहेगा, HTML एक्सपोर्ट समेत — कोई सीमा नहीं, कोई वॉटरमार्क नहीं।

### Gross math (labelled gross, before fees and taxes)

All figures below are **gross, before payment fees, platform fees, refunds,
and taxes** — not profit, not a forecast, not a promise:

- 28 bundles × ₹999 = ₹27,972 ≈ $300 gross
- At a $19 list price, ~16 bundles ≈ $300 gross
- 56 packs × ₹499 ≈ ₹27,944 gross (same order of magnitude)

Net would be lower after fees and taxes. Actual sales so far: ₹0.

### Pack conditions / पैक की शर्तें

- A **free sample pack** will be available before anyone is asked to pay.
- Every pack ships with a **clear licence** written in plain language.
- **Original assets only** — no ripped, copied, or third-party game assets.
- **Commercial use in your own games is allowed** for assets you buy.
- **No resale of the raw pack** — you may sell games you make with the
  assets, not the asset files themselves.

## Name note / नाम के बारे में

"Kheluma" (खेलुमा) is a **working name**. Name checks recorded 2026-12-28
in [`docs/NAME-CHECKS.md`](docs/NAME-CHECKS.md): GitHub name/repo free, no
exact trademark hit found, domains/handles unverified. A clean web / GitHub
search is **not** legal clearance; official trademark searches are still owed
before commercial launch.

"खेलुमा" एक कामचलाऊ (working) नाम है। सार्वजनिक रूप से पक्का करने से पहले
ट्रेडमार्क, डोमेन और हैंडल की अंतिम जाँच बाकी है। वेब/GitHub पर कुछ न मिलना
कानूनी मंज़ूरी नहीं है।

## What works today / आज क्या चलता है (Wave 1-4 tasks 1-60)

- Tile/entity editor (paint/erase/fill, 3 layers, 11 entity types incl.
  switch, undo/redo), edit⇄play, keyboard + touch controls.
- Gameplay: coins/score, lives, timer, win/lose, checkpoint respawn,
  key+door, switch, moving + one-way platforms, patrol/chase/stomp enemies.
- Hindi signboard cards; Jab/Agar/Toh rule cards (whitelist interpreter,
  no eval) with tap-to-add builder.
- Level validator: reachability, key-before-door, spawn safety, soft-lock
  and unreachable report in Hindi + English (physics approximation, not
  a proof — moving platforms are modelled as wait-for-pose approximations, enemies are not simulated).
- Autosave + project list (IndexedDB in browser; real-browser persistence
  still needs a manual check), sanitised JSON export/import round-trip.
- Share links (game compressed into the URL hash; opening one plays the
  game and offers a remix copy), single-file HTML export (~103 KiB for the
  demo after Wave 4 minify, zero external requests, plays offline; regression gate ≤160 KiB), PWA manifest + service
  worker, Hindi/English/Hinglish UI, 3 validator-passed templates with
  tutorials (Monsoon Gali, Haveli escape, Bazaar coin-run), WebAudio synth
  SFX with mute, landing + pilot pack (creator guide + scorecard).
- Wave 3 pilot-support: 30-min pilot runbook, first-session phone-check
  (FPS/tap-target measurement, still UNTESTED on a real phone), first-run
  Hindi tour, one-tap template remix, share-link play-first landing,
  export size regression gate, validator Hindi/Hinglish fix-hint messages
  (57 codes), PWA update prompt, keyboard-only editor path, local pilot
  feedback form (copy summary, no server).
- Wave 4 earning-prep (nothing for sale, no launch): export minify
  (bazaar 158.9 → 104.7 KiB), free CC BY sample pack + zip builder,
  paid-pack spec and itch.io page draft (draft only), video script
  outline, template gallery, QR print sheet, issue templates,
  CONTRIBUTING/code of conduct, release checklist + changelog.
- Wave 5-7 quality + novice fixes: security/perf/mobile/sound audits,
  one-screen play layout, editor zoom + one-finger pan, tour highlight,
  native share, signboard text + edit-later, naya game + naam, palette
  sirf entity tool par, poori UI bhasha badalti hai, erase se entity,
  rule delete, Hindi error messages; pilot reserve drafts + reply
  playbook taiyaar (bheje nahi).
- Performance/accessibility gate measured: editor shell 288.9 KiB raw /
  96.9 KiB gzip (budget 1.5 MiB), all contrast pairs AA — see
  `docs/PERF-GATE.md`.
- Not yet proven: real low-end phone test (FPS, airplane-mode reload,
  IndexedDB persistence in a real browser), install prompt on Chrome
  (PNG/maskable icons added, install prompt unverified on hardware), founding pilot (Wave A + Wave B outreach sent, replies awaited, 0 creators so far — see Pilot status above).

## Run locally / अपने कंप्यूटर पर चलाओ

No install, no dependencies, no build step.

Option A — just open the file:

```sh
# open index.html in your browser (double-click works too)
```

Option B — tiny local server (recommended, so ES modules load cleanly):

```sh
cd repo
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Test / टेस्ट चलाओ

```sh
node --test
```

Tests use Node's built-in test runner (`node:test`). No dependencies.

## Docs / दस्तावेज़

- [`docs/PROJECT.md`](docs/PROJECT.md) — project charter
- [`docs/LEDGER.md`](docs/LEDGER.md) — the 100,000-task ledger
- [`docs/IDEA-LOCK.md`](docs/IDEA-LOCK.md) — idea lock and pilot gate
- [`docs/WAVE1-PLAN.md`](docs/WAVE1-PLAN.md) — Wave 1 build plan
- [`docs/BOARD.md`](docs/BOARD.md) — honest board and pilot gate summary
- [`docs/CREATOR-GUIDE.md`](docs/CREATOR-GUIDE.md) — Hindi/English/Hinglish creator guide
- [`docs/OFFLINE-INSTALL-HINDI.md`](docs/OFFLINE-INSTALL-HINDI.md) — Hindi offline install guide (Android Chrome + iOS Safari, airplane-mode test; real phone UNTESTED)
- [`docs/PILOT-SCORECARD.md`](docs/PILOT-SCORECARD.md) — founding-pilot scorecard
- [`docs/PERF-GATE.md`](docs/PERF-GATE.md) — measured performance/accessibility gate

- [`docs/PILOT-SCORECARD.md`](docs/PILOT-SCORECARD.md) — founding-pilot scorecard
- [`docs/PERF-GATE.md`](docs/PERF-GATE.md) — measured performance/accessibility gate
- [`docs/OFFLINE-INSTALL-HINDI.md`](docs/OFFLINE-INSTALL-HINDI.md) — Hindi offline install guide (Android Chrome + iOS Safari, airplane-mode test; real phone UNTESTED)
- [`docs/DEMO-VIDEO.md`](docs/DEMO-VIDEO.md) — demo video note (animated render, motion gate; file repo ke bahar)
- [`poster.html`](poster.html) — pilot 1-page Hindi poster, A4 printable

## Licence

MIT — see [`LICENSE`](LICENSE). Copyright (c) 2026 Kunal Kumar Roshan and
Kheluma contributors.

## Honest limits / ईमानदार सीमाएँ

Prototype (Wave 1-29, 207 tasks; multi-level/power-ups/magnet deferred by pilot gate), not a finished product:

- **No real low-end phone test yet**: FPS, airplane-mode PWA reload,
  real-browser IndexedDB, QR scan/print and install prompt are unverified on
  hardware (verify.html harness exists to measure). Evidence is unit
  tests (1600) and local checks.
- **Pilot in progress**: Wave A tutor + Wave B community outreach sent,
  replies awaited, users 0, revenue ₹0. No checkout, no pack for sale;
  paid-pack spec and itch.io page are drafts only, pricing is a plan.
- Share links/QR have no expiry or revocation (no server, by design).
- Validator is a physics approximation, not a proof.
- Export minifier is heuristic (probe-tested); bazaar export now
  ~145 KiB vs 160 KiB gate (Wave 29 remeasure; shrink flagged).

## Run locally / अपने कंप्यूटर पर चलाओ

No install, no dependencies, no build step.

Option A — just open the file:

```sh
# open index.html in your browser (double-click works too)
```

Option B — tiny local server (recommended, so ES modules load cleanly):

```sh
cd repo
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Test / टेस्ट चलाओ

```sh
node --test
```

Tests use Node's built-in test runner (`node:test`). No dependencies.

## Docs / दस्तावेज़

- [`docs/PROJECT.md`](docs/PROJECT.md) — project charter
- [`docs/LEDGER.md`](docs/LEDGER.md) — the 100,000-task ledger
- [`docs/IDEA-LOCK.md`](docs/IDEA-LOCK.md) — idea lock and pilot gate
- [`docs/WAVE1-PLAN.md`](docs/WAVE1-PLAN.md) — Wave 1 build plan
- [`docs/BOARD.md`](docs/BOARD.md) — honest board and pilot gate summary
- [`docs/CREATOR-GUIDE.md`](docs/CREATOR-GUIDE.md) — Hindi/English/Hinglish creator guide
- [`docs/PILOT-SCORECARD.md`](docs/PILOT-SCORECARD.md) — founding-pilot scorecard
- [`docs/PERF-GATE.md`](docs/PERF-GATE.md) — measured performance/accessibility gate
- [`docs/OFFLINE-INSTALL-HINDI.md`](docs/OFFLINE-INSTALL-HINDI.md) — Hindi offline install guide (Android Chrome + iOS Safari, airplane-mode test; real phone UNTESTED)
- [`docs/DEMO-VIDEO.md`](docs/DEMO-VIDEO.md) — demo video note (animated render, motion gate; file repo ke bahar)
- [`poster.html`](poster.html) — pilot 1-page Hindi poster, A4 printable

## Licence

MIT — see [`LICENSE`](LICENSE). Copyright (c) 2026 Kunal Kumar Roshan and
Kheluma contributors.
