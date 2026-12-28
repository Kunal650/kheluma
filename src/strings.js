// Kheluma UI strings — Hindi first (default), English, Hinglish (Roman Hindi).
// Task 24 (i18n): all three tables MUST carry identical key sets.
// Existing API preserved: STRINGS + t(lang, key). Added: LANGS, DEFAULT_LANG,
// isLang, normalizeLang, missingKeys/findMissingKeys, allKeys.

export const DEFAULT_LANG = 'hi';

export const LANGS = [
  { code: 'hi', label: 'हिन्दी', englishName: 'Hindi', labelKey: 'langHi' },
  { code: 'en', label: 'English', englishName: 'English', labelKey: 'langEn' },
  { code: 'hinglish', label: 'Hinglish', englishName: 'Hinglish (Roman Hindi)', labelKey: 'langHinglish' },
];

// Task 171 (shell shrink): one row per key — [hi, en, hinglish] —
// instead of three tables repeating every key. STRINGS below is built
// from these rows with the exact same shape/key order as before, and a
// missing translation is now impossible to write by accident (a row
// always carries all three). tri/triTable are the same compact form
// for the label tables in other modules.
export const tri = (hi, en, hinglish) => Object.freeze({ hi, en, hinglish });
export function triTable(rows) {
  const out = { hi: {}, en: {}, hinglish: {} };
  for (const [key, row] of Object.entries(rows)) {
    out.hi[key] = row[0]; out.en[key] = row[1]; out.hinglish[key] = row[2];
  }
  for (const lang of Object.keys(out)) Object.freeze(out[lang]);
  return Object.freeze(out);
}

