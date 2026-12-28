# itch.io Page Draft — Kheluma

> **DRAFT ONLY — page create nahi kiya gaya hai.**
> Ye sirf ek draft pack hai. Kheluma ki koi itch.io page abhi bani nahi
> hai, kuch publish nahi hua hai, aur kuch bikri ke liye nahi hai.
> Launch ka decision founding-pilot gate ke baad hi liya jayega
> (10 creators, ≥7 unaided publish <30 min, ≥3 share/remix,
> ≥2 return, 1 paid commitment — abhi pilot replies awaited hain,
> users 0, revenue ₹0).
>
> **DRAFT ONLY — no page has been created.** Nothing is published and
> nothing is for sale. Any launch decision waits until after the
> founding-pilot gate. Users: 0 · Revenue: ₹0 · Real-phone test:
> UNTESTED.

---

## 1. Title / tagline (draft)

- **Title:** Kheluma: make 2D games in your browser
- **Tagline (English):** A Hindi-first, no-code 2D platformer maker that
  runs in your browser — no account, works offline after first load.
- **Tagline (Hindi):** खेलुमा — ब्राउज़र में अपना 2D गेम बनाओ। हिन्दी
  पहले, बिना कोड, बिना अकाउंट।

Name note: "Kheluma" (खेलुमा) is a working name. Final trademark,
domain, and handle checks are still owed before any public lock; a
clean web/GitHub search is not legal clearance. Always pair the name
with the maker descriptor above — never shorten it, and never use
play-and-earn positioning (see §5).

## 2. Description draft — Hindi

> खेलुमा एक **गेम बनाने का टूल** है। तुम ब्राउज़र में अपना 2D
> प्लेटफ़ॉर्मर गेम बनाते हो, फिर उसका लिंक दोस्तों को भेजते हो —
> लिंक खोलते ही गेम चलता है, कुछ install नहीं करना, अकाउंट नहीं
> बनाना।
>
> **क्या-क्या है:**
>
> - हिन्दी-पहले एडिटर (English/Hinglish भी), टच और कीबोर्ड दोनों।
> - छह तैयार गेम — बारिश वाली गली (आसान), स्कूल की छत (आसान),
>   हवेली से भागो (मध्यम), मेले की रात (मध्यम), बाज़ार
>   सिक्का-दौड़ (कठिन), पहाड़ी रास्ता (कठिन) — खेलो, बदलो,
>   अपना बनाओ।
> - टाइल रंगो, सिक्के/चाबी/दरवाज़ा/दुश्मन/चेकपॉइंट लगाओ, बोर्ड पर
>   अपना संदेश लिखो।
> - "जब / अगर / तो" नियम कार्ड — कोड लिखे बिना नियम बनाओ।
> - लेवल जाँच (validator): मंज़िल तक रास्ता है या नहीं, चाबी दरवाज़े
>   से पहले है या नहीं — गलती हिन्दी में समझाई जाती है। ये अंदाज़ा है,
>   गारंटी नहीं; आख़िरी टेस्ट खुद खेलकर करो।
> - शेयर लिंक और एक-फ़ाइल HTML export — export किया गेम ऑफ़लाइन भी
>   चलता है और तुम्हारा है।
>
> **सच्ची सीमाएँ:** ये सिर्फ़ 2D प्लेटफ़ॉर्मर maker है — एक खिलाड़ी,
> एक लेवल एक बार में। 3D, ऑनलाइन multiplayer या Android/Steam export
> का कोई दावा नहीं है। काम तुम्हारे ब्राउज़र में save होता है, इसलिए
> तैयार गेम का export अपने पास रखो।
>
> **पैसा:** खेलुमा play-and-earn नहीं है। खेलने या गेम बनाने पर कोई
> इनाम, कैश-आउट या कमाई का वादा नहीं है। एडिटर मुफ़्त है (नीचे
> pricing note देखो)।

## 3. Description draft — English

> Kheluma is a **maker tool**: you build your own 2D platformer game
> in the browser, then send friends a link — opening it plays the
> game, with nothing to install and no account to create.
>
> **What's inside:**
>
> - Hindi-first editor (English/Hinglish too), touch and keyboard.
> - Six ready templates — Monsoon Lane (easy), School Rooftop
>   (easy), Escape the Haveli (medium), Night at the Mela (medium),
>   Bazaar Coin Run (hard), Mountain Path (hard) — play them,
>   change them, make them yours.
> - Paint tiles; place coins, keys, doors, enemies, checkpoints;
>   write your own signboard messages.
> - "Jab / Agar / Toh" (when / if / then) rule cards — rules without
>   writing code.
> - A level validator: is the goal reachable, is the key before the
>   door — problems are explained in Hindi. It is an approximation,
>   not a guarantee; the final test is always playing it yourself.
> - Share links and single-file HTML export — the exported game plays
>   offline and is yours to keep.
>
> **Honest limits:** this is a 2D platformer maker only — one player,
> one level at a time. No 3D, no online multiplayer, and no claim of
> Android/Steam export. Work saves in your browser, so keep an
> exported copy of finished games.
>
> **Money:** Kheluma is never play-and-earn. No prizes, no cash-out,
> no earnings promised for playing or making games. The editor is
> free (see the pricing note below).

Open source: MIT licence. Code is public on GitHub
(github.com/Kunal650/kheluma).

## 4. Screenshots — canvas scenes ban gaye, UI shots baaki hain

