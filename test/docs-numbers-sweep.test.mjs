// Wave 24, Task 185: docs purane numbers sweep guard.
// Wave 27, Task 200: dobara sweep — RELEASE-CHECKLIST mein ledger 192 ke
// saath "(Waves 1–25)" stale mila (guard wave-range pakadta hi nahi tha),
// 1–26 fix + neeche wave-range aur 4-digit full-suite-count guard joda.
// Task 230 (Wave 33): chauthi sweep — Wave 32 growth se shell/export/
// boot size daave stale mile (608.8/858.8/89.2/91.3 KiB, LOAD-TIME
// 585,275 B, OFFLINE ~89 KiB, RELEASE headroom ~69), share range
// 849-1,480 (asal 1,482), README "3 templates" (asal 6) + heading
// Wave 1-4 scope, WIN-SHARE "wired nahi" (Wave 25 se wired),
// IDEA-LOCK/PROJECT "Nothing pushed yet" bina lock-time qualifier.
// Sab fix. Guard sakht: html mein wave-range/test-count bhi, saare
// md+html mein nonzero users/revenue daava mana, root md +
// .github templates sweep mein, aur size pins ab disk-naap se bandhe
// hain (neeche aakhri test) — src badle to docs dobara naapna padega,
// purana number chupke se current nahi rahega.
// COORDINATOR NOTE: board bump (ledger/wave/tests) par yahan
// CURRENT_LEDGER/CURRENT_TESTS/CURRENT_WAVE aur docs ke board daave
// saath badlo; size numbers merge ke samay dobara naapo (parallel
// kaam src badal sakta hai) — disk-naap test fail ho to wahi signal hai.
// Task 220: teesri sweep — md docs ke ledger/tests/wave daave current
// mile (coordinator 212 tak le aaya tha), par pilot-pack.html mein
// 117/100,000 (guard sirf .md dekhta tha) aur shell/export size daave
// stale mile (README 288.9/~103 KiB, PERF-GATE ~854/638.1/899.9 KiB,
// LOAD-TIME 594.3 KiB/37 requests, OFFLINE ~104 KiB, RELEASE "headroom
// patla"). Sab fix + neeche html sweep aur size-pin guard joda.
//
// Task 250 (Wave 37): chhathi sweep — PERF-GATE largest-template
// duplicate daava 99.8 KiB (asal 101.1, disk test sirf sahi number
// ki maujoodgi dekhta tha), PERF/LOAD header Wave 35 attribution
// (numbers Wave 36 ke), README "Wave 34 re-measure", Wave 35 docs
// ki supersede ho chuki seemaein bina note ke. Sab fix. Guard
// sakht: comma-form test-count ("1,972 tests") aur bare ledger
// form ("ledger 237", bina /100,000) bhi current pin se bandhe;
// baaki naye pins test/docs-stale-sweep-wave37.test.mjs mein.
//
// Task 260 (Wave 39): saatvi sweep — PERF/LOAD header par Wave 37
// attribution jabki table numbers Wave 38 integration re-naap ke
// the, README "Wave 37 re-measure" (99.8 KiB Wave 38 naap hai),
// aur Wave 37 docs (door-ghost/print-guard/open-card) bina
// supersede note ke jabki Wave 38 mein unke kinare fix/model
// badle. Sab fix. Guard sakht: size attribution header table ke
// sabse naye re-naap wave se bandha, per-module size disk-naap
// se, template ginati ke positive daave (chhah/six/6 validator-
// passed) TEMPLATES se, README entity-type ginati ENTITY_TYPES
// se, aur "tests pin N" form bhi current pin se. Is file ke apne
// purane comment (2031 pin, 212/Waves 1–31) bhi sach kiye.
//
// Task 270 (Wave 41): aathvi sweep — RELEASE-CHECKLIST par Wave 39
// naap attribution jabki 101.9 KiB Wave 40 re-naap hai (attribution
// guard PERF/LOAD/README tak hi tha), Wave 39 docs (count-form/
// door-id/lang-pages/print-layer) bina supersede note ke jabki
// Wave 40 mein unke kinare fix hue, is file ke apne header comment
// mein 252/2154/Waves 1–38 stale (coordinator constants badal gaya,
// comment reh gaya), aur STALE_LEDGER mein 257 gayab tha. Sab fix.
// Guard sakht: RELEASE attribution bhi re-naap wave se, Wave 39
// supersede note pin, header comment constants se bandha,
// STALE_LEDGER mein pichla board (CURRENT-5) hona hi chahiye.
//
// Task 300 (Wave 47): gyarahvi sweep — is header mein hi 287/2488
// stale mile (coordinator constants 292/2597 kar gaya, header ki do
// line reh gayin; guard sirf beech wali ledger line bandhta tha).
// Fix + header ke saare number constants se bandhe
// (test/docs-stale-wave47.test.mjs); Wave 44/45 docs par supersede
// note, SHARE table total label sach (demo samet).
//
// Current sach (coordinator board update par yahan bhi badlo — ledger,
// tests aur CURRENT_WAVE teeno; saath mein docs ke 357/Waves 1–59 daave
// aur neeche size pins):
//   ledger 357/100,000 PASS (Waves 1–59), tests 3224/3224,
//   users 0, revenue ₹0, cost ₹0.
// BOARD.md/README.md mein ledger+users+revenue chhapa hai; tests count
// wahan chhapa NAHI hai (sweep mein verify hua), isliye 3224 ka pin
// yahan CURRENT_TESTS constant mein hai aur neeche guard hai ki koi
// current doc usse alag test-count daava na kare.
//
// Historical docs mein us samay ke numbers SAHI hain — woh allowlist
// mein hain, unhe "fix" mat karo: retrospectives, NOVICE-AUDIT
// (Wave 5 audit + re-check snapshots 90/100), WAVE-B-MOD-ASKS
// (bheje gaye drafts ka record, 90), WAVE1/WAVE2-PLAN (shuruaat ke
// numbers), LEDGER.md (wave-dar-wave progression), PROJECT.md
// (lock-time board), CHANGELOG wave entries. BOARD-WEEKLY-SNAPSHOT /
// WEEKLY-SNAPSHOT-CRON mein 152 seed-row ka historical note hai
// ("/100,000" form mein nahi, isliye sweep pattern se bahar).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const CURRENT_LEDGER = 357;
const CURRENT_TESTS = 3224;
const CURRENT_WAVE = 59;

// Task 185 mein fix ki gayi files: purana stale number -> 192 (coordinator
// baad mein 212 tak le aaya; neeche check current pin se hota hai).
const FIXED_FILES = [
  "docs/CREATOR-GUIDE.md", // 117 -> 192
  "docs/FOLLOW-UP-TIMING-PLAN.md", // 117 -> 192
  "docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md", // 117 -> 192
  "docs/GODOT-SHOWCASE-DRAFT.md", // 117 -> 192
  "docs/PILOT-SCORECARD.md", // 117 -> 192
  "docs/TUTOR-CHECKLIST.md", // 117 -> 192
  "docs/PERF-GATE.md", // 132 -> 192
  "docs/PILOT-REPLY-PLAYBOOK.md", // 132 -> 192
  "docs/RESERVE-OUTREACH-PACK.md", // 132 -> 192
  "docs/RELEASE-CHECKLIST.md", // 100 -> 192; Wave 27 Task 200: Waves 1–25 -> 1–26
];
const STALE_LEDGER = [90, 100, 117, 132, 182, 192, 197, 202, 207, 212, 217, 222, 227, 232, 237, 242, 247, 252, 257, 262, 267, 272, 277, 282, 287, 292, 297, 302, 307, 312, 317, 322, 327, 332, 337, 342, 347, 352];

