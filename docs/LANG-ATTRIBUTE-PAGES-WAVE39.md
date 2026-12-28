# Sab Pages Lang Attribute Jaanch — Wave 39 (Task 257)

> **Wave 41 sweep note:** neeche wala lang guard poora nahi tha —
> Wave 40 Task 262 ki mutation jaanch mein saat chhed mile
> (.HTML/.htm/symlink page, script lang literal, chhote English
> block, aria-label, single-quote lang) aur do asal bug fix hue
> (descriptor span, verify.html aria-label)
> (`docs/LANG-GUARD-NEW-PAGE-WAVE40.md`). Ye doc us samay ka record
> hai; real screen-reader UNTESTED hai.

Wave 38 (`docs/CARD-LANG-ATTRIBUTE-WAVE38.md`) ne card/dialog
ka `lang` bandha tha. Is task mein sab HTML pages (recursive
auto-discover, print guard wala tareeka — 13 pages) aur export
hue HTML ka `lang` jaancha: har page ka `<html lang>` asal
content ki bhasha se mile, invalid BCP-47 (`lang="hinglish"`)
kahin na ho, bhasha badalne wale pages `lang` update karein,
static Hindi pages `lang="hi"` rakhein. Hinglish ka sahi roop
**`hi-Latn`** hi hai (Wave 38 pin). Chhe jagah asal bug mile,
sab fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan source-pin aur
text-node guard se vyavhaar bandha hai. Pilot gate 0/10,
users 0, revenue ₹0.

## Bug 1: print-qr controls poora Hinglish, lang="hi" ke neeche

`print-qr.html` ki controls patti (heading, samjhaya hua
paragraph, label, placeholder, Print button, `aria-label`)
Roman Hinglish hai, par page ka `lang="hi"` use Devanagari
awaaz mein padhta. Neeche wali sheet Hindi hai. Fix: controls
section par `lang="hi-Latn"`, sheet ke `aria-label` ko Hindi
("छपने वाली QR शीट") kiya, aur status sandesh apna `lang`
sandesh ke saath badalta hai — safalta/khaali sandesh
Hinglish (`hi-Latn`), link-check error Devanagari Hindi
(`hi`), QR-encode error Hinglish+English (`hi-Latn`).

## Bug 2: pilot-invite/poster kicker + toolbar Hinglish bina lang ke

