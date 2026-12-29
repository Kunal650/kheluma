# NaN Seema Aur — Wave 46 Task 294

Wave 45 (`docs/RANGE-SEEMA-WAVE45.md`) ke baad bache kinare:
`src/`, `tools/`, pilot pages, exporter, validator, storage,
timer/HUD, share decode mein NaN/Infinity/negative/bahut badi
sankhya jahan kharab number PASS de de, crash/hang kare, ya
jhootha number dikhaye. Niyam wahi: kharab seema default par
gire, asal seema (0 cap, chhota dt, sahi threshold) waisi hi,
ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/nan-seema-wave46.test.mjs`, 16 test; fix se pehle pehla
test `dt=Infinity` par hang hua — timeout se saabit — fix ke
baad 16/16 pass).
Board/ledger/README numbers is task mein nahi chhue —
coordinator integrate karega. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Sim dt (`src/sim.js` `stepSim`) | `dt=Infinity` par infinite loop (hang); `dt=1e9` par arabon substep | Non-finite/negative/0 dt par step nahi; ek call mein zyada se zyada 60s game-time; `1/30` = do fixed step waisa hi |
| Sim settings/props (`createSim`, coin) | `lives/timeLimitSec=1e21` HUD mein `1e+21`; platform `wTiles/distance/speed`, enemy `range` huge par overflow; coin `value=1e308` do baar score Infinity | Schema seema cap: lives 1..99, timer 0..3600; map seema cap: wTiles/distance/range 256 tile, platform speed 400; coin value cap 100000, score finite |
| HUD (`hudText`) | Kharab state par `सिक्के: NaN · ❤️ Infinity · ⏱ NaN`, negative number | Score/lives kharab par 0/3, timer kharab par timer hissa hi nahi, negative 0 par |
| Renderer (`visibleTileRange`, `parallaxOffset`, platform draw) | Viewport/tileSize Infinity par range `x1=NaN`; parallax Infinity; imported game `wTiles=1e9` par draw loop arabon circle (hang) | Range hamesha map ke andar integer; parallax finite; wTiles cap 256, draw loop bandha hua |
| Verify (`summarize`, `measureFrameTimes`) | Anjaan/NaN status par overall **PASS** (jhootha); huge stamps par delta/duration/avg Infinity | Anjaan status UNTESTED gina jaata hai; non-finite delta dropped, avg/median overflow-safe, detail mein NaN/Infinity nahi |
| Pilot epoch (`src/pilot-time-tracker.js` + inline `pilot-time-tracker.html`) | Corrupt record `startedAt=1e21` par summary `NaN:NaN:NaN`, CSV `NaN-NaN-NaN` | 2100-01-01 (`4102444800000`, pilot-backup wali seema) se bada epoch corrupt = session shuru nahi; inline copy sync |
| Tools perf (`tools/perf.js`) | `checkContrast` threshold negative/0 par safed-par-safed bhi PASS, NaN par `required: NaN`; `measureBundle` do `1e308` file par total Infinity, markdown `Infinity%`; `fpsEstimate` mean/median Infinity | Kharab threshold default 4.5/3; bundle total non-finite par TypeError (chupchaap jhooth nahi); fps mean/median overflow-safe |
| QR SVG (`src/qr.js` + inline `print-qr.html`) | `scale/border` NaN/Infinity/negative par `width="NaN"` / `width="-4"` toota SVG | Kharab scale/border default 8/4; sahi scale waisa hi; inline copy sync |
| Validator (`validateLevel` `maxSoftLockReports`) | Cap NaN/Infinity par `reported >= NaN` kabhi sach nahi — soft-lock report cap bypass | Kharab cap par default 5; asal cap 0/1 waisa hi |
| Storage (`createAutosaver`, `updatedAt`) | `delayMs` NaN/Infinity/negative seedha timer ko; `now()=1e21` ya corrupt record `updatedAt=1e21` list mein jhoothi taareekh | Kharab delay default 800ms; Date-seema se bahar updatedAt kharab = 0, kharab ghadi par asal `Date.now()` |
| Draft heartbeat / sfx (`src/draft-recovery.js`, `src/sfx.js`) | `heartbeatMs=Infinity` browser timer mein 1ms flood; `midiToFreq(NaN)=NaN`, `loopDurationSec` bpm NaN par NaN | Infinity heartbeat default 5000ms, baaki 250..60000 clamp, 0 = band waisa hi; kharab midi 440, kharab loop duration 0 |
| Board tool (`tools/check-board.mjs`, snapshot CSV) | Users claim 400 ank ka ho to `Number()` Infinity, chaaro jagah ek jaisa = **PASS** aur summary `Users Infinity`; CSV huge ank Infinity row | Safe-integer na ho to board check FAIL (summary null); snapshot assert/CSV parse safe-integer sakht |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Share decode | Huge props wala game encode/decode hota hai (schema props seema nahi rakhta), par decode ke baad sim/renderer cap lagte hain — hang nahi. Payload/varint cap pehle se the |
| Exporter | `lives=1e21, timeLimitSec=Infinity` wala game export par `BAD_SETTINGS` se rukta hai; `formatKb` Wave 45 wala fix waisa hi |
| Scorecard tally, zoom, schema naam/size, rules params, tab-conflict heartbeat/stale, save-indicator delay | Pehle se kharab maan default/cap par girte the — chhua nahi |
| Pilot pages | Scorecard/tally cap Wave 45 mein pin the; is baar pilot-time-tracker inline copy src ke saath sync rakhi |

## Seema / note

- Sim dt cap 60s ek call ke liye hai; app/exporter asal raaste
  mein dt hamesha `1/60` (accumulator cap ke saath) hai, isliye
  asal khel par koi asar nahi.
- Shell headroom pin (`test/perf-wave5.test.js`, total headroom
  >= 50 KiB) is task se **pehle bhi fail tha** (naapa gaya
  49098 B) aur kaam ke dauraan parallel badlaavon se aur gira
  (41237 B) — cap nahi badhaya, coordinator ko shrink karna hoga.
- Pilot pages ka asal print/phone rendering **UNTESTED** hai;
  jaanch source + Node test hai.

## Chhue gaye file

- `src/sim.js` — dt/settings/props/coin cap, HUD sanitize
- `src/renderer.js` — range/parallax/platform wTiles cap
- `src/verify.js` — summarize UNTESTED, frame delta/avg overflow
- `src/pilot-time-tracker.js`, `pilot-time-tracker.html` — epoch cap (inline sync)
- `src/qr.js`, `print-qr.html` — scale/border default (inline sync)
- `src/validator.js` — soft-lock report cap default
- `src/storage.js` — autosave delay + updatedAt seema
- `src/draft-recovery.js`, `src/sfx.js` — heartbeat/midi/loop seema
- `tools/perf.js` — contrast threshold, bundle/fps overflow
- `tools/check-board.mjs`, `tools/board-snapshot.mjs`,
  `tools/board-weekly-snapshot.mjs` — safe-integer claim/CSV
- `test/nan-seema-wave46.test.mjs` — naya, 16 test
- `docs/NAN-SEEMA-WAVE46.md` — ye doc
