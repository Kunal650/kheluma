# Kheluma — Share QR chhoti screen par (Wave 26, Task 191)

Wave 25 (`docs/SHARE-QR-SCAN-SIM.md`, Task 186) ka flag: share QR
ghane hain (starter templates par version 24–32), sabse ghana
pahadi-rasta 320 CSS px screen par ~2.09 CSS px/module, aur asal
phone camera scan **UNTESTED** hai. Ye task display sudhaarta hai
taaki chhoti screen par module jitna bada ho sake utna bada dikhe.
Encoder/payload nahi badla.

**Asal phone camera scan ab bhi UNTESTED hai.** Neeche ke number
CSS hisaab hain (Node tests mein pin), kisi asal phone, camera ya
doosri screen par scan karke nahi naape gaye. "Ab scan ho jayega"
ka daawa ye doc nahi karta — woh test pilot se pehle do asal
phone se karna baaki hai (neeche kadam diye hain).

## Pehle kya tha, ab kya hai

Pehle:

- `#share-qr` toolbar ki ek aam flex item thi; SVG sirf
  `max-width: 100%` se sikudta tha. Ghana QR container tak sikud
  jaata tha (320px phone par page padding ke baad container
  304px, pahadi-rasta module 304/153 = **1.99 CSS px**), lekin
  chhota (kam version) QR apne intrinsic size par atka rehta tha
  (scale 4 = 4 CSS px/module, chahe screen mein jagah ho).
- Bada karke dekhne ka koi raasta nahi tha.

Ab (`index.html`, `styles.css`, `src/app.js`, `src/qr.js`):

1. **Inline QR poori chaudaai, kinare tak.** `#share-qr` apni
   poori row leta hai (`flex: 1 1 100%`) aur 560px tak ki screen
   par page padding ke paar edge-to-edge jaata hai (negative
   margin + utni hi zyada chaudaai). SVG
   `width: min(100%, 560px)` hai, isliye chhota QR bhi container
   tak phailta hai, sirf ghana sikudta nahi.
2. **Tap-to-zoom bada view.** QR par tap ya "🔍 QR बड़ा करो"
   button se poori screen safed overlay khulta hai: QR
   `min(100vw, calc(100dvh - 112px))` chauda (112px hint +
   band-button ke liye), neeche Hindi hint ("दूसरे फ़ोन के
   कैमरे से स्कैन करो। रोशनी बढ़ा लो, फ़ोन स्थिर रखो।") aur
   48px band-button. Band: button, khaali safed hisse par tap,
   ya Escape. Khulne par focus band-button par, band hone par
   wapas zoom button par (`wireShareQrZoom` in `src/qr.js`).
   Portrait phone par bada view ka module inline jitna hi hai
   (dono poori chaudaai lete hain) — fayda size ka nahi, saaf
   safed screen ka hai: aas-paas ke button/scroll nahi, quiet
   zone ke paar bhi safed, aur scan karne wale ko hint dikhta
   hai. Landscape/short screen par unchaai seema banti hai.
3. **Quiet zone sahi aur pin hai.** SVG mein har taraf 4 module
   ka safed kinara (`QR_QUIET_ZONE_MODULES`, QR spec), safed
   background, koi border/crop nahi. Edge-to-edge jaane se bhi
   kinara SVG ke andar rehta hai, isliye kata nahi.
4. **Hisaab pure function mein hai.** `qrDisplayPlan()` /
   `qrModulePx()` (`src/qr.js`) styles.css ke niyamo ka wahi
   hisaab dete hain; tests dono ko ek-doosre se pin karte hain
   taaki CSS aur hisaab chupchaap alag na ho jaayein.

## Number (CSS px/module, quiet zone samet)

| Template | Version | Kul modules | 320px pehle (304 container) | 320px ab (edge-to-edge / bada view) | 360px pehle (344) | 360px ab (360) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| school-ki-chhat | 24 | 121 | 2.51 | 2.64 | 2.84 | 2.98 |
| monsoon-gali | 25 | 125 | 2.43 | 2.56 | 2.75 | 2.88 |
| mela-ki-raat / haveli-escape | 27 | 133 | 2.29 | 2.41 | 2.59 | 2.71 |
| bazaar-coin-run | 29 | 141 | 2.16 | 2.27 | 2.44 | 2.55 |
| pahadi-rasta | 32 | 153 | 1.99 | 2.09 | 2.25 | 2.35 |

Chhote game par fayda zyada hai, kyunki pehle woh phailta hi nahi
tha: version 10 ka QR (57 modules, kul 65) pehle 260px par
4.00 CSS px/module tha, ab 320px screen par poori chaudaai lekar
4.92; version 5 (kul 45 modules) 4.00 se 7.11. Ghana QR par
fayda ~5% hai (padding wapas mili) — asal ghanaapan payload se
hai, display se woh khatm nahi hota. Camera screen ke physical
pixel dekhta hai: DPR 2 par ye number dugne device px/module
hain (pahadi-rasta 320px par 4.18), jaisa Task 186 ne naapa tha.

## Error-correction level review — M hi rakha, kyun

Encoder byte mode, EC level **M** hai (lagbhag 15% codeword
galti sudhaar ki nominal capacity; L ~7%, Q ~25%, H ~30% —
ye QR spec ke aam nominal anupaat hain, hamare naape hue nahi).

- **L par jaane se** wahi payload kam version mein aayega
  (module bade), lekin sudhaar capacity lagbhag aadhi reh
  jayegi. Screen scan saaf hota hai (print ki tarah kata-phata
  nahi), isliye L chal sakta hai — par glare, blur aur kam
  roshni mein M ki extra capacity kaam aa sakti hai. Kaunsi
  baat zyada mayne rakhti hai, ye bina asal phone scan test ke
  pata nahi chalega.
- **Q/H par jaane se** version aur badhega, module aur chhote —
  chhoti screen ki samasya aur bigdegi. Saaf screen ke liye
  itni robustness ki zaroorat ka koi saboot nahi hai.
- Level badalna sirf ek number nahi hai: encoder ki EC table
  (har version ke block/EC codeword), format bits, share-link
  QR limit (2331 bytes M par hai), share-card/thumbnail ke
  module hisaab aur independent decoder (`tools/verify-poster-qr.mjs`)
  — sab badalna aur dobara verify karna padega.

**Faisla: abhi M hi.** Pehle display se jo mil sakta tha woh
liya (koi robustness khoye bina). Asal phone scan test mein
agar ghane QR (khaas pahadi-rasta) baar-baar fail hon, tab L
ka prayog alag task mein, poori re-verification ke saath,
socha jaaye — andhere mein level nahi badla jayega.

## Asal phone test (baaki hai — UNTESTED)

Pilot se pehle, do asal phone se:

1. Phone A par pahadi-rasta (sabse ghana) share karo; inline QR
   aur bada view dono Phone B ke camera se scan karo — sahi
   link khule, game chale.
2. Wahi kam roshni aur zyada roshni (glare) mein dohrao; doori
   badha-ghata kar dekho kahan scan rukta hai.
3. Chhoti screen (320 CSS px ke aas-paas) mile to usi par
   khaas taur par dekho; na mile to ye seema note karo.
4. Jo fail ho, woh sach likho (kaunsa template, inline ya bada
   view, doori/roshni) — tabhi EC level wala faisla dobara
   khulega.

Run: `node --test test/share-qr-small-screen.test.mjs`
