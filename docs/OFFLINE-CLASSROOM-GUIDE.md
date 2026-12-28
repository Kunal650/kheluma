# Kheluma Offline Classroom Guide — Bina Internet Pilot Session

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0**

Ye guide us classroom ke liye hai jahan session ke din internet nahi
hai ya bharosa nahi hai — aur sirf 2–3 phone par 10 bachcho ko pilot
session karwana hai. Ye `docs/PILOT-RUNBOOK.md` aur
`docs/TUTOR-CHECKLIST.md` ka saathi document hai, unka badal nahi:

- Consent script, safeguarding niyam aur minute-by-minute flow
  **runbook** wala hi rahega. Session se pehle runbook ka consent
  script zor se padho — offline hone se consent optional nahi hota.
- Session se pehle/during/baad ki checklist **TUTOR-CHECKLIST** wali
  hi hai; ye guide sirf offline taiyaari aur phone rotation jodti hai.
- Numbers `docs/PILOT-SCORECARD.md` mein hi bharte hain, usi ki
  paribhashaon se. Offline session mein bhi paribhasha nahi badalti.

**Sach pehle:** Kheluma ek shuruaati, free, open-source prototype hai.
Users 0, revenue ₹0. Ye game **banane** ka tool hai, **play-and-earn
bilkul nahi** — paise/prize ka koi vaada nahi, pilot mein koi payment
nahi maanga jaata, kids kabhi payer nahi hote. Minors sirf
guardian/tutor ki maujoodgi mein, consent guardian/tutor se, koi DM
nahi, sab kuch supervised session mein — ye niyam
`docs/TUTOR-CHECKLIST.md` (Safeguarding + consent) se hain aur offline
classroom mein bhi poore lagu hain.

## Sabse zaroori sach: offline "pehle din" se banta hai

Kheluma offline tabhi khulta hai jab wo usi phone ke usi browser mein
**pehle ek baar internet par khul chuka ho** — pehli load par page
phone mein save (cache) hota hai, uske baad bina internet khul sakta
hai (`docs/CREATOR-GUIDE.md` §11). Iska matlab:

- **Session wale din pehli baar link kholna = internet chahiye.**
  Bina net wale din koi naya phone, naya browser ya incognito/private
  window kaam nahi karega.
- Cache **har phone + har browser ke liye alag** hai. Phone A par
  Chrome mein cache hai to Phone A ke dusre browser mein nahi hai,
  aur Phone B par bilkul nahi hai.
- Browser ka data/site data clear karne, ya browser badalne se cache
  aur save kiye game ja sakte hain. Session se pehle kisi phone par
  "clear data" mat karo.
- **Real phone par ye sab abhi UNTESTED hai.** Runbook ki honest limit
  yahan bhi lagu hai: kisi asli phone par offline classroom session
  abhi chalakar nahi dekha gaya. Neeche wala airplane-mode test isiliye
  hai — jo phone par sach mein chale, wahi PASS hai; jo na chale wo
  FAIL likho, aur jo test hi na hua wo **UNTESTED** rahega. Guide padh
  lene se kuch pass nahi hota (`docs/PHONE-CHECK-HINDI.md`).

## Pehla din (internet wala din) — har phone taiyaar karo

Session se **ek din pehle** (ya kam se kam kuch ghante pehle, internet
wali jagah par) har phone ke liye ye karo. Phone ko code naam do —
Phone A, Phone B, Phone C. Maalik ka naam kahin mat likho.

Har phone par, usi browser mein jo session mein use hoga (incognito/
private window **nahi**):

- [ ] Browser mein **kunal650.github.io/kheluma** kholo. Page poora
      load hone do; load mein kitna samay laga, note karo.
- [ ] Demo level ("बारिश वाली गली") mein **▶ खेलो** dabakar 30 second
      khelo — touch buttons (← → ↑) dab rahe hain ya nahi, ye runbook
      wala real-phone check hai, offline taiyaari ke saath hi kar lo.
- [ ] **बनाओ / Edit** mein ek tile lagao aur "सेव हो गया" wala save
      sanket aane do. Phir page reload karke dekho ki game
      **मेरे गेम** list mein wapas milta hai.
