# Kheluma — Wave 48–49 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 307/100,000 PASS
(Waves 48–49: 297 → 307, Tasks 301–310, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE46-47.md` (297 par band hua tha);
ye retrospective usi 297 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 48–49 rows se, aur
coordinator ke merge record se:

- Kul task rows: **310** (Tasks 1–310)
- **PASS: 307** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 48–49 mein naye PASS: 5 + 5 = **10**
  (297 + 10 = 307 — board number sahi hai)
- Wave 48 ant par 302, tests ka count **2690**; Wave 49 ant par
  307, tests ka count **2735**. Shuruaat (Wave 47 ant) par 297
  aur tests ka count **2642** tha. Gin-ti bhi milti hai:
  Wave 48 ke naye test 7 + 10 + 8 + 11 + 12 = 48
  (2642 + 48 = 2690) aur Wave 49 ke 10 + 11 + 8 + 8 + 8 = 45
  (2690 + 45 = 2735). Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.
- Commits: Wave 48 ka merge commit `4f25056`, Wave 49 ka
  `2f07cda`.
- Shell size: Wave 47 ant par total 864.2 KiB aur headroom
  55.8 KiB tha. Wave 48 mein total 869.9 KiB, initial
  617.1 KiB, headroom 50.1 KiB hua; Wave 49 mein total
  868.2 KiB, initial 614.9 KiB, headroom 51.8 KiB. Shell
  headroom cap 920 KiB dono waves mein unchanged raha — cap
  nahi badhaya gaya, par sach ye bhi hai ki headroom Wave 47
  ke 55.8 KiB se kam hua hai, wapas utna nahi aaya. Load gzip
  budget Wave 48 mein drift par 214 → 212 KiB re-tighten bhi
  hua; Wave 49 mein load raw 594,792 B, gzip 179,552 B naapa
  gaya.
- Export pin is baar nahi badha, aur ye pichhli waves se alag
  sach hai: pin 106 KiB dono waves mein wahi raha. Wave 48
  mein export DCE shrink se largest 105.9 KiB (pin se 55 B
  neeche, 160 KiB gate se ~54 KiB neeche) aur demo 103.9 KiB
  raha; Wave 49 mein DCE slimRules se demo 100.0 KiB aur
  largest 102.1 KiB (pin se 4,040 B neeche, 160 KiB gate se
  ~58 KiB neeche). Pin badhane ke bajaye export chhota kiya
  gaya — par shell headroom ka kam hona bhi waisa hi sach
  hai, ek chhupaya nahi gaya.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 48 | Export signboard warning/share paste saaf/sim coord seema/print namespace/retrospective | 301–305 | 5 | Export signboard warning aur fix (`test/export-signboard-warning-wave48.test.mjs` 7 tests; export warnings return hote the par app phenk deta tha — JSON par status hi nahi, HTML par sirf size; ab sthir export-notice aria-live teeno bhasha, kata/saaf/drop alag, seema boli jaati hai sankhya invent nahi, export file ke andar warning text nahi; `docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md`; real phone/screen-reader UNTESTED), share paste saaf aur fix (`test/share-paste-saaf-wave48.test.mjs` 10 tests; chat vaakya/wrapper/zero-width/URL-encoded/fullwidth mein chipka sahi link khulta hai, har roop CRC+schema jaanch se hi khulta hai, kata/badla/caps-ulta link kabhi nahi khulta, do link par Hindi wajah; `docs/SHARE-PASTE-SAAF-WAVE48.md`; real phone UNTESTED), sim coord seema aur fix (`test/sim-coord-seema-wave48.test.mjs` 8 tests; velocity/entity w-h/invuln/lives/timer/score/enemy/platform/camera/theme kharab maan hang/god-mode/amar/jhoothi jeet dete the — sab seema/default par, 180-tick hash 32c708e1 pehle/baad wahi, door hash pins barkarar; `docs/SIM-COORD-SEEMA-WAVE48.md`; real phone UNTESTED), print namespace aur guard fix (`test/print-namespace-wave48.test.mjs` 11 tests; mglyph/foreign end tag/template-noscript seema/integration ignore token/style nested/svg-math color/meta namespace chhed synthetic saabit karke band, mutation proof asal poster.html, asal page leak koi nahi screen roop untouched; `docs/PRINT-NAMESPACE-WAVE48.md`; asal print UNTESTED), Wave 46–47 retrospective (`docs/RETROSPECTIVE-WAVE46-47.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 297 → 302. |
| 49 | Export notice async/share paste aur roop/sim seema boolean-container/print namespace cross-nested/docs sweep | 306–310 | 5 | Export notice async bug fix (`test/export-notice-more.test.mjs` 10 tests; asal boot() fake-DOM mein notice har export raaste par, bhasha badalne par nayi boli+lang ke saath phir bane, doosra saaf/fail export purani warning saaf kare, bina warning notice khaali, duplicate aria-live ghoshna nahi; `docs/EXPORT-NOTICE-WAVE49.md`; real phone/screen-reader UNTESTED), share paste aur roop CRC (`test/share-paste-more.test.mjs` 11 tests; emoji/separator se tute tukde judkar khulte hain, har roop CRC+schema jaanch se hi khulta hai, kata/badla link kabhi nahi khulta; `docs/SHARE-PASTE-WAVE49.md`; real phone UNTESTED), sim seema boolean/container/platform/rules (`test/sim-seema-more.test.mjs` 8 tests; kharab boolean dead/won/onGround/hazardGrace/alive, container state, platform active kharab import, rules huge array/context/addScore-addLife seema par hang/god-mode/jhoothi jeet band, normal hash pin barkarar; `docs/SIM-SEEMA-WAVE49.md`; real phone UNTESTED), print namespace cross-nested (`test/print-namespace-more.test.mjs` 8 tests; foreign tatva ke andar svg/math parent ka namespace leta hai — cross-nested chhed synthetic saabit karke band, mutation proof, asal page leak koi nahi; `docs/PRINT-NAMESPACE-WAVE49.md`; asal print UNTESTED), docs stale sweep (`test/docs-stale-sweep-wave49.test.mjs` 8 tests; Wave 47/48 supersede notes, strings board + CSV last row + PERF kul lazy + headroom hisaab + deferred set guard bandhe, mutation proof; `docs/DOCS-STALE-SWEEP-WAVE49.md`; total 868.2 KiB headroom 51.8 KiB cap unchanged, export pin 106 KiB nahi badhaya). 302 → 307. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 47 mein signboard warning import/share/editor tak
pahunchi par export par chup thi, Wave 48 mein export notice
aaya aur Wave 49 mein usi notice ke async kinare (der wala
export naye game ko kuchalta tha) band hue; share paste Wave 48
mein vaakya/wrapper/fullwidth roop khulne lage aur Wave 49 mein
emoji/separator se tute tukde bhi judne lage, par CRC jaanch
dono baar barkarar rahi; sim seema Wave 48 mein
velocity/lives/camera tak gayi aur Wave 49 mein kharab
boolean/container/rules tak; print namespace Wave 48 mein
mglyph/foreign end tag aur Wave 49 mein cross-nested svg/math
band hue. Koi naya genre, nayi mechanic, account, hosting ya
subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 48, export signboard warning (Task 301): export
  warnings app phenk deta tha, fix hua.** Purana stored board
  export file mein 280 par kata jaata tha, warnings return bhi
  hote the, par JSON export par koi status hi nahi tha aur
  HTML par sirf size report dikhta tha — kata chup-chaap.
  Ab sthir `export-notice` aria-live par teeno bhasha mein
  kata/saaf/drop alag notice jaata hai, seema boli jaati hai
  par kitna kata ye sankhya invent nahi hoti, aur export file
  ke andar warning text nahi jaata. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 48, share paste saaf (Task 302): chipka sahi link
  khulta nahi tha.** Chat vaakya, wrapper, zero-width nishan,
  URL-encoded aur fullwidth roop mein aaya poora sahi link
  invalid/edit kholta tha. Ab safai ke baad khulta hai, par
  har roop CRC+schema jaanch se hi khulta hai aur
  kata/badla/caps-ulta link kabhi nahi khulta; do link ek
  saath hon to andaza nahi, Hindi wajah milti hai. Real
  phone UNTESTED hai — asal WhatsApp/Telegram mein paste par
  address bar kya karta hai, ye bhi UNTESTED hai.
- **Wave 48, sim coord seema (Task 303): kharab velocity hang
  aur god-mode deti thi.** `vy=-1e308` par tile-loop float par
  aage hi nahi badhta tha (hang, timeout se saabit),
  `invuln=NaN` par hamesha god-mode, `lives=NaN` par amar,
  entity `w=1e9` par freeze. Ab velocity/entity w-h/invuln/
  lives/timer/score/enemy/platform/camera/theme sab
  seema/default par girte hain, aur 180-tick hash `32c708e1`
  pehle/baad wahi hai — normal khel byte-identical hai. Real
  phone UNTESTED hai.
- **Wave 48, print namespace (Task 304): mglyph aur foreign
  end tag ke chhed synthetic saabit hue aur band hue.**
  Mglyph/malignmark MathML tatva hain, HTML nahi; foreign end
  tag integration ke peeche bhi band karta hai;
  template-noscript seema, integration ignore token, style
  nested, svg-math color aur meta namespace ke chhed bhi
  band hue. Mutation proof asal poster.html par hua; asal
  page leak koi nahi mila, screen roop untouched raha, fix
  invent nahi kiya gaya. Ye naap hai, chhapa kagaz nahi —
  asal print UNTESTED hai.
- **Wave 49, export notice async (Task 306): der wala HTML
  export naye state ko kuchalta tha.** HTML export async hai;
  fetch ruke rehne ke beech naya game adopt ho jaaye to
  completion par purane game ki kata warning naye game ki
  screen par wapas aa jaati thi, aur der wala fail bani hui
  JSON file ki warning mita deta tha — file mein kata board,
  warning gayab, jhooth. Saath mein JSON export mein
  try/catch hi nahi tha, download throw par purana notice
  atka rehta tha. Ab `exportSeq` token se notice aakhiri
  click ka sach hai, aakhiri completion ka nahi; download
  phir bhi milta hai. Real phone aur real screen reader
  UNTESTED hai.
- **Wave 49, share paste aur roop (Task 307): emoji/separator
  se tute tukde ab judkar khulte hain.** 95 roop jaanche gaye,
  28 pehle sahi link hote hue bhi nahi khulte the, unmein se
  27 ab khulte hain; bacha ek (`_` en-dash ban jaaye) jaankari
  gayi maankar nahi khulta — andaza nahi lagaya jaata. Har
  roop CRC+schema jaanch se hi khulta hai, kata/badla link
  kabhi nahi khulta. Real phone UNTESTED hai.
- **Wave 49, sim seema (Task 308): kharab boolean jhoothi
  jeet aur amar deta tha.** `won=1` jhoothi jeet, hazardGrace
  kharab par amar (god-mode), `dead='false'` tick freeze,
  kharab container state har tick TypeError, platform
  `active='false'` schema-pass hokar bhi chalta tha aur
  validator jhootha PASS de sakta tha, rules huge array hang
  karta tha. Ab sirf asal `true` sach hai, container seema
  par hai, aur normal hash pin barkarar hai. Real phone
  UNTESTED hai.
- **Wave 49, print namespace cross-nested (Task 309): foreign
  tatva ke andar svg/math parent ka namespace leta hai.**
  `svg>math` SVG tatva hai, `math>svg` MathML tatva hai —
  purana guard token dekh kar apna namespace de deta tha,
  isliye nakli shield PASS ho jaata tha aur safed style leak
  dikhta hi nahi tha. Cross-nested chhed synthetic saabit
  karke band hua, mutation proof hua; asal page leak koi
  nahi mila, fix invent nahi kiya gaya. Asal print UNTESTED
  hai.
- **Wave 49, docs stale sweep (Task 310): stale daave phir
  mile, fix hue.** Wave 47/48 ke 6 docs supersede ho chuke
  the par note nahi tha (export warning seema, share paste
  pin, sim seema, print namespace model, do integration
  haalat). Guard bhi sakht hua: strings board line, CSV last
  row, PERF kul lazy ginati, headroom hisaab aur deferred
  set ab constants se bandhe hain, mutation proof ke saath.
  Sach ye bhi hai ki shell total Wave 47 ke 864.2 KiB se
  868.2 KiB hua (headroom 55.8 → 51.8 KiB, cap unchanged),
  par export pin 106 KiB nahi badhaya gaya aur largest
  105.9 → 102.1 KiB ghata — dono sach ek saath likhe hain,
  ek chhupaya nahi gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 48–49 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Export notice, share paste aur print guard taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size / export pin | **Khula flag, cap unchanged, pin nahi badha** | Shell total 864.2 → 868.2 KiB, headroom 55.8 → 51.8 KiB, cap 920 KiB unchanged; export pin 106 KiB dono waves mein wahi, largest 105.9 → 102.1 KiB DCE shrink/slimRules se, 160 KiB gate se ~58 KiB neeche. Shell headroom ka kam hona khula flag hai, band nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 48–49 ke
   saare 10 tasks pilot gate ko serve karte hain (export
   signboard warning, share paste saaf, sim coord seema,
   print namespace, retrospective, export notice async,
   share paste aur roop, sim seema, print namespace
   cross-nested, docs stale sweep). Scope expansion
   ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne supersede note sach kiye, export notice
   mein sankhya invent nahi hoti, share paste mein jaankari
   gayi ho to link nahi khulta, shell headroom ka kam hona
   aur export pin ka na badhna dono khule likhe gaye; koi
   fake rating, fake user ya earning vaada nahi. Descriptor
   wahi hai: "Kheluma: make 2D games in your browser";
   play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", export notice/share fix ke saath
   "real screen-reader UNTESTED", sim seema ke saath "real
   phone UNTESTED" — har jagah saaf likha hai. Jahan asal
   page leak nahi mila (print namespace/cross-nested) wahan
   bhi waisa hi likha, fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap 920 KiB wahi
   raha aur export pin 106 KiB bhi wahi raha; export DCE
   shrink/slimRules se chhota hua. Shell headroom kam hua to
   woh bhi naap ke saath khula likha hai — chupke se nahi.

Ek sach ye bhi hai: ledger mein Waves 48–49 ke liye Captain650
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
Waves 48–49 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Export notice, share
  paste, print guard, sim seema, docs sweep — inmein se kuch
  bhi kisi criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 48–49 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 48–49 mein bhi nahi hata. Export notice,
  share paste, sim seema — sab Node/simulation evidence
  hain; phone par FPS, validate samay, paint feel, asal
  ungliyon ka pinch/pan bartav, asal heap — kuch measured
  nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label,
  select aur export notice ka sahi `lang`
  (`hi-Latn`/`hi`/`en`) code/test level par hai; asal screen
  reader (TalkBack/VoiceOver/NVDA) ke saath editor, pages,
  share landing aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard namespace/
  cross-nested naap taiyaar hain, phone checklist print page,
  print-qr page, score sheet, din checklist, pilot invite aur
  poster print-ready/sim-naape hain, lekin asal printer par
  A4/A5, B&W, Hindi font, margin, tick-box aur ek-page fit —
  kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy aur share link copy-paste asal phone browser/chat app
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: export notice ki
  screen-reader ghoshna asal device par; share link ka chat
  app se paste par address bar mein kya hota hai; emoji/
  separator wale tukdo ka asal chat app mein bartav; print
  guard ke naape pages ka asal B&W print; sim seema asal
  creator ke kharab data ke saamne; docs sweep ke current
  size daave asal phone ki gati ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-NAMESPACE-WAVE49.md`)
   usi jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: export notice, share paste,
   print guard aur sim seema mein har parat par naya
   kinara/chhed mila — "ek baar fix ho gaya" ko kabhi "ab bug
   nahi" mat maano. Shell headroom flag (51.8 KiB) aur export
   pin (106 KiB, largest 102.1 KiB) bhi isi list mein
   rahenge; gate/cap badhane ke bajaye shrink/condense hoga,
   aur pin badhe to consciously, naap ke saath.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
307/100,000 PASS (Waves 1–49, 3 DEFERRED not counted).**
