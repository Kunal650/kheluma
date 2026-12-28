# Kheluma — Door Resurrect Aur Kinare (Wave 38, Task 251)

Wave 37 (Task 247) ke door ghost fix ke aur kinare test hue:
rule `openDoor`/`closeDoor` sequence, darwaza hata kar wahi
id dobara, chaabi se khula darwaza hata/dobara, stacked
darwaze, mid-sim add/remove, restart par state reset.
Enforced by `test/door-resurrect-wave38.test.mjs` on every
test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM
hain. Users 0, revenue ₹0 — ye sirf sim sahi rakhne ka kaam
hai, koi user ya kamai ka daava nahi. Gate pilot-serving hi
hai, koi scope expansion nahi.

## Ek asal bug mila + fix hua

### `openDoor` ghost stale opened id saaf nahi karta tha

Wave 37 ke baad `openDoor` ghost id (darwaza game mein hai
hi nahi — delete hua darwaza, rule reh gaya; ya id kisi
coin/switch ki hai) naya ghost nahi banata tha, aur pending
ghost saaf bhi karta tha — par **pehle se ghusa stale
opened id saaf nahi karta tha**. Sequence jo khula
resurrect deta tha:

1. Darwaza khula hai (rule, chaabi ya pending-close haalat
   mein).
2. Darwaza entities se hata — abhi koi tick nahi hua, isliye
   sim ka har-tick ghost prune (Wave 37) abhi chala hi nahi.
3. Dangling `openDoor` rule fire hua — yahi woh pal hai
   jahan code ko pakka pata hai ki darwaza hai hi nahi, phir
   bhi purana opened id reh gaya.
4. Wahi id ka darwaza turant re-add hua — bina chaabi khula
   resurrect, player seedha paar.

`closeDoor` ghost yahi stale id pehle se saaf karta tha;
`openDoor` nahi karta tha — wahi asamanata bug thi. Fix
`src/rules.js` ke `openDoor` ghost branch mein hai: game
entities pata hon aur darwaza na ho to stale opened id
Set/array dono se saaf hota hai (pending pehle se saaf hota
tha), applied record waisa hi milta hai (rule fire hua),
aur plain state (bina game entities) par purana vyavhaar
waisa hi hai. Switch ghost target par aisa fix nahi chahiye
tha: switch sim tick ke andar dabta hai aur tick-start
prune usse pehle hi ghost saaf kar deta hai.

Fix ke baad wahi sequence: rule fire par `openedDoors`
khaali, re-add band block karta hai. Wave 35/36 ke perf
hash pin (`9b0c9844`, `856c0d2c`, `39ddd88e`, `4bd02b23`,
`f33a011c`) waisi hi hain — semantics sirf ghost kinare par
badli, koi pin nahi badla.

## Kya-kya test hua (kinare)

- **Bug sequence:** khula darwaza hata + tick se pehle
  `openDoor` ghost fire + wahi id re-add (band block),
  coin-id stale opened/pending saaf, array `openedDoors`
  se ghost gaya asal darwaza raha, pending-close darwaza
  hata + ghost fire + re-add band, chaabi se khula hata +
  ghost fire + silver re-add turant (band block, gold
  chaabi nahi kholti).
- **Rule sequence:** ek hi engine mein `openDoor`>
  `closeDoor` band, `closeDoor`>`openDoor` khula (order hi
  faisla); doorway mein close pending → open cancel →
  close pending → bahar nikalte hi band, wapas aane par
  block.
- **Hata kar wahi id dobara:** beech mein 1 tick ho to
  re-add band; bina tick remove+re-add pehchan id se khula
  rehta hai (neeche honest limit). Type flip
  door→coin→door par bhi wahi niyam. Do darwazon ki id
  in-place swap — khula id ke saath nayi jagah jata hai.
- **Stacked:** khula a hata + tick + re-add stacked, sirf
  b kholne par bhi block (`closedCount` 2→1), a kholne par
  pass. Duplicate id stacked schema se invalid hai
  (`DUPLICATE_ID`); raw sim mein ek id dono kholta hai —
  invalid-input pin hai, feature nahi.
- **Mid-sim add/remove:** band darwaza player ke upar add
  (upar settle, eject nahi, chal kar utar, peeche band
  block); switch ghost press ke baad darwaza add (khula
  nahi, dobara switch dabana asal toggle hai); pending
  darwaza hata + tick + wahi cell re-add (band, upar
  settle, chal kar utar); open/remove/tick/re-add ke 3
  cycle ke baad `simHash` control jaisa.
- **Restart:** khelte hue `enterPlay` dobara aur
  edit→play — khula/pending/ghost/chaabi/coin/switch/score
  sab reset, hash fresh control jaisa, edit game mutate
  nahi hua. Respawn restart nahi hai: maut ke baad khula
  darwaza khula rehta hai (design pin).

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain. Low-end phone par frame feel ab bhi unproven
  hai.
- Bina tick remove+re-add (ya type flip) sim ke liye entity
  object replace jaisa hai: pehchan id se hai (Wave 37
  pin), isliye darwaza khula rehta hai. Ek bhi tick beech
  mein aaye — ya dangling `openDoor` rule fire ho — to
  stale id bhool jaya jata hai aur re-add band hota hai.
  Mid-sim entity edit sim ke andar ki consistency hai, user
  feature nahi; editor ka asal raasta edit ke baad naya sim
  hai, aur restart hamesha bilkul saaf hai.
- Duplicate entity id asal game mein aa hi nahi sakta
  (schema rokta hai); raw mid-sim mutation par ek id ke
  saare darwaze ek saath khulte hain, ye pin sirf vyavhaar
  record karta hai.
- Dangling rule ko schema par rokna / creator ko chetaavni
  dena is task ke scope se bahar hai (Wave 37 wala limit
  waisa hi); rule/sim raasta ghost ko khud rokta hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
