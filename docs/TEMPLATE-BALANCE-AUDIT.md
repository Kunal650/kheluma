# टेम्पलेट बैलेंस ऑडिट — छह टेम्पलेट, नापे हुए नंबर (Template Balance Audit)

> Kheluma: make 2D games in your browser — Hindi-first, no-code 2D
> platformer maker, open source (MIT).
> **Users 0 · Revenue ₹0** · Real-phone test **UNTESTED** — यह ऑडिट
> सिर्फ़ validator + scripted sim bot से नापा गया है, असली phone पर
> किसी इंसान ने नहीं खेला। कठिनाई के दावे असली खिलाड़ियों पर नापे
> नहीं गए हैं।
>
> Wave 23 Task 179 (2026-12-28): templates balance dobara jaanch.
> Guard test: `test/template-balance.test.mjs` — template badlo to
> pehle dobara naapo, phir test + ye doc saath update karo.

## तरीका (method)

हर टेम्पलेट दो तरह से जाँचा गया:

1. **Validator** (`validateLevel`): errors, warnings, unreachable
   चीज़ें, solution length (tiles में BFS रास्ता)।
2. **Scripted bot असली sim में** (`createSim`/`stepSim`): bot
   चाबी (अगर है) फिर मंज़िल की ओर दौड़ता है, ख़तरा/दुश्मन 1.4 tiles
   आगे दिखे या कदम रोके तो कूदता है। "जीतने योग्य" का मतलब यहाँ
   bot का **0 मौत** के साथ मंज़िल तक पहुँचना है — सिर्फ़ काग़ज़ पर
   रास्ता होना नहीं। इसके अलावा jump-hold (कूद कितनी देर दबाई:
   6–30 ticks) और trigger दूरी का sweep भी चलाया गया (60 parameter
   combos प्रति टेम्पलेट) ताकि एक ही timing पर निर्भर न रहें।

Bot इंसान नहीं है: trigger ≤1.1 tiles (आख़िरी पल कूदना) पर हर
टेम्पलेट fail होता है — यह bot की reaction सीमा है, लेवल का फ़ैसला
नहीं। Physics सीमा: कूद ऊँचाई ~3.34 tiles, दूरी ~4.74 tiles
(`VALIDATOR_MODEL`), खिलाड़ी रफ़्तार 220 px/s।

## नापे हुए नंबर (measured, fix के बाद)

| Template | कठिनाई | आकार | Lives | Timer | सिक्के (value) | दुश्मन | ख़तरे (सबसे लंबी कतार) | Checkpoint | Platform | Validator | Solution | Bot (0 मौत) | Bot सिक्के |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| monsoon-gali (बारिश वाली गली) | आसान easy | 36×14 | 5 | — | 8 (8) | 1 patrol r1 s40 | 2 (1) | 1 | 0 | PASS, 0 warning | 37 | WIN 4.87s | 5/8 |
| school-ki-chhat (स्कूल की छत) | आसान easy | 38×14 | 6 | — | 6 (6) | 1 patrol r1 s35 | 2 (1) | 1 | 0 | PASS, 0 warning | 39 | WIN 5.02s | 4/6 |
| haveli-escape (हवेली से भागो) | मध्यम medium | 40×14 | 3 | 180s | 7 (7) | 1 chase r3 s55 | 1 (1) | 2 | 0 | PASS, 0 warning | 36 | WIN 5.22s | 2/7 |
| mela-ki-raat (मेले की रात) | मध्यम medium | 42×14 | 4 | 150s | 7 (7) | 1 patrol r2 s45 | 2 (1) | 2 | 0 | PASS, 0 warning | 39 | WIN 5.55s | 6/7 |
| bazaar-coin-run (बाज़ार सिक्का-दौड़) | कठिन hard | 44×14 | 3 | 90s | 12 (16) | 0 | 3 (2) | 1 | 2 | PASS, 1 warning `MOVING_PLATFORM_NOT_MODELED` (by design: switch-platform shortcut है, ज़मीन वाला रास्ता validator से साबित है) | 40 | WIN 5.70s | 6/12 |
| pahadi-rasta (पहाड़ी रास्ता) | कठिन hard | 46×14 | 4 | 120s | 11 (15) | 1 patrol r1 s55 | 4 (2) | 1 | 2 | PASS, 0 warning | 51 | WIN 6.22s | 7/11 |

सभी छह: validator errors 0, unreachable 0 (हर सिक्का/चाबी/
checkpoint/मंज़िल पहुँचने योग्य), bot 0 respawn के साथ जीता।
कोई टेम्पलेट टूटा या असंभव नहीं मिला।

## एक असली दिक्कत मिली — और छोटा fix किया

