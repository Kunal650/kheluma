# Export band darwaza — gehri jaanch (Wave 33, Task 227)

Wave 32 (Task 222) ne band darwaze par Hindi sandesh lagaya tha
("🔒 दरवाज़ा बंद है — पहले चाबी लो", `test/export-win-lose-copy.test.mjs`).
Is task mein usi ko aur gehra khela gaya: exported standalone HTML
fake DOM mein byte-verbatim boot karke keyboard se asal play, aur
export ke andar ke sim ko probe se nikaal kar events exact check.
Naye tests: `test/export-door-more.test.mjs` (20 tests).
Darwaza jeet ke raaste mein sach-much rokne ke liye test levels mein
darwaze ke upar poori deewaar hai (templates jaisi) — akela 1-tile
darwaza player kood kar paar kar sakta hai, ye design hai, bug nahi.

**Real phone / real browser: UNTESTED.** Fake DOM + canvas proxy hai:
pixels nahi dekhe, awaaz nahi suni, screen reader asal mein nahi
chalaya. Users 0, revenue ₹0, cost ₹0. Koi prize/cash/play-and-earn
daava nahi.

## Kya jaancha (sab pass)

| Haalat | Nateeja |
| --- | --- |
| Chaabi pehle, phir darwaza (hi/en/hinglish) | Darwaza khulta hai, jeet + share line; band-sandesh kabhi nahi aata; HUD transitions exact `[score, won]` |
| Darwaza jeet ke raaste mein, bina chaabi | Player darwaze par rukta hai, jeet nahi, maut nahi; embedded sim mein `keys`/`openedDoors` khaali, `doorOpen` event nahi |
| Embedded sim asal play | Events kram exact: `key:key1 → doorOpen:door1 → win:goal-1` |
| Bina chaabi baar-baar takrana (6 baar takrao, peeche hato) | Sandesh aata-jaata hai transitions exact; har transition par exactly 1 HUD write; card kabhi nahi khulta |
| 600 frame darwaze se dabaye rakho | HUD writes 601 → **2** (fix ke baad, neeche dekho) |
| Chaabi + dusra darwaza (alag `keyId`) | Pehla khulta hai chup-chaap, dusre par band-sandesh; embedded sim `openedDoors=[door1]` hi |
| Dono chaabi beech mein | Dono darwaze khulte hain, jeet; events kram exact |
| Ek hi `keyId` ke do darwaze, ek chaabi | Dono khulte hain — chaabi kharch nahi hoti (vartamaan niyam pin hai) |
| Galat chaabi (silver), sahi (gold) level mein kahin aur | Band-sandesh chaabi wala; darwaza nahi khulta |
| Galat chaabi, sahi chaabi level mein hai hi nahi | Sirf "🔒 दरवाज़ा बंद है" — jhoothi chaabi-salah nahi (fix) |
| Bina `keyId` wala darwaza | Koi bhi chaabi kholti hai; chaabi door hai to chaabi-salah aati hai |
| Switch (button) se khulne wala darwaza, chaabi level mein nahi | "🔒 दरवाज़ा बंद है — बटन दबाओ" (tri, fix); button dabane se khulta hai, jeet |
| Rule se khulne wala darwaza (`coinCollected → openDoor`) | Coin se pehle sirf "बंद है"; coin ke baad khulta hai, jeet |
| Bina chaabi/button/rule wala darwaza | Sirf "🔒 दरवाज़ा बंद है" (tri exact) |
| Restart | Darwaza phir band, chaabi phir leni padti hai; chaabi lekar phir khulta hai, jeet |

Teeno bhasha ki nayi copy exact pin hai, Devanagari jaanch ke saath
(hi mein Devanagari, en/hinglish mein nahi), aur nayi copy mein koi
prize/cash/earn daava nahi:

- hi: `🔒 दरवाज़ा बंद है — बटन दबाओ` / `🔒 दरवाज़ा बंद है`
- en: `🔒 The door is locked — press the switch` / `🔒 The door is locked`
- hinglish: `🔒 Darwaza band hai — button dabao` / `🔒 Darwaza band hai`

## Mile bug aur fix (sirf `src/exporter.js` bootstrap)

1. **HUD spam.** Status element `aria-live="polite"` hai, par
   `draw()` har frame `status.textContent` dobara likhta tha —
   band darwaze se dabaye rakhne par 600 frame mein 601 writes.
   Screen reader ke liye ye baar-baar ghoshna ka khatra hai.
   Fix: text sirf badlaav par likha jaata hai (wahi run ab 2
   writes; bounce run mein writes = transitions, exact).
   Score/timer/jeet/haar badlaav par pehle jaise hi update hote
   hain (win-lose-copy + play-sim tests pass).
2. **Galat salah.** Switch/button se khulne wale darwaze par bhi
   "पहले चाबी लो" aata tha, chahe level mein chaabi ho hi na;
   rule se khulne wale par bhi wahi. Fix: sandesh asal khulne ke
   raaste se milta hai — level mein milti chaabi hai to chaabi
   wala, chaabi nahi par switch us darwaze ko kholta hai to
   button wala, warna sirf band hone ki baat. Chaabi milne ka
   niyam sim jaisa hi hai (`keyId` na ho to koi bhi chaabi; bina
   `keyId` wali chaabi apni id deti hai).

Sim (`src/sim.js`) chhua nahi gaya — editor play ka vartamaan
bartav jaisa tha waisa hai. Export file mein teeno bhasha ki do
chhoti copy lines aur judti hain.

## Dekha gaya, badla nahi

- Upar rakhe switch ke **andar se koodne** par switch do baar
  toggle ho sakta hai (upar jaate hue enter, girte hue phir
  enter) — darwaza khul kar phir band. Ye sim ka switch niyam
  hai (enter par toggle), export ka nahi; is task mein badla
  nahi gaya, coordinator chahe to alag task bane.
- Chaabi kharch nahi hoti: ek chaabi ek hi `keyId` ke saare
  darwaze kholti hai. Pin kiya gaya hai taaki badlaav jaan-boojh
  kar ho.
- Band-sandesh score/lives/timer ki jagah dikhta hai jab tak
  player darwaze se chipka hai; peeche hat-te hi score wapas.
  Timer wale level mein ye countdown chhupa sakta hai — Wave 32
  ka design, yahan sirf note hai.

## Chalaye gaye tests

Sirf task ke tests (full suite coordinator chalega):

- `node --test test/export-door-more.test.mjs` — **20/20 pass**
- Saath mein `test/export-win-lose-copy.test.mjs` +
  `test/export-play-sim.test.mjs` — teeno milakar **36/36 pass**
