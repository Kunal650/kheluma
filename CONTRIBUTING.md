# Contributing to Kheluma / खेलुमा में योगदान

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Dhanyavaad! Kheluma ek open-source, Hindi-first 2D platformer maker hai —
offline, bina account, browser mein chalta hai. Hindi, English ya
Hinglish, kisi bhi bhaasha mein issue/PR likh sakte ho.

Thanks for helping! Kheluma is an open-source, Hindi-first 2D platformer
maker — offline, no account, runs in the browser. Issues and PRs are
welcome in Hindi, English, or Hinglish.

Pehle ye do cheezein padh lo / Read these first:

- [`docs/BOARD.md`](docs/BOARD.md) — honest board (users, revenue, ledger)
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) — sabke liye niyam / community rules

## Setup / शुरू कैसे करें

Koi install nahi, koi dependency nahi, koi build step nahi.
No install, no dependencies, no build step.

```sh
git clone https://github.com/Kunal650/kheluma.git
cd kheluma

# Browser mein chalao (ES modules ke liye chhota local server behtar hai)
python3 -m http.server 8000
# phir http://localhost:8000 kholo
```

## Tests / टेस्ट

```sh
node --test
```

- Tests Node ke built-in runner (`node:test`) par hain — `test/` folder mein.
- PR bhejne se pehle **poora suite** chalao aur result PR mein sach-sach
  likho (kitne pass, kitne fail). Fail chhupana mana hai.
- Naya behaviour = naya ya updated test. Bug fix ke saath woh test do jo
  bug ko pakadta ho.
- Run the **full suite** before opening a PR and report the real result
  (pass/fail counts) in the PR. Never hide a failure.

## Zero-dependency rule / कोई dependency नहीं

Ye niyam sakht hai, kyunki Kheluma saste phone par, offline, bina build
ke chalna chahiye:

- **No npm packages.** `package.json` mein dependencies nahi judengi.
- **Vanilla JavaScript (ES modules) + Canvas 2D** hi stack hai.
- **No build step, no bundler, no framework.**
- Naya code `src/` mein chhote, focused modules mein rakho; jo cheez
  browser ke bina test ho sakti hai, use pure function rakho.
- `eval` / `new Function` kabhi nahi — rule cards whitelist interpreter
  se chalte hain, waisa hi rakho.
- Export hui single-file HTML mein **zero external requests** rehne
  chahiye, aur export size gate (≤160 KiB, demo + templates) pass hona
  chahiye. Gate toote to PR tab tak ready nahi jab tak size wapas gate
  ke andar na aaye ya boss/co-boss gate badalne ka faisla na lein.

This rule is strict: Kheluma must run offline on a low-end phone with no
build step. No packages, no bundler, no framework, no `eval`.

## Scope / दायरा

- V1 = **sirf 2D platformer**. Naya genre, account system, hosting, ya
  app-store/Steam publishing ke PR V1 mein merge nahi honge — pehle
  feature-request issue mein charcha karo.
- Hindi-first rakho: nayi UI string Hindi + English + Hinglish teeno mein
  (`src/strings.js`), aur touch target kam se kam 48px.
- Kheluma kabhi **play-and-earn ya real-money gaming** product nahi hai.
  Aisi positioning wala koi text/code accept nahi hoga.

## Ledger PASS process / लेजर और PASS कैसे मिलता है

Kheluma ka kaam ek public ledger mein gina jaata hai
([`docs/LEDGER.md`](docs/LEDGER.md)): 100,000 specialist agent-tasks,
waves mein, samay ke saath — ek saath nahi.

- Ek task tabhi count hota hai jab **spec + deliverable + test/validator
  evidence** ho aur **boss/co-boss review mein PASS** mile.
- **REWORK / REJECT** bhi ledger mein likha jaata hai, lekin count nahi
  hota. Padding (bina kaam ke number badhana) mana hai.
- Bahar se aaya contribution apne aap ledger mein count **nahi** hota.
  Agar koi PR kisi ledger task se juda hai to PR mein task number likho;
  count karna ya na karna boss/co-boss review ke baad hi tay hoga.
