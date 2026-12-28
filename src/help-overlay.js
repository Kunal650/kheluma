// Kheluma editor help overlay — Wave 13 Task 127. Pure data + helpers,
// no DOM: the coordinator renders the overlay from allHelp(lang) /
// helpFor(toolId, lang) and wires the open/close buttons itself.
//
// Tool list is the REAL editor surface in index.html, nothing invented:
//   - #toolbar-editor buttons/selects/slider (mode … pan-toggle),
//   - [data-tool] paint/erase/fill/entity, [data-layer]
//     background/solid/foreground (ids layer-*), [data-tile] 1/2/3
//     (ids tile-*),
//   - #toolbar-file controls (new-game … projects; the hidden
//     #import-file / #share-link inputs are plumbing, not tools),
//   - the rules builder selects + #rule-add.
// test/help-overlay.test.js parses index.html and fails if a control
// appears there without a help entry here (or vice versa).
//
// Every entry: name + what (1 line) + how (1 line) in Hindi
// (Devanagari, default), English and Hinglish (Roman Hindi) — the
// three languages src/strings.js carries; language normalisation is
// shared with it so an unknown language falls back to Hindi.

import { normalizeLang , tri } from './strings.js';

export const HELP_LANGS = Object.freeze(['hi', 'en', 'hinglish']);
export const normalizeHelpLang = normalizeLang;

// Overlay section headings, in display order.
export const HELP_GROUPS = Object.freeze({
  mode: tri('खेलो / बनाओ', 'Play / Edit', 'Khelo / Banao'),
  settings: tri('गेम की सेटिंग', 'Game settings', 'Game ki setting'),
  view: tri('नज़ारा (ज़ूम / घुमाओ)', 'View (zoom / pan)', 'Nazaara (zoom / ghumao)'),
  tool: tri('औज़ार', 'Tools', 'Auzaar'),
  layer: tri('परत', 'Layer', 'Parat'),
  tile: tri('टाइल', 'Tiles', 'Tile'),
  file: tri('जाँच और फ़ाइल', 'Check and file', 'Jaanch aur file'),
  rules: tri('नियम — जब / तो', 'Rules — when / then', 'Niyam — jab / toh'),
});

// Compact authoring form: E(id, group, hi, en, hinglish) where each
// language is [name, what, how]. Expanded + frozen below.
const E = (id, group, hi, en, hinglish) => ({ id, group, hi, en, hinglish });

