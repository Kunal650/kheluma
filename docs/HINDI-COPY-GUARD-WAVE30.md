# Hindi Copy Guard — Wave 30 Task 214

Kheluma: make 2D games in your browser. Users 0 · Revenue ₹0 · Cost ₹0.
Wave 29 Task 209 ne Hindi copy fix ki aur guard banaya, par guard ki
module list haath se likhi thi (29 module) — exporter, rules,
tutorial-levels, touch, editor palette jaise hisse dayre ke bahar
the. Wave 30 mein guard khud khojta hai aur copy ki nayi galtiyan
bhi pakadta hai. Board/README/ledger numbers nahi chhede.

## Ab guard kya-kya pakadta hai

`test/hindi-copy-guard.test.mjs` (15 tests). Coverage: **679 entries,
25 tables, 39 contributing modules**, `src/` ki saari 48 `.js` files
auto-discovery se import hoti hain.

1. **Har Hindi string mein Devanagari** — siwaye allowlist ke
   (descriptor, board line, language-naam, save idle khaali,
   exporter `htmlLang` code). Har apvaad ki wajah test mein likhi hai.
2. **Placeholder `{name}` teeno bhashaon mein same set** — multiset
   barabar, braces band, khaali `{}` nahi. Function labelon ki arity
   aur sample output bhi jaancha jaata hai.
3. **Hindi string English/Hinglish ki copy nahi** — emoji/viram/case
   hata kar tulna hoti hai, taaki "Share!" jaisi copy bhi pakdi
   jaaye. Ulta bhi: en string hinglish ki copy nahi (sirf chhote
   loanword label — Platform, Checkpoint, Rating, Zoom, Tile —
   chal sakte hain), aur English string mein Hinglish shabd
   (chaaho/karo/nahi...) nahi.
4. **Docs ke button-naam asal strings se match** — user docs jin
   buttonon ko dabane ko kehte hain (तैयार गेम, शेयर करो, चीज़ रखो,
   प्लेटफ़ॉर्म, ऐप लगाओ, नियम जोड़ो, रीमिक्स करो, नया गेम, लेवल
   जाँचो, चीज़ें, ईंट, सिक्का, चाबी, दरवाज़ा, मंज़िल, बटन, बोर्ड,
   वापस, फिर से, हिन्दी), wo naam kisi asal Hindi UI string mein
   poore shabd ke roop mein hona chahiye; button ka naam badla to
   guard fail karega aur docs bhi badalne padenge. Saath mein HTML
   static fallback text asal label se barabar jaancha jaata hai
   (`index.html` fb-phone/feedback-copy, `pilot-backup.html`
   download/restore button), aur purane naam (पटरी/टेम्पलेट/साझा
   करो/हिंदी/ख़ाली) ab zyada user-facing files mein banned hain.
5. **Nayi string apne aap dayre mein** — koi hardcoded module list
   nahi: `src/` ki har file import hoti hai; `tri`/`triTable` ke
   saath `labelHi/labelEn/labelHinglish` wale object, `tutorialLevels()`
   factory, exporter ka `EXPORT_UI` (ab exported) + runtime
   `FALLBACK` literal, aur `app.js` ke inline lang-ternary strings
   bhi jaanche jaate hain. Copy-marker wala module entry na de to
   guard fail karta hai (thumbnail ka non-exported fallback label
   count-lock mein hai). Hinglish-gayab aur sirf-Hindi label samooh
   (palette/theme/size/music naam, template/tutorial board-sandesh,
   tutor milestone/gate label) count-lock mein hain: naya aisa label
   judega to ginati badlegi aur guard rokega — hinglish do ya
   jaan-boojh kar count badhao.

Saath mein purane checks bane rahe: keys barabar, khaali/TODO string
nahi, en/hinglish mein Devanagari nahi, Hindi mein bekaar Latin
angrezi nahi (ab ek-akshar wale Latin shabd bhi, `2D` chhodkar),
hinglish canonical spelling (me, mein nahi; nahin/chaahiye/dabaao
bhi banned), dohra shabd aur double-space nahi.

## Is baar mili asal galtiyan aur fixes

- `src/pilot-backup.js` + `pilot-backup.html`: naya restore hint
  "हिंदी" likh raha tha — canonical "हिन्दी" kiya. Static download/
  restore button text asal Hindi label se alag tha ("Backup JSON
  download करो" / "चुनी हुई file से restore करो") — asal label
  ("⬇ बैकअप JSON डाउनलोड करो" / "⬆ चुनी हुई फ़ाइल से रीस्टोर करो")
  lagaya.
- `index.html`: feedback static label/button mein Latin angrezi thi
  ("फ़ोन model (optional)", "राय summary copy करो") — asal Hindi
  label ("फ़ोन मॉडल (चाहो तो)", "राय का सारांश कॉपी करो") lagaya,
  aria-label bhi.
- `assets/sample-pack/README.md`: "हिंदी सैंपल पैक" → "हिन्दी सैंपल
  पैक"; "टेम्पलेट" teen jagah → "तैयार गेम" (button ka asal naam).
- `docs/PAID-PACK-SPEC.md`: "हिंदी प्लेटफ़ॉर्मर" → "हिन्दी
  प्लेटफ़ॉर्मर". `docs/CREATOR-GUIDE-VIDEO-SCRIPT.md` aur
  `docs/ITCH-PAGE-DRAFT.md`: "तैयार टेम्पलेट" → "तैयार गेम".
- `src/exporter.js`: `EXPORT_UI` export kiya taaki guard use bhi
  jaanche (copy nahi badli).

## Mutation proof (jaan-bujh kar galti, phir restore)

1. `strings.js` share Hindi label ko English copy "🔗 Share" kiya —
   guard 3 jagah fail (Devanagari gayab, hi=en copy, Latin "Share").
   Restore ke baad pass.
2. Naya module `src/zz-mutation214.js` banaya jismein placeholder
   sirf Hindi/Hinglish mein tha — auto-discovery ne use pakda aur
   placeholder test fail hua. File hata di.
3. `rules.js` phrase ka `{n}` Hindi mein `{count}` kiya —
   placeholder test fail. Restore ke baad pass.

## Jaan-boojh kar chhoda (galti nahi)

- **Descriptor/board/language-naam** teeno bhashaon mein ek jaise —
  pehchan hai, anuvaad nahi (Wave 29 wala faisla).
- **Palette/theme/size/music naam** Hindi-first hain, hinglish mein
  bhi Hindi naam dikhta hai; template/tutorial board-sandesh aur
  validator note hi/en hain. Count-lock hai, chup-chaap nahi badhega.
- **Tutor milestone label** ("पहला tile लगाया", "Publish / share
  हुआ") tutor jargon hai; sirf wahi chaar Latin shabd allowed hain,
  naya Latin shabd fail karega.
- **गलत/ग़लती, खराब/ख़राब** nukta variants — Wave 29 wala faisla
  barkarar.
- **Internal audit docs** (TEMPLATE-*, NOVICE-AUDIT, LEDGER) mein
  purane naam itihaas ke roop mein hain — user docs nahi, isliye
  banned-list se bahar.
- Board/ledger/README numbers, claims, pricing — nahi chhede.
  Users 0, ₹0, play-and-earn nahi.
