# Lang Guard Nayi Page Jaanch — Wave 40 (Task 262)

Wave 38/39 (`docs/CARD-LANG-ATTRIBUTE-WAVE38.md`,
`docs/LANG-ATTRIBUTE-PAGES-WAVE39.md`) ne `lang="hinglish"` →
`hi-Latn` fix kiya aur sab pages par guard lagaya. Is task
mein mutation proof kiya: astayi nayi page root/subfolder
mein daal kar Wave 39 guard chalaya, phir page hata di.
Buniyadi galtiyan pakdi gayin, par saat chhed mile; guard
sakht hua aur do asal bug fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan source-pin,
fake-DOM aur guard-mutation se vyavhaar bandha hai. Pilot
gate 0/10, users 0, revenue ₹0.

## Mutation proof (pehle guard par)

Pakda gaya (guard FAIL): root page bina `lang`,
`lang="hinglish"`, khaali `lang=""`, subfolder page bina
lang/hinglish, `<html lang="en">` Hindi content par,
descriptor bina `lang="en"`, `lang="hi "` (trailing space),
`xml:lang="hinglish"`, aur andar ke single-quote/unquoted/
uppercase/space wale `lang="hinglish"` jab text lamba Roman
tha (block guard use `lang="hi"` ke neeche dekh kar fail
karta tha — sahi kaaran se nahi).

Nikal gaya (guard PASS — chhed):

| # | Mutation | Kyun nikla |
|---|---|---|
| 1 | `zz-mut.HTML` bina lang | discovery sirf chhota `.html` dekhta tha |
| 2 | `zz-mut.htm` bina lang | `.htm` discovery mein hi nahi tha |
| 3 | Symlink `zz-mut.html` → bina lang wali file | `entry.isFile()` symlink par false |
| 4 | Script mein `document.documentElement.lang='hinglish'` | script strip ho jaata tha, assignment jaancha hi nahi |
| 5 | 10 chhote English block (har ek <25 akshar) `lang="hi"` par | block guard sirf ≥25 akshar dekhta tha |
| 6 | Lamba English `aria-label` `lang="hi"` ke neeche | attribute text jaancha hi nahi jaata tha |
| 7 | Single-quote `lang='en'` ke neeche Devanagari | parser sirf `lang="..."` (double-quote) padhta tha |

Saath mein ek jhootha FAIL: sahi page
`<html dir="ltr" lang="hi">` exact-string regex
(`<html lang="hi">`) se fail ho jaata tha — nayi sahi page
attribute kram badalte hi guard tod deti.

Sahi nayi page (`lang="hi"` + Hindi + `lang="en"` wala
English block) pehle bhi pass thi, ab bhi hai.

## Guard sakht hua (`test/lang-guard-core.mjs`)

Wave 39 test aur naya Wave 40 test ab ek hi core guard
jaanchte hain:

- Discovery: `.html`/`.htm`, bada/chhota extension, subfolder,
  symlink page/folder (cycle guard ke saath); sirf
  `node_modules`/`.git` chhode.
- Attribute parser: naam case-insensitive (`LANG=` bhi lang
  hai), value double/single/unquoted, khaali `lang=""` bhi
  dikhta hai, duplicate `lang` fail. `data-lang="hinglish"`
  andar ka code hai, attribute nahi — pass rehta hai.
- `<html>` par `lang` hona hi chahiye aur value exact `hi`
  (static Hindi-first niyam); attribute kisi bhi kram/
  quoting mein chalega. Har `lang`/`xml:lang` value
  `hi`/`en`/`hi-Latn` mein se ek.
- Script ke seedhe literal: `el.lang = '…'`,
  `setAttribute('lang', '…')`, tag-jaisi template string mein
  `lang=…` — value wahi teen. Akela `let lang = 'hinglish'`
  andar ka code hai (mapping ke saath sahi), `dataset.lang`
  data-lang hai — dono pass.
- Chhote block jod kar: `lang="hi"` ke neeche chhote shudh
  Roman block kul ≥75 akshar aur Devanagari se zyada hon to
  fail (ulta bhi: en/hi-Latn ke neeche chhote Devanagari
  block). Maujuda pages par sabse zyada anupaat ~0.13 hai,
  isliye jhootha fail nahi.
