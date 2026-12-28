# Kheluma — Door Index Aur Kinare (Wave 35, Task 236)

> **Wave 37 sweep note:** neeche same-length swap / in-place edit wali seema Wave 36 Task 242 mein fix ho gayi hai (`docs/DOOR-STACKED-WAVE36.md`) — ye doc us samay ka record hai, current seema nahi.

Wave 34 (Task 234) ke door tile-cell index ke aur kinare test hue:
ek cell mein kai darwaze, door add/remove, key/switch/rule se
khulna, band darwaza har disha se block, `simHash` determinism,
bade map perf budget. Enforced by `test/door-index-more.test.mjs`
on every test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM hain
(shared/throttled — ek hi naap runs ke beech kai guna idhar-udhar
hota hai, isliye ranges/budget diye hain, single number ka daava
nahi). Users 0, revenue ₹0 — ye sirf sim sahi/tez rakhne ka kaam
hai, koi user ya kamai ka daava nahi.

## Teen asal bug mile + fix hue

### 1. Stacked darwaze: cell scan wapas aa gaya tha (perf)

Editor ek tile par entity stack karne deta hai, to cap par
**999 darwaze ek hi cell mein** ho sakte hain. Wave 34 ka index
cell tak to pahuncha deta tha, par cell ke andar har query saare
999 darwaze scan karti thi. Sabse bura mix naapa: 999 darwaze ek
cell mein stacked, **saare khule**, 999 enemy usi cell ke paas se
guzarte hue — har enemy ke X+Y clamp ko 999 `openedDoors.has()`
check, ~**550 ms/tick** (30 ticks = 15.9 s dev VM par). Band
stacked darwazon par ye dikhta nahi tha, kyunki enemy darwaze ke
face par ruk kar cell query hi nahi karta.

Fix (`src/sim.js`): ek hi geometry wale darwazon ka blocking asar
ek jaisa hai — koi ek band hai to rect band hai. Isliye index
mein har geometry ka **ek representative** hai, uske saare `ids`
ke saath; `closedCount` sirf tab dobara ginta hai jab
`openedDoors` ka version badle (woh ab ek versioned Set hai —
key/switch/rule/pending-close sab usi ko chhute hain). Query ab
distinct geometries scan karti hai, darwazon ki ginti nahi.

Wahi scenario fix ke baad: 150 ticks ~0.4 s (~2.7 ms/tick,
throttled VM par run ke hisaab se ~3–6 ms/tick), aur `simHash`
fix se pehle wala hi (`856c0d2c`) — vyavhaar identical, scan gaya.
Band stacked (hash `9b0c9844`) aur 256×256 sabse bada map
999 door + 999 enemy (hash `39ddd88e`) bhi pehle wale hash par
pin hain. Test budget 150 ticks min-of-2 < 6 s hai — fix se
pehle all-open stacked ~82 s leta, budget dono ke beech saaf hai.

### 2. Rule `closeDoor` doorway mein band kar deta tha

Switch se band hone wala darwaza player ke doorway mein hote hue
pending rehta hai (no crush, no embed — purana hardening test).
Par rule `closeDoor` seedha `openedDoors` se hata deta tha:
player darwaze ke **upar pop** ho jata tha (idle) ya side mein
**teleport-eject** (left/right dabaye hue). Aur rule `openDoor`
pending close cancel nahi karta tha, to khula darwaza player ke
hat-te hi band ho jata tha.

Fix (`src/rules.js`): rule close bhi switch jaisa hai — player
doorway mein hai to darwaza khula rakho, close pending, sim
player ke hat-te hi band kar dega; rule open pending close cancel
karta hai. Player doorway se door ho, ya state plain ho (bina
player/game), to purana turant-band vyavhaar waisa hi hai.

### 3. Mid-sim door add/remove index ko nahi dikhta tha

`checkEntities` har tick `state.game.entities` live padhta hai,
par door rect/index cache kabhi refresh nahi hota tha.
`state.game.entities` mein mid-sim push kiya darwaza chaabi se
khul sakta tha par **block kabhi nahi karta tha**; hataya hua
darwaza **hamesha block karta** rehta tha. (Editor ka asal raasta
— edit ke baad naya sim — pehle bhi sahi tha; ye sim ke andar ki
inconsistency thi.)

Fix (`src/sim.js`): entities array ka ref/length badle to rects +
index dobara bante hain (O(1) check per query). Add hua darwaza
block bhi karta hai aur chaabi se khulta bhi hai; remove hua
raasta chhod deta hai; add+remove ke baad hash control run se
bilkul wahi hai. Original game object mein baad ka add sim mein
nahi aata (deep copy, pehle jaisa).

## Kya-kya test hua (kinare)

- **Ek cell, kai darwaze:** teen alag `keyId` — do khule phir bhi
  teesra exact face par block, uska `doorOpen` event nahi; same
  `keyId` — ek chaabi dono kholti hai; switch ek khole to doosra
  block. Index structure: 999 stacked = 1 representative.
- **Band darwaza block:** right aur left dono taraf exact face,
  upar land (rule se khulne par neeche girna), jump mein sir
  neeche takraana, patrol enemy takra kar mudna (enemy darwaza
  nahi kholta). Spawn band darwaze ke andar (start+door stack):
  player upar settle hota hai, chal kar utar sakta hai — embed
  ya crush nahi.
- **Khulna:** chaabi sirf reach ke andar kholti hai (door se
  pehle nahi); switch; rule `openDoor` coin par bina chaabi;
  rule `closeDoor` doorway mein pending, doorway se door turant;
  rule `openDoor` pending cancel.
- **Add/remove:** editor place/remove/undo ke baad naya sim;
  original mutation isolation; mid-sim add/remove/reassign;
  mid-sim add hua darwaza chaabi se khulna.
- **Determinism:** stacked+switch+enemy teen runs ek hash;
  `stepSim` 1/30 substep = 2× 1/60; darwazon ka entity order
  ulta karne par hash wahi; door add+remove mid-run ke baad
  control hash wahi. Duplicate door id schema `DUPLICATE_ID` se
  reject karta hai, sim tak nahi pahunchta.
- **Perf budget:** stacked band, stacked saare khule, aur
  256×256 map — teeno 999 door + 999 enemy (cap 2000), hash pin
  ke saath.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev VM ke
  hain. Low-end phone par frame feel ab bhi unproven hai.
- Fractional position par **alag-alag geometry** wale darwaze ek
  cell mein stack karne par query ab bhi un geometries ko scan
  karti hai. Editor integer tile rakhta hai, isliye ye sirf haath
  se banaye/import kiye JSON se aata hai; editor-reachable
  stacking (ek tile, ek geometry) fix ho gaya hai.
- Entity ko **in-place** badalna (usi object ka x/y/type badalna,
  same-length swap) sim ke andar ab bhi supported nahi hai —
  add/remove/reassign supported hai, editor edit ke baad naya sim
  banta hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka daava
  is task se nahi banta.
