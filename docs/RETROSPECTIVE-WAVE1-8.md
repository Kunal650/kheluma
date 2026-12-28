# Kheluma — Wave 1–8 Retrospective + Pilot Readiness Checklist (Final)

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 100/100,000 PASS
(Waves 1–8, Tasks 1–100; 90/100,000 before Wave 8)**
Updated: 2026-12-28. Coordinator re-ran full suite at Wave 8 merge:
**786/786 tests pass** (`node --test`). Wave 7 commit was `93b1b8b`.

Kheluma is a maker tool. It is never a play-and-earn or real-money
gaming product, and no income is promised to anyone. Pricing is
unchanged and nothing is for sale: free editor, planned packs
₹199–499, planned bundle ₹999, no subscription in V1. Those prices
are plans, not sales — revenue is ₹0.

Wave 8 (Tasks 91–100) coordinator boss-check **PASS** 2026-12-28:
spec + deliverable + test evidence per task in `docs/LEDGER.md`.

## Anti-padding note — what "100,000" means

100,000 is a ledger of specialist agent-tasks done in waves over
time, each with a spec, a deliverable, test/validator evidence, and
boss/co-boss PASS/REWORK/REJECT review. It is **not** 100,000 agents
running at once, and it is not a user, download, or revenue number.
Research/hunt work (Wave 0) was not counted. REWORK/REJECT tasks are
recorded, not counted. Zeros stay on the board until they change for
real: users 0, revenue ₹0, cost ₹0.

## Per-wave summary

| Wave | Focus | Tasks | Status | Evidence / honest note |
| --- | --- | ---: | --- | --- |
| 1 | MVP platformer slice | 30 | PASS (Tasks 1–30) | Schema, sim, renderer, keyboard/touch, editor, entities, undo, play toggle, gameplay, key/door/switch, enemies, signboards, Jab/Agar/Toh rules (no eval), validator, IndexedDB autosave, export/import, share link, single-file HTML export, PWA shell, i18n hi/en/hinglish, Templates 1–3 (Monsoon Gali, Haveli, Bazaar), synth SFX, perf/a11y gate, pilot pack. Coordinator re-ran 273/273. |
| 2 | Hardening + pilot readiness | 10 | PASS (Tasks 31–40) | PNG/maskable icons, verify harness, export-player languages, rule param form, enemy/platform physics hardening, validator moving-platform modelling, offline QR encoder, accessibility pass, pilot handout + tutor checklist, Wave B mod-ask drafts (not sent then). 348/348. |
| 3 | Pilot-support hardening | 10 | PASS (Tasks 41–50) | 30-minute pilot runbook, first-session phone-check items, first-run Hindi tour, one-tap template remix, share-link play-first landing, export size regression gate, validator Hindi messages, PWA update prompt, keyboard-only editor path, local feedback form (no network). 452/452. |
| 4 | Earning-prep + export shrink | 10 | PASS (Tasks 51–60) | Export minify (Bazaar 158.9→104.7 KiB), free sample pack (CC BY 4.0), paid-pack spec draft (NOT FOR SALE), itch.io page draft (page not created), creator-guide video script (no video made), template gallery, share-QR print sheet, issue templates, CONTRIBUTING + code of conduct, release checklist + changelog. 467/467. Drafts only — no sale, no launch. |
| 5 | Quality audits + fixes | 10 | PASS (Tasks 61–70) | Novice walkthrough audit (17 frictions F1–F17, 5 HIGH), Hindi copy audit, security audit of hostile inputs, performance budget, mobile 320px layout audit, template difficulty balance, SFX normalization, docs completeness, error recovery, pilot dry-run simulation (labelled SIMULATION, actual 0). 533/533. |
| 6 | Novice HIGH-friction fixes | 10 | PASS (Tasks 71–80) | Play layout on one screen (sticky touch controls), editor zoom 1–3x + pinch, tour highlight, first-visit 3-tap path, share simplify (native share → copy → manual), signboard text on placement, visible undo + autosave indicator, one-tap playtest, loading skeleton, novice audit re-check (HIGH F1–F5 FIXED-in-code/docs). 610/610. |
| 7 | MEDIUM frictions + pilot reserve | 10 | PASS (Tasks 81–90) | F6 new game + rename, F8 palette only on entity tool, F9 full-UI language, F10 erase entity by touch, F11 rule delete/edit, F12 Hindi error messages, signboard edit-later, one-finger pan toggle, reserve outreach pack (drafts, not sent), pilot reply playbook (drafts, not sent). 723/723. |
| 8 | Remaining frictions + templates | 10 | **PASS (Tasks 91–100)** | Coordinator boss-check PASS: F7/F15/F16/F17 fixes, Templates 4–6 (School ki Chhat, Mela ki Raat, Pahadi Rasta), template gallery updated to 6, touch controls hinglish, and this retrospective (Task 100). Counted: ledger 100/100,000. |