const RAW = [
  // --- #toolbar-editor: mode + settings ---
  E('mode', 'mode',
    ['खेलो / बनाओ', 'खेलने और बनाने के बीच बदलता है।', 'बनाओ में टाइल रखो, फिर खेलो दबाकर खुद परखो।'],
    ['Play / Edit', 'Switches between playing and editing.', 'Place tiles in Edit, then press Play to try it.'],
    ['Khelo / Banao', 'Khelne aur banane ke beech badalta hai.', 'Banao me tile rakho, phir Khelo dabakar khud parkho.']),
  E('lang', 'settings',
    ['भाषा', 'पूरी स्क्रीन की भाषा बदलता है — हिन्दी, English या Hinglish।', 'सूची से अपनी भाषा चुनो।'],
    ['Language', 'Changes the whole screen language — Hindi, English or Hinglish.', 'Pick your language from the list.'],
    ['Bhasha', 'Poori screen ki bhasha badalta hai — Hindi, English ya Hinglish.', 'List se apni bhasha chuno.']),
  E('mute', 'settings',
    ['आवाज़', 'गेम की आवाज़ चालू या बंद करता है।', 'आवाज़ बंद करने के लिए एक बार दबाओ, चालू करने के लिए फिर दबाओ।'],
    ['Sound', 'Turns the game sound on or off.', 'Press once to mute, press again to unmute.'],
    ['Awaaz', 'Game ki awaaz chalu ya band karta hai.', 'Band karne ke liye ek baar dabao, chalu karne ke liye phir dabao.']),
  E('theme-select', 'settings',
    ['पीछे का नज़ारा', 'गेम के पीछे दिखने वाला नज़ारा बदलता है।', 'सूची से नज़ारा चुनो, गेम तुरंत बदलकर दिखेगा।'],
    ['Background theme', 'Changes the scenery shown behind the game.', 'Pick a theme from the list and the game updates at once.'],
    ['Peeche ka nazaara', 'Game ke peeche dikhne wala nazaara badalta hai.', 'List se nazaara chuno, game turant badal kar dikhega.']),
  E('music-select', 'settings',
    ['धुन', 'खेलते समय बजने वाली धुन चुनता है।', 'सूची से धुन चुनो, या कोई धुन नहीं चुनकर बंद रखो।'],
    ['Music', 'Chooses the tune that plays while playing.', 'Pick a tune from the list, or choose none to keep it off.'],
    ['Dhun', 'Khelte samay bajne wali dhun chunta hai.', 'List se dhun chuno, ya koi dhun nahi chun kar band rakho.']),
  E('music-volume', 'settings',
    ['धुन की आवाज़', 'धुन कितनी तेज़ बजेगी, यह तय करता है।', 'पट्टी को बाएँ-दाएँ खींचकर आवाज़ घटाओ-बढ़ाओ।'],
    ['Music volume', 'Sets how loud the music plays.', 'Drag the slider left or right to lower or raise it.'],
    ['Dhun ki awaaz', 'Dhun kitni tez bajegi, ye tay karta hai.', 'Patti ko baayein-daayein kheench kar awaaz ghatao-badhao.']),
  E('level-size', 'settings',
    ['लेवल का आकार', 'लेवल कितना बड़ा होगा, यह तय करता है।', 'सूची से आकार चुनो; बड़ा लेवल मतलब ज़्यादा जगह।'],
    ['Level size', 'Sets how big the level is.', 'Pick a size from the list; a bigger level means more room.'],
    ['Level ka aakaar', 'Level kitna bada hoga, ye tay karta hai.', 'List se aakaar chuno; bada level matlab zyada jagah.']),
  E('hud-customize', 'settings',
    ['ऊपर की पट्टी बदलो', 'ऊपर दिखने वाले सिक्कों का नाम और समय दिखाना तय करता है।', 'बटन दबाओ, नाम लिखो, फिर समय दिखाना है या नहीं बताओ।'],
    ['Customise top bar', 'Sets the score label on the top bar and whether the timer shows.', 'Press it, type the label, then say whether to show the timer.'],
    ['Upar ki patti badlo', 'Upar dikhne wale sikkon ka naam aur samay dikhana tay karta hai.', 'Button dabao, naam likho, phir samay dikhana hai ya nahi batao.']),
  E('endtext-customize', 'settings',
    ['जीत/हार का संदेश', 'जीतने और हारने पर दिखने वाला संदेश बदलता है।', 'बटन दबाकर पहले जीत का, फिर हार का संदेश लिखो।'],
    ['Win/lose message', 'Changes the message shown on winning and on losing.', 'Press it and type the win message, then the lose message.'],
    ['Jeet/haar ka sandesh', 'Jeetne aur haarne par dikhne wala sandesh badalta hai.', 'Button dabakar pehle jeet ka, phir haar ka sandesh likho.']),
  E('cb-toggle', 'settings',
    ['आसान रंग-पहचान', 'लाल-हरा पहचानने में दिक्कत हो तो आसान रंग चालू करता है।', 'एक बार दबाकर चालू करो, फिर दबाकर बंद करो।'],
    ['Colour-blind safe colours', 'Switches to colours that are easier to tell apart if red/green is hard.', 'Press once to turn on, press again to turn off.'],
    ['Aasan rang-pehchan', 'Laal-hara pehchanne me dikkat ho to aasan rang chalu karta hai.', 'Ek baar dabakar chalu karo, phir dabakar band karo.']),
  E('install', 'settings',
    ['ऐप लगाओ', 'खेलुमा को फ़ोन में ऐप की तरह लगाता है, बिना इंटरनेट भी खुलेगा।', 'बटन दिखे तो दबाओ और पक्का करो; हर फ़ोन पर नहीं दिखता।'],
    ['Install app', 'Installs Kheluma on the phone like an app, so it opens offline too.', 'If the button shows, press it and confirm; it does not appear on every phone.'],
    ['App lagao', 'Kheluma ko phone me app ki tarah lagata hai, bina internet bhi khulega.', 'Button dikhe to dabao aur pakka karo; har phone par nahi dikhta.']),
  E('undo', 'view',
    ['वापस', 'आख़िरी बदलाव वापस लेता है।', 'गलती हो जाए तो दबाओ; एक-एक कदम पीछे जाएगा।'],
    ['Undo', 'Takes back the last change.', 'Press it after a mistake; it steps back one change at a time.'],
    ['Wapas', 'Aakhiri badlaav wapas leta hai.', 'Galti ho jaye to dabao; ek-ek kadam peeche jayega.']),
  E('redo', 'view',
    ['फिर से', 'वापस लिया गया बदलाव फिर लागू करता है।', 'वापस के बाद मन बदले तो दबाओ।'],
    ['Redo', 'Re-applies a change you undid.', 'Press it if you change your mind after Undo.'],
    ['Phir se', 'Wapas liya gaya badlaav phir lagu karta hai.', 'Wapas ke baad man badle to dabao.']),
  E('zoom-in', 'view',
    ['बड़ा करो', 'गेम को बड़ा करके दिखाता है, छोटी जगह साफ़ दिखती है।', 'बटन दबाओ; हर बार थोड़ा और बड़ा होगा।'],
    ['Zoom in', 'Shows the game bigger so small spots are clear.', 'Press it; each press zooms in a little more.'],
    ['Bada karo', 'Game ko bada karke dikhata hai, chhoti jagah saaf dikhti hai.', 'Button dabao; har baar thoda aur bada hoga.']),
  E('zoom-out', 'view',
    ['छोटा करो', 'गेम को छोटा करके ज़्यादा हिस्सा एक साथ दिखाता है।', 'बटन दबाओ; हर बार थोड़ा और छोटा होगा।'],
    ['Zoom out', 'Shows the game smaller so more of it fits at once.', 'Press it; each press zooms out a little more.'],
    ['Chhota karo', 'Game ko chhota karke zyada hissa ek saath dikhata hai.', 'Button dabao; har baar thoda aur chhota hoga.']),
  E('zoom-reset', 'view',
    ['पूरा दिखाओ', 'ज़ूम वापस सामान्य करके पूरा लेवल दिखाता है।', 'भटक जाओ तो एक बार दबाओ।'],
    ['Show all', 'Resets the zoom so the whole level is visible.', 'Press it once if you get lost in the zoom.'],
    ['Poora dikhao', 'Zoom wapas normal karke poora level dikhata hai.', 'Bhatak jao to ek baar dabao.']),
  E('pan-toggle', 'view',
    ['घुमाओ', 'टाइल रखे बिना नज़ारा इधर-उधर खिसकाने देता है।', 'चालू करके गेम को खींचो; काम हो जाए तो बंद कर दो।'],
    ['Pan', 'Lets you slide the view around without placing tiles.', 'Turn it on and drag the game; turn it off when done.'],
    ['Ghumao', 'Tile rakhe bina nazaara idhar-udhar khiskane deta hai.', 'Chalu karke game ko kheecho; kaam ho jaye to band kar do.']),
  // --- [data-tool] ---
  E('paint', 'tool',
    ['रंगो', 'चुनी हुई टाइल गेम में रखता है।', 'औज़ार चुनो, टाइल चुनो, फिर गेम पर टैप या खींचो।'],
    ['Paint', 'Places the chosen tile into the game.', 'Pick the tool, pick a tile, then tap or drag on the game.'],
    ['Rango', 'Chuni hui tile game me rakhta hai.', 'Auzaar chuno, tile chuno, phir game par tap ya kheecho.']),
  E('erase', 'tool',
    ['मिटाओ', 'रखी हुई टाइल हटाकर जगह खाली करता है।', 'औज़ार चुनकर जिस टाइल को हटाना है उस पर टैप करो।'],
    ['Erase', 'Removes a placed tile and leaves the spot empty.', 'Pick the tool and tap the tile you want gone.'],
    ['Mitao', 'Rakhi hui tile hatakar jagah khaali karta hai.', 'Auzaar chun kar jis tile ko hatana hai us par tap karo.']),
  E('fill', 'tool',
    ['भरो', 'एक जैसी टाइलों वाला पूरा हिस्सा एक साथ भर देता है।', 'औज़ार चुनकर उस हिस्से पर एक बार टैप करो।'],
    ['Fill', 'Fills a whole area of matching tiles at once.', 'Pick the tool and tap once inside that area.'],
    ['Bharo', 'Ek jaisi tiles wala poora hissa ek saath bhar deta hai.', 'Auzaar chun kar us hisse par ek baar tap karo.']),
  E('entity', 'tool',
    ['चीज़ रखो', 'सिक्का, चाबी, दरवाज़ा जैसी चीज़ें गेम में रखता है।', 'औज़ार चुनो, नीचे से चीज़ चुनो, फिर गेम पर टैप करो।'],
    ['Place entity', 'Places things like coins, keys and doors in the game.', 'Pick the tool, choose a thing below, then tap on the game.'],
    ['Cheez rakho', 'Sikka, chaabi, darwaza jaisi cheezein game me rakhta hai.', 'Auzaar chuno, neeche se cheez chuno, phir game par tap karo.']),
  // --- [data-layer] ---
  E('layer-background', 'layer',
    ['पीछे वाली परत', 'सबसे पीछे की परत — सिर्फ़ सजावट, इस पर चला नहीं जाता।', 'परत चुनकर रंगो; खिलाड़ी इसके आगे से गुज़रेगा।'],
    ['Background layer', 'The back layer — decoration only, you cannot walk on it.', 'Select the layer and paint; the player passes in front of it.'],
    ['Peeche wali parat', 'Sabse peeche ki parat — sirf sajawat, is par chala nahi jata.', 'Parat chun kar rango; khiladi iske aage se guzrega.']),
  E('layer-solid', 'layer',
    ['ज़मीन परत', 'असली ज़मीन और दीवारों वाली परत, खिलाड़ी इसी पर चलता है।', 'ज़्यादातर टाइल इसी परत पर रखो।'],
    ['Ground layer', 'The real ground and walls; the player walks on this layer.', 'Put most of your tiles on this layer.'],
    ['Zameen parat', 'Asli zameen aur deewaron wali parat, khiladi isi par chalta hai.', 'Zyadatar tile isi parat par rakho.']),
  E('layer-foreground', 'layer',
    ['आगे वाली परत', 'सबसे आगे की परत — खिलाड़ी के सामने दिखती है।', 'परत चुनकर रंगो; छिपी जगह बनाने में काम आती है।'],
    ['Foreground layer', 'The front layer — drawn in front of the player.', 'Select the layer and paint; handy for hiding spots.'],
    ['Aage wali parat', 'Sabse aage ki parat — khiladi ke saamne dikhti hai.', 'Parat chun kar rango; chhipi jagah banane me kaam aati hai.']),
  // --- [data-tile] ---
  E('tile-1', 'tile',
    ['ईंट', 'ठोस टाइल — ज़मीन और दीवार बनाने के काम आती है।', 'टाइल चुनो, फिर रंगो से गेम पर रखो।'],
    ['Brick', 'A solid tile for ground and walls.', 'Choose the tile, then place it with Paint.'],
    ['Eent', 'Thos tile — zameen aur deewaar banane ke kaam aati hai.', 'Tile chuno, phir Rango se game par rakho.']),
  E('tile-2', 'tile',
    ['प्लेटफ़ॉर्म', 'नीचे से कूदकर ऊपर चढ़ने वाला प्लेटफ़ॉर्म।', 'टाइल चुनकर हवा में रखो; नीचे से कूदो, ऊपर खड़े हो जाओगे।'],
    ['Platform', 'A platform you can jump up through and land on.', 'Choose the tile and place it in the air; jump from below to stand on it.'],
    ['Platform', 'Neeche se koodkar upar chadhne wala platform.', 'Tile chun kar hawa me rakho; neeche se koodo, upar khade ho jaoge.']),
  E('tile-3', 'tile',
    ['सजावट', 'सजावट वाली टाइल — दिखने के लिए, रोकती नहीं।', 'टाइल चुनकर जहाँ सजाना है वहाँ रखो।'],
    ['Decor', 'A decoration tile — for looks, it does not block you.', 'Choose the tile and place it wherever you want decoration.'],
    ['Sajawat', 'Sajawat wali tile — dikhne ke liye, rokti nahi.', 'Tile chun kar jahan sajana hai wahan rakho.']),
  // --- #toolbar-file ---
  E('new-game', 'file',
    ['नया गेम', 'खाली नया गेम शुरू करता है।', 'दबाओ और पूछा जाए तो पक्का करो; पुराना गेम ‘मेरे गेम’ में रहेगा।'],
    ['New game', 'Starts a fresh, empty game.', 'Press it and confirm if asked; your old game stays under My games.'],
    ['Naya game', 'Khaali naya game shuru karta hai.', 'Dabao aur poochha jaye to pakka karo; purana game Mere game me rahega.']),
  E('rename-game', 'file',
    ['नाम बदलो', 'गेम का नाम बदलता है।', 'दबाकर नया नाम लिखो और पक्का करो।'],
    ['Rename game', 'Changes the name of the game.', 'Press it, type the new name and confirm.'],
    ['Naam badlo', 'Game ka naam badalta hai.', 'Dabakar naya naam likho aur pakka karo.']),
  E('validate', 'file',
    ['जाँचो', 'बताता है कि लेवल पूरा हो सकता है या कहीं अटका है।', 'गेम भेजने से पहले दबाओ और बताई दिक्कत ठीक करो।'],
    ['Check level', 'Tells you whether the level can be finished or is stuck somewhere.', 'Press it before sharing and fix what it reports.'],
    ['Jaancho', 'Batata hai ki level poora ho sakta hai ya kahin atka hai.', 'Game bhejne se pehle dabao aur batai dikkat theek karo.']),
  E('export', 'file',
    ['JSON निकालो', 'गेम की JSON फ़ाइल निकालकर सुरक्षित रखता है।', 'दबाओ, फ़ाइल उतर जाएगी; बाद में JSON लाओ से वापस खुलेगी।'],
    ['Export JSON', 'Downloads the game as a JSON file to keep safe.', 'Press it and the file downloads; Import JSON opens it again later.'],
    ['JSON nikalo', 'Game ki JSON file nikalkar surakshit rakhta hai.', 'Dabao, file utar jayegi; baad me JSON lao se wapas khulegi.']),
  E('import', 'file',
    ['JSON लाओ', 'पहले निकाली गई JSON फ़ाइल से गेम वापस खोलता है।', 'दबाकर अपने फ़ोन से वह फ़ाइल चुनो।'],
    ['Import JSON', 'Opens a game again from a JSON file you exported earlier.', 'Press it and choose that file from your phone.'],
    ['JSON lao', 'Pehle nikali gayi JSON file se game wapas kholta hai.', 'Dabakar apne phone se woh file chuno.']),
  E('share', 'file',
    ['शेयर करो', 'गेम का लिंक बनाकर कॉपी करता है, QR कोड दिखाता है और नाम वाला शेयर कार्ड अपने आप बनाता है। बड़ा लेवल हो तो लिंक लंबा हो जाता है — तब चेतावनी दिखेगी और QR नहीं बनेगा।', 'दबाओ, फिर लिंक दोस्तों को भेजो या QR स्कैन करवाओ। लिंक बहुत लंबा हो तो ‘HTML गेम निकालो’ से HTML फ़ाइल उतारकर भेजो।'],
    ['Share', 'Creates and copies a link to your game, shows a QR code and makes a named share card automatically. A big level makes a long link — then a warning shows and no QR code fits.', 'Press it, then send the link to friends or let them scan the QR. If the link is very long, download the HTML file with ‘Export HTML game’ and send that.'],
    ['Share karo', 'Game ka link banakar copy karta hai, QR code dikhata hai aur naam wala share card apne aap banata hai. Bada level ho to link lamba ho jata hai — tab chetaavni dikhegi aur QR nahi banega.', 'Dabao, phir link doston ko bhejo ya QR scan karwao. Link bahut lamba ho to ‘HTML game nikalo’ se HTML file utaarkar bhejo.']),
  E('remix', 'file',
    ['रीमिक्स करो', 'किसी के गेम की अपनी कॉपी बनाकर बदलने देता है।', 'लिंक से खुला गेम हो तो दबाओ; असली गेम नहीं बदलता।'],
    ['Remix', 'Makes your own copy of someone\'s game so you can change it.', 'Press it on a game opened from a link; the original stays unchanged.'],
    ['Remix karo', 'Kisi ke game ki apni copy banakar badalne deta hai.', 'Link se khula game ho to dabao; asli game nahi badalta.']),
  E('thumbnail', 'file',
    ['शेयर कार्ड बनाओ', 'गेम के नाम, नज़ारे और QR वाली तस्वीर (PNG) बनाता है। शेयर करते ही कार्ड अपने आप भी बनता है।', 'दबाओ, कार्ड दिखेगा और तस्वीर उतर जाएगी; नीचे वाले बटन से भेज भी सकते हो।'],
    ['Make share card', 'Makes a PNG picture with your game name, theme and QR. Sharing also makes the card automatically.', 'Press it to see and download the card; use the button below it to send the picture.'],
    ['Share card banao', 'Game ke naam, nazaare aur QR wali tasveer (PNG) banata hai. Share karte hi card apne aap bhi banta hai.', 'Dabao, card dikhega aur tasveer utar jayegi; neeche wale button se bhej bhi sakte ho.']),
  E('share-card-download', 'file',
    ['कार्ड तस्वीर उतारो', 'शेयर कार्ड की तस्वीर (PNG) फ़ोन में उतारता है।', 'कार्ड दिखने पर दबाओ, फिर तस्वीर दोस्तों को भेजो।'],
    ['Download card picture', 'Downloads the share card picture (PNG) to your phone.', 'Press it when the card shows, then send the picture to friends.'],
    ['Card tasveer utaaro', 'Share card ki tasveer (PNG) phone me utaarta hai.', 'Card dikhne par dabao, phir tasveer doston ko bhejo.']),
  E('share-card-share', 'file',
    ['कार्ड तस्वीर भेजो', 'शेयर कार्ड की तस्वीर सीधे दोस्तों को भेजता है।', 'कार्ड दिखने पर दबाओ और भेजने वाला ऐप चुनो; न हो तो तस्वीर उतर जाएगी।'],
    ['Send card picture', 'Sends the share card picture straight to friends.', 'Press it when the card shows and pick an app; if that fails, the picture downloads instead.'],
    ['Card tasveer bhejo', 'Share card ki tasveer seedhe doston ko bhejta hai.', 'Card dikhne par dabao aur bhejne wala app chuno; na ho to tasveer utar jayegi.']),
  E('share-card-copy', 'file',
    ['लिंक हाथ से कॉपी करो', 'जब कार्ड या लिंक अपने आप न भेजा जाए, तो गेम का लिंक इस डिब्बे में दिखता है।', 'डिब्बे पर टैप करो, पूरा लिंक चुन जाएगा; फिर कॉपी करके दोस्त को भेजो।'],
    ['Copy the link by hand', 'When the card or link cannot send itself, the game link shows in this box.', 'Tap the box to select the whole link, then copy and send it to a friend.'],
    ['Link haath se copy karo', 'Jab card ya link apne aap na bheja jaye, to game ka link is dabbe me dikhta hai.', 'Dabbe par tap karo, poora link chun jayega; phir copy karke dost ko bhejo.']),
  E('share-qr-zoom', 'file',
    ['QR बड़ा करो', 'शेयर QR को पूरी स्क्रीन पर बड़ा दिखाता है ताकि दूसरा फ़ोन आसानी से स्कैन करे।', 'QR दिखने पर दबाओ; रोशनी बढ़ाकर फ़ोन स्थिर रखो।'],
    ['Make QR bigger', 'Shows the share QR full-screen so another phone can scan it more easily.', 'Press it when the QR shows; raise brightness and hold the phone steady.'],
    ['QR bada karo', 'Share QR ko poori screen par bada dikhata hai taaki doosra phone aasani se scan kare.', 'QR dikhne par dabao; roshni badha kar phone sthir rakho.']),
  E('share-qr-close', 'file',
    ['बड़ा QR बंद करो', 'पूरी स्क्रीन वाला बड़ा QR बंद करके वापस ले जाता है।', 'बंद करने के लिए दबाओ, या खाली सफ़ेद हिस्से पर टैप करो।'],
    ['Close big QR', 'Closes the full-screen big QR and goes back.', 'Press to close, or tap the empty white area.'],
    ['Bada QR band karo', 'Poori screen wala bada QR band karke wapas le jata hai.', 'Band karne ke liye dabao, ya khaali safed hisse par tap karo.']),
  E('export-html', 'file',
    ['HTML गेम निकालो', 'पूरी एक HTML फ़ाइल निकालता है जो अकेले खेली जा सकती है।', 'दबाओ, फ़ाइल उतरेगी; उसे किसी को भी भेजकर खिलाओ।'],
    ['Export HTML game', 'Downloads one HTML file that plays the game on its own.', 'Press it, the file downloads; send it to anyone to play.'],
    ['HTML game nikalo', 'Poori ek HTML file nikalta hai jo akele kheli ja sakti hai.', 'Dabao, file utregi; use kisi ko bhi bhejkar khilao.']),
  E('projects', 'file',
    ['मेरे गेम', 'इस फ़ोन पर सेव किए गए तुम्हारे गेम खोलता है।', 'सूची से गेम चुनो, वह खुल जाएगा।'],
    ['My games', 'Opens your games saved on this phone.', 'Pick a game from the list and it opens.'],
    ['Mere game', 'Is phone par save kiye gaye tumhare game kholta hai.', 'List se game chuno, woh khul jayega.']),
  // --- rules builder ---
  E('rule-when', 'rules',
    ['जब', 'नियम कब चलेगा, वह घटना चुनता है।', 'सूची से घटना चुनो, जैसे सिक्का मिलना।'],
    ['When', 'Chooses the event that triggers the rule.', 'Pick an event from the list, like collecting a coin.'],
    ['Jab', 'Niyam kab chalega, woh ghatna chunta hai.', 'List se ghatna chuno, jaise sikka milna.']),
  E('rule-then', 'rules',
    ['तो', 'घटना होने पर क्या होगा, वह चुनता है।', 'सूची से काम चुनो, जैसे दरवाज़ा खुलना।'],
    ['Then', 'Chooses what happens when the event fires.', 'Pick an action from the list, like opening a door.'],
    ['Toh', 'Ghatna hone par kya hoga, woh chunta hai.', 'List se kaam chuno, jaise darwaza khulna.']),
  E('rule-add', 'rules',
    ['नियम जोड़ो', 'चुना हुआ जब/तो नियम गेम में जोड़ देता है।', 'जब और तो चुनकर दबाओ; नियम नीचे सूची में दिखेगा।'],
    ['Add rule', 'Adds the chosen when/then rule to the game.', 'Choose When and Then, press it; the rule appears in the list below.'],
    ['Niyam jodo', 'Chuna hua jab/toh niyam game me jod deta hai.', 'Jab aur Toh chun kar dabao; niyam neeche list me dikhega.']),
];

