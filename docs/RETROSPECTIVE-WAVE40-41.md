# Kheluma — Wave 40–41 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 267/100,000 PASS
(Waves 40–41: 257 → 267, Tasks 261–270, 10 PASS, 0 naye DEFERRED;
purane 3 DEFERRED ab bhi deferred)**
Updated: 2026-12-29. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE38-39.md` (257 par band hua tha);
ye retrospective usi 257 se shuru hota hai.

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya
gaya. Pricing unchanged hai aur kuch bhi sale par nahi hai: free
editor, planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0
hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` aur `CHANGELOG.md` ki Wave 40–41 rows se, aur
coordinator ke merge record se:

- Kul task rows: **270** (Tasks 1–270)
- **PASS: 267** · **DEFERRED: 3** (Tasks 104, 106, 107 — teeno
  Wave 9 ke, is period mein koi naya DEFERRED nahi)
- Waves 40–41 mein naye PASS: 5 + 5 = **10**
  (257 + 10 = 267 — board number sahi hai)
- Wave 40 ant par 262, tests ka count **2269**; Wave 41 ant par
  267, tests ka count **2317**. Shuruaat (Wave 39 ant) par 257
  aur tests ka count **2212** tha. Test badhna saboot hai ki
  code par jaanch badhi — ye users, quality-on-phone, ya demand
  ka saboot bilkul nahi hai.
- Shell size: Wave 40 re-naap par shell 614.9 KiB, total
  868.7 KiB, cap nahi badhaya gaya; Wave 41 re-naap par shell
  616.8 KiB, total 870.6 KiB, headroom 49.4 KiB, cap unchanged.
  Total phir badha hai aur headroom 50 KiB pin ke neeche hai —
  jagah par dabav khula flag hai, band nahi.

## Per-wave summary — kya bana

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 40 | Entity id huge/lang guard nayi page/print escaped/count form aur jagah/retrospective | 261–265 | 5 | Entity id huge kinare aur fix (`test/entity-id-huge-wave40.test.mjs` 14 tests; 1 asal bug fix — editor 65..128-char entity id mint karta tha par rule entity-reference pattern 64-char par rukta tha, rule picker khaali, game schema-invalid, import par rule chupke se drop; pattern entity cap 128 tak, charset barkarar, hash pins barkarar; `docs/ENTITY-ID-HUGE-WAVE40.md`; real phone UNTESTED), lang guard nayi page mutation jaanch aur fix (`test/lang-guard-new-page-wave40.test.mjs` 10 tests; mutation proof mein 7 chhed mile aur band hue — .HTML/.htm/symlink page, script lang literal, chhote English block, aria-label, single-quote lang; 2 asal bug fix — descriptor English span bhasha badalne par mit jaata tha, verify.html ka English aria-label Hindi kiya; `docs/LANG-GUARD-NEW-PAGE-WAVE40.md`; real screen-reader UNTESTED), print escaped kinare aur guard fix (`test/print-escaped-wave40.test.mjs` 10 tests; escaped value/!important/selector/@import href/comment-escape ke chhed synthetic saabit karke band, string ke andar escape rang nahi pin, mutation proof asal poster.html par, asal page leak koi nahi, screen roop untouched; `docs/PRINT-ESCAPED-WAVE40.md`; asal print UNTESTED), count form aur jagah aur fix (`test/count-form-wave40.test.mjs` 10 tests; 7 jagah asal count-form bug fix — exporter missing/unresolved/external, verify missing icons, pilot-backup confirm ekvachan teeno bhasha, board-check tool, sample-pack CLI; 2+ roop barkarar, ank Latin; `docs/COUNT-FORM-WAVE40.md`; real phone UNTESTED), Wave 38–39 retrospective (gate 0/10 sach, deferred 104/106/107 barkarar, Captain650 sign-off pending sach, UNTESTED list; 12 tests). 257 → 262. |
| 41 | Rule entity ref/lang aria gehri/print escape aur/count form CLI/docs stale sweep | 266–270 | 5 | Rule entity-reference kinare aur fix (`test/rule-entity-ref-wave41.test.mjs` 10 tests; 1 asal bug fix — picker ka dangling when-ref ka UNKNOWN_TARGET error nigal jaata tha, rule bina ref ke "koi bhi" bankar jud jaata tha, ab dono side ke errors laute hain; 128-char ref round-trip, hash pins barkarar; `docs/RULE-ENTITY-REF-WAVE41.md`; real phone UNTESTED), lang aria jaanch gehri aur fix (`test/lang-aria-wave41.test.mjs` 10 tests; 4 tarah ke asal bug fix — chhote English aria-label lang="hi" ke neeche, index ke 13 aria-label bhasha badalne par update nahi hote the, signboard Hinglish mein Devanagari aria/dismiss, palette hint galat button-naam quote karta tha aur print-qr QR label English tha; `docs/LANG-ARIA-WAVE41.md`; real screen-reader UNTESTED), print escape kinare aur guard fix (`test/print-escape-wave41.test.mjs` 10 tests; 8 naye escape/encoding chhed synthetic saabit karke band — punctuation escape nakli shield, escaped media feature, HTML entity, bad-string, CSS whitespace, raw-text nakli shield, UTF-16 encoding, font/filter; mutation proof asal poster.html par, asal page leak koi nahi; `docs/PRINT-ESCAPE-WAVE41.md`; asal print UNTESTED), count form CLI aur fix (`test/count-form-cli-wave41.test.mjs` 14 tests; tools/ ke 10 CLI jaanche, 3 jagah asal copy bug fix — check-board PASS/FAIL line, verify-poster-qr blocks/bytes ekvachan; 2+ roop byte-barkarar; `docs/COUNT-FORM-CLI-WAVE41.md`; real phone UNTESTED), docs stale sweep aur guard (9 stale fix — size Wave 41 re-naap, Wave 39 supersede notes, guard header comment constants se bandha; guard sakht 4 naye test, mutation proof; `docs/DOCS-STALE-SWEEP-WAVE41.md`; shell 616.8 KiB total 870.6 KiB headroom 49.4 KiB cap unchanged). 262 → 267. |

