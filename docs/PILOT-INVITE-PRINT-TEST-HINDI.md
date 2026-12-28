# खेलुमा Pilot Invite — असली Print Test (Wave 21, Task 169)

> **सच वाली बात — UNTESTED:** `pilot-invite.html` का **असली print अभी तक
> नहीं हुआ है** — न A4 पर, न A5 पर, न रंगीन (colour), न काले-सफ़ेद
> (black & white)। नीचे लिखे size/margin page के print CSS से पढ़े गए
> हैं, छपे काग़ज़ पर नापे **नहीं** गए। जब तक Kunal या tutor नीचे वाले
> कदम असली printer पर करके नतीजा तालिका में न लिख दे, इस test को
> PASS मत लिखो और किसी को "print जाँचा हुआ है" मत कहो।
> खेलुमा pilot test है — अभी **users 0, revenue ₹0**, और यह
> play-and-earn बिल्कुल नहीं है।

यह दस्तावेज़ तीन print pages के लिए है:

| Page | काम | Print CSS में तय size |
| --- | --- | --- |
| `pilot-invite.html` | tutor/creator को देने वाला 1-page invite | A4, `@page` margin 10mm, QR 46mm चौड़ा |
| `poster.html` | class/dukaan/notice board पर लगाने वाला poster | A4, `@page` margin 10mm, QR 92mm चौड़ा |
| `print-qr.html` | अपना share link paste करके बड़ा QR छापना | A4, `@page` margin 12mm, QR 110mm चौड़ा |

QR scan की अलग गहरी जाँच `docs/POSTER-QR-SCAN-TEST-HINDI.md` में है —
यह दस्तावेज़ **छपाई** (काग़ज़, margin, रंग, font, QR का छपा size) की
जाँच है। दोनों अलग-अलग PASS/FAIL लिखो; एक का PASS दूसरे का PASS नहीं है।

## Print checklist — छापने से पहले

### 1. काग़ज़ का size — A4 ही तय है, A5 तय नहीं है

- [ ] तीनों pages के print CSS में सिर्फ़ **`@page { size: A4; }`** लिखा
  है। **A5 के लिए कोई अलग layout नहीं बना है।**
- [ ] इसलिए पहली और मुख्य जाँच **A4 (210 × 297 mm)** पर करो।
- [ ] A5 पर छापना हो तो वह **अलग, अतिरिक्त जाँच** है — A4 वाला PASS
  A5 पर लागू नहीं होगा। A5 पर "fit to page" से पूरा page ~71% छोटा हो
  जाएगा: invite का QR 46mm से घटकर ~33mm रह जाएगा और invite का मुख्य
  text 10.5pt से घटकर ~7.5pt — पढ़ने में मुश्किल हो सकता है। यह हिसाब
  है, नापा हुआ नतीजा नहीं; A5 छापो तो असली नाप और पठनीयता (readability)
  तालिका में अलग लिखो।
- [ ] Printer में काग़ज़ वही डालो जो print dialog में चुना है — dialog
  में A4 और tray में कोई और size हो तो margin कट सकता है।

### 2. Scale और margin

- [ ] Print dialog में scale **100%** रखो। "Fit to page" / "Shrink to
  fit" **बंद** रखो, वरना QR और text दोनों तय size से छोटे छपेंगे और
  नाप का test बेकार हो जाएगा।
- [ ] Browser के **headers/footers बंद** करो (तारीख़/URL/page number
  काग़ज़ पर न छपे) — ये invite का हिस्सा नहीं हैं।
- [ ] Margin: invite और poster में `@page` margin **10mm**, print-qr
  में **12mm** तय है। छपने के बाद scale/ruler से नापो: काग़ज़ के किनारे
  से हरी border (invite/poster) तक की दूरी चारों तरफ़ लगभग बराबर होनी
  चाहिए। किसी तरफ़ border कटा हो या बहुत पास हो तो FAIL नोट करो —
  कुछ printer किनारे के कुछ mm छाप ही नहीं पाते (non-printable area)।
- [ ] Invite/poster **एक ही page** पर आना चाहिए (`break-inside: avoid`
  लगा है)। दूसरा ख़ाली या आधा page निकले तो FAIL है — printer, scale
  और काग़ज़ का size नोट करो।
- [ ] ऊपर की toolbar ("Print karo" button वाली पट्टी) काग़ज़ पर **नहीं**
  आनी चाहिए (`.no-print` से छिपी है)। आ जाए तो FAIL है।
- [ ] Invite के अंदर की padding print में 5mm/6mm/4mm (ऊपर/बग़ल/नीचे)
  तय है — text हरी border से चिपका या border के बाहर निकला हो तो FAIL।

