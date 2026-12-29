# Export Signboard Warning — Wave 48 Task 301

> **Wave 49 sweep note:** neeche test hisse mein likha
> "120 pass, 1 fail" (`export-shrink` budget, parallel Wave 48
> kaam ke dauraan ka naap) aur "poora suite nahi chalaya"
> integration se pehle ki haalat hai — Wave 48 integration par
> coordinator ne export DCE shrink karke demo/largest pin ke
> andar laaya (pin nahi badhaya) aur poora suite boss re-run
> mein pass hua; current size naap `docs/PERF-GATE.md` ke
> Wave 48 re-naap mein hai. Ye doc us samay ka record hai.
> Real phone/screen-reader ab bhi UNTESTED hai.

Wave 47 Task 299 ne signboard kata/saaf/drop warning
import/share/editor par teeno bhasha (hi/en/hinglish) mein
user tak pahuncha di thi, lekin `docs/SIGNBOARD-WARNING-WAVE47.md`
mein seema likhi thi: export JSON/HTML par kata board warning
user ko nahi dikhti. Ye task wahi seema band karta hai.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.** Saboot Node unit test hai
(`test/export-signboard-warning-wave48.test.mjs`, 7 test) —
asal phone par warning dikhna aur screen-reader
(TalkBack/VoiceOver) ghoshna jaanchi nahi gayi.
Board/ledger/README numbers is task mein nahi chhue —
coordinator integrate karega. Commit/push nahi kiya.
PROJECT.md/IDEA-LOCK nahi chhue. Pricing/claims nahi badle.

## Asal sthiti (probe se saabit)

| Raasta | Pehle | Saboot |
|---|---|---|
| HTML export, purana stored 300-akshar board | File mein board 280 par kata, `out.warnings` mein `TRUNCATED` maujood, lekin app sirf size report dikhata tha — warning phenk di jaati thi | `buildExportHtml` probe: warnings mein kata board, status mein kuch nahi |
| JSON export, wahi board | File mein kata, warnings maujood, lekin safal export par koi status hi nahi tha | `exportGameJSON` probe |
| Aam raasta (editor se likha board) | Kata hota hi nahi — editor 120 par, import/share 280 par pehle hi kaat dete hain; stored saaf rehta hai | 200 likho → stored 120 → dono export warnings khaali, notice null (test pin) |
| Theek 280 / chhota board | Koi kata nahi, koi warning nahi (sahi) | Probe + test pin |
| Fail export (galat game / runtime nahi) | File banti hi nahi; runtime-fail par warnings mein kata board phir bhi hota hai | Probe: `ok:false` ke saath `TRUNCATED` maujood |

Matlab kata asal mein sirf purane/handmade stored board par
hota hai (280 se lamba, ya control nishaan wala, ya
shabdon-mein-na-hone wala sandesh) — aur wahan warning chup
thi. Editor ka game export par nahi badalta; kata sirf nikli
file mein hota hai, isliye boli bhi wahi sach bolti hai.

## Fix

- `src/error-messages.js` naya `formatSignboardExportNotice`:
  gin-ti/classification import wale formatter ke saath saajha
  (alag board gin-ti, ek board ke do key/do warning = 1,
  `WARNINGS_TRUNCATED` par sankhya invent nahi — "कुछ
  बोर्डों के…", doosri jagah ke warning signboard nahi bante,
  hostile warnings par throw nahi). Boli export ki apni hai:
  import wali "आख़िरी हिस्सा नहीं आया" export par jhooth
  hoti, isliye "निकली फ़ाइल में 280 अक्षर की सीमा पर काटकर
  गया है, आख़िरी हिस्सा फ़ाइल में नहीं है" — seema boli
  jaati hai, kitna kata ye sankhya kabhi nahi.
  Kata/saaf/drop teeno alag sach, ekvachan/bahuvachan teeno
  bhasha mein. Import wali boli byte-b-byte wahi rahi.
