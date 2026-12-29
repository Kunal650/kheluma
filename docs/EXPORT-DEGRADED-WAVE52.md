# Export Degraded Kinare — Wave 52 Task 321

> **Wave 53 sweep note:** neeche seema/test hisse mein likha
> shell headroom pin fail aur "poora suite nahi chalaya"
> integration se pehle ki haalat hai — Wave 52 integration par
> shrink se headroom pin ke andar aaya (cap/pin nahi badhaya);
> current naap `docs/PERF-GATE.md` ke Wave 52 re-naap mein hai.
> Ye doc us samay ka record hai. Real phone/screen-reader ab
> bhi UNTESTED hai.

Wave 51 Task 316 ne optional sfx/css fail par degraded
export + self-heal refetch diya tha
(`docs/EXPORT-RUNTIME-FAIL-WAVE51.md`). Ye task usi
degraded raaste ke aur kinare jaanchta hai: dono optional
fail, degraded+required fail mix, degraded notice teeno
bhasha mein user tak sach, degraded export asal mein
chalta hai ya nahi (play sim / external 0), self-heal
dobara export par, cache zehreela to nahi, stale export
ke saath degraded. Jaanch asal `boot()` fake-DOM +
seedha `buildExportHtml` + nikli file ko byte-verbatim
fake-DOM mein khelkar hui
(`test/export-degraded-wave52.test.mjs`, 15 test).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone download, asal
screen-reader ghoshna, aur dheema network jaancha nahi
gaya. BOARD/LEDGER/README/index/strings/sw.js/CHANGELOG
is task mein nahi chhue — coordinator integrate karega.
Commit/push nahi kiya. Pricing/claims nahi badle.

## Teen asal bug (probe se saabit)

1. **Degraded export chup tha.** Dono optional gayab hon
   to file banti thi, size report "safal" bolta tha, par
   `warnings` khaali aur `#export-notice` khaali — user ko
   awaaz/style gayab hone ki khabar hi nahi milti thi.
   Fix: exporter `degraded: ['sfx'|'css']` deta hai aur
   bani hui file par `EXPORT_DEGRADED_SFX/CSS` warning
   lagata hai; `formatExportDegradedNotice`
   (`src/error-messages.js`) teeno bhasha (hi/en/
   hinglish) mein sach bolta hai — kya gayab hai, game
   chalega, net theek ho to dobara export karo. Notice
   signboard warning ke saath ek hi `#export-notice`
   (role=status) mein judta hai, ek doosre ko kuchalta
   nahi; bhasha badalne par nayi boli + `lang` attribute
   (hinglish = `hi-Latn`); heal/JSON/clean export par
   saaf, bhoot notice wapas nahi.
2. **Toota sfx optional hote hue bhi export bigaadta
   tha.** `createSfx` gayab stub file mein ghus jaata tha
   (mute chhupa, awaaz nahi, khabar nahi); galat dep ya
   default-export wala sfx poora export fail kar deta
   tha. Fix: `sfxUsable` jaanch — transform error,
   `createSfx` gayab, dep/import na mile, ya
   external-load construct ho to sfx drop + degraded,
   baaki export chalta hai.
3. **Comment-only/JSON css "style" ban jaati thi aur
   cache zehreela ho jaata tha.** `/* kata */` css par
   fallback nahi lagta tha; app use cache kar leta tha,
   isliye server theek hone par bhi self-heal kabhi nahi
   hota tha. Comment-only sfx ke saath bhi yahi tha.
   Fix do parat mein: exporter mein rule-hi-nahi css
   (comment-only/JSON/garbage) par `FALLBACK_CSS` +
   degraded; app degraded warning par wahi zehreeli
   cached value khaali kar deta hai (identity jaanch ke
   saath, healed value kabhi nahi udti), taaki agla
   export dobara maange aur heal ho.

## Kinare jo sahi nikle / pin hue

