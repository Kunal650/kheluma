# खेलुमा Pilot Checklist — असली Print Test (Wave 33, Task 228)

> **सच वाली बात — UNTESTED:** `pilot-phone-checklist.html` का **असली
> print अभी तक नहीं हुआ है** — न A4 पर, न A5 पर, न रंगीन (colour), न
> काले-सफ़ेद (black & white / B&W)। नीचे लिखे size/margin page के
> print CSS से पढ़े गए हैं, छपे काग़ज़ पर नापे **नहीं** गए। जब तक Kunal
> या tutor नीचे वाले कदम असली printer पर करके नतीजा तालिका में न लिख
> दे, इस test को PASS मत लिखो और किसी को "checklist print जाँचा हुआ
> है" मत कहो।
> खेलुमा pilot test है — अभी **users 0, revenue ₹0, cost ₹0, pilot
> gate 0/10**, और यह play-and-earn बिल्कुल नहीं है। Checklist छप जाने
> से न pilot gate बढ़ता है, न कोई फ़ोन जाँच PASS होती है — फ़ोन जाँच
> का PASS असली फ़ोन पर ही मिलेगा, काग़ज़ पर नहीं।

यह दस्तावेज़ सिर्फ़ एक page के लिए है: `pilot-phone-checklist.html` —
pilot दिन असली फ़ोन की 10 जाँचों (install, offline/हवाई-जहाज़ मोड,
QR scan दो-फ़ोन, touch paint, pinch zoom, share link, export
download, screen-reader, speaker आवाज़, बड़ी map validate) वाली
एक-page Hindi tick-list। हर फ़ोन के लिए **अलग sheet** छपेगी और pen
से tick, PASS / FAIL / UNTESTED पर गोला और नोट लिखा जाएगा — इसलिए
इस print की असली कसौटी सिर्फ़ दिखना नहीं है: **pen से लिखना आसान
होना** भी है।

Invite/poster/print-qr की छपाई की जाँच अलग दस्तावेज़
`docs/PILOT-INVITE-PRINT-TEST-HINDI.md` में है और QR scan की गहरी
जाँच `docs/POSTER-QR-SCAN-TEST-HINDI.md` में। इस checklist page पर
**कोई QR नहीं है**, इसलिए यहाँ scan test नहीं है (खंड 6 देखो)। हर
page का PASS/FAIL अलग लिखो; एक का PASS दूसरे का PASS नहीं है।

## Print checklist — छापने से पहले

### 1. काग़ज़ का size — A4 ही तय है, A5 तय नहीं है

- [ ] Page के print CSS में सिर्फ़ **`@page { size: A4; margin: 8mm; }`**
  लिखा है। **A5 के लिए कोई अलग layout नहीं बना है।**
- [ ] इसलिए पहली और मुख्य जाँच **A4 (210 × 297 mm)** पर करो। Pilot
  दिन के लिए भी A4 ही रखो — इस sheet पर pen से नोट लिखना है, छोटा
  काग़ज़ नोट की जगह खा जाएगा।
- [ ] A5 पर छापना हो तो वह **अलग, अतिरिक्त जाँच** है — A4 वाला PASS
  A5 पर लागू नहीं होगा। A5 पर "fit to page" से पूरा page ~71% छोटा
  हो जाएगा: table का text 9pt से घटकर ~6.3pt, tick-box 16pt से
  घटकर ~11.3pt और नोट column 28mm से घटकर ~19.7mm रह जाएगा —
  पढ़ना, tick करना और नोट लिखना तीनों मुश्किल हो सकते हैं। यह
  हिसाब है, नापा हुआ नतीजा नहीं; A5 छापो तो असली नाप, पठनीयता
  (readability) और pen trial तालिका में अलग लिखो।
- [ ] Printer में काग़ज़ वही डालो जो print dialog में चुना है —
  dialog में A4 और tray में कोई और size हो तो किनारे कट सकते हैं
  या sheet दो page में बँट सकती है।

### 2. Scale, margin और किनारे — overflow की जाँच

