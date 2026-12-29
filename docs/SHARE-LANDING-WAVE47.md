# Share Landing Aur — Wave 47 (Task 296)

> **Wave 49 sweep note:** neeche wala paste-safai model
> (`cleanPayload`, sirf whitespace/`-`/`_`/`.` percent-code, aur
> "`;`/`?` wala hissa ab bhi invalid hai" wala pin) Wave 48
> Task 302 mein aage badha (`docs/SHARE-PASTE-SAAF-WAVE48.md`):
> chat vaakya/wrapper/zero-width/URL-encoded/fullwidth mein
> chipka sahi link ab khulta hai, aur `;lang=`/`?utm=` param
> hissa alag hokar link khulta hai — purana invalid pin ulta
> hua. Kata/badla link ab bhi kabhi nahi khulta. Ye doc us
> samay ka record hai. Real phone/screen-reader ab bhi
> UNTESTED hai.

Wave 46 (`docs/PLAY-MODE-LOAD-WAVE46.md`, Task 292) ne boot aur
`hashchange` ko ek `openShareLanding()` raaste par laaya tha.
Is task mein share landing ke kinare gehraai se jaanche —
kharab/galat hash, aadha kata link, purana v1 link, remix
link, wahi link dobara kholna, editor mein unsaved kaam hote
hue share link, bhasha badal kar landing, bade game ka link.
Teen asal bug mile, sab pehle probe se saabit karke fix hue;
baaki kinare pin test bann gaye.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM boot
aur pure parse/decode se vyavhaar bandha hai. Asal browser
mein chat app se link click par hash mein kya chipakta hai,
yeh bhi UNTESTED hai. Pilot gate 0/10, users 0, revenue ₹0.

## Bug 1: boot par kharab link chupchaap demo khol deta tha

Kharab link edit mein status se bolta tha, par boot par woh
message aakhri `draw()` mita deta tha — status par aam
"✏️ बनाओ · बारिश वाली गली" aa jaata tha, card bhi nahi.
Link kholne wale ko pata hi nahi chalta tha ki link kharab
tha. Ab message `pendingStatus` mein bhi jaata hai, isliye
boot wala draw use dikhata hai; storage warning pehle se
pending ho to dono jud jaate hain. Hashchange wala raasta
waisa hi hai.

## Bug 2: copy-paste mein bigda sahi link khulta nahi tha

Poora sahi link in aam haalaton mein invalid ho jaata tha:

- Chat mein vaakya ke aakhir mein chipka `.` / `)` / `,` / `…`
- Lamba link wrap hokar beech mein aaya space/newline, ya
  browser ka banaya `%20` / `%0A`
- Kuch app ka `-`/`_` ko `%2D`/`%5F` kar dena
- Haath se type kiya `G=` key ya `G1.` prefix (key bhi,
  prefix bhi case-sensitive the)
- Bare `#g` chupchaap edit khol deta tha, wajah bole bina

Ab `cleanPayload()` (share.js) sirf payload alphabet
(A-Za-z0-9-_) ke **bahar** ke akshar saaf karta hai: whitespace
hat-ta hai, aakhir ka punctuation kat-ta hai, aur sirf
whitespace/`-`/`_`/`.` wale percent-code khulte hain (baaki
`%` waisa hi reject hota hai). Landing key (`g`/`lang`/`mode`)
case-insensitive hue, bare `#g` ab `SHARE_EMPTY` bolkar
invalid hai. Asal jaanch base64 + CRC phir bhi karta hai —
kata ya badla link ab bhi kabhi nahi khulta (har lambai par
kata, sample par har akshar badal kar jaancha). `;`/`?` wala
hissa ab bhi invalid hai, woh game ka hissa nahi ban sakta.

## Bug 3: save fail par unsaved kaam share link se gum ho jaata tha

Editor ka kaam save nahi ho paya ho (50-game limit ya quota,
save indicator error bol raha ho) aur tab share link khule,
to shared game editor ko kuchal deta tha. Kaam sirf draft
mein bacha rehta tha; remix dabate hi `queueAutosave()` woh
draft overwrite kar deta tha — unsaved kaam hamesha ke liye
gum, bina koi chetaavni. Save chalte hue (in-flight) link
aaye aur save fail ho, to bhi wahi hota tha: adopt epoch
badal deta tha, fail hua save pending/error dono kho deta tha.

Ab `openShareLanding()` pehle save settle hone deta hai
(hash beech mein badal jaaye to naya hash parse hota hai),
aur `autosaver.lastError` ho to link **nahi** kholta — card
se wajah bolta hai (teenon bhasha, bhasha badalne par card
nayi bhasha bolta hai): pehle purana game hatakar save hone
do ya backup download karo, phir page dobara kholo, link
chal jayega. Editor aur draft dono waise ke waise rehte
hain. Aam haalat mein (save chal raha ho aur ho jaaye) link
khulta hai aur purana kaam project list mein bacha rehta hai.

## Pin hue kinare (bug nahi mile)

- **Kata/badla/duplicate link:** har lambai par kata link aur
  sample par badla akshar kabhi decode nahi hota; duplicate
  `g` invalid; `mode=edit` maangne par bhi shared game
  play-first khulta hai; extra param (`utm_source`) link
  nahi todta.
- **Purana v1 link:** frame v1 raw aur v1 LZ dono landing par
  play mein khulte hain, remix button samet.
- **Remix link:** remix ka share link suffix samet khulta hai,
  uspar phir remix nayi pehchan ke saath banta hai.
- **Wahi link dobara:** bina payload hash (`#game`) no-op hai;
  wahi hash phir aane par fresh shared copy play mein khulti
  hai, aur beech mein kiya edit project list mein bacha rehta
  hai. Hash bilkul na badle to browser event bhejta hi nahi —
  woh kinara Wave 46 jaisa hi hai.
- **Bhasha badal kar landing:** notice aur remix button nayi
  bhasha bolte hain (notice dohra nahi hota), play session
  bacha rehta hai, hinglish mein remix edit mein laata hai.
  Link ka `lang=` param current/stored bhasha se haarta hai —
  encoder woh param banata hi nahi, isliye yeh sirf haath se
  banaye link ka kinara hai.
- **Draft banner baaki + share boot:** shared game play mein
  khulta hai, draft chunav banner par baaki rehta hai, remix
  crash draft overwrite nahi karta.
- **Bada game:** 256×256 map + 500 coin wala link 8,000 akshar
  se lamba banta hai, `long` warning bolta hai, phir bhi
  landing aur boot dono par play mein khulta hai, HUD naye
  game ka hota hai.

## Test

`test/share-landing-wave47.test.mjs` — 11 test: copy-paste
bigda link, kata/badla/duplicate/mode=edit, v1 + remix link,
boot kharab link message, save chalte hue unsaved kaam,
save-fail par link rok + card bhasha, wahi link dobara,
bhasha badal kar landing, bada game, draft banner + share
boot, source pin. Fix se pehle probe mein yahi vyavhaar ulta
dikha tha (boot status aam edit wala, punctuation/newline
wala link invalid, save-fail par editor kuchla aur remix ke
baad draft bhi gaya). Board/ledger/README numbers coordinator
badlega — is task mein nahi badle.