const ROWS = {
  title: ["खेलुमा — ब्राउज़र में 2D गेम बनाओ", "Kheluma — make 2D games in your browser", "Kheluma — browser me 2D game banao"],
  descriptor: ["Kheluma: make 2D games in your browser", "Kheluma: make 2D games in your browser", "Kheluma: make 2D games in your browser"],
  play: ["▶ खेलो", "▶ Play", "▶ Khelo"],
  edit: ["✏️ बनाओ", "✏️ Edit", "✏️ Banao"],
  undo: ["↩ वापस", "↩ Undo", "↩ Wapas"],
  redo: ["↪ फिर से", "↪ Redo", "↪ Phir se"],
  paint: ["रंगो", "Paint", "Rango"],
  erase: ["मिटाओ", "Erase", "Mitao"],
  fill: ["भरो", "Fill", "Bharo"],
  entity: ["चीज़ रखो", "Place", "Cheez rakho"],
  layer: ["परत", "Layer", "Parat"],
  background: ["पीछे वाली", "Back", "Peeche wali"],
  solid: ["ज़मीन", "Solid", "Zameen"],
  foreground: ["आगे वाली", "Front", "Aage wali"],
  tileSolid: ["ईंट", "Brick", "Eent"],
  tileOneWay: ["प्लेटफ़ॉर्म", "Platform", "Platform"],
  tileDecor: ["सजावट", "Decor", "Sajawat"],
  score: ["सिक्के", "Coins", "Sikke"],
  won: ["🎉 मंज़िल मिल गई!", "🎉 You reached the goal!", "🎉 Manzil mil gayi!"],
  dead: ["💥 ओह! फिर कोशिश करो — बनाओ दबाकर फिर खेलो", "💥 Ouch! Try again — press Edit, then Play", "💥 Oh! Phir koshish karo — Banao dabakar phir khelo"],
  help: ["फ़ोन पर नीचे वाले बटन दबाओ। बनाओ मोड में गेम पर टैप करके टाइल या चीज़ रखो, फिर ▶ खेलो दबाओ। कीबोर्ड: ← → चलो, ↑ / Space कूदो। कीबोर्ड की पूरी मदद के लिए पहले गेम पर टैप या क्लिक करके उसे चुनो, फिर ? दबाओ — बिना चुने ? काम नहीं करेगा।", "On a phone use the buttons below the game. In Edit mode tap the canvas to place tiles/entities, then press ▶ Play. Keyboard: ← → move, ↑ / Space jump. For full keyboard help, first tap or click the game (canvas) to select it, then press ? — ? will not work until the game is selected.", "Phone par game ke neeche wale button dabao. Banao mode me game par tap karke tile ya cheez rakho, phir ▶ Khelo dabao. Keyboard: ← → chalo, ↑ / Space koodo. Keyboard ki poori madad ke liye pehle game par tap ya click karke use chuno, phir ? dabao — bina chune ? kaam nahi karega."],
  board: ["Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 192/100,000", "Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 192/100,000", "Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 192/100,000"],
  validate: ["🔍 जाँचो", "🔍 Check", "🔍 Jaancho"],
  levelOk: ["लेवल पूरा हो सकता है!", "Level can be finished!", "Level poora ho sakta hai!"],
  levelBad: ["लेवल में दिक्कत है", "Level has a problem", "Level me dikkat hai"],
  ok: ["ठीक है", "OK", "Theek hai"],
  myProjects: ["मेरे गेम", "My games", "Mere game"],
  saving: ["सेव हो रहा है…", "Saving…", "Save ho raha hai…"],
  saved: ["सेव हो गया", "Saved", "Save ho gaya"],
  saveFailed: ["सेव नहीं हुआ", "Save failed", "Save nahi hua"],
  export: ["⬇ JSON निकालो", "⬇ Export JSON", "⬇ JSON nikalo"],
  import: ["⬆ JSON लाओ", "⬆ Import JSON", "⬆ JSON lao"],
  rules: ["नियम (जब/अगर/तो)", "Rules (When/If/Then)", "Niyam (Jab/Agar/Toh)"],
  ruleAdd: ["नियम जोड़ो", "Add rule", "Niyam jodo"],
  noRules: ["अभी कोई नियम नहीं", "No rules yet", "Abhi koi niyam nahi"],
  jab: ["जब", "When", "Jab"],
  agar: ["अगर", "If", "Agar"],
  toh: ["तो", "then", "toh"],
  // Share / remix / export / install (coordinator wiring: Tasks 21-23, 25+)
  share: ["🔗 शेयर करो", "🔗 Share", "🔗 Share karo"],
  copyLink: ["लिंक कॉपी करो", "Copy link", "Link copy karo"],
  copied: ["लिंक कॉपी हो गया!", "Link copied!", "Link copy ho gaya!"],
  copyFailed: ["कॉपी नहीं हुआ — लिंक खुद कॉपी करो", "Copy failed — copy the link by hand", "Copy nahi hua — link khud copy karo"],
  remix: ["♻️ रीमिक्स करो — अपनी कॉपी बनाओ", "♻️ Remix — make your own copy", "♻️ Remix karo — apni copy banao"],
  exportHtml: ["⬇ HTML गेम निकालो", "⬇ Export HTML game", "⬇ HTML game nikalo"],
  install: ["📲 ऐप लगाओ", "📲 Install app", "📲 App lagao"],
  installApp: ["खेलुमा ऐप अपने फ़ोन में लगाओ", "Install the Kheluma app on your phone", "Kheluma app apne phone me lagao"],
  installed: ["ऐप लग गया!", "App installed!", "App lag gaya!"],
  templates: ["🎮 तैयार गेम", "🎮 Ready-made games (templates)", "🎮 Taiyaar game"],
  templateUse: ["📖 तैयार गेम गाइड के साथ शुरू करो", "📖 Use this template — start with the guide", "📖 Ye taiyaar game — guide ke saath shuru karo"],
  // Wave 8 Task 91 (audit F7): do button saaf alag — pehla guide ke
  // saath, dusra bina guide apni copy. Dono asli template nahi badalte.
  templateRemix: ["♻️ रीमिक्स — अपनी कॉपी बनाओ, बिना गाइड", "♻️ Remix — make your own copy, no guide", "♻️ Remix — apni copy banao, bina guide"],
  templateButtonsHint: ["पहला बटन दबाओ तो गाइड के कदम खुलेंगे। दूसरा बटन बिना गाइड सीधे तुम्हारी अपनी कॉपी बनाएगा। दोनों में असली तैयार गेम नहीं बदलता।", "The first button opens the guide steps. The second button makes your own copy straight away, with no guide. Neither one changes the original template.", "Pehla button dabao to guide ke kadam khulenge. Doosra button bina guide seedha tumhari apni copy banayega. Dono me asli taiyaar game nahi badalta."],
  difficultyLabel: ["कितना मुश्किल", "Difficulty", "Kitna mushkil"],
  difficultyEasy: ["आसान", "Easy", "Aasan"],
  difficultyMedium: ["बीच वाला", "Medium", "Beech wala"],
  difficultyHard: ["मुश्किल", "Hard", "Mushkil"],
  // Wave 8 Task 92 (audit F15): board ke number waise ke waise,
  // ye line sirf samjhati hai ki wo line hai kya.
  themeLabel: ["पीछे का नज़ारा", "Background theme", "Peeche ka nazara"],
  musicLabel: ["धुन", "Music", "Dhun"],
  musicNone: ["कोई धुन नहीं", "No music", "Koi dhun nahi"],
  musicVolume: ["धुन की आवाज़", "Music volume", "Dhun ki awaaz"],
  levelSizeLabel: ["लेवल का आकार", "Level size", "Level ka size"],
  hudCustomize: ["ऊपर की पट्टी बदलो", "Customise top bar", "Upar ki patti badlo"],
  endTextCustomize: ["जीत/हार का संदेश", "Win/lose message", "Jeet/haar ka sandesh"],
  musicPreview: ["धुन सुनो", "Listen", "Dhun suno"],
  musicStop: ["धुन बंद करो", "Stop music", "Dhun band karo"],
  boardExplainer: ["ऊपर वाली लाइन खेलुमा की सच्ची रिपोर्ट है — कितने यूज़र हैं, कितनी कमाई हुई, कितना काम हुआ। गेम बनाने या खेलने के लिए इसे पढ़ना ज़रूरी नहीं है।", "The line above is the honest Kheluma report — how many users, how much earned, how much work is done. You do not need to read it to make or play a game.", "Upar wali line Kheluma ki sachchi report hai — kitne user hain, kitni kamaai hui, kitna kaam hua. Game banane ya khelne ke liye ise padhna zaroori nahi hai."],
  // Wave 8 Tasks 93-94 (audit F16/F17): band (collapsed) hisse.
  feedbackOptionalSummary: ["💬 पायलट राय दो (चाहो तो बाद में)", "💬 Give pilot feedback (optional — later is fine)", "💬 Pilot raay do (chaaho to baad me)"],
  feedbackOptionalNote: ["ये भरना ज़रूरी नहीं है। पहले गेम बनाओ और खेलो — राय बाद में भी दे सकते हो।", "You do not have to fill this in. Make and play your game first — feedback can come later.", "Ye bharna zaroori nahi hai. Pehle game banao aur khelo — raay baad me bhi de sakte ho."],
  helpSummary: ["❓ मदद — कैसे खेलें, कैसे बनाएँ", "❓ Help — how to play, how to make", "❓ Madad — kaise khelein, kaise banayein"],
  tutorial: ["📖 सीखो — आसान गाइड", "📖 Learn — short tutorial", "📖 Seekho — aasan guide"],
  tutorialStart: ["सीखना शुरू करो", "Start learning", "Seekhna shuru karo"],
  tutorialNext: ["आगे →", "Next →", "Aage →"],
  tutorialDone: ["हो गया, अब बनाओ!", "Done, now build!", "Ho gaya, ab banao!"],
  sound: ["आवाज़", "Sound", "Awaaz"],
  mute: ["🔇 आवाज़ बंद करो", "🔇 Mute sound", "🔇 Awaaz band karo"],
  unmute: ["🔊 आवाज़ चालू करो", "🔊 Turn sound on", "🔊 Awaaz chalu karo"],
  soundOn: ["आवाज़ चालू", "Sound on", "Awaaz chalu"],
  soundOff: ["आवाज़ बंद", "Sound off", "Awaaz band"],
  validator: ["लेवल जाँच", "Level validator", "Level jaanch"],
  save: ["💾 सेव करो", "💾 Save", "💾 Save karo"],
  projects: ["मेरे गेम", "My games", "Mere game"],
  language: ["भाषा", "Language", "Bhasha"],
  langHi: ["हिन्दी", "हिन्दी", "Hindi (Devanagari)"],
  langEn: ["English", "English", "English"],
  langHinglish: ["Hinglish (Roman Hindi)", "Hinglish (Roman Hindi)", "Hinglish (Roman Hindi)"],
  // Landing / pilot
  landingTitle: ["अपना 2D गेम बनाओ, लिंक से सबको खिलाओ", "Make your own 2D game, share it with a link", "Apna 2D game banao, link se sabko khilao"],
  landingSubtitle: ["कोडिंग नहीं चाहिए। फ़ोन पर ही टाइल रखो, नियम बनाओ, खेलो और दोस्तों को भेजो।", "No coding needed. Place tiles on your phone, add rules, play, and send it to friends.", "Coding nahi chahiye. Phone par hi tile rakho, niyam banao, khelo aur doston ko bhejo."],
  landingCta: ["▶ अभी बनाना शुरू करो", "▶ Start making now", "▶ Abhi banana shuru karo"],
  landingFree: ["मुफ़्त है — गेम बनाना हमेशा मुफ़्त रहेगा", "Free — the editor stays free forever", "Muft hai — game banana hamesha muft rahega"],
  landingOffline: ["इंटरनेट के बिना भी चलता है", "Works without internet too", "Internet ke bina bhi chalta hai"],
  landingNoAccount: ["खाता बनाने की ज़रूरत नहीं", "No account needed", "Khata banane ki zaroorat nahi"],
  pilotTitle: ["पायलट में शामिल हो", "Join the pilot", "Pilot me shaamil ho"],
  pilotBody: ["हम पहले कुछ गेम बनाने वालों के साथ खेलुमा आज़मा रहे हैं — अपना गेम बनाओ, लिंक भेजो, बताओ कहाँ अटके।", "We are testing Kheluma with the first makers — build a game, send the link, tell us what got stuck.", "Hum pehle kuch game banane walon ke saath Kheluma aazma rahe hain — apna game banao, link bhejo, batao kahan atke."],
  pilotCta: ["पायलट में आओ", "Join the pilot", "Pilot me aao"],
  pilotNote: ["अभी यूज़र 0 हैं — जो दिखेगा, सच दिखेगा।", "Users are 0 right now — what you see is the truth.", "Abhi user 0 hain — jo dikhega, sach dikhega."],
  // General controls
  newGame: ["➕ नया गेम", "➕ New game", "➕ Naya game"],
  openGame: ["गेम खोलो", "Open game", "Game kholo"],
  deleteGame: ["गेम हटाओ", "Delete game", "Game hatao"],
  close: ["बंद करो", "Close", "Band karo"],
  cancel: ["रद्द करो", "Cancel", "Radd karo"],
  restart: ["🔁 फिर से शुरू करो", "🔁 Restart", "🔁 Phir se shuru karo"],
  pause: ["⏸ रुको", "⏸ Pause", "⏸ Ruko"],
  resume: ["▶ आगे बढ़ो", "▶ Resume", "▶ Aage badho"],
  lives: ["जान", "Lives", "Jaan"],
  timeLeft: ["समय बचा", "Time left", "Samay bacha"],
  gameName: ["गेम का नाम", "Game name", "Game ka naam"],
  untitledGame: ["बिना नाम का गेम", "Untitled game", "Bina naam ka game"],
  offlineReady: ["ऑफ़लाइन तैयार है — बिना इंटरनेट खुलेगा", "Ready offline — opens without internet", "Offline taiyaar hai — bina internet khulega"],
  updateAvailable: ["नया वर्शन आ गया — ऐप फिर से खोलो", "A new version is ready — reopen the app", "Naya version aa gaya — app phir se kholo"],
  left: ["बायाँ", "Left", "Baayaan"],
  right: ["दायाँ", "Right", "Daayaan"],
  jump: ["कूदो", "Jump", "Koodo"],
  // Accessibility (Wave 2 Task 38; coordinator wires the toggle)
  accessibility: ["सबके लिए सुविधा", "Accessibility", "Sabke liye suvidha"],
  cbSafe: ["🎨 आसान रंग-पहचान", "🎨 Colour-blind safe colours", "🎨 Aasan rang-pehchan"],
  cbSafeOn: ["आसान रंग-पहचान चालू", "Colour-blind safe colours on", "Aasan rang-pehchan chalu"],
  cbSafeOff: ["आसान रंग-पहचान बंद", "Colour-blind safe colours off", "Aasan rang-pehchan band"],
  cbSafeHint: ["लाल-हरा पहचानने में दिक्कत हो तो ये रंग चालू करो", "Turn these colours on if red and green are hard to tell apart", "Laal-hara pehchanne me dikkat ho to ye rang chalu karo"],
  canvasLabel: ["गेम की जगह — बनाओ मोड में टैप करके टाइल रखो, खेलो मोड में ← → चलो और ↑ कूदो", "Game canvas — tap to place tiles in Edit mode; in Play mode use left/right arrows to move and up arrow to jump", "Game ki jagah — Banao mode me tap karke tile rakho, Khelo mode me left/right chalo aur up koodo"],
  // Wave 7 Task 83 (audit F9): static UI that applyLang() never changed.
  // Bound by src/apply-lang.js LANG_BINDINGS; coordinator wires it.
  headerTagline: ["Kheluma: make 2D games in your browser · अपना खेल बनाओ, लिंक से सबको खिलाओ।", "Kheluma: make 2D games in your browser · Make your game, share it with a link.", "Kheluma: make 2D games in your browser · Apna khel banao, link se sabko khilao."],
  loading: ["लोड हो रहा है…", "Loading…", "Load ho raha hai…"],
  guideLink: ["बनाने की गाइड", "Creator guide", "Banane ki guide"],
  pilotScorecard: ["पायलट स्कोरकार्ड", "Pilot scorecard", "Pilot scorecard"],
  honestBoard: ["सच्चा बोर्ड", "Honest board", "Sachcha board"],
  perfGate: ["परफ़ॉर्मेंस जाँच", "Perf gate", "Performance jaanch"],
  zoomIn: ["बड़ा करो", "Zoom in", "Bada karo"],
  zoomOut: ["छोटा करो", "Zoom out", "Chhota karo"],
  zoomReset: ["पूरा दिखाओ", "Show all", "Poora dikhao"],
  layerBack: ["पीछे", "Back", "Peeche"],
  layerFront: ["आगे", "Front", "Aage"],
  entityStart: ["शुरुआत", "Start", "Shuruaat"],
  entityCoin: ["सिक्का", "Coin", "Sikka"],
  entityKey: ["चाबी", "Key", "Chaabi"],
  entityDoor: ["दरवाज़ा", "Door", "Darwaza"],
  entityCheckpoint: ["चेकपॉइंट", "Checkpoint", "Checkpoint"],
  entityGoal: ["मंज़िल", "Goal", "Manzil"],
  entityHazard: ["ख़तरा", "Hazard", "Khatra"],
  entityEnemy: ["दुश्मन", "Enemy", "Dushman"],
  entityFlyer: ["उड़ने वाला", "Flyer", "Udne wala"],
  entityGuardian: ["बड़ा रक्षक", "Guardian", "Bada rakshak"],
  entityMovingPlatform: ["चलता प्लेटफ़ॉर्म", "Moving Platform", "Chalta platform"],
  entitySignboard: ["बोर्ड", "Signboard", "Board"],
  entitySwitch: ["बटन", "Switch", "Button"],
  rulesHeading: ["नियम — जब / अगर / तो", "Rules — When / If / Then", "Niyam — Jab / Agar / Toh"],
  feedbackTitle: ["पायलट राय", "Pilot feedback", "Pilot raay"],
  feedbackIntro: ["राय सिर्फ़ इसी फ़ोन पर रहती है, कहीं भेजी नहीं जाती। सारांश कॉपी करके सिखाने वाले को दे सकते हो।", "Your feedback stays only on this phone; it is not sent anywhere. Copy the summary and give it to your tutor.", "Raay sirf isi phone par rehti hai, kahin bheji nahi jaati. Saaransh copy karke sikhane wale ko de sakte ho."],
  feedbackRating: ["कितना अच्छा लगा? (1-5)", "How much did you like it? (1-5)", "Kitna achha laga? (1-5)"],
  fbEasy: ["क्या आसान था?", "What was easy?", "Kya aasan tha?"],
  fbHard: ["क्या मुश्किल था?", "What was hard?", "Kya mushkil tha?"],
  fbPhone: ["फ़ोन मॉडल (चाहो तो)", "Phone model (chaaho to)", "Phone model (chaaho to)"],
  fbReturn: ["दोबारा आओगे?", "Will you come back?", "Dobara aaoge?"],
  fbChoose: ["चुनो", "Choose", "Chuno"],
  fbYes: ["हाँ", "Yes", "Haan"],
  fbNo: ["ना", "No", "Na"],
  feedbackCopy: ["राय का सारांश कॉपी करो", "Copy feedback summary", "Raay ka saaransh copy karo"],
  modeAria: ["खेलो या बनाओ", "Play or Edit mode", "Khelo ya Banao"],
  muteAria: ["आवाज़ चालू या बंद करो", "Sound on or off", "Awaaz chalu ya band karo"],
  cbSafeAria: ["आसान रंग-पहचान चालू या बंद करो", "Colour-blind safe colours on or off", "Aasan rang-pehchan chalu ya band karo"],
  importFileAria: ["JSON फ़ाइल चुनो", "Choose JSON file", "JSON file chuno"],
  shareLinkAria: ["शेयर लिंक", "Share link", "Share link"],
  shareQrAria: ["QR कोड — स्कैन करके गेम खेलो", "QR code — scan to play the game", "QR code — scan karke game khelo"],
  shareQrZoom: ["🔍 QR बड़ा करो", "🔍 Make QR bigger", "🔍 QR bada karo"],
  shareQrClose: ["✖ बंद करो", "✖ Close", "✖ Band karo"],
  shareQrHint: ["दूसरे फ़ोन के कैमरे से स्कैन करो। रोशनी बढ़ा लो, फ़ोन स्थिर रखो।", "Scan with another phone camera. Turn brightness up, hold the phone steady.", "Dusre phone ke camera se scan karo. Roshni badha lo, phone sthir rakho."],
  shareQrBigAria: ["बड़ा QR कोड", "Big QR code", "Bada QR code"],
  paletteAria: ["चीज़ें", "Entities", "Cheezein"],
  touchAria: ["फ़ोन बटन", "Touch controls", "Phone button"],
  templateListAria: ["तैयार गेम सूची", "Template list", "Taiyaar game list"],
  templatesAria: ["तैयार गेम", "Templates", "Taiyaar game"],
  firstVisitAria: ["3 कदम", "3 steps", "3 kadam"],
  rulesListAria: ["बने नियम", "Rules list", "Bane niyam"],
  zoomGroupAria: ["ज़ूम", "Zoom", "Zoom"],
  toolGroupAria: ["औज़ार", "Tool", "Auzaar"],
  tileGroupAria: ["टाइल", "Tile", "Tile"],
  toolbarEditorAria: ["बनाने के बटन", "Editor", "Banane ke button"],
  toolbarFileAria: ["जाँच और फ़ाइल", "Check and file", "Jaanch aur file"],
  hudScorePrompt: ["सिक्कों का नाम", "Score label", "Sikkon ka naam"],
  hudTimerPrompt: ["समय दिखाएँ?", "Show timer?", "Samay dikhayein?"],
  winPrompt: ["जीतने पर संदेश", "Win message", "Jeetne par sandesh"],
  losePrompt: ["हारने पर संदेश", "Lose message", "Haarne par sandesh"],
  thumbnailFailed: ["तस्वीर नहीं बनी — फिर कोशिश करो।", "The picture could not be made — try again.", "Tasveer nahi bani — phir koshish karo."],
  feedbackSummaryFailed: ["⚠️ राय का सारांश नहीं बना — फिर कोशिश करो।", "⚠️ The feedback summary could not be made — try again.", "⚠️ Raay ka saaransh nahi bana — phir koshish karo."],
  validateFailed: ["⚠️ जाँच शुरू नहीं हुई — फिर कोशिश करो।", "⚠️ The check could not start — try again.", "⚠️ Jaanch shuru nahi hui — phir koshish karo."],
  validateRunning: ["🔍 जाँच हो रही है…", "🔍 Checking…", "🔍 Jaanch ho rahi hai…"],
  thumbnailDone: ["🖼 तस्वीर उतर गई — QR स्कैन करके गेम खेलो!", "🖼 Picture downloaded — scan the QR to play the game!", "🖼 Tasveer utar gayi — QR scan karke game khelo!"],
  thumbnailDoneNoQr: ["🖼 तस्वीर उतर गई, पर लिंक बहुत लंबा है इसलिए QR नहीं आया — लिंक अलग से भेजो।", "🖼 Picture downloaded, but the link is too long for a QR — send the link separately.", "🖼 Tasveer utar gayi, par link bahut lamba hai isliye QR nahi aaya — link alag se bhejo."],
  shareCardButton: ["🖼 शेयर कार्ड बनाओ", "🖼 Make share card", "🖼 Share card banao"],
  shareCardHeading: ["🖼 तुम्हारा शेयर कार्ड तैयार है", "🖼 Your share card is ready", "🖼 Tumhara share card taiyaar hai"],
  shareCardDownload: ["⬇ कार्ड तस्वीर उतारो", "⬇ Download card picture", "⬇ Card tasveer utaaro"],
  shareCardShare: ["📤 कार्ड तस्वीर भेजो", "📤 Send card picture", "📤 Card tasveer bhejo"],
  shareCardReady: ["🖼 शेयर कार्ड बन गया — QR स्कैन करके गेम खेलो, या तस्वीर उतारकर भेजो!", "🖼 Share card made — scan the QR to play, or download and send the picture!", "🖼 Share card ban gaya — QR scan karke game khelo, ya tasveer utaarkar bhejo!"],
  shareCardReadyNoQr: ["🖼 शेयर कार्ड बन गया, पर लिंक बहुत लंबा है इसलिए QR नहीं आया — लिंक अलग से भेजो।", "🖼 Share card made, but the link is too long for a QR — send the link separately.", "🖼 Share card ban gaya, par link bahut lamba hai isliye QR nahi aaya — link alag se bhejo."],
  shareCardAlt: ["गेम के नाम वाला शेयर कार्ड", "Share card with the game name", "Game ke naam wala share card"],
  shareCardCopyLabel: ["📋 लिंक हाथ से कॉपी करो — डिब्बे पर टैप करके पूरा लिंक चुनो", "📋 Copy the link by hand — tap the box to select the whole link", "📋 Link haath se copy karo — dabbe par tap karke poora link chuno"],
};