- [ ] Agar **📲 ऐप लगाओ (Install app)** button dikhe to use dabakar
      home screen par laga lo. Button na dikhe to browser menu mein
      "Add to Home screen" dekho. **Sach:** button dikhna browser par
      nirbhar hai — na dikhe to ye FAIL nahi hai, browser mein kholna
      bhi chalega, bas wahi browser use karna hoga.
- [ ] Home screen icon se (lagaya ho to) ya browser se Kheluma dobara
      kholkar dekho ki khulta hai.
- [ ] `kunal650.github.io/kheluma/verify.html` kholkar
      **▶ जाँच चलाओ / Run checks** dabao (`docs/PHONE-CHECK-HINDI.md`
      kadam 1). Service worker aur offline cache wali linein PASS
      aani chahiye. FAIL aaye to ek baar reload karke phir chalao;
      phir bhi FAIL rahe to wahi sach note karo — us phone ko offline
      bharose par mat rakho.
- [ ] Update banner ("नया अपडेट तैयार है") aaye to **usi din**
      internet par hi "अभी अपडेट करो" karke, uske baad neeche wala
      airplane-mode test dobara karo. Session wale din update mat
      karo; session ke beech banner aaye to "बाद में" dabao — page
      apne aap beech session mein nahi badalta.
- [ ] Phone charge karo (100% ke paas), jagah (storage) bhari ho to
      pehle khaali karo — cache aur save ko jagah chahiye. Kitni
      jagah lagegi, ye asal phone par **UNTESTED** hai.

## Airplane-mode test (har phone, pehle din hi)

Ye test paas kiye bina kisi phone ko offline session ke liye taiyaar
mat maano. Har phone par alag-alag karo aur result kagaz par likho:
Phone A/B/C, taareekh, har kadam PASS / FAIL / UNTESTED.

1. Airplane mode **chaalu** karo. Wi-Fi bhi band hai, ye dekh lo
   (kuch phone airplane mode mein Wi-Fi alag se chaalu rehne dete
   hain — tab test jhootha PASS dega).
2. Kheluma band karke dobara kholo (home screen icon ya browser se),
   phir ek baar reload bhi karo.
   **PASS** = bina internet editor khul gaya. **FAIL** = "internet
   nahi hai" wala page aaya.
3. Demo level khelo, phir **बनाओ / Edit** mein kuch badlo aur
   "सेव हो गया" aane do. Page band karke dobara kholo — badlav
   **मेरे गेम** mein mila to save offline kaam kar raha hai.
4. **🔗 शेयर करो (Share)** dabakar share link aur QR banao. Link/QR
   banna offline hona chahiye (game link ke andar hi hota hai, server
   par nahi jaata) — phir bhi jo dikhe wahi likho.
5. Wo QR **dusre taiyaar phone** se scan karo (airplane mode mein hi).
   Dusra phone pehle din cache ho chuka ho to game khulna chahiye.
   Ek hi phone khud ka QR scan nahi kar sakta — dusra phone na ho to
   ye kadam **UNTESTED** likho, tick mat karo.
6. **⬇ HTML गेम निकालो** dabakar HTML file download karo aur use
   file manager/Downloads se kholkar khelo. **Sach:** HTML export
   Kheluma page ke andar se file banata hai; offline cache se ye
   chalega ya nahi, ye asal phone par **UNTESTED** hai — isiliye ye
   kadam test ka hissa hai, vaada nahi. FAIL ho to session mein
   export par bharosa mat rakho (neeche "agar kuch fail ho" dekho).
7. Test ke baad airplane mode band karo. Phone ko session tak usi
   haal mein rakho — browser data clear nahi, browser badalna nahi.

Jo phone test fail kare, use session wale din "shayad chal jaye"
bolkar mat le jao. Ya to internet par dobara taiyaar karke test
phir karo, ya use ginna band karo aur rotation 2 phone par chalao.

## QR aur share link — offline ki sachchi seema

Ye hissa sabse zyada galat samjha jaata hai, isliye saaf shabdon mein:

