# Count Range Aur — Wave 44 Task 284

> **Wave 47 sweep note:** neeche wali range jaanch ke baad seema ke aur kinare mile — NaN/Infinity seema bypass Wave 45 Task 289 mein (`docs/RANGE-SEEMA-WAVE45.md`) aur sim/HUD/verify ke NaN kinare Wave 46 Task 294 mein (`docs/NAN-SEEMA-WAVE46.md`) fix hue. Ye doc us samay ka record hai; neeche wala board uddharan usi samay ka hai. Real phone ab bhi UNTESTED hai.

Wave 39–43 mein count form (ekvachan/bahuvachan) jaancha gaya tha
(`docs/COUNT-FORM-WAVE39.md` se `docs/COUNT-FORM-WAVE43.md`). Is
task mein **range copy** ki baari: khaali/ek/bahut count aur range
copy sab jagah (`src/`, exporter, verify, pilot pages, `tools/`) —
range jo boli jaati hai woh sach hai ya nahi (seema ke andar wala
maan accept, bahar wala reject), ank hamesha Latin, sankhya kabhi
invent nahi, 2+ ke purane sahi roop byte-barkarar.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/count-range-wave44.test.mjs`, 14 test).
Board/ledger/README/CHANGELOG is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Jaanch ka natija: 3 jagah asal range bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Pilot day checklist (`pilot-day-checklist.html`) | Session se pehle wali range ulti thi: `शुरू से ~60–10 मिनट पहले` — baaki saari minute range (0–8, 8–18, 27–30…) badhti hui hain | `शुरू से ~10–60 मिनट पहले` — sankhya wahi (10, 60), sirf kram sahi; koi sankhya invent nahi |
| Exporter size (`src/exporter.js`) | 1 MB se just neeche (1048064–1048575 bytes) rounding `1024 KB` bolti thi — KB range ki seema paar, cap `2.0 MB` ke saath asangat | `1.0 MB`; 1048063 par `1023 KB`, 0/1/2 B, `1.0 KB`, `100 KB`, `2.0 MB` purane roop byte-barkarar. `formatKb` ab exported hai taaki seema pin ho sake |
| Tools perf (`tools/perf.js`) | Seema se just neeche `formatBytes` `1024 B` (1023.5) aur `1024.0 KiB` (1048575) bolta tha — unit range ki seema paar | `1.0 KiB` / `1.00 MiB`; 0/1/2 B, `1023 B`, `2.0 KiB`, `2.00 MiB` purane roop byte-barkarar; bundle table mein bhi wahi roop pin |

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Schema range (`src/schema.js`) | Copy wali har range sach hai: width/height `4..256`, tile `0..99`, lives `1..99`, timeLimit `0..3600 (0 = no timer)`, musicVolume `0..1` — seema ke dono kinare (3/4/256/257 aadi) accept/reject copy se mel khaate hain |
| Rules param range (`src/rules.js`) | Saare 6 int param (count 1..999, seconds 1..3600, score 1..100000, addScore 1..1000, addLife 1..5): form hint `1–5` jaisa en-dash roop, `min`/`max` attr aur error `1..5` — teeno ek hi range, kinare accept/reject sahi, ank Latin |
| Feedback rating | `रेटिंग 1 से 5` / `from 1 to 5` / `1 se 5` teeno bhasha; 0 aur 6 reject, 1 aur 5 accept |
| Verify count (`src/verify.js`) | Khaali/ek/bahut: `no tap targets…` / `all 1 tap target` / `all 2 tap targets`; cache `holds all 0 shell entries` / `1 shell entry` / `2 shell entries` |
| Pilot tracker | Creator code range `C-01..C-10` sach hai (C-00/C-11 reject); gate `<30 मिनट` sakht seema hai — 29:59.999 par pass, theek 30:00 par nahi |
| Scorecard target | Har criterion (10/7/3/2/1) par 0, target−1 (remaining 1), target (remaining 0, 100%) aur target+1 (actual kata nahi, remaining 0, percent 100 par ruka) — sankhya invent/kati nahi |
| Pilot pages range sweep | Saare `*.html` mein en-dash range badhti hui hai; fix ke baad koi ulti (bada–chhota) range nahi bachi |
| Static sweep | Poore `src/*.js` + `tools/*` + saare `*.html` mein static `1 + bahuvachan` (badhi shabd-soochi) aur Devanagari ank (०-९) kahin nahi — ank hamesha Latin |
| Placeholder leak | Fix/pin hue sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- Fix hua exporter hissa export runtime mein nahi jaata
  (`EXPORT_REQUIRED_MODULES` mein exporter nahi hai), isliye
  export size par asar nahi; `formatKb` export karna sirf test
  pin ke liye hai.
- Pilot checklist ka asal print/phone rendering **UNTESTED** hai;
  jaanch source + Node test hai.
- Board wali `282/100,000` line aur `Wave 1-44` range is task ke
  scope se bahar the (board coordinator ka hai) — nahi chhue.

## Chhue gaye file

- `pilot-day-checklist.html` — ulti minute range ka kram fix
- `src/exporter.js` — `formatKb` seema fix + export
- `tools/perf.js` — `formatBytes` seema fix
- `test/count-range-wave44.test.mjs` — naya, 14 test
- `docs/COUNT-RANGE-WAVE44.md` — ye doc
