# Kheluma — Wave 44–45 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 287/100,000 PASS
(Waves 44–45: 277 → 287, Tasks 281–290, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE42-43.md` (277 par band hua tha);
ye retrospective usi 277 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 44–45 rows se, aur
coordinator ke merge record se:

- Kul task rows: **290** (Tasks 1–290)
- **PASS: 287** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 44–45 mein naye PASS: 5 + 5 = **10**
  (277 + 10 = 287 — board number sahi hai)
- Wave 44 ant par 282, tests ka count **2488**; Wave 45 ant par
  287, tests ka count **2537**. Shuruaat (Wave 43 ant) par 277
  aur tests ka count **2437** tha. Test badhna saboot hai ki
  code par jaanch badhi — ye users, quality-on-phone, ya demand
  ka saboot bilkul nahi hai.
- Shell size: Wave 44 naap par total 867.8 KiB, initial
  613.9 KiB; Wave 45 naap par total 870.0 KiB, initial
  616.2 KiB, headroom 50.0 KiB, cap 920 KiB unchanged.
  Wave 44 mein headroom pin toota tha aur comment condense
  karke wapas laaya gaya; Wave 45 mein headroom theek 50.0 KiB
  kinare par hai — jagah par dabav khula flag hai, band nahi.
- Ek number mismatch mila aur yahin likha hai:
  `docs/RANGE-SEEMA-WAVE45.md` ke heading mein "5 jagah" likha
  hai par usi doc ki table mein 6 rows hain, aur ledger/
  changelog 6 bug fix kehte hain. Is retrospective mein 6
  maana gaya hai (table ke 6 kinare gin kar); doc heading ka
  sudhaar baaki hai, chhupaya nahi gaya.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 44 | Rule preview emoji/select sync/print meta/count range/retrospective | 281–285 | 5 | Rule text clamp grapheme-safe (`test/rule-text-grapheme.test.mjs` 4 tests; showText 280-clamp aur ruleSummary 319-clamp grapheme todte the — latka ZWJ/aadha flag/skin-tone/conjunct/combining; `truncateGraphemes` se poora grapheme fit ho tabhi bache; real phone UNTESTED), select sync aur fix (`test/select-sync-task282.test.mjs` 12 tests; 5 tarah ke stale/jhooth bug fix — projects select jhooth, rule-param picker stale, when/then Event-as-keep, import file reset, theme/music/size fail-resync; real phone/screen-reader UNTESTED), print meta aur guard fix (`test/print-meta-wave44.test.mjs` 9 tests; prescan hata kar asal browser tokenizer meta scan, entity/late/nakli-meta/XML/ambiguous chhed band, Wave 43 ke 3 pin asal model par ulte, mutation proof, asal page leak koi nahi; `docs/PRINT-META-WAVE44.md`; asal print UNTESTED), count range aur fix (`test/count-range-wave44.test.mjs` 14 tests; 3 range bug fix — pilot ulti minute range, exporter 1024 KB seema, tools formatBytes seema; ank Latin; `docs/COUNT-RANGE-WAVE44.md`; real phone UNTESTED), Wave 42–43 retrospective (`docs/RETROSPECTIVE-WAVE42-43.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 277 → 282. |
| 45 | Signboard clamp/select sync/print tokenizer/range seema/docs sweep | 286–290 | 5 | Signboard clamp grapheme aur fix (`test/signboard-clamp-wave45.test.mjs` 6 tests; display 280 + likhne wala 120 clamp grapheme todte the, `truncated` jhooth bolta tha; `docs/SIGNBOARD-CLAMP-WAVE45.md`; real phone UNTESTED), select sync aur fix (`test/select-sync-wave45.test.mjs` 14 tests; 2 asal bug fix — play mode mein project/import load screen nahi badalta tha, options mein na hone wali value par select blank; `docs/SELECT-SYNC-WAVE45.md`; real phone/screen-reader UNTESTED), print tokenizer aur guard fix (`test/print-tokenizer-wave45.test.mjs` 9 tests; script double-escape, `--!->` comment, bogus doctype, late meta, kai ambiguous meta, nakli shield, quote ke andar `>` — 7 chhed synthetic saabit karke band, mutation proof asal poster.html, asal page leak koi nahi; `docs/PRINT-TOKENIZER-WAVE45.md`; asal print UNTESTED), range seema aur fix (`test/range-seema-wave45.test.mjs` 11 tests; 6 asal bug fix — exporter formatKb NaN/Infinity, verify tap/FPS seema bypass, save status NaN:NaN, tools perf budget, storage cap bypass; `docs/RANGE-SEEMA-WAVE45.md`; real phone UNTESTED), docs stale sweep aur guard (size daave Wave 45 re-naap, sabse-bade module kram fix, 8 doc supersede note, guard sakht 9 naye test mutation proof; `docs/DOCS-STALE-SWEEP-WAVE45.md`; total 870.0 KiB headroom 50.0 KiB cap unchanged). 282 → 287. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 43 mein rule preview ka emoji clamp band hua par
signboard ke dono clamp wahi grapheme todte rahe, Wave 44 mein
rule text aur Wave 45 mein signboard grapheme-safe hua; Wave 43
mein aria select ke stale chunaav band hue, Wave 44 mein select
ke aur 5 stale/jhooth kinare mile aur Wave 45 mein play mode ka
load hi screen se alag bolta mila; print guard Wave 42–43 mein
prescan model par tha, Wave 44 mein asal browser tokenizer model
par gaya (3 purane pin ulte) aur Wave 45 mein tokenizer ke
double-escape jaise kinare band hue; count form se range copy aur
phir NaN/Infinity seema tak har wave mein ek aur jagah sahi hui.
Koi naya genre, nayi mechanic, account, hosting ya subscription
nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 44, rule text grapheme (Task 281): clamp grapheme
  todte the, fix hue.** showText ka 280-clamp aur ruleSummary
  ka 319-clamp kinare par latka ZWJ, aadha flag, skin-tone,
  conjunct aur combining nishan tod dete the; ab
  `truncateGraphemes` se poora grapheme fit ho tabhi bache,
  warna poora gire. Real phone UNTESTED hai.
- **Wave 44, select sync aur (Task 282): 5 tarah ke asal bug
  mile aur fix hue.** Projects select jhooth bolta tha,
  rule-param picker stale rehta tha, when/then mein
  Event-as-keep galat tha, import file reset nahi hota tha,
  theme/music/size fail par resync nahi hota tha. Real phone
  aur real screen reader UNTESTED hai.
- **Wave 44, print meta (Task 283): guard asal browser model
  par gaya.** Purana guard HTML spec ke prescan algorithm par
  tha jo asal browser chalate hi nahi; ab tokenizer wala meta
  scan hai — entity wala meta, head ke andar late meta,
  nakli-meta, XML aur ambiguous chhed synthetic saabit karke
  band hue, aur Wave 43 ke 3 pin asal model par ulte (purana
  pin galat tha, ye bhi sach likha hai). Mutation proof hua.
  Asal page leak koi nahi mila, aur ye bhi sach likha hai —
  fix invent nahi kiya gaya. Ye naap hai, chhapa kagaz
  nahi — asal print UNTESTED hai.
- **Wave 44, count range aur jagah (Task 284): 3 asal range
  bug mile aur fix hue.** Pilot day checklist ki minute range
  ulti thi (`~60–10 मिनट पहले`, ab `~10–60 मिनट पहले`, sankhya
  wahi, invent nahi), exporter 1 MB se just neeche `1024 KB`
  bolta tha, tools `formatBytes` seema se just neeche
  `1024 B`/`1024.0 KiB` bolta tha. Ank hamesha Latin pin hai.
  Real phone UNTESTED hai.
- **Wave 45, signboard clamp (Task 286): dono clamp grapheme
  todte the, `truncated` jhooth bolta tha.** Display 280 aur
  likhne wala 120 clamp seedha slice karte the — aadha family,
  aadha flag, lone surrogate tak bach jaata tha; bada
  grapheme poora girne par kata hone par bhi
  `truncated: false` aata tha. Ab `clampGraphemes` se poora
  grapheme fit ho tabhi bache aur truncated sach bolta hai.
  Real phone UNTESTED hai.
- **Wave 45, select sync aur (Task 287): 2 asal bug mile aur
  fix hue.** (1) Play mode mein projects select ya JSON import
  se game load karne par editor naya game le leta tha par
  screen purana game khelti rehti thi — select kuch aur bolta
  tha, screen kuch aur dikhati thi; ab `adoptGame` khud play
  mode se bahar laata hai. (2) Options mein na hone wali value
  par select blank ho jaata tha. Real phone aur real screen
  reader UNTESTED hai.
- **Wave 45, print tokenizer (Task 288): 7 chhed synthetic
  saabit hue aur band hue.** Script double-escape,
  `--!->` comment, bogus doctype, late meta, kai ambiguous
  meta, nakli shield, quote ke andar `>`. Mutation proof asal
  poster.html par hua; asal page leak koi nahi mila, fix
  invent nahi kiya gaya. Asal print UNTESTED hai.
- **Wave 45, range seema aur jagah (Task 289): 6 asal bug
  mile aur fix hue.** Exporter `formatKb` NaN/Infinity par
  `NaN MB` bolta tha, verify tap/FPS seema NaN par bypass ho
  jaati thi (jhootha PASS), save status `NaN:NaN PM` bolta
  tha, tools perf budget kharab maan par seema invent karke
  PASS deta tha, storage cap NaN/Infinity par bypass ho
  jaata tha. (Doc heading mein "5 jagah" likha hai par table
  6 rows ki hai — mismatch upar flag hai.) Real phone
  UNTESTED hai.
- **Wave 45, docs stale sweep (Task 290): stale daave phir
  mile, fix hue.** Size daave Wave 44 naap par atke the,
  sabse-bade module ka kram stale tha, 8 docs supersede ho
  chuke the par note nahi tha. Guard bhi sakht hua: 9 naye
  test, mutation proof ke saath. Sach ye bhi hai ki shell
  total Wave 44 ke 867.8 KiB se badh kar 870.0 KiB hua aur
  headroom theek 50.0 KiB kinare par hai — cap nahi badhaya
  gaya, par jagah par dabav khula flag hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 44–45 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print guard aur grapheme/select/range fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size | **Khula flag, headroom kinare par** | Wave 44 total 867.8 KiB, Wave 45 total 870.0 KiB (headroom 50.0 KiB); Wave 44 mein pin toota aur comment condense karke wapas aaya; cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Range-seema doc heading | **Mismatch flag, sudhaar baaki** | Heading "5 jagah", table 6 rows, ledger/changelog 6 bug — heading ka sudhaar baaki hai, is retrospective mein chhupaya nahi gaya. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 44–45 ke
   saare 10 tasks pilot gate ko serve karte hain (rule text
   grapheme, select sync, print meta, count range,
   retrospective, signboard clamp, select sync, print
   tokenizer, range seema, docs stale sweep). Scope expansion
   ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne size daave disk-naap se current kiye aur
   supersede note jode, range copy mein sankhya ke saath
   seema bhi sach hui, range-seema heading ka mismatch bhi
   flag hua; koi fake rating, fake user ya earning vaada
   nahi. Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", select fix ke saath "real
   screen-reader UNTESTED", grapheme/range fix ke saath "real
   phone UNTESTED" — har jagah saaf likha hai. Jahan asal page
   leak nahi mila (print meta/tokenizer) wahan bhi waisa hi
   likha, fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   Wave 44 mein headroom pin ka tootna aur comment condense
   se wapas aana, aur Wave 45 mein headroom ka theek 50.0 KiB
   kinare par hona, khule flag ke roop mein likha gaya.
   Purane galat pin (Wave 43 ke 3 print pin) asal model par
   ulte to woh bhi sach likha gaya, chhupaya nahi.

Ek sach ye bhi hai: ledger mein Waves 44–45 ke liye Captain650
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
Waves 44–45 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Grapheme fix, select fix,
  print guard, range copy, docs sweep — inmein se kuch bhi
  kisi criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 44–45 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 44–45 mein bhi nahi hata. Grapheme clamp,
  select sync, range copy — sab Node/simulation evidence
  hain; phone par FPS, validate samay, paint feel, asal
  ungliyon ka pinch/pan bartav, asal heap — kuch measured
  nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label
  aur select ka sahi `lang` (`hi-Latn`/`hi`/`en`) code/test
  level par hai; asal screen reader (TalkBack/VoiceOver/NVDA)
  ke saath editor, pages aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard tokenizer naap
  taiyaar hain, phone checklist print page, print-qr page,
  score sheet, din checklist, pilot invite aur poster
  print-ready/sim-naape hain, lekin asal printer par A4/A5,
  B&W, Hindi font, margin, tick-box aur ek-page fit — kuch
  chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: grapheme clamp ka
  emoji/Devanagari rendering asal phone par; select sync ka
  stale-sach asal creator aur asal screen reader ke saamne;
  print guard ke naape pages ka asal B&W print; range copy
  asal creator ke saamne; docs sweep ke current size daave
  asal phone ki gati ka saboot nahi hain.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone
  par, airplane-mode PWA reload, real-browser IndexedDB,
  install prompt, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet,
  themes/music asal device par (audio autoplay samet), do-tab
  warning asal browser mein, offline install asal phone par,
  draft recovery asal browser crash ke baad, boot guard ka asal
  browser mein bartav. Saara device evidence abhi bhi Node
  tests, fake-DOM, fake-IndexedDB, fake-AudioContext aur
  software rasterizer hai.
- **Koi asal user nahi hai.** Users 0. Bot win, play sim,
  tutorial minutes aur validator PASS scripted/estimate hain,
  insaan ka saboot nahi. "Mazedaar hai" jaisa koi daava kahin
  nahi kiya gaya, kyunki kisi ne abhi khela hi nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0, cost ₹0. Planned pack
  prices (₹199–499, bundle ₹999) pilot gate ke peeche khade
  untested plan hain.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof**
hai, aur har kadam pilot ko serve kare:

1. **Pilot replies ka intezaar**; follow-up timing plan ke
   hisaab se hi — bina fresh agreement ke koi naya touch nahi,
   Reddit route band rahega.
2. Pehla session agree hote hi runbook, din checklist
   (`pilot-day-checklist.html`), phone checklist
   (`docs/PILOT-DAY-PHONE-CHECKLIST-HINDI.md`) aur uske print
   page (`pilot-phone-checklist.html`) se chalao, consent
   template, tutor FAQ aur time tracker ke saath, aur
   **real-phone check pehle session ke andar** — creator ke
   apne phone par FPS, validate samay, airplane reload,
   IndexedDB, QR scan, install, sticky layout, native share,
   clipboard, download/restore, export kholkar khelna, pinch
   asal ungliyon se, sound, screen reader jahan mumkin ho. Ye
   check pilot ka hissa hai, formality nahi.
3. Session se pehle invite/poster/score-sheet/checklist ka ek
   asal print aur usi chhape page ka phone scan karke
   print/scan UNTESTED hatao — kagaz par jo toote, wahi pehle
   fix hoga. Print guard (`docs/PRINT-TOKENIZER-WAVE45.md`)
   usi jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: grapheme clamp, select sync
   aur print tokenizer mein har parat par naya kinara/chhed
   mila — "ek baar fix ho gaya" ko kabhi "ab bug nahi" mat
   maano. Shell size flag (total 870.0 KiB, headroom
   50.0 KiB kinare par) aur range-seema heading mismatch bhi
   isi list mein rahenge; gate/cap badhane ke bajaye
   shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
287/100,000 PASS (Waves 1–45, 3 DEFERRED not counted).**