- `index.html` naya sthir notice:
  `<p id="export-notice" role="status" aria-live="polite" hidden>`.
  `#status` par warning rakhna sahi raasta nahi tha — play
  mode mein status har frame HUD se badal jaata hai, warning
  ek frame mein ghayab ho jaati (Wave 47 share warning wala
  hi kaaran). Sthir paragraph dikhta bhi rehta hai, ghoshna
  ek baar hoti hai, `draw()`/HUD use chhuta nahi.
- `src/app.js` wiring:
  - JSON export safal: `out.warnings` notice mein (pehle
    phenk diye jaate the). Saaf export par notice chhup
    jaata hai — purani warning atki nahi rehti.
  - HTML export safal: size report status mein, signboard
    warning sthir notice mein.
  - Fail/catch export: purani warning saaf — file bani hi
    nahi to "फ़ाइल में गया" jhooth hoga; error status mein
    pehle jaisa dikhta hai.
  - Naya game adopt hone par purani export warning saaf;
    bhasha badalne par notice nayi bhasha mein phir banta
    hai (`lang` attribute ke saath, hinglish = `hi-Latn`).
- Export file ke andar warning text **nahi** ghusaya gaya —
  woh khelne wale ko dikhta, export karne wale ko nahi.
  Test pin hai: kata board file mein hai, notice ki boli
  file mein nahi; exporter/transfer formatter ko jaante hi
  nahi.

## Test

- Naye 7 test (`test/export-signboard-warning-wave48.test.mjs`):
  HTML kata teeno bhasha ekvachan + 280 seema + kata-kitna
  sankhya nahi + file ke andar warning nahi + editor game
  badalta nahi; JSON bahuvachan + ek board do key/do warning
  gin-ti 1; saaf/drop alag sach, kinare-jagah wala kata
  nahi, teeno kind ek saath ek ⚠️; aam saaf raasta pin
  (editor 120 stored, theek 280, chhota — notice null);
  gin-ti pakki na ho to sankhya nahi + hostile/other-path
  null; fail export par file nahi (runtime-fail warnings
  ke bawjud app sirf safal par dikhaye); wiring + sthir
  aria-live source pin.
- Sambandhit purane set saath chalaye: signboard chaaron
  (wave45/46/47 + signboard), wave6-share-signboard,
  wave7-signboard-edit, exporter, export-regression,
  transfer, wave7-error-messages — **110/110 pass**. Doosra
  set (app, a11y, accessibility-audit, hud-aria-live-editor,
  hindi-copy dono, i18n, lang-aria-wave42, integration,
  share, entities-cap-copy) — **120 pass, 1 fail**:
  `export-shrink` budget (demo 111147 B > pin 108544 B).
  Ye is task ka badlaav nahi hai — is task ke file
  (error-messages/app/index) export runtime mein jaate hi
  nahi; usi samay parallel Wave 48 kaam `src/sim.js`,
  `src/renderer.js`, `src/sfx.js` badal raha tha, jo export
  runtime mein jaate hain. Pin nahi chhua; coordinator
  integrate par dobara jaanche. Poora suite nahi chalaya
  (parallel kaam chal raha hai).

## Seema / note

- Kata sirf purane/handmade stored board par hota hai; aam
  editor/import/share raaste par stored pehle se saaf hai,
  isliye aam export par warning aayegi hi nahi — ye sach
  test se pin hai, warning ka shor nahi banaya gaya.
- Notice aakhiri safal export ki baat bolta hai; board
  theek karke dobara export karne, saaf export, fail
  export, ya naya game kholne par saaf/chhup jaata hai.
  Beech mein board edit karne se notice nahi badalta —
  woh nikli file ka sach hai, maujooda board ka nahi.
- HTML size report ab bhi `#status` par hai aur play mode
  mein agle frame HUD se badal jaata hai (pehle se tha, is
  task ke dayre se bahar).
- Asal phone par warning dikhna/sunna — **UNTESTED**.

## Chhue gaye file

- `src/error-messages.js` — `formatSignboardExportNotice`,
  saajha gin-ti/classification helper
- `src/app.js` — export notice wiring (JSON/HTML safal,
  fail par saaf, adopt par saaf, bhasha par phir bane)
- `index.html` — `#export-notice` sthir role=status paragraph
- `test/export-signboard-warning-wave48.test.mjs` — naya, 7 test
- `docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md` — ye doc
