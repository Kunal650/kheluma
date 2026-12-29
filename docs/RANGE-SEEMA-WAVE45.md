# Range Seema Aur — Wave 45 Task 289

> **Wave 47 sweep note:** neeche wali seema (HUD timer jaancha, "chhua nahi") ab current nahi hai — Wave 46 Task 294 mein sim dt hang, HUD NaN/Infinity, renderer/verify/storage ke aur NaN kinare fix hue (`docs/NAN-SEEMA-WAVE46.md`). Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 43–44 mein range bug fix hue the (khaali rules `0..-1`, pilot
ulti minute range, exporter `1024 KB`, tools `formatBytes` seema).
Is task mein **range/seema ke bache kinare**: 0, 1, cap, cap+1,
negative, NaN/Infinity, bahut badi sankhya — `src` status,
exporter, verify, pilot pages, `tools/` CLI mein jahan range/seema
boli jaati hai. 2+ ke purane sahi roop byte-barkarar, ank hamesha
Latin, sankhya kabhi invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/range-seema-wave45.test.mjs`, 11 test; pehle 7 fail saabit,
fix ke baad 11/11 pass).
Board/ledger/README/CHANGELOG is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Jaanch ka natija: 6 jagah asal seema bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Exporter size (`src/exporter.js` `formatKb`) | Negative/NaN/Infinity par `-1 B` / `NaN MB` / `Infinity MB` / `-Infinity B` — status copy mein NaN/Infinity leak (tools `formatBytes` pehle se `0 B` par girta tha) | Kharab maan par `0 B`; 0/1/2 B, cap `2.0 MB`, cap+1 aur bahut badi asal sankhya (`1e21` → `953674316406250.0 MB`) purane roop byte-barkarar |
| Verify tap seema (`src/verify.js` `checkTapTargets`) | `minPx` NaN/negative/0 par 47px target bhi PASS, detail `>= NaNpx` — jhootha PASS | Kharab seema par default 48px; 47 FAIL, 48 PASS, 0/1/negative size FAIL, NaN/Infinity size UNTESTED |
| Verify FPS seema (`src/verify.js` `measureFrameTimes`) | `minFrames: NaN` par 2 frame mein hi PASS (seema bypass); `passAvgFps: Infinity` detail mein `>= Infinity FPS` | Har kharab threshold apne `FPS_THRESHOLDS` default par; 29 frame UNTESTED, 30 frame naapa, detail mein NaN/Infinity nahi |
| Save status (`src/save-indicator.js` `formatSavedTime`) | Date-seema se bahar ke finite ms (`1e21`) par `NaN:NaN PM` | Khaali `''` (galat input wala purana roop); `just now` / `1 min ago` / `2 min ago` / ghadi roop byte-barkarar |
| Tools perf budget (`tools/perf.js` `measureBundle`) | Budget NaN/Infinity/negative par markdown `10 B / 0 B — PASS` — seema invent + jhootha PASS | Kharab budget par default budget (`1.50 MiB` editor); 0 budget asal seema waisa hi (0 byte PASS, 1 byte FAIL), cap PASS, cap+1 FAIL |
| Storage cap (`src/storage.js` `maxProjects`) | `maxProjects: NaN/Infinity` par project cap bypass (`length >= NaN` kabhi sach nahi); 0/negative par pehla save hi `project limit reached (0)` | Kharab cap par `MAX_PROJECTS` (50); asal cap 1 par pehla ok, dusra `project limit reached (1)` waisa hi |

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Share seema (`src/share.js`) | QR cap 2331 par warning nahi, 2332 par `qr`; URL cap 8000 par `qr`, 8001 par `long` aur copy mein asal `8001 chars` — sankhya invent nahi, ank Latin |
| Pilot duration/tally | `formatDuration` 0 → `00:00`, 1s → `00:01`, gate−1s `29:59`, gate `30:00`, kharab maan `00:00`, `1e21` cap `12:00:00`; tally negative/NaN/Infinity → 0, `1e21` → cap 1000000, 1 waisa hi |
| Tools CLI line | Sample-pack aur decoded line 0/1/2 roop (`0 files, 0 bytes` / `1 file, 1 byte` / `2 files, 2 bytes`) byte-barkarar — caller asal length hi deta hai, isliye kharab maan par 0 invent nahi kiya |
| Pilot pages | Scorecard number input `min 0`, progress `aria-valuemin 0`; saare `*.html` mein koi ulti en-dash range nahi, Devanagari ank kahin nahi |
| Placeholder leak | Fix/pin hue status sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`Infinity`/`(s)` nahi |

## Seema / note

- Fix hue hisse pilot page inline copy mein nahi hain (exporter,
  verify, save-indicator, storage, tools perf — koi inline copy
  nahi mili), isliye inline sync nahi chahiye tha.
- HUD timer (`src/sim.js`) jaancha: `createSim` timeLimit
  NaN/Infinity par timer band (null), tick par `timeLeft` 0 par
  rukta hai — asal raaste mein NaN/negative HUD nahi banta, isliye
  chhua nahi.
- Pilot pages ka asal print/phone rendering **UNTESTED** hai;
  jaanch source + Node test hai.
- Fix se shell size badha tha aur total headroom pin (50 KiB)
  fail hua — cap nahi badhaya, apne comment/code condense karke
  headroom pin wapas pass kiya.

## Chhue gaye file

- `src/exporter.js` — `formatKb` kharab-maan fix
- `src/verify.js` — tap/FPS seema default fix
- `src/save-indicator.js` — Date-seema se bahar khaali
- `src/storage.js` — `maxProjects` cap fix
- `tools/perf.js` — budget default fix
- `test/range-seema-wave45.test.mjs` — naya, 11 test
- `docs/RANGE-SEEMA-WAVE45.md` — ye doc
