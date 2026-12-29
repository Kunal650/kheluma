# SFX Crash Kinare Aur Gehre — Wave 56 Task 342

> **Wave 57 sweep note:** neeche seema/test mein likha
> shell headroom pin fail aur "poora suite nahi chalaya"
> integration se pehle ki haalat hai — Wave 56
> integration ho gaya, comment condense se headroom pin
> ke andar aaya (cap/pin nahi badhaya); current naap
> `docs/PERF-GATE.md` ke Wave 56 re-naap mein hai. Voice
> cap / band-context seema aur real phone UNTESTED
> barkaraar hai. Ye doc us samay ka record hai.

Wave 55 ne degraded sfx (toota module/partial return) teeno
parat par theek kiya tha. Is task mein asal `src/sfx.js` ke
crash kinare jaanche: band/suspended AudioContext, `createSfx`
throw, sfx function beech mein throw, bahut tez repeat play,
mute/unmute race, volume NaN/Infinity, oscillator leak, export
ke andar toota sfx, aur editor playtest mein sfx crash. Jaanch
fake AudioContext + asal `buildExportHtml` nikli file fake-DOM
boot/play + asal `boot()` fake-DOM playtest se hui
(`test/sfx-crash-wave56.test.mjs`, 14 test).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
real phone UNTESTED.** Asal phone par awaaz/mute, asal
AudioContext ka band/suspended vyavhaar, TalkBack/VoiceOver
ghoshna — kuch jaancha nahi gaya. README/BOARD/LEDGER/
CHANGELOG/sw.js is task mein nahi chhue — coordinator
integrate karega. Commit/push nahi kiya. Pricing/claims
nahi badle.

## Asal bug (probe se saabit, fix hue — sirf `src/sfx.js`)

1. **Mute/stop/volume throw karte the.** `musicGain.gain`
   access throw kare to `setMuted`/`stopMusic`/
   `setMusicVolume` exception phenkte the — editor mein mute
   button desync, exit-play aadha rukta, volume slider handler
   girta (setting save nahi hoti). Fix: teeno kabhi throw na
   karein (`quiet` guard).
2. **Beech-note throw poora play maarta + drone leak.**
   Ek hi try/catch poore recipe par tha: `osc.stop()` throw
   kare to started oscillator graph mein juda reh jaata
   (leak/drone) aur baaki notes bhi nahi bajte the. Fix:
   per-note `addVoice` (SFX + dhun dono) — toota note
   stop/disconnect karke saaf, baaki notes bajein; khatam
   voice `onended`/prune par disconnect (graph leak nahi).
3. **Tez repeat play par node baadh.** 500 baar `play('coin')`
   = 1000 oscillator, koi seema nahi. Fix: ek saath 32 SFX
   note cap; samay beetne (`currentTime` prune) ya `onended`
   par jagah khaali.
4. **Band context hamesha ke liye awaaz maarta tha.**
   Context `closed` ho jaaye to factory dobara kabhi nahi
   poochha jaata tha; `interrupted` state (iOS call ke baad)
   par `resume()` hi nahi hota tha. Fix: band context par
   purana graph/timer saaf karke naya context (lifetime seema
   8, baadh nahi), suspended+interrupted dono par resume
   (reject/throw safe), factory throw/garbage/band par usi
   play mein seema-baddh retry (3 nakami ke baad ruk jaaye,
   nakam context `close()` karke slot khaali).
5. **`createSfx`/naam throw editor frame loop maar sakte the.**
   Opts ke throwing getter, storage getter, aur throwing
   `toString` wala naam/id `createSfx`/`play`/`startMusic`/
   `soundForEvent` se throw karte the; editor frame loop mein
   `requestAnimationFrame` aakhir mein hai, isliye ek throw =
   khel mara. Fix: opts/storage safe-read, naam sirf string
   ho to hi awaaz (`own` jaanch) — poori sfx API never-throw.
6. **MusicGain connect-throw ke baad chup "dhun".**
   Unconnected gain yaad reh jaata tha: agli `startMusic`
   safal bolti, `musicPlaying()` jhooth, timer oscillator
   churn karta rehta. Fix: connect safal hone ke baad hi gain
   yaad; ek bhi note na baje to `startMusic` false sach bole.
7. **Mute/unmute race + tick throw.** Mute/stop par scheduled
   music/SFX notes zinda rehte the — unmute+restart par
   purani dhun nayi ke upar bajti thi. Music tick ke andar
   throw uncaught banta tha aur timer chain mar jaati thi
   (`musicPlaying()` phir bhi jhooth). Fix: mute/stop par
   scheduled voice stop+disconnect, tick try/catch +
   generation guard (purana tick nayi dhun mein na ghuse),
   tooti dhun par `musicPlaying()` null sach.

## Kinare jo sahi nikle / pin hue

