# Export Notice Kinare — Wave 49 Task 306

> **Wave 51 sweep note:** neeche test hisse mein likha
> `export-shrink` budget pin fail (haveli-escape 109122 B >
> pin 108544 B) aur "poora suite nahi chalaya" integration se
> pehle ki haalat hai — Wave 49/50 integration par export
> shrink se demo/largest pin ke andar aaya (pin nahi badhaya);
> current naap `docs/PERF-GATE.md` ke Wave 50 re-naap mein hai.
> Async stale kinare (404/khaali runtime, undo, bhasha pending
> ke dauraan) Wave 50 Task 311 mein aage band hue
> (`docs/EXPORT-STALE-WAVE50.md`); reference-snapshot seema ab
> bhi waisi hai. Ye doc us samay ka record hai. Real
> phone/screen-reader ab bhi UNTESTED hai.

Wave 48 Task 301 ne export (JSON/HTML) signboard warning
sthir `#export-notice` (role=status, aria-live=polite) mein
dikhayi thi. Ye task usi notice ke kinare jaanchta hai:
notice har export raaste par, bhasha badalne par, doosra
export purana notice saaf kare, bina warning ke notice
khaali, aria-live ghoshna. Jaanch source-pin se aage badh
kar asal `boot()` fake-DOM mein chalakar hui
(`test/export-notice-more.test.mjs`, 10 test) — textContent
write-count hi ghoshna ka proxy hai.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.** Asal phone par warning dikhna aur
screen-reader (TalkBack/VoiceOver) ghoshna jaanchi nahi
gayi. Board/ledger/README/CHANGELOG is task mein nahi
chhue — coordinator integrate karega. Commit/push nahi
kiya. PROJECT.md/IDEA-LOCK nahi chhue. Pricing/claims
nahi badle.

## Kinare jo sahi nikle (test pin)

| Kinara | Vyavhaar |
|---|---|
| JSON kata / HTML kata | Dono notice dikhayein; HTML par size report status mein aur warning notice mein, dono sach ek saath |
| Doosra saaf export | JSON kata → HTML saaf, HTML kata → JSON saaf: purani warning har baar saaf, notice hidden + khaali |
| Bina warning | Teen saaf export (JSON×2 + HTML) par notice khaali/chhupa, ek bhi textContent write nahi (bekaar ghoshna nahi) |
| Fail export | JSON fail (start gayab) aur HTML fail (runtime fetch down) dono purani warning saaf karein, error status dikhe |
| Bhasha badalna | Notice hi → en → hinglish → hi nayi boli + `lang` attribute (hinglish = `hi-Latn`) ke saath phir bane; wahi bhasha dobara chunne par duplicate write nahi; saaf export ke baad bhasha badalne par bhoot warning wapas nahi aati |
| Aria-live | Wahi warning dobara export par duplicate write nahi (Task 232 siddhant), badli warning (1 → 2 board) par ek nayi write; `draw()`/HUD notice ko nahi chhuta |

## Do asal bug (probe se saabit, fix se pehle test fail)