Dono waves ka pattern ek hi hai: **pichhli wave ke fix ke kinaron
ki gehri jaanch, aur guard ko dhokha dene wale raaston ka band
hona** — Wave 39 mein door id reuse ka infinite loop band hua par
editor ke mint kiye 65..128-char id rule target ban hi nahi sakte
the, Wave 40 mein woh band hua aur Wave 41 mein picker ka dangling
when-ref chupke se "koi bhi" ban jaata tha; Wave 39 mein sab pages
ka lang bandha par nayi page guard ko dhokha de sakti thi, Wave 40
mein mutation jaanch mein 7 chhed band hue aur Wave 41 mein aria
label ki gehri jaanch mein 4 tarah ke bug mile; print guard Wave 39
mein @layer ke chhed band hue, Wave 40 mein value/selector ke
escape aur Wave 41 mein punctuation escape, encoding aur raw-text
ke nakli shield band hue; count form Wave 39 mein repo bhar mein
sahi hua, Wave 40 mein baaki jagah aur Wave 41 mein CLI output tak
sahi hua. Koi naya genre, nayi mechanic, account, hosting ya
subscription nahi ghusa.

## Bug kahani — fix ke kinare, guard ke chhed

Sach pehle: **in dono waves ki sabse badi jeet naye feature
nahi, pichhle fix ke kinaron par mile bug aur guard ko dhokha
dene wale raaston ka band hona hai.**

- **Wave 40, entity id huge (Task 261): 1 asal bug mila aur fix
  hua.** Entity id cap schema mein 128 chars hai aur editor
  import ki lambi suffix ke baad 65..128-char id khud mint karta
  hai, par rule ke entity-reference param (`doorId`/`switchId`/
  `checkpointId`) 64-char pattern par rukte the: picker us
  darwaze ko dikhata hi nahi tha, rule jodte hi poora game
  schema-invalid ho jaata tha aur share encode fail hota tha,
  import par rule chupke se drop ho jaata tha. Ab pattern entity
  cap 128 tak hai, charset waisa hi hai (`../etc` ab bhi
  `BAD_PARAM`), rule ki apni id cap 64 hi rehti hai, hash pins
  barkarar hain. Emoji/unicode id rule param mein ab bhi nahi
  chalti — ye seema jaan-boojh kar barkarar hai. Real phone
  UNTESTED hai.
- **Wave 40, lang guard nayi page (Task 262): mutation jaanch
  mein 7 chhed mile aur band hue, 2 asal bug fix hue.** Astayi
  nayi page daal kar guard chalaya gaya: `.HTML`/`.htm`/symlink
  page discovery se nikal jaati thi, script mein
  `document.documentElement.lang='hinglish'` jaancha hi nahi
  jaata tha, chhote English block aur lamba English aria-label
  `lang="hi"` ke neeche nikal jaata tha, single-quote lang parser
  padhta hi nahi tha. Guard ab ek core
  (`test/lang-guard-core.mjs`) se sab bandhta hai. Asal bug: (1)
  descriptor ka English span bhasha badalne par mit jaata tha —
  Hindi/Hinglish UI mein English hissa galat awaaz mein padha
  jaata; ab `descriptorHTML(lang)` span bachata hai. (2)
  verify.html ka English aria-label `lang="hi"` ke neeche tha,
  label Hindi kiya. Real phone aur real screen reader UNTESTED
  hai.