Total: **100/100,000 PASS** (90 before Wave 8 + Wave 8 Tasks 91–100).

## What worked

- **Small waves, re-run evidence.** Each wave ended with the
  coordinator re-running the full suite (273 → 348 → 452 → 467 →
  533 → 610 → 723 tests), so regressions were caught by numbers, not
  by claims.
- **Audits before fixes.** Wave 5's novice audit named 17 concrete
  frictions (F1–F17); Waves 6–7 then closed the HIGH and biggest
  MEDIUM ones in code, with re-checks recorded in
  `docs/NOVICE-AUDIT.md` instead of "trust us, it's better".
- **Honest limits travelled with the work.** Every wave recorded
  what was still UNTESTED (especially: real phone) in the ledger
  itself, so later waves could not quietly upgrade a hope into a
  fact.
- **Drafts stayed drafts.** Paid-pack spec, itch.io page, reserve
  outreach, and reply playbook were prepared without selling,
  launching, or sending — earning-prep did not become fake earning.
- **Zero-dependency, offline-first shape held.** No accounts, no
  hosting dependency for the editor, single-file export well under
  the 160 KiB gate after Wave 4's shrink, share links and QR work
  without a server.
- **Hindi-first was treated as a feature, not a translation pass.**
  Validator messages, error messages, signboards, tour, and guide
  were audited for Hindi/Hinglish copy quality (Wave 5, Task 62).

## What the honest limits are

- **No real user has used this yet.** Users 0. Every "novice"
  finding so far is code-reading and simulation, not observation of
  a first-time creator. The novice audit's minutes/taps are
  labelled estimates.
- **No real phone has run this yet.** All device evidence is Node
  tests, fake-DOM, fake-IndexedDB, and fake-AudioContext. See the
  UNTESTED list below — it is long because it is true.
- **The validator is an approximation, not a proof.** It models
  physics and reachability (including moving-platform poses since
  Wave 2), but a validator PASS is not a guarantee that every game
  is fun, fair, or completable by a child on a small screen.
- **Sound was normalized on paper, not by ear.** SFX levels were
  measured (RMS band), but no human has auditioned them on a phone
  speaker.
- **Shell size keeps growing.** Each fix wave raised the measured
  shell size and the caps were consciously raised with it (Wave 7:
  698.3 KiB raw / 237.6 gzip, caps 760/270 KiB). Still inside
  budget, but the trend needs watching, not hiding.
- **Name clearance is not done.** "Kheluma" is a working name with
  low collision found in web search; final trademark/domain/handle
  checks are still pending before any public lock (web search is
  not legal clearance).
- **Nothing has earned anything.** Revenue ₹0, cost ₹0. Planned
  pack prices (₹199–499, bundle ₹999) are untested plans behind
  the pilot gate, not a business result.

## Pilot outreach status (2026-12-28)

- Pilot Wave A: 5/5 tutor outreach sent 2026-12-28 — **replies
  awaited**.
- Pilot Wave B: 4/4 community outreach sent 2026-12-28 — **replies
  awaited**.
- Reserve outreach pack and reply playbook exist as drafts only
  (Wave 7, Tasks 89–90); nothing further is sent without fresh
  agreement.
- No pilot session has run yet. No creator has tried the maker.
  Actual pilot numbers are 0 on every criterion (below).

## Pilot readiness checklist — final

### READY (built, tested in Node/fake-DOM, or written)

- [x] Editor + play loop: paint/erase/fill, entities, undo/redo,
      edit⇄play toggle, zoom/pinch, one-finger pan, keyboard path
- [x] Gameplay systems: coins/score, lives, timer, checkpoints,
      key+door, switch, moving/one-way platforms, enemies,
      signboards with editable Hindi text, Jab/Agar/Toh rules
- [x] Validator with Hindi/English/Hinglish fix-hints; hostile
      input, size, and script-breakout guards (security audit,
      Wave 5)
- [x] Templates 1–6 validator-PASS with tutorial/remix (4–6 School
      ki Chhat / Mela ki Raat / Pahadi Rasta, bot playability check);
      gallery-of-6 with honest difficulty
