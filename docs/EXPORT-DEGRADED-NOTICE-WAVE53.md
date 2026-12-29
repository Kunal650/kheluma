# Export Degraded Notice Kinare — Wave 53 Task 326

> **Wave 55 sweep note:** degraded/cache ke aur kinare
> Wave 54 Task 332 mein band hue
> (`docs/EXPORT-DEGRADED-CACHE-WAVE54.md`): css zehreela roop
> "style" ban jaata tha, `createSfx` function na ho to bhi
> file mein ghus jaata tha, aur kata source mari hui file
> banata tha — teeno ab degraded/fail gine jaate hain aur
> `badSources` se cache heal hota hai. Neeche seema mein
> likha shell headroom pin fail integration se pehle ki
> haalat hai — Wave 54 Task 331 export shrink
> (`docs/EXPORT-SHRINK-WAVE54.md`) aur integration shrink se
> headroom pin ke andar aaya (cap/pin nahi badhaya); current
> naap `docs/PERF-GATE.md` ke Wave 54 re-naap mein hai. Ye
> doc us samay ka record hai. Real phone/screen-reader ab
> bhi UNTESTED hai.

Wave 52 Task 321 ne degraded export ka sach notice
(teeno bhasha), toota sfx drop, aur zehreela optional
cache self-heal diya tha
(`docs/EXPORT-DEGRADED-WAVE52.md`). Ye task usi notice
ke aur kinare jaanchta hai: bhasha badalna notice khule
hue aur export pending ke dauraan, heal ke baad purani
warning ka bhoot, do degraded ek saath (concurrent
click + duplicate warning), stale degraded completion
naye game par, JSON vs HTML notice switching, aur
aria-live duplicate ghoshna. Jaanch asal `boot()`
fake-DOM + seedha `buildExportHtml` /
`formatExportDegradedNotice` se hui
(`test/export-degraded-notice-wave53.test.mjs`, 17 test).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone download, asal
screen-reader ghoshna, aur dheema network jaancha nahi
gaya. BOARD/LEDGER/README/index/strings/sw.js/CHANGELOG
is task mein nahi chhue — coordinator integrate karega.
Commit/push nahi kiya. Pricing/claims nahi badle.

## Ek asal bug (probe se saabit, fix hua)

**External-ref wali css / toota required module cache
mein zehreela atak jaata tha — self-heal kabhi nahi.**
Wave 52 ne comment-only css/sfx ka zehreela cache theek
kiya tha (degraded warning par cache khaali), par jo
source export ko *fail* karta tha uska raasta bacha tha:
`styles.css` 200 par `@import`/external `url()` wali
aaye to export `EXPORT_EXTERNAL_REF` se fail hota tha
(security pin sahi), lekin wohi css app cache mein reh
jaati thi — server theek hone par bhi har retry wahi
zehreeli css istemal karke fail hota tha, css dobara
mangi hi nahi jaati thi (probe: heal ke baad bhi
download nahi, fetch ginati 1). Toote required module
(`sim.js` export gayab / external construct) ke saath
bhi yahi tha.

Fix do parat mein, Wave 52 ke sach-pin barkarar rakhkar
(file bani nahi to degraded warning/notice nahi):

- Exporter fail par `badSources` deta hai — fail ki
  wajah wale source ke naam: external-ref mein sirf
  culprit (`css` ya woh module), transform/no-export
  mein woh module, unresolved import mein importer+dep
  dono (galti dono taraf ho sakti hai), cycle mein sab
  module, runtime-too-large mein sab source. Saaf
  export, validation fail, aur required-gayab par
  `badSources: []` — theek cache bekaar khaali nahi hota.
- App `badSources` wale cached source identity jaanch
  ke saath khaali kar deta hai (healed/fresh value kabhi
  nahi udti; stale fail bhi zehreela cache saaf karta
  hai par notice/status nahi kuchalta). Agla export
  dobara maangta hai aur heal ho jaata hai; culprit ke
  alawa theek source cache se hi aate hain (fetch ginati
  pin: css heal par sfx/sim refetch nahi).

## Kinare jo sahi nikle / pin hue

