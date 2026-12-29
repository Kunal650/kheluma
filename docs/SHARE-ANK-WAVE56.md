# Share Ank Aur — Wave 56 (Task 343)

> **Wave 57 sweep note:** neeche seema mein likha
> "board/ledger/README numbers coordinator badlega"
> integration se pehle ka bayaan hai — Wave 56
> integration ho gaya, current board `docs/BOARD.md`
> par hai. Baaki seemaein aur real phone/screen-reader
> UNTESTED barkaraar hain. Ye doc us samay ka record hai.

Wave 55 (`docs/SHARE-LIPI-WAVE55.md`) mein sab 66 Unicode
Nd ank-block aur 30 Bharatiya lipi fix hue the. Is task
mein ank ke aur kinare probe se jaanche (lagbhag 250
roop-jaanch, har roop akele / sahi ke saath doosra / kata /
badla): mile-jule ank (Devanagari+Latin ek hi link),
ank ke saath zero-width/ZWJ/keycap/combining viram, ank
separator (comma/underscore/space), ank ulta kram RTL
chipka, ank ke baad danda/viram, purane ank roop,
mathematical ank, superscript/subscript ank, ank wala
game naam link ke saath. Safai `src/share.js` mein hai
(`DIGIT_ONE_RE`, `ND_KEYCAP_RE`, `ASCII_KEYCAP_MID_RE`,
`skipLeadingPayloadJunk`, `tokenVariants`, `tryShareMarker`
ke mile-jule candidate join).

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai. Asal WhatsApp/
Telegram/Discord/email app paste ko kaise badalta hai, ye
bhi UNTESTED hai — yahan parse/decode ka vyavhaar bandha
hai. Pilot gate 0/10, users 0, revenue ₹0.

## Probe mein mile asal bug aur fix

- **Mile-jula numbering chipka sahi link todta tha:**
  `#g=g1.१2<...>`, `#g=g1.2१<...>`, payload ke beech
  `१2`/`2१`, trailing `2१` — Devanagari hissa numbering
  samjha jaata tha par Latin hissa payload mein chipak
  kar link corrupt kar deta tha (Wave 55 mein Devanagari+
  Brahmi chalta tha, Devanagari+Latin nahi). Ab seema par
  Latin ank hata kar bhi candidate banta hai; sahi roop
  CRC se hi khulta hai, kata/badla kabhi nahi.
- **Devanagari keycap aur combining viram marker todte
  the:** `g१️⃣.` (१ + VS16 + U+20E3) aur bina-VS `g१\u20e3.`
  ginati se bahar the; payload ke beech ASCII ank par
  keycap (`7️⃣`) ank hi hata deta tha; ank par combining
  viram/chihn (`g१्.`, `g1ँ.`, nukta, enclosing circle)
  marker todta tha. Ab Nd ank ka keycap ank bachakar
  hat-ta hai, payload ke beech ASCII keycap ank bachata
  hai (chipka trailing keycap numbering pehle jaisa
  hat-ta hai), aur marker ank ke baad `\p{M}` combining
  chihn chal jaate hain.
- **Dot ke baad chipka separator/numbering link todta
  tha:** `#g=g1.,<...>`, `#g=g1.।<...>`, `#g=g1.¹²<...>`
  (superscript), `#g=g1.①<...>`, Roman/Chinese/Ethiopic
  purana-ank numbering — akele nahi khulte the, bare roop
  (`khelog1.,<...>`) chup editor landing tha aur
  `isShareHash` jhooth bolta tha. Ab dot ke baad ka
  chhota non-payload hissa (64 akshar tak) chhodkar
  payload padha jaata hai, bare roop bhi khulta + gina
  jaata hai. Na khule to purana wajah-code
  `SHARE_BAD_ENCODING` hi rehta hai.
- **Underscore ank-separator corrupt girta tha:**
  ank-jodi ke beech `1_1`, grouped har-4/har-8 underscore,
  dot ke baad `_` — underscore payload ka apna akshar bhi
  hai, isliye blanket safai nahi; extra candidate roop
  (ank-jodi underscore hatao, ek-ek underscore hatao,
  regular group underscore hatao, leading `_`/`-`/`+`/`/`/`=`
  hatao) bante hain aur CRC faisla karta hai.

## Jaanche gaye kinare jo pin hue

- **Mile-jule ank ek-parat niyam par:** marker
  Devanagari payload Latin, marker Latin payload
  Devanagari, payload aadha-aadha aur baari-baari,
  numbering `१2`/`2१`/`१२3`/`१ 2`/`१,2`/`१_2` leading,
  separator aur trailing — akele khulta, count 1, doosra
  game duplicate, kata/badla kabhi nahi.
- **ZWJ/ZWNJ/ZWSP/CGJ/VS16** g-ank, ank-dot, dot-payload
  aur payload ke beech; emoji ZWJ parivaar aur halant-ZWJ
  shabd ank ke saath pehle — sab khulta hai.
