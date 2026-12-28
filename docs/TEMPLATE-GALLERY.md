# Template Gallery — तीन तैयार टेम्पलेट

> Kheluma: make 2D games in your browser — Hindi-first, no-code 2D
> platformer maker, open source (MIT).
> Users 0 · Revenue ₹0 · Pilot replies awaited · Real-phone test
> UNTESTED. Ye play-and-earn nahi hai.
>
> Ye gallery `src/templates.js` ke asal teen templates par based hai —
> naam, description, difficulty aur samay wahi se liye gaye hain.
> Samay ke saare number **estimate** hain (template author ka likha
> hua andaaza), naape hue user-study result nahi.

Har template ek pura, khelne layak game hai: khelo, phir uski remix
copy kholkar apna banao. Asli template kabhi badalta nahi — badlaav
hamesha tumhari copy mein hota hai.

---

## 1. बारिश वाली गली — Monsoon Lane

- **Difficulty:** आसान (easy) — pehle game ke liye.
- **Tutorial time: lagbhag 9 minute (estimate)** — 6 steps ka likha
  hua andaaza hai, naapa hua samay nahi.
- **Description (template se):** "पहला गेम बनाने के लिए आसान गली:
  सिक्के, गड्ढे और छतें। नीचे के कदमों से इसे अपना बनाओ।"

**Level mein kya hai (asal data):** 36×14 tiles ki baarish wali gali —
neeche geeli sadak, peeche chhaton ki parchhai, saamne baarish ki
lakeerein. 8 sikke, 2 paani wale gaddhe (hazard), ek ghoomta hua
dushman (patrol enemy), ek checkpoint, 2 Hindi signboard, aur manzil
(goal). Ek "जब / तो" rule pehle se laga hai: 5 ya zyada sikke milein
to +1 life. Settings naram hain: **5 lives, koi timer nahi** — pehli
baar khelne wale par samay ka dabav nahi.

**Tutorial steps (estimate ke saath):** pehle khelo (~1 min,
estimate) → ek sikka badlo ya naya lagao (~2 min, estimate) →
manzil nayi jagah rakho aur phir khelo (~1.5 min, estimate) → apna
signboard lagao (~2 min, estimate) → pura game shuru se khelo
(~1.5 min, estimate) → link banakar dost ko bhejo (~1 min, estimate).

**Validator:** koi error nahi, **koi warning bhi nahi** — har sikka,
checkpoint aur manzil validator ke hisaab se pahunchne layak hai.

## 2. हवेली से भागो — Escape the Haveli

- **Difficulty:** मध्यम (medium).
- **Tutorial time: lagbhag 8 minute (estimate)** — 4 steps ka likha
  hua andaaza hai, naapa hua samay nahi.
- **Description (template se):** "चाबी ऊपर है, पहरेदार पीछे है,
  दरवाज़ा आगे है। चाबी लो, पहरेदार से बचो, भाग निकलो।"

**Level mein kya hai (asal data):** 40×14 tiles ki haveli — eent ka
farsh, peeche baingani khambe. Upar balcony par **chaabi** hai, neeche
ek **pehredaar (chase enemy)** ghoomta hai jo paas aane par peeche
padta hai, phir poori unchai wali deewar mein ek band **darwaaza** —
chaabi ke bina nahi khulta. 7 sikke, 1 khatra (toota kaanch), 2
checkpoint (ek darwaaze se pehle, ek baad mein), 2 Hindi signboard.
Do rule lage hain: chaabi milne par Hindi sandesh dikhta hai, aur
darwaaza khulne par +50 score. Settings: **3 lives, 180 second ka
timer**.

**Tutorial steps (estimate ke saath):** khelo — pehle chaabi, phir
darwaaza (~2 min, estimate) → pehredaar ki raftaar/doori badlo
(~2 min, estimate) → chaabi nayi jagah chhipao, darwaaze se pehle hi
(~2 min, estimate) → jaanch chalao, pura khelo, link bhejo (~2 min,
estimate).

