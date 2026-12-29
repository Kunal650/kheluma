# SFX Music Voice Cap Kinare Aur — Wave 58 Task 352

> **Wave 59 sweep note:** neeche ka "coordinator integrate
> karega" integration se pehle ka hai — Wave 58 integration
> ho gaya, current board `docs/BOARD.md` par hai. Purana
> record historical hai, asal awaaz/phone UNTESTED barkaraar.

Wave 57 ne music voice 60-seema + suspended tick defer fix
kiya tha. Is task mein usi music voice vyavhaar ke aur kinare
jaanche aur pin kiye (`test/sfx-music-voice-wave58.test.mjs`,
11 test, fake AudioContext + fake timer se oscillator/voice/
timer gin kar): suspended/resume, mute race, stopMusic, theme
badalna, lamba loop, cap par drop.

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
asal awaaz/phone UNTESTED.** Asal phone par awaaz, suspended/
interrupted context ka asal vyavhaar, resume par dhun ka gap,
mute/stop ka sunai dene wala asar — kuch jaancha nahi gaya.
Board/README/LEDGER/CHANGELOG/index/strings/sw.js is task mein
nahi chhue — coordinator integrate karega. Commit/push nahi
kiya. Pricing/claims nahi badle.

## Asal bug (probe se saabit, fix — sirf `src/sfx.js`)

**Tick timer throw par zombie dhun.** Music tick ke aakhir
wala `setTimeout(tick, dur * 1000)` try/catch ke **bahar** tha,
jabki suspended-defer aur cap-drop branch ke timer try ke
andar the. Probe: aam tick mein loop schedule hone ke baad
`setTimeout` throw kare to error **uncaught** banta tha aur
`musicPlaying()` ab bhi `'gali-dhun'` bolta tha — timer chain
mari hui, koi agla loop kabhi nahi, par dhun "chalti" dikhti
thi (probe numbers: THREW `timer boom`, playing=`gali-dhun`,
timers=0, oscillator=40). Defer branch mein wahi throw saaf
`stopMusic()` karta tha — teeno branch ka vyavhaar alag tha.

Fix (minimal, sirf tick ka aakhiri timer): timer scheduling
try ke andar le gaye, comment ke saath. Ab timer throw par
`stopMusic()` — `musicPlaying()` null, saari music voice saaf,
koi timer nahi bacha, aur theek hone par `startMusic` dobara
chal sakta hai. Teeno branch (aam/defer/cap) ek jaisi.
Regression test probe wale haal ko pin karta hai; fix se pehle
probe mein wahi haal throw + zombie deta tha.

Note: asal browser mein `setTimeout` aam taur par throw nahi
karta — ye never-throw/zombie-state suraksha hai, phone par
sunaai dene wala badlaav daava nahi. **Asal awaaz/phone
UNTESTED.**

## Pin hua vyavhaar (music voice kinare)

| Kinara | Vyavhaar |
|---|---|
| Suspended boundary | Loop-ant se 0.5s pehle defer (wait 0.25s–dur seema, busy-loop nahi); exact `t+0.1 == musicNextAt` par ek gapless loop schedule, uske baad suspended mein phir defer — baadh nahi |
| Interrupted | Ruka samay = defer (suspended jaisa); samay badhe to tick agla loop schedule kare, dhun atke nahi; `resume()` reject kare tab bhi `startMusic` throw na kare |
| Resume bada jump | Suspended ke baad samay +10000s: miss hue loop ka catch-up burst nahi, sirf ek naya loop, purani voice prune, agla tick gapless chaal par |
| Mute race | Resume pura hone se pehle mute: dhun band, timer saaf, voice 0; resume resolve + stale tick fire ho tab bhi dhun na jage, node na bane; unmute purani dhun khud na chalaye; nayi `startMusic` saaf, stale tick use na maare |
| `stopMusic` | Idempotent (dobara safe), timer 0, music gain 0; band haal mein `setMusicVolume` gain na khole par level yaad rakhe, nayi dhun par lage; purani voice ke stale `onended`/tick nayi dhun ki voice na maarein |
| Theme badalna | Invalid theme par purani dhun chalti rahe; cap 60 par switch = purani saaf, nayi 12, ek timer; 20 tez switch ke baad sirf aakhiri loop (20 voice), ek timer chain |
| Theme fail sach | Nayi dhun ka ek bhi note schedule na ho (oscillator throw) to `false`, purani dhun bhi band, `musicPlaying()` null, timer 0 — aadhi zombie dhun nahi; theek hone par restart chale. Muted `startMusic` volume bhi ignore kare; `setMusicVolume` muted mein yaad rakhe |
| Lamba loop | Pahad (12.86s) 50 cycle: har cycle thik 12 note (kul 612 oscillator), loop start gapless (drift nahi, 1e-9 ke andar), live voice ≤13 (12 + ant wala 1), ek timer chain; stop par sab saaf, voice gain leak nahi, master/musicGain zinda |
| Cap exact drop/fit | 41 live par 41+20=61 > 60: poora loop drop, node nahi bane, dhun band nahi, agla tick ek loop baad; 40 live par 40+20=60 exact fit allowed; pahad 12×5 = exact 60, chhatha loop drop; music cap par bhi SFX tap baje |
| Timer throw (bug) | Aam tick aur defer branch dono mein `setTimeout` throw = uncaught nahi, `musicPlaying()` null, voice saaf, timer 0; fail ke baad restart chale |
| Closed context | Tick closed dekhe to throw nahi, dhun saaf band, voice/timer saaf; agli `startMusic` naya context banakar wahi theme bajaye |

## Seema / note (sach, chhupaya nahi)

- Theme switch fail ho to purani dhun wapas nahi aati —
  chup ho jaata hai (upar pin hai). Purani dhun bachane wala
  rollback nahi banaya: `scheduleLoop` voice list nahi deta,
  rollback bada badlaav hota; `false` + saaf band imaandaar
  vyavhaar hai, zombie nahi.
- Suspended dhun resume ke baad agla loop tick ke jaagne par
  schedule hoga — asal phone par gap suna nahi gaya,
  **UNTESTED**. Boundary par suspended mein ek loop pehle se
  schedule ho jaata hai (gapless design), phone par saabit
  nahi.
- `src/sfx.js` is fix se sirf kuch line bada hua (timer try ke
  andar + comment) aur export mein embed hota hai —
  export/shell headroom pin coordinator integrate par jaanche
  (Wave 57 doc mein headroom tang tha). Is task mein sirf apni
  test chali hai, poora suite nahi — "poora suite green" ka
  daava nahi hai.
- Asal awaaz/phone/TalkBack/VoiceOver — **UNTESTED**.

## Test

- Naye 11 test (`test/sfx-music-voice-wave58.test.mjs`):
  suspended boundary exact, interrupted + resume-reject,
  resume bada jump, mute race stale tick, stopMusic
  idempotent/gain/stale signal, theme switch invalid/cap/tez,
  theme fail + muted volume, pahad 50 cycle lamba loop, cap
  exact drop/fit, timer-throw regression, closed context.
  Chalaya: `node --test test/sfx-music-voice-wave58.test.mjs`
  — **11/11 pass**. Sirf yahi test chalaya gaya (task nirdesh).

## Chhue gaye file

- `src/sfx.js` — tick ka aakhiri `setTimeout` try ke andar
  (timer throw par zombie dhun fix). (Sirf yahi src file;
  app/exporter nahi chhue.)
- `test/sfx-music-voice-wave58.test.mjs` — naya, 11 test
- `docs/SFX-MUSIC-VOICE-WAVE58.md` — ye doc
