# LEDGER — 100,000 Agents

**Board: 20 / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**
Updated: 2026-12-28. Idea locked: Browser Game Maker (Kheluma working name — Captain650 PASS name+pricing with conditions: descriptor "Kheluma: make 2D games in your browser", never play-and-earn positioning, final trademark/domain/handle checks before public lock, currency-labelled gross math, free sample pack + clear pack licence). Repo live public 2026-12-28: github.com/Kunal650/kheluma (Tasks 1-10 pushed; Tasks 11-20 built locally, boss syncs + pushes after review).

## Counting rules
1 PASS = spec + deliverable + test/validator evidence + boss/co-boss review PASS. REWORK/REJECT recorded, not counted. Hunt/research tasks are NOT counted toward product ledger (anti-padding). Deterministic workers only; verifiable outputs only.

## Wave 0 — Idea hunt (not counted)
14 angle hunters + red-team/naming/market verifiers + 8 big-platform hunters + lock specialists ran 2026-12-28. Kunal vetoed Captain650 round 1+2 ten small service/factory ideas, picked Browser Game Maker. Files: IDEA-LOCK.md, GAME-MAKER-MARKET.md, PROJECT.md, WAVE1-PLAN.md.

## Wave 1 — MVP platformer slice (Tasks 1-20 PASS, 21-30 planned)
Built 2026-12-28 in repo/ by specialists in parallel batches + coordinator integration. Tasks 1-10: boss re-ran 86/86. Tasks 11-20: 4 specialists (gameplay/signboard+rules/validator/storage+transfer), coordinator re-ran full suite 183/183 tests pass (node --test).

| # | Task | Verdict | Evidence |
|---|---|---|---|
| 1 | Repo scaffold MIT/README hi-en/node:test + charter pack | PASS | scaffold tests 4; fresh node --test green |
| 2 | Game JSON schema v1 + validator + size cap | PASS | schema tests 20; 12+ malformed named-code rejections |
| 3 | Pure sim run/gravity/jump coyote-buffer-variable/tile collision | PASS | sim tests 18; deterministic hash, one-way, coin/goal/hazard |
| 4 | Canvas renderer tile layers/camera/culling/parallax | PASS | renderer tests 11; 64x64 map culling bound asserted |
| 5 | Keyboard input arrows/WASD + jump | PASS | input tests 5; replay hash stable |
| 6 | Touch controls 48px/360px | PASS | touch tests 8; CSS min-height 48px, touch-action none |
| 7 | Editor paint/erase/fill 3 layers | PASS | editor tests; exact exported JSON, bounded fill |
| 8 | Entity palette types (10, +switch in Task 12 = 11), start unique | PASS | editor tests; Hindi palette labels |
| 9 | Undo/redo command stack | PASS | 20 actions undo/redo identical hash |
| 10 | Edit⇄Play toggle state reset | PASS | session tests 5; coin collected in play restored in edit |
| 11 | Coins/score, lives, timer, win/lose, respawn/checkpoint | PASS | gameplay tests; scripted win, hazard lives→checkpoint respawn→death, timer lose |
| 12 | Key+door, switch, moving/one-way platforms | PASS | gameplay tests; door blocks/opens keyId, switch toggles door/platform, platform carries player |
| 13 | Enemy patrol/chase/stomp deterministic | PASS | gameplay tests; patrol hash-stable, chase toward player, stomp+bounce, side-touch hurt |
| 14 | Hindi signboard/text cards + dialogue-lite | PASS | signboard tests 11; hi/en fallback, dismiss flow, XSS escaped |
| 15 | Jab/Agar/Toh rule-card builder UI | PASS | rules tests; builder API coin→door + app tap-to-add selects/sentence list |
| 16 | Rule interpreter whitelist, no eval | PASS | rules tests 13; malicious/unknown/__proto__ rejected, grep no eval/Function |
| 17 | Validator physics replay + reachability/key-before-door | PASS | validator tests 20; solvable PASS, walled goal + key-behind-door FAIL, deterministic |
| 18 | Validator spawn safety/fall/soft-lock/unreachable report | PASS | validator tests; enemy-on-spawn FAIL, pit soft-lock, unreachable listed hi/en |
| 19 | IndexedDB autosave + project list | PASS | storage tests 16; CRUD/rename/delete/autosave, memory fallback; real-browser IDB untested |
| 20 | JSON export/import sanitised round-trip | PASS | transfer tests 15; hash-identical round-trip, __proto__/oversize/hostile rejected |
| 21-30 | Share link, HTML export, PWA, i18n, templates, SFX, perf gate, pilot pack | PLANNED | WAVE1-PLAN.md |

Integration (11-20): demo level now showcases key+door, patrol enemy, switch+moving platform, checkpoint, signboard, timer/lives HUD, Jab/Agar/Toh rule (3 coins → +1 life), validator button (demo PASS, moving-platform-not-modeled warning), autosave + project list, JSON export/import, rule builder selects. Integration tests 5. Honest limits: real-browser IndexedDB untested in Node (fake-IDB + memory fallback tested), validator is physics approximation not proof (moving platforms/enemies not simulated), enemies float at spawn height (no gravity/walls), no share link/HTML export/PWA/templates/SFX yet (Tasks 21-30), not phone-tested on real device.

| Wave | Planned | PASS | REWORK | REJECT | Notes |
|---|---:|---:|---:|---:|---|
| 0 hunt | — | 0 counted | — | — | research only |
| 1 MVP slice | 30 | 20 | 0 | 0 | tasks 1-20 PASS, 183/183 tests |
| **Total** | | **20 / 100,000** | | | users 0, ₹0/₹0 |