- [ ] Print dialog में scale **100%** रखो। "Fit to page" / "Shrink
  to fit" **बंद** रखो, वरना text, tick-box और नोट column तय size
  से छोटे छपेंगे और नाप का test बेकार हो जाएगा। Sheet दो page में
  आए तो shrink करके एक page मत बनाओ — वह FAIL है, वजह नोट करो।
- [ ] Browser के **headers/footers बंद** करो (तारीख़/URL/page number
  काग़ज़ पर न छपे) — ये checklist का हिस्सा नहीं हैं।
- [ ] Margin: `@page` margin **8mm** तय है, यानी छपने वाली जगह
  194 × 281 mm। छपने के बाद ruler/scale से नापो: काग़ज़ के किनारे
  से sheet की border तक की दूरी चारों तरफ़ लगभग **8mm** और लगभग
  बराबर होनी चाहिए। किसी तरफ़ border कटा हो या किनारे से बहुत पास
  हो तो FAIL नोट करो — कुछ printer किनारे के कुछ mm छाप ही नहीं
  पाते (non-printable area)।
- [ ] पूरी sheet **एक ही A4 page** पर आनी चाहिए। दूसरा खाली या आधा
  page निकले, footer कटे या आख़िरी पंक्ति (10, बड़ी map) दूसरे page
  पर चली जाए तो FAIL है — printer, scale, काग़ज़ का size और browser
  नोट करो। (Print CSS में sheet को ज़बरदस्ती एक page में ठूँसा नहीं
  गया है — हर पंक्ति और box पूरा रहेगा, कटा हुआ आधा text नहीं
  आएगा; इसलिए दो page आना साफ़ दिखेगा, छिपेगा नहीं।)
- [ ] ऊपर की toolbar ("Print karo" button वाली पट्टी) काग़ज़ पर
  **नहीं** आनी चाहिए (`.no-print` से छिपी है)। आ जाए तो FAIL है।
- [ ] Table के column तय चौड़ाई में हैं — नंबर/tick column **15mm**,
  नतीजा column **29mm**, नोट column **28mm**, बाक़ी जगह जाँच वाले
  column को। छपे काग़ज़ पर देखो: कोई column border के बाहर न निकला
  हो, नोट column कटा न हो, और लंबा English शब्द (जैसे
  "Screen-reader") column से बाहर न बहा हो। कुछ भी बाहर निकले तो
  FAIL नोट करो।
- [ ] Sheet के अंदर की padding print में 3mm/4mm/2.5mm (ऊपर/बग़ल/नीचे)
  तय है — text border से चिपका या border के बाहर निकला हो तो FAIL।

### 3. रंग — काले-सफ़ेद (B&W) print ही मुख्य जाँच है

Page screen पर रंगीन है (हरी border, हरी headings, सुनहरी border
वाला नियम box), लेकिन pilot में ज़्यादातर print काले-सफ़ेद ही होगा
— इसलिए **B&W print ही मुख्य जाँच है**, रंगीन अतिरिक्त। Print CSS
में रंग काले/grey तय कर दिए गए हैं (sheet border गहरी, box border
grey, headings और "PASS तब:" काले, table header का background
सफ़ेद) ताकि B&W में कुछ हल्का पड़कर ग़ायब न हो — फिर भी छापकर
जाँचना ज़रूरी है, CSS पढ़ना जाँच नहीं है।

- [ ] **काला-सफ़ेद (grayscale/black & white) print करके देखो:**
  सारा text गहरा और साफ़ पढ़ा जाना चाहिए, कोई heading या "PASS तब:"
  हल्का grey होकर पढ़ने में मुश्किल न हो।
- [ ] दोनों box — नियम वाला box और सच board वाला dashed box — B&W
  में भी **अलग-अलग पहचाने** जाने चाहिए और उनकी border पूरी दिखनी
  चाहिए। कोई box ग़ायब जैसा लगे तो FAIL नोट करो।