**पहला गड्ढा full-hold कूद को सज़ा देता था (दोनों आसान टेम्पलेट)।**
Jump-hold sweep में: monsoon-gali में x=6 ईंट-कदम पर लंबी कूद
(hold ≥16 ticks — touch पर jump दबाए रखना सबसे स्वाभाविक है)
~x=9.5 पर land करती थी, ठीक x=10 वाले गड्ढे के किनारे के अंदर —
bot हर बार वहीं मरता था, lives ख़त्म होने तक। school-ki-chhat
में भी यही: x=8 कदम की full-hold कूद ~x=11.5 पर, x=12 गड्ढे के
किनारे में। Wave 5 में monsoon का गड्ढा x=8 से x=10 हटाया गया
था, पर full-hold landing के लिए runway फिर भी एक tile कम थी।

**Fix (सिर्फ़ template data, 1 tile):**

- monsoon-gali: hazard-1 x=10 → **x=11**, उसके बाद वाला सिक्का
  coin-3 x=11 → **x=12** (landing runway अब x=7..10)।
- school-ki-chhat: hazard-1 x=12 → **x=13** (runway x=9..12)।

**Fix के बाद नापा:** clean bot wins (0 मौत) monsoon 16/60 → **34/60**
parameter combos, school 12/60 → **30/60**; आसान टेम्पलेट अब हर
jump-hold (9/12/16/20/30 ticks) पर 0 मौत जीतते हैं — यह
`test/template-balance.test.mjs` में regression test है। Validator
दोनों पर PASS, 0 warning, unreachable 0 ही रहा। बाकी बचे fail
combos bot-सीमा हैं (trigger ≤1.1 = आख़िरी पल कूद, या 6-tick की
बहुत छोटी कूद), किसी एक जगह का trap नहीं।

## कठिनाई का फ़ैसला (measured आधार पर)

- **आसान (monsoon, school): सही है।** Timer नहीं, lives 5–6,
  ख़तरे सिर्फ़ 1-tile, दुश्मन धीमा (35–40 px/s = खिलाड़ी का
  ~16–18%), पहला ख़तरा spawn से 9–11 tiles दूर। Fix के बाद पहली
  कूद किसी भी hold पर सज़ा नहीं देती।
- **मध्यम (haveli, mela): सही है।** असली चुनौती क्रम है
  (चाबी → दरवाज़ा), कूद नहीं — ख़तरे 1-tile ही हैं। Haveli का
  chase दुश्मन (s55, range 3) सबसे तेज़ है पर खिलाड़ी का 25% ही
  है; bot को balcony चढ़ाई के लिए fuller jump (hold 20) चाहिए,
  जो इंसान स्वाभाविक रूप से दबाए रखेगा। दोनों में 2 checkpoint
  हैं, सबसे लंबा बिना-checkpoint हिस्सा 16–18 tiles।
- **कठिन (bazaar, pahadi): सही है, पर वजह साफ़ लिखी जाए।**
  दोनों में 2-tile ख़तरा-कतारें (कूद सीमा 4.74 से ~2.7 tiles
  margin), 2 moving platforms, सबसे लंबे solution (40/51 tiles)।
  **Timer असली दबाव नहीं है:** bot का सीधा run 5.70s/6.22s है,
  timer 90s/120s — यानी **15.8x / 19.3x slack** (haveli 34.5x,
  mela 27.0x)। Timer नए खिलाड़ी को explore/remix का समय देता
  है; उसे कसना (जैसे bazaar 90→30s) कठिनाई को असली दौड़ बनाएगा
  पर पहली बार खेलने वाले को सज़ा भी देगा — इस ऑडिट में
  ज़बरदस्ती नहीं बदला गया। Gallery में "समय-दौड़" कहना इसी
  slack के साथ पढ़ा जाए।

## सिक्के और rule thresholds

- Coin rule thresholds सब पहुँच में हैं (validator: हर सिक्का
  reachable): monsoon 5/8, school 4/6 — ज़मीन वाले रास्ते का bot
  ठीक इतने ही सिक्के उठाता है (5 और 4), यानी rule सामान्य खेल
  में fire होता है। Bazaar 10/12 और pahadi 8/11 के लिए optional
  platform/awning रास्ता चाहिए (bot ज़मीन से 6 और 7 उठाता है) —
  यह कठिन टेम्पलेटों में जान-बूझकर bonus चुनौती है, रुकावट नहीं:
  मंज़िल बिना rule के भी मिलती है।
- Lives हर जगह ख़तरों की गिनती से कम नहीं हैं (3–6 lives बनाम
  1–4 ख़तरे); ख़तरा घनत्व ≤1 प्रति 10 tiles; कोई ख़तरा/दुश्मन
  spawn के 5 tiles के अंदर नहीं (नापा न्यूनतम 8 tiles)।

## क्या नहीं जाँचा गया (सच)

- **Real phone UNTESTED**: touch controls पर असली इंसान की
  timing, छोटी screen, धीमा phone — कुछ नहीं नापा गया। Pilot
  replies awaited, Users 0 · Revenue ₹0।
- Bot सिर्फ़ intended route खेलता है; हर सिक्का उठाने वाला
  full-clear run bot से नहीं खेला गया (validator पहुँच साबित
  करता है, bot नहीं)।
- Validator एक approximation है (tile-centre से कूद, दुश्मन
  simulate नहीं होते) — `src/validator.js` header में लिखा है।
