# खेलुमा Checklist — B&W Print Sim (Task 233)

> **सच वाली बात — UNTESTED:** असली print अभी **UNTESTED** है। यह
> दस्तावेज़ printer के बिना की गई **simulation (sim)** की report है:
> तीनों checklist pages के print CSS को पढ़कर और रंगों का हिसाब
> लगाकर जाँचा गया है, काग़ज़ पर कुछ नहीं छपा। **sim PASS hone se
> print PASS nahi hota** — toner, काग़ज़, printer वाले computer की
> असली Hindi font और एक-page fit सिर्फ़ असली print से सच होंगे।
> असली print की तैयारी और PASS/FAIL मापदंड
> `docs/PILOT-CHECKLIST-PRINT-TEST-HINDI.md` में हैं; वहाँ की नतीजा
> तालिका अभी पूरी UNTESTED है और इस sim से वह नहीं बदलती।
> खेलुमा pilot test है — अभी **users 0, revenue ₹0, cost ₹0, pilot
> gate 0/10**, और यह play-and-earn बिल्कुल नहीं है। Checklist छप
> जाने से न pilot gate बढ़ता है, न कोई फ़ोन जाँच PASS होती है।

## किन pages की जाँच हुई

1. `pilot-phone-checklist.html` — pilot दिन असली फ़ोन की 10 जाँचें
   (tick-box 10)। इसका print CSS पहले ही सुधरा हुआ था; sim में एक
   बची हुई कमी मिली (नीचे)।
2. `pilot-day-checklist.html` — pilot दिन का क्रम, पहले/शुरू/बीच/
   बाद + backup plan (tick-box 29)।
3. `pilot-score-sheet.html` — एक creator की score sheet, consent,
   gate tick-box और लिखने की lines (tick-box 45)।

तीनों inline CSS/JS only हैं — कोई बाहरी file, font, image या link
नहीं, इसलिए बिना internet के भी खुलते और print होते हैं। Sim
`test/checklist-bw-print-sim.test.mjs` में है और हर बार test suite
के साथ चलता है, ताकि print CSS फिर से हल्का/छोटा/clip वाला न हो
जाए।

## Sim का तरीका (क्या नापा गया)

- **रंग → B&W contrast:** B&W printer रंग को grey बनाता है, इसलिए
  हर print रंग का सफ़ेद काग़ज़ पर contrast नापा गया (WCAG relative
  luminance से)। मापदंड: text कम से कम 7:1, border/लकीर कम से कम
  4.5:1, background सिर्फ़ सफ़ेद — ताकि browser की "Background
  graphics" setting बंद हो तो भी कोई जानकारी न खोए। Screen के
  हलके रंग print में override हुए हैं या नहीं, यह भी pin है।
- **Tick-box size:** print में tick का font-size नापा गया। ☐ glyph
  लगभग 0.7em चौड़ा होता है (font पर निर्भर, इसलिए यह अंदाज़ा है) —
  16pt पर लगभग 4mm, पुराने 12.5pt पर लगभग 3.1mm।
- **Overflow/clip:** `@page` size/margin से छपने वाली चौड़ाई
  (A4 = 210mm चौड़ा), तय column चौड़ाइयों का जोड़, table fixed
  layout, grid column का सिकुड़ना (`minmax(0, 1fr)`), लंबे शब्द का
  wrap (`overflow-wrap: break-word`) और sheet पर
  `break-inside: avoid` **न** होना (वह content को काट सकता है या
  खाली page दे सकता है)।
- **Hindi font fallback:** कोई font embed नहीं है, इसलिए print
  font stack जाँचा गया — `system-ui`, फिर "Noto Sans Devanagari",
  "Nirmala UI" (Windows की Devanagari font), "Segoe UI", आख़िर में
  generic `sans-serif`; साथ में `lang="hi"` और utf-8 charset।
  किसी एक font के न होने पर browser अगले पर गिरता है; tofu (□)
  तभी आएगा जब छापने वाले computer पर कोई Hindi font ही न हो —
  वह असली print में ही दिखेगा।
- **Page break:** sheet टूट सकती है, पर head, box और table की
  पंक्ति (या day checklist की हर tick वाली line) बीच से नहीं
  टूटती; table का header (`thead`) हर page पर दोहराता है।
- **रंग पर निर्भर जानकारी:** emoji वाली हर heading में शब्द भी हैं
  (emoji B&W में grey या □ बने तो भी मतलब शब्द से बचता है), सच
  board (users 0, pilot gate 0/10) और UNTESTED सच तीनों pages पर
  छपा है।

## क्या मिला और क्या ठीक हुआ

Phone checklist पहले से ठीक थी (काले/grey रंग, 16pt tick, fixed
table) — सिर्फ़ **table की लकीर** screen वाली हलकी रह गई थी
(contrast लगभग 1.5:1), B&W में पंक्तियाँ ग़ायब जैसी हो सकती थीं
और गोला ग़लत पंक्ति में जा सकता था। अब वह गहरी grey है।