- **QR code sirf link ka text hai, game QR ke andar nahi hota.**
  QR scan karne se dusre phone par wahi link khulta hai jo haath se
  type karne par khulta.
- **Share link khulne ke liye pehli baar internet chahiye ho sakta
  hai — ye sach hai.** Link `kunal650.github.io/kheluma#g=...` jaisa
  hota hai; game ka data link ke `#` wale hisse mein hota hai, lekin
  Kheluma page khud pehle phone tak pahunchna chahiye. Jis phone/
  browser mein Kheluma pehle cache ho chuka hai, wahan link offline
  khul sakta hai (upar kadam 5 mein test karo). Jis phone par
  Kheluma **kabhi nahi khula**, wahan bina internet link **nahi
  khulega** — QR scan karo ya link type karo, baat ek hi hai.
- Isliye classroom ke andar ek taiyaar phone se dusre taiyaar phone
  par QR chal sakta hai, lekin bachche ke ghar wale naye phone par
  wahi QR bina net nahi chalega. Bachcho ko ye pehle hi sach bata
  do: "Link pehli baar khulne ko internet chahiye; ek baar khul
  jaaye to phir bina net bhi khul sakta hai."
- Link banana aur QR dikhana offline hota hai (kadam 4), lekin link
  **bhejna** (WhatsApp waghera) internet maangta hai. Offline session
  mein link banana "share kar diya" nahi hai — scorecard mein wahi
  likho jo asal mein hua (`docs/PILOT-SCORECARD.md`: share matlab
  link asal mein kisi ko bheja).
- Bada game ho to link bahut lamba ho sakta hai aur QR ban hi nahi
  paayega (chetaavni dikhegi) — tab HTML/JSON file wala raasta lo.
  Lamba link kagaz par haath se likhna galtiyon bhara hoga; aisa
  vaada mat karo.
- Link jiske paas hai, wo game khel sakta hai. Game/signboard mein
  naam, number, pata kabhi mat likhwao.

## HTML export pen-drive se baantna

**⬇ HTML गेम निकालो** se ek akeli `.html` file banti hai jo browser
mein khulti hai — bina internet, bina Kheluma khole, bina account ke
(`docs/CREATOR-GUIDE.md` §8). Yahi offline baantne ka sabse pakka
raasta hai, kyunki file ke andar game aur player dono hain; pehli
baar khulne ko bhi internet nahi chahiye.

Lekin pen-drive wala hissa phone par aasan hamesha nahi hota. Sach:

- Phone se pen-drive mein file daalna aur pen-drive se dusre phone
  mein kholna — dono ke liye aksar OTG adapter/connector, file
  manager aur sahi app chahiye. Har phone par ye chalega, ye
  **UNTESTED** hai. Pehle din wahi phone + wahi adapter + wahi
  pen-drive jodkar asal mein test karo; test na ho to pen-drive ko
  plan ka pakka hissa mat banao.
- Kuch phone `.html` file ko browser ki jagah text ki tarah khol
  dete hain ya kholne se mana karte hain. Test mein ye dikhe to
  wahi sach note karo.
- HTML export tabhi banta hai jab Kheluma page website (https) se
  khula ho — cache se khula page bhi wahi hai, lekin offline export
  asal phone par **UNTESTED** hai (airplane test kadam 6). Export
  ki hui file ko khud file se kholkar usmein se dobara export nahi
  hota; wo sirf khelne ke liye hai.
- File ka naam game ke naam se banta hai — isliye game ke naam mein
  bachche ka asli naam/number kabhi mat likhwao. File ko pen-drive
  par `Creator-1-game.html` jaise code naam se rakho.
- Pen-drive par sirf game files rakho, bachcho ki koi personal cheez
  nahi. Drive tutor ke paas rahe; session ke baad files ka kya hoga
  (rakhna/delete) pehle tay karke bata do.
- Saath mein **⬇ JSON निकालो** wali file bhi nikaal lo to backup
  pakka hota hai: JSON dusre taiyaar phone ke editor mein
  **⬆ JSON लाओ** se khul jaata hai, aur wahan se remix/edit ho sakta
  hai. HTML sirf khelta hai, JSON editor mein wapas jaata hai.

