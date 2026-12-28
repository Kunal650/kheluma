# Kheluma — Wave 42–43 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 277/100,000 PASS
(Waves 42–43: 267 → 277, Tasks 271–280, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE40-41.md` (267 par band hua tha);
ye retrospective usi 267 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 42–43 rows se, aur
coordinator ke merge record se:

- Kul task rows: **280** (Tasks 1–280)
- **PASS: 277** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 42–43 mein naye PASS: 5 + 5 = **10**
  (267 + 10 = 277 — board number sahi hai)
- Wave 42 ant par 272, tests ka count **2383**; Wave 43 ant par
  277, tests ka count **2437**. Shuruaat (Wave 41 ant) par 267
  aur tests ka count **2317** tha. Test badhna saboot hai ki
  code par jaanch badhi — ye users, quality-on-phone, ya demand
  ka saboot bilkul nahi hai.
- Shell size: Wave 42 coordinator naap par total 869.6 KiB,
  initial 615.1 KiB, headroom 50.4 KiB, cap nahi badhaya gaya;
  Wave 43 naap par total 868.6 KiB, initial 615.0 KiB, headroom
  51.4 KiB, cap unchanged. Dono waves mein headroom pin toota
  tha (49.3 KiB, phir 47.4 KiB) aur comment condense karke
  wapas laaya gaya — jagah par dabav khula flag hai, band nahi.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 42 | Rule dangling/lang aria/print encoding/count form/retrospective | 271–275 | 5 | Rule dangling kinare aur fix (`test/rule-dangling-wave42.test.mjs` 12 tests; 3 asal bug fix — preview dangling ref chupke se gira deta tha, game badalne par picker purane game ke dangling choice dikhaata tha, pattern-galti par double error; hash pins barkarar; `docs/RULE-DANGLING-WAVE42.md`; real phone UNTESTED), lang aria jaanch aur fix (`test/lang-aria-wave42.test.mjs` 11 tests; 6 tarah ke asal bug fix — bhasha-select stale option, Jab/Toh Hinglish mein English, theme/music/size label gayab, user-text script-lang, tally dynamic line, feedback-status stale aria-live; export pin 102→103 KiB conscious; `docs/LANG-ARIA-WAVE42.md`; real screen-reader UNTESTED), print encoding kinare aur guard fix (`test/print-encoding-wave42.test.mjs` 11 tests; 9 chhed synthetic saabit karke band — meta charset prescan, anjaan label par doosra meta, utf-16 alias, x-user-defined decode, null/control kachra fail-closed; mutation proof asal poster.html par, asal page leak koi nahi; `docs/PRINT-ENCODING-WAVE42.md`; asal print UNTESTED), count form aur jagah aur fix (`test/count-form-wave42.test.mjs` 20 tests; 1 asal copy bug fix — remix validator 1 nayi error par bhi "errors:" bolta tha; 2+ roop byte-barkarar, ank Latin; `docs/COUNT-FORM-WAVE42.md`; real phone UNTESTED), Wave 40–41 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 267 → 272. |
| 43 | Rule preview/aria select/print charset/count form/docs sweep | 276–280 | 5 | Rule preview kinare aur fix (`test/rule-preview-wave43.test.mjs` 8 tests; 4 asal bug fix — showText sandesh preview mein badal jaata tha, playSound English id bolta tha, cap par preview jhooth bolta tha, 280-char clamp emoji beech se kaat deta tha; `docs/RULE-PREVIEW-WAVE43.md`; real phone UNTESTED), aria select jaanch aur fix (`test/aria-select-wave43.test.mjs` 9 tests; 4 asal stale bug fix — game badalne par select purane game ke, projects refresh chuna game mita deta tha, non-standard size par select pehla size jhooth bolta tha, bhasha badalne par rule-param choice reset; `docs/ARIA-SELECT-WAVE43.md`; real screen-reader UNTESTED), print charset kinare aur guard fix (`test/print-charset-wave43.test.mjs` 11 tests; 8 charset/encoding chhed synthetic saabit karke band — band comment roop, tag slash, bogus charset, unmatched quote, meta x-user-defined sudhaar, adhoora meta; mutation proof, asal page leak koi nahi; `docs/PRINT-CHARSET-WAVE43.md`; asal print UNTESTED), count form aur jagah aur fix (`test/count-form-wave43.test.mjs` 17 tests; 1 asal copy bug fix — khaali rules par jhoothi range "0..-1" bolta tha, ab "there are no rules"; 2+ roop byte-barkarar; `docs/COUNT-FORM-WAVE43.md`; real phone UNTESTED), docs stale sweep aur guard (Wave 41 ke 4 doc supersede note, size daave Wave 43 re-naap, guard sakht 9 naye test mutation proof; `docs/DOCS-STALE-SWEEP-WAVE43.md`; total 868.6 KiB headroom 51.4 KiB cap unchanged). 272 → 277. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 41 mein picker ka dangling when-ref band hua par
preview wahi dangling ref chupke se gira deta tha, Wave 42 mein
woh band hua aur Wave 43 mein preview khud jhooth bolta mila
(showText badla hua, cap par galat daava); Wave 41 mein aria
label bandhe par Wave 42 mein select ke option aur user-text ka
script-lang khula tha, Wave 43 mein select ka stale chunaav hi
jhooth bolta mila; print guard Wave 41 mein escape ke chhed band
hue, Wave 42 mein encoding/charset prescan aur Wave 43 mein
charset ke band-comment aur adhoore meta ke chhed band hue;
count form har wave mein ek aur jagah sahi hua. Koi naya genre,
nayi mechanic, account, hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 42, rule dangling (Task 271): 3 asal bug mile aur fix
  hue.** (1) Preview dangling ref chupke se gira deta tha —
  when-dangling par preview "koi bhi" jaisa sentence dikhaata
  tha, dono-dangling par saaf sentence banta tha jabki add
  rukta tha; ab preview wahi `formatErrors` bolta hai jo add
  rokta hai. (2) Game badalne (import/share/new/remix) par
  picker purane game ke dangling choice dikhaata tha; ab
  `adoptGame` picker refresh karta hai. (3) `validateRuleParams`
  pattern-galti par double error (`BAD_PARAM` + `UNKNOWN_TARGET`)
  deta tha. Hash pins barkarar hain. Real phone UNTESTED hai.
- **Wave 42, lang aria aur (Task 272): 6 tarah ke asal bug mile
  aur fix hue.** Bhasha-select ka stale option, rule ke Jab/Toh
  select Hinglish mein English, theme/music/size ke Hinglish
  label gayab (Devanagari `lang="hi-Latn"` ke neeche), user-text
  ka script-lang (projects option, export h1, signboard, rule
  text dabbe), tally page ki dynamic English line Hindi-mili
  hui aur aria-valuetext, feedback-status ka stale aria-live.
  Export pin 102→103 KiB conscious badha (largest 104,584 B,
  160 KiB gate se ~57 KiB neeche) — pin chupke se nahi badha,
  wajah likhi hai. Real phone aur real screen reader UNTESTED
  hai.
- **Wave 42, print encoding (Task 273): 9 chhed synthetic saabit
  hue aur band hue.** Meta charset prescan ko nakli meta,
  comment, data-charset aur CDATA dhokha de sakte the; anjaan
  ya entity label par doosra meta asal encoding tay karta tha;
  http-equiv ka asal roop, utf-16 alias label canonical,
  anjaan/escaped @charset fallback, x-user-defined ka asal
  WHATWG decode, der se aaye @charset ke baad @import ignore,
  null/control/FFFD kachra fail-closed, title ke baad inline
  style andha tha. Mutation proof asal poster.html par bhi
  hua. Asal page leak koi nahi mila, aur ye bhi sach likha
  hai — fix invent nahi kiya gaya. Ye naap hai, chhapa kagaz
  nahi — asal print UNTESTED hai.
- **Wave 42, count form aur jagah (Task 274): 1 asal copy bug
  mila aur fix hua.** Remix validator 1 nayi error par bhi
  "errors:" bolta tha; ab ekvachan helper hai, 2+ roop
  byte-barkarar hai, ank hamesha Latin pin hai, sankhya invent
  nahi hoti. Baaki jagah (src status, exporter, verify, pilot
  inline, board snapshot) sahi pin hue. Real phone UNTESTED
  hai.
- **Wave 43, rule preview (Task 276): 4 asal bug mile aur fix
  hue.** (1) showText ka sandesh preview mein badal jaata tha —
  jo likha wahi nahi dikhta tha; ab exact quote hai. (2)
  playSound ka sentence English id bolta tha; ab picker label
  hi/en/hinglish mein bolta hai. (3) Cap par preview jhooth
  bolta tha — rule judne ka daava karta tha jabki add rukta
  tha; ab add ke kram mein error bolta hai. (4) 280-char clamp
  emoji beech se kaat deta tha. Real phone UNTESTED hai.
- **Wave 43, aria select (Task 277): 4 asal stale bug mile aur
  fix hue.** (1) Game badalne par select purane game ke choice
  dikhaata tha; ab adoptGame/undo/redo sync hai. (2) Projects
  refresh chuna game mita deta tha. (3) Non-standard size par
  select pehla size jhooth bolta tha; ab current-size option
  sach bolta hai. (4) Bhasha badalne par rule-param choice
  reset ho jaati thi. Real phone aur real screen reader
  UNTESTED hai.
- **Wave 43, print charset (Task 278): 8 chhed synthetic saabit
  hue aur band hue.** Band comment roop, tag slash, `=` se
  shuru attribute, bogus charset, unmatched quote, meta
  x-user-defined ka windows-1252 sudhaar, @charset label ke
  1024 byte, adhoora meta. Mutation proof hua; asal page leak
  koi nahi mila, fix invent nahi kiya gaya. Asal print
  UNTESTED hai.
- **Wave 43, count form aur jagah (Task 279): 1 asal copy bug
  mila aur fix hua.** Khaali rules par jhoothi range "0..-1"
  bolta tha; ab "there are no rules" bolta hai, 2+ roop
  byte-barkarar hai. Baaki src/exporter/verify/pilot/tools
  sahi pin hue. Real phone UNTESTED hai.
- **Wave 43, docs stale sweep (Task 280): stale daave phir
  mile, fix hue.** Wave 41 ke 4 docs supersede ho chuke the
  par note nahi tha, size daave Wave 42 naap par atke the.
  Guard bhi sakht hua: 9 naye test, mutation proof ke saath.
  Sach ye bhi hai ki shell total Wave 42 ke 869.6 KiB se ghat
  kar 868.6 KiB hua aur headroom 51.4 KiB hai — par dono waves
  mein headroom pin toota tha aur comment condense karke wapas
  laana pada; cap nahi badhaya gaya, par jagah par dabav khula
  flag hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 42–43 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print guard aur rule/aria/count fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size | **Khula flag, headroom pin dono waves toota** | Wave 42 total 869.6 KiB (headroom 50.4 KiB), Wave 43 total 868.6 KiB (headroom 51.4 KiB); dono baar pin toota aur comment condense karke wapas aaya; cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 42–43 ke
   saare 10 tasks pilot gate ko serve karte hain (rule
   dangling, lang aria, print encoding, count form,
   retrospective, rule preview, aria select, print charset,
   count form, docs stale sweep). Scope expansion ek bhi nahi:
   104/106/107 deferred hi rahe, naya genre/account/hosting/
   subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne size daave disk-naap se current kiye aur
   supersede note jode, count form mein sankhya ke saath shabd
   bhi sach hua; koi fake rating, fake user ya earning vaada
   nahi. Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", lang/aria fix ke saath "real
   screen-reader UNTESTED", rule/count fix ke saath "real phone
   UNTESTED" — har jagah saaf likha hai. Jahan asal page leak
   nahi mila (print encoding/charset) wahan bhi waisa hi likha,
   fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   headroom pin ka dono waves tootna aur comment condense se
   wapas aana khule flag ke roop mein likha gaya. Export pin
   102→103 KiB conscious badha aur wajah likhi gayi, aaram ke
   liye hadd chupke se nahi badhi.

Ek sach ye bhi hai: ledger mein Waves 42–43 ke liye Captain650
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
Waves 42–43 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Rule fix, aria fix, print
  guard, count copy, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 42–43 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 42–43 mein bhi nahi hata. Rule preview/dangling,
  count copy — sab Node/simulation evidence hain; phone par FPS,
  validate samay, paint feel, asal ungliyon ka pinch/pan bartav,
  asal heap — kuch measured nahi.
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
- **Asal print UNTESTED hai.** Print guard encoding/charset
  naap taiyaar hain, phone checklist print page, print-qr page,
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
- In waves ke naye UNTESTED hisse: rule preview/dangling
  vyavhaar asal phone par; aria select ka stale-sach asal
  creator aur asal screen reader ke saamne; print guard ke
  naape pages ka asal B&W print; count copy asal creator ke
  saamne; docs sweep ke current size daave asal phone ki gati
  ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-CHARSET-WAVE43.md`) usi
   jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: rule preview, aria select aur
   print charset mein har parat par naya kinara/chhed mila —
   "ek baar fix ho gaya" ko kabhi "ab bug nahi" mat maano.
   Shell size flag (total 868.6 KiB, headroom 51.4 KiB, pin
   dono waves toota) bhi isi list mein rahega; gate/cap
   badhane ke bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
277/100,000 PASS (Waves 1–43, 3 DEFERRED not counted).**
