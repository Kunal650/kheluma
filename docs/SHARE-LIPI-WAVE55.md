# Share Lipi Aur — Wave 55 (Task 338)

> **Wave 57 sweep note:** ank ke aur kinare Wave 56
> Task 343 mein band hue (`docs/SHARE-ANK-WAVE56.md`):
> mile-jula numbering, Devanagari keycap/combining viram,
> separator, purane ank roop aur superscript/circled
> chipka roop ab khulta hai. Neeche seema mein marker
> wala purana-ank roop aur math-bold `g` ab bhi seema
> hai, aur "board numbers coordinator badlega" wala
> bayaan integration se pehle ka hai — current board
> `docs/BOARD.md` par hai. Real phone/screen-reader aur
> asal chat-app paste ab bhi UNTESTED hai. Ye doc us
> samay ka record hai.

Wave 54 (`docs/SHARE-ENCODED-WAVE54.md`) mein 9 Bharatiya
lipi/Urdu ank khulne lage the. Is task mein bache hue
lipi/ank/roop probe se jaanche (lagbhag 300 roop-jaanch,
har roop akele / sahi ke saath doosra / kata / badla):
bache hue Bharatiya lipi ank, mixed-script ank, RTL chipka
text, Devanagari viram, alag-alag Unicode space/zero-width
roop. Safai `src/share.js` mein hai (`DIGIT_BLOCK_ZEROS`,
`foldDigitOne`, `QP_ONE_RE`, `foldCodepoint`,
`normalizeSharePaste`, `INVISIBLE_RE`).

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai, ye
bhi UNTESTED hai — yahan parse/decode ka vyavhaar bandha
hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Bache hue ank-block ginati se bahar the:** Sinhala
  `g෧.`, Tibetan, Limbu, Lepcha, Ol Chiki `g᱑.`,
  Saurashtra, Meetei Mayek, Brahmi, Sora Sompeng, Chakma,
  Sharada, Khudawadi, Newa, Tirhuta, Modi, Takri, Ahom,
  Warang Citi, Dives Akuru, Bhaiksuki, Masaram/Gunjala
  Gondi, Wancho, Nag Mundari, Tangsa, Mro, Hanifi
  Rohingya, Myanmar aadi — akele nahi khulte the, ginati
  0, doosra sahi game chhup jaata tha; payload ke ank in
  lipiyon mein badal jaayein to link corrupt girta tha.
  Ab ASCII/fullwidth chhodkar sab 66 Unicode Nd ank-block
  (Bharatiya + padosi + NKo/Adlam RTL + math/segmented
  ank) ek hi niyam par hain: marker `g<ank>.` (bare chipka
  aur space/colon roop bhi), payload ank rescue, aur
  entity/uesc/percent-UTF8/QP-UTF8 fold sab inhe ASCII ank
  maante hain. Chipke numbering ank ka purana niyam waisa
  hi hai — blanket badlaav nahi, warna chipka ank payload
  ban jaata.
- **NEL aur Braille blank space marker todte the:**
  `g\u00851.` (U+0085) aur `g\u28001.` (U+2800, dikhne
  mein khaali jagah) akele nahi khulte the, ginati 0;
  inke entity/percent/QP/uesc roop bhi band the. Ab dono
  plain aur encoded roop mein space fold hote hain.
  Baaki unicode space (figure, ogham, NBSP, narrow NBSP,
  medium math, ideographic, VT/FF, line/paragraph
  separator) pehle se khulte the — pin hue.
- **Bache zero-width/format marker todte the:** Mongolian
  free variation selector (U+180B–180D, U+180F), deprecated
  format U+206A–206F, interlinear annotation U+FFF9–FFFB,
  Hangul filler (U+115F/1160/3164/FFA0), Khmer inherent
  U+17B4/17B5, shorthand format U+1BCA0–1BCA3, musical
  format U+1D173–1D17A — marker ke beech aate hi link
  ginati se bahar tha. Ab ye adrishya safai mein hain.
  Saath mein purane zero-width (RLM/LRM, bidi embedding/
  isolate, ALM, CGJ, Mongolian vowel separator, word
  joiner) ke entity/uesc roop plain ke barabar nahi the —
  ab `foldCodepoint` unhe bhi adrishya fold karta hai.
