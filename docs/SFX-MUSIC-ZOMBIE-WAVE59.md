# SFX Music Zombie Kinare Aur — Wave 59 Task 357

Wave 58 ne tick timer throw par zombie dhun fix ki thi. Is
task mein music zombie ke aur kinare jaanche aur pin kiye
(`test/sfx-music-zombie-wave59.test.mjs`, 14 test, fake
AudioContext + fake timer se oscillator/voice/timer gin kar):
`setTimeout` throw har branch, suspended/resume race, mute/
stop beech tick, theme badalna, lamba loop, voice cap,
AudioContext band hona.

**Honest state: pilot gate 0/10, users 0, revenue ₹0,
asal awaaz/phone UNTESTED.** Asal phone par awaaz, suspended/
interrupted context ka asal vyavhaar, band context ka asal
karan — kuch jaancha nahi gaya. Board/ledger/README/CHANGELOG/
SW is task mein nahi chhue — coordinator integrate karega.
Commit/push nahi kiya. Pricing/claims nahi badle.

## Asal bug (probe se saabit, fix — sirf `src/sfx.js`)

**Beech-mein aaya mute/stop/switch zombie dhun banata tha.**
Tick ya `startMusic` chal raha ho aur usi beech (oscillator/
timer callback se) mute, stop ya theme-switch aa jaye to
aadhi state overwrite hoti thi. Probe numbers (fix se pehle):

| Haal | Fix se pehle |
|---|---|
| Mute beech start | return `true`, muted=`true` par `musicPlaying()`=`'gali-dhun'`, tick muted mein loop schedule karta raha, `setMusicVolume(0.9)` gain 0.45 khol deta tha — muted mein awaaz ka raasta |
| Stop beech start | dhun phir zinda (`musicPlaying()`=`'gali-dhun'`, gain 0 wali khaamosh zombie chain) |
| Mute/stop beech tick | `musicPlaying()` null sach, par 18 voice + 1 orphan timer bache |
| Switch beech tick | nayi pahad 12 ki jagah mili-juli 30 voice + 2 timer; `stopMusic()` ke baad bhi 1 orphan timer |
| Switch beech start | andar wala pahad jeetna chahiye tha, bahar wala gali overwrite kar gaya, 30 voice + 2 timer |
| Stop/mute beech `setTimeout` | playing null sach, par 1 orphan timer bacha |

Fix (music op queue, sirf `src/sfx.js`): `startMusic`,
`stopMusic`, `setMuted`, tick, `play`, `unlock` ek chhoti
FIFO queue se chalte hain. Ek op chal raha ho to beech-mein
aaya op queue mein jaata hai aur outer op pura hone ke baad
order se chalta hai — aadhi state kabhi overwrite nahi hoti.
Invalid theme queue mein bhi nahi jaata, turant `false` sach
hai. Hostile callback har note par op maange to drain seema
32 hai, ant-heen queue nahi banti. Fix ke baad probe ke saare
haal saaf: mute/stop beech mein = playing null, voice 0,
timer 0, gain 0; switch beech mein = sirf nayi dhun 12 voice,
1 timer; stop ke baad orphan timer 0.

Note: asal browser mein `createOscillator`/`setTimeout`
aam taur par user callback nahi chalate, isliye ye kinara
roz ke istemaal mein dikhna mushkil hai — ye never-zombie
suraksha hai, phone par sunaai dene wala badlaav daava nahi.
**Asal awaaz/phone UNTESTED.**

Seema (sach, chhupaya nahi): queue mein gaya call ka return
optimistic hai (maslan beech-mein switch `true` bolta hai,
phir order se chalta hai; baad wala queued mute use band kar
sakta hai). Asal state hamesha `musicPlaying()`/`isMuted()`
sach bolti hai. Aam (beech-mein na aaya) call ka return pehle
jaisa hi asal hai.

## Pin hua vyavhaar (aur kinare)

