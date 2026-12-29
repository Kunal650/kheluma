// Kheluma error messages: status line par raw codes

const msg = (hi, en, hinglish) => Object.freeze({ hi, en, hinglish });

export const ERROR_MESSAGE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

export const ERROR_MESSAGES = Object.freeze({
  BAD_GAME: msg('गेम की जानकारी पढ़ी नहीं जा रही — सही गेम फ़ाइल चुनो या नया गेम बनाओ।', 'The game could not be read — choose a valid game file or make a new game.', 'Game ki jaankari padhi nahi ja rahi — sahi game file chuno ya naya game banao.'),
  BAD_VERSION: msg('यह गेम किसी और ढंग से बना है — खेलुमा में बना गेम चुनो।', 'This game was made in a different format — choose a game made in Kheluma.', 'Ye game kisi aur dhang se bana hai — Kheluma me bana game chuno.'),
  BAD_NAME: msg('नाम खाली, बहुत लंबा या छिपे निशानों वाला है — छोटा-सा साफ़ नाम रखो।', 'The name is empty, too long, or has hidden characters — add a short, plain name.', 'Naam khaali, bahut lamba ya chhupe nishaanon wala hai — chhota-sa saaf naam rakho.'),
  BAD_TILE_SIZE: msg('टाइल का आकार सही नहीं है — गेम को खेलुमा में फिर बनाओ या सही फ़ाइल चुनो।', 'The tile size is wrong — make the game again in Kheluma or choose a valid file.', 'Tile ka aakaar sahi nahi hai — game ko Kheluma me phir banao ya sahi file chuno.'),
  BAD_SIZE: msg('लेवल का आकार सही नहीं है — चौड़ाई और ऊँचाई 4 से 256 के बीच रखो।', 'The level size is wrong — keep the width and height between 4 and 256.', 'Level ka aakaar sahi nahi hai — chaudaai aur unchaai 4 se 256 ke beech rakho.'),
  BAD_LAYERS: msg('लेवल की परतें ग़ायब हैं — गेम को खेलुमा में फिर बनाओ।', 'The level layers are missing — make the game again in Kheluma.', 'Level ki partein gaayab hain — game ko Kheluma me phir banao.'),
  LAYER_LENGTH: msg('एक परत का आकार लेवल से मेल नहीं खाता — गेम को खेलुमा में फिर बनाओ।', 'One layer does not match the level size — make the game again in Kheluma.', 'Ek parat ka aakaar level se mel nahi khata — game ko Kheluma me phir banao.'),
  BAD_TILE: msg('एक टाइल गलत है — उस टाइल को मिटाकर फिर बनाओ।', 'One tile is wrong — erase that tile and paint it again.', 'Ek tile galat hai — us tile ko mitaakar phir banao.'),
  BAD_ENTITIES: msg('रखी हुई चीज़ों की जानकारी गलत है — गेम को खेलुमा में फिर बनाओ।', 'The placed things could not be read — make the game again in Kheluma.', 'Rakhi hui cheezon ki jaankari galat hai — game ko Kheluma me phir banao.'),
  TOO_MANY_ENTITIES: msg('एक लेवल में ज़्यादा से ज़्यादा 2000 चीज़ें रह सकती हैं — कुछ चीज़ें हटाओ।', 'A level can hold at most 2000 things — remove some of them.', 'Ek level me zyada se zyada 2000 cheezein reh sakti hain — kuch cheezein hatao.'),
  BAD_ENTITY: msg('एक रखी हुई चीज़ गलत है — उसे हटाकर फिर रखो।', 'One placed thing is wrong — remove it and place it again.', 'Ek rakhi hui cheez galat hai — use hataakar phir rakho.'),
  BAD_ENTITY_ID: msg('एक चीज़ का नाम-पहचान गलत है — उसे हटाकर फिर रखो।', 'One thing has a wrong name ID — remove it and place it again.', 'Ek cheez ka naam-pehchan galat hai — use hataakar phir rakho.'),
  DUPLICATE_ID: msg('दो चीज़ों का नाम-पहचान एक ही है — एक को हटाकर फिर रखो ताकि नाम अलग हो।', 'Two things share the same name ID — remove one and place it again so the names differ.', 'Do cheezon ka naam-pehchan ek hi hai — ek ko hataakar phir rakho taaki naam alag ho.'),
  BAD_ENTITY_TYPE: msg('एक चीज़ पहचानी नहीं जा रही — उसे हटाकर सूची से चीज़ चुनो।', 'One thing is not recognised — remove it and choose a thing from the list.', 'Ek cheez pehchaani nahi ja rahi — use hataakar list se cheez chuno.'),
  BAD_ENTITY_POS: msg('एक चीज़ की जगह गलत है — उसे लेवल के अंदर रखो।', 'One thing is in a wrong spot — place it inside the level.', 'Ek cheez ki jagah galat hai — use level ke andar rakho.'),
  ENTITY_OUT_OF_BOUNDS: msg('एक चीज़ लेवल के बाहर है — उसे लेवल के अंदर रखो।', 'One thing is outside the level — move it inside the level.', 'Ek cheez level ke bahar hai — use level ke andar rakho.'),
  BAD_ENTITY_PROPS: msg('एक चीज़ की सेटिंग गलत है — उसे हटाकर फिर रखो।', 'One thing has a wrong setting — remove it and place it again.', 'Ek cheez ki setting galat hai — use hataakar phir rakho.'),
  START_COUNT: msg('शुरुआत ठीक एक होनी चाहिए — न हो तो एक लगाओ, ज़्यादा हों तो बाकी हटाओ।', 'There must be exactly one start — add one if missing, remove the extras.', 'Shuruaat theek ek honi chahiye — na ho to ek lagao, zyada hon to baaki hatao.'),
  BAD_SETTINGS: msg('गेम की सेटिंग गलत है — जान और समय की सेटिंग ठीक रखो।', 'A game setting is wrong — check the lives and time settings.', 'Game ki setting galat hai — jaan aur samay ki setting theek rakho.'),
  TOO_MANY_RULES: msg('एक गेम में ज़्यादा से ज़्यादा 100 नियम रह सकते हैं — कुछ नियम हटाओ, फिर नया नियम जोड़ो।', 'A game can hold at most 100 rules — remove some rules, then add the new one.', 'Ek game me zyada se zyada 100 niyam reh sakte hain — kuch niyam hatao, phir naya niyam jodo.'),
  TOO_LARGE: msg('गेम बहुत बड़ा हो गया है — कुछ चीज़ें हटाकर उसे छोटा करो, फिर कोशिश करो।', 'The game is too big — remove some things to make it smaller, then try again.', 'Game bahut bada ho gaya hai — kuch cheezein hataakar use chhota karo, phir koshish karo.'),
  BAD_JSON: msg('फ़ाइल पढ़ी नहीं जा रही — खेलुमा से निकली सही गेम फ़ाइल चुनो।', 'The file could not be read — choose a valid game file exported from Kheluma.', 'File padhi nahi ja rahi — Kheluma se nikli sahi game file chuno.'),

  NOT_ARRAY: msg('नियमों की जानकारी गलत है — नियम हटाकर फिर बनाओ।', 'The rules could not be read — remove the rules and make them again.', 'Niyamon ki jaankari galat hai — niyam hataakar phir banao.'),
  BAD_RULE: msg('एक नियम गलत है — उसे हटाकर फिर बनाओ।', 'One rule is wrong — remove it and make it again.', 'Ek niyam galat hai — use hataakar phir banao.'),
  UNKNOWN_KEY: msg('नियम में एक अनजान हिस्सा है — वह हिस्सा हटाओ।', 'A rule has an unknown part — remove that part.', 'Niyam me ek anjaan hissa hai — woh hissa hatao.'),
  BAD_ID: msg('एक नाम-पहचान गलत है — उसे हटाकर फिर बनाओ; नाम में सिर्फ़ अक्षर, अंक, - या _ रखो।', 'A name ID is wrong — remove it and make it again; use only letters, numbers, - or _.', 'Ek naam-pehchan galat hai — use hataakar phir banao; naam me sirf akshar, ank, - ya _ rakho.'),
  MISSING_WHEN: msg("नियम में 'जब' वाला हिस्सा नहीं है — पहले 'जब' चुनो।", "A rule is missing its 'when' part — choose a 'when' first.", "Niyam me 'jab' wala hissa nahi hai — pehle 'jab' chuno."),
  MISSING_THEN: msg("नियम में 'तो' वाला हिस्सा नहीं है — फिर 'तो' चुनो।", "A rule is missing its 'then' part — choose a 'then' part.", "Niyam me 'toh' wala hissa nahi hai — phir 'toh' chuno."),
  BAD_WHEN: msg("'जब' वाला हिस्सा गलत है — 'जब' फिर से चुनो।", "The 'when' part is wrong — choose the 'when' again.", "'Jab' wala hissa galat hai — 'jab' phir se chuno."),
  UNKNOWN_EVENT: msg("'जब' में अनजान घटना है — सूची से घटना चुनो।", "The 'when' has an unknown event — choose an event from the list.", "'Jab' me anjaan ghatna hai — list se ghatna chuno."),
  BAD_THEN: msg("'तो' वाला हिस्सा गलत है — 'तो' फिर से चुनो।", "The 'then' part is wrong — choose the 'then' again.", "'Toh' wala hissa galat hai — 'toh' phir se chuno."),
  UNKNOWN_ACTION: msg("'तो' में अनजान काम है — सूची से काम चुनो।", "The 'then' has an unknown action — choose an action from the list.", "'Toh' me anjaan kaam hai — list se kaam chuno."),
  UNKNOWN_PARAM: msg('नियम में एक अनजान सेटिंग है — वह सेटिंग हटाओ।', 'A rule has an unknown setting — remove that setting.', 'Niyam me ek anjaan setting hai — woh setting hatao.'),
  MISSING_PARAM: msg('नियम में एक ज़रूरी बात खाली है — वह बात भरो।', 'A rule is missing something it needs — fill that part in.', 'Niyam me ek zaroori baat khaali hai — woh baat bharo.'),
  BAD_PARAM: msg('नियम की एक सेटिंग गलत है — उसे सही संख्या या सही शब्द से बदलो।', 'A rule setting is wrong — change it to a correct number or word.', 'Niyam ki ek setting galat hai — use sahi sankhya ya sahi shabd se badlo.'),
  BAD_PARAMS: msg('नियम की सेटिंग गलत है — सेटिंग हटाकर फिर भरो।', 'The rule settings are wrong — remove them and fill them in again.', 'Niyam ki setting galat hai — setting hataakar phir bharo.'),
  TEXT_TOO_LONG: msg('नियम का लिखा बहुत लंबा है — उसे छोटा करो।', 'The rule text is too long — make it shorter.', 'Niyam ka likha bahut lamba hai — use chhota karo.'),
  DANGEROUS_STRING: msg('नियम के लिखे में मना किया गया निशान है — लिखा बदलकर सादा शब्द रखो।', 'The rule text has a banned symbol — change the text to plain words.', 'Niyam ke likhe me mana kiya gaya nishaan hai — likha badalkar saada shabd rakho.'),
  TOO_DEEP: msg('नियम बहुत उलझा हुआ है — उसे हटाकर सादा नियम बनाओ।', 'A rule is tangled up too much — remove it and make a simple rule.', 'Niyam bahut uljha hua hai — use hataakar saada niyam banao.'),
  CYCLE: msg('नियम खुद में ही घूम रहा है — उसे हटाकर फिर बनाओ।', 'A rule loops back into itself — remove it and make it again.', 'Niyam khud me hi ghoom raha hai — use hataakar phir banao.'),
  FORBIDDEN_KEY: msg('नियम में मना किया गया हिस्सा है — वह हिस्सा हटाओ।', 'A rule has a banned part — remove that part.', 'Niyam me mana kiya gaya hissa hai — woh hissa hatao.'),
  UNKNOWN_TARGET: msg('नियम जिस चीज़ की ओर इशारा करता है वह नहीं मिली — सूची से सही चीज़ चुनो।', 'The rule points at something that is not in the game — choose the right thing from the list.', 'Niyam jis cheez ki ore ishaara karta hai woh nahi mili — list se sahi cheez chuno.'),

  SHARE_BAD_BASE: msg('शेयर लिंक बन नहीं पाया — पेज को फिर खोलकर कोशिश करो।', 'The share link could not be made — reload the page and try again.', 'Share link ban nahi paaya — page ko phir kholkar koshish karo.'),
  SHARE_TOO_LARGE: msg('गेम शेयर लिंक के लिए बहुत बड़ा है — लेवल छोटा करो या गेम फ़ाइल निकालकर भेजो।', 'The game is too big for a share link — make the level smaller or send the exported game file.', 'Game share link ke liye bahut bada hai — level chhota karo ya game file nikaalkar bhejo.'),
  SHARE_EMPTY: msg('लिंक में कोई गेम नहीं है — पूरा शेयर लिंक फिर से माँगो और खोलो।', 'This link carries no game — ask for the full share link and open that.', 'Link me koi game nahi hai — poora share link phir se maango aur kholo.'),
  SHARE_BAD_FORMAT: msg('यह खेलुमा का शेयर लिंक नहीं लगता — सही शेयर लिंक खोलो।', 'This does not look like a Kheluma share link — open a proper share link.', 'Ye Kheluma ka share link nahi lagta — sahi share link kholo.'),
  SHARE_BAD_ENCODING: msg('लिंक बीच में टूट गया है — पूरा लिंक कॉपी करके फिर खोलो।', 'The link got broken on the way — copy the whole link and open it again.', 'Link beech me toot gaya hai — poora link copy karke phir kholo.'),
  SHARE_BAD_UTF8: msg('लिंक का गेम पढ़ा नहीं जा रहा — पूरा लिंक फिर से माँगो।', 'The game in this link could not be read — ask for the link again.', 'Link ka game padha nahi ja raha — poora link phir se maango.'),
  SHARE_CORRUPT: msg('लिंक खराब हो गया है — भेजने वाले से नया लिंक माँगो।', 'This link is damaged — ask the sender for a fresh link.', 'Link kharab ho gaya hai — bhejne wale se naya link maango.'),

  LANDING_BAD_INPUT: msg('यह लिंक ठीक नहीं है — खेलुमा का सही शेयर लिंक खोलो।', 'This link is not right — open a proper Kheluma share link.', 'Ye link theek nahi hai — Kheluma ka sahi share link kholo.'),
  LANDING_DUPLICATE_GAME: msg('लिंक में दो गेम या बहुत सारी चिपकी चीज़ें घुस गई हैं — एक गेम वाला साफ़ लिंक माँगो।', 'This link carries two games or too much pasted clutter — ask for a clean link with one game.', 'Link me do game ya bahut saari chipki cheezein ghus gayi hain — ek game wala saaf link maango.'),
  LANDING_NO_SHARED_GAME: msg('रीमिक्स के लिए पहले शेयर लिंक से आया गेम खोलो।', 'To remix, first open a game that came from a share link.', 'Remix ke liye pehle share link se aaya game kholo.'),

  QR_EMPTY: msg('QR बनाने के लिए लिंक खाली है — पहले शेयर लिंक बनाओ।', 'There is no link to make a QR from — make the share link first.', 'QR banane ke liye link khaali hai — pehle share link banao.'),
  QR_TOO_LARGE: msg('यह लिंक QR के लिए बहुत लंबा है — लिंक कॉपी करके भेजो या गेम फ़ाइल निकालकर भेजो।', 'This link is too long for a QR code — copy and send the link, or send the exported game file.', 'Ye link QR ke liye bahut lamba hai — link copy karke bhejo ya game file nikaalkar bhejo.'),

  EXPORT_TOO_LARGE: msg('HTML फ़ाइल बहुत बड़ी बन रही है — लेवल छोटा करो या गेम फ़ाइल निकालकर भेजो।', 'The HTML file would be too big — make the level smaller or send the exported game file.', 'HTML file bahut badi ban rahi hai — level chhota karo ya game file nikaalkar bhejo.'),
  EXPORT_MISSING_RUNTIME: msg('HTML फ़ाइल बन नहीं पाई — पेज को सर्वर से खोलकर फिर कोशिश करो, या गेम फ़ाइल निकाल लो।', 'The HTML file could not be built — open the page from a server and try again, or export the game file instead.', 'HTML file ban nahi paayi — page ko server se kholkar phir koshish karo, ya game file nikaal lo.'),
  EXPORT_UNSUPPORTED_SOURCE: msg('HTML फ़ाइल बन नहीं पाई — पेज को फिर खोलकर कोशिश करो, या गेम फ़ाइल निकाल लो।', 'The HTML file could not be built — reload the page and try again, or export the game file instead.', 'HTML file ban nahi paayi — page ko phir kholkar koshish karo, ya game file nikaal lo.'),
  EXPORT_CYCLE: msg('HTML फ़ाइल बन नहीं पाई — पेज को फिर खोलकर कोशिश करो, या गेम फ़ाइल निकाल लो।', 'The HTML file could not be built — reload the page and try again, or export the game file instead.', 'HTML file ban nahi paayi — page ko phir kholkar koshish karo, ya game file nikaal lo.'),
  EXPORT_EXTERNAL_REF: msg('HTML फ़ाइल इंटरनेट के बिना नहीं चलेगी, इसलिए रोकी गई — गेम फ़ाइल निकालकर भेजो।', 'The HTML file would need the internet, so it was stopped — send the exported game file instead.', 'HTML file internet ke bina nahi chalegi, isliye roki gayi — game file nikaalkar bhejo.'),

  QUOTA_EXCEEDED: msg('फ़ोन/ब्राउज़र में जगह भर गई है — कुछ पुराने गेम हटाओ, फिर सेव होगा।', 'Storage is full — delete some old games, then saving will work.', 'Phone/browser me jagah bhar gayi hai — kuch purane game hatao, phir save hoga.'),
  STORAGE_UNAVAILABLE: msg('सेव वाली जगह अभी खुल नहीं पाई — गेम खेलते रहो, थोड़ी देर में फिर कोशिश करो।', 'Storage could not be opened right now — keep playing and try again in a bit.', 'Save wali jagah abhi khul nahi paayi — khelte raho, thodi der me phir koshish karo.'),
  CORRUPT_PROJECT: msg('ये गेम खराब हो गया है और खुल नहीं पाया। बाकी गेम ठीक हैं — चाहो तो इसे हटा दो।', 'This game is damaged and could not be opened. Your other games are fine — you can delete this one.', 'Ye game kharab ho gaya hai aur khul nahi paaya. Baaki game theek hain — chaaho to ise hata do.'),
  PROJECT_LIMIT: msg('गेम की सीमा पूरी हो गई है — नया बनाने से पहले कोई पुराना गेम हटाओ।', 'Game limit reached — delete an old game before making a new one.', 'Game ki seema poori ho gayi hai — naya banane se pehle koi purana game hatao.'),
  INVALID_GAME: msg('गेम में कुछ गड़बड़ है, इसलिए सेव नहीं हुआ — जाँच (🔍) दबाकर देखो क्या ठीक करना है।', 'The game has a problem, so it was not saved — press the check (🔍) button to see what to fix.', 'Game me kuch gadbad hai, isliye save nahi hua — jaanch (🔍) dabakar dekho kya theek karna hai.'),

  UNKNOWN_TEMPLATE: msg('यह तैयार गेम नहीं मिला — सूची से दूसरा तैयार गेम चुनो।', 'That ready-made game was not found — choose another one from the list.', 'Ye taiyaar game nahi mila — list se doosra taiyaar game chuno.'),
  REMIX_VALIDATION_FAILED: msg('रीमिक्स बन नहीं पाया — दूसरा तैयार गेम चुनकर कोशिश करो।', 'The remix could not be made — try another ready-made game.', 'Remix ban nahi paaya — doosra taiyaar game chuno aur koshish karo.'),
});