Scorecard ke hisaab se: creator ka HTML/JSON file asal mein haath
mein dena **publish** ginna jaata hai (editor ke bahar chalne wali
file), paribhasha `docs/PILOT-SCORECARD.md` wali hi hai. File dena
aur link bhejna alag baatein hain — Notes mein saaf likho ki kya
hua: link bana, QR scan hua, file pen-drive par gayi, ya kuch nahi.

## 10 bachche, 2–3 phone — rotation plan

**Pehle samay ka sach:** runbook ka 30-minute session ek creator ke
apne phone ke liye hai. 10 bachcho ko 3 phone par ek hi 30 minute
mein "sabne bana liya" kehna jhooth hoga. Rotation mein ya to samay
badhana padega, ya do din mein baantna padega, ya kam bachcho ko
haath se karwana padega. Jo chuno, scorecard mein wahi likho —
"creators tried" sirf wahi ginne jaayenge jinhone asal mein maker
chalaya.

### Taiyaari (session se pehle)

- [ ] Har bachche ko code naam: Creator 1 … Creator 10. Asli naam,
      school, number kahin nahi.
- [ ] Print: `docs/PILOT-HANDOUT.md` har bachche ke liye, scorecard,
      neeche wali feedback slip, aur kagaz par level-planning sheet
      (khaali grid). QR poster chahiye to `print-qr.html` pehle din
      internet par kholkar print kar lo — lekin yaad rakho, poster
      ka QR naye phone par bina net nahi khulega (upar wali seema).
- [ ] Phone A/B/C airplane test PASS, charge full, Do Not Disturb
      chaalu (personal notification bachcho ko na dikhe), brightness
      beech mein. Tutor ka apna phone alag rakho — bachcho ke haath
      mein tutor ka personal phone dena ho to pehle notification aur
      personal apps ka dhyaan rakho; ho sake to session wale phone
      alag rakho.
- [ ] Ek phone par pichhle creator ke game **मेरे गेम** mein dikhte
      hain — ye shared phone ki sachchai hai. Bachcho ko pehle bata
      do: dusre ka game kholna/mitaana mana hai; apna game apne code
      naam se pehchano. Session ke baad games ka kya hoga, ye bhi
      pehle tay karo.

### Samay ka hisaab (imaandaari se)

Ek creator ka haath-wala samay runbook jaisa rakho: explore ~3
minute, banana ~10 minute, khelna/test ~4 minute, share/export ~3
minute = **~20 minute haath mein**, upar se handover ~2 minute
(game save check, agla creator baithna). Is hisaab se:

| Phone | Rounds | Kul samay (consent + demo + feedback samet) |
| --- | ---: | --- |
| 3 phone (4+3+3 bachche) | 4 rounds | ~4 × 22 + 20 ≈ **110 minute** |
| 2 phone (5+5 bachche) | 5 rounds | ~5 × 22 + 20 ≈ **130 minute** — do din mein 5+5 baantna behtar |

Sirf ek 45-minute period mile to sach ye hai ki 3 phone par zyada
se zyada ~6 bachche (2 rounds) haath se bana paayenge. Baaki kagaz
par level design karein aur agle din unki baari aaye. Aadhe bachcho
ko "tried" ginna galat hoga.

### Round kaise chalaye

