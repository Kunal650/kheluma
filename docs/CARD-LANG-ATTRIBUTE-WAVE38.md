# Card/Dialog/Page Lang Attribute Jaanch — Wave 38 (Task 252)

Wave 36/37 (`docs/OPEN-CARD-LANGUAGE-WAVE36.md`,
`docs/OPEN-CARD-LANGUAGE-WAVE37.md`) ne khula card bhasha
badalne par re-render kiya tha. Is task mein `lang` attribute
jaancha: bhasha badalne par `html lang` update hota hai ya
nahi, har card ka `lang` asal content ki bhasha se milta hai
ya nahi, Hinglish ka sahi roop har jagah ek hai ya nahi, aur
user ke likhe text (signboard/game naam) par galat `lang` to
nahi lagta. Paanch asal bug mile, sab fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM/unit
test aur source-pin se vyavhaar bandha hai. Users 0,
revenue ₹0.

## Hinglish ka sahi lang

Hinglish ka BCP-47 roop **`hi-Latn`** hai (Hindi, Latin
script) — `lang="hinglish"` koi valid tag nahi hai. App ka
`html lang`, share-notice, landing first-visit,
backup-reminder, win-share prompt aur exporter pehle se
`hi-Latn` bolte the. Neeche wale bug usi se alag the.

## Bug 1: tour card `lang="hinglish"` bolta tha

`src/onboarding.js` ka `renderOnboardingHTML` card par
`lang="${language}"` lagata tha — Hinglish mein seedha
`lang="hinglish"`, jo screen-reader samajh hi nahi sakta
(woh upar wale `html lang` par gir jaata). Fix: Hinglish par
`lang="hi-Latn"`, baaki jagah jaisa.

## Bug 2: user ka signboard text UI bhasha ka lang leta tha

Board par user jo likhta hai woh `props.text` mein jaata hai;
uski bhasha koi field nahi batata. Pehle card usey UI bhasha
de deta tha: Hindi UI mein Roman board ("Yahan koodo!")
`lang="hi"` (Devanagari awaaz) mein, English UI mein
Devanagari board ("यहाँ कूदो!") `lang="en"` mein padha
jaata. Fix (`src/signboard.js`): generic text ki script
gin kar lang chuno — Devanagari zyada to `hi`, Roman zyada
to English UI mein `en` warna `hi-Latn`, akshar hi na hon
(ank/emoji) to UI bhasha. `textHi`/`textEn` field apni
bhasha khud batate hain, woh pehle se sahi tha aur waisa hi
hai. Saath mein `signboardCardHTML` ab card ke `hi-Latn` ko
`hi` mein nahi girata, aur purana `lang: 'hinglish'` card
bhi `hi-Latn` banta hai.

Seema: Roman text English hai ya Hinglish, script se pata
nahi chalta — Hindi/Hinglish UI mein Roman board `hi-Latn`
milta hai (script sahi, awaaz Hindi-Roman). Ye andaza hai,
sach chhupaya nahi.

## Bug 3: rule `showText` ek-tarfa text par galat lang

Wave 37 ne ek-tarfa rule text jaancha tha (sirf `textEn` ya
sirf `textHi`) par sirf sandesh dekha tha, `lang` nahi. App
aur exporter dono card ko UI bhasha dete the: sirf English
sandesh Hindi UI mein `lang="hi"`, sirf Hindi sandesh
English UI mein `lang="en"`. Fix dono jagah: lang asal field
ka (`textEn` chuna to `en`, `textHi` chuna to `hi`).

## Bug 4: pilot-backup page ka html lang poore page ko jhooth bolta tha

`pilot-backup.html` ka zyadaatar hissa static Hindi hai;
bhasha button sirf kuch label badalta hai. Pehle English
chunne par `documentElement.lang = 'en'` ho jaata tha —
poora Hindi page English awaaz mein — aur Hinglish par
Roman label `lang="hi"` mein rehte the. Fix: `html lang`
`hi` sthir (page ki asal bhasha), aur jo hisse bhasha ke
saath badalte hain (headline, dono button, choose-label,
filename/restore hint, status, data list) apna `lang`
(`hi`/`en`/`hi-Latn`) khud lete hain.

## Bug 5: static pages par English descriptor bina lang ke

Har static page (`<html lang="hi">`) par English descriptor
"Kheluma: make 2D games in your browser" bina `lang` ke tha
— Hindi awaaz mein padha jaata. Fix: shudh English
descriptor par `lang="en"`, mile-jule (English · Hindi) par
English hisse ke chaaron or `<span lang="en">`. Exporter ke
descriptor mein bhi wahi span laga. `verify.html` ka English
descriptor bhi `lang="en"` hua.