// Historical allowlist: file -> us samay ke sahi ledger numbers.
const HISTORICAL_LEDGER = {
  "docs/LEDGER.md": null, // wave progression, coordinator-owned; koi bhi purana number chalega
  "docs/PROJECT.md": new Set([10, 40]), // repo lock-time 10, staging scrubbed charter 40
  "docs/NOVICE-AUDIT.md": new Set([90, 100]),
  "docs/WAVE-B-MOD-ASKS.md": new Set([90]),
  "docs/WAVE1-PLAN.md": new Set([0]),
  "docs/WAVE2-PLAN.md": new Set([30]),
  "docs/RETROSPECTIVE-WAVE1-8.md": new Set([90, 100]),
  "docs/RETROSPECTIVE-WAVE9-14.md": new Set([100, 132]),
  "docs/RETROSPECTIVE-WAVE16-18.md": new Set([132, 152]),
  "docs/RETROSPECTIVE-WAVE19-21.md": new Set([152, 167]),
  "docs/RETROSPECTIVE-WAVE22-24.md": new Set([167, 182]),
  "docs/RETROSPECTIVE-WAVE25-27.md": new Set([182, 197]), // shuruaat 182, ant 197 (Wave 27 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE28-29.md": new Set([197, 202, 207]), // shuruaat 197, Wave 28 ant 202, ant 207 (Wave 29 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE30-31.md": new Set([207, 212, 217]), // shuruaat 207, Wave 30 ant 212, ant 217 (Wave 31 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE32-33.md": new Set([217, 222, 227]), // shuruaat 217, Wave 32 ant 222, ant 227 (Wave 33 ant, ab historical)
  "docs/DOCS-STALE-SWEEP-WAVE35.md": new Set([232]), // sweep ke samay ka board, integration par 237 hua
  "docs/DOCS-STALE-SWEEP-WAVE37.md": new Set([242]), // sweep ke samay ka board (Task 250), integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE39.md": new Set([252]), // sweep ke samay ka board (Task 260), integration par coordinator 257 karega
  "docs/DOCS-STALE-SWEEP-WAVE41.md": new Set([262]), // sweep ke samay ka board (Task 270), integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE43.md": new Set([272]), // sweep ke samay ka board (Task 280), integration par coordinator 277 karega
  "docs/DOCS-STALE-SWEEP-WAVE45.md": new Set([282]), // sweep ke samay ka board (Task 290), integration par coordinator 287 karega
  "docs/DOCS-STALE-SWEEP-WAVE47.md": new Set([292]), // sweep ke samay ka board (Task 300), integration par coordinator 297 karega
  "docs/DOCS-STALE-SWEEP-WAVE49.md": new Set([302]), // sweep ke samay ka board (Task 310), integration par coordinator 307 karega
  "docs/DOCS-STALE-SWEEP-WAVE51.md": new Set([312]), // sweep ke samay ka board (Task 320), integration par coordinator 317 karega
  "docs/DOCS-STALE-SWEEP-WAVE53.md": new Set([322]), // sweep ke samay ka board (Task 330), integration par coordinator 327 karega
  "docs/DOCS-STALE-SWEEP-WAVE55.md": new Set([332]), // sweep ke samay ka board (Task 340), integration par coordinator 337 karega
  "docs/DOCS-STALE-SWEEP-WAVE57.md": new Set([342]), // sweep ke samay ka board (Task 350), integration par coordinator 347 karega
  "docs/DOCS-STALE-SWEEP-WAVE59.md": new Set([352]), // sweep ke samay ka board (Task 360), integration par coordinator aage badhayega
  "docs/COUNT-RANGE-WAVE44.md": new Set([282]), // Wave 44 board-line uddharan, board bump par historical
  "docs/RETROSPECTIVE-WAVE34-35.md": new Set([227, 232, 237]), // shuruaat 227, Wave 34 ant 232, ant 237 (Wave 35 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE36-37.md": new Set([237, 242, 247]), // shuruaat 237, Wave 36 ant 242, ant 247 (Wave 37 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE38-39.md": new Set([247, 252, 257]), // shuruaat 247, Wave 38 ant 252, ant 257 (Wave 39 ant)
  "docs/COUNT-FORM-CLI-WAVE41.md": new Set([267]), // Wave 41 ant ka board-check output uddharan
  "docs/RETROSPECTIVE-WAVE40-41.md": new Set([257, 262, 267]), // shuruaat 257, Wave 40 ant 262, ant 267 (Wave 41 ant)
  "docs/RETROSPECTIVE-WAVE42-43.md": new Set([267, 272, 277]), // shuruaat 267, Wave 42 ant 272, ant 277 (Wave 43 ant)
  "docs/RETROSPECTIVE-WAVE44-45.md": new Set([277, 282, 287]), // shuruaat 277, Wave 44 ant 282, ant 287 (Wave 45 ant)
  "docs/RETROSPECTIVE-WAVE46-47.md": new Set([287, 292, 297]), // shuruaat 287, Wave 46 ant 292, ant 297 (Wave 47 ant)
  "docs/RETROSPECTIVE-WAVE48-49.md": new Set([297, 302, 307]), // shuruaat 297, Wave 48 ant 302, ant 307 (Wave 49 ant)
  "docs/RETROSPECTIVE-WAVE50-51.md": new Set([307, 312, 317]), // shuruaat 307, Wave 50 ant 312, ant 317 (Wave 51 ant)
  "docs/RETROSPECTIVE-WAVE52-53.md": new Set([317, 322, 327]), // shuruaat 317, Wave 52 ant 322, ant 327 (Wave 53 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE54-55.md": new Set([327, 332, 337]), // shuruaat 327, Wave 54 ant 332, ant 337 (Wave 55 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE56-57.md": new Set([337, 342, 347]), // shuruaat 337, Wave 56 ant 342, ant 347 (Wave 57 ant, ab historical)
};
// Historical test-count daave wali files (wave entries / shuruaat).
const HISTORICAL_TEST_COUNTS = new Set([
  "CHANGELOG.md",
  "docs/LEDGER.md",
  "docs/WAVE2-PLAN.md",
  "docs/RETROSPECTIVE-WAVE1-8.md",
  "docs/RETROSPECTIVE-WAVE9-14.md",
  "docs/RETROSPECTIVE-WAVE16-18.md",
  "docs/RETROSPECTIVE-WAVE19-21.md",
  "docs/RETROSPECTIVE-WAVE22-24.md",
  "docs/RETROSPECTIVE-WAVE25-27.md", // 1342/1419 merge-time counts, ant 1454 = current
  "docs/RETROSPECTIVE-WAVE28-29.md", // 1454/1507/1600 merge-time counts (Wave 29 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE30-31.md", // 1600/1680 merge-time counts (Wave 31 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE32-33.md", // 1680/1795 merge-time counts (Wave 33 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE34-35.md", // 1795/1862/1972 merge-time counts (Wave 35 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE36-37.md", // 1972/2031/2092 merge-time counts (Wave 37 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE38-39.md", // 2092/2154/2212 merge-time counts (Wave 39 ant)
  "docs/DOCS-STALE-SWEEP-WAVE37.md", // sweep ke samay ka tests pin 2031 (Task 260: "tests pin N" form guard mein aaya)
  "docs/DOCS-STALE-SWEEP-WAVE39.md", // sweep ke samay ka tests pin 2154, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE41.md", // sweep ke samay ka tests pin 2269, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE43.md", // sweep ke samay ka tests pin 2383, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE45.md", // sweep ke samay ka tests pin 2488, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE47.md", // sweep ke samay ka tests pin 2597, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE49.md", // sweep ke samay ka tests pin 2690, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE51.md", // sweep ke samay ka tests pin 2791, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE53.md", // sweep ke samay ka tests pin 2887, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE55.md", // sweep ke samay ka tests pin 2984, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE57.md", // sweep ke samay ka tests pin 3086, integration par coordinator aage badhayega
  "docs/DOCS-STALE-SWEEP-WAVE59.md", // sweep ke samay ka tests pin 3178, integration par coordinator aage badhayega
  "docs/EXPORT-SHRINK-WAVE55.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 55)
  "docs/EXPORT-DEGRADED-SFX-WAVE55.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 55)
  "docs/SHARE-LIPI-WAVE55.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 55)
  "docs/INPUT-SHORTCUT-WAVE55.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 55)
  "docs/EXPORT-DEGRADED-NOTICE-WAVE53.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 53)
  "docs/SHARE-ENCODED-WAVE53.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 53)
  "docs/INPUT-HOLDER-WAVE53.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 53)
  "docs/PRINT-P-BAND-WAVE53.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 53)
  "docs/SIM-INPUT-BOOLEAN-WAVE51.md", // sambandhit-batch subset count 158/158 pass, full-suite daava nahi (Wave 51, parallel doc)
  "docs/SIGNBOARD-CLAMP-WAVE45.md", // parallel Wave 45 doc ka beech-suite snapshot (2494 test), full-suite current daava nahi
  "docs/RETROSPECTIVE-WAVE44-45.md", // 2437/2488/2537 merge-time counts (Wave 45 ant)
  "docs/SIGNBOARD-STORED-WAVE46.md", // sambandhit-batch subset count 251/251 pass, full-suite daava nahi
  "docs/COUNT-FORM-WAVE39.md", // sambandhit-batch subset count 141/141 pass, full-suite daava nahi (Task 260 sweep ke dauraan parallel doc aaya)
  "docs/COUNT-FORM-WAVE40.md", // sambandhit-batch subset counts, full-suite daava nahi (Wave 40)
  "docs/ENTITY-ID-HUGE-WAVE40.md", // sambandhit-batch subset counts (Wave 40)
  "docs/LANG-GUARD-NEW-PAGE-WAVE40.md", // sambandhit-batch subset counts (Wave 40)
  "docs/PRINT-ESCAPED-WAVE40.md", // sambandhit-batch subset counts (Wave 40)
  "docs/COUNT-FORM-CLI-WAVE41.md", // sambandhit-batch subset counts (Wave 41, parallel doc)
  "docs/RULE-ENTITY-REF-WAVE41.md", // sambandhit-batch subset counts (Wave 41, parallel doc)
  "docs/RETROSPECTIVE-WAVE40-41.md", // 2212/2269/2317 merge-time counts (Wave 41 ant)
  "docs/RETROSPECTIVE-WAVE42-43.md", // 2317/2383/2437 merge-time counts (Wave 43 ant)
  "docs/RULE-DANGLING-WAVE42.md", // sambandhit-batch subset counts (Wave 42, parallel doc)
  "docs/LANG-ARIA-WAVE42.md", // sambandhit-batch subset counts (Wave 42, parallel doc)
  "docs/PRINT-ENCODING-WAVE42.md", // sambandhit-batch subset counts (Wave 42, parallel doc)
  "docs/COUNT-FORM-WAVE42.md", // sambandhit-batch subset counts (Wave 42, parallel doc)
  "docs/COUNT-FORM-WAVE43.md", // sambandhit-batch subset counts (Wave 43, parallel doc)
  "docs/SIGNBOARD-WARNING-WAVE47.md", // sambandhit-batch subset count 256/256 pass, full-suite daava nahi (Wave 47)
  "docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md", // sambandhit-batch subset count 110/110 pass, full-suite daava nahi (Wave 48)
  "docs/EXPORT-NOTICE-WAVE49.md", // sambandhit-batch subset count 190/190 pass, full-suite daava nahi (Wave 49)
  "docs/SIM-SEEMA-WAVE49.md", // sambandhit-batch subset count 260/260 pass, full-suite daava nahi (Wave 49)
  "docs/SHARE-PASTE-WAVE49.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 49)
  "docs/PRINT-NAMESPACE-WAVE49.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 49)
  "docs/RETROSPECTIVE-WAVE46-47.md", // 2537/2597/2642 merge-time counts (Wave 47 ant)
  "docs/RETROSPECTIVE-WAVE48-49.md", // 2642/2690/2735 merge-time counts (Wave 49 ant)
  "docs/EXPORT-STALE-WAVE50.md", // sambandhit-batch subset count 137/137 pass, full-suite daava nahi (Wave 50)
  "docs/SIM-BOOLEAN-WAVE50.md", // sambandhit-batch subset count 363/363 pass, full-suite daava nahi (Wave 50)
  "docs/SHARE-PASTE-WAVE50.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 50)
  "docs/PRINT-CROSS-NESTED-WAVE50.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 50)
  "docs/EXPORT-RUNTIME-FAIL-WAVE51.md", // sambandhit-batch subset counts, full-suite daava nahi (Wave 51)
  "docs/SHARE-DO-LINK-WAVE51.md", // sambandhit-batch subset count 135/135 pass, full-suite daava nahi (Wave 51)
  "docs/PRINT-ANNOTATION-WAVE51.md", // sambandhit-batch subset count 246/246 pass, full-suite daava nahi (Wave 51)
  "docs/RETROSPECTIVE-WAVE50-51.md", // 2735/2791/2838 merge-time counts (Wave 51 ant)
  "docs/SIM-SNAPSHOT-WAVE52.md", // sambandhit-batch subset count 155/155 pass, full-suite daava nahi (Wave 52)
  "docs/INPUT-BLUR-WAVE54.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 54)
  "docs/EXPORT-SHRINK-WAVE54.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 54)
  "docs/EXPORT-DEGRADED-CACHE-WAVE54.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 54)
  "docs/SHARE-ENCODED-WAVE54.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 54)
  "docs/RETROSPECTIVE-WAVE52-53.md", // 2887/2934 merge-time counts (Wave 53 ant)
  "docs/RETROSPECTIVE-WAVE54-55.md", // 2934/2984/3026 merge-time counts (Wave 55 ant)
  "docs/EXPORT-CSS-WAVE56.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 56)
  "docs/SFX-CRASH-WAVE56.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 56)
  "docs/SHARE-ANK-WAVE56.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 56)
  "docs/INPUT-FOCUS-WAVE56.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 56)
  "docs/EXPORT-CSS-LAYER-WAVE57.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 57)
  "docs/SFX-VOICE-WAVE57.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 57)
  "docs/SHARE-NUMBERING-WAVE57.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 57)
  "docs/FOCUS-TRAP-WAVE57.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 57)
  "docs/RETROSPECTIVE-WAVE56-57.md", // 3026/3086/3129 merge-time counts (Wave 57 ant, ab historical)
  "docs/EXPORT-CSS-UPPERCASE-WAVE58.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 58)
  "docs/SFX-MUSIC-VOICE-WAVE58.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 58)
  "docs/SHARE-CHIPKA-WAVE58.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 58)
  "docs/DIALOG-ESCAPE-WAVE58.md", // sambandhit-batch subset count, full-suite daava nahi (Wave 58)
]);

