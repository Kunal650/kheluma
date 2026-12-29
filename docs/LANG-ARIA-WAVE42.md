# Aria Bhasha Jaanch Aur Gehri — Wave 42 (Task 272)

> **Wave 45 sweep note:** neeche wali bhasha-select jaanch ke baad har select ek saath bandha gaya (`docs/ARIA-SELECT-WAVE43.md`) aur Wave 44 Task 282 mein aur stale-select kinare fix hue (`test/select-sync-task282.test.mjs`). Ye doc us samay ka record hai. Real screen-reader ab bhi UNTESTED hai.

Wave 41 (`docs/LANG-ARIA-WAVE41.md`) ne static aria-label,
`aria-describedby` target aur index ke bandhe hue aria
jaancha tha. Is task mein woh kinare jaanche jo wahan bache
the: bhasha badalne par dynamic option/aria-live text,
user-text wale hisse (game naam, signboard, showText dabba)
ka script-lang, aur pilot pages ke dynamic aria. Saat
tarah ke asal bug mile, sab fix hue. Hinglish har jagah
`hi-Latn`, English block `en`, galat lang kahin nahi.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan source-pin,
fake-DOM aur asal generated HTML se vyavhaar bandha hai.
Khaas taur par `<option lang>` ko har screen-reader maanta
hai ya nahi, ye bhi UNTESTED hai. Pilot gate 0/10, users 0,
revenue ₹0.

## Bug 1: bhasha-select ke option purani bhasha mein reh jaate the

Option sirf boot par bante the. Boot Hindi mein ho aur user
English chune, to "हिन्दी" option `lang="en"` ke neeche aur
"English"/"Hinglish" Hindi UI mein `lang="hi"` ke neeche
padha jaata. Fix: `src/apply-lang.js` mein
`langOptionsHTML(lang)` — label UI bhasha ka, har option
apna lang khud leta hai (हिन्दी = `hi`, English = `en`,
Hinglish = `hi-Latn`; Hinglish UI mein "Hindi (Devanagari)"
Roman label `hi-Latn`). `applyLang()` har bhasha-badalne
par option dobara banata hai, chuni hui value bachi rehti
hai.

## Bug 2: rule Jab/Toh select Hinglish mein English label

`RULE_EVENTS`/`RULE_ACTIONS` ke paas `labelHinglish` pehle
se tha, par `src/app.js` ka pick `lang === 'hi' ? labelHi :
labelEn` tha — Hinglish UI mein "Coin collected" jaise
English option `lang="hi-Latn"` ke neeche. Boot aur
`applyLang()` dono jagah tri pick hua (Hinglish label Roman
hai, gin kar jaancha).

## Bug 3: theme/music/size ke paas Hinglish label hi nahi tha

Wave 41 ki seema thi: Hinglish UI mein theme/music/size
option Devanagari label (`गली`, `गली धुन`, `छोटा`) lete the
`lang="hi-Latn"` ke neeche. Ab `THEMES`, `MUSIC_LOOPS` aur
`LEVEL_SIZES` mein `labelHinglish` hai (Gali/Haveli/Mela/
Pahad, Gali dhun aadi, Chhota/Beech wala/Bada) aur select
option, template card ka theme/music hissa aur share-card
caption (aria-live) teeno wahi lete hain. `thumbnail.js`
share-card theme mein `labelHinglish` aage bhejta hai.
Hindi-copy guard ke missing-hinglish lock se ye teen samooh
bahar hue; "Haveli" en/hinglish ek jaisa loanword hai,
allowlist mein wajah ke saath juda.

Export size: Hinglish label aur Bug 5 ka script-lang export
runtime mein gaya, largest template (pahadi-rasta) 104,584 B
hua. Shrunk-export pin consciously 102 → 103 KiB
(`test/export-shrink.test.mjs`), 160 KiB gate se ab bhi
~57 KiB neeche.

## Bug 4: user-text hisse script ka lang nahi lete the

- **Projects select:** game-naam option ab script se lang
  leta hai (`userTextLang` in `src/apply-lang.js`:
  Devanagari zyada to `hi`, Roman zyada to English UI mein
  `en` warna `hi-Latn`, barabar/ank-matra par UI bhasha).
  Devanagari naam English UI mein `en` awaaz nahi lega.
- **Export `<h1>`:** game naam export bhasha ke bajaye apni
  script ka lang leta hai (Devanagari naam English export
  mein `lang="hi"`, Roman naam Hindi export mein
  `lang="hi-Latn"`). Shell ke aria-label/describedby export
  bhasha mein pehle se sahi the, teeno bhasha asal export
  bana kar jaancha.
- **Signboard card:** `card.lang` na ho ya anjaan ho to
  pehle UI bhasha andaza ban jaati thi — Devanagari board
  Hinglish UI mein `lang="hi-Latn"` ho jaata. Ab script hi
  sach hai; diya gaya sahi lang (textHi/textEn field) waisa
  hi bharosa hai.
- **Rule showText dabba:** `textHi` input par `lang="hi"`,
  `textEn` par `lang="en"` — Devanagari default "शाबाश!"
  English/Hinglish UI mein galat awaaz mein nahi padhega.
  `aria-describedby` hint target aur uski script teeno
  bhasha mein jaanchi.

## Bug 5: tally page ki dynamic line shudh English, valuetext nahi

