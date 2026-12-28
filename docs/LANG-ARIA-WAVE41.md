# Aria Label Bhasha Jaanch Aur Gehri — Wave 41 (Task 267)

> **Wave 43 sweep note:** neeche wali seema — theme/music/size
> option Hinglish mein Devanagari/English label lete hain aur
> user-text (game naam) apna lang nahi leta — Wave 42 Task 272
> mein fix ho gayi hai (`docs/LANG-ARIA-WAVE42.md`:
> `labelHinglish`, script-lang, tally/feedback stale aria-live).
> Ye doc us samay ka record hai, current seema nahi; real
> screen-reader ab bhi UNTESTED hai.

Wave 38/39/40 (`docs/CARD-LANG-ATTRIBUTE-WAVE38.md`,
`docs/LANG-ATTRIBUTE-PAGES-WAVE39.md`,
`docs/LANG-GUARD-NEW-PAGE-WAVE40.md`) ne page/card ka `lang`
bandha tha, par attribute-text guard sirf lamba label pakadta
tha (≥20 Roman akshar `lang="hi"` ke neeche, ≥10 Devanagari
en/hi-Latn ke neeche) aur sirf static HTML ke
`aria-label`/`placeholder`/`title`/`alt` dekhta tha. Is task
mein jaanch gehri hui: chhota label bhi, `aria-description`/
`aria-roledescription`/`aria-valuetext` bhi,
`aria-describedby`/`aria-labelledby` ke target bhi, aur
`src/` ke dynamic aria string bhi. Hinglish har jagah
`hi-Latn`, English block `en`, galat lang kahin nahi. Chaar
tarah ke asal bug mile, sab fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan source-pin,
fake-DOM aur guard-mutation se vyavhaar bandha hai. Pilot
gate 0/10, users 0, revenue ₹0.

## Bug 1: chhote shudh-English aria-label lang="hi" ke neeche