Dono pages par kicker ("Pilot invite — tutor aur creator ke
liye" / "Pilot test — pehle khiladiyon ko bulawa") aur toolbar
ka Hinglish hissa ("Print karo dabao (ya Ctrl/Cmd+P), A4 par
ek hi page me print hoga…") `lang="hi"` ke neeche tha. Fix:
kicker aur Print button par `lang="hi-Latn"`, toolbar ke
Hinglish hisse ke chaaron or `<span lang="hi-Latn">` (pehla
Hindi tukda Hindi hi raha).

## Bug 3: verify page ke English anuvaad lang="hi" mein

`verify.html` par Hindi ke saath English anuvaad bhi hai, par
"Honest note" paragraph, pilot phone-check ka English
paragraph, help ka English hissa aur footer bina `lang` ke
the — poora English Hindi awaaz mein. Fix: teeno paragraph/
footer par `lang="en"`, help ke English hisse par
`<span lang="en">`.

## Bug 4: pilot-pack ke English heading/table hisse

`pilot-pack.html` ke "2 · Kheluma Pilot — Tutor Checklist" aur
"3 · Kheluma Founding Pilot — Scorecard" heading,
"Safeguarding + consent (non-negotiable)" heading, scorecard
table ke shudh English header/cell ("Minutes to publish",
"Paid commitment (approved path)?", "Published unaided
< 30 min" aadi) aur "Honest prototype:" / "Gate clearly
failed" / "Consent withdrawn" tukde `lang="hi"` ke neeche
the. Fix: un sab par `lang="en"`.

## Bug 5: pilot-backup ka "Backup download" heading

Static heading shudh English tha, bhasha badalne par bhi nahi
badalta (page ka baaki hissa Hindi hai, `html lang="hi"`
sthir — Wave 38 wala fix waisa hi hai). Fix: heading par
`lang="en"`.

## Bug 6: sample-pack ka English licence/attribution

CC licence ka poora English naam aur attribution line
("Kheluma Hindi Sample Pack by …") bina `lang` ke the.
Fix: dono par `lang="en"`.

## Kya jaancha, kya pehle se sahi tha

| Jagah | Lang vyavhaar |
|---|---|
| Sab 13 pages | Ek hi `<html lang="hi">` — static content Hindi-first hai (Devanagari sabse zyada; print-qr sheet aur verify ke Hindi hisse samet) |
| Invalid BCP-47 | Kahin `lang="hinglish"` nahi; har `lang` value `hi`/`en`/`hi-Latn` mein se ek (guard pin) |
| Descriptor | Har page par English descriptor `lang="en"` mein (Wave 38 fix, yahan sab pages par dobara pin) |
| Index (app) | Bhasha badalne par `html lang` `hi`/`en`/`hi-Latn` update (pehle se sahi, pin) |
| Pilot-backup | `html lang="hi"` sthir, badalne wale hisse apna `lang` lete hain (Wave 38, pin); Bug 5 fix |
| Baaki static pages | Bhasha switcher nahi hai; script se bane sandesh Hindi/mile-jule Hindi-first hain (tracker, tally, verify list) — `lang="hi"` sach hai |
| Export hua HTML | Teenon bhasha asal mein bana kar jaancha: `html lang` `hi`/`en`/`hi-Latn`, descriptor ka English hissa `lang="en"` span mein, shell text export bhasha ki script mein, anjaan bhasha Hindi par girti hai |
| Manifest | `lang: "hi"`, naam/vivaran Hindi — milta hai |
| og:locale | Sirf index par `hi_IN` — Hindi-first page ke liye sahi |

Guard (`test/lang-attribute-pages-wave39.test.mjs`): pages
auto-discover hote hain, isliye nayi page jude to woh apne
aap jaanch mein aayegi. Shudh Roman block (≥25 akshar, ek bhi
Devanagari nahi) `lang="hi"` ke neeche mile to test fail;
Devanagari block `lang="en"`/`hi-Latn` ke neeche mile to bhi
fail. URL/code-filename/title/board-line chhod kar (neeche
seema dekho).

## Seemaein (honest)

- Real screen-reader asal mein awaaz badalta hai ya nahi, aur
  real phone par ye sab kaisa sunta hai — **UNTESTED**.
- Board line ("Users 0 · Revenue ₹0 · …") English patti hai
  aur `lang="hi"` ke neeche hai. Use nahi chhua: uske numbers
  board-check/wave8 pin se bandhe hain aur board numbers
  coordinator sambhalta hai. Numbers wala kaam ho tab
  `lang="en"` jodna aasan hoga.
- Kuch section ke `aria-label` shudh English hain ("Backup
  download", "Safeguarding", "Pilot gate tick-box" aadi).
  Section par `lang="en"` lagane se uske andar ka Hindi
  content bhi English ho jaata, isliye wahan lang nahi lagaya;
  label chhota hai aur heading Hindi mein wahi baat kehti hai.
- Page `<title>` aur meta description mile-jule hain (Hindi +
  English descriptor, kuch meta Hinglish se shuru). Title par
  ek hi lang lag sakta hai; `html lang="hi"` mukhya bhasha ka
  sach hai. Meta par lang attribute hota hi nahi.
- Game naam (export `<h1>`/`<title>`) user ka text hai, apna
  alag `lang` nahi leta — Wave 38 wali seema, waisi hi hai.
- Bilingual aria-label ("जाँच चलाओ — Run the automatic
  checks" aadi) jaan-bujhkar purana vyavhaar hai, ek hi lang
  ke neeche rehta hai.
- Mile-jule Hindi paragraph ke andar ke English shabd
  (pilot, session, score sheet aadi) har tukde par lang nahi
  lete — woh Hindi vaakya ka hissa hain, page ka mukhya lang
  Hindi sach hai.

## Test

`test/lang-attribute-pages-wave39.test.mjs` — 10 naye test,
sab pass (13 pages auto-discover, BCP-47 guard, shudh-block
guard, descriptor, chhe fix ke pin, bhasha-badalne wale
pages, teenon export bhasha asal bana kar).

Sambandhit purane test (a11y, accessibility-audit, card-lang
wave38, exporter, pilot-backup teeno, pilot-invite, poster
dono, print-qr dono, sample-pack-page, verify, print guard
dono) — kul 211 pass, 0 fail.

Badli files: `print-qr.html`, `pilot-invite.html`,
`poster.html`, `verify.html`, `pilot-pack.html`,
`pilot-backup.html`, `sample-pack.html`, naya test, ye doc.
Board numbers / README / LEDGER / CHANGELOG nahi chhue —
coordinator integrate karega. Push nahi kiya,
push-staging nahi chhua.