const FALLBACK = msg(
  'कुछ गड़बड़ हो गई — एक बार फिर कोशिश करो।',
  'Something went wrong — try once more.',
  'Kuch gadbad ho gayi — ek baar phir koshish karo.'
);
const SAFE_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;

function normalizeLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/** Error code ka message, chuni bhasha (galat=hi). */
export function errorMessage(code, lang = 'hi') {
  const l = normalizeLang(lang);
  const key = typeof code === 'string' ? code.trim().toUpperCase() : '';
  if (key && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, key)) {
    return ERROR_MESSAGES[key][l];
  }
  return SAFE_CODE.test(key) ? `${FALLBACK[l]} (${key})` : FALLBACK[l];
}

/** Status line ke liye ready: "⚠️ <samjhaya message */
export function formatError(code, lang = 'hi') {
  return `⚠️ ${errorMessage(code, lang)}`;
}

/** Errors ek status line mein; duplicate code ek ba */
export function formatErrors(errors, lang = 'hi') {
  const seen = new Set();
  const lines = [];
  if (Array.isArray(errors)) {
    for (const e of errors) {
      const code = typeof e === 'string' ? e : e && typeof e === 'object' ? e.code : null;
      const key = typeof code === 'string' ? code.trim().toUpperCase() : '';
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(errorMessage(code, lang));
    }
  }
  return `⚠️ ${lines.length ? lines.join(' ') : errorMessage(null, lang)}`;
}