| Kinara | Vyavhaar |
|---|---|
| Bhasha cycle, notice khula (dono degraded + kata board) | hi→en→hinglish→hi: har sach ek hi baar, `lang` attribute sahi (hinglish `hi-Latn`), hi par wapas wahi text (judta nahi); same-lang dobara chunne par write nahi; ajnabi lang value par Hindi fallback |
| Bhasha pending ke dauraan | Click hi mein, pending mein en: notice+status en boli mein, file click wali bhasha (hi) ki; pending mein notice pehle se nahi dikhta |
| Ulta partial heal (css theek, sfx down) | Notice sirf sfx ka; en mein bhi css ka daava nahi; poora heal ke baad teeno bhasha mein bhoot nahi |
| Heal ke baad server phir down | Cache wali file sach mein poori hai — jhootha degraded notice nahi, refetch bhi nahi |
| Heal ke baad JSON kata | Sirf board sach, degraded kisi bhasha mein wapas nahi |
| JSON pehle, optional down | JSON saaf, sfx/css fetch hi nahi; HTML degraded notice; JSON saaf notice saaf kare, bhasha badalne par bhoot nahi; HTML phir degraded to wahi text phir likha jaaye (ghoshna zaroori) |
| JSON kata ↔ HTML degraded switching | Notice badalta hai, judta nahi — purana sach atka nahi, har hissa ek baar |
| Do degraded click ek saath | Do download, dono degraded file, shared load (sfx/css ek-ek fetch), notice ek hi write |
| Wahi degraded dobara export | Duplicate write/ghoshna nahi; board kata judne par ek naya write, har sach ek baar |
| Duplicate/mixed warning formatter ko | Har hissa ek baar, kram sthir; case-alag/ajnabi degraded code par daava nahi (null) |
| Aria kram | Pehle `hidden=false`, phir text (live-region ghoshna); saaf par pehle chhupao; sthir `role=status` + `aria-live=polite` pin |
| Stale degraded + import adopt + naye game ka JSON kata | Stale download purane game ka mile, par naye game ka board notice/status/write na kuchle, degraded ghuse nahi; bhasha badalne par bhoot nahi; taaza export par degraded+board sach dikhe |
| Degraded khula + import adopt | Notice turant saaf, teeno bhasha mein bhoot nahi; naye game ka asal degraded phir dikhe |
| Degraded khula + validation fail | File nahi, notice saaf, status error; theek cache khaali nahi (sim fetch ginati pin); recovery par degraded sach wapas |
| Stale zehreela fail (css `@import`) | JSON board notice/status na kuchle, duplicate write nahi; fresh export heal, notice saaf |

## Seema / note (sach, chhupaya nahi)

- External css ab bhi fail-closed hai (degraded ke naam
  par andar nahi) — Wave 52 ka security pin barkarar;
  is task ne sirf uska cache-heal theek kiya. User ko
  error status milta hai, degraded notice nahi (file
  bani hi nahi).
- Unresolved import mein importer+dep dono cache se
  saaf hote hain (culprit pakka nahi) — agle export par
  1–3 extra fetch, sirf fail ke baad. Baaki raaston par
  sirf culprit saaf hota hai.
- Wahi degraded warning dobara export par screen-reader
  ko phir ghoshit nahi hoti (Task 306 ka duplicate-pin);
  download/status se pata chalta hai. Saaf hone ke baad
  wahi text phir aaye to ghoshna hoti hai.
- **Shell headroom pin fail hai — flag, pin nahi
  badhaya:** `test/perf-wave5.test.js` total headroom
  46.4 KiB < 50 KiB pin (naap is task ke aakhir mein,
  parallel Wave 53 kaam ke beech; Wave 52 ke aakhir mein
  bhi fail tha). Is task ka hissa ~+1.2 KB raw hai
  (`src/app.js` 90,359 → 90,767; `src/exporter.js` lazy
  63,530 → 64,365). Initial shell cap (620.7/700 KiB)
  aur export size pin (`export-shrink`) pass hain.
  Coordinator integrate par shrink ya pin-faisla kare;
  is task ne pin/cap nahi chhua.
- Asal phone par notice dikhna, TalkBack/VoiceOver
  ghoshna (kram fake-DOM se pin hai, asal SR nahi),
  asal server theek hone par heal — **UNTESTED**.

## Test

- Naye 17 test
  (`test/export-degraded-notice-wave53.test.mjs`):
  formatter/exporter 2 (duplicate/mixed/ajnabi code,
  badSources ke sab raaste + saaf/validation/gayab par
  khaali) + fake-DOM 15 (zehreela css heal, toota sim
  heal, stale zehreela fail, bhasha cycle, pending
  bhasha, ulta partial heal + server-phir-down, heal
  ke baad JSON kata, JSON-pehle/switching 2, concurrent
  do click, duplicate write, aria kram, stale degraded
  naye game par, adopt par saaf, validation fail
  recovery). Fix se pehle probe mein bug saabit
  (badSources gayab, css/sim heal timeout, stale fresh
  heal timeout); fix ke baad **17/17**.
- Sambandhit purane set: export-degraded-wave52,
  export-runtime-fail-wave51, export-stale-wave50,
  export-notice-more, export-signboard-warning-wave48,
  exporter, export-regression, export-door-more,
  export-play-sim, export-win-lose-copy, export-shrink
  — **127/127**.
- Perf/app/security set (perf-wave5, load-time-budget,
  perf-remeasure, app, wave7-error-messages,
  security-wave5/26): 60/61, sirf upar wala headroom
  pin fail.
- Poora suite nahi chalaya (parallel kaam ke beech
  count saaf nahi milte) — "poora suite green" ka
  daava nahi hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/exporter.js` — fail par `badSources` (external/
  transform/no-export/unresolved/cycle/too-large)
- `src/app.js` — `badSources` wala cached source
  identity jaanch ke saath khaali (self-heal)
- `test/export-degraded-notice-wave53.test.mjs` — naya,
  17 test
- `docs/EXPORT-DEGRADED-NOTICE-WAVE53.md` — ye doc