Wave 39 ne ye seema likhi thi ("kuch section ke aria-label
shudh English hain") aur Wave 40 ka ≥20-akshar guard inhe
chhod deta tha. Ab label Hindi/mila-jula hai, section par
`lang="en"` nahi lagaya (andar ka Hindi bhi English ho
jaata) — Wave 40 ke verify fix wala hi tareeka:

| Page | Pehle | Ab |
|---|---|---|
| verify.html | Verify honesty note | जाँच की ईमानदार टिप्पणी |
| pilot-backup.html | Backup download / Backup restore / Safeguarding | बैकअप डाउनलोड / बैकअप रीस्टोर / सुरक्षा और डेटा का सच |
| pilot-day-checklist.html | Backup plan offline | ऑफ़लाइन बैकअप योजना |
| pilot-score-sheet.html | Pilot gate tick-box | पायलट गेट टिक-बॉक्स |
| pilot-time-tracker.html | Creator code / Milestone | Creator code चुनना / मील के पत्थर — milestone |
| index.html | Editor (toolbar) | बनाने के बटन Editor |

Visible heading/text nahi badla (pilot-backup ka
`<h2 lang="en">Backup download</h2>` waisa hi hai) — sirf
aria-label. Index ka `aria-label="Kheluma"` brand-naam hai,
anuvaad nahi; guard mein sirf exact ye ek value chhoot-ti
hai, uske aage English judte hi fail.

## Bug 2: index ke 13 aria-label bhasha badalne par badalte hi nahi the

Visible label badal jaata tha, par aria-label static
bilingual (Hindi+English) reh jaata tha — English/Hinglish
UI mein screen-reader Devanagari tukda `en`/`hi-Latn` awaaz
mein padhta. Fix:

- `src/apply-lang.js`: theme-select, music-select,
  music-volume, level-size, hud-customize, endtext-customize
  ke aria binding jude (maujooda STRINGS key se). Sirf aria,
  text nahi — select par textContent uske option mita dega.
- `src/app.js`: pan-toggle ka aria-label `panLabel` se,
  new-game/rename-game ka `NEW_GAME_LABELS` se, aur paanch
  rating radio ka naya `STRINGS.ratingWord` (रेटिंग/Rating)
  + ank se bhasha ke saath badalta hai.

Baaki index aria-label pehle se binding mein the (tool/layer/
tile/group/toolbar/canvas/feedback aadi — gin kar jaancha).

## Bug 3: signboard dialog Hinglish mein Devanagari aria-label

`signboardCardHTML` ka dialog aria-label aur dismiss button
sirf hi/en the; Hinglish UI mein "बोर्ड का संदेश" / "ठीक है"
`lang="hi-Latn"` ke neeche padha jaata (Wave 38 ki seema).
Ab hinglish label Roman hai ("Board ka sandesh" / "Theek
hai" — exporter ke purane swap wala hi shabd, woh swap ab
sirf bachaav hai). Board ka user text apna script-lang pehle
ki tarah leta hai.

## Bug 4: palette hint aur print-qr QR label

- Palette ka chhupa-hint (aria-live) English/Hinglish mein
  Devanagari button-naam "चीज़ रखो" quote karta tha, is
  dharna par ki toolbar label Hindi rehta hai — par
  apply-lang button text bhi badal deta hai (Place / Cheez
  rakho). Hint ab usi bhasha ka asal button-naam leta hai.
  (`test/hindi-copy-guard.test.mjs` ki allowlist mein
  palette-hint apvaad ab bekaar hai; takrao bachane ke liye
  use nahi chhua — coordinator chahe to hata de.)
- print-qr ka dynamic QR bina label ke banta tha, isliye
  default English `aria-label="QR code"` Hindi sheet
  (`lang="hi"`) ke andar jaata tha. Ab Hindi label jaata
  hai, static sheet wale label jaisa hi.

## Kya jaancha, kya pehle se sahi tha

| Jagah | Vyavhaar |
|---|---|
| Sab pages (auto-discover) | aria/title/placeholder/alt/description/roledescription/valuetext: shudh Roman ≥4 akshar `hi` ke neeche ya shudh Devanagari ≥4 en/hi-Latn ke neeche = fail; mila-jula bilingual static fallback chalta hai |
| aria-describedby/labelledby | Target page mein hona hi chahiye; target text ki script uske apne effective lang se mile (index canvas → help-text sahi; onboarding dialog → onboarding-body sahi) |
| Placeholder | Sirf do static hain aur dono sahi: print-qr ka Hinglish placeholder `lang="hi-Latn"` controls mein, tracker ka Hindi placeholder `lang="hi"` mein; src mein placeholder banta hi nahi |
| Title attribute | Palette button ka title apply-lang se entity label ke saath badalta hai; aur kahin title attribute banta nahi |
| Alt | Share-card img ka alt apply-lang se badalta hai |
| src aria string-table | Auto-discover: har `*aria*` tri entry hi=Devanagari, en/hinglish=Roman (20+ entry); remix ke function ariaLabel sample se bhi sahi |
| Generated HTML | Onboarding (dialog lang + aria + describedby), signboard (Bug 3 fix), touch (hinglish Roman-only; hi/en bilingual Wave 38 seema) teeno bhasha mein guard pass |
| Exporter | Canvas/mute/touch aria export bhasha mein (pehle se sahi, Wave 38/39 pin); signboard swap bachaav ke roop mein raha |

## Seemaein (honest)

- Real screen-reader asal mein awaaz badalta hai ya nahi —
  **UNTESTED**.
- Static bilingual aria-label (Hindi+English) pehli paint /
  JS-band haalat ka fallback hai; bhasha lagte hi dynamic
  wala use ek-bhasha kar deta hai (Bug 2 ke baad sab index
  label). Static pilot pages par bilingual label ek hi lang
  ke neeche rehta hai — purana jaan-bujhkar vyavhaar.
- Template/tutorial naam aur theme/music/size option
  Hinglish mein Hindi (Devanagari) ya English label lete
  hain kyunki unke hinglish field nahi hain — Wave 37/38
  wali seema, is task mein nahi badli. Ye visible option
  text hai, aria-label nahi; aria-label khud UI bhasha ka
  hai (Bug 2).
- Game naam jaise user text aria-label ke andar (template
  button, tab-conflict) apna lang nahi leta — Wave 38 seema.
- Board line English patti `lang="hi"` ke neeche hai —
  Wave 39/40 wali seema waisi hi (numbers coordinator ke).

## Test

`test/lang-aria-wave41.test.mjs` — 10 naye test, sab pass
(asal pages chhota-label guard, har attribute par mutation
dono disha, describedby/labelledby target, static fix pin,
apply-lang 6 binding fake-DOM teeno bhasha, app.js
pan/new/rename/rating pin, palette hint, print-qr QR label,
src aria table auto-discover + remix sample, generated
onboarding/signboard/touch).

Do purane pin naye vyavhaar par update hue:
`test/wave7-apply-lang.test.js` (fake page missing 12 → 18,
6 naye aria binding) aur `test/wave7-palette.test.js` (hint
har bhasha mein usi bhasha ka button-naam).

Badli files: `verify.html`, `pilot-backup.html`,
`pilot-day-checklist.html`, `pilot-score-sheet.html`,
`pilot-time-tracker.html`, `index.html`, `print-qr.html`,
`src/apply-lang.js`, `src/app.js`, `src/strings.js`
(ratingWord), `src/signboard.js`, `src/palette-visibility.js`,
do purane test pin, naya test, ye doc. Board numbers /
README / LEDGER / CHANGELOG / sw.js nahi chhue — coordinator
integrate karega. Push nahi kiya, push-staging nahi chhua.
