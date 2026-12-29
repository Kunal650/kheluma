# Kheluma — Wave 46–47 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 297/100,000 PASS
(Waves 46–47: 287 → 297, Tasks 291–300, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE44-45.md` (287 par band hua tha);
ye retrospective usi 287 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 46–47 rows se, aur
coordinator ke merge record se:

- Kul task rows: **300** (Tasks 1–300)
- **PASS: 297** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 46–47 mein naye PASS: 5 + 5 = **10**
  (287 + 10 = 297 — board number sahi hai)
- Wave 46 ant par 292, tests ka count **2597**; Wave 47 ant par
  297, tests ka count **2642**. Shuruaat (Wave 45 ant) par 287
  aur tests ka count **2537** tha. Gin-ti bhi milti hai:
  Wave 46 ke naye test 8 + 14 + 10 + 16 + 12 = 60
  (2537 + 60 = 2597) aur Wave 47 ke 11 + 8 + 10 + 8 + 8 = 45
  (2597 + 45 = 2642). Test badhna saboot hai ki code par
  jaanch badhi — ye users, quality-on-phone, ya demand ka
  saboot bilkul nahi hai.
- Commits: Wave 46 ka merge commit `74e0acf`, Wave 47 ka
  `709b108`.
- Shell size: Wave 45 ant par total 870.0 KiB aur headroom
  theek 50.0 KiB kinare par tha. Wave 46 mein comment condense
  se headroom 56.4 KiB hua; Wave 47 mein comment condense
  (code lines identical) se total 864.2 KiB, initial 614.2 KiB,
  headroom 55.8 KiB. Shell headroom cap 920 KiB dono waves
  mein unchanged raha — cap nahi badhaya gaya, jagah comment
  condense se wapas aayi. Load gzip budget drift par
  216 → 214 KiB re-tighten bhi hua (measured 183,278 B).
- Export pin consciously badha, chupke se nahi: Wave 46 mein
  103 → 104 KiB (largest 103.6 KiB, 160 KiB gate se ~56 KiB
  neeche), Wave 47 mein 104 → 106 KiB (largest pahadi-rasta
  108,140 B = 105.6 KiB, 160 KiB gate se ~54 KiB neeche).
  Sach ye bhi hai ki comment condense export nahi ghataata,
  kyunki minify comments pehle hi hataata hai — isliye shell
  headroom wapas aane ke baad bhi export pin badha.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 46 | Signboard stored/play-mode load/print script escape/NaN seema/retrospective | 291–295 | 5 | Signboard stored aur fix (`test/signboard-stored-wave46.test.mjs` 8 tests; stored text 280 cap par rukta hi nahi tha — 1000 slice, aadha ZWJ/lone surrogate stored, non-string junk round-trip; `cleanSignboardText` 280 grapheme-safe + `STRING_CLEANED` warning; `docs/SIGNBOARD-STORED-WAVE46.md`; real phone UNTESTED), play-mode load aur fix (`test/play-mode-load-wave46.test.mjs` 14 tests; share-link khule app mein khulta hi nahi tha, load ke baad purana win-share/tutorial/share-card/banner/remix/input atka rehta tha, undo/redo play ke andar chupke se editor badalta tha, keyboard cursor kinare stale, bhasha par touch input atka; `docs/PLAY-MODE-LOAD-WAVE46.md`; real phone/screen-reader UNTESTED), print script escape aur guard fix (`test/print-script-escape-wave46.test.mjs` 10 tests; 7 chhed synthetic saabit karke band — CDATA style, noscript raw-text, foreign template/noscript, select ignore token, shadowroot/nested document, base href, presentation/CDO-CDC; mutation proof asal poster.html, asal page leak koi nahi; `docs/PRINT-SCRIPT-ESCAPE-WAVE46.md`; asal print UNTESTED), NaN seema aur fix (`test/nan-seema-wave46.test.mjs` 16 tests; sim dt=Infinity hang, renderer wTiles=1e9 hang, verify jhootha PASS, pilot NaN ghadi, tools contrast/board Infinity PASS, QR NaN width, validator/storage/draft/sfx seema — kharab seema default/cap par; `docs/NAN-SEEMA-WAVE46.md`; real phone UNTESTED), Wave 44–45 retrospective (`docs/RETROSPECTIVE-WAVE44-45.md`; gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 287 → 292. |
| 47 | Share landing/sim dt seema/print CDATA/signboard warning/docs sweep | 296–300 | 5 | Share landing aur fix (`test/share-landing-wave47.test.mjs` 11 tests; 3 asal bug fix — boot par kharab link ka message draw mita deta tha, copy-paste mein bigda sahi link khulta nahi tha, save-fail unsaved kaam share link se gum ho jaata tha; CRC jaanch barkarar, kata link kabhi nahi khulta; `docs/SHARE-LANDING-WAVE47.md`; real phone/screen-reader UNTESTED), sim dt seema aur fix (`test/sim-dt-seema-wave47.test.mjs` 8 tests; kharab coord/tileSize 1e308/Infinity/NaN tile-loop hang/freeze band, timer expiry float residual se 1 tick der fix, accumulator negative/NaN delta freeze band, normal hash pin barkarar; `docs/SIM-DT-SEEMA-WAVE47.md`; real phone UNTESTED), print CDATA aur guard fix (`test/print-cdata-wave47.test.mjs` 10 tests; namespace ab poore element stack se — template ke andar foreign CDATA asal, integration point par bogus comment, style breakout/nakli ant; chhed synthetic saabit karke band, mutation proof, asal page leak koi nahi; `docs/PRINT-CDATA-WAVE47.md`; asal print UNTESTED), signboard warning Hindi aur fix (`test/signboard-warning-wave47.test.mjs` 8 tests; kata/saaf/drop warning user tak pahunchti hi nahi thi — import/share khulna/share bhejna/editor; teeno bhasha imaandaar notice, gin-ti board ki, sankhya invent nahi, classification jhooth fix; `docs/SIGNBOARD-WARNING-WAVE47.md`; real phone/screen-reader UNTESTED), docs stale sweep aur guard (guard header ke stale number fix + header number constants se bandhe, Wave 44/45 ke 6 doc supersede note, SHARE table total label sach, LOAD/PERF cap + share lambai + gross math guard sakht, mutation proof; `docs/DOCS-STALE-SWEEP-WAVE47.md`; total 864.2 KiB headroom 55.8 KiB cap unchanged, export pin 104 → 106 KiB consciously). 292 → 297. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 45 mein signboard ke display/likhne wale clamp
grapheme-safe hue par stored text 280 cap par rukta hi nahi tha,
Wave 46 mein stored safai pakki hui aur Wave 47 mein wahi
kata/saaf/drop warning user tak teeno bhasha mein pahunchi;
Wave 45 mein play mode ka load screen se alag bolta mila,
Wave 46 mein share-link khule app mein khulta hi nahi tha aur
Wave 47 mein copy-paste mein bigda sahi link aur boot par gayab
kharab-link message band hue; print guard Wave 46 mein script
escape ke 7 chhed aur Wave 47 mein CDATA namespace ke kinare
band hue; NaN seema Wave 46 mein sim/renderer hang tak gayi aur
Wave 47 mein sim ke kharab coord/tileSize hang tak. Koi naya
genre, nayi mechanic, account, hosting ya subscription nahi
ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 46, signboard stored (Task 291): stored text 280 cap
  par rukta hi nahi tha, fix hua.** Import/share se aaya board
  text generic 1000-char slice par rukta tha — aadha ZWJ
  family, akela lone surrogate stored ho jaata tha, aur
  non-string junk (`props.text: 42`) round-trip karta tha. Ab
  `cleanSignboardText` se 280 grapheme-safe cap, kata to
  `TRUNCATED`, sirf saaf hua to `STRING_CLEANED` warning.
  Real phone UNTESTED hai.
- **Wave 46, play-mode load (Task 292): share-link khule app
  mein khulta hi nahi tha.** URL ka hash badal jaata tha par
  screen purana game khelta rehta tha — URL kuch aur bolta
  tha, screen kuch aur. Saath mein load ke baad purana
  win-share/tutorial/share-card/banner/remix/input atka
  rehta tha, undo/redo play ke andar chupke se editor badalta
  tha, keyboard cursor kinare stale tha aur bhasha badalne par
  touch input atka rehta tha. Ab boot aur `hashchange` ek hi
  `openShareLanding()` raasta lete hain. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 46, print script escape (Task 293): 7 chhed synthetic
  saabit hue aur band hue.** CDATA style, noscript raw-text,
  foreign template/noscript, select ignore token,
  shadowroot/nested document, base href,
  presentation/CDO-CDC. Mutation proof asal poster.html par
  hua; asal page leak koi nahi mila, fix invent nahi kiya
  gaya. Ye naap hai, chhapa kagaz nahi — asal print UNTESTED
  hai.
- **Wave 46, NaN seema (Task 294): kharab number hang aur
  jhootha PASS deta tha.** Sim `dt=Infinity` par infinite loop
  (hang), renderer `wTiles=1e9` par arabon circle ka draw loop
  (hang), verify anjaan/NaN status par overall PASS (jhootha),
  pilot ghadi `NaN:NaN:NaN`, tools contrast/board Infinity par
  PASS, QR `width="NaN"`. Ab kharab seema default/cap par
  girti hai, asal seema waisi hi rehti hai. Real phone
  UNTESTED hai.
- **Wave 47, share landing (Task 296): 3 asal bug mile aur fix
  hue.** (1) Boot par kharab link ka message aakhri draw mita
  deta tha — link kholne wale ko pata hi nahi chalta tha ki
  link kharab tha; ab `pendingStatus` se message bachta hai.
  (2) Copy-paste mein bigda sahi link (chipka punctuation,
  space, `%20`, `G=` case) khulta nahi tha; ab `cleanPayload`
  se saaf hokar khulta hai, par CRC jaanch barkarar hai aur
  kata link kabhi nahi khulta. (3) Save-fail par unsaved kaam
  share link khulne se gum ho jaata tha. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 47, sim dt seema (Task 297): kharab coord hang karta
  tha, timer 1 tick der se marta tha.** Coord `1e308` px mein
  Infinity ban kar tile-loop hang karta tha, `tileSize`
  kharab par player freeze, timer float residual se expiry
  1 tick der, accumulator negative/NaN delta se khel freeze.
  Ab tile coord/map dim seema bandhi hai, expiry EPS par
  exact hai, aur normal hash pin barkarar hai — normal khel
  byte-identical hai. Real phone UNTESTED hai.
- **Wave 47, print CDATA (Task 298): namespace ab poore
  element stack se tay hota hai.** Template ke andar foreign
  CDATA asal hai (uske andar ka `</template>` band nahi
  karta), integration point par CDATA bogus comment hai,
  style breakout/nakli ant band hue. Chhed synthetic saabit
  karke band hue, mutation proof hua; asal page leak koi nahi
  mila, fix invent nahi kiya gaya. Asal print UNTESTED hai.
- **Wave 47, signboard warning (Task 299): warning user tak
  pahunchti hi nahi thi.** Wave 46 ki stored safai ke
  kata/saaf/drop warning sirf andar ke English code the —
  import, share link khulna, share bhejna aur editor, chaaro
  jagah chup-chaap. Classification bhi jhooth bolti thi: sirf
  kinare ki jagah/control hate hon to bhi `TRUNCATED` aata
  tha. Ab teeno bhasha imaandaar notice jaata hai, gin-ti
  board ki hai, aur kitna kata ye sankhya invent nahi hoti.
  Real phone aur real screen reader UNTESTED hai.
- **Wave 47, docs stale sweep (Task 300): stale daave phir
  mile, fix hue.** Guard header mein stale 287/2488 number
  reh gaye the (constants aage badh chuke the), Wave 44/45 ke
  6 docs supersede ho chuke the par note nahi tha, SHARE
  table ka total label sach nahi tha. Guard bhi sakht hua:
  header ke saare number constants se bandhe, LOAD/PERF cap,
  share lambai aur gross math guard mutation proof ke saath.
  Sach ye bhi hai ki shell total Wave 45 ke 870.0 KiB se
  comment condense karke 864.2 KiB hua (headroom 55.8 KiB,
  cap unchanged), par export pin 103 → 104 → 106 KiB
  consciously badha — dono sach ek saath likhe hain, ek
  chhupaya nahi gaya.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 46–47 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Share landing, signboard warning aur print guard taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size / export pin | **Khula flag, cap unchanged, pin consciously badha** | Shell total 870.0 → 864.2 KiB comment condense se, headroom 50.0 → 55.8 KiB, cap 920 KiB unchanged; export pin 103 → 104 → 106 KiB consciously (largest 105.6 KiB, 160 KiB gate se ~54 KiB neeche). Condense export nahi ghataata kyunki minify comments pehle hi hataata hai — export badhna khula flag hai, band nahi. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 46–47 ke
   saare 10 tasks pilot gate ko serve karte hain (signboard
   stored, play-mode load, print script escape, NaN seema,
   retrospective, share landing, sim dt seema, print CDATA,
   signboard warning, docs stale sweep). Scope expansion
   ek bhi nahi: 104/106/107 deferred hi rahe, naya
   genre/account/hosting/subscription nahi aaya.
2. **Claims sach rahe.** Retrospective mein gate 0/10 sach,
   docs sweep ne stale header number aur supersede note sach
   kiye, signboard notice mein sankhya invent nahi hoti,
   export pin ka badhna aur shell headroom ka wapas aana dono
   khule likhe gaye; koi fake rating, fake user ya earning
   vaada nahi. Descriptor wahi hai: "Kheluma: make 2D games in
   your browser"; play-and-earn positioning kahin nahi.
3. **Pricing unchanged.** ₹199–499 packs / ₹999 bundle plan hi
   hain, kuch sale par nahi gaya, koi payment path nahi khula.
4. **"Taiyaar" ko "ho gaya" nahi likha.** Print guard ke saath
   "asal print UNTESTED", share/signboard fix ke saath "real
   screen-reader UNTESTED", NaN/sim fix ke saath "real phone
   UNTESTED" — har jagah saaf likha hai. Jahan asal page leak
   nahi mila (print script escape/CDATA) wahan bhi waisa hi
   likha, fix invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap 920 KiB wahi
   raha; headroom comment condense se wapas aaya. Export pin
   103 → 104 → 106 KiB badha to "consciously" likh kar, largest
   naap aur 160 KiB gate se doori ke saath — chupke se nahi.

Ek sach ye bhi hai: ledger mein Waves 46–47 ke liye Captain650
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
Waves 46–47 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Signboard safai, share
  landing, print guard, NaN seema, docs sweep — inmein se kuch
  bhi kisi criterion mein count nahi hota. Outreach, post ki
  permission, live post, like, waitlist, ya "haan, try
  karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 46–47 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 46–47 mein bhi nahi hata. Signboard safai,
  share landing, NaN/sim seema — sab Node/simulation evidence
  hain; phone par FPS, validate samay, paint feel, asal
  ungliyon ka pinch/pan bartav, asal heap — kuch measured
  nahi.
- **Asal screen reader UNTESTED hai.** Pages, card, aria label,
  select aur signboard notice ka sahi `lang`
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
- **Asal print UNTESTED hai.** Print guard script-escape/CDATA
  naap taiyaar hain, phone checklist print page, print-qr
  page, score sheet, din checklist, pilot invite aur poster
  print-ready/sim-naape hain, lekin asal printer par A4/A5,
  B&W, Hindi font, margin, tick-box aur ek-page fit — kuch
  chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy aur share link copy-paste asal phone browser/chat app
  mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: stored signboard ka
  emoji/Devanagari rendering asal phone par; share link ka
  chat app se click par hash mein kya chipakta hai; signboard
  notice ki screen-reader ghoshna asal device par; print
  guard ke naape pages ka asal B&W print; sim/NaN seema asal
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
   fix hoga. Print guard (`docs/PRINT-CDATA-WAVE47.md`) usi
   jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: signboard, share landing,
   print guard aur NaN/sim seema mein har parat par naya
   kinara/chhed mila — "ek baar fix ho gaya" ko kabhi "ab bug
   nahi" mat maano. Export pin flag (106 KiB, largest
   105.6 KiB) aur shell headroom (55.8 KiB) bhi isi list mein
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
297/100,000 PASS (Waves 1–47, 3 DEFERRED not counted).**
