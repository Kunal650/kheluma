# खेलुमा हिंदी सैंपल पैक — मुफ़्त (Kheluma Hindi Sample Pack — Free)

खेलुमा (Kheluma: make 2D games in your browser) के लिए एक छोटा, मुफ़्त
सैंपल पैक। इसमें सब कुछ **original** है — कोई copied art, कोई copied
sound, कोई copied level नहीं। पैक का licence **CC BY 4.0** है (देखो
`LICENSE`); खेलुमा का **code MIT** है — दोनों अलग हैं।

A small, free sample pack for Kheluma (make 2D games in your browser).
Everything in it is **original** — no copied art, sounds, or levels.
The pack is licensed **CC BY 4.0** (see `LICENSE`); Kheluma's **code
is MIT** — the two licences are separate.

## इसमें क्या है / What's inside

| हिस्सा / Part | गिनती / Count | फ़ाइलें / Files |
| --- | ---: | --- |
| टाइल (SVG, 32×32) / Tiles | 9 | `tiles/tile-*.svg` |
| स्प्राइट (SVG, 64×64) / Sprites | 10 | `sprites/*.svg` |
| आवाज़ें (WebAudio synth params) / Sounds | 11 | `sounds/sounds.json` |
| तैयार टेम्पलेट लेवल (JSON) / Template levels | 2 | `templates/*.json` |

### टाइल / Tiles

टाइल के नाम खेलुमा के tile id से मिलते हैं (renderer के रंगों जैसे):
`tile-mitti` (1, मिट्टी), `tile-lakdi-platform` (2, लकड़ी one-way
platform), `tile-ghaas` (3, घास), `tile-patthar` (4, पत्थर),
`tile-eent` (5, ईंट), `tile-neela` (6, नीली), `tile-sunehra`
(7, सुनहरी), `tile-baingani` (8, बैंगनी), `tile-firozi` (9, फ़िरोज़ी)।

Tile names match Kheluma tile ids: earth (1), wood one-way platform
(2), grass (3), stone (4), brick (5), blue (6), golden (7), purple
(8), teal (9).

### स्प्राइट / Sprites

`hero` (खिलाड़ी), `sikka-coin` (सिक्का), `chaabi-key` (चाबी),
`darwaaza-door` (दरवाज़ा), `dushman-enemy` (दुश्मन),
`jhanda-goal` (मंज़िल झंडा), `diya-checkpoint` (दिया चेकपॉइंट),
`kaante-hazard` (काँटे), `board-signboard` (संदेश बोर्ड),
`button-switch` (बटन)।

### आवाज़ें / Sounds

`sounds/sounds.json` में कोई audio file नहीं है — सिर्फ़ WebAudio
synth पैरामीटर हैं (freq, freqEnd, at, dur, type, gain)। नाम और
पैरामीटर खेलुमा के `src/sfx.js` के `SOUND_RECIPES` से बिल्कुल मिलते
हैं: `jump`, `coin`, `door`, `win`, `lose`, `tap`, `hurt`,
`checkpoint`, `switch`, `key`, `stomp`।

No audio files — only WebAudio synth parameters, with names and
values matching `SOUND_RECIPES` in Kheluma's `src/sfx.js`.

### टेम्पलेट / Templates

दोनों खेलुमा schema v1 के game JSON हैं और खेलुमा के level validator
से PASS हैं (कोई error, कोई warning, कुछ भी unreachable नहीं):

1. `templates/gaon-ki-subah.json` — "गाँव की सुबह (सैंपल)": आसान
   लेवल, सिक्के, काँटे, लकड़ी platform, चेकपॉइंट, गश्त वाला दुश्मन,
   5 सिक्कों पर +1 जान का नियम।
2. `templates/kuaan-ki-chaabi.json` — "कुएँ की चाबी (सैंपल)": ऊपर
   बालकनी से चाबी, फिर दरवाज़ा; चेकपॉइंट, काँटे, समय-सीमा।

Both are Kheluma schema-v1 game JSON and pass Kheluma's level
validator (no errors, no warnings, nothing unreachable). Import one
in Kheluma, play it, then remix it into your own game.

## कैसे इस्तेमाल करें / How to use

1. Zip डाउनलोड करो (repo में: `node tools/build-sample-pack.mjs`)
   या `assets/sample-pack/` फ़ोल्डर सीधे इस्तेमाल करो।
2. टेम्पलेट JSON खेलुमा में import करो, खेलो, बदलकर अपना गेम बनाओ।
3. SVG टाइल/स्प्राइट अपने गेम या पेज में लगाओ — रंग और आकार बदलना
   भी ठीक है (CC BY 4.0)।
4. आवाज़ के पैरामीटर WebAudio oscillator से बजाओ, या खेलुमा की
   अपनी आवाज़ें ही रहने दो — नाम वही हैं।

1. Download the zip (from the repo:
   `node tools/build-sample-pack.mjs`) or use the
   `assets/sample-pack/` folder directly.
2. Import a template JSON into Kheluma, play it, remix it.
3. Use the SVG tiles/sprites in your game or page — recolouring and
   resizing are fine under CC BY 4.0.
4. Play the sound parameters with a WebAudio oscillator, or keep
   Kheluma's built-in sounds — the names are the same.

## Licence / लाइसेंस

इस पैक के assets (SVG, sounds JSON, template JSON, यह README)
**Creative Commons Attribution 4.0 International (CC BY 4.0)** के
तहत हैं — पूरा विवरण `LICENSE` फ़ाइल में है। इस्तेमाल करते समय
credit दो: "Kheluma Hindi Sample Pack by Kunal Kumar Roshan and
Kheluma contributors, CC BY 4.0"।

The assets in this pack are under **CC BY 4.0**; see `LICENSE`.
Credit: "Kheluma Hindi Sample Pack by Kunal Kumar Roshan and
Kheluma contributors, CC BY 4.0".

खेलुमा का **code** इस पैक का हिस्सा नहीं है और वह **MIT** licence
के तहत है (repo की root `LICENSE` फ़ाइल)। यह पैक मुफ़्त है; इससे
कोई कमाई का वादा नहीं है।

Kheluma's **code** is not part of this pack and stays under the
**MIT** licence (the repo root `LICENSE`). This pack is free; it
comes with no promise of income.