- `aria-label`/`placeholder`/`title`/`alt`: lamba (≥20
  akshar) shudh Roman label `lang="hi"` ke neeche, ya
  Devanagari label en/hi-Latn ke neeche, fail. Mila-jula
  bilingual label purana jaan-bujhkar vyavhaar hai.

Mutation dobara chalaya (astayi page daal kar, phir hata
kar): upar ke saaton chhed ab guard FAIL karte hain, sahi
page aur `dir`-pehle wali page pass. Wahi mutation ab
`test/lang-guard-new-page-wave40.test.mjs` mein permanent
test hain (discovery ke liye astayi folder banta/mitta hai).

## Do asal bug fix

1. **Descriptor span bhasha badalne par mit jaata tha.**
   Static `index.html` mein English descriptor
   `<span lang="en">` mein hai, par `applyLangTo` ka
   textContent binding poora tagline likh kar span mita deta
   tha — Hindi/Hinglish UI mein English hissa `hi`/`hi-Latn`
   awaaz mein padha jaata (Wave 38 mein seema likhi thi).
   Fix: `src/apply-lang.js` mein `descriptorHTML(lang)`
   (English hissa `lang="en"` span, baaki html lang se),
   `src/app.js` applyLang ke baad use lagata hai.
2. **verify.html ka English aria-label.** Section ka
   `aria-label="Pilot first session phone check"` shudh
   English tha `lang="hi"` ke neeche (naye attribute guard
   ne pakda). Section par `lang="en"` lagane se andar ka
   Hindi bhi English ho jaata, isliye label Hindi kiya:
   `aria-label="पायलट पहली बैठक — फ़ोन जाँच"` (heading
   pehle se dono bhasha bolti hai).

## Dynamic / export kinare (jaancha, pehle se sahi)

| Jagah | Vyavhaar |
|---|---|
| App bhasha badalna | `html lang` `hi`/`en`/`hi-Latn` update; descriptor span ab bacha rehta hai (fix 1) |
| `applyLangTo` | khud `html lang` nahi chhuta (app ka kaam); anjaan bhasha Hindi text |
| Pilot-backup / print-qr | script lang literal ab guard mein bhi hain (`hi`/`hi-Latn` hi hain) |
| Export user game naam | `"><html lang="hinglish">`, `</title><script>…` jaise naam escape hote hain — ek hi `<html lang="hi-Latn">`, `lang="hinglish"` kabhi nahi banta |
| Export anjaan bhasha | `HINGLISH`/`hi-Latn`/`en-US`/khaali/null → Hindi (`hi`) |
| Signboard user text | `"><p lang="hinglish">…` escape, card ka lang script se (`hi`/`en`/`hi-Latn`) |

## Seemaein (honest)

- Real screen-reader asal mein awaaz badalta hai ya nahi —
  **UNTESTED**.
- Script mein dynamic lang value (`el.lang = kuchVar()`)
  static guard nahi dekh sakta; woh pages (app, pilot-backup,
  print-qr) ke apne pin test mein bandha hai. Nayi page
  dynamic lang laaye to uska apna pin test chahiye.
- Board line English patti `lang="hi"` ke neeche hai —
  Wave 39 wali seema waisi hi (numbers coordinator ke).
- Chhote block ka kul-jod niyam anupaat par hai: Hindi page
  mein kuch chhote Roman label (Print karo, UNTESTED) sahi
  maane jaate hain; page asal mein Roman ho tabhi fail.
- Title/meta mila-jule hain, game naam user text hai apna
  lang nahi leta — Wave 38/39 wali seemaein waisi hi.

## Test

`test/lang-guard-new-page-wave40.test.mjs` — 10 naye test,
sab pass (mutation har quoting/kram, script literal, chhote
block, aria-label, discovery .HTML/.htm/symlink, asal pages
saaf, descriptor dynamic, export user naam, signboard).

Badli files: naya `test/lang-guard-core.mjs`, naya test,
`test/lang-attribute-pages-wave39.test.mjs` (core guard
use karta hai), `src/apply-lang.js`, `src/app.js`,
`verify.html`, ye doc. Board numbers / README / LEDGER /
CHANGELOG / sw.js nahi chhue — coordinator integrate
karega. Push nahi kiya, push-staging nahi chhua.