- **Wave 40, print escaped (Task 263): value aur selector ke
  escape purane guard se nikal jaate the.** Poori-escaped value
  (`color:\77\68\69\74\65` asal mein white hai) guard ko adrishya
  thi, escaped `!important` cascade mein ginna hi nahi jaata tha,
  `.x\:hover` class ko `:hover` pseudo maan kar safed rang PASS
  mil jaata tha, `@import` href ka escape asal file jaanchne hi
  nahi deta tha, comment-escape ka mel nakli kaala shield bana
  sakta tha. Ab value/selector decode hota hai — string ke andar
  ke escape nahi, aur ek hi baar — mutation proof asal
  poster.html par bhi hua. Asal page leak koi nahi mila, aur ye
  bhi sach likha hai — fix invent nahi kiya gaya. Ye naap hai,
  chhapa kagaz nahi — asal print UNTESTED hai.
- **Wave 40, count form aur jagah (Task 264): 7 jagah asal copy
  bug mile aur fix hue.** Exporter count jaante hue bhi
  `source(s)`/`import(s)` placeholder bolta tha aur external ref
  par `external resources: <1 finding>`, verify 1 missing par bhi
  `missing PNG icons` bolta tha, pilot-backup confirm 1 section
  par bhi bahuvachan bolta tha teeno bhasha mein, board-check
  tool aur sample-pack CLI mein `1 files, 1 bytes` ban sakta tha.
  Ab sab jagah sankhya ke hisaab se roop badalta hai; 2+ ke purane
  sahi roop barkarar hain, ank hamesha Latin pin hai. Real phone
  UNTESTED hai.
- **Wave 41, rule entity ref (Task 266): 1 asal bug mila aur fix
  hua.** Picker mein chuna 128-char switch game mein na raha ho
  (entity hata diya gaya, form purana selection rakhe hai) aur
  then-side sahi ho, to dangling when-ref ka `UNKNOWN_TARGET`
  error nigal jaata tha aur rule bina `switchId` ke jud jaata
  tha — matlab "koi bhi switch dabne par", jo user ne chuna hi
  nahi tha, bina kisi status ke. Then-side ka dangling ref pehle
  se rukta tha, sirf when-side nigal jaata tha. Ab dono side ke
  errors laute hain; asal 128-char switch maujood ho to rule exact
  judta hai, hash pins barkarar hain. Real phone UNTESTED hai.
- **Wave 41, lang aria gehri (Task 267): 4 tarah ke asal bug mile
  aur fix hue.** (1) Chhote shudh-English aria-label `lang="hi"`
  ke neeche the — ≥20-akshar wala purana guard inhe chhod deta
  tha; ab label Hindi/mila-jula hai. (2) Index ke 13 aria-label
  bhasha badalne par badalte hi nahi the — English/Hinglish UI
  mein screen reader Devanagari tukda galat awaaz mein padhta; ab
  binding bhasha ke saath badalta hai. (3) Signboard dialog
  Hinglish mein Devanagari aria-label/dismiss bolta tha; ab Roman
  hai. (4) Palette hint galat bhasha ka button-naam quote karta
  tha aur print-qr ka dynamic QR default English label ke saath
  Hindi sheet mein jaata tha; dono fix hue. Real phone aur real
  screen reader UNTESTED hai.
- **Wave 41, print escape aur (Task 268): 8 naye chhed synthetic
  saabit hue aur band hue.** Punctuation escape nakli shield
  banata tha (`color:#000 \!important` important hai hi nahi,
  browser declaration phenk deta hai par purana guard use kaala
  shield maan leta tha), escaped media feature aur media
  attribute, HTML entity kinare, bad-string ke baad wala comment
  shield ko ghula deta tha, CSS-whitespace-na-hone wale akshar
  (VT/NBSP) nakli shield the, raw-text tatva (textarea/title/
  xmp) ke andar ka style shield ban jaata tha, BOM wala UTF-16
  page guard padhta hi nahi tha, aur `src` wala @font-face,
  font-palette, filter/blend kaala text adrishya kar sakte the.
  Mutation proof asal poster.html par bhi hua; asal page leak
  koi nahi mila, fix invent nahi kiya gaya. Asal print UNTESTED
  hai.
