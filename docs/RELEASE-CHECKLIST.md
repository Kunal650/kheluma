# Kheluma v0.1 — Release Checklist / रिलीज़ चेकलिस्ट

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Ye checklist v0.1 ke liye hai. **Checklist ka hona matlab release ho gaya
nahi hai** — v0.1 tabhi "released" kahlayega jab neeche ke gate asal mein
pass hon aur boss/co-boss review mein release ko PASS mile. Jo cheez abhi
pending hai, woh neeche saaf "PENDING" likhi hai; use chhupana ya pass
batana mana hai.

This checklist existing does not mean v0.1 is released. v0.1 counts as
released only when the gates below actually pass and boss/co-boss review
marks the release PASS. Pending items are labelled PENDING on purpose.

Current honest state (verify fresh before any release — do not copy this
line blindly): users 0, revenue ₹0, cost ₹0, ledger 237/100,000 PASS
(Waves 1–35). See [`BOARD.md`](BOARD.md) and [`LEDGER.md`](LEDGER.md).

## 1. Scope aur naam / Scope and name

- [ ] V1 scope barkaraar hai: sirf 2D platformer, Hindi-first, touch,
      offline, no account, browser mein
- [ ] Kahin bhi play-and-earn / real-money gaming / income-promise wala
      text nahi hai (README, landing, docs, strings — sab jagah grep)
- [ ] Android/Steam/app-store publishing ka koi daava nahi hai
- [ ] "Kheluma" working name hi likha hai; final trademark/domain/handle
      check ki sthiti docs mein sach-sach likhi hai (web search ≠ legal
      clearance) — **public lock se pehle ye check PENDING hai**

## 2. Tests / टेस्ट

- [ ] `node --test` poora suite fresh chalaya; asal pass/fail count
      release note mein likha (purana count copy nahi kiya)
- [ ] Koi test skip/delete karke suite green nahi kiya gaya
- [ ] Zero-dependency rule barkaraar: `package.json` mein dependencies
      nahi, build step nahi

## 3. Export gate / एक्सपोर्ट गेट

- [ ] Demo game ka single-file HTML export ≤160 KiB
- [ ] Chhah templates (Monsoon Gali, Haveli escape, Bazaar coin-run,
      School ki Chhat, Mela ki Raat, Pahadi Rasta) ka export bhi ≤160 KiB
      — headroom ~60 KiB hai (Wave 35 Task 240 naap: sabse bada 99.8 KiB; Wave 30 shrink par ~69 KiB tha), asal size naap kar likho
- [ ] Export mein zero external requests (koi `http(s)://` reference nahi)
- [ ] Export ki hui file offline khul kar khelti hai (fake-DOM test ke
      alawa, ho sake to asal browser mein bhi check)

## 4. Performance aur accessibility

- [ ] [`PERF-GATE.md`](PERF-GATE.md) ke budget fresh measurement se
      verify kiye (editor shell size, contrast AA, touch target ≥48px)
- [ ] **Real low-end phone test: PENDING.** FPS, airplane-mode reload,
      IndexedDB persistence, QR scan, install prompt — ye sab asal
      device par abhi UNTESTED hain. Jab tak test na ho, docs/README
      mein inhe proven mat likho; "UNTESTED" label barkaraar rakho

## 5. Scrub aur secret scan / सफ़ाई और सीक्रेट जाँच

- [ ] Repo history aur working tree mein personal material nahi hai
      (personal files, private notes, kisi ki pehchaan wali jaankari)
- [ ] Secret scan chalaya: password, API key, token, private key —
      kuch bhi commit mein nahi hai (scan ka tareeka aur result release
      note mein likho; sirf "clean hai" likhna kaafi nahi)
- [ ] Commit author/identity sahi hai (sahi GitHub account dikhta hai,
      koi namesake nahi)
- [ ] Bachcho ki koi personal jaankari kahin nahi hai (docs, templates,
      screenshots, test data — sab check)

## 6. Board honest hai / ईमानदार बोर्ड

- [ ] [`BOARD.md`](BOARD.md), README aur [`LEDGER.md`](LEDGER.md) ke
      number ek dusre se milte hain aur verified fact par hain
- [ ] Users/revenue/cost asal hai — shunya hai to shunya dikh raha hai,
      koi vanity number ya estimate-result nahi
- [ ] Ledger count sirf boss/co-boss PASS tasks ka hai; REWORK/REJECT
      count nahi hue
- [ ] Paise ki koi bhi math "gross, before fees and taxes" label ke saath hai

## 7. Pilot gate — PENDING (saaf likha hai)

**Pilot gate abhi pass NAHI hua hai.** Public lock ya koi paid pack is
gate ke pass hue bina nahi aayega:

- [ ] 10 creators ne maker try kiya — **PENDING (abhi 0 creators)**
- [ ] Unmein se ≥7 ne 30 minute se kam mein playable game publish kiya — PENDING
- [ ] ≥3 ne game share ya remix kiya — PENDING
- [ ] ≥2 dusri session ke liye wapas aaye — PENDING
- [ ] ≥1 ne paid commitment diya (asal intent-to-pay signal) — PENDING

Gate fail ho to product pehle theek/ dobara socha jaayega; ledger imaandaari
se chalta rahega. Pilot ke number [`PILOT-SCORECARD.md`](PILOT-SCORECARD.md)
mein asal result se bharo — andaz se nahi.

## 8. Docs aur licence

- [ ] README ke "what works today" wale daave asal code se milte hain;
      jo nahi chalta, woh "not yet proven" mein saaf likha hai
- [ ] [`../CHANGELOG.md`](../CHANGELOG.md) update hai; unreleased kaam
      released nahi bataya gaya
- [ ] Code par MIT ([`../LICENSE`](../LICENSE)) aur docs/templates par
      CC BY 4.0 attribution saaf hai
- [ ] Saare assets original/CC0 hain, provenance likha hai; koi franchise
      IP nahi hai
- [ ] Issue templates, [`../CONTRIBUTING.md`](../CONTRIBUTING.md) aur
      [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) repo mein hain aur
      unke link kaam karte hain

## 9. Release decision / रिलीज़ का फ़ैसला

- [ ] Upar ke har gate ka asal saboot (test output, size measurement,
      scan result) release note mein joda gaya
- [ ] Jo PENDING hai (real-phone test, pilot gate, naam ke final checks),
      woh release note mein PENDING hi likha hai — v0.1 ko "preview /
      prototype" kehna hai to waisa hi likho, "launched" nahi
- [ ] Boss/co-boss review mein release ko PASS mila; tabhi version tag
      aur "released" shabd istemaal hoga
- [ ] Tag ke baad board/ledger/changelog teeno ek saath update hue

v0.1 ek chhota, imaandaar prototype release hai — users 0 aur revenue ₹0
ke saath. Bada daava karne se pehle pilot gate aur real-phone test pass
hona zaroori hai.