const RULES_NOTICE_ACTION = msg(
  'नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  'Check the rules list and make any rules you still need again.',
  'Niyamon ki list dekhkar zaroori niyam phir banao.'
);

function rulesNoticeCounted(count, lang) {
  const one = count === 1;
  if (lang === 'en') {
    return `⚠️ ${count} rule${one ? '' : 's'} did not come in — broken, duplicate, or over-the-100-limit rules are left out. ${RULES_NOTICE_ACTION.en}`;
  }
  if (lang === 'hinglish') {
    return one
      ? `⚠️ 1 niyam nahi aaya — kharab, dohra ya 100 ki seema se bahar ka niyam chhoot jaata hai. ${RULES_NOTICE_ACTION.hinglish}`
      : `⚠️ ${count} niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. ${RULES_NOTICE_ACTION.hinglish}`;
  }
  return one
    ? `⚠️ 1 नियम नहीं आया — खराब, दोहरा या 100 की सीमा से बाहर का नियम छूट जाता है। ${RULES_NOTICE_ACTION.hi}`
    : `⚠️ ${count} नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। ${RULES_NOTICE_ACTION.hi}`;
}

/** Rule-loss notice ya null. */
export function formatRulesImportNotice(warnings, lang = 'hi') {
  const l = normalizeLang(lang);
  if (!Array.isArray(warnings)) return null;
  const loss = warnings.filter((w) => w && typeof w === 'object' &&
    (w.code === 'INVALID_RULE_DROPPED' ||
      (w.code === 'TRUNCATED' && w.path === 'rules')));
  if (!loss.length) return null;
  // Wave 36 Task 244: sankhya tabhi bolo jab woh kh
  const counted = loss.filter((w) =>
    Number.isSafeInteger(w.count) && w.count > 0 &&
    (w.code === 'TRUNCATED' ||
      (typeof w.path === 'string' && /^rules\[\d+\]$/.test(w.path))));
  const unreadable = loss.some((w) =>
    w.code === 'INVALID_RULE_DROPPED' && w.path === 'rules');
  if (!unreadable && counted.length &&
      counted.every((w) => w.count === counted[0].count) &&
      counted[0].count >= loss.length) {
    return rulesNoticeCounted(counted[0].count, l);
  }
  if (unreadable) {
    return `⚠️ ${msg(
      'नियम नहीं आए — फ़ाइल के नियम पढ़े नहीं जा सके।',
      'The rules did not come in — the rules in the file could not be read.',
      'Niyam nahi aaye — file ke niyam padhe nahi ja sake.'
    )[l]} ${RULES_NOTICE_ACTION[l]}`;
  }
  return `⚠️ ${msg(
    'कुछ नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं।',
    'Some rules did not come in — broken, duplicate, or over-the-100-limit rules are left out.',
    'Kuch niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain.'
  )[l]} ${RULES_NOTICE_ACTION[l]}`;
}