**Saaf baat: neeche wale 5 PNG asal render hain, mockup nahi.** Ye
`node tools/make-screenshots.mjs` se bante hain: asal
`src/renderer.js` ka `drawGame()` Node mein chalta hai, browser canvas
ki jagah script ka chhota software rasterizer hai (Node mein canvas
package nahi hai, aur koi dependency nahi jodi gayi). Gameplay shots
mein asal `src/sim.js` fixed scripted input se 120 tick chala hai
(right dabaye hue, tick 100–111 jump), isliye har baar bilkul wahi PNG
banta hai. Output game-pixel ka 2x hai (DPR=2 jaisa), 2x2 supersample
ke saath.

Ban gaye (`docs/assets/`):

1. `editor-monsoon-gali.png` (2304x896, 30,167 bytes) — बारिश वाली
   गली ka poora level editor-mode canvas mein (start marker dikhta
   hai, player nahi). **Ismein editor ki palette/buttons nahi hain** —
   wo DOM UI hai, Node mein render nahi hoti; caption mein "editor
   canvas" hi likhna hoga, "editor screen" nahi.
   Alt (Hindi): बारिश वाली गली तैयार गेम का पूरा लेवल एडिटर कैनवस में —
   सिक्के, काँटे, दुश्मन, चेकपॉइंट और मंज़िल का झंडा।
   Alt (English): The whole Monsoon Lane template level in the editor
   canvas — coins, spikes, an enemy, a checkpoint and the goal flag.
2. `gameplay-monsoon-gali.png` (1920x896, 24,482 bytes) — wahi level
   khelte hue, player jump ke beech hawa mein, 2 sikke liye hue.
   Alt (Hindi): बारिश वाली गली खेलते हुए — खिलाड़ी छलाँग के बीच हवा
   में, सिक्के और दुश्मन फ्रेम में।
   Alt (English): Playing Monsoon Lane — the player mid-jump, with
   coins and an enemy in frame.
3. `gameplay-haveli-escape.png` (1920x896, 33,321 bytes) — हवेली से
   भागो, chaabi aur darwaza frame mein.
   Alt (Hindi): हवेली से भागो खेलते हुए — बालकनी पर चाबी, आगे
   दरवाज़ा और दुश्मन।
   Alt (English): Playing Escape the Haveli — the key on the balcony,
   the door and an enemy ahead.
4. `gameplay-bazaar-coin-run.png` (1920x896, 26,337 bytes) — बाज़ार
   सिक्का-दौड़, mela theme (raat, jhoola/ferris wheel).
   Alt (Hindi): बाज़ार सिक्का-दौड़ खेलते हुए — मेले की रात, झूला और
   सिक्कों की कतार।
   Alt (English): Playing Bazaar Coin Run — a fairground night with a
   ferris wheel and rows of coins.
5. `gameplay-pahadi-rasta.png` (1920x896, 19,924 bytes) — पहाड़ी
   रास्ता, pahad theme.
   Alt (Hindi): पहाड़ी रास्ता खेलते हुए — बर्फ़ वाली चोटियाँ, सिक्के
   और चलता प्लेटफ़ॉर्म।
   Alt (English): Playing Pahadi Rasta — snow-capped peaks, coins and
   a moving platform.

**Jo abhi nahi ban paya (aur kyun):** editor ki poori screen (Hindi UI
+ palette), phone-width (360px) editor + touch buttons, rule-card
builder, validator ("जाँचो") result, share link / HTML export screen,
chhah templates ki gallery/list, aur cover image. Ye sab DOM HTML/CSS
hain ya text maangte hain (thumbnail card ka naam/credit bhi) — Node
rasterizer mein font nahi hai, isliye `fillText` jaan-boojh kar fail
hota hai taaki text ke bina koi nakli "card" na bane. Ye shots asal
browser se lene honge, aur phone wala shot real-phone test ke baad hi
sach hoga (wo test abhi UNTESTED hai). Caption mein ye nahi likhna hai
jo shot mein dikh nahi raha.

## 5. Tags (draft suggestions)

itch.io par lagane ke liye sujhaye gaye tags — abhi kuch lagaya nahi
gaya hai, kyunki page hi nahi bani:

- `game-maker`, `no-code`, `platformer`, `2d`, `hindi`,
  `level-editor`, `browser`, `html5`, `open-source`, `educational`,
  `beginner-friendly`, `offline`

Tags mein kabhi ye shabd nahi aayenge: earn, cash, prize, reward,
play-to-earn, real-money — Kheluma ek maker tool hai, kamai wala game
nahi.

## 6. Pricing note (draft — not for sale)

- **Editor: free forever**, single-file HTML export samet — koi
  export limit nahi, koi watermark nahi. Ye plan hai aur editor aaj
  bhi muft hai; is page draft se kuch bhi bikri par nahi hai.
- **Pack plan (sirf draft, not for sale):** aage kabhi optional
  asset/template packs ka plan hai — ₹199–499 per pack, bundle ₹999
  (roadmap figures, README se). Koi pack abhi bana/bika nahi hai,
  koi price page par set nahi hai, aur pilot gate se pehle koi pack
  launch nahi hoga. Agar kabhi pack aaye to pehle ek free sample
  pack aur saaf licence (plain language) hoga; original assets hi
  honge; apne games mein commercial use allowed hoga, raw pack ki
  resale nahi.
- Aaj ki sachai: **users 0, revenue ₹0, cost ₹0.** Koi sales, views
  ya download ka number is draft mein nahi hai kyunki aisa kuch hua
  hi nahi hai.

## 7. Launch se pehle ki shartein (checklist, abhi pending)

1. Founding-pilot gate pass (replies abhi awaited hain).
2. Real-phone test (FPS, tap targets, airplane-mode reload) — abhi
   UNTESTED.
3. Naam ki final trademark/domain/handle jaanch.
4. Upar wale screenshots asal build se capture + alt-text.
5. Page banana/publish karna Kunal ka decision hoga — ye draft us
   decision ki jagah nahi leta.