// Historical "Waves 1–N" range daave: file -> us samay ke sahi N.
// Current daava sirf Waves 1–41 ho sakta hai (Task 200 mein yahi fisla tha).
const HISTORICAL_WAVE_RANGES = {
  "docs/LEDGER.md": null, // wave progression, coordinator-owned
  "CHANGELOG.md": new Set([3, 8]), // 0.1.0 draft Waves 1–3, Wave 1–8 retrospective entry
  "docs/RETROSPECTIVE-WAVE1-8.md": new Set([8]),
  "docs/RETROSPECTIVE-WAVE9-14.md": new Set([14]),
  "docs/RETROSPECTIVE-WAVE16-18.md": new Set([18]),
  "docs/RETROSPECTIVE-WAVE19-21.md": new Set([21]),
  "docs/RETROSPECTIVE-WAVE22-24.md": new Set([24]),
  "docs/RETROSPECTIVE-WAVE25-27.md": new Set([24, 27]), // pichla retrospective 1–24, ye 1–27 (Wave 27 ant)
  "docs/RETROSPECTIVE-WAVE28-29.md": new Set([27, 29]), // pichla retrospective 1–27, ye 1–29 (Wave 29 ant)
  "docs/RETROSPECTIVE-WAVE30-31.md": new Set([29, 31]), // pichla retrospective 1–29, ye 1–31 (Wave 31 ant)
  "docs/RETROSPECTIVE-WAVE32-33.md": new Set([31, 33]), // pichla retrospective 1–31, ye 1–33 (Wave 33 ant)
  "docs/RETROSPECTIVE-WAVE52-53.md": new Set([51, 53]), // pichla retrospective 1–51, ye 1–53 (Wave 53 ant)
  "docs/DOCS-STALE-SWEEP-WAVE35.md": new Set([34]), // sweep ke samay ka wave-range
  "docs/DOCS-STALE-SWEEP-WAVE37.md": new Set([36]), // sweep ke samay ka wave-range, integration par 37 hua
  "docs/DOCS-STALE-SWEEP-WAVE39.md": new Set([38]), // sweep ke samay ka wave-range, integration par 39 hoga
  "docs/DOCS-STALE-SWEEP-WAVE41.md": new Set([38, 40]), // sweep ke samay ka wave-range (40) + purane stale comment ka uddharan (38), integration par 41 hoga
  "docs/DOCS-STALE-SWEEP-WAVE43.md": new Set([42, 43]), // sweep ke samay ka wave-range (42) + coordinator bump ka aage ka range (43)
  "docs/DOCS-STALE-SWEEP-WAVE45.md": new Set([44, 45]), // sweep ke samay ka wave-range (44) + coordinator bump ka aage ka range (45)
  "docs/DOCS-STALE-SWEEP-WAVE47.md": new Set([46, 47]), // sweep ke samay ka wave-range (46) + coordinator bump ka aage ka range (47)
  "docs/DOCS-STALE-SWEEP-WAVE49.md": new Set([48, 49]), // sweep ke samay ka wave-range (48) + coordinator bump ka aage ka range (49)
  "docs/DOCS-STALE-SWEEP-WAVE51.md": new Set([50, 51]), // sweep ke samay ka wave-range (50) + coordinator bump ka aage ka range (51)
  "docs/DOCS-STALE-SWEEP-WAVE53.md": new Set([52, 53]), // sweep ke samay ka wave-range (52) + coordinator bump ka aage ka range (53)
  "docs/DOCS-STALE-SWEEP-WAVE55.md": new Set([54, 55]), // sweep ke samay ka wave-range (54) + coordinator bump ka aage ka range (55)
  "docs/DOCS-STALE-SWEEP-WAVE57.md": new Set([56, 57]), // sweep ke samay ka wave-range (56) + coordinator bump ka aage ka range (57)
  "docs/DOCS-STALE-SWEEP-WAVE59.md": new Set([58, 59]), // sweep ke samay ka wave-range (58) + coordinator bump ka aage ka range (59)
  "docs/COUNT-RANGE-WAVE44.md": new Set([44]), // Wave 44 board-range uddharan, board bump par historical
  "docs/RETROSPECTIVE-WAVE34-35.md": new Set([33, 35]), // pichla retrospective 1–33, ye 1–35 (Wave 35 ant)
  "docs/RETROSPECTIVE-WAVE36-37.md": new Set([35, 37]), // pichla retrospective 1–35, ye 1–37 (Wave 37 ant)
  "docs/RETROSPECTIVE-WAVE38-39.md": new Set([37, 39]), // pichla retrospective 1–37, ye 1–39 (Wave 39 ant)
  "docs/RETROSPECTIVE-WAVE40-41.md": new Set([39, 41]), // pichla retrospective 1–39, ye 1–41 (Wave 41 ant)
  "docs/RETROSPECTIVE-WAVE42-43.md": new Set([41, 43]), // pichla retrospective 1–41, ye 1–43 (Wave 43 ant)
  "docs/RETROSPECTIVE-WAVE44-45.md": new Set([43, 45]), // pichla retrospective 1–43, ye 1–45 (Wave 45 ant)
  "docs/RETROSPECTIVE-WAVE46-47.md": new Set([45, 47]), // pichla retrospective 1–45, ye 1–47 (Wave 47 ant)
  "docs/RETROSPECTIVE-WAVE48-49.md": new Set([47, 49]), // pichla retrospective 1–47, ye 1–49 (Wave 49 ant)
  "docs/RETROSPECTIVE-WAVE50-51.md": new Set([49, 51]), // pichla retrospective 1–49, ye 1–51 (Wave 51 ant)
  "docs/RETROSPECTIVE-WAVE52-53.md": new Set([51, 53]), // pichla retrospective 1–51, ye 1–53 (Wave 53 ant)
  "docs/RETROSPECTIVE-WAVE54-55.md": new Set([53, 55]), // pichla retrospective 1–53, ye 1–55 (Wave 55 ant)
  "docs/RETROSPECTIVE-WAVE56-57.md": new Set([55, 57]), // pichla retrospective 1–55, ye 1–57 (Wave 57 ant)
};
// 4-digit "N tests/pass" = full-suite scale daava; 3-digit subset counts
// (107/227 tests pass) isse bahar hain. Historical snapshot allowlist:
const HISTORICAL_FULL_SUITE_COUNTS = {
  // Wave 26 audit ke beech ka snapshot: "usi samay chalaya jab doosre
  // kaam aadhe the: 1281 pass / 16 fail" — current daava nahi.
  "docs/SECURITY-AUDIT-WAVE26.md": new Set([1281]),
  "docs/TOUCH-AUDIT-WAVE28.md": new Set([1507]), // Wave 28 ant ka suite snapshot
  "docs/EDITOR-MEMORY-LEAK-AUDIT.md": new Set([1721]), // Wave 32 audit ke samay ka suite snapshot (parallel kaam chal raha tha)
};

