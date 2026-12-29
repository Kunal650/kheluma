# Sim Input Boolean Aur — Wave 51 Task 318

> **Wave 53 sweep note:** snapshot aur input-holder ke kinare
> Wave 52 Task 323 mein aage band hue
> (`docs/SIM-SNAPSHOT-WAVE52.md`): keyboard+touch ek hi action
> par ek chhodne se doosra daba bhi band ho jaata tha — ab har
> source ka apna holder hai; snapshot ke baad mutation, frozen/
> sealed, palatne wala proxy bhi pin hue. Normal hash waisa hi
> hai. Ye doc us samay ka record hai. Real phone ab bhi
> UNTESTED hai.

Wave 50 (`docs/SIM-BOOLEAN-WAVE50.md`) mein input `'false'`/1/object
dabaa maana jaana fix hua tha. Is wave mein keyboard/touch/replay/
export player ke bache input roop: poora input string/number/null/
array, throwing/mutating getter, frozen/kharab state, left+right ek
saath, jump held vs tap, input object mutation. Niyam wahi: kharab
input se jhoothi jeet/god-mode/hang na ho, normal input ka
simHash/behaviour byte-identical, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-input-boolean-wave51.test.mjs`, 9 test, 9/9 pass; saath
mein sim-boolean-wave50 + sim-seema-more + sim-coord-wave48 +
sim-dt-wave47 + sim + sim-hardening + gameplay + input + touch +
touch-audit-wave28 + wave8-touch-hinglish + session + exporter +
export-play-sim + export-regression 158/158 pass). Board/ledger/
README numbers is task mein nahi chhue — coordinator integrate
karega. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Throwing getter/proxy input (`src/sim.js` `stepSim`) | `stepSim` throw karta tha, tick bhi nahi badhta tha — app/export frame loop mein `requestAnimationFrame` dobara register hone se pehle throw, khel ruk jaata (hang) | Input ek baar snapshot: har field sirf asal `true`, throw par woh field `false`, baaki field kaam karte hain; tick chalta hai |
| Mutating getter, bada `dt` | Har substep input dobara padhta tha — ek hi frame ke 30 substep mein disha right se left ho sakti thi, replay/frame nondeterministic | Snapshot ek baar per `stepSim` call, har field ek hi read; poora frame ek disha, control hash ke barabar |
| Keyboard frozen/kharab state (`src/input.js` `attachKeyboard`) | Frozen state par keydown/keyup handler `TypeError` throw karta tha; null/string/number state par bhi | Kharab state andar ke fresh state par, frozen par write chup-chaap skip; normal state waisa hi boolean |
| Touch frozen/kharab state (`src/touch.js` `bindTouchButtons`) | Frozen par press, string/number par bind hi throw karta tha | Wahi write guard bind/press/release/unbind par; kharab purane maan (`'false'`/1/object) bind par `false` |
| `keyToAction` non-string code | Null-proto object code par `TypeError` (primitive conversion) | Non-string code `null`; `'__proto__'`/`'constructor'` bhi `null` |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Poora input kharab roop | `'right'`/1/`true`/null/undefined/bigint/symbol/`['right']`/`[true]` — chalna/kudna/jeet nahi, tick chalta hai; extra `fly`/`god`/`won`/`lives` field ignore |
| Array/function par asal `true` prop | Object jaisa chalta hai (input contract `{left,right,jump}` prop hi hai) — god-mode nahi, pin hai |
| Input mutation | `stepSim` input object mutate nahi karta; frozen input asal `true` par chalta hai; tick ke beech caller mutation normal hai (keyboard/touch wahi karte hain) |
| Left+right ek saath | `vx` 0, jagah/facing nahi badalte; keyboard par ek chhodo to doosra chalta hai; touch ek action ke do holder — ek chhodo to daba rehta hai |
| Jump held vs tap | Held 240 tick mein ek hi kood, landing par auto-kood nahi; tap apex held se chhota; chhodkar dobara dabao to phir kood; beech-kood `jump='false'` release (cut) hai, atka held nahi; state `jumpHeld='false'` kood nahi rokta |
| Jump toggle getter | Har tick on/off apex held se zyada nahi (udaan nahi); input band to zameen par wapas |
| Replay | Non-array script `TypeError` (design); kharab entries (null/string/number/`'false'`/throwing getter) replay nahi todte; hash deterministic aur manual `stepSim` run ke barabar |
| Export player | Export bundle wahi sim/input/touch source leta hai: exported `stepSim` throwing getter par hang nahi, exported keyboard/touch frozen state throw nahi karta, normal script par exported state ka hash src ke barabar (bundle mein `simHash` tree-shake hota hai, isliye src hash dono state par lagaya) |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48/49/50 pin ke barabar |

## Seema / note

- Snapshot sirf `stepSim` ke andar hai; asal caller (keyboard/
  touch/app/exporter) plain boolean object bhejte hain aur frame
  ke beech synchronous mutation hota hi nahi, isliye normal
  vyavhaar/hash byte-identical hai.
- Frozen state par input chup-chaap nahi lagta — yeh jaan-boojh
  kar hai: throw se khel rukne se behtar hai ki kharab state par
  dabaa na maana jaaye. Asal app state frozen kabhi nahi hota.
- Asal phone vyavhaar **UNTESTED** hai; jaanch Node test hai,
  export jaanch fake-DOM probe boot hai.

## Chhue gaye file

- `src/sim.js` — `snapshotInput` (ek baar, sirf asal `true`,
  throw par `false`), `stepSim` snapshot substeps ko deta hai
- `src/input.js` — `keyToAction` non-string guard,
  `attachKeyboard` kharab/frozen state write guard
- `src/touch.js` — `bindTouchButtons` kharab/frozen state write
  guard (bind/press/release/unbind)
- `test/sim-input-boolean-wave51.test.mjs` — naya, 9 test
- `docs/SIM-INPUT-BOOLEAN-WAVE51.md` — ye doc