### 3. QR का छपा size और scan distance

- [ ] छपने के बाद QR को ruler से नापो (सफ़ेद quiet zone समेत पूरा
  चौकोर): invite **~46mm**, poster **~92mm**, print-qr **~110mm** होना
  चाहिए (scale 100% पर)। 2–3mm से ज़्यादा फ़र्क़ हो तो scale/printer
  setting नोट करो — वह print तय size का नहीं है।
- [ ] QR के चारों ओर **सफ़ेद किनारा (quiet zone) पूरा** दिखना चाहिए,
  कटा या border/text से चिपका न हो। Quiet zone कटे तो सही QR भी scan
  नहीं होता।
- [ ] QR के काले चौकोर (modules) **साफ़, अलग-अलग** दिखें — स्याही
  फैली/धुंधली हो, हल्की grey हो, या बीच में सफ़ेद धारियाँ (banding)
  हों तो FAIL नोट करो। Toner/ink कम हो तो पहले वह ठीक करके दोबारा छापो।
- [ ] Scan distance की जाँच (हाथ में पकड़े invite के लिए): फ़ोन
  **~15cm, ~25cm और ~30cm** से scan करके देखो। Poster के लिए
  **~30cm, ~50cm और ~80cm** से। ये जाँच की दूरियाँ हैं, गारंटी नहीं —
  invite का QR poster से आधा है, इसलिए invite दूर से scan न हो तो वह
  अपने-आप FAIL नहीं है; असली सवाल यह है कि **हाथ में पकड़ी दूरी
  (~15–25cm) पर invite आराम से scan होता है या नहीं**।
- [ ] हर scan में camera preview का link अक्षर-अक्षर पढ़ो — invite और
  poster पर ठीक `https://kunal650.github.io/kheluma/` होना चाहिए, और
  वही link QR के नीचे छपा भी है, दोनों मिलाओ। Preview पढ़े बिना link
  मत खोलो। (print-qr पर वही link होना चाहिए जो paste किया था।)
- [ ] QR के नीचे छपा link (`printed-link`) पूरा पढ़ा जा सके — invite
  पर यह 9.5pt है, सबसे छोटा text यही है; यह न पढ़ा जाए तो FAIL नोट करो,
  क्योंकि scan न होने पर यही backup रास्ता है।

### 4. रंग — काले-सफ़ेद print में क्या होगा

Pages रंगीन बने हैं (हरी border `#2e9e5b`, हरी headings `#1c6b3c`,
invite के safeguarding box की सुनहरी border `#d8b25c`), लेकिन pilot
में ज़्यादातर print काले-सफ़ेद ही होगा — इसलिए **B&W print ही मुख्य
जाँच है**, रंगीन अतिरिक्त।

- [ ] **काला-सफ़ेद (grayscale/black & white) print करके देखो:** सारा
  text गहरा और साफ़ पढ़ा जाना चाहिए। हरी headings B&W में गहरी grey
  बनेंगी — हल्की पड़कर पढ़ने में मुश्किल हों तो FAIL नोट करो।
- [ ] Invite के दो box — safeguarding (सुनहरी border) और सच board
  (हरी dashed border) — B&W में भी **अलग-अलग पहचाने** जाने चाहिए।
  सुनहरी border B&W में बहुत हल्की पड़ सकती है; box ग़ायब जैसा लगे तो
  FAIL नोट करो (यह असली risk है, अंदाज़ा नहीं — छापकर ही पता चलेगा)।
- [ ] Background रंगों पर भरोसा मत करो: pages में `print-color-adjust`
  नहीं लगा है, इसलिए browser की "Background graphics" setting बंद हो
  तो हल्के background (invite के box के अंदर के रंग) छपेंगे ही नहीं।
  Invite के print CSS में box के background सफ़ेद ही तय हैं, इसलिए
  invite को इससे फ़र्क़ नहीं पड़ना चाहिए — फिर भी दोनों setting
  (background on/off) में एक-एक print करके फ़र्क़ नोट करो।
- [ ] Poster के step number वाले हरे गोले (badge): background न छपे तो
  सफ़ेद अंक सफ़ेद काग़ज़ पर ग़ायब हो सकते हैं। B&W print में अंक दिखते
  हैं या नहीं, यह ख़ास तौर पर देखो और नोट करो।
- [ ] QR हर हाल में **काला-सफ़ेद** ही छपना चाहिए (QR SVG काला `#000`
  है)। रंगीन print में भी QR रंगीन/हल्का न हो।
