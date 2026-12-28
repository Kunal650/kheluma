# Kheluma — Share QR Scan Simulation (Wave 25, Task 186)

Wave 24 (Task 182, share frame v2) ke baad sab 6 starter templates
ke share link ek QR code mein fit hote hain
(`docs/SHARE-COMPRESSION.md`). Ye doc + `test/share-qr-scan-sim.test.mjs`
verify karte hain ki woh QR asal mein **encode → decode round-trip**
mein wahi link wapas deta hai, aur chhote size / blur / noise /
low-contrast / misalignment / CSS-shrink jaisi degradation ke
software simulation mein bhi exact decode hota hai.

**Asal phone camera scan: UNTESTED.** Ye sab Node par chala
software simulation hai. Koi asal phone, camera, print ya doosri
screen istemaal nahi hui. Kheluma ke users abhi 0 hain, revenue
₹0 hai, pilot gate 0/10 hai — ye test sirf ye kehta hai ki QR ke
modules sahi bane hain aur ek crude scan model mein padhe ja
sakte hain. "Phone se scan ho jayega" ka daawa ye doc **nahi**
karta; woh test pilot se pehle asal phone par karna baaki hai.

Run: `node --test test/share-qr-scan-sim.test.mjs` (11 tests)

## Method — encoder khud ko verify nahi karta

- Encode: `encodeShareLink(game, base)` (`src/share.js`) →
  `encodeQR(url)` / `qrToSVG(url, { scale: 4 })` (`src/qr.js`,
  byte mode, EC level M, smallest fitting version). Scale 4 wahi
  hai jo `src/app.js` share handler istemaal karta hai.
- Decode: `decodeQrModules()` / `parsePosterQrSvg()` from
  `tools/verify-poster-qr.mjs` — ye decoder jaan-boojhkar
  `src/qr.js` import **nahi** karta (Wave 19, Task 157). Format
  information (dono copies, BCH), mask ulta, zigzag codewords,
  de-interleave, Reed-Solomon syndrome, byte-mode payload aur
  EC/11 padding — sab spec ke hisaab se dobara padha jaata hai.
- Poori chain assert hoti hai: decoded text === exact share URL,
  aur `decodeShareHash(decoded)` se wahi game milta hai
  (`gameHash` match). SVG artifact bhi parse hokar (quiet zone
  4 modules, pitch 4) exact decode hota hai.
- Scan sim: module grid ko grayscale raster (0 = kaala, 1 = safed,
  quiet zone samet) banakar degradation lagayi jaati hai — 3×3 box
  blur, seeded deterministic noise, low contrast (dark/light
  levels sikodkar), sub-pixel sampling shift, area-average
  downscale — phir module centers bilinear-sample karke threshold
  0.5 par grid wapas banayi jaati hai aur independent decoder ko
  di jaati hai. Ek bhi module galat sample ho to test fail hai.

## Measured sizes (pinned in the test)

Base URL `https://kunal650.github.io/kheluma/` samet. Encoding
deterministic hai; ye exact numbers test mein pin hain taaki koi
template/codec badlaav QR ko chupchaap aur ghana (dense) na bana de.

| Template | URL bytes | QR version | Modules | SVG @scale 4 | CSS px/module @360 | @320 | Device px/module @320, DPR 2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| school-ki-chhat | 884 | 24 | 113×113 | 484px | 2.98 | 2.64 | 5.29 |
| monsoon-gali | 980 | 25 | 117×117 | 500px | 2.88 | 2.56 | 5.12 |
| mela-ki-raat | 1,065 | 27 | 125×125 | 532px | 2.71 | 2.41 | 4.81 |
| haveli-escape | 1,067 | 27 | 125×125 | 532px | 2.71 | 2.41 | 4.81 |
| bazaar-coin-run | 1,193 | 29 | 133×133 | 564px | 2.55 | 2.27 | 4.54 |
| pahadi-rasta | 1,515 | 32 | 145×145 | 612px | 2.35 | 2.09 | 4.18 |

Budgets enforced: version ≤ 32, size ≤ 145 modules (current max —
isse aage badhna ho to pehle asal phone scan test + ye doc update),
aur 320 CSS px / DPR 2 par ≥ 4.0 device px per module. Kaale
modules ka anupaat sab mein 49–51% hai.

**Flag:** ye QR ghane hain. Poster wala QR (sirf homepage URL)
version ~3 ka hota hai; share QR poora game le jaata hai isliye
version 24–32 hai. Sabse ghana pahadi-rasta hai: 320 CSS px chaudi
screen par sirf ~2.09 CSS px/module (DPR 2 par 4.18 device px).
Camera screen ke physical pixels dekhta hai, CSS pixels nahi,
isliye device-px wala number zyada mayne rakhta hai — lekin asal
phone par doori, brightness aur focus ke saath ye scan hota hai
ya nahi, ye **abhi pata nahi** (UNTESTED).