const freezeEntry = ({ id, group, hi, en, hinglish }) => Object.freeze({
  id,
  group,
  hi: Object.freeze({ name: hi[0], what: hi[1], how: hi[2] }),
  en: Object.freeze({ name: en[0], what: en[1], how: en[2] }),
  hinglish: Object.freeze({ name: hinglish[0], what: hinglish[1], how: hinglish[2] }),
});

/** All help entries in index.html control order, deeply frozen. */
export const HELP_ENTRIES = Object.freeze(RAW.map(freezeEntry));

/** Canonical tool ids in display order. */
export const HELP_TOOLS = Object.freeze(HELP_ENTRIES.map((e) => e.id));

const BY_ID = new Map(HELP_ENTRIES.map((e) => [e.id, e]));

// Raw dataset values from index.html that map onto canonical ids, so
// the coordinator can pass b.dataset.layer / b.dataset.tile as-is.
export const HELP_ALIASES = Object.freeze({
  background: 'layer-background',
  solid: 'layer-solid',
  foreground: 'layer-foreground',
  1: 'tile-1',
  2: 'tile-2',
  3: 'tile-3',
});

/** Canonical id for a tool id / dataset value, or null if unknown. */
export function canonicalHelpId(toolId) {
  if (typeof toolId !== 'string' && typeof toolId !== 'number') return null;
  const key = String(toolId).trim();
  if (BY_ID.has(key)) return key;
  return HELP_ALIASES[key] ?? null;
}