- [ ] रंगीन print करो तो वह अलग पंक्ति में नोट करो — रंगीन PASS से
  B&W PASS नहीं बनता।

### 5. Hindi font — Devanagari सही छपा या नहीं

Pages में कोई font embed नहीं है — font stack है
`system-ui, "Noto Sans Devanagari", "Segoe UI", sans-serif`, यानी छापने
वाले computer पर जो Hindi font है, वही इस्तेमाल होगा। इसलिए हर नए
computer/printer पर यह जाँच दोबारा ज़रूरी है।

- [ ] सारी Hindi **Devanagari में** छपी हो — टूटे अक्षर, ख़ाली चौकोर
  (□ tofu box) या उल्टी मात्राएँ दिखें तो FAIL है।
- [ ] मात्राएँ और संयुक्ताक्षर जाँचो: "खेलुमा", "प्रिय tutor / creator",
  "शुरुआती", "मौजूदगी", "इजाज़त" — ि की मात्रा सही अक्षर पर, शिरोरेखा
  (ऊपर की लाइन) टूटी न हो।
- [ ] नुक़्ता वाले अक्षर जाँचो: "फ़ोन", "फ़र्क़" जैसा कोई शब्द — फ़ का
  बिंदु दिखना चाहिए, ग़ायब हो तो font की कमी नोट करो।
- [ ] Emoji (🎮 📷 🛡️ 🙏) B&W print में काले-सफ़ेद निशान बन सकते हैं
  या कुछ computer पर □ दिख सकते हैं। Emoji न दिखे तो invite बेकार
  नहीं होता, पर नोट ज़रूर करो — ख़ासकर अगर उसकी जगह ख़ाली चौकोर आए।
- [ ] सबसे छोटा text पढ़कर देखो: invite का footer (9.5pt), सच board
  और safeguarding box (10.5pt)। Tutor/creator बिना आँखें सिकोड़ें पढ़
  पाए, यही असली कसौटी है — हो सके तो किसी दूसरे व्यक्ति से पढ़वाकर देखो।

## असली test steps — Kunal / tutor के लिए (~15 मिनट)

**चाहिए:** computer या फ़ोन जिस पर `pilot-invite.html` खुले, एक printer
(घर का, school का या दुकान का — जहाँ असल में छपेगा, वही सबसे अच्छा),
A4 काग़ज़, ruler/scale, और scan के लिए एक फ़ोन। 18 साल से कम साथी
guardian/tutor की मौजूदगी में जाँच करें। Print का ख़र्च जो भी हो, वह
नोट करो — खेलुमा का cost board अभी ₹0 है, print ख़र्च उससे अलग सच है,
छिपाओ मत।

1. **पहला print — invite, A4, काला-सफ़ेद:** `pilot-invite.html` खोलो,
   **Print karo** दबाओ (या Ctrl/Cmd+P)। Dialog में: काग़ज़ **A4**,
   scale **100%**, रंग **Black & white / Grayscale**, headers/footers
   **बंद**। एक copy छापो।
2. **काग़ज़ हाथ में लेकर checklist चलाओ:** ऊपर के खंड 2–5 एक-एक करके
   टिक करो — एक page आया? toolbar नहीं आई? border चारों तरफ़ पूरी है?
   QR नापा (~46mm)? Hindi साफ़ है? दोनों box पहचाने जाते हैं? सबसे
   छोटा text पढ़ा जाता है?
3. **Scan करो:** फ़ोन camera से ~15cm, फिर ~25cm, फिर ~30cm से QR scan
   करो। Preview का link छपे link से मिलाओ, फिर खोलकर देखो कि खेलुमा
   खुलता है और कोई account/login/payment नहीं माँगता।
4. **दूसरा print — poster, A4, काला-सफ़ेद:** `poster.html` वही setting
   से छापो। QR नापो (~92mm), step number के गोले देखो, ~30/50/80cm से
   scan करो। हो सके तो poster दीवार/notice board पर लगाकर असली रोशनी
   में scan करो — मेज़ पर रखा poster और दीवार वाला poster अलग हालत है।
5. **तीसरा print — print-qr (अगर share link छापना है):**
   `print-qr.html` में असली share link paste करो, A4 B&W छापो, QR
   नापो (~110mm), scan करके देखो कि वही game खुलता है जो link का है।
   लंबा link हो तो QR के चौकोर छोटे/घने होंगे — scan मुश्किल हो तो
   link की लंबाई समेत नोट करो।