| Kinara | Vyavhaar |
|---|---|
| `setTimeout` throw har branch | Cap-drop branch, pehle start ka timer, switch ke pehle timer — teeno mein uncaught nahi, `false`/band sach, voice/timer saaf, theek hone par restart. Wave 58 ke aam + defer branch ke saath ab saari branch ek jaisi |
| `clearTimeout` throw | Stop/mute/switch throw na kare, playing/voice sach saaf; jo stale timer clear nahi hua wo fire hokar bhi kuch na kare (generation guard), nayi dhun ko na maare |
| Suspended/resume race | 100 defer tick par baadh nahi, ek timer chain; suspended mein switch saaf (12 voice), resume + samay aage par sirf ek loop; `resume()` sync throw, catch-getter throw, non-promise — teeno par `startMusic` throw na kare |
| Mute/stop beech tick/start/timer | Upar wala bug fix: har jagah voice 0, timer 0, gain 0, muted mein `setMusicVolume` gain na khole, unmute dhun na jagaye, restart saaf |
| Queue order | Beech tick mute→unmute→switch isi order mein lage, aakhiri state jeete; stop ke `dropAll` beech start aaye to nayi dhun sahi gain ke saath baje; har note par switch maangne wala hostile callback drain seema 32 par ruke, ek loop + ek timer bache |
| Theme badalna | Same-theme restart sirf ek loop + ek timer, volume bana rahe; invalid theme volume bhi ignore kare; volume NaN purana rakhe, 5→1 aur −2→0 clamp, vol 0 par bhi playing state sach |
| Lamba loop | Mela 60 cycle: har cycle thik 20 note (kul 1220 oscillator), loop start gapless (drift nahi, 1e-9 ke andar), live voice ≤21, ek timer chain; stop par sab saaf, voice gain leak nahi |
| Voice cap | Cap-drop ke baad samay +10000s jump: prune + sirf ek loop, catch-up burst nahi; tick mein 19 note fail + 1 baje to dhun degraded chale sach (live 1, zombie voice nahi); saare note fail to saaf band, playing null, restart chale |
| Band AudioContext | Tick se pehle `play`/`unlock` band context pehchane: dhun band sach, purani voice/timer saaf, naya context bane, nayi dhun baje. Baar-baar band hona: 9 cycle tak naya context, uske baad `startMusic`/`play` saaf `false`, zombie nahi (purani seema, is task mein badli nahi). Factory band context deta rahe to bounded koshish (≤3), phir `false` sach |

## Seema / note (sach, chhupaya nahi)

- Band-context seema ke baad audio us session ke liye band
  rehta hai (`contextFailed`) — ye purana jaanboojh-kar
  churn-rok vyavhaar hai, is task mein sirf pin hua, badla
  nahi. Asal phone par context itni baar band hota hai ya
  nahi — **UNTESTED**.
- `src/sfx.js` is fix se ~27 line bada hua (queue + wrapper)
  aur export mein embed hota hai — export/shell headroom pin
  coordinator integrate par jaanche (Wave 57/58 doc mein
  headroom tang tha).
- Is task mein apni nayi test ke saath Wave 58 ki test bhi
  chalayi (regression), poora suite nahi — "poora suite
  green" ka daava nahi hai.
- Asal awaaz/phone/TalkBack/VoiceOver — **UNTESTED**.

## Test

- Naye 14 test (`test/sfx-music-zombie-wave59.test.mjs`):
  mute/stop beech tick, switch beech tick, mute/stop beech
  start, switch beech start + invalid beech tick, mute/stop
  beech `setTimeout`, queue order + stop beech start, hostile
  queue seema, `setTimeout` throw bachi branch, `clearTimeout`
  throw, suspended lamba defer + switch + resume throw, theme
  kinare, mela 60 cycle lamba loop, cap kinare, band context.
  Chalaya: `node --test test/sfx-music-zombie-wave59.test.mjs
  test/sfx-music-voice-wave58.test.mjs` — **25/25 pass**
  (14 naye + 11 Wave 58 regression).

## Chhue gaye file

- `src/sfx.js` — music op FIFO queue (beech-mein aaya
  mute/stop/switch zombie fix); andar ke op `stopMusicNow`/
  `startMusicNow`, bahar ke wrapper queue se. (Sirf yahi src
  file; app/exporter nahi chhue.)
- `test/sfx-music-zombie-wave59.test.mjs` — naya, 14 test
- `docs/SFX-MUSIC-ZOMBIE-WAVE59.md` — ye doc