- **Wave 41, count form CLI (Task 269): 3 jagah asal copy bug
  mile aur fix hue.** Tools ke 10 CLI scripts ke output jaanche
  gaye: board-check `LEDGER PASS rows 1` aur ek problem par bhi
  `mismatches:` bol sakta tha, poster-QR asal poster par hi
  `blocks 1` bol raha tha (QR sach-much 1 block ka hai) aur
  1-byte payload par `Decoded (1 bytes)` banta tha. Ab ekvachan
  sahi hai, 2+ roop byte-barkarar hai, ank Latin pin hai. Real
  phone UNTESTED hai.
- **Wave 41, docs stale sweep (Task 270): stale daave phir mile,
  9 fix hue.** RELEASE-CHECKLIST ka export size attribution Wave
  39 par atka tha, PERF/LOAD/README ke size daave Wave 40 re-naap
  par the jabki parallel Wave 41 kaam src badal raha tha, Wave 39
  ke chaar docs ki seemaayein supersede ho chuki thin par note
  nahi tha, guard ke apne header comment mein purana board/tests
  daava reh gaya tha aur stale list mein pichla board 257 gayab
  tha. Guard bhi sakht hua: RELEASE attribution, header comment
  constants se bandha, supersede note pin, mutation proof ke
  saath. Sach ye bhi hai ki shell total Wave 40 re-naap ke
  868.7 KiB se badh kar 870.6 KiB hua, headroom 49.4 KiB — cap
  nahi badhaya gaya, par jagah par dabav khula flag hai, band
  nahi.

## Kya deferred raha — aur kya sirf "nahi hua"

**Naye DEFERRED: 0.** Waves 40–41 ke 10 tasks sab PASS hue.
Lekin PASS ka matlab "sab ho gaya" nahi hai; neeche ki cheezein
jaan-boojh kar nahi hui aur ledger/docs mein waisa hi likha hai:

| Cheez | Haalat | Wajah |
| --- | --- | --- |
| Tasks 104 (multi-level), 106 (power-up/double jump), 107 (coin magnet/heart) | Ab bhi **DEFERRED**, count nahi hue | Wave 9 co-boss gate: scope expansion/new mechanic pilot proof se pehle nahi. Is period mein in par kaam nahi hua — ye gate compliance hai, bhool nahi. |
| Demo video upload | **Nahi hua** | Upload pack ab bhi DRAFT hai, Kunal pass gate ke peeche; video kahin upload nahi, koi public link nahi, koi fake link nahi. |
| Naya outreach / follow-up bhejna | Nahi bheja gaya | Pilot replies awaited hain; follow-up timing plan ke hisaab se hi hoga, bina fresh agreement ke koi naya touch nahi, Reddit route band hai. |
| Pilot session / phone jaanch / print / scan / download | Nahi hua | Print guard aur id/lang/count fix taiyaar hain; asal session, asal phone jaanch, asal print, asal QR scan aur asal phone download — kuch nahi hua. |
| Board snapshot cron lagana | Nahi lagaya gaya | Pichhli waves ki taiyaari waisi ki waisi hai; two-key gate ke bina cron nahi lagega. |
| Paid pack / public lock / sale | Gate ke peeche | Pilot gate 0/10 hai (neeche); pricing plan hai, sale nahi, koi payment path nahi khula. |
| Shell size | **Khula flag, total badh raha hai** | Wave 40 re-naap total 868.7 KiB, Wave 41 re-naap total 870.6 KiB (headroom 49.4 KiB, 50 KiB pin ke neeche); cap nahi badhaya gaya, par har wave kaam badhne se jagah par dabav hai. Agli waves mein shrink ya condense lagega; gate/cap badha kar aaram nahi liya jaayega. |
| Final trademark/domain/handle checks | Baaki | "Kheluma" abhi bhi working name hai — legal clearance nahi hua. |

## Captain650 gate compliance

Captain650 co-boss hai; two-key PASS public merges, pricing aur
claims par lagta hai. Is period mein compliance kaam ke scope aur
docs ke shabdon se dikhta hai:

1. **Pilot-serving-only scope gate chala.** Waves 40–41 ke
   saare 10 tasks pilot gate ko serve karte hain (entity id huge,
   lang guard nayi page, print escaped, count form, retrospective,
   rule entity ref, lang aria, print escape, count form CLI, docs
   stale sweep). Scope expansion ek bhi nahi: 104/106/107 deferred
   hi rahe, naya genre/account/hosting/subscription nahi aaya.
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
   screen-reader UNTESTED", id/count fix ke saath "real phone
   UNTESTED" — har jagah saaf likha hai. Jahan asal page leak
   nahi mila (print escaped/escape) wahan bhi waisa hi likha, fix
   invent nahi kiya gaya.
