# Pilot data backup — Hindi guide

Pilot session का data सिर्फ़ उसी browser के localStorage में रहता है
जहाँ session चलाया था। Browser data साफ़ हो जाए, फ़ोन बदल जाए या
दूसरा browser खुल जाए तो वो data नहीं मिलेगा। इसलिए session के बाद
एक JSON backup file अपने पास रख लो।

Page: `pilot-backup.html` (खेलुमा site से खोलो, उसी browser में जहाँ
session चलाया था)।

## Backup में क्या-क्या आता है

- Session time tracker — creator code (C-01..C-10), शुरू/ख़त्म समय,
  milestone और मदद के समय।
- Scorecard tally — pilot gate की गिनती।
- Pilot feedback — rating और जो राय लिखी गई थी।

जो हिस्सा उस browser में है ही नहीं, वो file में नहीं जाएगा। खाली
backup नहीं बनेगा — कुछ न मिले तो page साफ़ बताएगा। Score sheet
(`pilot-score-sheet.html`) काग़ज़/static है, उसका कोई data backup में
नहीं होता; भरी हुई sheet ही उसका record है।

## Backup कब लें

- हर pilot session ख़त्म होते ही, summary score sheet पर उतारने के बाद।
- Tally reset करने या browser data साफ़ करने से पहले।
- फ़ोन/PC बदलने से पहले।

तरीक़ा: `pilot-backup.html` खोलो → ऊपर list में देखो क्या-क्या मिला →
**Backup JSON download करो** दबाओ → file अपने पास सुरक्षित रखो।

## फ़ाइल का नाम — Hindi में समझो

Download हुई file का नाम ऐसा होगा:
`kheluma-pilot-backup-YYYY-MM-DD.json` — `YYYY-MM-DD` की जगह उस
दिन की तारीख़ आएगी, जैसे `kheluma-pilot-backup-2026-12-28.json`।
Page पर download से पहले आज की तारीख़ के साथ exact नाम Hindi में
दिखता है, और download के बाद status में भी वही नाम आता है।

- File फ़ोन/कंप्यूटर के **Downloads (डाउनलोड) फ़ोल्डर** में मिलेगी।
  एक ही दिन दूसरी बार download करो तो browser नाम के पीछे `(1)`
  जोड़ सकता है — वो भी वही backup है, घबराओ मत।
- नाम अंग्रेज़ी अक्षरों (ASCII) में रखा है, Devanagari में नहीं:
  कुछ फ़ोन/filesystem/share app Devanagari नाम बिगाड़ देते हैं या
  file खोलने से मना कर देते हैं। नाम हर जगह safe चले, इसलिए
  Hindi समझ page पर दी जाती है, file नाम simple रखा है।
- नाम में सिर्फ़ तारीख़ है — किसी का नाम या फ़ोन नंबर कभी नहीं।
  तारीख़ से पुरानी और नई file अलग पहचानी जाती है।
- **नाम बदल भी दो तो restore चलेगा।** पुराना नाम (बिना तारीख़
  वाला), बदला हुआ नाम, या ग़लत extension (`.txt`) वाली file भी
  restore होगी, क्योंकि page नाम नहीं, file के अंदर का data
  जाँचता है। उल्टा भी सच है: सही नाम वाली ग़लत file चुन ली तो
  Hindi error आएगा और कुछ restore नहीं होगा।

## Restore कैसे करें

1. उसी site से `pilot-backup.html` खोलो (नया फ़ोन/browser भी चलेगा,
   बस page वही होना चाहिए)।
2. **Backup file चुनो** से backup file चुनो — नाम बदला हुआ हो या
   पुराना नाम हो, तब भी चलेगा; जाँच अंदर के data की होती है।
   Page बताएगा file में क्या-क्या है।
3. **Restore** दबाओ। पहले confirm पूछा जाएगा — पुराना data बिना
   पूछे नहीं बदलेगा। File में जो हिस्सा नहीं है, उसका पुराना data
   वैसा ही रहेगा।
4. Restore के बाद tracker/tally page खोलकर data देख लो।

ग़लत file चुन ली तो Hindi error आएगा और कुछ restore नहीं होगा —
आधा restore कभी नहीं होता। बहुत पुराने (version 0) backup भी पढ़े
जाते हैं; नए version की file पर page साफ़ कहेगा कि नया page खोलो।

## Data कहाँ रहता है — safeguarding सच

- इस page पर नाम, फ़ोन नंबर या email collect नहीं होता। Backup में
  सिर्फ़ वही है जो पहले से इस device के browser में पड़ा था।
- File कहीं upload नहीं होती — download और restore दोनों इसी device
  पर होते हैं, कोई network call नहीं।
- फिर भी file किसी को भेजने से पहले खोलकर देख लो: feedback में अगर
  किसी ने नाम लिख दिया हो तो वो file में होगा, क्योंकि वो पहले से
  data में था। Creator सिर्फ़ code से पहचाना जाता है, नाम से नहीं।

## Sach board aur UNTESTED

Board (ईमानदारी से): users 0 · revenue ₹0 · cost ₹0 · pilot gate
0/10 · open source. ये guide लिखते समय कोई pilot session पूरा नहीं
हुआ है, इसलिए backup में भी सिर्फ़ असली session का data आएगा।

UNTESTED: असली फ़ोन पर download, file चुनना और restore अभी किसी
इंसान ने आज़माया नहीं है — logic Node tests से verified है, पर
फ़ोन के browser में download कहाँ जाता है (Downloads फ़ोल्डर ही
होगा या कहीं और), file का नाम वहाँ वैसा ही दिखता है या नहीं, और
file picker कैसा दिखता है, ये pilot दिन पर ही पता चलेगा। Clipboard का इस page पर कोई
इस्तेमाल नहीं है। अगर फ़ोन पर download न हो तो summary/row copy
वाला पुराना तरीक़ा (tracker page) ही भरोसा है — उसे छोड़ो मत।
