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
| Ledger | 10/100,000 PASS (Wave 1 tasks 1-10) |

Zeros are shown on purpose. Nothing here is live for the public yet, no one
has paid for anything, and no income is promised. The ledger counts
specialist agent-tasks in waves (100,000 total, built over time — not all
at once), each checked PASS / REWORK / REJECT before it counts.

शून्य जानबूझकर दिखाए गए हैं। अभी कुछ भी जनता के लिए लाइव नहीं है, किसी ने
कुछ खरीदा नहीं है, और कमाई का कोई वादा नहीं है।

## V1 scope / V1 का दायरा

- **2D platformer only.** One genre, done properly, before anything else.
- Hindi-first UI, touch-friendly, works offline, no account needed.
- Vanilla JavaScript (ES modules) + Canvas 2D. No dependencies, no build step.
- **No claims** of Android, Steam, or app-store publishing in V1. No accounts
  system in V1.
- सिर्फ़ 2D प्लेटफ़ॉर्मर। हिन्दी पहले, टच-फ्रेंडली, ऑफ़लाइन, बिना अकाउंट।

## Pricing plan / कीमत की योजना (roadmap, not yet live)

- **Editor: free forever.** Unlimited HTML export is on the roadmap
  (planned, not yet shipped — do not treat it as available today).
- Optional asset/template **packs: ₹199–499** each. **Bundle: ₹999.**
- एडिटर हमेशा मुफ़्त रहेगा। असीमित HTML एक्सपोर्ट रोडमैप में है, अभी उपलब्ध नहीं।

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

## Honest limits / ईमानदार सीमाएँ (what is NOT built yet)

This is an early prototype (Wave 1 tasks 1-10 of 30), not a finished maker:

- Key/door, checkpoint, enemy and moving-platform behaviours are **not built
  yet** — those entities can be placed and drawn, but only coin/goal/hazard
  are simulated today.
- Save, share link, single-file HTML export, PWA install and templates are
  **not built yet** (Wave 1 tasks 11-30).
- **No real-phone test yet** — evidence so far is unit tests and local
  browser checks, not a low-end phone in hand.
- No checkout and no pack is for sale yet; pricing above is a plan, not live.

यह शुरुआती प्रोटोटाइप है, तैयार मेकर नहीं। चाबी-दरवाज़ा, दुश्मन, सेव,
शेयर लिंक, एक्सपोर्ट और टेम्पलेट अभी नहीं बने हैं, और असली फ़ोन पर टेस्ट
भी बाकी है।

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

## Licence

MIT — see [`LICENSE`](LICENSE). Copyright (c) 2026 Kunal Kumar Roshan and
Kheluma contributors.