5. **Gate/cap chupke se nahi badha.** Shell cap wahi raha;
   total ka 870.6 KiB tak badhna aur headroom ka 49.4 KiB hona
   khule flag ke roop mein likha gaya, aaram ke liye hadd nahi
   badhi.

Ek sach ye bhi hai: ledger mein Waves 40–41 ke liye Captain650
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
Waves 40–41 ki taiyaari ne gate ko ek bhi point aage nahi
badhaya, aur ye retrospective aisa daava bhi nahi karta.

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Id fix, lang fix, print
  guard, count copy, docs sweep — inmein se kuch bhi kisi
  criterion mein count nahi hota. Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" bhi nahi.
- **Pilot replies abhi awaited hain** — ek bhi pilot session
  nahi hua, is period mein koi naya outreach nahi bheja gaya.
- Dashboard aur scorecard kabhi disagree karein to scorecard
  rows source of truth hain.

## Honest limits — Waves 40–41 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown
  hai aur Waves 40–41 mein bhi nahi hata. Entity id/rule ref,
  count copy — sab Node/simulation evidence hain; phone par FPS,
  validate samay, paint feel, asal ungliyon ka pinch/pan bartav,
  asal heap — kuch measured nahi.
- **Asal screen reader UNTESTED hai.** Pages, card aur aria
  label ka sahi `lang` (`hi-Latn`/`hi`/`en`) code/test level par
  hai; asal screen reader (TalkBack/VoiceOver/NVDA) ke saath
  editor, pages aur export chalana abhi baaki hai.
- **Asal speaker UNTESTED hai.** Sound ka phone-speaker sim
  pichhli waves ka hai; asal phone speaker par sunna abhi bhi
  nahi hua.
- **Asal QR scan UNTESTED hai.** Print-qr host allowlist se
  surakshit hai, lekin asal phone camera se screen/chhape
  poster par, tirchhe angle, kam roshni aur ~50 cm doori par
  scan — sab UNTESTED.
- **Asal print UNTESTED hai.** Print guard escape/encoding naap
  taiyaar hain, phone checklist print page, print-qr page, score
  sheet, din checklist, pilot invite aur poster print-ready/
  sim-naape hain, lekin asal printer par A4/A5, B&W, Hindi font,
  margin, tick-box aur ek-page fit — kuch chhapa nahi gaya.
- **Asal download/file-picker UNTESTED hai.** Export file aur
  pilot backup ka download/restore test mein prove hai; asal
  phone browser mein download, file-picker se file chunna,
  export kholkar khelna aur restore ka bartav UNTESTED hai.
  Asal clipboard bhi UNTESTED hai — tracker se score-sheet CSV
  copy asal phone browser mein kabhi nahi hui.
- In waves ke naye UNTESTED hisse: entity id/rule ref vyavhaar
  asal phone par; aria label ka `lang` asal creator aur asal
  screen reader ke saamne; print guard ke naape pages ka asal
  B&W print; count copy asal creator ke saamne; docs sweep ke
  current size daave asal phone ki gati ka saboot nahi hain.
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
   fix hoga. Print guard (`docs/PRINT-ESCAPE-WAVE41.md`) usi
   jaanch ki taiyaari hai, uska badal nahi.
4. Audit ka silsila jaari rakho: id/rule, lang/aria aur print
   CSS mein har parat par naya kinara/chhed mila — "ek baar fix
   ho gaya" ko kabhi "ab bug nahi" mat maano. Shell size flag
   (total 870.6 KiB, headroom 49.4 KiB) bhi isi list mein
   rahega; gate/cap badhane ke bajaye shrink/condense hoga.
5. Demo video upload sirf Kunal pass gate ke baad; upload pack
   DRAFT hi rahega jab tak wo pass na de.
6. Jo asal mein ho wahi scorecard mein likho — zeros aur
   toot-phoot samet. Deferred 104/106/107, naye
   genre/account/hosting/subscription, paid pack, itch page
   publish, jam entry aur public lock — sab gate ke baad ya
   alag two-key faisle se. Gate fail ho to pehle product/guide
   fix hoga, extra creators jod kar result dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
267/100,000 PASS (Waves 1–41, 3 DEFERRED not counted).**
