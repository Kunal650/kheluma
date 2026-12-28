# Kheluma — Door Ghost Aur Kinare (Wave 37, Task 247)

> **Wave 39 sweep note:** neeche `openDoor` ghost fix ka ek kinara
> bacha tha — pehle se ghusa stale opened id dangling `openDoor`
> rule saaf nahi karta tha, isliye bina tick remove+re-add par
> darwaza khula resurrect ho sakta tha. Ye Wave 38 Task 251 mein
> fix ho gaya hai (`docs/DOOR-RESURRECT-WAVE38.md`) — ye doc us
> samay ka record hai, current seema nahi.

Wave 35 (Task 236) ke door index aur Wave 36 (Task 242) ke
stacked representative fix ke aur kinare test hue: door
add/remove/swap/in-place edit mid-sim, rule `openDoor`/
`closeDoor` ghost id, chaabi se khula darwaza hataana, stacked
darwaze ek cell mein, pending-hold, restart ke baad ghost,
`simHash` sthirta. Enforced by `test/door-ghost-more.test.mjs`
on every test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM hain.
Users 0, revenue ₹0 — ye sirf sim sahi rakhne ka kaam hai, koi
user ya kamai ka daava nahi. Gate pilot-serving hi hai, koi
scope expansion nahi.

## Ek asal bug mila + fix hua

### Rule `openDoor` ghost id hamesha ke liye reh jati thi

Rule kisi aise darwaze ki ore ishara kar sakta hai jo game mein
hai hi nahi — darwaza editor mein delete ho gaya, rule reh gaya
— ya jiski id kisi coin/switch ki hai. Aisa dangling rule
`validateGame` se bhi nikal jata hai (schema target ka hona
nahi jaanchta; test mein pin hai), isliye ye asal import/edit
raaste se aa sakta hai.

Pehle `openDoor` woh id seedha `openedDoors` mein daal deta
tha. Wave 36 ka ghost prune sirf index rebuild par chalta tha,
isliye bina kisi entity-change ke ghost **kabhi saaf nahi hota
tha**: `simHash` control run se alag tha bina kisi dikhne wale
farak ke (naapa: ghost hash `553cee67` vs control `b54e0ff8`,
position ek jaisi), aur wahi id ka darwaza baad mein add ho —
ya woh coin `type` flip karke darwaza bane — to darwaza bina
chaabi **khula resurrect** ho jata tha. Wave 36 doc ka daava
"jo darwaza entities mein hai hi nahi, uske liye `openDoor`
agle tick par bhool jaya jata hai" sirf tab sach tha jab beech
mein koi entity-change rebuild trigger kare; ye doc us daave
ko supersede karta hai.

Fix do parat mein hai:

1. `src/rules.js` — `openDoor`: game entities pata hon to sirf
   asal `door` entity khulegi. Ghost id par kuch nahi khulta,
   pending ghost phir bhi saaf hota hai, aur applied record
   waisa hi milta hai (rule fire hua). Plain state (bina game)
   par purana vyavhaar waisa hi hai, array `openedDoors` par
   bhi ghost nahi banta.
2. `src/sim.js` — har tick ghost `openedDoors`/
   `_pendingDoorCloses` id prune hote hain, sirf index rebuild
   par nahi. Seedha ghusa ghost id bhi agle tick gaya, bina
   entity-change ke. Live-id set sirf tab banta hai jab kuch
   khula/pending ho, taaki band-darwaza aam raaste ka kharcha
   snapshot scan jaisa hi rahe.

Fix ke baad wahi scenario: ghost rule ke baad `openedDoors`
khaali, hash control wala hi (`b54e0ff8`), baad mein add/flip
hua darwaza band block karta hai. Wave 35/36 ke perf hash pin
(`9b0c9844`, `856c0d2c`, `39ddd88e`, `4bd02b23`, `f33a011c`)
waisi hi hain — semantics sirf ghost kinare par badli.

## Kya-kya test hua (kinare)

- **Rule ghost id:** `openDoor` nonexistent id (hash control
  jaisa), dangling rule `validateGame` ok hone par bhi ghost
  nahi, ghost id ka darwaza baad mein add (band block), coin
  ki id + coin→door flip (band block), seedha ghusa ghost
  agle tick prune, `closeDoor` ghost/coin id pehle se ghusa
  ghost saaf karta hai pending nahi banata, plain state
  (Set + array) purana vyavhaar, switch ghost target kuch
  nahi kholta.
- **Chaabi se khula hataana:** gold se khula darwaza remove,
  wahi id silver re-add — band block, gold chaabi nahi
  kholti; gold re-add — approach se pehle band (resurrect
  nahi), reach par chaabi asal mein kholti hai.
- **Add/remove/swap/in-place mid-sim:** stacked splice swap
  (representative ids/closedCount sahi), do darwazon ki jagah
  in-place swap (khula a nayi jagah, band b purani jagah
  block), in-place id edit (purana khula id gaya, naya band),
  in-place `keyId` edit (silver→gold, paas khadi chaabi
  kholti hai), entities array/entity object replace wahi id
  (pehchan id se hai, khula rehta hai), stacked ghost+real ek
  cell (ek representative, dono band).
- **Pending-hold:** pending darwaza in-place door move
  (pending band, nayi jagah block), pending darwaza id edit
  doorway mein (pending/opened gaya, upar settle, chal kar
  utar sakta hai), pending remove+re-add ticks ke beech nayi
  jagah (band ho jata hai).
- **Restart:** session `enterPlay` dobara (khelte hue restart)
  aur edit→play — ghost/open/pending sab saaf, hash fresh
  control jaisa, darwaza phir band block.
- **`simHash` sthirta:** add/remove churn ke 5 cycle ke baad
  control hash wahi; ghost rule + stacked order ulta hash
  wahi; `stepSim` 1/30 substep = 2× 1/60 ghost rule ke saath
  bhi.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev VM
  ke hain. Low-end phone par frame feel ab bhi unproven hai.
- Jeet/haar ke baad sim frozen hai: terminal state ke baad
  entity hatane par ghost prune nahi chalta, par tick aur
  hash bhi nahi badalte (test pin hai). Restart/fresh sim
  bilkul saaf hai — asal raasta wahi hai.
- Mid-sim entity edit sim ke andar ki consistency hai, user
  feature nahi; editor ka asal raasta edit ke baad naya sim
  hai. Dangling rule ko schema par rokna is task ke scope se
  bahar rakha gaya — rule/sim raasta ghost ko ab khud rokta
  hai, par creator ko dangling rule ki chetaavni dena alag
  kaam hoga.
- Fractional position par alag-alag geometry wale darwaze ek
  cell mein stack karne par query ab bhi un geometries ko
  scan karti hai (Wave 35/36 wala limit waisa hi; editor
  integer tile rakhta hai).
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