// Task 299: signboard kata/saaf/drop warning user k
const SIGNBOARD_WARNING_PATH = /^entities\[(\d+)\]\.props\.(?:text|textHi|textEn)$/;

function signboardNoticePart(kind, count, lang) {
  // count null = gin-ti pakki nahi (warnings list k
  const one = count === 1;
  const n = count === null ? null : String(count);
  if (kind === 'truncated') {
    if (lang === 'en') return count === null
      ? "Some boards' messages were too long — they were cut at the 280-character limit, so their ends did not come in."
      : one
        ? "1 board's message was too long — it was cut at the 280-character limit, so the end did not come in."
        : `${n} boards' messages were too long — they were cut at the 280-character limit, so their ends did not come in.`;
    if (lang === 'hinglish') return count === null
      ? 'Kuch boardon ke sandesh bahut lambe the — 280 akshar ki seema par kaatkar rakhe gaye hain, aakhiri hisse nahi aaye.'
      : one
        ? '1 board ka sandesh bahut lamba tha — 280 akshar ki seema par kaatkar rakha gaya hai, aakhiri hissa nahi aaya.'
        : `${n} boardon ke sandesh bahut lambe the — 280 akshar ki seema par kaatkar rakhe gaye hain, aakhiri hisse nahi aaye.`;
    return count === null
      ? 'कुछ बोर्डों के संदेश बहुत लंबे थे — 280 अक्षर की सीमा पर काटकर रखे गए हैं, आख़िरी हिस्से नहीं आए।'
      : one
        ? '1 बोर्ड का संदेश बहुत लंबा था — 280 अक्षर की सीमा पर काटकर रखा गया है, आख़िरी हिस्सा नहीं आया।'
        : `${n} बोर्डों के संदेश बहुत लंबे थे — 280 अक्षर की सीमा पर काटकर रखे गए हैं, आख़िरी हिस्से नहीं आए।`;
  }
  if (kind === 'cleaned') {
    if (lang === 'en') return count === null
      ? 'Some boards\' messages were cleaned before saving — some symbols or extra space were removed.'
      : one
        ? "1 board's message was cleaned before saving — some symbols or extra space were removed."
        : `${n} boards' messages were cleaned before saving — some symbols or extra space were removed.`;
    if (lang === 'hinglish') return count === null
      ? 'Kuch boardon ke sandesh saaf karke rakhe gaye hain — kuch nishaan ya faaltu jagah hat gayi hai.'
      : one
        ? '1 board ka sandesh saaf karke rakha gaya hai — kuch nishaan ya faaltu jagah hat gayi hai.'
        : `${n} boardon ke sandesh saaf karke rakhe gaye hain — kuch nishaan ya faaltu jagah hat gayi hai.`;
    return count === null
      ? 'कुछ बोर्डों के संदेश साफ़ करके रखे गए हैं — कुछ निशान या फ़ालतू जगह हट गई है।'
      : one
        ? '1 बोर्ड का संदेश साफ़ करके रखा गया है — कुछ निशान या फ़ालतू जगह हट गई है।'
        : `${n} बोर्डों के संदेश साफ़ करके रखे गए हैं — कुछ निशान या फ़ालतू जगह हट गई है।`;
  }
  // dropped: sandesh shabdon mein nahi tha
  if (lang === 'en') return count === null
    ? "Some boards' messages were not text — those parts were removed."
    : one
      ? "1 board's message was not text — that part was removed."
      : `${n} boards' messages were not text — those parts were removed.`;
  if (lang === 'hinglish') return count === null
    ? 'Kuch boardon ke sandesh shabdon me nahi the — woh hisse hata diye gaye hain.'
    : one
      ? '1 board ka sandesh shabdon me nahi tha — woh hissa hata diya gaya hai.'
      : `${n} boardon ke sandesh shabdon me nahi the — woh hisse hata diye gaye hain.`;
  return count === null
    ? 'कुछ बोर्डों के संदेश शब्दों में नहीं थे — वे हिस्से हटा दिए गए हैं।'
    : one
      ? '1 बोर्ड का संदेश शब्दों में नहीं था — वह हिस्सा हटा दिया गया है।'
      : `${n} बोर्डों के संदेश शब्दों में नहीं थे — वे हिस्से हटा दिए गए हैं।`;
}

