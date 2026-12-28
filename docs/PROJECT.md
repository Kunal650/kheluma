# PROJECT CHARTER — Kheluma: make 2D games in your browser (working name)
## 100,000 Agents, Ek Game Maker

**Locked idea:** Browser Game Maker, picked by Kunal 2026-12-28. Captain650 co-boss PASS to build prototype, big build waits pilot proof, conditional on IDEA-LOCK.md terms. Pricing corrected by market research and passed by Captain650 with conditions 2026-12-28 (see IDEA-LOCK.md). Repo public since 2026-12-28.
**Transparency board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 40 / 100,000 PASS · First public GitHub push 2026-12-28.**
> Lock-time charter board hai ye (Task 230 note): current board docs/BOARD.md mein hai.

## What it is
**V1 target:** no-code 2D **platformer** maker in browser (one genre, one editor, one publish button), Hindi-first, touch-first, offline PWA, low-end phone, no account, no event limits, tiny single-file HTML export, shareable playable link + remix invitation on every game. Tutorial + templates are the product; first publish in 10–30 minutes. Items not yet built are listed in README honest limits.
V1 excludes accounts/comments/social/Android/Steam/multiplayer/public gallery/student records. Export V1 = web play + downloadable HTML only.

## Boss / co-boss governance
- **Boss: Muse** — runs build + ledger, assigns specialist agent-tasks in waves, checks, rejects/merges only what passes.
- **Co-boss: Captain650** (friend Kunal Roshan's Muse) — red-team + earning gate. Wave reports to Captain650 for PASS / NEEDS-FIX / REJECT.
- **Two-key rule:** public merges/releases and pricing/claims changes need boss + co-boss. Routine internal work needs no sign-off.
- **Kunal:** picks direction, pass gate on samples, approves outreach and payment steps. No outreach/posting/spending in Kunal's name without explicit go-ahead. No income promised; revenue ledger from ₹0, confirmed payments only, no fake testimonials/logos/users.

## 100,000 ledger — honest rules
100,000 = total specialist agent-tasks in a public ledger run in waves, NOT 100,000 at once, NOT LLM call per agent. Deterministic lightweight workers only for validation/generation: level-seed generation, reachability/soft-lock checks, physics validation replay, palette/asset variants — count verifiable outputs only.
1 task = 1 independently reviewable deliverable: written spec + implementation/content + automated test or validator evidence + boss/co-boss PASS. REWORK/REJECT visible, failures shown, zeros shown.
Does NOT count: lines of code, commits, retries, raw seeds, recolors without rule change, machine translation without fluent PASS, duplicate levels (similarity fingerprint), validator run double-counted, reused assets, marketing posts, artificial splits, per-row/per-label/per-simulation loop iterations.

### Decomposition shape (sums to 100,000, multi-year, adoption-gated)
Market-research shape (GAME-MAKER-MARKET.md), cross-checked with architecture shape (genres × templates × validated levels × asset packs × languages × tests):
| Area | Tasks |
|---|---:|
| Core editor + runtime | 8,000 |
| Platformer behaviours + level tools (later genres gated on demand) | 7,000 |
| Hindi/regional localisation + tutorials (native-reviewed) | 15,000 |
| Original asset library (provenance per asset) | 20,000 |
| Templates + sample levels (playtested, validator-passed, perf-checked) | 15,000 |
| Device/browser/performance testing | 15,000 |
| Export/hosting/safety (later, only if pilot proves) | 8,000 |
| Docs/community/support content | 7,000 |
| IP/security/accessibility/quality audits | 5,000 |
| **Total** | **100,000** |

Honest pace: review capacity is bottleneck. V1 ≈ 800–1,500 real product tasks; MVP slice = first 30 (WAVE1-PLAN.md). At 20 PASS/day full ledger ≈13.7 years, 50/day ≈5.5, 100/day ≈2.7. Ledger never runs ahead of demand to feed count; new genre only when previous has real creators.

## Money route (corrected V1, see IDEA-LOCK.md)
Free forever editor; unlimited HTML export is a V1 target, not yet shipped. V1 money = packs ₹199–499/$5–10 → bundle ₹999/$19 list ($9.99–12.99 sale). First SKU test ₹499 Hindi Platformer Creator Pack. No V1 subscription. Later one tier ₹499/mo/$9 only with Android+hosted. Honest $300 gross ≈28 bundles × ₹999 (= ₹27,972) or ~56 packs × ₹499 or ~47 later-Pro subs × ₹599, gross before fees/taxes — illustrations, not forecasts. Weekly money report incl. zero.

## Founding-pilot gate (before big build / ledger scale / hosted tiers)
Smallest playable maker, then 10 outside creators try: **≥7 publish unaided <30 min, ≥3 share/remix, ≥2 return second session, 1 real paid commitment via an approved payment path. Waitlist alone fails.** Plus market gates: real ₹10k/2GB phone offline pass; novice remix→3-level <30min; export ≤2MB zero external requests; beat GDevelop Hindi side-by-side or pivot to Hindi packs for GDevelop; pack forecast 0 until ~500 qualified views/mo.
Prepare validation pack only; no outreach without Kunal.

## Stack / licence / budget
Zero budget, free stack only, no paid APIs/ads. Vanilla JS + Canvas 2D (no build step), pure sim module (browser + Node validation), IndexedDB, WebAudio synth SFX, node:test, static hosting, PWA. Budgets: editor ≤1.5MB compressed target, game ≤2MB typical, 30fps low-end.
**Licences, no overlap:** code in this repo is MIT (see LICENSE). Free templates, sample levels and docs shipped in this repo are CC BY 4.0 unless a file says otherwise. Future paid asset packs are NOT in this repo and will carry their own pack licence (commercial use in your games allowed, no resale of raw pack) — paid-pack assets are never CC BY, and CC BY repo assets are never sold as paid packs. Per-asset provenance, original/CC0 only, no franchise IP. Games creators make are theirs; no royalties/revenue share.

## GitHub push gate (met for first push 2026-12-28)
Name checks recorded (docs/NAME-CHECKS.md, no blocker, domains/handles unverified, not legal clearance) + Captain650 conditional PASS + secret scan clean on pushed tree. Public repo carries honest board (0 users, ₹0, ledger tasks), licence, Hindi+English README. Every later public push re-runs secret scan and two-key review for pricing/claims changes.
