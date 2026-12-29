# SFX Voice Cap Kinare Aur — Wave 57 Task 347

> **Wave 59 sweep note:** neeche ki headroom/suite pending
> baatein integration se pehle ki hain. Wave 58 Task 352 mein
> music tick-timer zombie kinara bhi band hua
> (`docs/SFX-MUSIC-VOICE-WAVE58.md`); current naap
> `docs/PERF-GATE.md` par hai. Purana record historical hai,
> asal awaaz/phone UNTESTED barkaraar.

Wave 56 ne 32-note SFX voice cap + never-throw fix kiya tha.
Is task mein cap ke aur kinare jaanche aur pin kiye
(`test/sfx-voice-wave57.test.mjs`, 10 test, fake AudioContext
se oscillator/voice gin kar).

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
asal awaaz/phone UNTESTED.** Asal phone par awaaz, suspended
context ka asal vyavhaar, resume par dhun ka gap — kuch
jaancha nahi gaya. Board/README/LEDGER/CHANGELOG/index/
strings/sw.js is task mein nahi chhue — coordinator
integrate karega. Commit/push nahi kiya. Pricing/claims
nahi badle.

## Asal bug (probe se saabit, fix — sirf `src/sfx.js`)

**Suspended dhun par music voice baadh.** SFX par 32 cap tha,
par music voice par koi seema nahi thi. Suspended/
interrupted context mein `currentTime` ruka rehta hai, par
music tick (`setTimeout`) chalta rehta tha — har tick poora
loop (gali-dhun 20 note) dobara schedule karta tha, sab ek
hi ruke hue samay par. Probe: dhun shuru (20 oscillator) +
10 frozen tick = **220 live voice**, badhti hi jaati.
Resume par saare loop ek pal par blast hote aur graph mein
saikdo node jama rehte.

Fix (minimal, sirf music tick):

1. Scheduled loop ka ant (`musicNextAt`) yaad rakha jaata
   hai; `stopMusic` par saaf.
2. Suspended/interrupted haal mein loop khatam hone se pehle
   tick naya loop schedule nahi karta — bache samay ke
   hisaab se dobara jaagta hai (0.25s–loop-dur seema mein).
   Dhun band nahi hoti, `musicPlaying()` sach rehta hai.
3. Samay ruka ho par state `running` bole (ajnabi/lying
   context), tab bhi music voice **60** ki baadh-seema par
   rukti hai; cap par tick schedule skip karke timer zinda
   rakhta hai, dhun band nahi karta.
4. Agla loop `max(now + 0.05, pichla loop-ant)` se schedule
   hota hai — tick thoda jaldi fire ho to bhi naya loop
   purane ke upar nahi ghusta (gapless).

Fix ke baad probe/test numbers: suspended mein 10 tick ke
baad bhi **20** oscillator; running-state + ruka samay mein
20 tick ke baad **60** par seema; samay aage badhne par
prune hoke live voice wapas **20**.

## Pin hua vyavhaar (cap kinare)

| Kinara | Vyavhaar |
|---|---|
| Cap par nayi awaaz | Sabse purani voice chori/steal **nahi** hoti (stop/disconnect nahi); nayi awaaz poori drop, node bhi nahi bante |
| Boundary atomic | 31 voice par coin (2 note) poora drop (aadha sound nahi), tap (1 note) 32vi voice bankar allowed |
| Jagah khulna | `onended` ek slot khole; stale dohra `onended` doosra slot na khole, throw na kare; prune exact `endAt` par (`<=`), usse 0.001s pehle cap bhara |
| Music alag cap | SFX cap bhara (32) ho to dhun baje (kul 52 live); dhun baj rahi ho to bhi poora 32 SFX cap mile; `stopMusic` sirf music saaf kare, SFX cap bhara rahe |
| `startMusic` baar-baar | 20 restart ke baad live = 32 SFX + aakhiri dhun ke 12 voice; music jama nahi, SFX untouched |
| Mute cap par | 52 live voice saari saaf, `musicPlaying()` null; dobara mute par dohra stop nahi; muted play node na banaye; unmute par ruke samay par bhi turant awaaz; dobara unmute zinda voice na maare |
| `stopMusic`/`setMuted` throw | Cap par, har voice ka stop/disconnect aur har gain ka disconnect throw kare tab bhi throw nahi; slot andar se saaf, unmute ke baad awaaz baje |
| Tez repeat leak | 1000× coin = 16 safal, 32 oscillator; 5 cycle (fill + saare `onended`) = kul 160 oscillator, har cycle ant mein live 0, voice gain sab disconnect, master gain zinda |
| Cap per-instance | Do `createSfx` ek hi context par alag-alag 32 (kul 64 live); ek ka mute doosre ki voice na maare |

## Seema / note (sach, chhupaya nahi)

- Suspended dhun resume ke baad agla loop tick ke jaagne par
  schedule hoga — asal phone par gap suna nahi gaya,
  **UNTESTED**. Pehla scheduled loop resume par wahi se
  bajega jahan samay ruka tha (ye design hai, phone par
  saabit nahi).
- Music 60-seema sirf baadh rok hai; aam haal mein live
  music voice ~20–22 rehti hai (prune ke baad). Ruke samay
  + running state wale ajnabi context mein 3 loop tak
  overlap ho sakta hai — asal browser mein running context
  ka samay rukta nahi, ye sirf suraksha-seema hai.
- `src/sfx.js` is fix se kuch bada hua hai aur export mein
  embed hota hai — export/shell headroom pin coordinator
  integrate par jaanche (Wave 56 doc mein headroom pehle se
  tang tha). Is task mein sirf apni test chali hai, poora
  suite nahi — "poora suite green" ka daava nahi hai.
  Khaas taur par Wave 56 ka music-tick test (bina samay
  badhaye live tick) coordinator chalaye; design usse
  compatible rakha hai (running state mein tick schedule
  karta rehta hai), par is task mein wo test chalaya nahi
  gaya.
- Asal awaaz/phone/TalkBack/VoiceOver — **UNTESTED**.

## Test

- Naye 10 test (`test/sfx-voice-wave57.test.mjs`): cap
  boundary/no-steal, onended/stale/prune-exact, music alag
  cap dono taraf, startMusic restart, mute cap par,
  stop/mute throw-safety toote node par, tez repeat leak
  gin kar (5 cycle), suspended tick baadh + resume gapless,
  running-state ruka samay 60-seema + recovery, per-instance
  cap. Chalaya: `node --test test/sfx-voice-wave57.test.mjs`
  — **10/10 pass**. Sirf yahi test chalaya gaya (task nirdesh).

## Chhue gaye file

- `src/sfx.js` — music loop-end yaad, suspended tick defer,
  music voice 60-seema, gapless agla loop. (Sirf yahi src
  file; app/exporter nahi chhue.)
- `test/sfx-voice-wave57.test.mjs` — naya, 10 test
- `docs/SFX-VOICE-WAVE57.md` — ye doc
