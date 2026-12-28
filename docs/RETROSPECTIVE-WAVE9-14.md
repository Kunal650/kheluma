# Kheluma — Wave 9–14 Retrospective

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

**Board: Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 132/100,000 PASS
(Waves 9–14: 100 → 132, Tasks 101–135, 3 DEFERRED)**
Updated: 2026-12-28. Pichla retrospective:
`docs/RETROSPECTIVE-WAVE1-8.md` (ledger 100/100,000 par band hua tha).

Kheluma ek maker tool hai. Ye kabhi play-and-earn ya real-money
gaming product nahi hai, aur kisi ko income ka vaada nahi kiya gaya.
Pricing unchanged hai aur kuch bhi sale par nahi hai: free editor,
planned packs ₹199–499, planned bundle ₹999, V1 mein koi
subscription nahi. Ye prices plan hain, sales nahi — revenue ₹0 hai.

## Numbers verify kiye gaye (ledger se, andaza nahi)

`docs/LEDGER.md` ki task rows gin kar check kiya gaya:

- Kul task rows: **135** (Tasks 1–135)
- **PASS: 132** · **DEFERRED: 3** (Tasks 104, 106, 107)
- Waves 9–14 mein naye PASS: 7 + 5 + 5 + 5 + 5 + 5 = **32**
  (100 + 32 = 132 — board number sahi hai)

Ek chhoti gadbad mili aur yahin record ki ja rahi hai: Wave 13 ke
section ke footer mein "Ledger 132/100,000 PASS" likha hai, jabki
Task 130 tak PASS ginne par **127** banta hai (130 task rows − 3
deferred). 132 wala number Wave 14 (Tasks 131–135) ke baad sahi
hota hai, aur Wave 14 ka footer bhi 132 hi kehta hai. Matlab final
board sahi hai; sirf Wave 13 ka footer ek wave pehle 132 likh gaya.
Is retrospective mein ledger edit nahi kiya gaya — correction boss
ke merge par hoga, chupke se history nahi badli jayegi.

Test counts jo ledger mein likhe hain, sirf wahi yahan hain:
Wave 8 merge par 786/786, Wave 10 par 814/814 (baseline 798),
Wave 14 par **920/920**. Waves 9, 11, 12, 13 ke liye ledger "full
suite re-run" kehta hai lekin number record nahi hai — yahan koi
number invent nahi kiya gaya.

## Per-wave summary

| Wave | Focus | Tasks | PASS | Honest note |
| --- | --- | ---: | ---: | --- |
| 9 | Pilot-serving depth | 101–110 | 7 (+3 DEFERRED) | Background themes (gali/haveli/mela/pahad) editor select + export parity, music synth 3 chiptune loops mute/volume + export parity, level size chhota/beech/bada resize, enemy variants (udne wala flyer, bada rakshak guardian 3 stomps), timer/score HUD customize, game over/win apna text, themes+music gallery preview. Ledger 100 → 107. |
| 10 | Pilot-gate taiyaari | 111–115 | 5 | Phone-check one-page Hindi guide, pilot session printable pack, follow-up timing plan (Wave B 4–5 Jan, Wave A 5–7 Jan, reserve review 9 Jan, hard stop 14 Jan; bheja kuch nahi), themes/music device risk audit (HIGH: mute-not-panic mila, coordinator ne fix kiya — stop/mute gain 0), board/ledger consistency check script + test. 814/814. Ledger 107 → 112. |
| 11 | Pilot-serving taiyaari | 116–120 | 5 | Pilot demo script Hindi 5-min, pilot FAQ Hindi (11 sawaal-jawab), offline classroom guide, scorecard tally tool local HTML (default 0, fake data nahi), README pilot status section. Ledger 112 → 117. |
| 12 | Pilot replies status | 121–125 | 5 | README/board pilot status replies update, GameDev #promo reply playbook (drafts only), Godot showcase draft (draft only), Reddit lesson + reserve adjustment (route band), pilot gate dashboard (`docs/PILOT-GATE-DASHBOARD.md`, score 0/10 sach). Ledger 117 → 122. |
| 13 | Tutorial/help/sample/thumbnail/consent | 126–130 | 5 | Tutorial level series 3 guided levels (validator 0 error, bot wins; L3 moving-platform warning by design), editor help overlay Hindi har tool (40 tools hi/en/hinglish), sample pack landing page (CC BY 4.0 sach, zip commit nahi — build command sach), game thumbnail generator 1200x630/600x600 PNG (asal PNG browser UNTESTED), pilot consent + notes template Hindi. Ledger 122 → 127 (footer gadbad upar dekho). |
| 14 | Shell shrink/tutorial progress/share QR/draft recovery/spellcheck | 131–135 | 5 | Shell size shrink (initial shell 815.6 → 731.4 KiB raw lazy split, total cap 880; phone parse UNTESTED), tutorial completion tracking local (server/analytics nahi), share card QR thumbnail par (Pahadi link too-large sach message; real-phone scan UNTESTED), draft recovery banner crash ke baad (real browser crash UNTESTED), Hindi spellcheck saari strings (862 Devanagari literals, ~283 fixes). 920/920. Ledger 127 → 132. |