// Gin-ti board (entity) ki hai, warning ki nahi; WA
function signboardWarningBoards(warnings) {
  if (!Array.isArray(warnings)) return null;
  const boards = { truncated: new Set(), cleaned: new Set(), dropped: new Set() };
  let listCut = false;
  for (const w of warnings) {
    if (!w || typeof w !== 'object') continue;
    if (w.code === 'WARNINGS_TRUNCATED') { listCut = true; continue; }
    const m = typeof w.path === 'string' ? SIGNBOARD_WARNING_PATH.exec(w.path) : null;
    if (!m) continue;
    if (w.code === 'TRUNCATED') boards.truncated.add(m[1]);
    else if (w.code === 'STRING_CLEANED') boards.cleaned.add(m[1]);
    else if (w.code === 'DROPPED_VALUE') boards.dropped.add(m[1]);
  }
  return { boards, listCut };
}

function signboardNotice(warnings, lang, partFn) {
  const found = signboardWarningBoards(warnings);
  if (!found) return null;
  const parts = [];
  for (const kind of ['truncated', 'cleaned', 'dropped']) {
    if (found.boards[kind].size) {
      parts.push(partFn(kind,
        found.listCut ? null : found.boards[kind].size, lang));
    }
  }
  return parts.length ? `⚠️ ${parts.join(' ')}` : null;
}