1. **Minute 0–10 (sab saath):** runbook ka consent script zor se
   padho, offline wali sachchi baat batao ("aaj internet nahi hai,
   phone pehle se taiyaar hain; link pehli baar khulne ko net
   chahiye hota hai"), ek phone par demo level dikhao. Code naam
   baanto.
2. **Har round (~22 minute):** har phone par ek creator akela
   chalaye. Baaki bachche kagaz par apna level plan karein —
   shuruaat → sikke → kood → chaabi → darwaza → jhanda — aur
   signboard ka sandesh likhein. Kagaz wala plan baad mein phone par
   banana tez karta hai, aur intezaar bhi kaam ka banta hai.
3. **Madad ka niyam runbook wala hi:** creator ~2 minute atka rahe
   tabhi tutor ishara/factual jawab de, aur har madad (assist)
   scorecard mein likhi jaaye. Paas baitha dost madad kare to wo bhi
   assist hai — jodi mein banaya game ek bachche ka "unaided"
   nahi ginna jaayega. Isliye driver akela chalaye; dost chup
   dekhe ya kagaz wala kaam kare.
4. **Samay ginna:** "minutes to publish" mein creator ka haath-wala
   samay likho; intezaar/rotation ka samay Notes mein alag se likho
   (scorecard: break sirf tab chhodo jab note kiya ho). Phone shared
   tha, ye Device column/Notes mein saaf likho — apne phone wala
   real-phone check isse alag hai, use hua hua mat dikhao.
5. **Round ke aakhir mein (handover, ~2 minute):** creator apna game
   khelo/test kare, phir publish ka ek raasta poora kare — share
   link/QR dusre taiyaar phone par, ya HTML file nikaalkar tutor ko
   de. "सेव हो गया" dekh lo. Phir agla creator baithe; pichhle ka
   game mitaana nahi hai.
6. **Aakhri 10 minute:** kagaz wali feedback slip (neeche), dhanyavaad,
   handout ghar le jaane do. Ghar par link kholne ko pehli baar
   internet chahiye — ye baat phir sach-sach bata do, taaki ghar
   jaakar "link khula hi nahi" wali nirasha na ho.

## Bina net feedback — kagaz par

Phone ke andar **💬 पायलट राय दो** wala form hai, lekin uski raay
**sirf usi phone par rehti hai, kahin bheji nahi jaati**
(`docs/CREATOR-GUIDE.md` §12) — aur shared phone par 4 bachcho ki
raay ek hi phone mein ghul jaayegi. Isliye offline classroom mein
**kagaz wali slip hi mukhya feedback hai**; phone form optional hai,
us par bharosa mat rakho.

Har creator ko ek slip do (code naam pehle se likha ho, asli naam
nahi). Sawaal runbook/checklist wale hi hain:

```text
Code naam: Creator ___        Taareekh: __________
1. Rating (1–5, ghera lagao):   1   2   3   4   5
2. सबसे पहले कहाँ अटके?
   ______________________________________________
3. कोई बटन/शब्द समझ नहीं आया? Kaun sa?
   ______________________________________________
4. मज़ेदार लगा या मुश्किल, क्यों?
   ______________________________________________
5. मैं साथ न होता तो अकेले बना पाते?   Haan / Nahi / Shayad
6. Link/file किस दोस्त ko doge? (naam nahi, sirf "dost/bhai/behen")
   ______________________________________________
7. फिर से game बनाना चाहोगे, कब?
   ______________________________________________
8. एक चीज़ जो सबसे पहले ठीक करूँ?
   ______________________________________________
Mera game/quote share karne ki permission:  Haan / Nahi
```

- Slip par naam, number, school kabhi mat likhwao. Permission wala
  khaana khaali rahe to matlab **nahi** hai — chuppi haan nahi hoti.
- Slip usi din scorecard ke Notes mein utaaro, bachche ke apne
  shabdon mein. Slip surakshit jagah rakho; kaam ho jaaye to
  school/tutor ke niyam se nasht kar do.
- Koi bachcha likh na paaye to tutor uske bole shabd likhe aur slip
  par "tutor ne likha" note kare — jawab usi ka rahe, tutor ka nahi.

## Bijli aur battery tips

- Raat ko sab phone 100% charge karo; charger aur ho sake to power
  bank saath rakho. Classroom mein bijli jaaye to session battery
  par hi chalega — isiliye charge hi asal taiyaari hai.
- Session mein airplane mode chaalu rakho: net band rehne se battery
  bhi bachegi aur notification bhi nahi aayenge. **Dhyaan:** tutor ka
  apna phone airplane mode par **mat** rakho, taaki zaroorat par
  sampark ho sake.
- Brightness beech mein rakho (poori tez = battery tez khatm, bahut
  kam = Hindi padhna mushkil). Awaaz band/mute rakho — classroom mein
  3 phone ki awaaz shor karegi.
- **Battery kitni der chalegi, ye UNTESTED hai** — koi ghante wala
  vaada mat karo. Har round ke handover par battery % dekh lo aur
  scorecard Notes mein likh do; yahi asal data banega.
- Battery saver chaalu ho to phone dheera chal sakta hai; saver
  chaalu tha ya nahi, ye bhi note karo. Dheera chale to bachche ko
  dosh mat do.
- Koi phone 20% se neeche jaaye to agla round us par shuru mat karo:
  pehle creator ka HTML/JSON export nikaal lo, phone charge par
  lagao, rotation bache phone par chalao. Battery khatm hone se
  pehle export nikaalna hi game bachane ka raasta hai — save phone
  ke andar hai, cloud par nahi, aur phone band ho jaaye to game
  usi phone mein band rahega jab tak charge na ho.
- Bijli ho aur socket paas ho to ek phone hamesha charge par rakho
  aur rotation mein ghumao — lekin taar bachcho ke raaste mein na
  pade, ye suraksha pehle hai.

## Agar kuch fail ho jaaye (offline plan B)

- **Ek phone offline na khule:** use turant rotation se hatao, FAIL
  note karo, bache phone par rounds badhao ya samay badhao. Session
  ke beech mein internet dhoondhne mat niklo.
- **Sab phone fail:** session ko "ho gaya" mat dikhao. Kagaz par
  level design + demo ki baatcheet karo, scorecard mein sach likho
  (koi creator maker nahi chala paaya), aur internet wale din
  taiyaari karke naya din tay karo. Zero bhi valid pilot data hai.
- **QR na bane / link bahut lamba:** HTML file nikaalo; wo bhi fail
  ho to JSON nikaalo; dono fail hon to game phone mein save rehne
  do, wajah Notes mein likho, aur internet milte hi link bana kar
  creator ki permission se hi aage bhejo.
- **HTML export offline fail (kadam 6 wala FAIL):** publish ka
  raasta share link/QR dusre taiyaar phone par rakho, aur export
  wali kami ko bug ki tarah note karo — bachche ki galti bilkul nahi.
- **Pen-drive phone se na jude:** file phone ke Downloads mein hi
  rehne do, tutor baad mein cable/internet se le le. Pen-drive ke
  peeche round ka samay mat khaao.
- **Koi bachcha samjhe paise milenge, ya pareshan ho:** runbook wala
  stop rule — roko, galatfahmi saaf shabdon mein door karo, wording
  note karo. Consent wapas le to turant roko, bina sawaal.

## Session ke baad (usi din)

- [ ] Scorecard poora bharo: code naam, shared phone (A/B/C),
      offline/airplane tha, cache test PASS/FAIL, haath-wala samay
      aur intezaar alag, assists (dost ki madad samet), publish ka
      asal raasta (link/QR/file/kuch nahi), battery %, kahan atka
      (bachche ke shabdon mein), permission haan/na.
- [ ] Kagaz wali slips scorecard mein utaarkar surakshit rakho/nasht
      karo. Tutor summary mein sirf code naam aur wahi game links
      jahan permission mili ho.
- [ ] Jo offline kadam FAIL/UNTESTED raha, use waisa hi likho —
      khaaskar HTML export, pen-drive aur dusre phone par QR.
      Agli baar ki taiyaari wahi se sudhregi.
- [ ] Return session ke liye zyada se zyada ek reminder; peeche
      padna mana hai. Payment/pack ki baat session mein kabhi nahi.
- [ ] Numbers sachche rakho, zero samet. Board tab tak Users 0 ·
      Revenue ₹0 hi rahega jab tak asal, jaanchne yogya data na ho.

## Licence note

Ye guide, runbook, checklist aur handout **CC BY 4.0** hain —
attribution ke saath copy, print aur share kar sakte ho. Tool ka
code MIT hai. Creators ke game unke apne hain; commercial use
allowed hai, koi royalty ya revenue share nahi.