export const STRINGS = triTable(ROWS);

export const isLang = (lang) => Object.prototype.hasOwnProperty.call(STRINGS, lang);

/** Unknown/missing language falls back to Hindi (default). */
export const normalizeLang = (lang) => (isLang(lang) ? lang : DEFAULT_LANG);

/**
 * Translate. Fallback chain (unchanged from Wave 1, extended to hinglish):
 * requested lang -> Hindi -> the key itself.
 */
export const t = (lang, key) =>
  STRINGS[lang]?.[key] ?? STRINGS[DEFAULT_LANG][key] ?? key;

/** Union of keys across every language in a strings table. */
export function allKeys(table = STRINGS) {
  const keys = new Set();
  for (const lang of Object.keys(table)) {
    for (const key of Object.keys(table[lang] ?? {})) keys.add(key);
  }
  return [...keys].sort();
}

/**
 * Missing-key detection: { lang: [keys present in some other lang but
 * missing or empty here], ... }. All-empty arrays = tables in sync.
 */
export function missingKeys(table = STRINGS) {
  const union = allKeys(table);
  const out = {};
  for (const lang of Object.keys(table)) {
    out[lang] = union.filter((key) => {
      const value = table[lang]?.[key];
      return typeof value !== 'string' || value.trim() === '';
    });
  }
  return out;
}
export const findMissingKeys = missingKeys;

// Accessibility palette toggle contract (Wave 2 Task 38).
// Coordinator wiring: toggle CB_SAFE_CLASS on <body>, persist the choice
// under CB_SAFE_STORAGE_KEY ('1'/'0'), set aria-pressed on #cb-toggle and
// its label from strings.cbSafe. Palette itself lives in styles.css
// (body.cb-safe, Okabe-Ito based) so it works with zero JS colour maths.
export const CB_SAFE_CLASS = 'cb-safe';
export const CB_SAFE_STORAGE_KEY = 'kheluma-cb-safe';