| Kinara | Vyavhaar |
|---|---|
| Volume NaN/Infinity/-Infinity/ajnabi | Master volume default/clamp mein, music volume purana sach rakhe; gain param tak non-finite kabhi nahi (record karke pin) |
| `currentTime` NaN/Infinity/negative | Schedule samay 0 par safe, start time hamesha finite |
| Resume reject/throw, state getter throw | Play/unlock safe, khel na ruke |
| Mute toggle baarish (50x) | Throw nahi, aakhir ki haalat sach, awaaz wapas |
| Export toota sfx | Degraded + notice teeno bhasha (hi/en/hinglish) sach, mute chhupa, file boot+300 frame khele, external 0; saaf export par notice `null` |
| Export asal sfx + toota AudioContext | Oscillator-throw / band context / constructor-throw — teeno mein frame loop zinda, mute dikhe, context banane ki baadh nahi (≤6) |
| Editor playtest toota AudioContext | Play mode, 210 frame, jump awaaz koshish, mute toggle aria-pressed sach, exit-play — loop zinda, desync nahi |
| Cache heal | Wave 55 wala vyavhaar barkarar (degraded set dobara pass; is task mein exporter/app cache nahi chhua) |

## Seema / note (sach, chhupaya nahi)

- **Voice cap ka asar:** ek hi pal mein 32 se zyada SFX note
  maange jaayein to poora sound skip hoga (aadha nahi bajega).
  Aam khel mein itne ek-saath note nahi hote; suspended
  context mein samay ruka rehta hai, isliye cap bharne par
  resume tak nayi awaaz ruki rahegi — ye jaan-bujh kar hai
  (unlock par purani awaazon ki baadh na baje).
- **Band-context recovery seema:** lifetime 8 baar band
  context badla jaayega; uske baad awaaz band, khel chalta
  rahega. Factory lagataar nakam ho to 3 koshish ke baad
  ruk jaayega (har play par churn nahi) — transient nakami
  (2 throw ke baad safal) usi play mein recover hoti hai.
- Dhun ke note attack ab SFX jaisa `min(0.01, dur/4)` hai
  (pehle fixed 0.02s) aur frequency `setValueAtTime` se
  lagti hai jab uplabdh ho — asal phone par farak suna nahi
  gaya, **UNTESTED**.
- **Shell headroom pin fail hai — flag, pin nahi badhaya:**
  `test/perf-wave5.test.js` total headroom naap ke samay
  40,410 B < 50 KiB pin. Wave 55 doc mein bhi yahi pin
  parallel kaam ke beech 40.5 KiB par fail tha; is task ka
  `src/sfx.js` hissa sankshipt karke rakha gaya hai
  (export headroom pin neeche pass hai). Coordinator
  integrate par headroom sambhaale.
- Export size: sabse badi template file pin (106 KiB) se
  12 KiB+ neeche wala Wave 55 shrink pin pass hai
  (`test/export-shrink-wave55.test.mjs`).
- Asal phone par band/suspended context, mute/awaaz,
  TalkBack/VoiceOver ghoshna — **UNTESTED**.

## Test

- Naye 14 test (`test/sfx-crash-wave56.test.mjs`):
  suspended/interrupted/resume-reject, closed recovery +
  seema, factory throw/garbage + ajnabi `currentTime`,
  createSfx getter/evil naam, beech-note throw (osc/stop/
  connect/freq/gain), mute/stop/volume never-throw, tez
  repeat cap + onended/prune, mute/unmute race, music tick
  race/throw, musicGain connect-throw, volume NaN/Infinity,
  export degraded notice teeno bhasha, export toota
  AudioContext frame loop, editor playtest crash. Fix se
  pehle probe mein saato bug-varg saabit; fix ke baad
  **14/14**.
- Sambandhit purane set — **147/147**: sfx + sfx-wave5 +
  wave9-depth + wave10 + sound-mobile-speaker +
  editor-memory-leak + degraded Wave 52/53/54/55 +
  exporter + export-play-sim + shrink (purana/wave54/
  wave55). Cache heal Wave 55 test mein barkarar saabit.
- Perf set: sirf upar wala shell headroom pin fail
  (parallel kaam ke beech ka naap, Wave 55 se jaari).
- Poora suite nahi chalaya (parallel kaam ke beech count
  saaf nahi milte) — "poora suite green" ka daava nahi
  hai, coordinator integrate par chalaye.

## Chhue gaye file

- `src/sfx.js` — never-throw API, per-note voice cleanup,
  voice cap, closed-context recovery, tick generation
  guard, musicGain connect sach. (Sirf yahi src file;
  app/exporter nahi chhue.)
- `test/sfx-crash-wave56.test.mjs` — naya, 14 test
- `docs/SFX-CRASH-WAVE56.md` — ye doc