- Ledger, board aur README ke number sirf verified fact par badalte
  hain — apne PR mein board number tabhi badlo jab review mein kaha gaya ho.

A task counts only after boss/co-boss review marks it PASS, with spec,
deliverable, and test evidence. REWORK/REJECT are recorded, not counted.
Outside contributions do not auto-count toward the ledger.

## Honest claims rule / ईमानदार दावे

Ye project ki sabse zaroori aadat hai:

- **No fake numbers.** Users, revenue, downloads, stars, test counts,
  FPS — jo bhi number likho, woh check karne yogya hona chahiye. Shunya
  hai to shunya dikhao (board par users 0, revenue ₹0 saaf dikhta hai).
- **Estimate ko estimate bolo.** "Lagbhag", "ESTIMATE", "UNTESTED" —
  jo real phone par test nahi hua, use tested mat likho.
- **Paise ki baat gross label ke saath.** Koi bhi price math "gross,
  before fees and taxes" likh kar do; woh kamai ya forecast nahi hai.
  Kisi ko income ka vaada kabhi mat karo.
- **Naam working name hai.** "Kheluma" ka final trademark/domain/handle
  check abhi baaki hai — web par kuch na milna legal clearance nahi hai.
  Aisa koi daava mat likho jo ye check ho gaya bataye.
- Jo cheez tumne khud verify nahi ki, use "verify ho gaya" mat likho —
  PR mein saaf likho ki kya test kiya aur kya nahi.

No fake numbers, label estimates and untested things, label money math
gross, promise no income, and never claim a check you did not run.

## Licence / लाइसेंस — MIT vs CC BY

Do alag licence hain, farak samajhna zaroori hai:

| Cheez | Licence | Matlab |
| --- | --- | --- |
| Code (`src/`, `test/`, tools, HTML/CSS/JS) | **MIT** ([`LICENSE`](LICENSE)) | Use, copy, badlo, becho bhi — copyright + licence notice saath rakho. |
| Docs, templates, handouts, content (`docs/`, guides, template text) | **CC BY 4.0** | Copy, print, baanto, badlo — bas **attribution** do (Kheluma ka naam/credit saaf rakho). |

- PR bhej kar tum maan rahe ho ki tumhara code MIT aur docs/content
  CC BY 4.0 ke tahat jaayega.
- **Sirf original assets.** Kisi dusre game ke ripped/copied assets,
  franchise IP (characters, naam, music) kabhi mat jodo. Jo asset jodo,
  uska source/provenance PR mein likho (original hai ya CC0, kahan se aaya).
- Creators jo game Kheluma se banate hain, woh **unke** hain — un par
  koi royalty ya revenue share nahi hai.

Code is MIT; docs/templates/content are CC BY 4.0 (attribution required).
Only original or CC0 assets, with provenance stated in the PR. Games
creators make are theirs.

## Safeguarding aur privacy / सुरक्षा

- Issue/PR mein bachcho (minors) ki personal jaankari kabhi mat daalo —
  naam, school, pata, phone number, photo kuch nahi. Screenshot se pehle
  personal jaankari hatao.
- Secrets (password, API key, token) kabhi commit mat karo. Galti se ho
  jaaye to secret dobara likhe bina turant maintainers ko repo ke zariye
  batao, aur woh secret rotate/revoke karo.
- Dusro ke game/share-link data ko bina ijazat istemaal mat karo.

## PR checklist / PR भेजने से पहले

- [ ] `node --test` poora chalaya, asal result PR mein likha
- [ ] Nayi dependency nahi jodi, build step nahi joda
- [ ] Nayi UI string Hindi + English + Hinglish mein hai
- [ ] Export size gate (≤160 KiB) aur zero external requests barkaraar
- [ ] Koi fake number / bina-label estimate / income ka vaada nahi
- [ ] Asset joda hai to provenance likha; sab original/CC0 hai
- [ ] Personal jaankari ya secret kuch nahi hai
- [ ] Ledger task se juda hai to task number likha (count review ke baad hi hoga)
