# Export Degraded Cache Kinare — Wave 54 Task 332

> **Wave 55 sweep note:** neeche seema/test hisse mein
> likha shell headroom pin fail, Task 331 shrink se
> takraav ka dhyaan aur "poora suite nahi chalaya"
> integration se pehle ki haalat hai — Wave 54 integration
> par shrink se headroom pin ke andar aaya (cap/pin nahi
> badhaya); current naap `docs/PERF-GATE.md` ke Wave 54
> re-naap mein hai. Ye doc us samay ka record hai. Real
> phone/screen-reader ab bhi UNTESTED hai.

Wave 52 Task 321 ne degraded notice + zehreela optional
cache self-heal diya tha, Wave 53 Task 326 ne fail source
(`badSources`) ka cache-heal. Ye task usi degraded/cache
raaste ke aur kinare jaanchta hai: zehreelay source ke woh
roop jo degraded gine hi nahi jaate the, kata (truncated)
source, bundle cache ka kram/mutation, aur khaali/BOM
optional. Jaanch asal `boot()` fake-DOM + seedha
`buildExportHtml` se hui
(`test/export-degraded-cache-wave54.test.mjs`, 11 test).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone download, asal
screen-reader ghoshna, aur dheema network jaancha nahi
gaya. BOARD/LEDGER/README/index/strings/sw.js/CHANGELOG
is task mein nahi chhue — coordinator integrate karega.
Commit/push nahi kiya. Pricing/claims nahi badle.
`src/app.js` bhi nahi chhua — fix sirf `src/exporter.js`
mein chhota hai (Task 331 exporter shrink kar raha hai,
isliye bada badlaav nahi; neeche saaf likha hai).

## Asal bug (probe se saabit, fix hue)

Teeno ek hi bimari ke roop hain: zehreela source degraded/
fail gina hi nahi jaata tha, isliye app cache kabhi khaali
nahi hota tha aur server theek hone par bhi self-heal
kabhi nahi hota tha.

1. **Css zehreela roop "style" ban jaata tha.** Adhoora
   comment ke andar ka rule (`/* kata .board{color:red}`),
   sirf string ke andar ka rule (`".board{color:red}"`,
   JSON error page `{"error":".board{color:red}"}`), aur
   zero-width/BOM ke peeche HTML — `cssUsable` in sabko
   asal style maan leta tha: fallback nahi, degraded
   notice nahi, cache zehreela. Fix: `cssUsable` adhoora
   comment tail tak kaat-ta hai, string ke andar ka rule
   nahi ginta, aur zero-width/BOM ke peeche `<` bhi HTML
   maanta hai. Asal css (comment mein apostrophe, `content`
   string mein brace, `@media`, BOM ke baad rule) par
   jhootha degraded nahi — pin hai. `@import` ab bhi
   `EXPORT_EXTERNAL_REF` fail + `badSources: ['css']`
   (security pin barkarar).
2. **`createSfx` maujood par function nahi.** `null`/`42`/
   string/`{}`/async function/async arrow/class, export-list
   se null, aur doosre module se re-export
   (`createSim as createSfx`) — sfx file mein ghus jaata
   tha, awaaz nahi milti thi (async/class par mute ka
   sach bhi bigad sakta tha), notice nahi, cache zehreela.
   Fix: `sfxCreateIsFunction` — `createSfx` asal function
   form mein ho (function decl, arrow, function expression,
   export-list local function, alias chain) tabhi sfx
   usable; comment/string ke andar likha `function
   createSfx` nahi ginta (tokenizer se jaanch). Asal
   `src/sfx.js` aur sahi roopon par jhootha degraded nahi.
3. **Kata source mari hui file banata tha.** Asli sfx file
   50/70/90% par kati, extra `}`, adhoori string/template/
   comment — export "safal" bolta tha par nikli file parse
   hi nahi hoti thi, degraded notice nahi, cache zehreela.
   Kata required module (`sim.js` 99%) ke saath bhi yahi
   tha. Fix: `sourceBalanced` jaanch (delimiter stack +
   adhoori string/template/comment, maujooda tokenizer par)
   — kata sfx degraded (drop + notice + cache saaf), kata
   required module fail (`EXPORT_MISSING_RUNTIME`,
   `badSources` sirf culprit, degraded daava nahi) taaki
   agla export dobara maange aur heal ho.
4. **Bundle cache mutation se zehreela ho sakta tha**
   (chhota): fail ka `badSources` cached bundle wali hi
   array thi — bahar se badli jaaye to agle fail ka
   heal-sach mit jaata tha. Fix: `fail()` copy deta hai.
   App khud mutation nahi karta tha; ye raksha-pin hai.

