# टेम्पलेट नाम जाँच — Wave 28 (Task 204)

> Kheluma: make 2D games in your browser — Hindi-first, no-code 2D
> platformer maker, open source (MIT). Users 0 · Revenue ₹0.

छहों तैयार गेम (templates) के नाम और विवरण तीनों भाषा में जाँचे गए:
हिंदी (Devanagari), English और Hinglish। सवाल यही था — नाम छोटा और
साफ़ है? बच्चा या tutor पहली बार में समझेगा? Devanagari सही है?
Hinglish आसान है?

**सिर्फ़ display नाम/विवरण बदले हैं। Template id एक भी नहीं बदली** —
`monsoon-gali`, `haveli-escape`, `bazaar-coin-run`,
`school-ki-chhat`, `mela-ki-raat`, `pahadi-rasta` — ताकि पुराने
share link और saved game न टूटें।

## नाम: पुराना → नया → वजह

| id | भाषा | पुराना नाम | नया नाम | वजह |
|---|---|---|---|---|
| monsoon-gali | hi/en/hinglish | बारिश वाली गली / Monsoon Lane / Baarish Wali Gali | वही | छोटा, साफ़, तीनों भाषा एक ही बात कहती हैं — बदलाव की ज़रूरत नहीं |
| haveli-escape | hi/en/hinglish | हवेली से भागो / Escape the Haveli / Haveli Se Bhaago | वही | काम साफ़ बताया है (भागो/Escape), छोटा है |
| bazaar-coin-run | hi/en/hinglish | बाज़ार सिक्का-दौड़ / Bazaar Coin Run / Bazaar Sikka-Daud | वही | जगह + काम दोनों नाम में हैं; nukta (बाज़ार, दौड़) सही है |
| school-ki-chhat | hi/en/hinglish | स्कूल की छत / School Rooftop / School Ki Chhat | वही | छोटा और जाना-पहचाना; gallery doc में "School ki Chhat" लिखा था, उसे data से मिलाया |
| mela-ki-raat | en | Mela Night | Night at the Mela | "Mela Night" अधूरा-सा लगता था; नया नाम पूरा और साफ़ है |
| mela-ki-raat | hinglish | Mela Ki Raat | Mele Ki Raat | हिंदी नाम मेले की रात है — Hinglish उसी से मिलाया (मेले, मेला नहीं) |
| mela-ki-raat | hi | मेले की रात | वही | Devanagari पहले से सही थी |
| pahadi-rasta | hi/en/hinglish | पहाड़ी रास्ता / Mountain Path / Pahadi Rasta | वही | छोटा, साफ़; gallery doc में सिर्फ़ Hinglish था, English नाम जोड़ा |

## विवरण: क्या सुधरा और क्यों

| id | पुरानी बात | नई बात | वजह |
|---|---|---|---|
| monsoon-gali | "नीचे के कदमों से" / "Neeche ke kadmon se" | "नीचे दिए कदमों से" / "Neeche diye kadmon se" | कदम नीचे पड़े नहीं हैं, नीचे दिए गए हैं |
| haveli-escape | "दुश्मन पीछे है" / "dushman peeche hai" | "दुश्मन रास्ते में है" / "dushman raaste me hai" | दुश्मन आगे रास्ते में मिलता है, पीछे नहीं; English पहले से यही कहता था |
| bazaar-coin-run | "समय के साथ दौड़… सिक्कों की लाइन बटोरो, 90 सेकंड में मंज़िल" | "समय की दौड़ है… सिक्के बटोरो, 90 सेकंड में मंज़िल तक पहुँचो" | "समय के साथ दौड़" अटपटा था, आख़िरी हिस्सा अधूरा था; English "sweep the coin route" की जगह "collect the coins" |
| school-ki-chhat | "छोटे कदम" / "small steps" / "chhote kadam" | "छोटी कूद" / "small jumps" / "chhoti kood" | लेवल में कूद है, कदम गिनने की बात नहीं |
| mela-ki-raat | "दुकान की छाँव के नीचे… मेला जीतो" / "stall awning… win the fair" | "दुकान की छोटी छत के नीचे… मेले से बाहर निकलो" / "small stall roof… get out of the fair" | छाँव/awning कठिन शब्द थे और चाबी सच में छोटी छत के नीचे है; "मेला जीतो" का मतलब साफ़ नहीं था |
| pahadi-rasta | "ऊँचे कदम, पत्थरों की कतार और चलता प्लेटफ़ॉर्म पर" / "high steps, rockfall runs" | "ऊँची कूद, बड़े पत्थर और चलते प्लेटफ़ॉर्म पर" / "high jumps, big rocks" | कतार/rockfall कठिन थे; "चलता प्लेटफ़ॉर्म पर" व्याकरण से ग़लत था |

साथ में उसी file में तीन छोटी व्याकरण ग़लतियाँ भी ठीक हुईं (नाम/विवरण
से बाहर, पर बच्चे को वही text दिखता है): "दरवाज़ा की ओर" →
"दरवाज़े की ओर", "दरवाज़ा से पहले" → "दरवाज़े से पहले",
"चलता प्लेटफ़ॉर्म से" → "चलते प्लेटफ़ॉर्म से" (दो जगह)।

## जाँच

- Hindi spellcheck (Wave 14 वाला, `test/hindi-copy.test.js`) चलाया —
  कोई banned शब्द/ग़लत spelling नहीं आई।
- नए tests `test/template-names-wave28.test.js`: हर template के
  तीनों भाषा नाम/विवरण मौजूद और खाली नहीं, नाम ≤24 अक्षर और ≤4 शब्द,
  विवरण 30–160 अक्षर, हिंदी Devanagari और en/hinglish Roman, और
  छहों id pin किए हुए (बदलें तो test fail होगा)।
- नाम जहाँ pin थे वहाँ साथ update हुआ: `docs/TEMPLATE-GALLERY.md`
  और `test/wave8-gallery.test.js`।
  Signboard व्याकरण fix से pahadi-rasta का share link 2 byte लंबा
  हुआ, इसलिए measured pins भी update हुए (hash 1480→1482,
  QR urlBytes 1515→1517; QR version/size वही रहे)। पुराने retrospective/ledger में
  पुराने नाम इतिहास के तौर पर वैसे ही रहने दिए — वह उस समय का सच है।