6. **वैकल्पिक जाँचें (समय/सुविधा हो तो, हर एक अलग पंक्ति):** रंगीन
   print; A5 print; दूसरा printer (दुकान वाला); दूसरा फ़ोन; कम रोशनी
   में scan; PDF बनाकर ("Save as PDF") किसी और computer से छापना —
   PDF में font बदल सकता है, इसलिए PDF से छपा invite भी अलग जाँच है।
7. **नतीजा लिखो:** नीचे की तालिका में तारीख़, printer, काग़ज़, setting
   और PASS/FAIL भरो। FAIL हो तो काग़ज़ की **photo** लो (पूरे page की,
   सीधी रोशनी में) और क्या गड़बड़ है वह लिखो — पुरानी FAIL पंक्ति
   मिटाओ मत, ठीक करके दोबारा छापो और नई पंक्ति जोड़ो।

## Pass / Fail criteria

**Invite print PASS तभी, जब एक ही छपे A4 काग़ज़ पर ये सब सच हों:**

- एक ही page, toolbar नहीं, headers/footers नहीं;
- हरी border चारों तरफ़ पूरी, कटी नहीं, margin लगभग बराबर;
- QR ~46mm (±3mm), quiet zone पूरा, modules साफ़ काले;
- ~15–25cm से scan हो, preview में ठीक
  `https://kunal650.github.io/kheluma/` दिखे और खोलने पर खेलुमा खुले;
- सारी Hindi सही Devanagari में, मात्राएँ/नुक़्ता ठीक, □ नहीं;
- B&W में सारा text पढ़ा जाए, safeguarding और सच board box अलग पहचाने
  जाएँ, सबसे छोटा text (छपा link, footer) भी पढ़ा जाए।

**FAIL (कोई एक भी हो तो):** दूसरा page निकलना; border/QR/quiet zone
कटना; QR तय size से 3mm से ज़्यादा छोटा छपना; हाथ की दूरी पर scan न
होना; preview में ग़लत link; Hindi टूटी/□ आना; B&W में कोई box या text
इतना हल्का कि पढ़ा/पहचाना न जाए; poster के step अंक ग़ायब होना।

Poster और print-qr का PASS भी अपने-अपने QR size (92mm / 110mm) और
अपनी scan दूरी के साथ अलग-अलग तय होगा — invite का PASS उन्हें PASS
नहीं करता। A5, रंगीन और PDF print का नतीजा भी हमेशा अलग पंक्ति में
लिखो।

## नतीजा यहाँ लिखो (अभी सब UNTESTED है)

| जाँच | तारीख़ | Printer / काग़ज़ / setting | नतीजा (PASS/FAIL) | नोट (QR नाप, scan दूरी, गड़बड़) |
| --- | --- | --- | --- | --- |
| Invite — A4, काला-सफ़ेद, scale 100% | — | — | UNTESTED | |
| Invite — QR scan ~15–25cm (छपे काग़ज़ से) | — | — | UNTESTED | |
| Invite — A4, रंगीन | — | — | UNTESTED | |
| Invite — A5 (अलग जाँच, layout A5 के लिए नहीं बना) | — | — | UNTESTED | |
| Poster — A4, काला-सफ़ेद, scale 100% | — | — | UNTESTED | |
| Poster — दीवार/board पर लगाकर scan ~30–80cm | — | — | UNTESTED | |
| print-qr — A4, काला-सफ़ेद, असली share link | — | — | UNTESTED | |
| PDF ("Save as PDF") से छपा invite | — | — | UNTESTED | |
| दूसरा printer (दुकान/school) | — | — | UNTESTED | |

**PASS कब लिखें:** तभी, जब असली काग़ज़ हाथ में हो, ऊपर के criteria एक-एक
करके देखे गए हों, और किसने/कब/किस printer से छापा — यह लिखा हो। Screen
पर print preview देख लेना print PASS **नहीं** है; preview सही दिखना और
काग़ज़ सही निकलना दो अलग बातें हैं।

## सच board

- असली print: **UNTESTED** (2026-12-28 तक कोई print नहीं हुआ)।
- Users **0** · revenue **₹0** · यह play-and-earn नहीं है — invite पर
  छपा सच board भी यही कहता है, print test से यह नहीं बदलता।
- Invite पर कोई email/phone नहीं छपा है, क्योंकि कोई सम्पर्क confirm
  नहीं है — print test में भी कोई सम्पर्क हाथ से लिखकर "official" मत
  बनाओ; सम्पर्क वही है जो invite देता है, मुँह-ज़बानी।
- कोई पेज payment, OTP या personal जानकारी माँगे तो वह खेलुमा नहीं है —
  बंद कर दो, और वह बात नोट करो।