| Kinara | Vyavhaar |
|---|---|
| Dono optional fail (404) | Download + dono ka notice; dobara export par dono heal, notice saaf, required cache se (fetch ginati pin) |
| Degraded+required mix | Required fail: file nahi, error status, degraded notice nahi (file bani nahi to daava nahi); required heal + optional down: degraded file + notice; phir poora heal |
| Exporter mix | Required gayab + dono degraded: `ok:false`, degraded list sach दर्ज, par degraded warning nahi |
| Partial heal | sfx heal + css down: notice sirf css ka; healed sfx dobara fetch nahi |
| Degraded file khelti hai | Verbatim boot, HUD zinda, touch button, 180 frame daayein, restart, mute chhupa (awaaz nahi ka sach), network trap 0, `externalRequests: 0` |
| Stale degraded | HTML pending + JSON safal, phir der wala degraded completion: download milta hai par JSON ka notice/status nahi kuchalta; agla taaza export degraded sach dikhata hai |
| Signboard + degraded | Kata board + dono degraded ek notice mein teeno sach; saaf JSON dono saaf kare |
| Saaf export | `degraded: []`, koi degraded warning/notice nahi |
| `@import` css | Ab bhi `EXPORT_EXTERNAL_REF` fail — degraded ke naam par external css andar nahi (security pin barkarar) |

## Seema / note (sach, chhupaya nahi)

- Css jaanch "koi asal rule hai ya nahi" tak hai: aadhi
  kati css jisme kuch rule bache hon wohi lagegi
  (degraded nahi gini jaayegi) — bachi hui style asal
  hai, par poori hai ya nahi ye jaanch nahi hoti.
  External-load shabd (jaise `fetch(`) wali garbage css
  fallback ki jagah pehle ki tarah fail hogi
  (fail-closed security vyavhaar).
- Sfx jaanch export/dep/external tak hai: `createSfx`
  maujood par andar se toota ho (syntax/runtime) to
  bootstrap use try/catch mein chhupata hai, par degraded
  notice nahi aayega. Wave 51 wali CSP seema (syntax
  check `new Function` se nahi) yahan bhi waisi hai.
- Degraded har export par 1–2 fetch dobara maangta hai
  (self-heal ke liye) — Wave 51 ka vyavhaar, badla nahi.
- **Shell headroom pin fail hai — flag, pin nahi
  badhaya:** `test/perf-wave5.test.js` total headroom
  47,565 B < 50 KiB pin (naap is task ke aakhir mein,
  parallel Wave 52 kaam ke beech). Is task ka hissa
  ~+3.6 KB raw hai (`src/app.js` 89,727 → 90,359;
  `src/exporter.js` lazy 62,084 → 63,530;
  `src/error-messages.js` 37,379 → 38,908) — notice ki
  teeno bhasha ki boli hi iska bada hissa hai. Initial
  shell cap (621.5/700 KiB) aur export size pin
  (`export-shrink`) pass hain. Coordinator integrate
  par shrink ya pin-faisla kare; is task ne pin nahi
  chhua.
- Asal phone par degraded notice dikhna, TalkBack/
  VoiceOver ghoshna, asal server theek hone par heal —
  **UNTESTED**.

## Test

- Naye 15 test (`test/export-degraded-wave52.test.mjs`):
  exporter seedha 8 (dono gayab, saaf, stub+comment,
  toota sfx teen roop, JSON css + `@import` pin, mix,
  notice teeno bhasha, verbatim play) + fake-DOM 7
  (dono 404 + heal, mix teen kadam, zehreela cache,
  partial heal, bhasha teeno + bhoot nahi, signboard+
  degraded, stale degraded). Fix se pehle probe mein
  teeno bug saabit (warnings khaali, stub ghusa, toota
  sfx fail, comment css bina fallback); fix ke baad
  **15/15**.
- Sambandhit purane set: export-runtime-fail-wave51,
  export-stale-wave50, export-notice-more,
  export-signboard-warning-wave48, exporter,
  export-regression, export-door-more, export-play-sim,
  export-win-lose-copy, export-shrink — **112/112**.
  Security/app/error-messages/load-time set
  (security-wave5/26, wave7-error-messages, app,
  load-time-budget, perf-remeasure) pass; perf-wave5
  mein sirf upar wala headroom pin fail (16/17 us set
  mein).
- Poora suite nahi chalaya (parallel kaam ke beech
  count saaf nahi milte) — "poora suite green" ka
  daava nahi hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/exporter.js` — `sfxUsable`/`cssUsable`, degraded
  list + warning (sirf bani file par), stub/toota sfx
  drop, garbage css par fallback
- `src/error-messages.js` — `formatExportDegradedNotice`
  teeno bhasha
- `src/app.js` — notice mein board+degraded jodna,
  zehreela optional cache khaali (self-heal)
- `test/export-degraded-wave52.test.mjs` — naya, 15 test
- `docs/EXPORT-DEGRADED-WAVE52.md` — ye doc
