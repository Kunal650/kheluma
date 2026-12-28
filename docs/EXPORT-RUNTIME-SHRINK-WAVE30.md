# Kheluma — Export Runtime Shrink (Wave 30, Task 211)

2026-12-28, dev VM (Node v24.22.1, shared/throttled — timing ranges
hain, byte sizes deterministic hain). `docs/PERF-REMEASURE-WAVE29.md`
ke flag par kaam: single-file export runtime Task 51 shrink ke baad
~40 KiB badh gaya tha, 160 KiB gate se sirf ~15 KiB headroom bacha
tha.

**Real phone: UNTESTED.** Saare numbers Node/files is VM par hain.
Phone par export time, load time ya play feel naapa nahi gaya, claim
bhi nahi hai. Users 0, revenue ₹0, cost ₹0.

## Verdict pehle

- **Demo export 146,626 B (143.2 KiB) → 91,363 B (89.2 KiB)**,
  −55,263 B (−37.7%). Gzip 42,225 → 26,333 B.
- **Sabse bada template (pahadi-rasta) 148,713 → 93,450 B
  (91.3 KiB).** 160 KiB gate se headroom ~15 KiB → ~69 KiB.
- **Dense bada map export 170,858 → 115,595 B**, gzip
  44,866 → 28,874 B (budget re-tighten: 185→128 KiB raw,
  50→33 KiB gzip, `test/perf-remeasure.test.mjs`).
- **Behaviour same:** purane vs naye export ko fake DOM mein boot
  karke scripted keys (right/jump/stop/signboard dismiss/left/
  restart) chalaye — hi/en/hinglish teeno mein status/card/touch/
  restart trace byte-identical. Existing export tests pass, zero
  external requests, game JSON/hash wala rasta chhua hi nahi
  (sim.js untouched).
- **Naya guard:** `test/export-shrink.test.mjs` demo + 6 templates
  ko 100 KiB par pin karta hai (sabse bade se ~9 KiB headroom) —
  runtime growth ab pehle yahan fail karega, 160 KiB gate chupke
  se nahi khayega.

## Naap table (pehle → baad)

| Export | Pehle | Baad | Gzip pehle → baad |
| --- | ---: | ---: | ---: |
| demo | 146,626 B (143.2 KiB) | 91,363 B (89.2 KiB) | 42,225 → 26,333 B |
| monsoon-gali | 147,172 B | 91,909 B (89.8 KiB) | — |
| haveli-escape | 147,773 B | 92,510 B (90.3 KiB) | — |
| bazaar-coin-run | 148,591 B | 93,328 B (91.1 KiB) | — |
| school-ki-chhat | 147,215 B | 91,952 B (89.8 KiB) | — |
| mela-ki-raat | 148,005 B | 92,742 B (90.6 KiB) | — |
| pahadi-rasta | 148,713 B (145.2 KiB) | 93,450 B (91.3 KiB) | 42,508 → 26,610 B |
| dense bada (48×16) | 170,858 B (166.9 KiB) | 115,595 B (112.9 KiB) | 44,866 → 28,874 B |
| External requests | 0 | 0 | — |

Module contribution (module ko stub se badal kar naapa gaya, takreeban):
strings ~24.0 KiB → ~0.8 KiB, rules ~28.5 → ~15.4 KiB,
schema ~11.9 → 0, signboard ~7.6 → ~4.0 KiB. Sim (~18.7 KiB),
renderer (~12.5 KiB), sfx (~9.4 KiB) aur styles.css (~11.4 KiB)
lagbhag waise ke waise hain — woh asal player code hai.

Export time is VM par warm ~0.5 s → ~0.6 s (shrink passes ka kharcha;
ranges noisy hain, doosri waves saath chal rahi thi). Phone par
UNTESTED.

## Kya kaata (sirf `src/exporter.js`, export-time passes)

Runtime modules (sim/rules/strings/...) bilkul nahi chhue — editor
behaviour par zero asar. Exporter ab inline karne se pehle teen
pass chalata hai (`shrinkRuntime`):