## Kya jaancha, kya pehle se sahi tha

| Jagah | Lang vyavhaar |
|---|---|
| App `html lang` | Bhasha badalne par `hi`/`en`/`hi-Latn` update (pehle se sahi, pin) |
| Validate / keyboard-help card | Apna lang nahi, `html lang` se lete hain — content bhi wahi bhasha (validator ke teeno message har code par hain) |
| Signboard card | Bug 2 fix; dismiss/aria UI bhasha mein, Hinglish mein Hindi label (purana, board mein Hinglish field nahi) |
| Rule `showText` card | Bug 3 fix |
| Onboarding tour | Bug 1 fix |
| Share-notice, first-visit, backup-reminder, win-share | Hinglish = `hi-Latn` (pehle se sahi, pin) |
| Update banner, tab-conflict, draft/backup banner | Apna lang nahi, `html lang` se — content chuni bhasha mein |
| Bada-QR overlay | Label/hint/band button `apply-lang` se badalte hain, `html lang` se milte hain |
| Exporter player | `html lang` export bhasha ka (`hi`/`en`/`hi-Latn`); signboard/rule Bug 2/3 wale fix wahan bhi |
| Static pages (13) | `html lang="hi"` (Hindi-first content), descriptor Bug 5 fix, kahin `lang="hinglish"` nahi |
| Pilot-backup | Bug 4 fix |

Export size pin: signboard/exporter/touch ka player code
thoda compact kiya taaki joda gaya lang code shrunk-export
budget ke andar rahe — pin nahi badhaya, vyavhaar nahi badla.

## Seemaein (honest)

- Real screen-reader asal mein awaaz badalta hai ya nahi,
  aur real phone par ye sab kaisa sunta hai — **UNTESTED**.
- Game naam jaise user text ke tukde (tab-conflict banner,
  backup-reminder, share-card caption, exporter `<h1>`) apna
  alag `lang` nahi lete; naam ki bhasha jaanne ka koi sachcha
  tareeka nahi hai (script-andaza naam par galat bhi ho sakta
  hai), isliye wahan andaza nahi lagaya. Poora sandesh
  (signboard) par script-andaza lagaya hai, upar likha hai.
- Hinglish mein theme/music label Hindi (Devanagari) aata hai
  (share caption, template card) kyunki unka Hinglish field
  nahi hai — woh tukda `hi-Latn` ke neeche rehta hai. Ye
  Wave 37 wali purani seema hai, is task mein nahi badli.
- Touch button ke aria-label Hindi+English dono bolte hain
  (`बायाँ / Left`) ek hi lang ke neeche — jaan-bujhkar purana
  vyavhaar hai (exporter usey ek bhasha kar deta hai), is
  task mein nahi chhua.
- App ka header tagline bhasha lagne par ek hi text ban
  jaata hai jisme English descriptor hissa bhi hai; woh tukda
  alag `lang` nahi leta. Static pages par woh span hai.
- Kuch static pages ke heading mein Roman Hinglish shabd
  Hindi page ke andar mile hue hain (pilot checklist aadi) —
  har tukde par lang lagana is task ke scope se bada tha;
  page ka mukhya lang Hindi sach hai.

## Test

`test/card-lang-attribute-wave38.test.mjs` — 10 naye test,
sab pass. Fix se pehle chalaya to 9 mein 6 fail the (tour,
signboard generic, signboardCardHTML, rule, pilot-backup,
static descriptor); 3 pass pehle se sahi vyavhaar pin karte
hain. Exporter descriptor wala test baad mein joda.

Sambandhit purane test (onboarding, signboard, wave6/7
signboard, open-card-language dono, exporter/export-*,
pilot-backup teeno, share-notice, landing, wave6-tour,
backup-reminder, win-share, accessibility-audit, a11y, app,
i18n, hindi-copy dono, poster, print-qr, rules, gameplay,
game-name-hindi, touch teeno) — kul naye samet 388 pass,
0 fail.

Badli files: `src/onboarding.js`, `src/signboard.js`,
`src/app.js`, `src/exporter.js`, `src/touch.js` (sirf
compact, size pin ke liye), `pilot-backup.html` aur baaki
static pages ke descriptor, naya test, ye doc. Board
numbers / README / LEDGER / CHANGELOG / sw.js nahi chhue —
coordinator integrate karega. Push nahi kiya,
push-staging nahi chhua.