Day checklist और score sheet में पुराना pattern था; sim में ये
असली कमियाँ मिलीं और print CSS में ठीक हुईं (screen का रंग-रूप
नहीं बदला):

| कमी (fix से पहले) | B&W / pen पर असर | Fix |
| --- | --- | --- |
| Box/table border हलकी (लगभग 1.5:1), safe box की सुनहरी border (लगभग 2:1), score sheet की लिखने वाली blank/line लकीर (लगभग 2.6:1), sheet की हरी border (लगभग 3.4:1) | B&W में box, पंक्तियाँ और लिखने की जगह ग़ायब जैसी; score sheet का असली काम ही लिखना है | सारे print रंग काले/गहरे grey (border कम से कम 4.5:1, text कम से कम 7:1), background सिर्फ़ सफ़ेद |
| Safe (consent/नियम) box की पहचान सिर्फ़ सुनहरे रंग से | B&W में बाक़ी box से अलग नहीं पहचाना जाता | Safe box की border print में मोटी + heading शब्दों में; honest (सच board) box dashed ही रहता है |
| Tick-box 12.5pt (glyph अंदाज़न 3.1mm) | Pen का tick चौकोर से बाहर, बग़ल के शब्द पर | Tick-box 16pt (glyph अंदाज़न 4mm), phone checklist जितना ही |
| Sheet पर `break-inside: avoid` | Content एक page से लंबा हो तो कुछ browser काट (clip) सकते हैं या खाली page दे सकते हैं — FAIL छिप जाता | Sheet टूट सकती है; head/box/पंक्ति नहीं टूटती, table header दोहराता है — दो page आएँ तो साफ़ दिखेगा |
| Day: grid column `1fr 1fr` (सिकुड़ नहीं सकता); Score: table auto layout, 52mm लंबी blank, `nowrap` वाले खाने | लंबा शब्द/blank column को page से बाहर धकेल सकता था | Day: `minmax(0, 1fr)` + wrap; Score: table fixed layout, blank अपने खाने से बाहर नहीं (`max-width: 100%`), खाने wrap होते हैं |
| Print font stack में Windows की Devanagari font नहीं थी | Windows computer पर Hindi fallback कमज़ोर | Print stack में "Nirmala UI" जोड़ा (तीनों pages) |

एक बात sim ने **नहीं** बदली: score sheet के footer में "असली
print UNTESTED" वाली line नहीं है (बाक़ी दोनों pages पर है) — यह
CSS की कमी नहीं, छपे शब्द की बात है, इसलिए इस task में सिर्फ़
नोट किया गया है; जोड़ना हो तो अलग से तय करके जोड़ो, और तब भी
असली print UNTESTED ही रहेगा जब तक काग़ज़ न छपे।

## Sim क्या साबित नहीं करता

- असली printer पर एक ही A4 page आएगा या दो — यह font metrics,
  printer margin और scale पर निर्भर है; sim सिर्फ़ clip का रास्ता
  बंद करता है, fit की गारंटी नहीं देता। दो page आएँ तो वह FAIL
  है, shrink करके एक page मत बनाओ।
- Tick-box काग़ज़ पर सच में कितने mm छपा और pen आराम से लगता है
  या नहीं — glyph का 0.7em अंदाज़ा है, ruler और pen trial असली
  print में होगा।
- छापने वाले computer की Hindi font मात्राएँ/नुक़्ता सही छापती है
  या नहीं (फ़ोन, ग़लती, ज़रूरत, हवाई-जहाज़, उँगली) और emoji □
  बनता है या नहीं।
- Toner/ink की हालत, धुंधली/फैली स्याही, सफ़ेद धारियाँ (banding),
  कम रोशनी में पढ़ना, A5 पर छोटा छपना — सब असली print की बातें
  हैं, हर एक अलग पंक्ति में नोट होगी।

## सच board

- असली print: **UNTESTED** — तीनों pages का, A4/A5, रंगीन/B&W,
  PDF और दूसरे printer समेत। Sim के नतीजे को print का PASS मत
  लिखो और किसी को "checklist print जाँचा हुआ है" मत कहो।
- Users **0** · revenue **₹0** · cost **₹0** · pilot gate **0/10** ·
  यह play-and-earn नहीं है। Print या sim से pilot gate नहीं बढ़ता
  और कोई फ़ोन जाँच PASS नहीं होती।
- किसी page पर email/phone नहीं छपा है, क्योंकि कोई सम्पर्क
  confirm नहीं है — print test में भी कोई सम्पर्क हाथ से लिखकर
  "official" मत बनाओ।
- कोई पेज payment, OTP या personal जानकारी माँगे तो वह खेलुमा
  नहीं है — बंद कर दो, और वह बात नोट करो।
