# Kheluma — Wave 36–37 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 247/100,000 PASS
(Waves 36–37: 237 → 247, Tasks 241–250, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE34-35.md` (ledger 237 par band hua tha);
ye retrospective usi 237 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 36–37 rows se, aur
coordinator ke merge record se:

- Kul task rows: **250** (Tasks 1–250)
- **PASS: 247** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 36–37 mein naye PASS: 5 + 5 = **10**
  (237 + 10 = 247 — board number sahi hai)
- Wave 36 ant par ledger **242**, tests ka count **2031**
  (commit 90696d4); Wave 37 ant par ledger **247**, tests ka
  count **2092** (commit ed79aab). Shuruaat (Wave 35 ant) par
  ledger 237 aur tests ka count **1972** tha. Test badhna
  saboot hai ki code par jaanch badhi — ye users, quality-on-phone,
  ya demand ka saboot bilkul nahi hai.
- Shell size: Wave 36 ant par comment condense ke baad initial
  608.3 KiB, total 861.5 KiB, headroom 58.5 KiB, cap nahi
  badhaya gaya, export pin jaan-boojh kar 100 se 102 KiB hua;
  Wave 37 ant par initial 611.4 KiB, total 864.6 KiB, cap
  unchanged. Total phir badha hai — jagah par dabav khula flag
  hai, band nahi.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 36 | Khula card bhasha/door stacked/print guard auto-discovery/rules warning count/retrospective | 241–245 | 5 | Khula card bhasha badle to re-render fix (`test/open-card-language.test.mjs` 11 tests, fix se pehle 11 mein 9 fail; validate/help/signboard/tour card purani bhasha mein atke rehte the — ab content/state/focus bacha kar nayi bhasha mein re-render, wahi bhasha par shunya write; `docs/OPEN-CARD-LANGUAGE-WAVE36.md`; real phone/screen-reader UNTESTED), door stacked kinare aur fix (`test/door-stacked-more.test.mjs` 21 tests; 3 asal bug fix — same-length swap/in-place edit index ko nahi dikhta tha ghost darwaza block karta rehta tha, rule closeDoor band darwaza khol deta tha, hata hua khula darwaza ghost id chhodta tha; hash pins barkarar; `docs/DOOR-STACKED-WAVE36.md`; real phone UNTESTED), print guard auto-discovery (`test/print-contrast-guard.test.mjs` 49 tests; nayi page root ho ya subfolder, guard khud pakadta hai, linked CSS bhi khud padhta hai, bahari CSS fail-closed; mutation proof — bina print CSS wali asthaayi pages fail huin; `docs/PRINT-GUARD-NEW-PAGE-WAVE36.md`; asal print UNTESTED), rules warning count sachchai (`test/rules-warning-count.test.mjs` 14 tests; 240 seeded cases mein count hamesha sahi, contradictory warnings par sankhya invent band — sankhya tabhi boli jaati hai jab saare counted warning sahmat hon; `docs/RULES-WARNING-COUNT-WAVE36.md`; real phone UNTESTED), Wave 34–35 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). Ledger 237 → 242. |
| 37 | Card bhasha kinare/door ghost/print guard CSS/rules warning Hindi/docs stale sweep | 246–250 | 5 | Card bhasha kinare aur fix (`test/open-card-language-more.test.mjs` 13 tests; 2 asal bug fix — rule card Hinglish mein English sandesh Hindi button/`lang="hi"` ke saath ulta tha, update banner ke button bhasha par dobara bante the focus udta tha, ab wahi node sirf text badalta hai; `docs/OPEN-CARD-LANGUAGE-WAVE37.md`; real phone/screen-reader UNTESTED), door ghost jaanch aur fix (`test/door-ghost-more.test.mjs` 24 tests; 1 asal bug fix — rule openDoor ghost id `openedDoors` mein hamesha ke liye reh jaati thi, bina entity-change ke kabhi saaf nahi hoti thi, wahi id ka darwaza khula resurrect hota tha; ab openDoor sirf asal door kholta hai aur har tick ghost prune hota hai, hash pins barkarar; `docs/DOOR-GHOST-WAVE37.md`; real phone UNTESTED), print guard CSS kinare (`test/print-contrast-guard.test.mjs` 57 tests; media query leak, rang ke roop, CSS variables, cascade/`!important`, nested rules, `@import`, inline style, background family, `color-scheme` — purana guard in sab se dhokha khata tha, ab asal CSS parser/cascade naapta hai, mutation proof ke saath; asal page leak bhi fix — checked checkbox tick, disabled button opacity, `color-scheme: light` gayab; `docs/PRINT-GUARD-CSS-WAVE37.md`; asal print UNTESTED), rules warning Hindi pin (`test/rules-warning-hindi.test.mjs` 11 tests; asal copy bug nahi mila — ekvachan/bahuvachan, ank sangati, badi sankhya, shunya, placeholder leak sab sahi pin hue, copy nahi badli; `docs/RULES-WARNING-HINDI-WAVE37.md`; real phone UNTESTED), docs stale sweep aur guard (8 fix — PERF-GATE/LOAD-TIME-BUDGET/README size daave disk-naap se current, purane wave docs par supersede note; guard sakht — comma-form test-count, bare-ledger form, duplicate size daava ab pakda jaata hai; `test/docs-stale-sweep-wave37.test.mjs` 5 tests; `docs/DOCS-STALE-SWEEP-WAVE37.md`; shell initial 611.4 KiB total 864.6 KiB cap unchanged). Ledger 242 → 247. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 35 mein live text fix hua par khula card purani
bhasha mein atka tha, Wave 36 mein woh fix hua aur Wave 37 mein
usi ke kinare par 2 aur bug mile; Wave 35 ka door index Wave 36
mein stacked kinaron par aur Wave 37 mein ghost id par saaf hua;
print guard Wave 35 mein sab pages par aaya, Wave 36 mein nayi
page khud pakadne laga aur Wave 37 mein CSS ke chhed band hue;
rules warning ki copy Wave 35 mein sach hui, Wave 36 mein uski
sankhya aur Wave 37 mein Hindi roop pin hua. Koi naya genre,
nayi mechanic, account, hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 36, khula card bhasha (Task 241): card purani bhasha
  mein atka rehta tha.** Baaki UI bhasha badalne par badal
  jaata tha, khula card (validate/help/signboard/tour) nahi —
  band karke dobara kholna padta tha. Fix se pehle 11 tests
  mein 9 fail hue. Ab content/state/focus bacha kar card nayi
  bhasha mein re-render hota hai, wahi bhasha dobara apply par
  shunya write. Real phone aur real screen reader UNTESTED hai.
- **Wave 36, door stacked kinare (Task 242): 3 asal bug mile
  aur fix hue.** (1) Same-length swap ya in-place edit index
  ko nahi dikhta tha — ghost darwaza purani jagah block karta
  rehta tha, naya darwaza block hi nahi karta tha. (2) Rule
  closeDoor pehle se band darwaza khol deta tha jab player use
  overlap kare. (3) Hata hua khula darwaza ghost id chhodta
  tha, wahi id dobara judne par darwaza khula resurrect ho
  jaata tha. Hash pins barkarar rahe. Real phone UNTESTED hai.
- **Wave 36, print guard auto-discovery (Task 243): guard
  list par nirbhar tha.** Pages ki list haath se likhi thi,
  subfolder wali page guard ko dikhti hi nahi thi, linked CSS
  haath se batani padti thi. Ab har `.html` page (subfolder
  samet) aur uski linked CSS khud discovery mein aati hai,
  bahari CSS fail-closed hai. Mutation proof: bina print CSS
  wali asthaayi pages root aur subfolder dono jagah fail huin.
  Ye naap hai, chhapa kagaz nahi — asal print UNTESTED hai.
- **Wave 36, rules warning count (Task 244): sankhya invent
  hone ka raasta band.** Asal producer raasta sahi nikla —
  240 seeded cases mein count hamesha input minus bache rules
  raha. Lekin helper contradictory warnings par galat sankhya
  bol sakta tha: do counted warning alag count dein, ya rules
  list hi na ho par count maujood ho. Ab sankhya tabhi boli
  jaati hai jab saare counted warning ek hi count par sahmat
  hon, warna number invent nahi hota. Real phone UNTESTED hai.
- **Wave 37, card bhasha kinare (Task 246): 2 asal bug mile
  aur fix hue.** (1) Rule card Hinglish mein English sandesh
  deta tha Hindi button aur `lang="hi"` ke saath — screen
  reader English ko Hindi awaaz mein padhta, aur ye signboard
  aur exporter dono se ulta tha. (2) Update banner ke button
  bhasha badalne par dobara bante the, focus wala node mar
  jaata tha aur focus udta tha; ab wahi node rehta hai, sirf
  text badalta hai. Real phone aur real screen reader
  UNTESTED hai.
- **Wave 37, door ghost (Task 247): 1 asal bug mila aur fix
  hua.** Rule openDoor kisi ghayab darwaze ki ghost id
  `openedDoors` mein daal deta tha; Wave 36 ka prune sirf
  index rebuild par chalta tha, isliye bina entity-change ke
  ghost kabhi saaf nahi hota tha — simHash control run se
  alag, aur wahi id ka darwaza baad mein judne par bina chaabi
  khula resurrect. Ab openDoor sirf asal door entity kholta
  hai aur har tick ghost prune hota hai; hash pins barkarar
  hain. Real phone UNTESTED hai.
- **Wave 37, print guard CSS kinare (Task 248): purana guard
  dhokha khata tha.** Media query leak (dark-mode rang print
  par), hex ke alawa rang ke roop, CSS variables, cascade aur
  `!important`, nested rules, `@import` ke jaal, inline style
  ke roop, background family aur `color-scheme` — ye sab
  purane guard se nikal jaate the. Ab asal CSS parser/cascade
  naapta hai aur jo rang naap nahi sakta woh fail-closed hai.
  Asal page par bhi leak mila aur fix hua: checked checkbox
  ka tick background-graphics band hone par gayab hota tha,
  disabled button print mein halka grey chhapta tha,
  `color-scheme: light` teen jagah gayab tha. Mutation proof
  synthetic tests mein hai, par asal print UNTESTED hai.
- **Wave 37, rules warning Hindi (Task 249): copy bug nahi
  mila, aur ye bhi sach likha hai.** Ekvachan/bahuvachan, ank
  sangati, badi sankhya, shunya par notice gayab, placeholder
  leak — sab sahi nikla, copy nahi badli gayi, sirf test mein
  pin hua taaki aage ki copy-badlaav chup-chaap na tode.
  Real phone UNTESTED hai.
- **Wave 37, docs stale sweep (Task 250): stale daave phir
  mile, 8 fix hue.** PERF-GATE aur LOAD-TIME-BUDGET ke size
  daave purane naap par the, README ka export number purana
  tha, purane wave docs ki seemaayein supersede ho chuki thin
  par note nahi tha. Guard bhi sakht hua: comma-form
  test-count, bare-ledger form aur duplicate size daava ab
  pakda jaata hai. Sach ye bhi hai ki shell total Wave 36 ant
  ke 861.5 KiB se badh kar 864.6 KiB hua — cap nahi badhaya
  gaya, par jagah par dabav khula flag hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 36–37 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print guard aur card/door fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size | **Khula flag, total badh raha hai** | Wave 36 ant total 861.5 KiB (headroom 58.5 KiB, export pin 100 se 102 KiB jaan-boojh kar), Wave 37 ant total 864.6 KiB; cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 36–37 ke
   saare 10 tasks pilot gate ko serve karte hain (khula card
   bhasha, door stacked, print guard auto-discovery, rules
   warning count, retrospective, card bhasha kinare, door
   ghost, print guard CSS, rules warning Hindi, docs stale
   sweep). Scope expansion ek bhi nahi: 104/106/107 deferred hi
   rahe, naya genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne size daave disk-naap se current kiye aur
   supersede note jode, warning count mein sankhya invent band
   hua; koi fake rating, fake user ya earning vaada nahi.
   Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", card fix ke saath "real
   screen-reader UNTESTED", door fix ke saath "real phone
   UNTESTED" — har jagah saaf likha hai. Jahan bug nahi mila
   (rules warning Hindi) wahan bhi waisa hi likha, fix invent
   nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   export pin 100 se 102 KiB jaan-boojh kar aur likh kar hua,
   total ka 864.6 KiB tak badhna khule flag ke roop mein likha
   gaya, aaram ke liye hadd nahi badhi.

Ek sach ye bhi hai: ledger mein Waves 36–37 ke liye Captain650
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
Waves 36–37 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Card bhasha fix, door fix,
  print guard, warning pin, docs sweep — inmein se kuch bhi
  kisi criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 36–37 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 36–37 mein bhi nahi hata. Card bhasha, door
  stacked/ghost, warning count/Hindi copy — sab
  Node/simulation evidence hain; phone par FPS, validate samay,
  paint feel, asal ungliyon ka pinch/pan bartav, asal heap —
  kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Khule card ka re-render,
  rule card ka sahi `lang` aur update banner ka focus bachna
  code/test level par hai; asal screen reader ke saath editor
  aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard auto-discovery aur
  CSS parser/cascade naap taiyaar hain, phone checklist print
  page, print-qr page, score sheet, din checklist, pilot
  invite aur poster print-ready/sim-naape hain, lekin asal
  printer par A4/A5, B&W, Hindi font, margin, tick-box aur
  ek-page fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: khule card aur update
  banner ka bhasha-badlaav asal creator/screen reader ke
  saamne; door stacked/ghost vyavhaar asal phone par; print
  guard ke naape pages ka asal B&W print; warning count/Hindi
  copy asal creator ke saamne; docs sweep ke current size
  daave asal phone ki gati ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-GUARD-CSS-WAVE37.md`)
   usi jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: card bhasha, door ghost aur
   print CSS mein har parat par naya kinara/chhed mila —
   "ek baar fix ho gaya" ko kabhi "ab bug nahi" mat maano.
   Shell size flag (total 864.6 KiB) bhi isi list mein rahega;
   gate/cap badhane ke bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
247/100,000 PASS (Waves 1–37, 3 DEFERRED not counted).**