## 3 DEFERRED — wajah sach ke saath

Wave 9 mein 10 tasks plan the, 7 PASS hue, 3 DEFERRED hue. Ye
REJECT nahi hain aur ledger mein count bhi nahi hue — kam PASS,
sach ke saath. Teeno ki ek hi jad hai: **co-boss gate — Wave 9 sirf
pilot-gate serving work; scope expansion demand se aage nahi.**

| # | Task | Verdict | Wajah (ledger ke shabdon mein) |
| --- | --- | --- | --- |
| 104 | Multi-level game (3 levels, next-level door) | DEFERRED | Scope expansion pre-pilot (new data model); pilot proof ke baad revisit |
| 106 | Power-up tez daud + double jump | DEFERRED | New mechanic, demand proof nahi; pilot ke baad |
| 107 | Coin magnet / heart pickup | DEFERRED | New mechanic, demand proof nahi; pilot ke baad |

Teeno tabhi wapas aayenge jab pilot proof aaye — matlab asal
creators maker use karein aur demand dikhe. Tab tak in par kaam
nahi, aur inke bina product adhura kehna bhi galat hoga: ye
"baad mein, saboot ke baad" wale features hain, vaade nahi.

## Captain650 gate — kya roka, kya chala

Captain650 co-boss hai; uska gate in waves mein teen jagah dikhta
hai, teeno ledger/dashboard mein record hain:

1. **Name + pricing PASS, conditions ke saath** (ledger header):
   descriptor "Kheluma: make 2D games in your browser", kabhi
   play-and-earn positioning nahi, public lock se pehle final
   trademark/domain/handle checks, currency-labelled gross math,
   free sample pack + clear pack licence. "Kheluma" abhi bhi
   working name hai — legal clearance nahi hua.
2. **Pilot-serving-only scope gate** (Waves 9, 10, 11): sirf woh
   kaam jo pilot gate ko serve kare; scope expansion, naye genre,
   account, hosting, subscription — sab pilot proof ke baad.
   Isi gate ne 104/106/107 defer kiye. Waves 10–11 mein koi
   outreach bheja nahi gaya, claims/pricing unchanged rahe.
3. **Pilot gate khud** (`docs/PILOT-GATE-DASHBOARD.md`): 5 criteria,
   sab par actual 0 (neeche). Gate pass hue bina public lock ya
   paid pack nahi.

Gate ka asar saaf hai: product gehra hua (themes, music, tutorial
levels, help overlay), pilot ki taiyaari poori hui (guides, FAQ,
consent, tally tool, dashboard) — lekin nayi mechanic ya naya data
model ek bhi nahi ghusa. Ye rok kamzori nahi hai; yehi anti-padding
hai. 100,000 ek ledger hai specialist agent-tasks ka, waves mein,
har ek spec + deliverable + test evidence + boss/co-boss review ke
saath — ek saath chalte 100,000 agents nahi, aur users/downloads/
revenue ka number bilkul nahi.

## Gate status — sach, sab zero

Source: `docs/PILOT-GATE-DASHBOARD.md` (2026-12-28). Gate status:
**NOT STARTED — 0 creators ne hissa liya hai. Gate pass bhi nahi
hua, fail bhi nahi; pilot data hai hi nahi.**