1. **Der wala HTML export naye state ko kuchalta tha.**
   HTML export async hai (lazy import + runtime fetch).
   Probe mein do roop saabit hue:
   - HTML click, fetch ruka, beech mein naya game adopt —
     completion par purane game ki kata warning naye game
     ki screen par wapas aa gayi aur size report ne naye
     game ka status kuchal diya. Task 301 ka vaada ("purane
     export ki warning naye game par nahi") async raaste
     se toot-ta tha.
   - HTML click (fail hone wala), beech mein JSON export
     safal kata warning ke saath — der wale HTML fail ne
     bani hui JSON file ki warning mita di. File mein kata
     board tha, warning gayab: jhooth.
   Ek aur chhupa roop: dynamic import ke `await` ke dauraan
   adopt ho to `editor.game` naya game de deta, file usi
   ki banti jo manga hi nahi tha.
2. **JSON export mein try/catch nahi tha.** Download throw
   (`URL.createObjectURL`/`a.click`) uncaught jaata tha:
   purana notice atka rehta tha ("फ़ाइल में गया" jabki file
   bani nahi) aur error status bhi nahi dikhta tha. HTML
   raaste par catch pehle se tha — dono raaste ek jaise
   nahi the.

## Fix (sirf `src/app.js`)

- `exportSeq` token: JSON click, HTML click aur
  `adoptGame` — teeno seq badhayein. HTML completion
  stale ho (beech mein naya click ya adopt) to notice,
  status aur backup-note nahi chhuta; **download phir
  bhi milta hai** — user ne file mangi thi. Notice ab
  aakhiri click ka sach hai, aakhiri completion ka nahi.
- HTML click par `gameAtClick`/`langAtClick` pakde
  jaate hain, taaki file hamesha click wale game aur
  bhasha ki bane, await ke baad wale ki nahi.
- JSON handler try/catch mein: throw par purana notice
  saaf aur aam error boli status mein
  (`formatError(null, lang)` — teeno bhasha, koi naya
  error code nahi joda, isliye wave7 ka 66-code pin
  nahi tootta).

## Test

- Naye 10 test (`test/export-notice-more.test.mjs`):
  dono raaste + doosra saaf export purana saaf; bina
  warning khaali + zero write; JSON/HTML fail purana
  saaf; bhasha teeno + lang attribute + wahi-bhasha
  duplicate nahi + bhoot warning nahi; bug 1 ke do roop
  (adopt, stale fail) + seema pin; bug 2 throw + uske
  baad agla safal export; aria-live duplicate/badli
  ghoshna; wiring pin (sthir role=status, seq guard,
  draw notice se bahar). Fix se pehle 6 pass / 4 fail
  (dono bug + wiring pin), fix ke baad **10/10**.
- Sambandhit purane set saath chalaye: wave48 export
  signboard, signboard chaaron (wave45/46/47 +
  signboard), wave6-share-signboard, wave7-signboard-edit,
  exporter, export-regression, export-door-more, transfer,
  wave7-error-messages, hud-aria-live-editor, app,
  lang-aria-wave42, share-notice, backup-reminder,
  select-sync-task282 — **190/190 pass**.
- `export-shrink` budget pin ab bhi fail hai
  (haveli-escape 109122 B > pin 108544 B) — Wave 48 doc
  mein bhi ye fail दर्ज tha aur is task ka badlaav
  (`src/app.js`) export runtime mein jaata hi nahi.
  Pin nahi chhua; coordinator integrate par jaanche.
  Poora suite nahi chalaya (parallel kaam chal raha hai).

## Seema / note

- Stale HTML completion par download milta hai par us
  file ki signboard warning nahi dikhti — context (naya
  game / naya export) badal chuka hota hai, warning
  dikhana wahan uljhan hota. File naam wahi rehta hai,
  browser doosri file par (1) lagayega.
- `buildExportHtml` ko game ka reference milta hai,
  snapshot nahi: fetch ke dauraan board edit kar do to
  nikli file mein edit wala board jaata hai aur notice
  file ka sach bolta hai, click ke pal ka nahi (test
  pin hai). Deep snapshot is task mein nahi liya.
- Wahi warning dobara export karne par screen-reader ko
  nayi ghoshna nahi milti (duplicate-write guard);
  jaankari screen par rehti hai. Asal screen-reader par
  ye kaisa lagta hai — **UNTESTED**.
- Notice hidden se dikhte hue text ek hi tick mein
  likha jaata hai (pehle unhide, phir write); kuch
  screen-reader isey miss kar sakte hain ya nahi —
  **UNTESTED**, saboot ke bina design nahi badla.
- Saaf JSON export par ab bhi koi safalta-feedback nahi
  hai (notice khaali rehta hai) — ye notice ke dayre se
  bahar ka purana vyavhaar hai, is task mein nahi badla.

## Chhue gaye file

- `src/app.js` — `exportSeq` stale guard (JSON/HTML
  click + adopt), click par game/lang pakad, JSON
  try/catch
- `test/export-notice-more.test.mjs` — naya, 10 test
- `docs/EXPORT-NOTICE-WAVE49.md` — ye doc