1. **Unreachable pure module drop.** Player jo module kabhi nahi
   pahunchta (bootstrap ke `M.<mod>` refs + import graph) aur jiska
   top level sirf declarations hai, woh inline hi nahi hota —
   aaj schema (validateGame/parse/serialize editor ke kaam ke hain,
   player game JSON pehle se sanitised leta hai). Jiska top level
   statements chalata hai woh hamesha inline hota hai, reachable ho
   ya na ho (probe-module test barkarar). External-ref scan ab bhi
   har provided module par chalta hai — drop hone wala module bhi
   `fetch()` rakhe to export reject hoga.
2. **Dead declaration elimination.** Top-level function, ya
   side-effect-free initializer wala const/let/var, jo kept roots
   (bootstrap/imports se consumed exports, statement references,
   classes, impure initializers) se reachable nahi, woh kat jata
   hai; unused export entries aur import bindings bhi. Isse
   rule-editor drafts/forms/sentences, signboard editing/dialogue,
   replay helper, string-audit helpers gaye. Comment/string mein
   naam aana use nahi gina jata (eval/Function external-ref scan
   mein banned hai); template `${...}` ke andar ka use gina jata
   hai. Span provable na ho (multi-declarator, ASI-terminated) to
   declaration kabhi nahi kat-ti.
3. **strings ROWS slim.** Player STRINGS ke sirf 5 keys padhta hai
   (`score/won/dead/restart/sound`, bootstrap ke `S.*`). Jab koi
   inlined module strings se STRINGS/t/etc. import nahi karta,
   ROWS unhi 5 keys tak slim ho jata hai — teeno languages, exact
   values (dead text ka lamba wala version bhi byte-exact pin hai
   guard test mein). Koi module STRINGS import kare to slim band,
   poori table jaati hai (guard test).

Minifier ka lexer (`tokenizeJs`) ab shrink passes bhi share karte
hain; minify output unchanged (export tests + trace compare).

## Shell cost (sach)

Shrink code exporter mein rehta hai: `src/exporter.js`
39,845 → 52,562 B (+12.7 KiB, lazy module hai, boot par load nahi
hota). Total shell 899.8 KiB, 920 KiB cap se headroom
~33 KiB → 20.2 KiB — `test/perf-wave5.test.js` ka ≥20 KiB gate
pass hai, par patla hai. Aage shell growth aaye to pehle yahi
bite karega; coordinator chahe to shell shrink alag task bane.
Trade saaf hai: har shared game file −55 KiB, editor precache
ek baar +12.7 KiB (gzip mein isse kam).

## Risk / bacha hua dead weight

- **Bootstrap form bandha hai:** keep-sets `M.<mod>.<name>` refs se
  bante hain. Bootstrap mein aliasing (`var R = M.renderer`) ya
  computed access (`M[name]`) aaya to dead-code galat kat sakta
  hai — comment mein likha hai, guard test player markers +
  boot HUD pin karta hai, par aliasing wala change review mein
  pakadna hoga.
- **Conservative keeps:** `SIGNBOARD_EDIT_LABELS` (~3.5 KiB raw)
  ab bhi jaata hai kyunki uske initializer mein arrow-function
  values hain aur purity scan unke body ke calls dekh kar ruk
  jata hai. Classes kabhi nahi kat-ti. Ye jaan-bujh kar hai —
  galat kaatne se bada nuksan hai.
- **CSS nahi kaata:** styles.css editor stylesheet hai (~11.4 KiB
  contribution); player-only selectors chhantna visual-risk wala
  hai aur ab zaroorat bhi nahi (headroom ~69 KiB). Aage chahiye
  to alag task.
- **Custom runtime sources:** jo caller apne modules deta hai,
  unpar bhi yahi passes chalte hain. Statement wala module hamesha
  chalega; declaration-only unreachable module drop hoga — ye
  pehle se behaviour change hai, guard test mein pin hai.
- Real phone par export time/load UNTESTED hai, upar likha hai.