| # | Criterion | Target | Actual |
| --- | --- | --- | ---: |
| 1 | Creators jo maker try karein | 10 creators | **0 / 10** |
| 2 | Bina madad 30 minute se kam mein playable game publish | ≥ 7 of 10 | **0 / 10** |
| 3 | Game link share ya kisi aur ka game remix | ≥ 3 of 10 | **0 / 10** |
| 4 | Dusre din second session ke liye wapas | ≥ 2 of 10 | **0 / 10** |
| 5 | Approved payment path se paid commitment | ≥ 1 | **0 / 10** |

- **Users 0. Revenue ₹0. Cost ₹0.** Outreach, post ki permission,
  live post, like, waitlist, ya "haan, try karunga" — inmein se
  kuch bhi kisi criterion mein count nahi hota.
- Channel status (outreach hai, result nahi): GameDev India —
  permission mili, `#promo` post live; Godot (`smv`) — admins se
  pooch raha hai, permission confirm nahi; Reddit — route band
  (closed), dobara nahi khulega bina fresh agreement ke; Scratch —
  no reply; tutor emails — reply pending; Kite WhatsApp — reply
  pending. **Pilot replies abhi awaited hain** — ek bhi pilot
  session nahi hua.
- Dashboard aur scorecard kabhi disagree karein to scorecard rows
  source of truth hain.

## Honest limits — Waves 9–14 ke baad bhi jo UNTESTED hai

- **Real phone abhi bhi UNTESTED hai.** Ye sabse bada unknown hai
  aur Waves 9–14 mein bhi nahi hata. Phone-check Hindi guide taiyaar
  hai (Task 111), check abhi hua nahi.
- In waves ke naye UNTESTED hisse: themes/music asal device par
  (audio autoplay behaviour samet), thumbnail ka asal PNG browser
  mein, share-card QR ka real-phone scan, draft recovery asal
  browser crash ke baad, shell ka phone parse time, tutorial
  progress asal device par.
- Puraane UNTESTED bhi wahi hain: FPS/frame budget real phone par,
  airplane-mode PWA reload, real-browser IndexedDB, QR scan, install
  prompt, screen reader, 320px layout hardware par, pinch/pan asal
  ungliyon se, sticky play layout, native share sheet, print.
  Saara device evidence abhi bhi Node tests, fake-DOM,
  fake-IndexedDB aur fake-AudioContext hai.
- **Koi asal user nahi hai.** Users 0. Tutorial minutes, difficulty
  aur bot wins scripted/estimate hain, insaan ka saboot nahi.
  Validator approximation hai, proof nahi.
- **Kuch kamaaya nahi hai.** Revenue ₹0. Planned pack prices
  (₹199–499, bundle ₹999) pilot gate ke peeche khade untested plan
  hain.
- Shell size: Wave 14 mein initial shell 731.4 KiB raw tak ghata
  (lazy split se), lekin total cap 880 KiB hai — kul code ghata
  nahi, pehla load halka hua hai. Phone par iska asar UNTESTED hai.

## Agla kadam — pilot proof, aur kuch nahi

Agla kadam naya feature nahi hai. Agla kadam **pilot proof** hai:

1. Pilot replies ka intezaar; follow-up timing plan ke hisaab se hi
   (Wave B 4–5 Jan, Wave A 5–7 Jan, reserve review 9 Jan, hard stop
   14 Jan) — bina fresh agreement ke koi naya touch nahi, Reddit
   route band rahega.
2. Pehla session agree hote hi `docs/PILOT-RUNBOOK.md` se chalao,
   consent template (Task 130) ke saath, aur **real-phone check
   pehle session ke andar** — creator ke apne phone par FPS,
   airplane reload, IndexedDB, QR scan, install, sticky layout,
   native share, themes/music. Ye check pilot ka hissa hai,
   formality nahi.
3. Jo asal mein ho wahi scorecard mein likho — zeros aur toot-phoot
   samet. Dashboard tabhi badle jab scorecard row badle.
4. Deferred 104/106/107, naye genre/account/hosting/subscription,
   paid pack aur public lock — sab gate ke baad. Gate fail ho to
   pehle product/guide fix hoga, extra creators jod kar result
   dilute nahi hoga.

Board, unchanged: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger
132/100,000 PASS (Waves 1–14, 3 DEFERRED not counted).**
