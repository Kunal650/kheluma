# Signboard Stored Text — Wave 46 Task 291

Wave 45 Task 286 ne display 280 aur likhne wala 120 clamp
grapheme-safe kiya tha (`docs/SIGNBOARD-CLAMP-WAVE45.md`).
Is task mein stored signboard text ke baaki kinare jaanche:
import/share-link se aaya overlong/lone-surrogate/ZWJ text,
save/load round-trip, rename/edit ke baad stored clamp,
export HTML mein signboard, aur validator.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.** Saboot Node unit test hai
(`test/signboard-stored-wave46.test.mjs`, 8 test) — asal
phone par emoji/Devanagari rendering jaancha nahi gaya.
Board/ledger/README/CHANGELOG is task mein nahi chhue —
coordinator integrate karega. Commit/push nahi kiya.

## Asal bug (probe se saabit)

| Raasta | Pehle (galat) | Saboot |
|---|---|---|
| Import/share stored text | Board text generic 1000-char `slice` par rukta tha, display cap 280 stored par lagta hi nahi tha | 5000 akshar import → stored 1000; kinare par ZWJ family rakho to aadha family (`👨‍👩`) stored, emoji kinare par akela high surrogate (`\ud83c`) stored |
| Lone surrogate | JSON escape (`\ud83d`) se aaya akela surrogate import/share/export/storage sab mein stored rehta tha; display/likhne par beech wala bhi bachta tha | Stored `"a\ud83db\udc00c\ud83d"`, card HTML mein toota akshar |
| Non-string sandesh | `props.text: 42` ya object stored junk bankar round-trip karta tha (display use ignore karta tha, par stored kabhi saaf nahi hota tha) | `validateGame` bhi ok bolta tha |
| Generic lambi string | Signboard se bahar ki prop string bhi 1000-`slice` se aadha grapheme chhodti thi | Upar wala ZWJ/emoji kinara har prop par |

## Fix

- `src/transfer.js` `sanitizeGame` — import, share-link,
  JSON/HTML export aur remix ka saanjha raasta — ab stored
  signboard `text`/`textHi`/`textEn` ko
  `cleanSignboardText` se saaf karta hai: display cap 280,
  grapheme-safe kaat, control char hatein, trim. Kata to
  `TRUNCATED` warning (path samet), sirf saaf hua to naya
  `STRING_CLEANED` warning. Non-string sandesh drop +
  `DROPPED_VALUE` warning.
- Likhne wala 120 cap waisa hi `setSignboardText` ka hai;
  purana `textHi`/`textEn` 280 tak kata nahi (Task 286 ka
  display irada: "purana sandesh na kate"). Edit karne par
  stored ek hi `text` banta hai, 120 clamp ke saath —
  pehle jaisa vyavhaar, test mein pin.
- `src/signboard.js` naya `stripLoneSurrogates`: akela
  surrogate hate, sahi pair bache. `cleanSignboardText`
  (display) aur `writeCleaned` (likhna/validate) dono
  lagate hain — sirf lone surrogate wala sandesh ab khaali
  maana jaata hai (`SIGNBOARD_EMPTY`).
- Generic string safai (`sanitizeValue`): lone surrogate
  hatein (`STRING_CLEANED` warning), 1000-kat ab
  `rules.js` ke `truncateGraphemes` se grapheme-safe hai
  (message sach: "at most 1000 chars", kinare par bada
  grapheme girne se chhota reh sakta hai).
- Circular import nahi: `transfer.js` pehle se `rules.js`
  leta tha, `signboard.js` sirf `strings.js` leta hai.

## Validator — jaan-boojh kar naram (badla nahi)

`validateGame` signboard props par sakht nahi hai: overlong,
non-string ya lone-surrogate wala board bhi ok bolta hai.
Ye jaan-boojh kar rakha hai — sakht karne se fix se pehle
stored save load par corrupt banta aur poora project khulta
hi nahi, jabki safai ki sahi jagah `sanitizeGame` hai jo
har aane wale raaste (import/share/export/remix) par hai.
Storage save/load purana stored roop waisa hi rakhta hai;
rename board ko chhuta nahi; edit karte hi 120 clamp lag
jaata hai. Ye teeno baatein test mein pin hain taaki aage
koi chup-chaap na badle.

## Test

- Naye 8 test (`test/signboard-stored-wave46.test.mjs`):
  import overlong/ZWJ kinara teeno key par + warning +
  dobara export/import hash same; lone surrogate
  import/display/likhna/validate/edit/card; non-string
  drop, control saaf, `</script>` text render par escaped;
  share-link round-trip do baar; export JSON/HTML embedded
  saaf, lone escape nahi, script breakout nahi (ek hi
  `<script>` jodi); save/load + rename, purana save corrupt
  nahi + edit par clamp; validator naram pin + generic
  1000-kat grapheme-safe; edit/set 120 kinara exact-fit/
  one-over.
- Ek purana test badla: `test/transfer.test.js` ka
  "long prop strings truncated" signboard `props.text` par
  1000 expect karta tha — ab stored cap 280 hai, wahi pin
  kiya (comment samet).
- Sambandhit set saath chalaya (signboard teeno, transfer,
  share, share-compression, exporter, export-regression,
  storage, schema, security-wave5/26, rules,
  rule-text-grapheme, remix, validator): **251/251 pass**.
- Poora suite bhi chalaya, par usi samay parallel Wave 46
  kaam repo mein chal raha tha (kai `src/` file beech mein
  badli) — kai file-level fail aaye jo is task se sambandhit
  nahi the (udaharan: `qr.test.js` akela chalane par 11/11
  pass). Isliye poore suite ka number yahan daava nahi
  kiya gaya; coordinator integrate ke baad phir chalaye.

## Seema / note

- Stored cap ab bhi UTF-16 unit mein hai (280), grapheme
  gin-ti mein nahi — Task 281/286 ka hi faisla.
- `cleanSignboardText` `<>` rakhta hai (display cap wala
  roop); markup suraksha render par `escapeHTML` aur export
  JSON escape se hai, test mein pin hai. Likhne wala raasta
  (`sanitizeSignboardText`) pehle ki tarah `<>` hataata hai.
- Asal phone par board card mein emoji/conjunct kaisa
  dikhta hai — **UNTESTED**. Jaanch Node + `Intl.Segmenter`
  hai.

## Chhue gaye file

- `src/signboard.js` — `stripLoneSurrogates`, display/write
  safai mein laga
- `src/transfer.js` — stored signboard 280 clamp, non-string
  drop, generic 1000-kat grapheme-safe + lone strip
- `test/signboard-stored-wave46.test.mjs` — naya, 8 test
- `test/transfer.test.js` — ek purana 1000 wala daava 280
- `docs/SIGNBOARD-STORED-WAVE46.md` — ye doc