- [ ] Background रंगों पर भरोसा मत करो: page में `print-color-adjust`
  नहीं लगा है, इसलिए browser की "Background graphics" setting बंद
  हो तो हल्के background छपेंगे ही नहीं। Print CSS में box और table
  header के background सफ़ेद ही तय हैं, इसलिए इससे फ़र्क़ नहीं पड़ना
  चाहिए — फिर भी दोनों setting (background on/off) में एक-एक print
  करके फ़र्क़ नोट करो।
- [ ] Table की लाइनें (border) हर पंक्ति में साफ़ दिखें — हल्की या
  टूटी लाइन हो तो pen से गोला/नोट ग़लत पंक्ति में जा सकता है,
  FAIL नोट करो। Toner/ink कम हो, स्याही फैली/धुंधली हो या सफ़ेद
  धारियाँ (banding) हों तो पहले वह ठीक करके दोबारा छापो और दोनों
  नतीजे नोट करो।
- [ ] रंगीन print करो तो वह अलग पंक्ति में नोट करो — रंगीन PASS से
  B&W PASS नहीं बनता।

### 4. Hindi font — Devanagari सही छपा या नहीं

Page में कोई font embed नहीं है — font stack है
`system-ui, "Noto Sans Devanagari", "Segoe UI", sans-serif`, यानी
छापने वाले computer पर जो Hindi font है, वही इस्तेमाल होगा। इसलिए
हर नए computer/printer पर यह जाँच दोबारा ज़रूरी है।

- [ ] सारी Hindi **Devanagari में** छपी हो — टूटे अक्षर, खाली चौकोर
  (□ tofu box) या उल्टी मात्राएँ दिखें तो FAIL है। ध्यान दो:
  tick-box वाला ☐ जान-बूझकर है (हर पंक्ति में एक, कुल 10); उसके
  अलावा कहीं □ आए तो वह font की गड़बड़ है।
- [ ] मात्राएँ और संयुक्ताक्षर जाँचो: "खेलुमा", "हवाई-जहाज़",
  "उँगली घसीटकर", "ज़बरदस्ती", "छोटी map" — ि की मात्रा सही अक्षर
  पर, शिरोरेखा (ऊपर की लाइन) टूटी न हो।
- [ ] नुक़्ता वाले अक्षर जाँचो: "फ़ोन", "ग़लती", "ज़रूरत" — फ़/ग़/ज़
  का बिंदु दिखना चाहिए, ग़ायब हो तो font की कमी नोट करो।
- [ ] Emoji (📱 📲 🔍 🙏) B&W print में काले-सफ़ेद निशान बन सकते हैं
  या कुछ computer पर □ दिख सकते हैं। Emoji न दिखे तो checklist
  बेकार नहीं होती, पर नोट ज़रूर करो — ख़ासकर अगर उसकी जगह खाली
  चौकोर आए और जाँच का मतलब समझने में अड़चन हो।
- [ ] सबसे छोटा text पढ़कर देखो: footer (8pt), सच board की छोटी
  पंक्तियाँ (8.5pt) और table का text (9pt)। Tutor बिना आँखें
  सिकोड़ें पढ़ पाए, यही असली कसौटी है — हो सके तो किसी दूसरे
  व्यक्ति से पढ़वाकर देखो।

### 5. Tick-box और pen से लिखने की जगह

यही इस sheet का असली काम है — छपी sheet पर pen चलेगा, इसलिए
दिखने के साथ लिखकर भी जाँचो।

- [ ] हर जाँच की पंक्ति में एक tick-box (☐) है, कुल **10**, print
  में **16pt** तय है। छपने के बाद ruler से नापो: tick-box का चौकोर
  **कम से कम ~4mm** चौड़ा/ऊँचा होना चाहिए। इससे छोटा छपे तो scale
  या printer setting नोट करो — वह तय size का print नहीं है।
- [ ] Pen से हर tick-box में tick करके देखो: tick चौकोर के अंदर
  आराम से आए, बग़ल के नंबर (1–10) पर न चढ़े और अगली पंक्ति में न
  घुसे। मोटे pen (marker) से नहीं, वही pen इस्तेमाल करो जो pilot
  दिन चलेगा।
