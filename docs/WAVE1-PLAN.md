# WAVE 1 PLAN — First 30 ledger tasks
MVP = 2D platformer only, one editor, one publish button, playable in browser, Hindi-first, offline, low-end phone. Free stack: vanilla JS + Canvas 2D, pure sim, IndexedDB, WebAudio synth, node:test, static hosting. No accounts/comments/Android/Steam. Each task: spec + deliverable + acceptance test + boss/co-boss PASS to count.

| # | Task | Acceptance test |
|---|---|---|
| 1 | Repo scaffold local: MIT licence, README hi/en, folders, node:test | Fresh copy → tests pass; licence present. No GitHub push yet (name+Captain+secret gate) |
| 2 | Game JSON schema v1 + validator + size cap | Valid fixture passes; 10 malformed rejected with named errors |
| 3 | Pure sim: run, gravity, jump (coyote, buffer, variable height), tile collision | Unit tests: land, wall stop, one-way platform, jump arc deterministic |
| 4 | Canvas renderer: tile layers, camera, culling, parallax | 64×64 map, only visible tiles drawn; DPR cap |
| 5 | Keyboard input arrows/WASD + jump | Held key continuous; scripted replay hash stable |
| 6 | Touch controls: left/right/jump buttons, 48px targets, 360px | Playable template on phone viewport, no scroll-jack |
| 7 | Editor paint/erase/fill, 3 layers | Painted tiles exact in exported JSON; fill bounded |
| 8 | Entity palette: start, coin, key, door, checkpoint, goal, hazard, enemy, moving platform, signboard | Each placeable; start unique |
| 9 | Undo/redo command stack | 20 actions undo/redo to identical JSON hash |
| 10 | Edit⇄Play toggle, state reset | Collect coin in Play, back to Edit coin restored |
| 11 | Coins/score, lives, timer, win/lose, respawn/checkpoint | Scripted playthrough win + hazard lose |
| 12 | Key+door, switch, moving/one-way platforms | Door blocks without key, opens with; platform carries player |
| 13 | Enemy behaviours patrol/chase/stomp | Deterministic tick tests; stomp defeats, side touch hurts |
| 14 | Hindi signboard/text cards + dialogue-lite | Text shows in selected language; dismiss resumes |
| 15 | Jab/Agar/Toh rule-card builder UI (tap-to-add) | Build "Jab coin mile Toh door khule" via UI only; plays |
| 16 | Rule interpreter whitelist, no eval | Malicious/unknown rules rejected; grep test no eval/Function |
| 17 | Validator: deterministic physics replay + reachability (spawn→goal, coins, key-before-door) | Solvable PASS; walled goal FAIL; key-behind-door soft-lock FAIL; same seed same verdict |
| 18 | Validator: spawn safety, fall/soft-lock, solution length, unreachable report | Enemy-on-spawn FAIL; unreachable coin listed |
| 19 | IndexedDB autosave + project list | Create→reload intact; rename/delete |
| 20 | JSON export/import sanitised | Round-trip hash identical; hostile/oversize rejected |
| 21 | Share link: compress JSON to URL hash + remix invitation | Fresh profile opens playable; over-cap warns; remix opens editor copy |
| 22 | Single-file HTML export ≤2MB typical, zero external requests | Plays offline network disabled; size report shown |
| 23 | PWA manifest + service worker | Airplane reload: editor/templates/projects work |
| 24 | i18n Hindi default + English + Hinglish, all strings | Switch re-renders; missing-key test fails; Devanagari 360px OK |
| 25 | Template 1: Monsoon Gali platformer (hi/en) + tutorial steps | Validator PASS; novice remix path <10 min in test script |
| 26 | Template 2: Haveli key-door escape, guard enemy | Validator PASS incl soft-lock; completable replay |
| 27 | Template 3: Bazaar coin-run, moving platforms | Validator PASS; solution length in band |
| 28 | WebAudio synth SFX: jump, coin, door, win, lose, tap | Each plays; mute respected; no audio files |
| 29 | Performance/accessibility gate: editor ≤1.5MB target, game ≤2MB, 30fps low-end profile, keyboard path, contrast | Measured table recorded; fail = fix before pilot |
| 30 | Pilot pack: landing/demo page, Hindi+English creator guide, honest board (0/100,000, users 0, ₹0), validation scorecard | First-timer follows guide to shared link; board matches LEDGER.md; no outreach sent |

Wave 1 exit = founding-pilot gate ready (PROJECT.md): 10 creators, ≥7 publish unaided <30min, ≥3 share/remix, ≥2 return, 1 paid commitment. No ledger scale/hosted tiers before gate.