`scorecard-tally.html` (`lang="hi"`) ki gate/phone/overall
line script se banti thi aur shudh English thi ("Real-phone
check: PASS", "Overall: pending") — static guard script
strip kar deta tha, isliye Wave 41 tak bachi rahi. Ab line
Hindi-mili hai ("असली फ़ोन जाँच Real-phone check",
"कुल मिलाकर Overall"). Progressbar par `aria-valuetext`
("actual / target") juda, render par update hota hai;
aria-label pehle se Hindi tha.

## Bug 6: feedback-status aria-live purani bhasha mein atka rehta tha

Feedback summary copy karne ke baad bhasha badlo to purani
bhasha ka text naye `html lang` ke neeche aria-live mein
reh jaata tha. `applyLang()` ab bhasha badalne par use
saaf karta hai (wahi bhasha dobara apply ho to nahi).

## Kya jaancha, kya pehle se sahi tha

| Jagah | Vyavhaar |
|---|---|
| STRINGS poori table | en/hinglish mein Devanagari sirf `langHi` autonym; hi mein shudh-Roman sirf descriptor (`lang="en"` span), board line (coordinator seema), `langEn`/`langHinglish` naam — exact set pin |
| Canvas aria + describedby | `canvasLabel` aur `help-text` dono binding mein, teeno bhasha script-sahi — ek badle doosra purana nahi |
| Save indicator / undo-redo aria | `setLang` dikhta state nayi bhasha mein dobara bolta hai (asal controller se jaancha); undo/redo aria teeno script-sahi |
| Pilot-backup dynamic label | `backupLabels` teeno bhasha script-sahi; status/list apna lang pehle se lete hain (Wave 38) |
| Tracker/tally Hindi label | Milestone aur gate criteria label Devanagari, `lang="hi"` se milte hain |
| Verify checkbox aria | Jaan-bujhkar bilingual (Hindi pehle) `lang="hi"` ke neeche — ek-tarfa jhooth nahi |
| Template/tutorial naam | Teeno ke `name`/`description` hinglish field maujood, aria-label usi se banta hai |
| Placeholder/title/alt dynamic | Src mein placeholder banta hi nahi; palette title aur share-card alt apply-lang se badalte hain (Wave 41 pin) |

## Seemaein (honest)

- Real screen-reader asal mein awaaz badalta hai ya nahi,
  aur `<option lang>` maanta hai ya nahi — **UNTESTED**.
- Export `<title>` mein game naam + brand suffix ek hi lang
  leta hai (title ke andar span nahi hota); `<h1>` fix ho
  gaya, title wali seema waisi hi hai.
- Mile-jule vaakya ke andar user naam (status "बनाओ ·
  <naam>", draft/tab-conflict/backup banner, share caption)
  apna alag lang nahi leta — vaakya ek hi text node hai.
  Shudh user-text hisse (option, h1, board) fix hue.
- Tally line mein "PASS"/"pending" English shabd Hindi
  vaakya ke andar hain — jaan-bujhkar, gate ka asal shabd
  wahi hai.
- Palette `ENTITY_PALETTE` ke paas ab bhi Hinglish field
  nahi hai (13 label, guard lock mein hai); dikhne wala
  button text/title apply-lang ke STRINGS se teeno bhasha
  mein badalta hai, isliye aria sahi hai.
- Board line English patti `lang="hi"` ke neeche hai —
  Wave 39/40/41 wali seema waisi hi (numbers coordinator
  ke).

## Test

`test/lang-aria-wave42.test.mjs` — 11 naye test, sab pass
(lang option teeno UI + app pin, userTextLang matrix, rule
select Hinglish, theme/music/size Hinglish + caption,
showText dabba lang + hint describedby, signboard script
detect, export h1 + shell aria teeno bhasha asal bana kar,
STRINGS script invariant exact apvaad set, tally
valuetext/line, pilot dynamic label, stale aria-live +
canvas/save/undo-aria).

Purane pin naye vyavhaar par update hue:
`test/share-card-auto.test.js` (theme shape mein
`labelHinglish`), `test/open-card-language-more.test.mjs`
(Hinglish caption "• Gali", hinglish→hi ek write),
`test/hindi-copy-guard.test.mjs` (missing-hinglish lock se
theme/size/music bahar, thumbnail marker lock 24 → 40,
"Haveli" loanword apvaad), `test/export-shrink.test.mjs`
(pin 102 → 103 KiB, wajah upar).

Sambandhit purane test (lang wave 38–41, apply-lang, a11y,
accessibility-audit, hindi-copy dono, export-shrink,
exporter, signboard teeno, rules, share-card, thumbnail,
wave9, tally, pilot-backup, i18n, app, open-card dono,
hud-aria, editor, sfx, renderer) — naye samet kul 342
pass, 0 fail.

Badli files: `src/apply-lang.js`, `src/app.js`,
`src/renderer.js`, `src/sfx.js`, `src/editor.js`,
`src/thumbnail.js`, `src/rules.js`, `src/signboard.js`,
`src/exporter.js`, `scorecard-tally.html`, chaar purane
test pin, naya test, ye doc. Board numbers / README /
LEDGER / CHANGELOG / sw.js nahi chhue — coordinator
integrate karega. Push nahi kiya, push-staging nahi chhua.
