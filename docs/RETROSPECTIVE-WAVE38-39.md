# Kheluma — Wave 38–39 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 257/100,000 PASS
(Waves 38–39: 247 → 257, Tasks 251–260, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE36-37.md` (247 par band hua tha);
ye retrospective usi 247 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 38–39 rows se, aur
coordinator ke merge record se:

- Kul task rows: **260** (Tasks 1–260)
- **PASS: 257** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 38–39 mein naye PASS: 5 + 5 = **10**
  (247 + 10 = 257 — board number sahi hai)
- Wave 38 ant par 252, tests ka count **2154**; Wave 39 ant par
  257, tests ka count **2212**. Shuruaat (Wave 37 ant) par 247
  aur tests ka count **2092** tha. Test badhna saboot hai ki
  code par jaanch badhi — ye users, quality-on-phone, ya demand
  ka saboot bilkul nahi hai.
- Shell size: Wave 38 ant par initial 613.7 KiB, total 867.2 KiB,
  headroom 52.8 KiB, cap nahi badhaya gaya, demo export 99.8 KiB
  sabse bada template 101.9 KiB; Wave 39 re-naap par initial
  615.2 KiB, total 868.7 KiB, headroom 51.3 KiB, cap unchanged.
  Total phir badha hai — jagah par dabav khula flag hai, band
  nahi.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 38 | Door resurrect/card lang attribute/print cascade/Hindi ank copy/retrospective | 251–255 | 5 | Door resurrect kinare aur fix (`test/door-resurrect-wave38.test.mjs` 18 tests; 1 asal bug fix — openDoor pehle se ghusa stale opened id saaf nahi karta tha, darwaza hata + dangling rule fire + wahi id re-add par bina chaabi khula resurrect hota tha, closeDoor pehle se saaf karta tha; hash pins barkarar; `docs/DOOR-RESURRECT-WAVE38.md`; real phone UNTESTED), card lang attribute jaanch aur fix (`test/card-lang-attribute-wave38.test.mjs` 10 tests; 5 asal bug fix — tour `lang="hinglish"` invalid BCP-47 tha ab `hi-Latn`, signboard user text script se lang leta hai, rule showText ek-tarfa text par asal field ka lang, pilot-backup html lang sthir hi, static pages + exporter English descriptor `lang="en"`; `docs/CARD-LANG-ATTRIBUTE-WAVE38.md`; real screen-reader UNTESTED), print cascade kinare aur fix (`test/print-cascade-wave38.test.mjs` 9 tests + guard core `test/print-guard-core.mjs`; shart-wala print override shield nahi raha, @layer/CSS var/na-lagne wali stylesheet/adrshya rang/:focus chhed band, mutation proof, asal page leak fix — focus outline print mein #555, screen roop nahi badla; `docs/PRINT-CASCADE-WAVE38.md`; asal print UNTESTED), Hindi ank copy jaanch aur fix (`test/hindi-ank-copy-wave38.test.mjs` 12 tests; asal copy bug fix — rule vaakya count=1 par bahuvachan aur addLife 2+ par ekvachan bolta tha, teeno bhasha countForm; ank hamesha Latin pin, Devanagari ank kahin nahi; `docs/HINDI-ANK-COPY-WAVE38.md`; real phone UNTESTED), Wave 36–37 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 247 → 252. |
| 39 | Door id reuse/lang attribute sab pages/print layer/count form/docs sweep | 256–260 | 5 | Door id reuse kinare aur fix (`test/door-id-reuse-wave39.test.mjs` 16 tests; 1 asal bug fix — import/share se aayi huge id `door-1e+21`, 2^53, 128-char par nextEntityId infinite loop, editor atak jata tha; BigInt + cap fallback, hash pins barkarar; `docs/DOOR-ID-REUSE-WAVE39.md`; real phone UNTESTED), lang attribute sab pages aur fix (`test/lang-attribute-pages-wave39.test.mjs` 10 tests, 13 pages recursive auto-discover + export HTML teeno bhasha; 6 jagah asal bug fix — print-qr/pilot-invite/poster Hinglish `lang="hi-Latn"`, verify/pilot-pack/pilot-backup/sample-pack English `lang="en"`; `docs/LANG-ATTRIBUTE-PAGES-WAVE39.md`; real screen-reader UNTESTED), print layer kinare aur guard fix (`test/print-layer-wave39.test.mjs` 9 tests; 5 chhed synthetic saabit + band — escaped naam, galat layer naam, @import layer() grammar, shart wali ghoshna kram, galat media query; mutation proof, asal page leak koi nahi; `docs/PRINT-LAYER-WAVE39.md`; asal print UNTESTED), count form sab jagah aur fix (`test/count-form-wave39.test.mjs` 16 tests; 3 jagah asal copy bug fix — tutorial progress 1/3 पूरा हुआ, verify target/frame/entry, import 1 rule left out; teeno bhasha, ank Latin pin; `docs/COUNT-FORM-WAVE39.md`; real phone UNTESTED), docs stale sweep aur guard (7 stale fix — PERF/LOAD/README size re-naap, Wave 37 supersede notes; guard sakht 7 naye test — size attribution, per-module disk-naap, template/entity ginati; mutation proof; `docs/DOCS-STALE-SWEEP-WAVE39.md`; shell initial 615.2 KiB total 868.7 KiB cap unchanged). 252 → 257. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 37 mein door ghost fix hua par stale opened id ka
kinara bacha tha, Wave 38 mein woh band hua aur Wave 39 mein
door id reuse par editor atakne wala bug mila; Wave 36–37 mein
khula card bhasha badalne par re-render hua par `lang` attribute
jaancha hi nahi tha, Wave 38 mein card par 5 aur Wave 39 mein
sab pages par 6 lang bug mile; print guard Wave 37 mein CSS
parser/cascade bana, Wave 38 mein shart-wale override ka chhed
band hua aur Wave 39 mein @layer ke 5 chhed band hue; warning
count ki Hindi copy Wave 37 mein pin hui, Wave 38 mein rule
vaakya ka ekvachan/bahuvachan aur Wave 39 mein poore repo ka
count form sahi hua. Koi naya genre, nayi mechanic, account,
hosting ya subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 38, door resurrect (Task 251): 1 asal bug mila aur fix
  hua.** Wave 37 ke baad openDoor naya ghost nahi banata tha,
  par pehle se ghusa stale opened id saaf nahi karta tha:
  khula darwaza hata, tick se pehle dangling openDoor rule
  fire hua, wahi id ka darwaza re-add hua — bina chaabi khula
  resurrect, player seedha paar. closeDoor yahi stale id pehle
  se saaf karta tha; wahi asamanata bug thi. Hash pins barkarar
  rahe. Real phone UNTESTED hai.
- **Wave 38, card lang attribute (Task 252): 5 asal bug mile
  aur fix hue.** (1) Tour card `lang="hinglish"` bolta tha —
  koi valid BCP-47 tag nahi, screen reader upar wale html lang
  par gir jaata tha; ab Hinglish par `lang="hi-Latn"`. (2)
  Signboard par user ka likha text UI bhasha ka lang leta tha —
  Hindi UI mein Roman board Devanagari awaaz mein, English UI
  mein Devanagari board English awaaz mein padha jaata; ab
  script gin kar lang chuna jaata hai. (3) Rule showText
  ek-tarfa text par galat field ka lang lagata tha. (4)
  Pilot-backup ka html lang sthir hi tha. (5) Static pages aur
  exporter ka English descriptor bina `lang="en"` ke tha. Real
  phone aur real screen reader UNTESTED hai.
- **Wave 38, print cascade (Task 253): purana guard shart-wale
  override ko shield maan leta tha.** `@media print and
  (prefers-color-scheme: dark)` ya `(max-width: 700px)` ke
  andar ka kaala override guard ko jeet-ta dikhta tha; light
  print ya chaudi A4 par woh lagta hi nahi aur screen ka safed
  chhapta. Ab har declaration ke saath certainty hai — buri
  declaration tabhi bachti hai jab pakki achhi declaration use
  cascade mein haraye; @layer, CSS var, na-lagne wali
  stylesheet, adrshya rang aur :focus ke chhed bhi band hue,
  mutation proof ke saath. Asal page leak bhi fix hua: focus
  outline print mein #555, screen roop nahi badla. Ye naap hai,
  chhapa kagaz nahi — asal print UNTESTED hai.
- **Wave 38, Hindi ank copy (Task 254): asal copy bug mila aur
  fix hua.** Rule vaakya count=1 par bahuvachan bolta tha —
  `अगर कुल 1 दुश्मन दबे हों`, `1 अंक मिलें`, `add 1 lives`,
  `below 1 seconds` — aur addLife 2+ par ekvachan reh jaata
  tha, `2 जान मिले`. Ab teeno bhasha mein countForm sankhya
  ke hisaab se shabd badalta hai; count>1 ke purane pin hue
  vaakya nahi badle. Ank hamesha Latin pin hai, Devanagari ank
  kahin nahi. Real phone UNTESTED hai.
- **Wave 39, door id reuse (Task 256): 1 asal bug mila aur fix
  hua.** Import/share se aayi huge id — `door-1e+21`,
  `door-9007199254740991`, 128-char lambi id — schema mein
  valid hai, par editor ka nextEntityId suffix ko Number() se
  padhta tha: itni badi sankhya par `n += 1` float mein badalta
  hi nahi tha, candidate hamesha taken rehta tha aur naya
  darwaza rakhte hi editor infinite loop mein atak jata tha.
  Ab suffix sirf shudh ank ho tabhi BigInt mein gina jaata hai
  aur candidate cap se lamba ho to sabse chhota khaali number
  milta hai; hash pins barkarar hain. Real phone UNTESTED hai.
- **Wave 39, lang attribute sab pages (Task 257): 6 jagah asal
  bug mile aur fix hue.** Card ka lang Wave 38 mein bandha tha,
  par sab pages jaanche hi nahi the: print-qr ke Hinglish
  controls, pilot-invite/poster ke kicker aur toolbar
  `lang="hi"` ke neeche the — Roman Hinglish Devanagari awaaz
  mein padha jaata; verify, pilot-pack, pilot-backup aur
  sample-pack ke English hisse bina `lang="en"` ke Hindi awaaz
  mein jaate the. Ab 13 pages recursive auto-discover hokar
  guard mein hain aur export HTML teeno bhasha mein jaancha
  hai. Real phone aur real screen reader UNTESTED hai.
- **Wave 39, print layer (Task 258): 5 chhed synthetic saabit
  hue aur band hue.** Escaped layer/at-rule naam (`\61` asal
  mein `a` hi hai), galat layer naam jise browser phenk deta
  hai par purana guard phantom layer bana leta tha, @import
  layer() grammar, shart wali ghoshna kram, galat media query
  — ye sab purane guard se nikal jaate the aur andar ka kaala
  shield ban jaata tha jabki kagaz par safed jeet-ta. Mutation
  proof synthetic tests mein hai; asal page leak koi nahi mila,
  aur ye bhi sach likha hai — fix invent nahi kiya gaya. Asal
  print UNTESTED hai.
- **Wave 39, count form sab jagah (Task 259): 3 jagah asal copy
  bug mile aur fix hue.** Tutorial progress `1/3 पूरे हुए`
  bahuvachan bolta tha, ab `1/3 पूरा हुआ`; verify page
  `all 1 tap targets`, `only 1 frames measured`, `holds all 1
  shell entries` bolta tha, ab ekvachan; import warning count
  jaante hue bhi `1 rule(s) left out` placeholder bolta tha,
  ab `1 rule left out` / `5 rules left out`. Teeno bhasha,
  ank Latin pin. Real phone UNTESTED hai.
- **Wave 39, docs stale sweep (Task 260): stale daave phir
  mile, 7 fix hue.** PERF-GATE aur LOAD-TIME-BUDGET ke size
  daave purane naap par the, README ka export attribution
  purana tha, Wave 37 ke teen docs ki seemaayein supersede ho
  chuki thin par note nahi tha. Guard bhi sakht hua: size
  attribution, per-module disk-naap, template/entity ginati
  ab bandhi hai, mutation proof ke saath. Sach ye bhi hai ki
  shell total Wave 38 ant ke 867.2 KiB se badh kar 868.7 KiB
  hua — cap nahi badhaya gaya, par jagah par dabav khula flag
  hai, band nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 38–39 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print guard aur door/lang/count fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size | **Khula flag, total badh raha hai** | Wave 38 ant total 867.2 KiB (headroom 52.8 KiB), Wave 39 re-naap total 868.7 KiB (headroom 51.3 KiB); cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 38–39 ke
   saare 10 tasks pilot gate ko serve karte hain (door
   resurrect, card lang attribute, print cascade, Hindi ank
   copy, retrospective, door id reuse, lang attribute sab
   pages, print layer, count form, docs stale sweep). Scope
   expansion ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne size daave disk-naap se current kiye aur
   supersede note jode, count form mein sankhya ke saath shabd
   bhi sach hua; koi fake rating, fake user ya earning vaada
   nahi. Descriptor wahi hai: "Kheluma: make 2D games in your
   browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", lang fix ke saath "real
   screen-reader UNTESTED", door/count fix ke saath "real phone
   UNTESTED" — har jagah saaf likha hai. Jahan asal page leak
   nahi mila (print layer) wahan bhi waisa hi likha, fix invent
   nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   total ka 868.7 KiB tak badhna khule flag ke roop mein likha
   gaya, aaram ke liye hadd nahi badhi.

Ek sach ye bhi hai: ledger mein Waves 38–39 ke liye Captain650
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
Waves 38–39 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Door fix, lang fix, print
  guard, count copy, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 38–39 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 38–39 mein bhi nahi hata. Door
  resurrect/id-reuse, ank/count copy — sab Node/simulation
  evidence hain; phone par FPS, validate samay, paint feel,
  asal ungliyon ka pinch/pan bartav, asal heap — kuch measured
  nahi.
- **Asal screen reader UNTESTED hai.** Card aur sab pages ka
  sahi `lang` (`hi-Latn`/`hi`/`en`) code/test level par hai;
  asal screen reader (TalkBack/VoiceOver/NVDA) ke saath editor,
  pages aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard cascade certainty
  aur @layer naap taiyaar hain, phone checklist print page,
  print-qr page, score sheet, din checklist, pilot invite aur
  poster print-ready/sim-naape hain, lekin asal printer par
  A4/A5, B&W, Hindi font, margin, tick-box aur ek-page fit —
  kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: door resurrect/id-reuse
  vyavhaar asal phone par; card/pages ka `lang` asal creator
  aur asal screen reader ke saamne; print guard ke naape pages
  ka asal B&W print; ank/count copy asal creator ke saamne;
  docs sweep ke current size daave asal phone ki gati ka saboot
  nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-LAYER-WAVE39.md`) usi
   jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: door, lang aur print CSS mein
   har parat par naya kinara/chhed mila — "ek baar fix ho gaya"
   ko kabhi "ab bug nahi" mat maano. Shell size flag (total
   868.7 KiB) bhi isi list mein rahega; gate/cap badhane ke
   bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
257/100,000 PASS (Waves 1–39, 3 DEFERRED not counted).**