export const hasHelp = (toolId) => canonicalHelpId(toolId) !== null;

/** Safe fallback copy for an unknown tool, per language. */
export const HELP_FALLBACK = Object.freeze({
  hi: Object.freeze({
    name: 'औज़ार की मदद',
    what: 'इस औज़ार की जानकारी अभी यहाँ नहीं है।',
    how: 'ऊपर के बटनों में से कोई औज़ार चुनो, उसकी मदद यहाँ दिखेगी।',
  }),
  en: Object.freeze({
    name: 'Tool help',
    what: 'Help for this tool is not here yet.',
    how: 'Pick a tool from the buttons above and its help will show here.',
  }),
  hinglish: Object.freeze({
    name: 'Auzaar ki madad',
    what: 'Is auzaar ki jaankari abhi yahan nahi hai.',
    how: 'Upar ke buttonon me se koi auzaar chuno, uski madad yahan dikhegi.',
  }),
});

/**
 * Help for one tool in one language. Always returns a fresh object
 * { id, requestedId, group, lang, name, what, how, known } and never
 * throws: an unknown tool (or a non-string id) gets the safe fallback
 * with known:false, an unknown language falls back to Hindi.
 */
export function helpFor(toolId, lang = 'hi') {
  const l = normalizeHelpLang(lang);
  const requestedId = typeof toolId === 'string' || typeof toolId === 'number'
    ? String(toolId) : '';
  const id = canonicalHelpId(toolId);
  if (id === null) {
    return { id: requestedId, requestedId, group: null, lang: l, ...HELP_FALLBACK[l], known: false };
  }
  const entry = BY_ID.get(id);
  return { id, requestedId, group: entry.group, lang: l, ...entry[l], known: true };
}

