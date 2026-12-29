# Sim Snapshot Aur — Wave 52 Task 323

> **Wave 53 sweep note:** upar "coordinator integrate karega"
> integration se pehle ki haalat hai — Wave 52 integration ho
> gaya hai, current board `docs/BOARD.md` par hai, aur yahan
> likha sabse bada export naap `docs/PERF-GATE.md` ke Wave 52
> re-naap se mel khata hai (pin nahi badhaya). Ye doc us samay
> ka record hai. Real phone ab bhi UNTESTED hai.

Wave 51 (`docs/SIM-INPUT-BOOLEAN-WAVE51.md`) mein `snapshotInput`
aaya tha: har field sirf asal `true`, ek read, throw par `false`.
Is wave mein snapshot ke aur kinare: snapshot ke baad input
badalna, frozen/sealed input, proxy jo har get par alag jawab de,
getter jo doosre field ko badle, snapshot object khud,
keyboard+touch dono ek saath, exporter ke andar wahi vyavhaar.
Niyam wahi: kharab input se jhoothi jeet/god-mode/hang na ho,
normal input ka simHash/behaviour byte-identical, ank Latin,
sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-snapshot-wave52.test.mjs`, 9 test, 9/9 pass; saath
mein sim-input-boolean-wave51 + sim-boolean-wave50 + sim-seema-more
+ sim-coord-wave48 + sim-dt-wave47 + sim + sim-hardening +
gameplay + input + touch + touch-audit-wave28 + wave8-touch-hinglish
+ session + exporter + export-play-sim + export-regression +
export-shrink kul 155/155 pass, app + integration 9/9 pass).
Board/ledger/README numbers is task mein nahi chhue — coordinator
integrate karega. Push/commit nahi kiya. Export size pin nahi
badhaya: sabse bada export 105,842 B, 106 KiB pin se 2,702 B
neeche (export-shrink pass).

## Jaanch ka natija: asal bug mila, fix hua

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Keyboard+touch ek hi state, ek hi action (`src/app.js`/`src/exporter.js` dono ek `input` baantte hain) | Keyboard se right daba ho aur touch right press+release ho to `right=false` — daba hua keyboard bhi band, khiladi ruk jaata. Ulta bhi waisa hi. Touch unbind bhi keyboard ka daba kaat deta tha | Saajha holder registry (`src/input.js` `setInputHeld`, state par WeakMap): har source apna holder, aakhiri chhode tabhi band. State ka roop `{left,right,jump}` hi rehta hai, holder state par nahi likha jaata |
| Do key ek hi action (ArrowRight+KeyD) | Ek key chhodo to doosri dabi hui bhi band | Har key apna holder; key repeat holder nahi badhata; bina dabaye keyup doosre ka holder nahi kaatta |

`src/touch.js` ab `setInputHeld` `src/input.js` se leta hai (pehle
touch ke apne holder the, keyboard ke koi nahi). Exporter bundle
mein touch->input import sahi bandhta hai — exported
keyboard+touch cross-holder test iska saboot hai. App ka
unbind/rebind (language badalna) keyboard daba nahi kaatta, aur
rebind ki normalization bhi nahi.

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Snapshot ke baad mutation | Aakhiri read (jump getter) backing ke saare field palat de to bhi is frame ke 30 substep purane snapshot par, hash control ke barabar; agla frame naya snapshot leta hai. Caller call ke baad badle to pichhla hash nahi badalta, agla frame naye maan par (keyboard waisa hi). `stepSim` input ko na mutate karta hai na freeze |
| Frozen/sealed input | Frozen, sealed, preventExtensions, frozen/sealed getter, non-writable prop — asal `true` chalta hai. Revoked proxy: throw/hang nahi, tick chalta hai, chalna nahi. Sealed state par keyboard+touch cross-holder kaam karta hai; frozen state par daba nahi lagta, throw bhi nahi (Wave51 niyam) |
| Proxy har get par alag jawab | Bade `dt` par bhi har field ek hi read (kul 3), poora frame ek disha, hash control ke barabar. Frame-dar-frame palatne wala proxy deterministic (do run hash barabar), jeet/hang nahi. Har get `true` to left+right cancel. Sirf jump get throw kare to right chalta hai |
| Getter doosre field ko badle | Padha ja chuka field baad ke getter se nahi badalta (right getter `backing.left` band kare, snapshot mein left+right dono, cancel). Getter badalkar throw kare: apna field `false`, badla hua field chalta hai |
| Snapshot object khud | `snapshotInput` export nahi hai — bahar wala use freeze/mutate kar hi nahi sakta; `stepSim` state lautata hai, input nahi. Input wahi object ho jo player hai (alias) to bhi snapshot boolean copy hai, sim bigadta nahi |
| Keyboard left + touch right | Sim mein cancel, jagah nahi badalti; touch chhodo to keyboard left chal padta hai. Space+touch jump: Space chhodo, touch daba rahe to held hi rehta hai, landing par auto-kood nahi; chhodkar dabao to phir kood |
| Export player | Exported keyboard+touch cross-holder waisa hi; exported sim palatne wale proxy (3 read) aur sealed input par src control hash ke barabar |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48/49/50/51 pin ke barabar |

## Seema / note

- Snapshot atomic nahi hai: read kram left->right->jump hai, isliye
  left getter `backing.right` badle to right read mein woh dikhta
  hai (test pin hai). JS mein getter wale object ka atomic snapshot
  sambhav nahi; asal caller (keyboard/touch/app/exporter) plain
  boolean object bhejte hain, isliye normal vyavhaar/hash
  byte-identical hai.
- Haath se `state.right = true` kiya maan holder nahi hai: touch
  press+release use `false` kar deta hai (purana vyavhaar, pin
  hai). Asal app state sirf keyboard/touch se banta hai.
- Keyboard `detach()` daba hua maan waisa hi chhodta hai (purana
  pin, `test/input.test.js`); holder bhi registered rehta hai,
  isliye baad ka touch release use nahi kaatta. App/exporter
  keyboard detach karte hi nahi.
- Getter ke andar se sim state ko seedha badalna (freeze karna,
  dobara `stepSim` bulana) caller ka apna code hai — woh snapshot
  ke dayre se bahar hai, is wave mein nahi roka gaya. Asal input
  raaste (keyboard/touch/replay data) mein getter hota hi nahi.
- Asal phone vyavhaar **UNTESTED** hai; jaanch Node test hai,
  export jaanch fake-DOM probe boot hai.

## Chhue gaye file

- `src/input.js` — `setInputHeld` saajha holder registry
  (WeakMap), `attachKeyboard` har key apna holder
- `src/touch.js` — holder `setInputHeld` se, har binding apna
  token, unbind sirf apna holder chhodta hai
- `test/sim-snapshot-wave52.test.mjs` — naya, 9 test
- `docs/SIM-SNAPSHOT-WAVE52.md` — ye doc

`src/sim.js` is wave mein nahi chhua — snapshot vyavhaar sahi
nikla, sirf pin hua.
