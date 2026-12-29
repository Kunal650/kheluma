# Export Stale Kinare — Wave 50 Task 311

> **Wave 51 sweep note:** neeche test hisse mein likha
> "poora suite green ka daava nahi hai — coordinator integrate
> par chalaye" aur backup-reminder fail integration se pehle ki haalat
> hai — Wave 50 integration ho gaya; current size naap
> `docs/PERF-GATE.md` ke Wave 50 re-naap mein hai. Ye doc us samay ka record hai. Real
> phone/screen-reader ab bhi UNTESTED hai.

Wave 49 Task 306 ne `exportSeq` token se der wale HTML
export ka stale completion fix kiya tha
(`docs/EXPORT-NOTICE-WAVE49.md`). Ye task uske aage ke
kinare jaanchta hai: der wala JSON, do export ek saath,
export ke beech game badalna (import/new/remix/undo),
bhasha badalna pending ke dauraan, export fail ke baad
notice, aur stale par download milta hai ya nahi.
Jaanch asal `boot()` fake-DOM mein chalakar hui
(`test/export-stale-wave50.test.mjs`, 17 test) — download
blob ka asal text bhi padha gaya (file kis game/bhasha
ki bani, ye andaza nahi saboot hai).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone par download, do file
ek saath aana, aur screen-reader (TalkBack/VoiceOver)
ghoshna jaanchi nahi gayi. Board/ledger/README/CHANGELOG
is task mein nahi chhue — coordinator integrate karega.
Commit/push nahi kiya. Pricing/claims nahi badle, scope
nahi badha.

## Kinare jo sahi nikle (test pin)

| Kinara | Vyavhaar |
|---|---|
| HTML+HTML do click | Dono download milte hain; notice aakhiri click ka, sirf ek textContent write (stale pehla completion notice/status nahi chhuta) |
| HTML pending + JSON kata safal | Der wala saaf HTML completion JSON ki kata warning nahi mitata; stale download phir bhi milta hai |
| Der wala JSON | JSON sync hai, der hoti hi nahi — par HTML pending ke beech JSON click seq badha deta hai: JSON fail ho to notice khaali + error status aakhiri click ka sach, stale HTML download phir bhi milta hai, completion use badalta nahi |
| Import beech mein (dono order) | HTML pending + import adopt: stale file purane game ki download, notice/status naye game ke. Import der se aaye aur HTML pehle complete ho: warning dikhti hai, adopt aate hi saaf ho jaati hai |
| Remix beech mein | First-visit remix adopt par bhi stale download milta hai, purani warning remix par wapas nahi aati (new-game Wave 49 mein pin tha; teeno adopt raaste ek hi `adoptGame` seq se guzarte hain) |
| Bhasha pending ke dauraan | Completion par notice + size status maujooda (nayi) bhasha mein, `lang` attribute sahi; file click ke pal ki bhasha ki banti hai (`langAtClick`, blob mein `<html lang="hi">` saabit). Fail ho to error status bhi nayi bhasha mein, purani warning pehle nayi bhasha mein dikhti phir fail par saaf |
| Fail ke baad notice | HTML validation fail (start gayab) purani warning saaf kare, download nahi; theek karke dobara export safal, warning wapas. HTML download throw (`createObjectURL`) par bhi notice saaf + error, phir recovery safal |
| Stale par download | Har stale roop mein mangi file milti hai — adopt, doosra click, JSON fail ke baad bhi. Sirf file bane hi na (validation/runtime fail) to download nahi |

## Do asal bug (probe se saabit, fix se pehle test fail)

1. **Runtime 404/khaali par tooti HTML file "safal"
   download hoti thi.** `loadRuntimeSources` fetch ka
   `res.ok` nahi dekhta tha: 404 ka "Not Found" text
   module source ban jaata, `buildExportHtml` ok bolta,
   ~14 KB ki tooti file size-report ke saath download
   hoti — user ko lagta game export ho gaya, file khulti
   hi nahi. Khaali module text par bhi yahi hota tha.
   Fix (`src/app.js`): `res.ok === false` par throw,
   khaali JS module par throw (khaali CSS ka fallback
   pehle se hai, woh nahi chhua). Cache zehreela nahi
   hota — runtime theek ho to retry safal, test pin hai.
   `ok === false` isliye, taaki bina `ok` wale purane
   fake-fetch test na tootein; asal browser fetch hamesha
   boolean deta hai.