- [ ] नतीजा column में "PASS / FAIL / UNTESTED" दो line में छपेगा।
  Pen से एक शब्द पर गोला करके देखो: गोला सिर्फ़ उसी शब्द के चारों
  ओर आए, दूसरे शब्द को न छुए, और बाद में पढ़ने पर साफ़ पता चले कि
  गोला किस पर है। गोला हमेशा उलझे तो FAIL नोट करो।
- [ ] नोट column **28mm** चौड़ा है और हर पंक्ति इतनी ऊँची है कि
  समय और एक छोटी line (FAIL की वजह) लिखी जा सके — सच में लिखकर
  देखो, अंदाज़ा मत लगाओ। लंबी वजह sheet के पीछे लिखो और पंक्ति का
  नंबर साथ लिखो; यह तरीक़ा pilot दिन से पहले तय कर लो।
- [ ] ऊपर की line — तारीख़, फ़ोन code, browser — खाली जगह में pen
  से लिखकर देखो कि जगह काफ़ी है। Notes में सिर्फ़ code नाम
  (Creator 1, 2…) — असली नाम/नंबर/फ़ोटो कहीं नहीं।
- [ ] यह pen trial जिस sheet पर करो, उस पर ऊपर बड़े अक्षरों में
  **TEST** लिख दो — वह sheet किसी pilot session का record नहीं है
  और उस पर किया tick किसी जाँच का PASS नहीं है।

### 6. Scan / पढ़ने की दूरी (read distance)

- [ ] इस page पर **कोई QR नहीं है** — यहाँ scan test नहीं होगा और
  checklist छप जाने से QR scan जाँच (पंक्ति 3) PASS नहीं होती; वह
  जाँच दो असली फ़ोन से ही होगी। ऊपर छपा पता
  `kunal650.github.io/kheluma` पढ़कर फ़ोन में type करके देखो कि
  अक्षर साफ़ पढ़े जाते हैं या नहीं — यही इस page का "पढ़कर इस्तेमाल"
  test है।
- [ ] पढ़ने की दूरी: sheet मेज़ पर रखकर सामान्य दूरी **~35–50cm**
  से table का 9pt text और नतीजा column आराम से पढ़ा जाना चाहिए,
  बिना sheet उठाकर आँखों के पास लाए। Headline और जाँचों के नाम
  इससे दूर से भी पहचाने जाने चाहिए।
- [ ] सबसे छोटा text (footer 8pt) उसी दूरी पर पढ़कर देखो — न पढ़ा
  जाए तो FAIL नोट करो, क्योंकि footer में ही "असली print UNTESTED"
  वाली सच बात छपी है।
- [ ] कम रोशनी में भी एक बार पढ़कर देखो (शाम की class/घर की रोशनी
  जैसी) — यह अलग पंक्ति में नोट करो; तेज़ रोशनी का PASS कम रोशनी
  का PASS नहीं है।

### 7. Pilot दिन से पहले क्या जाँचना है

Pilot दिन printer के सामने खड़े होकर यह सब पहली बार मत करो — एक
दिन पहले या session से काफ़ी पहले यह तैयारी पूरी रखो:

- [ ] **एक test print पहले ही करके रखो** (A4, B&W, scale 100%) और
  ऊपर के खंड 1–6 एक-एक करके टिक करो। Test sheet पर **TEST** लिखकर
  अलग रखो।
- [ ] हर फ़ोन के लिए एक sheet + **2–3 ख़ाली extra sheet** छापकर रखो
  (ग़लती से बिगड़े, दूसरा फ़ोन आ जाए)। Print का ख़र्च जो भी हो वह
  नोट करो — खेलुमा का cost board अभी ₹0 है, print ख़र्च उससे अलग
  सच है, छिपाओ मत।