- **Separator:** comma/space grouped payload, comma-space
  groups, ank-jodi comma/space/underscore, Devanagari
  ank-jodi underscore, Bharatiya number `१,२३४` pehle,
  soochi `१,` — sab khulta hai; soochi mein do link
  duplicate.
- **RTL ulta kram:** RLO/RLE wrap, Urdu ank dono taraf
  chipka, ulta dikhne wala Urdu ank, isolate ank, Hebrew
  ank chipka, Arabic percent ank — khulta + gina jaata
  hai, do link duplicate. Ulta likha marker (`.१g`), ulta
  payload aur poora ulta link kabhi nahi khulta (CRC).
- **Danda/viram:** ank+danda pehle/chipka, danda/double-
  danda dot ke baad, danda payload beech, link+danda+ank
  trailing, ank-danda vaakya dono taraf — khulta hai.
- **Purane ank roop** (Roman, Chinese, Ethiopic, Greek,
  circled, parenthesized, full-stop, negative/double
  circled, superscript, subscript, fraction): leading
  numbering, trailing chipka, naam pehle, separator beech
  extra — sahi link khulta hai.
- **Mathematical ank:** paanchon roop (bold, double-
  struck, sans, sans-bold, mono) marker/payload/leading/
  trailing, math marker + Devanagari payload, math ank
  naam pehle — ek-parat/halka niyam par.
- **Ank wala game naam:** `Level १२३`, `खेल 2026`,
  `g1. wala khel`, `१२३`, `Khel १,०००`, `Score ५०/१००`
  aadi naam ke link akele, naam text + link, naam chipka,
  link + naam — sab khulta hai. Naam mein `g1.` ho to
  ginati 2 hoti hai par sahi link CRC se khulta hai;
  7 naam-nishan + sahi = 8 khulta, 8 + sahi = 9 budget
  duplicate; do ank-naam do link duplicate.
- **Budget ginati naye mix exact:** plain + mile-jula
  leading + Devanagari keycap + comma-leading +
  underscore-grouped + superscript-leading + RLO +
  danda-leading wahi game = 8 khulta, count 8; +1 = 9
  duplicate, count 9. Saat wahi + aathvaan doosra =
  duplicate. Nakli comma candidate (`#g=g1.,AAAA`) bhi
  budget bharta hai.
- **Kata/badla kabhi nahi (CRC pin barkarar):**
  mile-jula leading, keycap, combining virama, comma-
  leading, underscore-grouped, superscript-leading, RLO,
  danda-leading roop mein cut 1/3/8/20/40 aur badla
  akshar — kabhi nahi khulta, wajah ke saath invalid;
  sahi link ke saath kata roop sahi ko khulne deta hai.
- **Innocent text waisa hi:** `score १.५ hai`,
  `1_000 rupaye`, `१,००० rupaye`, `level ¹² hai`,
  `g१। agla`, `१️⃣ pehla`, `score 𝟏.𝟓 hai`, `१। २। ३।`,
  `g,1.5 hai` — editor landing, nishan nahi.

## Seema

- Purana-ank/superscript/subscript/circled marker
  (`g¹.`, `g₁.`, `g①.`, `gⅠ.`, `g一.`) Wave 55 ki seema
  hi hai — Nd ank nahi hai; wajah ke saath invalid, sahi
  link ko nahi rokta, ginati 0.
- Superscript/subscript payload ank (`¹` se badla ank)
  seema hai — akele kabhi nahi khulta, sahi link CRC se
  khulta hai.
- Comma/underscore marker ke beech (`g,1.`, `g_1.`,
  `g1,.`, `g1_.`) seema hai — space wala roop khulta hai;
  innocent `g,1.5 hai` editor landing hi rehta hai.
- Danda dot ki jagah (`g१।.`) aur math akshar `g`
  (`𝐠𝟏.`, `𝗀𝟣.`) purani seema hi hai.
- Dash/slash ank-jodi separator payload ka apna akshar
  hai — seema. ASCII ank chipka trailing (`<link>1`)
  payload hi hai — purana pin barkarar.
- Address bar mein encoded link paste karne par browser
  kya karega woh browser ka faisla hai, asal browser
  UNTESTED.
- Board/ledger/README numbers coordinator badlega — is
  task mein nahi badle.

## Test

`test/share-ank-wave56.test.mjs` — 11 test: mile-jule
ank, ZWJ/keycap/combining viram, separator, RTL ulta
kram, danda/viram, purane ank + superscript/subscript,
mathematical ank, ank wala naam, budget mix 8/9,
kata/badla CRC negative, innocent + seema + source pin.
Saath mein purane share/landing tests chalaye gaye —
128 pass (117 purane + 11 naye); share-card/QR/notice/
load-time sambandhit 111 pass.