2. **Backup-note naye game par lag jaata tha.**
   `noteBackupDone` async dynamic import ke baad
   `editor.game` padhta tha. JSON export ke turant baad
   naya game adopt ho jaaye (import resolve se pehle)
   to backup-note us naye game par lag jaata jo kabhi
   backup hua hi nahi — uska backup reminder chup ho
   jaata. Fix: game note ke pal par pakda jaata hai
   (`noteBackupDone(game)`), HTML raasta `gameAtClick`
   deta hai. Stale HTML download naye game par note
   nahi lagata, ye bhi pin hai.

Fix se pehle naye test 13 pass / 4 fail the (dono bug ke
3 test + ek test-dharna jo reference-seema se galat
nikli, neeche). Fix ke baad **17/17**.

## Seema / note (sach, chhupaya nahi)

- `buildExportHtml` ko game ka reference milta hai,
  snapshot nahi (Wave 49 seema aage bhi): pending ke
  dauraan board theek kar do ya start wapas daal do to
  file build ke pal wale game ki banti hai. Notice file
  ka sach bolta hai, click ke pal ka nahi.
- Undo adopt nahi hai (wahi game ki history): HTML
  pending + undo par file click wale (kata) game ki
  banti hai aur notice usi file ki warning bolta hai,
  jabki screen par undo wala saaf game hai. Warning
  jhooth nahi — file ke baare mein hai — par user ko
  ye samajhna padega ki warning nikli file ki hai.
  Deep snapshot is task mein nahi liya.
- Stale completion ki apni signboard warning screen par
  nahi aati (Wave 49 seema): aakhiri click saaf/fail ho
  to notice usi ka sach hai, chahe stale file mein kata
  board gaya ho. Download milta hai, warning nahi.
- Do HTML click par do file aati hain, naam ek hi —
  browser doosri par (1) lagayega. Double-tap guard
  nahi joda: beech mein edit karke dobara click karna
  jaan-boojh kar bhi ho sakta hai, aur notice aakhiri
  click ka sach rehta hai.
- File ki bhasha click ke pal ki hoti hai; pending ke
  dauraan bhasha badlo to screen nayi bhasha mein, file
  purani mein. Notice/status nayi bhasha mein sach
  bolte hain.
- Asal phone par do download ek saath, 404 wala asal
  server vyavhaar, aur screen-reader ghoshna —
  **UNTESTED**.

## Test

- Naye 17 test (`test/export-stale-wave50.test.mjs`):
  do HTML ek saath; stale saaf/kata dono roop; import
  dono order; remix; undo seema; bhasha pending
  safal+fail; 404/khaali runtime bug + retry;
  validation fail + recovery; reference seema;
  JSON fail beech mein; download throw + recovery;
  backup-note dono bug roop.
- Sambandhit purane set saath chalaye: export-notice-more
  (Wave 49), export-signboard-warning-wave48, exporter,
  export-regression, export-door-more, backup-reminder,
  app, transfer, signboard, signboard-warning-wave47,
  export-play-sim, export-win-lose-copy — naye 17 ke
  saath **137/137 pass**. Ek purana wiring pin
  (`backup-reminder.test.js`) naye sach ke hisaab se
  badla: HTML note ab `noteBackupDone(gameAtClick)`.
- Poora suite chalaya gaya par parallel kaam ke beech:
  beech ke badlaav se `share-landing-wave47` ka ek test
  fail dikha, jo akela dobara chalane par 11/11 pass hai
  (is task ke dayre se bahar). Poore suite ke kul count
  us run se saaf nahi mile, isliye "poora suite green"
  ka daava nahi hai — coordinator integrate par chalaye.

## Chhue gaye file

- `src/app.js` — `loadRuntimeSources` ok/khaali jaanch,
  `noteBackupDone(game)` pakad + HTML caller
  `gameAtClick`
- `test/export-stale-wave50.test.mjs` — naya, 17 test
- `test/backup-reminder.test.js` — ek wiring pin naye
  sach par
- `docs/EXPORT-STALE-WAVE50.md` — ye doc
