# WAVE 2 — Hardening + Pilot Readiness (Tasks 31-40)

Kunal: "keep working" 2026-12-28. Co-boss rule: big scale waits pilot proof.
NO new genres/accounts/hosting/subscriptions. Hardening + pilot readiness only.
Board at start: 30/100,000 PASS, users 0, revenue ₹0, cost ₹0, tests 273/273.
Pilot Wave A sent 5/5 tutors, awaiting replies. Wave B drafts prepared, NOT sent.

| # | Task | Acceptance |
|---|---|---|
| 31 | PNG icons 192/512 from original art + manifest | icon-192.png + icon-512.png valid PNG, correct dims, maskable entry, manifest lists them, SW precaches, tests parse PNG headers + manifest |
| 32 | Real-browser IDB + PWA offline verification harness | verify.html page: runs IDB save/load/delete, SW registration/cache checks, offline reload checklist Hindi/English, honest pass/fail display; Node tests for harness logic; real-browser result labelled UNTESTED until run on device |
| 33 | Exported player language follows game/editor lang | exporter takes lang hi/en/hinglish, exported UI strings in that lang, fallback hi, tests assert strings per lang + zero external |
| 34 | Rule builder param form | builder UI/API choose numeric params (coin count, lives, time) + target where relevant, validated ranges, sentence updates, tests |
| 35 | Enemy gravity/walls; platform-into-wall; door-closes-on-player | sim fixes + tests: enemy falls/lands/turns at wall, platform carry stops at wall no embed, door closing pushes/holds safely no crush-embed |
| 36 | Validator moving-platform modelling | validator models platform path reachability (boarding/alighting windows), Bazaar warning reduced/removed only if truly modelled, tests solvable-via-platform PASS + unreachable still FAIL |
| 37 | Share QR offline own implementation | QR encoder from scratch (byte mode, EC level M), renders SVG/canvas, tests: known vectors/format info, share link payload round-trip structure; no external service/deps |
| 38 | Accessibility audit fixes | aria-labels on controls/canvas, prefers-reduced-motion support, colour-blind safe palette option toggle persisted, tests strings/CSS/contrast |
| 39 | Pilot session kit docs | printable Hindi one-page creator handout + tutor checklist in docs/, CC BY note, print CSS, honest prototype/consent/safeguarding lines |
| 40 | Wave B mod-ask pack | docs/WAVE-B-MOD-ASKS.md exact per-community drafts (GameDev India, Godot India, r/GameDevelopersOfIndia, Indian Scratchverse), rules-first, DO NOT SEND; approval checklist |

Rules: vanilla JS, no deps, Hindi-first, tests every code task, full suite green,
ledger/board updated only for PASS, secret scan clean, no personal material,
no outreach/posting/joining, no income promise, maker never play-and-earn.