- [x] Share link (compressed URL hash), remix invitation, offline
      QR encoder, single-file HTML export ≤160 KiB gate with zero
      external requests, JSON export/import round-trip
- [x] PWA manifest + service worker offline shell, PNG/maskable
      icons, update prompt, loading skeleton
- [x] i18n Hindi default + English + Hinglish across the UI
      (touch-controls hinglish Baayaan/Daayaan/Koodo, Wave 8);
      Hindi error messages, no raw codes in status
- [x] Novice frictions F1–F17 all FIXED-in-code/docs with re-checks
      (F7/F15/F16/F17 Wave 8); real-novice proof still pilot-owed
- [x] Pilot documents: runbook (30-minute, consent + safeguarding),
      tutor checklist, handout, scorecard, reply playbook, reserve
      outreach pack, dry-run simulation labelled as simulation
- [x] Release checklist with PENDING gates labelled PENDING
      (`docs/RELEASE-CHECKLIST.md`); honest board (`docs/BOARD.md`)
- [x] Full test suite green at Wave 7: 723/723 (Wave 8 test count
      to be re-run and recorded by the coordinator, not claimed
      here)

### UNTESTED (honest list — none of these has happened on a real device)

- [ ] **Real low-end phone** — no session has ever run on one;
      this is the single biggest unknown
- [ ] **FPS / frame budget on a real phone** — measured budgets are
      desktop/Node numbers only
- [ ] **Airplane-mode PWA reload** — service worker precache is
      test-covered; offline reload on a device is UNTESTED
- [ ] **IndexedDB persistence in a real browser** — fake-IndexedDB
      and memory fallback are tested; real-browser storage,
      quota, and eviction behaviour are UNTESTED
- [ ] **QR scan** — encoder output is test-covered; a phone camera
      scanning a (possibly dense) share QR is UNTESTED
- [ ] **Install prompt** — manifest/icons are in place; Chrome's
      actual install prompt on a device is UNTESTED
- [ ] **Screen reader** — aria labels/reduced-motion are in code;
      a real screen-reader pass (e.g. TalkBack) is UNTESTED
- [ ] **320px layout on a real phone** — CSS-parse tests cover the
      rules; rendering at 320px on hardware is UNTESTED
- [ ] **Pinch zoom / two-finger pan with real fingers** — maths and
      wiring are tested; gesture feel and tap accuracy are UNTESTED
- [ ] **Sticky play layout** — canvas + touch controls on one screen
      is in code; fit/scroll/safe-area on a real phone is UNTESTED
- [ ] **Native share sheet** — share flow (native → copy → manual)
      is test-covered; the real Android share sheet is UNTESTED
- [ ] **Print** — QR print sheet exists with print CSS; a real
      printer output and scanning the printed QR are UNTESTED
- [ ] Also UNTESTED: tour highlight scroll behaviour on device,
      SFX by human ear on a phone speaker, clipboard behaviour,
      load time on a real network

### Pilot gate — criteria vs actual (all unchecked, actual 0)

The gate must pass before any public lock or paid pack. None of it
has started:

- [ ] 10 creators try the maker — **actual: 0**
- [ ] ≥7 of them publish a playable game in under 30 minutes,
      unaided — **actual: 0**
- [ ] ≥3 share or remix a game — **actual: 0**
- [ ] ≥2 come back for a second session — **actual: 0**
- [ ] 1 paid commitment (real intent-to-pay signal, e.g.
      pre-ordering a pack at ₹199–499 or the ₹999 bundle; never
      asked inside a pilot session, kids are never payers) —
      **actual: 0**

If the gate fails, the product is fixed or rethought before
scaling. Gate numbers are recorded from real sessions in
`docs/PILOT-SCORECARD.md` — never estimated, never simulated as if
real (the Wave 5 dry-run is labelled SIMULATION with actual 0).

## Next step

Wait for Wave A (5/5) and Wave B (4/4) replies; send nothing more
without fresh agreement. When the first session is agreed, run it
from `docs/PILOT-RUNBOOK.md` with the **real-phone check inside the
first session** (FPS, airplane reload, IndexedDB, QR scan, install,
sticky layout, native share on the creator's own phone) — that
check is part of the pilot, not a formality before it. Record what
actually happens on the scorecard, including zeros and breakage.
Wave 8 tasks join the ledger only when coordinator review marks
them PASS.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
100/100,000 PASS (Waves 1–8).**
