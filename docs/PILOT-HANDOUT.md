<!--
  Print note: ye file ek page (A4) par print hone ke liye bani hai.
  Browser mein kholkar Ctrl/Cmd+P dabayein; neeche diya print CSS
  font aur margin chhota rakhta hai taaki sab ek page par aaye.
  QR: tool ke share screen se QR print karke neeche wale khaali
  dabbe mein chipkayein, ya link haath se likh dein.
-->
<style>
@media print {
  @page { size: A4; margin: 12mm; }
  body { font-size: 12.5pt; line-height: 1.35; }
  h1 { font-size: 20pt; margin: 0 0 4pt; }
  h2 { font-size: 14pt; margin: 10pt 0 3pt; }
  p, li { margin: 2pt 0; }
  a { color: #000; text-decoration: none; }
}
</style>

# खेलुमा — अपना पहला गेम बनाओ 🎮

**Kheluma: make 2D games in your browser**

फ़ोन के browser में ही छोटा-सा 2D गेम बनाओ — **कोई app download नहीं,
कोई account नहीं, बिल्कुल free।**

## खोलो / Open

**kunal650.github.io/kheluma**

| यहाँ QR chipkayein |
|---|
| ⬜ ⬜ ⬜ |
| ⬜ ⬜ ⬜ |

QR sheet print karni ho to [print-qr.html](../print-qr.html) kholo, share link paste karo, bada QR print karke upar chipka do (offline bhi chalta hai).

## 30 मिनट में पहला गेम — 5 कदम

1. **▶ खेलो** दबाकर पहले demo level ("बारिश वाली गली") खुद खेलो।
   चलना: **← →** बटन, कूदना: **↑** बटन (फ़ोन पर नीचे वाले बड़े बटन)।
2. **बनाओ / Edit** दबाओ और एक **template** चुनो — तैयार level मिलेगा,
   खाली पेज से शुरू नहीं करना पड़ेगा।
3. Canvas पर tap करके **रंगो** (ईंट = ज़मीन/दीवार, प्लेटफ़ॉर्म = ऊपर खड़े
   होने वाली platform) और **चीज़ रखो** (सिक्का, चाबी, दरवाज़ा, goal)।
   ग़लती हो तो **↩ वापस (Undo)** है — डरने की बात नहीं।
4. अच्छा पहला level छोटा रखो: **शुरुआत → कुछ सिक्के → एक छोटी कूद →
   चाबी → दरवाज़ा → झंडा (goal)**। छोटा पूरा level, बड़े अधूरे से बेहतर है।
5. **▶ खेलो** से खुद test करो, फिर **share link** बनाकर दोस्त को भेजो।
   दोस्त link खोलकर तुम्हारा गेम खेल सकता है और उसे **remix** करके
   अपना version भी बना सकता है।

तुम्हारा काम browser में अपने-आप save होता है ("मेरे गेम" list में मिलेगा)।
एक बार page खुल जाए तो internet बंद होने पर भी खेल/बनाना चलता है।

## सच-सच जान लो / Honest baat

- ये अभी **शुरुआती prototype** है — कुछ टूट सकता है, कुछ बटन समझ
  नहीं आ सकता। जहाँ अटको, वही बता देना — वही सबसे काम की जानकारी है।
- ये गेम **बनाने** का tool है, **play-and-earn बिल्कुल नहीं** — खेलने
  या बनाने से पैसे मिलने का कोई वादा नहीं है। Pilot में कोई payment
  नहीं माँगा जाएगा, कभी भी नहीं।
- 18 साल से कम उम्र के साथी सिर्फ़ **guardian या tutor की मौजूदगी** में
  हिस्सा लें। तुम्हारा नाम/फ़ोटो/recording बिना तुम्हारी (और guardian
  की) इजाज़त के कहीं इस्तेमाल नहीं होगा। कभी भी रुक सकते हो।

## अटके तो?

जहाँ अटके, एक line में बता दो: *"मैं ___ पर अटका, ___ समझ नहीं आया।"*
यही feedback खेलुमा को बेहतर बनाएगा। धन्यवाद! 🙏

---

*Board (imaandaari se): users 0 · revenue ₹0 · cost ₹0 · open source.
Ye handout CC BY 4.0 ke tahat hai — naam (Kheluma) dekar copy/print/
baant sakte ho. Tool ka code MIT license mein hai. Tum jo game banaoge,
wo tumhara hai.*