/** Warnings se signboard notice ya null. */
export function formatSignboardImportNotice(warnings, lang = 'hi') {
  return signboardNotice(warnings, normalizeLang(lang), signboardNoticePart);
}

// Task 301: export par kata/saaf/drop board. Import
function signboardExportNoticePart(kind, count, lang) {
  const one = count === 1;
  const n = count === null ? null : String(count);
  if (kind === 'truncated') {
    if (lang === 'en') return count === null
      ? "Some boards' messages were too long — in the exported file they were cut at the 280-character limit, so their ends are not in the file."
      : one
        ? "1 board's message was too long — in the exported file it was cut at the 280-character limit, so the end is not in the file."
        : `${n} boards' messages were too long — in the exported file they were cut at the 280-character limit, so their ends are not in the file.`;
    if (lang === 'hinglish') return count === null
      ? 'Kuch boardon ke sandesh bahut lambe the — nikli file me 280 akshar ki seema par kaatkar gaye hain, aakhiri hisse file me nahi hain.'
      : one
        ? '1 board ka sandesh bahut lamba tha — nikli file me 280 akshar ki seema par kaatkar gaya hai, aakhiri hissa file me nahi hai.'
        : `${n} boardon ke sandesh bahut lambe the — nikli file me 280 akshar ki seema par kaatkar gaye hain, aakhiri hisse file me nahi hain.`;
    return count === null
      ? 'कुछ बोर्डों के संदेश बहुत लंबे थे — निकली फ़ाइल में 280 अक्षर की सीमा पर काटकर गए हैं, आख़िरी हिस्से फ़ाइल में नहीं हैं।'
      : one
        ? '1 बोर्ड का संदेश बहुत लंबा था — निकली फ़ाइल में 280 अक्षर की सीमा पर काटकर गया है, आख़िरी हिस्सा फ़ाइल में नहीं है।'
        : `${n} बोर्डों के संदेश बहुत लंबे थे — निकली फ़ाइल में 280 अक्षर की सीमा पर काटकर गए हैं, आख़िरी हिस्से फ़ाइल में नहीं हैं।`;
  }
  if (kind === 'cleaned') {
    if (lang === 'en') return count === null
      ? "Some boards' messages were cleaned for the exported file — some symbols or extra space were removed."
      : one
        ? "1 board's message was cleaned for the exported file — some symbols or extra space were removed."
        : `${n} boards' messages were cleaned for the exported file — some symbols or extra space were removed.`;
    if (lang === 'hinglish') return count === null
      ? 'Kuch boardon ke sandesh saaf karke file me gaye hain — kuch nishaan ya faaltu jagah hat gayi hai.'
      : one
        ? '1 board ka sandesh saaf karke file me gaya hai — kuch nishaan ya faaltu jagah hat gayi hai.'
        : `${n} boardon ke sandesh saaf karke file me gaye hain — kuch nishaan ya faaltu jagah hat gayi hai.`;
    return count === null
      ? 'कुछ बोर्डों के संदेश साफ़ करके फ़ाइल में गए हैं — कुछ निशान या फ़ालतू जगह हट गई है।'
      : one
        ? '1 बोर्ड का संदेश साफ़ करके फ़ाइल में गया है — कुछ निशान या फ़ालतू जगह हट गई है।'
        : `${n} बोर्डों के संदेश साफ़ करके फ़ाइल में गए हैं — कुछ निशान या फ़ालतू जगह हट गई है।`;
  }
  // dropped: sandesh shabdon mein nahi tha, file me
  if (lang === 'en') return count === null
    ? "Some boards' messages were not text — those parts are not in the exported file."
    : one
      ? "1 board's message was not text — that part is not in the exported file."
      : `${n} boards' messages were not text — those parts are not in the exported file.`;
  if (lang === 'hinglish') return count === null
    ? 'Kuch boardon ke sandesh shabdon me nahi the — woh hisse file me nahi gaye.'
    : one
      ? '1 board ka sandesh shabdon me nahi tha — woh hissa file me nahi gaya.'
      : `${n} boardon ke sandesh shabdon me nahi the — woh hisse file me nahi gaye.`;
  return count === null
    ? 'कुछ बोर्डों के संदेश शब्दों में नहीं थे — वे हिस्से फ़ाइल में नहीं गए।'
    : one
      ? '1 बोर्ड का संदेश शब्दों में नहीं था — वह हिस्सा फ़ाइल में नहीं गया।'
      : `${n} बोर्डों के संदेश शब्दों में नहीं थे — वे हिस्से फ़ाइल में नहीं गए।`;
}