- **Astral ank ke encoded/numbering roop band the:**
  Brahmi ank ka `\uD804\uDC67` (surrogate-pair uesc) aur
  `\u{11067}` (brace uesc) nahi khulta tha, aur payload
  se pehle chipka astral numbering ank (`g1.𑁧<...>`)
  poora link invalid kar deta tha. Ab dono uesc roop
  khulte hain aur leading numbering ank code-point se
  padha jaata hai. Encoded `g`/dot ke saath plain naya
  ank (`%67෧.`, `g෧%2E`, `=67෧.`, `&#103;෧.`) bhi
  variant fold se khulta + gina jaata hai; QP soft break
  naye ank ke aas-paas (`g=\n෧.`, `g෧=\n.`) bhi.

## Jaanche gaye kinare jo pin hue

- **Sab 66 Nd block:** har block ka marker aur payload-ank
  roop akele khulta hai, count 1, `hasSharePasteMarker`/
  `isShareHash` sach, sahi ke saath doosra game duplicate
  wajah, kata akele kabhi nahi. 30 Bharatiya lipi namune
  poore ek-parat niyam par (dono kram duplicate, wahi game
  khulta hai, kata + sahi aur sahi + kata khulta hai).
- **Mixed-script ank:** payload ke har ank alag lipi mein
  (Devanagari/Bengali/Urdu/Tamil/ASCII cycle, aur
  Sinhala/Ol Chiki/Brahmi cycle), marker ek lipi payload
  doosri, chipke do ank alag lipi mein — sab ek-parat
  niyam par. Leading/trailing mixed numbering ank chipka
  sahi link ko nahi todta.
- **RTL chipka:** Urdu/Hebrew shabd link se pehle/baad
  chipka, bare chipka, RLM/ALM marker mein, isolate
  (RLI/PDI) payload ke beech aur poore link ke aas-paas,
  Urdu vaakya + numbering ank — sab khulta + gina jaata
  hai. NKo/Adlam RTL ank marker bhi ek-parat niyam par.
- **Devanagari viram:** danda/double-danda/abbreviation
  sign link ke aas-paas, Hindi vaakya + danda, virama
  (halant) payload ke beech, Hindi shabd chipka bare/URL
  — sab khulta hai.
- **Budget ginati naye mix exact:** plain + Sinhala-ank +
  Brahmi-ank + NEL-space + Braille-space + FVS-zero-width
  + entity-Brahmi + Urdu-chipka wahi game = 8 khulta hai,
  count 8; +1 = 9 duplicate, count 9. Saat wahi + aathvaan
  doosra = duplicate. Nakli Sinhala candidate
  (`#g=g෧.AAAA`) bhi budget bharta hai.
- **Kata/badla kabhi nahi (CRC pin barkarar):** Sinhala/
  Brahmi-ank, NEL-space, FVS-zero-width, mixed-payload,
  Urdu-chipka roop mein cut 1/3/8/20/40 aur badla akshar
  — kabhi nahi khulta, wajah ke saath invalid; sahi link
  ke saath kata roop sahi ko khulne deta hai. Baaki sab
  roop mein bhi kata akele na-khule pin hai.
- **Innocent text waisa hi:** `score ෧.෫ hai`,
  `price ᱑.᱕ hai`, `کھیلو ۱۲۳`, `level g1। agla`,
  `𝐠𝟏.5 hai`, `khelog෧.5` — editor landing, nishan
  nahi. Naye fold se koi jhootha nishan nahi bana.

## Seema

- Viram-chihn dot ki jagah (`g1।`, `g1॥`, `g1॰`, Urdu
  full stop `g1۔`, Sinhala kunddaliya, Tibetan shad,
  Myanmar section) Wave 54 ki seema hi hai — nahi khulta,
  wajah ke saath invalid, sahi link ko nahi rokta; bare
  roop editor landing hai.
- Circled/superscript/subscript/parenthesized/Roman ank
  marker (`g①.`, `g¹.`, `g₁.`, `g⑴.`, `gⅠ.`) aur
  math-bold `g` (`𝐠𝟏.`) seema hai — Nd ank nahi hain.
  Object replacement (U+FFFC) marker mein seema hai.
- Dohra encoded marker (`%2567෧.`) kata-jaisa hai:
  nishan milta hai par khulta nahi — gehri parat ka
  Wave 53 niyam barkarar.
- Address bar mein encoded link paste karne par browser
  kya karega woh browser ka faisla hai, asal browser
  UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-lipi-wave55.test.mjs` — 10 test: sab 66 Nd
block marker + 30 Bharatiya ek-parat, payload ank sab
lipi + mixed-script, astral encoded + encoded-g/dot
mixed, RTL chipka, Devanagari viram, NEL/Braille space +
zero-width, budget mix 8/9, kata/badla CRC negative,
innocent editor landing, seema + source pin. Saath mein
purane share/landing tests chalaye gaye — 107 pass;
load-time/shell budget test 5 pass.