## Simulation results — passing envelope (sab 6 templates, exact decode)

- Saaf haal: 2, 3 aur 4 px/module — sab exact.
- Blur + noise: 3 px/module par 2 box-blur pass + ±0.05 noise
  (sabse kamzor module ka threshold-margin ~0.055); 4 px par
  2 blur pass + ±0.08 noise; 3 px par 1 blur pass + ±0.15 noise.
- Misalignment: 3 px/module par 0.5px sampling shift + blur;
  4 px par 1px (quarter-module) shift + blur + ±0.08 noise.
- Low contrast: 2 px par dark 0.20 / light 0.80 + ±0.05 noise;
  3 px par 0.25/0.75 + blur + ±0.05 noise.
- CSS-shrink downscale: scale-4 SVG raster ko 640px (320 CSS ×
  DPR 2) aur 560px (280 CSS × DPR 2) tak sikodkar, phir blur +
  ±0.05 noise — sab exact.
- Format redundancy: format information ki ek copy ka bit kharab
  karne par doosri copy se exact decode (`formatCopiesOk = 1`);
  dono copies kharab karne par named error `QR_FORMAT_BCH` —
  chupchaap PASS kabhi nahi.
- Corruption detection: beech ka ek data module flip karne par
  Reed-Solomon syndrome fail hota hai (`rsOk = false`); beech mein
  16×16 safed patch (sticker/scratch jaisa) lagane par decoder
  named error deta hai, saaf PASS nahi.
- Occlusion EC budget: 16×16 center patch per-block zyada se
  zyada 2–4 codewords chhoota hai, jabki EC level M ki theoretical
  correction capacity floor(28/2) = 14 codewords/block hai
  (interleaving nuksaan ko sab blocks mein phaila deta hai;
  20×20 patch par bhi worst 5/14 measured tha). **Ye sirf budget
  ginati hai** — hamara decoder error correction karta hi nahi,
  isliye ye "asal scanner sudhaar lega" ka saboot nahi hai. Patch
  alignment pattern ko bhi chhoo sakta hai, jo asal scanner ki
  grid-detection ke liye alag risk hai.

## Measured boundary — jahan sim fail hota hai

Ye numbers doc ke liye measured hain, test mein assert **nahi**
hain (kal ko encoder behtar ho to test isliye fail na ho ki cheez
sudhar gayi):

- 2 px/module + 1 blur pass: sab fail (1,575–2,676 module
  galtiyaan). Sim ka blur module se chauda hai; asal scanner
  adaptive threshold + EC correction istemaal karta hai, jo yahan
  model nahi hota — isliye ye "phone par fail hoga" ka saboot
  bhi nahi hai, sirf sim ki seema hai.
- 3 px/module + 3 blur pass: sab fail (70–121 module galtiyaan);
  2 blur pass + ±0.10 noise pass hota hai lekin margin sirf
  ~0.005–0.009 — kinare par.
- 3 px/module par 1px shift (module ka teesra hissa): fail.
  Asal scanner grid dobara align karta hai; sim alignment pehle
  se perfect maanta hai aur shift ko galti ginata hai.
- Downscale ko CSS px par hi rokna (320px raster + blur + noise):
  bazaar-coin-run mein 8 aur pahadi-rasta mein 494 module
  galtiyaan; 280px par aur bura. Ye isliye zyada pessimistic hai
  kyunki camera CSS pixels nahi, physical device pixels dekhta
  hai (DPR 2 par wahi screen 640 device px hai, jo pass hota
  hai). Phir bhi: bahut chhoti screen + kam DPR par pahadi-rasta
  sabse pehle risk mein aayega.

## Sim kya model NAHI karta

- Finder-pattern khoj, perspective/rotation correction, autofocus,
  motion blur, glare/reflection, screen brightness, print quality
  aur kagaz ka phailna (ink bleed).
- Asal scanner ki Reed-Solomon error **correction** aur adaptive
  thresholding (sim dono taraf se crude hai: alignment perfect
  maanta hai, lekin ek module galti par bhi fail kar deta hai).
- Doosri screen se scan (moiré, refresh), kam roshni, sasta
  camera — sab asal-phone wale sawaal hain.

## Baaki kaam (pilot se pehle)

1. Asal phone scan test: do phone, screen-to-screen, haath ki
   doori, kam brightness — khaaskar pahadi-rasta (v32). Poster
   ke liye steps `docs/POSTER-QR-SCAN-TEST-HINDI.md` mein hain;
   share QR ke liye wahi tareeka, har template par.
2. Agar pahadi-rasta asal phone par atke: QR ko bada dikhana
   (tap-to-enlarge / full-screen QR) sabse sasta ilaaj hai;
   link aur chhota karna (version ghataana) doosra raasta hai.
   Dono abhi kiye nahi gaye hain — pehle asal scan ka saboot.