- [ ] वही pen साथ रखो जिससे tick/gola trial किया था, और एक extra
  pen भी। Ruler/scale test print के दिन चाहिए, pilot दिन नहीं।
- [ ] Page की file बिना internet के खुलती है — file computer/फ़ोन
  में पहले से रखो, और "Save as PDF" वाला PDF भी backup रखो। PDF से
  छापना हो तो वह **अलग जाँच** है: PDF में font बदल सकता है, इसलिए
  PDF वाली sheet पर भी Hindi और tick-box एक बार देख लो।
- [ ] Printer वही इस्तेमाल करो जो pilot दिन उपलब्ध होगा (घर, school
  या दुकान — जहाँ असल में छपेगा)। दूसरा printer बदलना पड़े तो नई
  sheet पर border, Hindi और tick-box फिर से एक नज़र देख लो और
  तालिका में अलग पंक्ति जोड़ो।
- [ ] Session से पहले तय कर लो: कौन sheet भरेगा, FAIL की लंबी वजह
  sheet के पीछे किस नंबर के साथ लिखी जाएगी, और भरी sheet कहाँ
  रखी जाएगी (code नाम ही, असली नाम/नंबर कहीं नहीं)।

## असली test steps — Kunal / tutor के लिए (~10 मिनट)

**चाहिए:** computer या फ़ोन जिस पर `pilot-phone-checklist.html`
खुले, एक printer (जहाँ असल में छपेगा, वही सबसे अच्छा), A4 काग़ज़,
ruler/scale और pilot दिन वाला pen। 18 साल से कम साथी guardian/tutor
की मौजूदगी में जाँच करें।

1. **पहला print — A4, काला-सफ़ेद:** page खोलो, **Print karo** दबाओ
   (या Ctrl/Cmd+P)। Dialog में: काग़ज़ **A4**, scale **100%**, रंग
   **Black & white / Grayscale**, headers/footers **बंद**। एक copy
   छापो।
2. **काग़ज़ हाथ में लेकर checklist चलाओ:** खंड 2–4 टिक करो — एक page
   आया? toolbar नहीं आई? border चारों तरफ़ ~8mm पर पूरी है? कोई
   column बाहर नहीं निकला? Hindi साफ़ है? दोनों box पहचाने जाते
   हैं? सबसे छोटा text पढ़ा जाता है?
3. **नापो और pen चलाओ:** tick-box नापो (कम से कम ~4mm), हर
   tick-box में tick करो, एक-एक करके PASS, FAIL और UNTESTED पर
   गोला करके देखो, नोट column में समय और एक line लिखो, ऊपर तारीख़/
   फ़ोन code/browser भरो। Sheet पर **TEST** लिख दो।
4. **पढ़ने की दूरी जाँचो:** sheet मेज़ पर रखकर ~35–50cm से table और
   footer पढ़ो; छपा पता पढ़कर फ़ोन में type करो; हो सके तो कम
   रोशनी में भी पढ़ो और अलग नोट करो।
5. **वैकल्पिक जाँचें (समय/सुविधा हो तो, हर एक अलग पंक्ति):** रंगीन
   print; A5 print; PDF ("Save as PDF") से छापना; दूसरा printer
   (दुकान/school); background graphics on/off का फ़र्क़।
6. **नतीजा लिखो:** नीचे की तालिका में तारीख़, printer, काग़ज़,
   setting और PASS/FAIL भरो। FAIL हो तो काग़ज़ की **photo** लो
   (पूरे page की, सीधी रोशनी में) और क्या गड़बड़ है वह लिखो —
   पुरानी FAIL पंक्ति मिटाओ मत, ठीक करके दोबारा छापो और नई पंक्ति
   जोड़ो।

## Pass / Fail criteria (PASS/FAIL mapdand)

**Checklist print PASS तभी, जब एक ही छपे A4 काग़ज़ पर ये सब सच हों:**

- एक ही page, toolbar नहीं, headers/footers नहीं, footer और पंक्ति
  10 समेत सब कुछ उसी page पर;