/** Export warnings se signboard notice ya null; sirf safal
 * export par dikhao, warna "file me gaya" jhooth hoga. */
export function formatSignboardExportNotice(warnings, lang = 'hi') {
  return signboardNotice(warnings, normalizeLang(lang),
    signboardExportNoticePart);
}

// Task 321: degraded export ka sach notice (teeno bhasha).
// Input: warnings (EXPORT_DEGRADED_*) ya ['sfx','css'].
export function formatExportDegradedNotice(input, lang = 'hi') {
  if (!Array.isArray(input)) return null;
  const has = (n, c) => input.some((w) => w === n || w?.code === c);
  const sfx = has('sfx', 'EXPORT_DEGRADED_SFX');
  const css = has('css', 'EXPORT_DEGRADED_CSS');
  if (!sfx && !css) return null;
  const l = normalizeLang(lang);
  const T = {
    hi: ['निकली फ़ाइल में आवाज़ नहीं है',
      'असली स्टाइल नहीं मिली, इसलिए सादा स्टाइल लगी है',
      'गेम चलेगा। नेट ठीक हो तो दोबारा एक्सपोर्ट करो — वापस आ सकता है।'],
    en: ['the exported file has no sound',
      'the real style was not found, so a plain style was used',
      'The game will play. When the net is fine, export again — it may come back.'],
    hinglish: ['nikli file me awaaz nahi hai',
      'asli style nahi mili, isliye saada style lagi hai',
      'Game chalega. Net theek ho to dobara export karo — wapas aa sakta hai.'],
  }[l];
  const parts = [sfx && T[0], css && T[1]].filter(Boolean);
  return `⚠️ ${parts.join(l === 'hi' ? ' और ' : ' and ')} — ${T[2]}`;
}