/** Every tool's help in one language, in index.html control order. */
export function allHelp(lang = 'hi') {
  const l = normalizeHelpLang(lang);
  return HELP_ENTRIES.map((e) => helpFor(e.id, l));
}

/** allHelp grouped for overlay sections: [{ group, title, items }]. */
export function allHelpGrouped(lang = 'hi') {
  const l = normalizeHelpLang(lang);
  return Object.keys(HELP_GROUPS)
    .map((group) => ({
      group,
      title: HELP_GROUPS[group][l],
      items: HELP_ENTRIES.filter((e) => e.group === group).map((e) => helpFor(e.id, l)),
    }))
    .filter((section) => section.items.length > 0);
}

/**
 * Which of the given tool ids have NO help entry (aliases count as
 * covered). The coordinator can pass the ids it finds in the DOM;
 * a non-array argument proves nothing covered, so all ids come back.
 */
export function missingHelp(toolIds) {
  if (!Array.isArray(toolIds)) return [...HELP_TOOLS];
  return toolIds.filter((id) => !hasHelp(id)).map((id) => String(id));
}

/**
 * Completeness check over a help table (array of entries like
 * HELP_ENTRIES, or an id->entry map). Returns a list of problems
 * [{ id, lang, field }] — empty when every entry has a group and a
 * non-empty name/what/how in all three languages.
 */
export function validateHelp(entries = HELP_ENTRIES) {
  const list = Array.isArray(entries)
    ? entries
    : entries && typeof entries === 'object'
      ? Object.entries(entries).map(([id, e]) => ({ id, ...e }))
      : [];
  const problems = [];
  const seen = new Set();
  for (const entry of list) {
    const id = entry?.id;
    if (typeof id !== 'string' || !id) {
      problems.push({ id: String(id ?? ''), lang: null, field: 'id' });
      continue;
    }
    if (seen.has(id)) problems.push({ id, lang: null, field: 'duplicate' });
    seen.add(id);
    if (!Object.hasOwn(HELP_GROUPS, entry.group ?? '')) {
      problems.push({ id, lang: null, field: 'group' });
    }
    for (const lang of HELP_LANGS) {
      for (const field of ['name', 'what', 'how']) {
        const value = entry[lang]?.[field];
        if (typeof value !== 'string' || !value.trim()) {
          problems.push({ id, lang, field });
        }
      }
    }
  }
  return problems;
}