const docFiles = [
  ...readdirSync(join(root, "docs"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => `docs/${f}`),
  // Task 230: root md + issue templates bhi sweep mein (pehle bahar the).
  ...readdirSync(root)
    .filter((f) => f.endsWith(".md"))
    .sort(),
  ...readdirSync(join(root, ".github/ISSUE_TEMPLATE"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => `.github/ISSUE_TEMPLATE/${f}`),
];

test("BOARD/README current numbers pin: 357/100,000, users 0, ₹0", () => {
  for (const rel of ["docs/BOARD.md", "README.md"]) {
    const text = read(rel);
    assert.ok(
      text.includes(`${CURRENT_LEDGER}/100,000`),
      `${rel} mein current ledger ${CURRENT_LEDGER}/100,000 nahi hai`,
    );
    assert.match(text, /\| Users \| 0 \|/, `${rel} users 0 pin toota`);
    assert.match(text, /\| Revenue \| ₹0 \|/, `${rel} revenue ₹0 pin toota`);
    assert.match(text, /\| Cost \| ₹0 \|/, `${rel} cost ₹0 pin toota`);
  }
});

test("current tests pin 3224 hai (docs mein chhapa nahi, daava bhi alag nahi)", () => {
  assert.equal(CURRENT_TESTS, 3224);
  // "N/N tests|pass" ya "tests N/N" form ka current daava sirf CURRENT_TESTS ho sakta hai.
  const claim = /\b(\d{3,4})\/(\d{3,4})\s+(?:tests?\s+)?pass\b|\btests?\s+(\d{3,4})\/(\d{3,4})\b/gi;
  for (const rel of docFiles) {
    if (HISTORICAL_TEST_COUNTS.has(rel)) continue;
    for (const m of read(rel).matchAll(claim)) {
      const n = Number(m[1] ?? m[3]);
      assert.equal(
        n,
        CURRENT_TESTS,
        `${rel} mein stale test-count daava: ${m[0]} (current ${CURRENT_TESTS})`,
      );
    }
  }
  // 4-digit "N tests" / "N pass" form bhi full-suite daava hai (Task 200).
  // Task 250: comma form ("1,972 tests") bhi full-suite daava hai —
  // pehle \d{4} pattern use pakadta hi nahi tha.
  const fullSuite = /\b(\d{4}|\d{1,2},\d{3})\s+(?:tests?\s+)?(?:pass|tests?)\b/gi;
  for (const rel of docFiles) {
    if (HISTORICAL_TEST_COUNTS.has(rel)) continue;
    for (const m of read(rel).matchAll(fullSuite)) {
      const n = Number(m[1].replace(",", ""));
      if (n === CURRENT_TESTS) continue;
      assert.ok(
        HISTORICAL_FULL_SUITE_COUNTS[rel]?.has(n),
        `${rel} mein stale full-suite daava: ${m[0]} (current ${CURRENT_TESTS}; ` +
          `historical snapshot hai to allowlist mein wajah ke saath daalo)`,
      );
    }
  }
});

test("fix ki gayi files mein current ledger hai, purana stale number nahi", () => {
  for (const rel of FIXED_FILES) {
    const text = read(rel);
    assert.ok(
      text.includes(`${CURRENT_LEDGER}/100,000`),
      `${rel} mein ${CURRENT_LEDGER}/100,000 nahi mila`,
    );
    for (const stale of STALE_LEDGER) {
      assert.ok(
        !text.includes(`${stale}/100,000`),
        `${rel} mein purana stale ${stale}/100,000 ab bhi hai`,
      );
    }
  }
});

test("saare docs sweep: N/100,000 aur Waves 1–N ya current hai ya historical allowlist", () => {
  for (const rel of docFiles) {
    const allowed = HISTORICAL_LEDGER[rel];
    for (const m of read(rel).matchAll(/\b(\d+)\s*\/\s*100,000\b/g)) {
      const n = Number(m[1]);
      if (n === CURRENT_LEDGER) continue;
      assert.ok(
        allowed === null || allowed?.has(n),
        `${rel} mein stale current number ${n}/100,000 ` +
          `(current ${CURRENT_LEDGER}; historical hai to allowlist mein wajah ke saath daalo)`,
      );
    }
    // "Waves 1–N" current range daava (Task 200: RELEASE-CHECKLIST 1–25 fisla tha).
    const allowedWaves = HISTORICAL_WAVE_RANGES[rel];
    for (const m of read(rel).matchAll(/\bWaves?\s+1\s*[-–—]\s*(\d+)\b/g)) {
      const n = Number(m[1]);
      if (n === CURRENT_WAVE) continue;
      assert.ok(
        allowedWaves === null || allowedWaves?.has(n),
        `${rel} mein stale wave-range daava: ${m[0]} ` +
          `(current Waves 1–${CURRENT_WAVE}; historical hai to allowlist mein wajah ke saath daalo)`,
      );
    }
    // Task 250: bare ledger form ("ledger 237", bina /100,000) bhi
    // current daava hai — pehle guard sirf N/100,000 dekhta tha.
    // Historical files (allowlist wali) aur snapshot seed-row note
    // (ledger 152, pehli asal row ka record) isse bahar hain.
    const bareSeed = {
      "docs/BOARD-WEEKLY-SNAPSHOT.md": new Set([152]),
      "docs/WEEKLY-SNAPSHOT-CRON.md": new Set([152]),
    };
    if (!(rel in HISTORICAL_LEDGER)) {
      for (const m of read(rel).matchAll(/\b[Ll]edger\s+(\d{2,3})\b(?!\s*\/)/g)) {
        const n = Number(m[1]);
        if (n === CURRENT_LEDGER) continue;
        assert.ok(
          bareSeed[rel]?.has(n),
          `${rel} mein stale bare-ledger daava: ${m[0]} (current ${CURRENT_LEDGER})`,
        );
      }
    }
  }
});

test("root html board lines bhi current hain (Task 220: pilot-pack 117 fisla tha)", () => {
  const htmlFiles = readdirSync(root).filter((f) => f.endsWith(".html"));
  assert.ok(htmlFiles.length >= 10, `html files mile: ${htmlFiles.length}`);
  for (const rel of htmlFiles) {
    for (const m of read(rel).matchAll(/\b(\d+)\s*\/\s*100,000\b/g)) {
      assert.equal(
        Number(m[1]),
        CURRENT_LEDGER,
        `${rel} mein stale ledger daava: ${m[0]} (current ${CURRENT_LEDGER})`,
      );
    }
    // Task 230: html mein wave-range daava bhi current ho (index.html
    // "Wave 1-35" pehle guard se bahar tha — board bump par fisal sakta tha).
    for (const m of read(rel).matchAll(/\bWaves?\s+1\s*[-–—]\s*(\d+)\b/g)) {
      assert.equal(
        Number(m[1]),
        CURRENT_WAVE,
        `${rel} mein stale wave-range daava: ${m[0]} (current Waves 1–${CURRENT_WAVE})`,
      );
    }
    // Task 230: html mein test-count daava bhi current ho.
    for (const m of read(rel).matchAll(/\b(\d{3,4})\/(\d{3,4})\s+(?:tests?\s+)?pass\b|\btests?\s+(\d{3,4})\/(\d{3,4})\b/gi)) {
      assert.equal(
        Number(m[1] ?? m[3]),
        CURRENT_TESTS,
        `${rel} mein stale test-count daava: ${m[0]} (current ${CURRENT_TESTS})`,
      );
    }
    // Task 250: html mein comma-form test-count bhi current ho.
    for (const m of read(rel).matchAll(/\b(\d{1,2},\d{3})\s+(?:tests?\s+)?(?:pass|tests?)\b/gi)) {
      assert.equal(
        Number(m[1].replace(",", "")),
        CURRENT_TESTS,
        `${rel} mein stale test-count daava: ${m[0]} (current ${CURRENT_TESTS})`,
      );
    }
  }
});

test("koi doc/html nonzero users/revenue daava nahi karta (Task 230)", () => {
  // Sach: users 0, revenue ₹0. Gate ke target (10 creators, 1 paid
  // commitment) is pattern se bahar hain. Historical docs mein bhi
  // hamesha 0 raha hai, isliye allowlist nahi hai — kabhi asal
  // nonzero aaye to board ke saath ye test jaan-bujhkar badlo.
  // [^\S\n] = sirf usi line ka space ("asal user\n1000 baar" jaisi
  // line-wrap par false positive nahi, Task 230 mein mila tha).
  const nonzero = [
    /\busers?[^\S\n]*[:=]?[^\S\n]+[1-9]\d*/i,
    /\b[1-9]\d*[^\S\n]+users?\b/i,
    /\brevenue[^\S\n]*[:=]?[^\S\n]+₹[^\S\n]*[1-9]/i,
    /₹[^\S\n]*[1-9][\d,]*[^\S\n]+revenue\b/i,
  ];
  const htmlFiles = readdirSync(root).filter((f) => f.endsWith(".html"));
  for (const rel of [...docFiles, ...htmlFiles]) {
    const text = read(rel);
    for (const re of nonzero) {
      const m = text.match(re);
      assert.ok(!m, `${rel} mein nonzero users/revenue daava: ${m?.[0]} (sach users 0, revenue ₹0)`);
    }
  }
});

// Task 220 size pins: shell/export ke current measured daave. Size
// badle to coordinator yahan aur docs dono mein naya naap likhe —
// purana number current bolkar chhapa na rahe.
const SIZE_PINS = {
  "docs/PERF-GATE.md": {
    must: ["598.6 KiB", "868.9 KiB", "177.7 KiB", "91.5 KiB", "93.5 KiB", "849–1,482"], // Wave 59 integration re-naap
    stale: ["600.7 KiB", "868.2 KiB", "178.4 KiB", "92.5 KiB", "94.5 KiB", "94.6 KiB", "605.3 KiB", "869.8 KiB", "181.1 KiB", "91.4 KiB", "93.4 KiB", "605.2 KiB", "869.7 KiB", "603.6 KiB", "869.0 KiB", "181.0 KiB", "855.9 KiB", "91.9 KiB", "93.9 KiB", "607.3 KiB", "866.2 KiB", "89.4 KiB", "185.2 KiB", "606.7 KiB", "863.9 KiB", "100.6 KiB", "102.7 KiB", "185.5 KiB", "615.3 KiB", "867.5 KiB", "104.8 KiB", "190.2 KiB", "615.4 KiB", "101.3 KiB", "103.4 KiB", "190.1 KiB", "617.8 KiB", "868.4 KiB", "100.9 KiB", "103.0 KiB", "193.9 KiB", "616.0 KiB", "867.8 KiB", "100.4 KiB", "102.4 KiB", "193.5 KiB", "617.1 KiB", "869.9 KiB", "103.9 KiB", "105.9 KiB", "196.2 KiB", "866.0 KiB", "614.2 KiB", "864.2 KiB", "103.6 KiB", "105.6 KiB", "198.2 KiB", "638.1 KiB", "899.9 KiB", "~854 KiB", "849–1,480", "627.1 KiB", "882.8 KiB", "611.0 KiB", "611.4 KiB", "863.6 KiB", "101.6 KiB", "201.0 KiB", "613.7 KiB", "867.2 KiB", "615.2 KiB", "868.7 KiB", "616.8 KiB", "870.6 KiB", "612.1 KiB", "865.9 KiB", "99.9 KiB", "102.0 KiB", "615.1 KiB", "869.6 KiB", "618.0 KiB", "872.6 KiB", "206.1 KiB", "613.9 KiB", "204.0 KiB", "100.1 KiB", "614.9 KiB", "100.0 KiB", "102.1 KiB", "194.1 KiB"], // Wave 45 sweep: Wave 44 naap stale
  },
  "README.md": {
    must: ["598.6 KiB", "868.9 KiB", "177.7 KiB", "91.5 KiB", "6 validator-passed templates"], // Wave 59 integration re-naap
    stale: ["600.7 KiB", "868.2 KiB", "178.4 KiB", "92.5 KiB", "605.3 KiB", "869.8 KiB", "181.1 KiB", "91.4 KiB", "605.2 KiB", "869.7 KiB", "603.6 KiB", "869.0 KiB", "181.0 KiB", "855.9 KiB", "91.9 KiB", "607.3 KiB", "866.2 KiB", "89.4 KiB", "606.7 KiB", "863.9 KiB", "100.6 KiB", "615.3 KiB", "867.5 KiB", "102.7 KiB", "615.4 KiB", "101.3 KiB", "617.8 KiB", "868.4 KiB", "100.9 KiB", "616.0 KiB", "867.8 KiB", "100.4 KiB", "617.1 KiB", "869.9 KiB", "103.9 KiB", "196.2 KiB", "866.0 KiB", "614.2 KiB", "864.2 KiB", "103.6 KiB", "198.2 KiB", "288.9 KiB", "~103 KiB", "3 validator-passed templates", "615.1 KiB", "869.6 KiB", "613.9 KiB", "100.1 KiB", "611.4 KiB", "614.9 KiB", "100.0 KiB", "863.6 KiB", "101.6 KiB"],
  },
  "docs/LOAD-TIME-BUDGET.md": {
    must: ["584,126 B (570.4 KiB)", "167,296 B (163.4 KiB)", "38 requests"], // Wave 59 integration boot re-naap
    stale: ["586,342 B", "167,970 B", "167,968 B", "590,921 B", "170,720 B", "589,205 B", "170,631 B", "584,016 B", "169,091 B", "592,308 B", "174,589 B", "591,708 B", "174,815 B", "600,476 B", "179,619 B", "600,520 B", "179,551 B", "597,846 B", "179,314 B", "595,979 B", "178,905 B", "596,947 B", "181,655 B", "593,095 B", "183,278 B", "589,989 B", "185,982 B", "603,950 B", "196,878 B", "608,567 B", "594.3 KiB", "37 requests", "585,275 B", "589,161 B", "592,387 B", "588,115 B", "192,468 B", "590,667 B", "193,270 B", "585,618 B", "187,577 B", "588,438 B", "188,518 B", "588,825 B", "188,679 B", "591,159 B", "189,707 B", "592,184 B", "190,182 B", "594,112 B", "190,887 B", "589,305 B", "188,658 B", "592,303 B", "189,619 B", "595,340 B", "190,668 B", "591,113 B", "188,454 B", "594,792 B", "179,552 B"],
  },
  "docs/OFFLINE-INSTALL-HINDI.md": {
    must: ["लगभग 92 KiB"], // Wave 59: demo export 91.5 KiB
    stale: ["लगभग 93 KiB", "लगभग 91 KiB", "लगभग 103 KiB", "लगभग 100 KiB", "लगभग 104 KiB", "लगभग 102 KiB", "लगभग 101 KiB", "लगभग 98 KiB", "लगभग 99 KiB"],
  },
  "docs/RELEASE-CHECKLIST.md": {
    must: ["headroom ~67 KiB"], // Wave 59: 160-93.5=66.5
    stale: ["headroom ~57 KiB hai", "headroom ~55 KiB hai", "headroom ~58 KiB hai", "headroom ~54 KiB hai", "headroom ~56 KiB hai", "headroom patla", "headroom ~65 KiB hai", "headroom ~66 KiB hai"],
  },
  // Task 230: Wave 28 ka +2 share table mein fisla tha.
  "docs/SHARE-COMPRESSION.md": {
    must: ["1,482", "7,280"],
    stale: ["| 1,480 |", "7,278"],
  },
  // Task 230: wired prompt ko "wired nahi" kehna stale daava tha.
  "docs/WIN-SHARE-PROMPT.md": {
    must: ["Wave 25 mein hi wired"],
    stale: ["prompt abhi\nwired nahi hai"],
  },
  // Task 230: lock-time header bina qualifier current daava lagta tha.
  "docs/IDEA-LOCK.md": {
    must: ["Lock-time record hai ye header"],
    stale: [],
  },
  "docs/PROJECT.md": {
    must: ["Lock-time charter board hai ye"],
    stale: [],
  },
};
test("shell/export size daave current pins par hain (Task 220)", () => {
  for (const [rel, pin] of Object.entries(SIZE_PINS)) {
    const text = read(rel);
    for (const s of pin.must) {
      assert.ok(text.includes(s), `${rel} mein current size pin "${s}" nahi hai`);
    }
    for (const s of pin.stale) {
      assert.ok(!text.includes(s), `${rel} mein stale size daava "${s}" ab bhi hai`);
    }
  }
});

// Task 230: size pins sirf string-pin nahi — disk se naap kar docs se
// milao. Src badle aur docs purane number par rahein to ye fail hoga
// (wahi stale-daava rokna hai); fail ho to PERF-GATE/README/LOAD-TIME
// dobara naap kar likho, pin chupke se mat ghatao. Naap ka tareeka
// test/perf-wave5.test.js jaisa hi hai (pilot-page modules shell se
// bahar, lazy modules initial se bahar par total mein andar).
test("shell/export size daave disk-naap se milte hain (Task 230)", async () => {
  const { gzipSync } = await import("node:zlib");
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const { buildExportHtml, EXPORT_REQUIRED_MODULES } =
    await import("../src/exporter.js");
  const { createDemoGame } = await import("../src/app.js");
  const { TEMPLATES } = await import("../src/templates.js");
  const buf = (rel) => readFileSync(join(root, rel));
  const pilotModules = new Set([
    "pilot-time-tracker.js", "scorecard-tally.js", "pilot-backup.js",
  ]);
  const allShell = [
    "index.html", "styles.css", "manifest.webmanifest", "icon.svg",
    "icon-192.png", "icon-512.png", "sw.js",
    ...readdirSync(join(root, "src")).sort()
      .filter((f) => f.endsWith(".js") && !pilotModules.has(f))
      .map((f) => `src/${f}`),
  ];
  const lazy = new Set(LAZY_SHELL_MODULES.map((n) => `src/${n}.js`));
  const initial = allShell.filter((f) => !lazy.has(f));
  const kib = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;
  const initialRaw = initial.reduce((s, f) => s + buf(f).length, 0);
  const initialGzip = initial.reduce(
    (s, f) => s + gzipSync(buf(f), { level: 9 }).length, 0);
  const totalRaw = allShell.reduce((s, f) => s + buf(f).length, 0);

  const jsModules = {};
  for (const n of [...EXPORT_REQUIRED_MODULES, "sfx"]) {
    jsModules[n] = read(`src/${n}.js`);
  }
  const sources = { css: read("styles.css"), jsModules };
  const demoBytes = buildExportHtml(createDemoGame(), sources).bytes;
  // tpl.game seedha (templateCopy remix naam/id jod deta hai, +72 B —
  // docs ke naap export-regression wale tareeke se hain).
  const largestBytes = Math.max(...TEMPLATES.map((tpl) =>
    buildExportHtml(JSON.parse(JSON.stringify(tpl.game)), sources).bytes));

  const perfGate = read("docs/PERF-GATE.md");
  const readme = read("README.md");
  const measured = [
    ["initial shell", kib(initialRaw)],
    ["initial gzip-sum", kib(initialGzip)],
    ["total shell", kib(totalRaw)],
    ["demo export", kib(demoBytes)],
    ["largest template export", kib(largestBytes)],
  ];
  for (const [label, value] of measured) {
    assert.ok(
      perfGate.includes(value),
      `PERF-GATE mein ${label} ka disk-naap ${value} nahi hai — docs stale hain, dobara naap kar likho`,
    );
  }
  for (const [label, value] of measured.filter(([l]) =>
    ["initial shell", "initial gzip-sum", "total shell", "demo export"].includes(l))) {
    assert.ok(
      readme.includes(value),
      `README mein ${label} ka disk-naap ${value} nahi hai — docs stale hain, dobara naap kar likho`,
    );
  }
});

// Task 260: size attribution bhi stale ho sakta hai — PERF/LOAD
// header Wave 37 bol raha tha jabki table numbers Wave 38
// integration re-naap ke the, README "Wave 37 re-measure" bol raha
// tha. Header ka pehla Wave table ke sabse naye re-naap wave se
// bandha hai: size dobara naapo to header saath badalna padega,
// aur header akele badlo to bhi fail hoga.
test("size attribution header table ke re-naap wave se mel khata hai (Task 260)", () => {
  const perf = read("docs/PERF-GATE.md");
  const waves = [...perf.matchAll(/Wave (\d+) re-naap/g)].map((m) => Number(m[1]));
  assert.ok(waves.length >= 3, "PERF-GATE table mein re-naap wave mile nahi");
  const latest = Math.max(...waves);
  for (const rel of ["docs/PERF-GATE.md", "docs/LOAD-TIME-BUDGET.md"]) {
    const line = read(rel).split("\n").find(
      (l) => /re-naap/.test(l) && /Wave \d+/.test(l),
    );
    assert.ok(line, `${rel} mein size attribution line nahi hai`);
    assert.equal(
      Number(line.match(/Wave (\d+)/)[1]),
      latest,
      `${rel} header attribution stale hai: "${line.trim()}" (table ka naap Wave ${latest} ka hai)`,
    );
  }
  const readmeWave = read("README.md").match(/Wave (\d+) re-measure/);
  assert.ok(readmeWave, "README mein export re-measure wave nahi hai");
  assert.equal(
    Number(readmeWave[1]),
    latest,
    `README export attribution stale hai: Wave ${readmeWave[1]} re-measure (naap Wave ${latest} ka hai)`,
  );
});

// Task 260: per-module size daave (PERF KiB list, LOAD byte list)
// disk se bandhe nahi the — app/sim wave35 guard mein the, baaki
// chupke se stale reh sakte the.
test("per-module size daave disk-naap se milte hain (Task 260)", () => {
  const perf = read("docs/PERF-GATE.md");
  const load = read("docs/LOAD-TIME-BUDGET.md");
  const kib = (b) => (b / 1024).toFixed(1);
  const fmt = (b) => b.toLocaleString("en-US");
  for (const name of ["rules", "share", "strings"]) {
    const bytes = readFileSync(join(root, `src/${name}.js`)).length;
    assert.ok(
      perf.includes(`src/${name}.js\` ${kib(bytes)} KiB`),
      `PERF-GATE mein src/${name}.js ka disk-naap ${kib(bytes)} KiB nahi hai — dobara naap kar likho`,
    );
  }
  for (const name of ["app", "rules", "share"]) {
    const bytes = readFileSync(join(root, `src/${name}.js`)).length;
    assert.ok(
      load.includes(`src/${name}.js\` ${fmt(bytes)} B`),
      `LOAD-TIME mein src/${name}.js ka disk-naap ${fmt(bytes)} B nahi hai — dobara naap kar likho`,
    );
  }
});

// Task 260: template ginati ka positive daava (chhah/six/6
// validator-passed) TEMPLATES se bandha nahi tha — saatva template
// judta to docs chupke se chhah bolte rehte. Sample-pack ke
// "2 template" jaise subset daave is pattern se bahar hain.
test("template ginati ke positive daave TEMPLATES se bandhe hain (Task 260)", async () => {
  const { TEMPLATES } = await import("../src/templates.js");
  const n = TEMPLATES.length;
  const wordCount = {
    teen: 3, three: 3, chhah: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8,
  };
  const currentDocs = [
    "README.md",
    "docs/CREATOR-GUIDE.md",
    "docs/ITCH-PAGE-DRAFT.md",
    "docs/CREATOR-GUIDE-VIDEO-SCRIPT.md",
    "docs/RELEASE-CHECKLIST.md",
    "docs/TEMPLATE-GALLERY.md",
    "docs/THEMES-MUSIC-DEVICE-RISK.md",
    "docs/SHARE-COMPRESSION.md",
  ];
  let claims = 0;
  for (const rel of currentDocs) {
    const text = read(rel);
    for (const m of text.matchAll(/(\d+) validator-passed templates/g)) {
      claims++;
      assert.equal(Number(m[1]), n, `${rel} mein stale template ginati: ${m[0]} (asal ${n})`);
    }
    for (const m of text.matchAll(
      /\b(teen|three|chhah|six|saat|seven|aath|eight)\s+(?:ready\s+)?templates?\b/gi,
    )) {
      claims++;
      assert.equal(
        wordCount[m[1].toLowerCase()],
        n,
        `${rel} mein stale template ginati: ${m[0]} (asal ${n})`,
      );
    }
  }
  assert.ok(claims >= 8, `template ginati daave mile hi nahi (${claims}) — pattern toota hai`);
});

// Task 260: README "11 entity types" daava ENTITY_TYPES se bandha
// nahi tha (error-code ginati wave35 guard mein pehle se bandhi hai).
test("README entity-type ginati ENTITY_TYPES se bandhi hai (Task 260)", async () => {
  const { ENTITY_TYPES } = await import("../src/schema.js");
  const m = read("README.md").match(/(\d+) entity types/);
  assert.ok(m, "README mein entity-type ginati daava nahi hai");
  assert.equal(
    Number(m[1]),
    ENTITY_TYPES.length,
    `README entity-type ginati stale hai: ${m[0]} (asal ${ENTITY_TYPES.length})`,
  );
});

// Task 260: "tests pin N" / "tests N" form guard se bahar tha —
// sweep docs yahi form istemaal karte hain, current doc mein purana
// pin chupke se reh sakta tha.
test("tests pin N form bhi current pin se bandha hai (Task 260)", () => {
  for (const rel of docFiles) {
    if (HISTORICAL_TEST_COUNTS.has(rel)) continue;
    for (const m of read(rel).matchAll(/\btests?\s+(?:pin\s+)?(\d{4}|\d{1,2},\d{3})\b/gi)) {
      assert.equal(
        Number(m[1].replace(",", "")),
        CURRENT_TESTS,
        `${rel} mein stale tests-pin daava: ${m[0]} (current ${CURRENT_TESTS})`,
      );
    }
  }
});

// Task 260: Wave 37 docs ke woh kinare jo Wave 38 mein fix/model
// badle, supersede note ke bina current seema lagte the.
test("Wave 37 docs Wave 38 fixon ke supersede note ke saath hain (Task 260)", () => {
  const pairs = [
    ["docs/DOOR-GHOST-WAVE37.md", "docs/DOOR-RESURRECT-WAVE38.md"],
    ["docs/PRINT-GUARD-CSS-WAVE37.md", "docs/PRINT-CASCADE-WAVE38.md"],
    ["docs/OPEN-CARD-LANGUAGE-WAVE37.md", "docs/CARD-LANG-ATTRIBUTE-WAVE38.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 39 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
  }
});

test("Wave 39 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 260)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE39.md");
  assert.ok(doc.includes("users 0") && doc.includes("revenue ₹0"));
  assert.ok(doc.includes("UNTESTED"));
  for (const rel of ["README.md", "docs/BOARD.md", "index.html", "pilot-pack.html"]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});

// Task 270: RELEASE-CHECKLIST ka naap attribution guard se bahar tha
// — Wave 39 naap likha raha jabki 101.9 KiB Wave 40 re-naap hai.
test("RELEASE naap attribution re-naap wave se mel khata hai (Task 270)", () => {
  const perf = read("docs/PERF-GATE.md");
  const latest = Math.max(
    ...[...perf.matchAll(/Wave (\d+) re-naap/g)].map((m) => Number(m[1])),
  );
  const m = read("docs/RELEASE-CHECKLIST.md").match(/Wave (\d+) naap: sabse bada/);
  assert.ok(m, "RELEASE-CHECKLIST mein naap attribution nahi hai");
  assert.equal(
    Number(m[1]),
    latest,
    `RELEASE attribution stale hai: Wave ${m[1]} naap (naap Wave ${latest} ka hai)`,
  );
});

// Task 270: Wave 39 docs ke woh kinare jo Wave 40 mein fix hue,
// supersede note ke bina current seema lagte the.
test("Wave 39 docs Wave 40 fixon ke supersede note ke saath hain (Task 270)", () => {
  const pairs = [
    ["docs/COUNT-FORM-WAVE39.md", "docs/COUNT-FORM-WAVE40.md"],
    ["docs/DOOR-ID-REUSE-WAVE39.md", "docs/ENTITY-ID-HUGE-WAVE40.md"],
    ["docs/LANG-ATTRIBUTE-PAGES-WAVE39.md", "docs/LANG-GUARD-NEW-PAGE-WAVE40.md"],
    ["docs/PRINT-LAYER-WAVE39.md", "docs/PRINT-ESCAPED-WAVE40.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 41 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
  }
});

// Task 270: is file ka apna header comment constants se bandha nahi
// tha — coordinator board bump par constants badle, comment mein
// 252/2154/Waves 1–38 stale reh gaya. STALE_LEDGER mein pichla
// board (257) bhi gayab tha.
test("guard header comment aur STALE_LEDGER constants se bandhe hain (Task 270)", () => {
  const self = read("test/docs-numbers-sweep.test.mjs");
  assert.ok(
    self.includes(
      `ledger ${CURRENT_LEDGER}/100,000 PASS (Waves 1–${CURRENT_WAVE}), tests ${CURRENT_TESTS}/${CURRENT_TESTS}`,
    ),
    "header comment ka current-sach constants se mel nahi khata — board bump par comment bhi badlo",
  );
  assert.ok(
    STALE_LEDGER.includes(CURRENT_LEDGER - 5),
    `STALE_LEDGER mein pichla board ${CURRENT_LEDGER - 5} nahi hai`,
  );
  assert.ok(
    !STALE_LEDGER.includes(CURRENT_LEDGER),
    "STALE_LEDGER mein current board galti se hai",
  );
});

test("Wave 41 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 270)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE41.md");
  assert.ok(doc.includes("users 0") && doc.includes("revenue ₹0"));
  assert.ok(doc.includes("UNTESTED"));
  for (const rel of ["README.md", "docs/BOARD.md", "index.html", "pilot-pack.html"]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});
