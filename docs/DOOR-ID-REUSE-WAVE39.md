# Kheluma — Door Id Reuse Aur Kinare (Wave 39, Task 256)

> **Wave 41 sweep note:** neeche editor-mint lambi (65–128 char) id
> ka ek kinara bacha tha — woh darwaza rule target ban hi nahi sakta
> tha kyunki rule entity-reference pattern 64 char par rukta tha.
> Ye Wave 40 Task 261 mein fix ho gaya hai
> (`docs/ENTITY-ID-HUGE-WAVE40.md`) — ye doc us samay ka record hai,
> current seema nahi; real phone UNTESTED hai.

Wave 35–38 ke door ghost/resurrect fix ke aage editor/import
raaste ki jaanch: id delete karke reuse, rule
`openDoor`/`closeDoor` dangling id, import/share decode se
duplicate id, undo/redo se id wapas, entity cap ke paas id,
switch/key se jude darwaze ka id reuse. Enforced by
`test/door-id-reuse-wave39.test.mjs` on every test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM
hain. Users 0, revenue ₹0 — ye sirf editor/sim sahi rakhne
ka kaam hai, koi user ya kamai ka daava nahi. Gate
pilot-serving hi hai, koi scope expansion nahi.

## Ek asal bug mila + fix hua

### Badi/scientific suffix wali door id par editor atak jata tha

Entity id schema mein sirf non-empty, zyada se zyada 128
chars aur unique honi chahiye — isliye `door-1e+21`,
`door-9007199254740991` ya 128-char lambi
`door-999…9` id import/share decode se bilkul valid game
mein aa sakti hai. Editor ka `nextEntityId` suffix ko
`Number()` se padhta tha:

1. `door-1e+21` par `n` itna bada banta tha ki `n += 1`
   float mein badalta hi nahi tha; candidate hamesha taken
   rehta tha aur naya darwaza rakhte hi editor **hamesha ke
   liye atak** jata tha (infinite loop, timeout se saabit —
   `door-9007199254740991` par dusra darwaza rakhne par bhi
   wahi).
2. 128-char lambi id par agla number schema cap
   (`MAX_ENTITY_ID_CHARS` = 128) se bahar ja sakta tha —
   rakhi hui entity game ko invalid kar deti.

Fix `src/editor.js` ke `nextEntityId` mein hai: suffix sirf
shudh ank (digits) ho tabhi gina jata hai, aur `BigInt`
mein, isliye har kadam asal mein badhta hai; candidate cap
se lamba ho to sabse chhota khaali number milta hai
(entities cap 2000 hai, isliye woh hamesha chhota rehta
hai). `door- 5`/`door-+5`/`door-5.0` jaise suffix ab gine
nahi jaate — id phir bhi hamesha unique aur valid banti
hai. Aam raasta bilkul waisa hi hai: sabse bade suffix se
ek aage (`door-007` → `door-8`, `door-2`+`door-10` →
`door-11`), sabse bada id delete karke naya rakho to wahi
id reuse, beech wala hole reuse nahi. Koi sim semantics
nahi badli, isliye `simHash`/hash pins par koi asar nahi —
test mein delete+re-place ke baad hash control jaisa pin
hai.

## Kya-kya test hua (kinare)

- **Bug sequence:** import ki `door-1e+21` id par do darwaze
  (`door-1`, `door-2`, atakna nahi); 2^53 kinara
  (`door-9007199254740991` → `…992` → `…993`); 128-char id
  par fallback `door-1` (pehle se ho to `door-2`), share
  decode ke baad bhi wahi; suffix kinare (`door-007`,
  `door-0`, numeric banam lexical, gair-ank suffix, dusri
  type ka suffix).
- **Delete+reuse:** sabse bada id reuse, beech wala hole
  reuse nahi, sab hatao to `door-1`, dusri type rakhne se
  door id nahi banti.
- **Switch/key se juda reuse:** switch target wala darwaza
  delete — ghost press kuch nahi kholta; wahi id ka naya
  darwaza rakho to switch use kholta hai (neeche honest
  pin). Gold chaabi hata kar nayi chaabi `key-1` reuse —
  purani gold pehchan wapas nahi aati, gold darwaza band
  block; darwaze ka `keyId` hi `key-1` ho to reuse wali
  chaabi kholti hai (pehchan id se hai).
- **Rule dangling id:** darwaza delete ke baad game phir bhi
  schema-valid; `openDoor`/`closeDoor` ghost fire par
  opened/pending khaali, hash control jaisa; wahi id reuse
  par rule naye darwaze ko kholta/band karta hai.
- **Undo/redo:** place→undo→place wahi id aur redo saaf;
  remove→reuse place→undo→undo (purana darwaza jagah+props
  ke saath wapas)→redo→redo, har kadam par duplicate nahi
  aur game valid; start badalne par `start-1` reuse,
  undo/redo sahi jagah.
- **Import/share duplicate:** stacked duplicate, alag cell
  duplicate aur darwaza-coin ek id — import reject
  (`DUPLICATE_ID`, game null), share encode bhi reject;
  valid share roundtrip mein id waisi hi aur decode ke baad
  naya darwaza `door-3` bina takraav.
- **Entity cap:** 2000 entities par place mana aur kuch
  badla nahi; darwaza hata kar rakho to wahi `door-1` reuse
  aur game valid; cap par start badalna hota hai; cap ke
  paas huge id par coin hata kar darwaza rakho to fallback
  id valid/unique.
- **`simHash`:** delete karke wahi cell re-place — game
  deep-equal, darwaza band block, hash control jaisa.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain. Low-end phone par editor feel ab bhi
  unproven hai.
- Id reuse par dangling switch/rule/key reference naye
  darwaze/chaabi se jud jata hai — pehchan id se hai, ye
  pin hai, feature ka daava nahi. Id kabhi reuse na ho,
  iske liye persistent counter chahiye hoga (schema/game
  format badlav), jo is task ke scope se bahar hai; ghost
  raasta (delete ke baad, re-place se pehle) Wave 37/38 ke
  fix se pehle hi surakshit hai — bina chaabi khula
  resurrect nahi hota.
- Dangling rule/switch ko schema par rokna ya creator ko
  chetaavni dena ab bhi scope se bahar hai (Wave 37 wala
  limit waisa hi).
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
