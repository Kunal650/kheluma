# Kheluma — Wave 28–29 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 207/100,000 PASS
(Waves 28–29: 197 → 207, Tasks 201–210, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE25-27.md` (ledger 197 par band hua tha,
Waves 1–27 ka hisaab); ye retrospective usi 197 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 28–29 rows se, aur
coordinator ke merge records se:

- Kul task rows: **210** (Tasks 1–210)
- **PASS: 207** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 28–29 mein naye PASS: 5 + 5 = **10**
  (197 + 10 = 207 — board number sahi hai)
- Wave 28 merge par coordinator record: ledger 202, **1507
  tests**, commit `0b48d19`. Wave 29 merge par: ledger 207,
  **1600 tests**, commit `dd49cac`. Shuruaat (Wave 27 ant) par
  ledger 197 aur 1454 tests the. Test badhna saboot hai ki code
  par jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 28 | Print-qr host allowlist/pilot backup/touch audit/template naam/retrospective | 201–205 | 5 | Print-qr host allowlist (`print-qr.html` sirf kunal650.github.io + localhost/127.0.0.1 exact host, subdomain/userinfo/homograph/%2e reject Hindi error ke saath, purana QR saaf; 8 tests; asal scan/print UNTESTED — pichhli wave ka bacha Low host-verify ab band), pilot data backup export Hindi (`pilot-backup.html` + `src/pilot-backup.js`, teeno pilot tools ka JSON backup download + restore confirm ke saath, galat file Hindi error, naam-smuggling sanitizer se girta hai; 16 tests; asal phone download/file-picker UNTESTED), editor touch dobara jaanch + fix (6 asal bug mile aur fix — neeche bug section, `docs/TOUCH-AUDIT-WAVE28.md`, 10 tests, real phone UNTESTED), templates Hindi naam sudhaar (display naam/description teeno bhasha sudhre, koi template id nahi badli, share pins update; 8 tests; `docs/TEMPLATE-NAMES-WAVE28.md`), Wave 25–27 retrospective (gate 0/10 sach, sign-off invent nahi, 11 tests). Ledger 197 → 202. |
| 29 | Boot guard/backup restore/drag gap/Hindi copy/perf remeasure | 206–210 | 5 | Boot crash guard test har page (`test/boot-crash-guard.test.mjs` 43 tests, sab 12 HTML pages auto-discover, script/import existence, parse, TDZ static, fake-DOM boot; mutation proof se guard asal crash pakadta hai; koi asal boot bug nahi mila; `docs/BOOT-CRASH-GUARD.md`, asal browser/phone UNTESTED), pilot backup restore test + fix (`test/pilot-backup-restore.test.mjs` 17 tests; aadha-restore bug fix — neeche bug section; asal phone file-picker UNTESTED), editor drag gap test + fix (`test/editor-drag-gap.test.mjs` 16 tests; 3 asal bug fix — neeche bug section; real phone UNTESTED), Hindi copy dobara jaanch (~63 string fix, `test/hindi-copy-guard.test.mjs` 11 tests, `docs/HINDI-COPY-AUDIT-WAVE29.md`), performance dobara naap (`docs/PERF-REMEASURE-WAVE29.md` naap table, koi timing regression nahi, sim dense-map door-cache fix, 3 naye size budget, export runtime headroom flag — neeche bug section; real phone UNTESTED). Ledger 202 → 207. |

Dono waves ka pattern ek hi hai: **dobara jaanch aur pilot
taiyaari** — pichhli wave mein bane hisso (print-qr, pilot
backup, touch, drag) ko phir se khol kar asal bug nikaale gaye,
har page ke boot crash par guard laga, Hindi copy saaf hui, aur
performance dobara naapi gayi. Koi naya genre, nayi mechanic,
account, hosting ya subscription nahi ghusa.

## Bug kahani — dobara jaanch mein asal bug mile, yahi jeet hai

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, mile hue bug hain.** Wave 28 mein bana pilot backup Wave
29 mein khola gaya to usmein bug mila; Wave 28 ke touch audit
ne boot crash pakda, Wave 29 mein usi class par har page ka
guard laga:

- **Wave 28, editor touch re-audit (Task 203): 6 asal bug mile
  aur fix hue.** Inmein sabse gambheer **boot TDZ crash** tha —
  page khulte hi crash ho sakta tha. Baaki: teesri ungli paint
  kar deti thi, tez drag mein gap tileLine chhoot jaata tha,
  bahar release par pointer atka reh jaata tha, erase-drag
  entity par galat bartav karta tha, aur kuch tap target 48px
  se chhote the. Ye sab Node/fake-DOM evidence par fix hue;
  asal ungliyon se phone par ab bhi UNTESTED hai.
- **Wave 29, boot crash guard (Task 206): koi asal boot bug
  nahi mila — aur yahi sahi khabar hai.** Sab 12 HTML pages
  auto-discover hokar script/import existence, parse, TDZ
  static jaanch aur fake-DOM boot se guzre; mutation proof se
  saabit hua ki guard asal crash pakadta hai (guard khaali
  daava nahi hai). Wave 28 ke boot TDZ crash ke baad ye guard
  usi galti ko dobara ghusne se rokta hai. Asal browser/phone
  boot ab bhi UNTESTED hai.
- **Wave 29, pilot backup restore (Task 207): aadha-restore
  bug mila aur fix hua.** Galat file restore karne par aadha
  data badal sakta tha — ab pehle validate hota hai, snapshot
  banta hai, fail par rollback ho jaata hai. Saath mein
  galat-type section reject hota hai, timestamp smuggling band
  hua, aur round-trip identical saabit hua. Wave 28 mein bana
  backup (Task 202) ek wave baad hi adversarial jaanch mein
  phansa — ye sharm ki baat nahi, yahi dobara jaanch ka kaam
  hai; ek baar ban jaana "pakka theek hai" kabhi nahi maana
  gaya.
- **Wave 29, editor drag gap (Task 208): 3 asal bug mile aur
  fix hue.** (1) Bada/chhota level drag galat tile par jaata
  tha. (2) Kinare se bahut bahar gap par tileLineInBounds
  galat bartav karta tha. (3) NaN coord par stray line ban
  jaati thi. Ye Wave 28 ke tez-drag gap fix ka hi aage ka
  hissa hai: pehle gap bhara, phir kinaron par uske apne bug
  mile.
- **Wave 29, Hindi copy re-audit (Task 209): ~63 string fix
  hue.** Aadha anuvaad, Devanagari loanword, purane
  button-naam aur vartani ki galtiyaan saaf huin, aur
  `hindi-copy-guard` test laga taaki keys/placeholder/
  Devanagari dobara na bigdein. Copy saaf hona asal Hindi
  padhne wale ke saamne saabit nahi hua — koi asal user abhi
  hai hi nahi.
- **Wave 29, performance remeasure (Task 210): koi timing
  regression nahi, lekin ek flag khula hai.** Sim dense-map
  door-cache fix hua (simHash identical, bartav nahi badla)
  aur 3 naye size budget lage (precache/dense export/share).
  Lekin single-file export runtime badh raha hai: 160 KiB gate
  se sirf ~15 KiB headroom bacha hai. Ye **flag hai, fix nahi**
  — runtime shrink bada kaam hai, is period mein nahi hua, aur
  gate chupke se badhaya bhi nahi gaya. Phone par tick cost
  UNTESTED hai.
- **Wave 28, print-qr host allowlist (Task 201): pichhla bacha
  Low band hua.** Wave 25–27 retrospective mein likha tha ki
  print-qr mein host verify nahi hota (Low bacha). Ab sirf
  kunal650.github.io aur localhost/127.0.0.1 exact host chalta
  hai; subdomain/userinfo/homograph/%2e Hindi error ke saath
  reject hote hain aur purana QR saaf ho jaata hai. Asal
  scan/print ab bhi UNTESTED hai.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 28–29 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / print / scan / download | Nahi hua | Pilot backup (202), boot guard (206) aur Hindi copy (209) taiyaar hain; asal session, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Export runtime shrink | **Flag khula** | 160 KiB gate se ~15 KiB headroom bacha hai; runtime shrink is period mein nahi hua, gate badhaya bhi nahi gaya — ledger mein flag likha hai, chhupaya nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 28–29 ke
   saare 10 tasks pilot gate ko serve karte hain (print-qr host
   allowlist, pilot backup, touch audit, template naam,
   retrospective, boot guard, backup restore, drag gap, Hindi
   copy, perf remeasure). Scope expansion ek bhi nahi:
   104/106/107 deferred hi rahe, naya genre/account/hosting/
   subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   backup page par data device par rehne ka sach, perf doc
   mein headroom flag khula likha; koi fake rating, fake user
   ya earning vaada nahi. Descriptor wahi hai: "Kheluma: make
   2D games in your browser"; play-and-earn positioning kahin
   nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print-qr ke saath
   "asal scan/print UNTESTED", backup ke saath "asal phone
   download/file-picker UNTESTED", boot guard ke saath "asal
   browser/phone UNTESTED", perf ke saath "flag hai, fix
   nahi" — har jagah saaf likha hai.
5. **Gate chupke se nahi badha.** Export runtime headroom kam
   hone par 160 KiB gate badha kar aaram nahi liya gaya; flag
   khula rakha gaya taaki shrink ka kaam dikhai de.

Ek sach ye bhi hai: ledger mein Waves 28–29 ke liye Captain650
ka alag sign-off record nahi hai — sign-off pending/awaited
hai, aur compliance upar ke scope/claims saboot se padha gaya
hai, koi sign-off invent nahi kiya gaya. 100,000 ek ledger hai
specialist agent-tasks ka, waves mein, har ek spec +
deliverable + test evidence + boss/co-boss review ke saath — ek
saath chalte 100,000 agents nahi, aur users/downloads/revenue
ka number bilkul nahi.

## Gate status — sach, sab zero

Gate status: **NOT STARTED — 0 creators ne hissa liya hai. Gate
pass bhi nahi hua, fail bhi nahi; pilot data hai hi nahi.**
Waves 28–29 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Bug fix, boot guard, Hindi
  copy, perf naap — inmein se kuch bhi kisi criterion mein
  count nahi hota. Outreach, post ki permission, live post,
  like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 28–29 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 28–29 mein bhi nahi hata. Touch audit, drag
  gap aur boot guard — sab Node/fake-DOM evidence hain; phone
  par FPS, validate samay, paint feel, asal ungliyon ka touch
  bartav — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Hindi copy aur error
  sandesh code/test level par hain; asal screen reader ke
  saath editor chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr ab host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print-qr page, score sheet, din
  checklist, pilot invite aur poster — sab print-ready hain,
  lekin asal printer par A4, B&W, font, margin, ek-page fit —
  kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Pilot backup ka
  JSON download aur restore test mein prove hai; asal phone
  browser mein download, file-picker se file chunna aur
  restore ka bartav UNTESTED hai. Asal clipboard bhi UNTESTED
  hai — tracker se score-sheet CSV copy asal phone browser
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: boot guard ka asal browser
  mein bartav; template ke naye Hindi naam asal creator ke
  saamne; Hindi copy ka asal Hindi padhne wale par asar;
  export headroom flag ka asal bade game export par asar.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad. Saara device
  evidence abhi bhi Node tests, fake-DOM, fake-IndexedDB,
  fake-AudioContext aur software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, tutorial
  minutes aur validator PASS scripted/estimate hain, insaan ka
  saboot nahi. "Mazedaar hai" jaisa koi daava kahin nahi kiya
  gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof**
hai, aur har kadam pilot ko serve kare:

1. **Pilot replies ka intezaar**; follow-up timing plan ke
   hisaab se hi — bina fresh agreement ke koi naya touch nahi,
   Reddit route band rahega.
2. Pehla session agree hote hi runbook aur din checklist
   (`pilot-day-checklist.html`) se chalao, consent template,
   tutor FAQ aur time tracker ke saath, aur **real-phone check
   pehle session ke andar** — creator ke apne phone par FPS,
   validate samay, airplane reload, IndexedDB, QR scan,
   install, sticky layout, native share, clipboard, download/
   restore, sound, screen reader jahan mumkin ho. Ye check
   pilot ka hissa hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga.
4. Audit ka silsila jaari rakho: Wave 28 mein bana backup Wave
   29 mein aadha-restore bug ke saath phansa tha — "ek baar ban
   gaya" ko kabhi "ab bug nahi" mat maano. Export runtime
   headroom flag (~15 KiB) bhi isi list mein rahega; gate
   badhane ke bajaye runtime shrink hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
207/100,000 PASS (Waves 1–29, 3 DEFERRED not counted).**
