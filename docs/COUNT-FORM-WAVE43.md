# Count Form Aur — Wave 43 Task 279

> **Wave 45 sweep note:** neeche wali jaanch ke baad range copy mein teen asal bug mile — ulti minute range, exporter `1024 KB` seema, tools `formatBytes` seema — Wave 44 Task 284 mein fix hue (`docs/COUNT-RANGE-WAVE44.md`). Ye doc us samay ka record hai, current seema nahi. Real phone ab bhi UNTESTED hai.

Wave 39 mein tutorial/verify/import
(`docs/COUNT-FORM-WAVE39.md`), Wave 40 mein baaki repo aur kuch
tools (`docs/COUNT-FORM-WAVE40.md`), Wave 41 mein `tools/` ke CLI
output (`docs/COUNT-FORM-CLI-WAVE41.md`), Wave 42 mein src
status/error, pilot inline, exporter/verify baaki aur board
snapshot baaki (`docs/COUNT-FORM-WAVE42.md`) jaanche gaye the. Is
task mein bachi jagah phir jaanchi: `src/` status (rule-delete,
save-indicator, HUD), exporter sizeReport, verify ke 1-roop
(tap/frame/cache), pilot pages (tracker summary, scorecard
remaining, static gate copy), share/QR lambai warning, feedback
cap, aur tools ke baaki note (perf, jam-demo, screenshots,
make-icons). Count=0, 1, 2+ teeno jahan lage, teeno bhasha
(hi/en/hinglish) jahan lage; ank hamesha Latin, sankhya kabhi
invent nahi, 2+ ke purane sahi roop byte-barkarar.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/count-form-wave43.test.mjs`, 17 test).
BOARD/LEDGER/README/CHANGELOG/sw.js/board numbers nahi chhue,
push nahi kiya — coordinator integrate karega. Deferred
104/106/107 nahi chhue, claim/pricing/outreach nahi badla.

## Jaanch ka natija: 1 jagah asal copy bug mila, fix hua

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Rule-delete index jaanch (`src/rule-delete.js`) | Khaali rules par `index 0 is outside 0..-1` — jhoothi range, `-1` sankhya invent jaisi | Khaali par `index 0 is outside: there are no rules`; 1 rule par `0..0`, 2+ par purana `0..N-1` roop byte-barkarar. `removeRule`/`replaceRule` dono wahi jaanch use karte hain |

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Save-indicator relative samay | `1 मिनट पहले` / `2 मिनट पहले`, `1 min ago`, `1 minute pehle` — मिनट/min/minute aparivartit; 60 second se pehle `अभी-अभी`/`just now`, count-vaakya banta hi nahi |
| HUD label count | `सिक्के: 0/1/2 · ❤️ 1 · ⏱ 1`, `Coins: 1` — label colon ke pehle, count baad mein; 1 par bhi label roop sahi, ank Latin |
| Exporter sizeReport | `फ़ाइल का आकार: … KB (सीमा …) · बाहर से लोड: 0`, `External requests: 0` — 0 label count, size asal bytes se, sankhya invent nahi, teeno bhasha |
| Verify tap/frame | `all 1 tap target` / `all 2 tap targets`; `only 1 frame measured` / `only 2 frames`, `30 frames … jank 0` label count; FAIL culprit list, count-shabd invent nahi |
| Verify cache PASS | `holds all 1 shell entry` / `2 shell entries` / `0 shell entries` — 1 par ekvachan, 0/2+ par bahuvachan |
| Pilot tracker summary | `मदद माँगी: 0/1/2 बार` — बार aparivartit; inline page copy src wali hi line |
| Scorecard remaining | Asal `evaluateGate` se remaining 1, metCount 0/4/5; inline `(1 और चाहिए)` mein चाहिए aparivartit, met-line label roop |
| Pilot static gate copy | `30 मिनट`, `10 creators में से कम से कम 7` — locked gate sankhya (10/7/30) Latin ank mein, badli sankhya invent nahi; `1 creators/minutes/seconds` kahin nahi |
| Share lambai warning | Cap 8000 (2+) paar hone par hi warning, isliye `8001 chars` / `8001 अक्षर` / `8001 akshar` bahuvachan sahi jagah; chhota link par warning banta hi nahi |
| QR too-large | `3000 bytes` hamesha seema se zyada hota hai, bahuvachan sahi; 1 byte text error banta hi nahi; print-qr inline wahi roop |
| Feedback cap | Seema 500/500/60 sab 2+; `500 अक्षरों से` / `500 characters` / `500 aksharon se` teeno bhasha, ank Latin |
| Tools perf | `formatBytes` 0/1/2 par `0 B`/`1 B`/`2 B` label, `1.0 KiB`; bundle table mein `1 B` asal, NaN nahi |
| Tools jam/screenshot/icon note | Jam caps `max 80/120/24 akshar` sab 2+, akshar aparivartit; screenshot `tiles=N entities=N` label count; icon `expected W*H*4 bytes` aur PNG lambai hamesha 2+, bahuvachan sahi jagah |
| Static sweep | Pilot pages + scorecard/verify/print-qr + sambandhit src/tools mein static `1 + bahuvachan` (badhi shabd-soochi), Hindi `1 मिनटों/सेकंडों/चीज़ें/नियमों/सिक्के` roop, aur Devanagari ank (०-९) kahin nahi |
| Placeholder leak | Fix/pin hue sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- Fix hua module (`rule-delete`) export runtime mein nahi jaata,
  export size par asar nahi.
- Pilot inline sandesh source-pin hain, asal page browser mein
  chalakar nahi dekhe; asal phone par copy rendering
  **UNTESTED** hai.
- English coin condition `if coins reach 1 or more` Wave 38 se
  jaan-bujhkar samanya bahuvachan pin hai — is task mein nahi
  badla.

## Chhue gaye file

- `src/rule-delete.js` — khaali rules par index sandesh fix,
  1+ range roop barkarar.
- `test/count-form-wave43.test.mjs` — naya, 17 test.
- Ye doc.

## Chalaye gaye test

- `test/count-form-wave43.test.mjs` — 17/17 pass.
- Sambandhit batch (`count-form-wave39/40`,
  `count-form-cli-wave41`, `count-form-wave42`, `rules`,
  `exporter`, `feedback`, `pilot-time-tracker`,
  `scorecard-tally`, `share`, `perf`) — 186/186 pass.
- Dusra batch (`wave7-rule-delete`, `verify`, `qr`, `sim`,
  `share-link-length-warning`) — 70/70 pass.

Push nahi kiya. Pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.