**Validator:** koi error nahi, **koi warning bhi nahi** — chaabi
darwaaze se pehle milti hai aur manzil tak ka rasta validator ke
hisaab se banta hai.

## 3. बाज़ार सिक्का-दौड़ — Bazaar Coin Run

- **Difficulty:** कठिन (hard) — teeno mein sabse tez.
- **Tutorial time: lagbhag 7.5 minute (estimate)** — 4 steps ka
  likha hua andaaza hai, naapa hua samay nahi. (Tutorial chhota hai,
  par level khud sabse kathin hai — dono baatein alag hain.)
- **Description (template se):** "समय के साथ दौड़: बटन से चलती
  प्लेटफ़ॉर्म चलाओ, सिक्कों की लाइन बटोरो, 90 सेकंड में मंज़िल।"

**Level mein kya hai (asal data):** 44×14 tiles ka bazaar — sunehri
sadak, peeche dukaanon ke saamne wale hisse. **12 sikke** (ek bonus
sikka 5 value ka hai), 3 khatre (gira tel jaisi jagah), ek checkpoint,
2 Hindi signboard, aur **2 chalti platform**: pehli ek **switch
(button)** dabane se chalti hai aur sikkon ki line ke neeche se le
jati hai, dusri ek chhoti lift hai jo bonus sikke tak shortcut deti
hai. Do rule lage hain: 10+ sikke par +100 score, aur 20 second
bachne par "जल्दी करो!" wala sandesh. Settings: **3 lives, 90 second
ka timer**.

**Tutorial steps (estimate ke saath):** khelo — button dabakar
platform chalao, sikke batoro (~2 min, estimate) → timer 60 ya 120
second karke dekho (~1 min, estimate) → sikkon ki nayi line ya
platform ki doori badlo (~2.5 min, estimate) → jaanch chalao, pura
khelo, dost ko chunauti do (~2 min, estimate).

**Validator — ek warning hai, saaf likhi hui:** koi error nahi, aur
har sikka/checkpoint/manzil pahunchne layak hai, **lekin ek warning
aati hai: `MOVING_PLATFORM_NOT_MODELED`** ("यह चलता प्लेटफ़ॉर्म जाँच
में नहीं गिना गया"). Wajah ye hai ki switch se shuru hone wali
platform ko validator apne hisaab mein nahi ginta — switch ki haalat
uska model nahi karta. Ye jaan-boojhkar aisa rakha gaya hai: platform
sirf shortcut hai, uske neeche zameen wala rasta pura chalne/koodne
layak hai, isliye level platform par chadhe bina bhi pura hota hai.
Phir bhi sach yehi hai — platform wala rasta validator se sabit nahi
hota, use khud khelkar dekhna hoga.

---

## Validator ke baare mein saaf baat

- Teenon templates validator pass karte hain: **errors 0**, kuch bhi
  unreachable nahi. Bazaar wali ek warning upar saaf likhi hai;
  baaki do mein warning bhi nahi hai.
- Validator ek **andaaza (approximation) hai, guarantee nahi**:
  khiladi har tile ke beech se koodta maana jata hai, kinare se kood
  aur chhoti kood nahi gini jati, dushman simulate nahi hote. Jo
  level validator ko theek lage, use bhi khud khelkar dekhna chahiye.
- Kood jaan-boojhkar naram rakhi gayi hain (chadhai ≤2 tiles, khaai/
  khatra ≤2 tiles), taaki pehli baar touch par khelne wala bhi
  teenon pure kar sake — ye design ka iraada hai, naapa hua result
  nahi; asal phone par test abhi UNTESTED hai aur pilot replies
  awaited hain.

## Kaunsa pehle chunein?

1. **Pehla game hai** → बारिश वाली गली (aasan, timer nahi).
2. **Chaabi-darwaaza aur pehredaar chahiye** → हवेली से भागो
   (madhyam).
3. **Samay ke saath daud aur chalti platform** → बाज़ार सिक्का-दौड़
   (kathin).