## Kinare jo sahi nikle / pin hue

| Kinara | Vyavhaar |
|---|---|
| Bundle cache kram | degraded → heal → degraded → heal: har baar degraded/warning sach, judta nahi, bhoot nahi |
| Mutation | `degraded`/`warnings`/`badSources` bahar se badalne par agla export/cache sach barkarar |
| App poison combo | null-sfx + adhoora-comment css 200: dono ka notice, fallback, parse hoti file; dobara export heal, required cache se (fetch ginati pin) |
| App kata sfx | 60% kata sfx 200: degraded sirf sfx ka, css ka daava nahi, file parse hoti hai; heal par awaaz wapas, css refetch nahi |
| App kata sim | 99% kata sim 200: download nahi, notice nahi, error status; heal par download, sirf sim refetch |
| Khaali/BOM optional | sfx `''` + css BOM/whitespace 200: cache mein nahi atakta, degraded notice, heal |

## Seema / note (sach, chhupaya nahi)

- Balance jaanch syntax jaanch nahi hai: delimiter band
  par andar se toota code (`const x = ;` required module
  mein, `createSfx` jo throw kare ya `null`/khaali object
  lautaaye) ab bhi pakda nahi jaata — Wave 51/52 wali CSP
  seema (`new Function` se parse-check nahi) waisi hi hai.
  Aise sfx par bootstrap mute chhupata hai par degraded
  notice nahi aayega; aise required module par file mari
  ho sakti hai. Ye fix kata/zehreela-cache kinara band
  karta hai, poora parser nahi hai.
- `createSfx` ke ajnabi sahi roop (import karke re-export,
  `.bind`, arrow params mein nested `)`) degraded gine
  jaayenge — game chalega, notice sach bolega, par awaaz
  bina wajah gayab ho sakti hai. Asli `src/sfx.js` seedha
  function decl hai, uspar asar nahi.
- Aadhi kati css jisme kuch asal rule bache hon wohi
  lagegi (Wave 52 seema barkarar); css string ke andar
  `/*` ho to usability jaanch galat degraded de sakti hai
  (fallback + notice, surakshit disha).
- **Shell headroom pin fail hai — flag, pin nahi
  badhaya:** `test/perf-wave5.test.js` total headroom
  41,168 B < 50 KiB pin (Wave 52/53 mein bhi fail tha;
  parallel Wave 54 kaam ke beech ka naap hai). Is task ka
  hissa `src/exporter.js` mein ~+2.3 KB raw (lazy module)
  hai — kata/zehreela jaanch ki keemat. Task 331 ka
  exporter shrink isse takra sakta hai; coordinator
  integrate par merge/shrink sambhaale. Pin/cap is task
  ne nahi chhua.
- Asal phone par degraded notice, TalkBack/VoiceOver
  ghoshna, asal server theek hone par heal — **UNTESTED**.

## Test

- Naye 11 test (`test/export-degraded-cache-wave54.test.mjs`):
  exporter seedha 7 (css zehreela roop + `@import` pin,
  css asal roop, sfx non-function roop, sfx function roop,
  kata sfx, kata required + heal, bundle cache kram +
  mutation) + fake-DOM 4 (poison combo heal, kata sfx
  heal, kata sim fail-heal, khaali/BOM optional heal).
  Fix se pehle probe mein teeno bug saabit (degraded
  khaali, kata file parse-fail); fix ke baad **11/11**.
- Poora export set (`test/export-*.test.*` +
  `test/exporter.test.js`, naye samet) — **155/155**.
- Perf/app set (perf-wave5, load-time-budget, app):
  16/17, sirf upar wala headroom pin fail.
- Poora suite nahi chalaya (parallel kaam ke beech count
  saaf nahi milte) — "poora suite green" ka daava nahi
  hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/exporter.js` — chhota bugfix: `sourceBalanced`
  (kata source), `sfxCreateIsFunction` + `sfxUsable`
  sakht, `cssUsable` sakht, kata required par
  fail+`badSources`, `fail()` mein `badSources` copy.
  Task 331 shrink se takraav ho to ye teen jaanch
  (`sourceBalanced`, `sfxCreateIsFunction`, `cssUsable`)
  aur unke do call-site bachaane hain.
- `test/export-degraded-cache-wave54.test.mjs` — naya,
  11 test
- `docs/EXPORT-DEGRADED-CACHE-WAVE54.md` — ye doc