- border चारों तरफ़ पूरी, कटी नहीं, किनारे से margin लगभग 8mm और
  लगभग बराबर; कोई column या शब्द border के बाहर नहीं;
- 10 tick-box पूरे, हर एक कम से कम ~4mm, pen से tick आराम से लगे
  और नंबर पर न चढ़े;
- नतीजा column में एक शब्द पर साफ़ गोला हो सके, नोट column में समय
  और एक line लिखी जा सके;
- सारी Hindi सही Devanagari में, मात्राएँ/नुक़्ता ठीक, tick-box के
  अलावा □ नहीं;
- B&W में सारा text पढ़ा जाए, दोनों box अलग पहचाने जाएँ, table की
  लाइनें साफ़ हों, सबसे छोटा text (footer) भी ~35–50cm से पढ़ा जाए।

**FAIL (कोई एक भी हो तो):** दूसरा page निकलना; border/column/footer
कटना या बाहर निकलना; tick-box ~4mm से छोटा छपना या pen tick न
लगना; गोला दूसरे शब्द से उलझना; नोट लिखने की जगह न बनना; Hindi
टूटी/□ आना; B&W में कोई box, heading या text इतना हल्का कि पढ़ा/
पहचाना न जाए; scale 100% के अलावा किसी setting पर ही sheet का एक
page में आना।

A5, रंगीन, PDF और दूसरे printer का नतीजा हमेशा अलग पंक्ति में
लिखो — A4 B&W का PASS उन्हें PASS नहीं करता। **UNTESTED** तब लिखो
जब जाँच की ही न हो, printer/काग़ज़ न मिला हो या समय ख़त्म हो गया
हो — UNTESTED को PASS मत बनाओ।

## नतीजा यहाँ लिखो (अभी सब UNTESTED है)

| जाँच | तारीख़ | Printer / काग़ज़ / setting | नतीजा (PASS/FAIL) | नोट (tick नाप, margin, गड़बड़) |
| --- | --- | --- | --- | --- |
| Checklist — A4, काला-सफ़ेद, scale 100% | — | — | UNTESTED | |
| Checklist — pen trial (tick, गोला, नोट) | — | — | UNTESTED | |
| Checklist — ~35–50cm से पढ़ना (table + footer) | — | — | UNTESTED | |
| Checklist — कम रोशनी में पढ़ना | — | — | UNTESTED | |
| Checklist — A4, रंगीन | — | — | UNTESTED | |
| Checklist — A5 (अलग जाँच, layout A5 के लिए नहीं बना) | — | — | UNTESTED | |
| PDF ("Save as PDF") से छपी checklist | — | — | UNTESTED | |
| दूसरा printer (दुकान/school) | — | — | UNTESTED | |

**PASS कब लिखें:** तभी, जब असली काग़ज़ हाथ में हो, ऊपर के criteria
एक-एक करके देखे गए हों, pen सच में चलाया गया हो, और किसने/कब/किस
printer से छापा — यह लिखा हो। Screen पर print preview देख लेना
print PASS **नहीं** है; preview सही दिखना और काग़ज़ सही निकलना दो
अलग बातें हैं।

## सच board

- असली print: **UNTESTED** (2026-12-29 तक कोई print नहीं हुआ)।
- Users **0** · revenue **₹0** · cost **₹0** · pilot gate **0/10** ·
  यह play-and-earn नहीं है — checklist पर छपा सच board भी यही कहता
  है, print test से यह नहीं बदलता। Checklist छपने या भरने से pilot
  gate नहीं बढ़ता और कोई फ़ोन जाँच PASS नहीं होती।
- Checklist पर कोई email/phone नहीं छपा है, क्योंकि कोई सम्पर्क
  confirm नहीं है — print test में भी कोई सम्पर्क हाथ से लिखकर
  "official" मत बनाओ; सम्पर्क वही है जो invite देता है, मुँह-ज़बानी।
- कोई पेज payment, OTP या personal जानकारी माँगे तो वह खेलुमा नहीं
  है — बंद कर दो, और वह बात नोट करो।
