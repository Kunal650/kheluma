# Kheluma — Stacked Darwaze Aur Kinare (Wave 36, Task 242)

Wave 35 (Task 236) ke stacked-door representative index ke aur
kinare test hue: stacked darwaze + chaabi/switch/rule se
khulna-band hona, player doorway mein khada, stacked door
remove/add mid-sim, representative badalna, `simHash`
determinism, perf tick-ms cap. Enforced by
`test/door-stacked-more.test.mjs` on every test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM hain
(shared/throttled — per-tick spikes ~65–90 ms CPU steal ke hain,
median tick ~0.7 ms naapa; isliye tick cap median par hai, max
par nahi, aur ranges/budget diye hain, single number ka daava
nahi). Users 0, revenue ₹0 — ye sirf sim sahi/tez rakhne ka
kaam hai, koi user ya kamai ka daava nahi.

## Teen asal bug mile + fix hue

### 1. Same-length swap / in-place edit index ko nahi dikhta tha

Wave 35 ka add/remove check entities array ka ref+length dekhta
tha. Ek stacked darwaza hata kar doosra jodna (same array, same
length), ya entity ka `x`/`type`/`id` in-place badalna usse
nahi pakda jata tha: **ghost darwaza purani jagah block karta
rehta tha, naya darwaza block hi nahi karta tha** — jabki
`checkEntities` live entities padh kar naye darwaze ko chaabi
se khol sakta tha. (Wave 35 doc ne ise honest limit likha tha;
ab fix hai, woh limit supersede ho gayi.)

Fix (`src/sim.js`): `stepOnce` har tick door entities ka exact
snapshot compare karta hai (ref/id/x/y, O(entities) per tick,
cap 2000) aur badlav par rect/index cache gira deta hai —
movement queries se pehle. Swap, move, type-flip
(door↔coin) sab agle tick se sahi block/collect karte hain.

### 2. Rule `closeDoor` already-closed darwaza khol deta tha

Wave 35 ka pending-hold bina `isOpen` check ke tha: darwaza
pehle se band ho aur player use overlap kare (spawn par
start+door stack, ya mid-sim add), to "band karo" rule use
**khol** deta tha — player doorway mein floor par gir jata
tha, darwaza pending ke saath khula rehta tha.

Fix (`src/rules.js`): pending-hold sirf khule darwaze ke liye
hai. Band darwaza + player overlap = kuch nahi hota (stale
pending saaf), band hi rehta hai, player upar settle hota
hai. Khula + overlap (pending) aur door se band (turant)
vyavhaar waisa hi hai, plain array state par bhi.

### 3. Hata hua khula darwaza ghost id chhodta tha

Khula darwaza mid-sim remove karne par uska id `openedDoors`
mein reh jata tha: wahi id dobara jodne par darwaza **khula
resurrect** ho jata tha, aur `simHash` mein ghost id rehta
tha (control run se hash alag, bina kisi dikhne wale farak
ke).

Fix (`src/sim.js`): index rebuild par `openedDoors` aur
`_pendingDoorCloses` ke woh id saaf hote hain jinka koi live
door entity nahi hai. Remove ke baad hash control run se
bilkul wahi hai; re-add hua darwaza band block karta hai.
Iska ek matlab ye bhi hai: jo darwaza entities mein hai hi
nahi, uske liye `openDoor` agle tick par bhool jaya jata hai
— pehle darwaza jodo, phir kholo.

Hash proof: naye perf scenario ke hash fix se pehle wale hi
pin hain (do-stack `4bd02b23`, har-tick-toggle `f33a011c`),
aur Wave 35 ke pin (`9b0c9844`, `856c0d2c`, `39ddd88e`) bhi
waisi hi hain — semantics sirf upar wale teen kinaron par
badli, baaki vyavhaar identical hai.

## Kya-kya test hua (kinare)

- **Stacked + chaabi/switch/rule:** gold chaabi stacked a+c
  kholti hai, silver b block (bina `keyId` wala darwaza koi
  bhi chaabi khol deti hai — switch-band darwaza chaabi paas
  aane par phir khul jata hai, ye purani semantics pin hai);
  switch b khole + chaabi a khole
  to pass, doosra switch b band kare to wapas block, phir
  khole to pass; rule `openDoor` ek-ek karke — pehle block,
  phir pass. Band stacked ke upar khade player ke neeche ek
  khule to khada, dono khule to doorway mein gira, ek band
  pending, hat-te hi band aur wapas block.
- **Player doorway mein:** dono pending + peeche wapas nikalna
  (dono band, re-enter block), jump karke upar nikalna (band
  stacked ke upar land), hazard respawn (pending band, raasta
  block), rule `openDoor` sirf apna pending cancel karta hai
  (doosra band hota hai), dobara `closeDoor` idempotent.
- **Remove/add mid-sim, representative:** same-length swap
  (representative hata kar naya darwaza — ghost gaya, naya
  block), in-place move aur type-flip, khula representative
  remove (naya representative block, ids/closedCount sahi),
  ek-ek remove par pass, all-open stack mein silver add
  (block) / gold add (chaabi se khul kar pass), doorway mein
  khade idle player par band darwaza add (upar settle, chal
  kar utar sakta hai), pending darwaza remove + re-add.
- **Enemy doorway mein:** stacked ek band hone par enemy paar
  nahi jata, takra kar mudta hai, atka/embed nahi hota.
- **Determinism:** stacked entity order ulta karne par hash
  wahi; a-khula vs b-khula aur pending vs khula hash mein
  alag dikhta hai (position ek jaisi hone par bhi); khula
  darwaza remove karne ke baad control hash wahi.
- **Perf tick cap:** do stack (500+499 darwaze saare khule) +
  999 enemy aur stacked 999 mein ek darwaza har tick toggle
  (closedCount refresh har tick) + 999 enemy — dono cap 2000
  entities par. Naapa: 150 ticks min-of-2 total ~0.68 s,
  median tick ~0.74–0.79 ms. Budget: total < 6 s, median tick
  < 10 ms (Wave 35 se pehle wale ~550 ms/tick scan se 55x
  neeche; VM spikes ki wajah se max-tick cap nahi rakha).

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev VM
  ke hain. Low-end phone par frame feel ab bhi unproven hai;
  median tick cap VM noise ke hisaab se hai, phone ka daava
  nahi.
- Doorway mein **chalte hue** player par mid-sim band darwaza
  add karne par player side face par eject hota hai (idle par
  upar settle hota hai, test pin hai). Editor ka asal raasta
  edit ke baad naya sim hai, jahan spawn-settle lagta hai;
  mid-sim add sim ke andar ki consistency hai, user feature
  nahi.
- Fractional position par alag-alag geometry wale darwaze ek
  cell mein stack karne par query ab bhi un geometries ko scan
  karti hai (Wave 35 wala limit waisa hi; editor integer tile
  rakhta hai).
- Snapshot compare har tick saari entities dekhta hai
  (cap 2000) — naape gaye median mein shaamil hai, alag se
  phone par unproven hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
