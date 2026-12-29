# Kheluma Creator Guide — apna pehla game banao

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 327/100,000 PASS**

Kheluma ek **maker tool** hai: tum apna 2D platformer game banate ho,
link se doston ko khilate ho. Ye **play-and-earn nahi hai** — game
khelne ya banane se paisa milne ka koi vaada nahi hai, aur koi income
promise nahi kiya jata. Editor free hai, account ki zaroorat nahi,
aur game browser mein chalta hai.

Kheluma is a **maker tool**: you build your own 2D platformer and share
it by link. It is **never play-and-earn** — no income is promised for
playing or making games. The editor is free, needs no account, and runs
in the browser.

Hinglish: Kheluma game **banane** ka tool hai, paisa kamaane ka vaada
nahi. Editor muft hai, khata nahi banana, sab browser me chalta hai.

---

## 1. Open karo / Open it

- Browser mein Kheluma kholo (phone ya computer, dono chalega).
  Open Kheluma in any modern browser — phone or computer.
- Pehli baar ek chhota **tour** (6 kadam) canvas ke **neeche** card mein
  khulta hai. **आगे** dabakar padho, ya **छोड़ो, सीधे बनाओ** dabakar
  seedha shuru karo. Tour ek hi baar dikhta hai.
  First visit shows a 6-step tour card **below** the canvas; press
  **आगे (Next)** or **छोड़ो (Skip)**. It shows only once.
- Page demo level **"बारिश वाली गली"** ke saath **बनाओ (Edit)** mode mein
  khulta hai. Pehle **▶ खेलो (Play)** dabakar khud khelo, taaki samajh
  aaye game kaisa lagta hai. Dhyaan: Edit mode mein canvas par tap
  karne se demo badal jaayega.
  The page opens in Edit mode on the demo level. Press **▶ खेलो** and
  play it first; tapping the canvas in Edit mode changes the demo.
- Khelna: keyboard par **← →** chalo, **↑ / Space** koodo. Phone par
  chalne-koodne ke bade button canvas ke **seedha neeche** hain aur
  खेलो mode mein screen ke neeche chipke rehte hain, taaki canvas aur
  button ek screen par rahein (asal phone par fit abhi UNTESTED hai).
  Sikke lo, chabi se darwaza kholo, manzil (goal) tak pahuncho.
  Move with **← →**, jump with **↑ / Space**. On a phone the touch
  buttons sit **right below the canvas** and stick to the bottom of
  the screen in Play mode, so canvas and buttons share one screen
  (fit on a real phone is still UNTESTED). Collect coins, open the
  door with the key, reach the goal.
- Wapas banane ke liye wahi button phir dabao (**✏️ बनाओ / Edit**).
  Press the same button again to return to editing.

Hinglish: Page demo game ke saath khulta hai. Pehle Khelo dabakar khelo;
phone ke button canvas ke seedha neeche hain, scroll nahi karna padega.

## 2. Template chuno / Pick a template

- Shuruaat ke liye khali page se behtar hai ek **template** lena —
  ready-made level jisme zameen, sikke aur goal pehle se hain. Chhah
  template hain: **बारिश वाली गली** (easy), **स्कूल की छत** (easy),
  **हवेली से भागो** (medium), **मेले की रात** (medium),
  **बाज़ार सिक्का-दौड़** (hard), **पहाड़ी रास्ता** (hard). Har card par
  samay ka andaaza bhi likha hai — wo likha hua ESTIMATE hai, naapa
  hua samay nahi.
  Start from a **template** instead of a blank page. There are six:
  Monsoon Lane (easy), School Rooftop (easy), Escape the Haveli
  (medium), Night at the Mela (medium), Bazaar Coin Run (hard),
  Mountain Path (hard). The minutes on each card are a written
  estimate, not measured.
- Har card par do button hain. Pehli baar **पहला button** dabao —
  **📖 तैयार गेम गाइड के साथ शुरू करो**. Dusra button
  (**♻️ रीमिक्स करो — अपनी कॉपी बनाओ**) bhi apni copy banata hai, bas
  naam ke peeche "(mera version)" jud jaata hai. Dono mein asli template
  waisa ka waisa rehta hai.
  Each card has two buttons; press the **first** (📖 Use this template — start with the guide)
  for your first game. The remix button also makes your own copy, with
  "(mera version)" added to the name. The original template never
  changes.
- Template chunte hi uske **tutorial kadam** card ke neeche khul jaate
  hain — unhe ek-ek karke follow karo.
  Picking a template opens its tutorial steps below the cards.
- Apna kaam browser mein apne aap save hota hai (autosave); neeche
  **सेव हो गया** dikhta hai. **मेरे गेम** list se purana game wapas khol
  sakte ho. Bilkul khaali game chahiye to **➕ नया गेम** dabao (naam
  poochha jaayega, purana game pehle save ho jaata hai), aur khule
  game ka naam **✏️ नाम बदलो** se badal sakte ho.
  Your work autosaves in the browser; reopen it from the **मेरे गेम**
  (My games) list. For a completely blank game press **➕ नया गेम**
  (it asks for a name and saves the current game first), and rename
  the open game with **✏️ नाम बदलो**.

Hinglish: Chhah taiyaar game hain, pehla sabse aasaan. Card ka pehla
button dabao, tutorial kadam follow karo, kaam apne aap save hota hai.
Khaali game ke liye Naya Game button bhi hai.

## 3. Paint karo / Paint your level

Banane wale mode mein pehle upar se auzaar chuno, phir canvas par
tap/click karo. रंगो aur मिटाओ mein ungli/mouse **kheench** bhi sakte ho:

- **रंगो (Paint)** — chuni hui tile lagao. **ईंट** = thos zameen/deewar,
  **प्लेटफ़ॉर्म** = one-way platform (neeche se paar, upar khade ho sakte ho),
  **सजावट** = sajawat wali tile.
- **मिटाओ (Erase)** — tile hatao. **भरो (Fill)** — ek saath bada hissa bharo.
- **परत (Layer)**: **पीछे** = background sajawat, **ज़मीन** = asli
  zameen jahan khiladi chalta hai, **आगे** = saamne ki sajawat.
  Zyaadatar kaam **ज़मीन** parat par hoga.
- **चीज़ रखो (Place entity)** — palette se cheez chuno, phir canvas par
  tap karo: **शुरुआत** (start — ek hi rehta hai, naya rakhne se purana
  hat jaata hai), **सिक्का** (coin), **चाबी** (key), **दरवाज़ा** (door),
  **चेकपॉइंट** (checkpoint), **मंज़िल** (goal), **ख़तरा** (hazard),
  **दुश्मन** (enemy), **उड़ने वाला** (flyer), **बड़ा रक्षक** (guardian),
  **चलता प्लेटफ़ॉर्म** (moving platform), **बोर्ड** (signboard),
  **बटन** (switch).
- Galti ho jaye to **↩ वापस (Undo)** / **↪ फिर से (Redo)** hai. Darne
  ki baat nahi — kuch bhi bigaadna mushkil hai. Rakhi hui चीज़ hatani
  ho to **मिटाओ** tool se usi चीज़ par tap karo — pehle चीज़ hategi,
  tile baad mein. Sirf aakhri **शुरुआत** aur aakhri **मंज़िल** nahi
  hategi (wajah screen par likhi aayegi); pehle nayi rakho, phir
  purani hatao. Computer par keyboard se bhi hat sakti hai —
  section 10 dekho.
- Ek achha pehla level: shuruaat → kuch sikke → ek chhoti kood →
  chabi → darwaza → manzil. Bas. Chhota level jo pura ho sake, bade
  adhoore level se behtar hai.

In edit mode, pick a tool first, then tap (or drag, for paint/erase)
the canvas: **रंगो** paints tiles (ईंट solid, प्लेटफ़ॉर्म one-way platform,
सजावट decoration), **मिटाओ** erases tiles, **भरो** fills. Layers:
**पीछे** background, **ज़मीन** the ground the player walks on, **आगे**
foreground. **चीज़ रखो** places entities — start (only one; placing a
new one replaces it), coin, key, door, checkpoint, goal, hazard,
enemy, flyer, guardian, moving platform, signboard, switch.
Undo/redo always has your back. To remove a placed entity, tap it
with the **मिटाओ** (Erase) tool — the entity goes first, the tile
after. Only the last start and last goal are protected (the reason
shows on screen); place a new one first, then erase the old. The
keyboard can remove entities too (section 10). A good first level
is small: start → coins → a small jump → key → door → goal.

Hinglish: Pehle auzaar chuno, phir canvas par tap ya kheench kar tile
lagao. Cheez rakhne ke liye palette se cheez chuno. Galti ho to Wapas
(Undo) hai.

## 4. Rule card lagao / Add a rule card

Canvas ke neeche **नियम — जब / अगर / तो (Rules)** wala hissa hai. Code
likhne ki zaroorat nahi, bas do cheezein chuno:

- **जब (When)** — kab ho? सिक्का मिले, चाबी मिले, दरवाज़ा खुले, बटन दबे,
  चेकपॉइंट मिले, दुश्मन दबे, समय कम बचे, अंक पूरे हों, ya खेल शुरू हो.
- **अगर (If)** — kuch जब ke saath shart bhi bhar sakte ho, jaise "agar
  sikke 3 ya zyaada hon" ya "kaun-sa darwaza". Ye param wale dabbe
  जब/तो chunne par khud dikh jaate hain.
- **तो (Then)** — kya ho? दरवाज़ा खोलो/बंद करो, अंक दो, जान दो, संदेश
  दिखाओ ("शाबाश!"), खेल जिताओ/हराओ, ya आवाज़ बजाओ.
- Neeche **preview line** mein rule seedhe shabdon mein dikhta hai,
  jaise "जब 3 sikke milein, तो 1 life badhe" — padhkar check karo ki
  wahi matlab hai jo tum chahte ho. Phir **नियम जोड़ो (Add rule)** dabao.
- Bana hua rule hatana ho to rule list mein uske saath wala
  **हटाओ** button dabao (pehle poochha jaayega ki pakka hatana hai).
  Rule ko seedha badalne ka button nahi hai — badalna ho to purana
  hatao aur naya jodo, isliye preview padhkar hi jodo.

Rules are tap-to-build cards below the canvas: pick **जब (when)** —
coin/key/door/switch/checkpoint/enemy-stomp/timer-low/score/game-start
— fill the **अगर (if)** condition boxes that appear (for example "if
coins reach 3"), pick **तो (then)** — open/close door, add score/life,
show a message, win/lose, play a sound — read the preview sentence,
then press **नियम जोड़ो**. No code. To delete a rule, press its
**हटाओ** button in the rule list (it asks first). There is no
edit-in-place button — to change a rule, delete it and add a new
one, so check the preview before adding.

Hinglish: Jab chuno, Agar wali shart bharo, Toh chuno, preview line
padho, phir Niyam Jodo dabao. Bana rule Hatao button se hat sakta hai.

Signboard (बोर्ड) par sandesh: **board rakhte hi text likh sakte ho** —
palette se बोर्ड chuno, canvas par tap karo, "बोर्ड पर क्या लिखना है?"
poochha jaayega. Sandesh likho (120 akshar tak) aur OK dabao; khelte
samay wahi sandesh card mein dikhega. Khaali chhod do ya cancel kar do
to board bina sandesh ke rahega. Sandesh baad mein badalna ho to
**बोर्ड** tool chune hue rakhe hue board par phir tap karo — purana
sandesh dikhakar naya poochha jaayega. Template/demo ke board mein
pehle se sandesh likha hai. Bade sandesh ke liye rule card ka
**संदेश दिखाओ** bhi hai.
Placing a signboard asks **"What should the board say?"** right away —
type your message (up to 120 characters) and press OK; it pops up as a
card while playing. Leave it blank or cancel for a board with no
message. To change it later, tap the placed board again with the
**बोर्ड** tool selected — it shows the old message and asks for the
new one. Template/demo signboards already carry a message.
Hinglish: Board rakhte hi "Board par kya likhna hai?" poochha
jaayega — sandesh likho, OK dabao, khelte samay card mein dikhega.
Khaali chhoda to board bina sandesh ke rahega.

## 5. Play test karo / Test it yourself

- **🔍 जाँचो (Validate)** dabao (canvas ke neeche wali toolbar mein).
  Ye check karta hai: manzil tak pahuncha ja sakta hai ya nahi, chabi
  darwaze se pehle milti hai ya nahi, shuruaat surakshit hai ya nahi,
  koi sikka/checkpoint aisi jagah to nahi jahan pahuncha hi na jaaye.
  Galti (❌) aur chetaavni (⚠️) alag-alag dikhti hain, aur message
  tumhari chuni bhasha (Hindi/English/Hinglish) mein aata hai.
  Press **🔍 जाँचो** — it checks the goal is reachable, the key comes
  before the door, the spawn is safe, and coins/checkpoints can be
  reached. Errors (❌) and warnings (⚠️) are listed separately, in your
  chosen language.
- Phir **▶ खेलो** dabakar khud pura level khelo, shuru se manzil tak.
  Phone par touch button canvas ke seedha neeche chipke rehte hain.
  Jo kood tumhe mushkil lage, khelne wale ko aur mushkil lagega —
  thoda aasan kar do.
  Then play the whole level yourself, start to goal (phone touch
  buttons stick right below the canvas). If a jump feels hard for you, it
  will feel harder for your players — soften it.
- Awaaz pasand na aaye to upar **🔇 आवाज़ बंद करो** (mute) dabao;
  setting yaad rehti hai. Sound can be muted; the choice is remembered.

Hinglish: Pehle Jaancho dabao, galti-chetaavni padho, phir khud poora
level khelo. Awaaz band karni ho to upar mute button hai.

## 6. Share link bhejo / Share the link

- Jab game tayyar ho, **🔗 शेयर करो (Share)** dabao. Phone par share
  wali sheet khulegi — WhatsApp jahan chaaho wahan se seedha bhej do.
  Jahan share sheet nahi hai, wahan tumhare game ka **link copy ho
  jaata hai** ("✅ लिंक कॉपी हो गया — दोस्त को भेजो!") aur use paste
  karke bhejo. Dono haal mein link ek dabbe mein dikhta hai aur usi ke
  paas **QR code** bhi ban jaata hai, dost se scan karwa sakte ho.
  Link kholte hi game browser mein chalega — kuch install nahi karna,
  account nahi banana, aur dost seedha **khelne** ke mode mein
  pahunchega.
  Press **🔗 शेयर करो**: on a phone the share sheet opens so you can
  send it straight to WhatsApp or wherever you like; where there is no
  share sheet, the link is **copied** for pasting. Either way the link
  is shown in a box with a **QR code** beside it. It plays in the
  browser — nothing to install, no account — and opens straight in
  play mode.
- Copy na ho paaye to message aayega; tab dabbe mein dikh raha link
  haath se copy kar lo. Bahut bada game ho to link lamba ho sakta hai
  (chetaavni dikhegi), aur QR bhi nahi ban paayega — tab link ya file
  (section 8) bhejo.
  If copying fails you will be told; copy the link from the box by
  hand. Very large games make long links (a warning shows) and may not
  fit in a QR code — send the link or a file instead.
- Dhyaan do: link jiske paas hai, wo game khel sakta hai. Apni niji
  jaankari (naam, number, pata) game ya signboard mein mat likho.
  Anyone with the link can play. Don't put private details (name,
  phone number, address) in your game or signboards.

Hinglish: Share karo dabao — phone par share sheet khulegi, WhatsApp
se seedha bhej do; warna link copy ho jaayega, paste karke bhejo. QR
bhi dikhega. Link jiske paas, game uske paas, isliye niji jaankari
game me mat likho.

## 7. Remix karo / Remix someone's game

- Kisi ka game pasand aaya? Uska link kholo — game pehle **khelne** ke
  liye khulega. Phir **♻️ रीमिक्स करो — अपनी कॉपी बनाओ** dabao: usi
  level se shuru karke apna version banao — naye sikke, naya raasta,
  apna sandesh. Asli banane wale ka game waisa ka waisa rehta hai;
  tumhara version alag banta hai aur **मेरे गेम** mein save ho jaata hai.
  Like someone's game? Open its link — it opens for **playing** first.
  Then press **♻️ रीमिक्स करो** to start from their level and make your
  own version. Their original stays untouched; yours is saved in
  **मेरे गेम**.
- Link adhoora ya kharab ho to saaf message aayega ki link khul nahi
  paaya — bhejne wale se poora link phir maango. Galat link par demo
  game chupchaap nahi khulta.
  A damaged link shows a clear "could not be opened" message instead
  of silently opening the demo; ask the sender for the full link.
- Remix karte waqt asli creator ka kaam izzat se lo: unka sandesh ya
  naam bina wajah mat hatao, aur apna version apna keh kar share karo,
  unka nahi. Be fair to the original creator: don't pass their work
  off as yours.

Hinglish: Dost ka link pehle khelne ke liye khulta hai. Remix dabao to
apni copy ban jaati hai, asli game waisa hi rehta hai.

## 8. File nikalo / Export a file (JSON + HTML)

- **⬇ JSON निकालो** se game ki file nikalti hai; dusra vyakti
  **⬆ JSON लाओ** se use apne editor mein khol lega. Ye backup ke liye
  bhi achha hai.
  **⬇ JSON निकालो** exports your game as a file; someone else opens it
  with **⬆ JSON लाओ**. Good as a backup too.
- **⬇ HTML गेम निकालो** se tumhare game ki ek akeli file banti hai jo
  browser mein khulti hai — bina internet ke bhi, bina Kheluma khole.
  File ko apne paas rakho, doston ko bhejo, ya apni website par lagao.
  Ek shart: ye button tab kaam karta hai jab Kheluma page kisi server
  (website) se khula ho; page ko seedha file se khola ho to export nahi
  hoga aur message aayega.
  **⬇ HTML गेम निकालो** makes one self-contained file that plays in a
  browser, even offline, without opening Kheluma. Keep it, send it, or
  put it on your own site. It works when the Kheluma page itself was
  opened from a website/server, not directly as a file.
- Export ki hui file tumhari hai. Kheluma editor se banaya game tumhara
  hai — use jahan chaaho rakho. Your exported game is yours to keep
  and share where you like.

Hinglish: JSON file backup aur bhejne ke liye hai. HTML file ek akeli
file hai jo bina internet chalti hai, par Kheluma website se khula ho
tabhi banti hai.

## 9. Bhasha, awaaz aur rang / Language, sound and colours

- Upar wale dabbe se bhasha badlo: **हिन्दी / English / Hinglish**
  (Roman Hindi). Chuni bhasha yaad rehti hai, aur poori UI — tool,
  parat, palette, rule, feedback, madad — chuni bhasha mein badal
  jaati hai.
  Switch language at the top: **हिन्दी / English / Hinglish**; the
  choice is remembered, and the whole UI — tools, layers, palette,
  rules, feedback, help — switches to the chosen language.
- **🔊/🔇 आवाज़** button se game ki awaazein (kood, sikka, darwaza,
  jeet) chalu/band hoti hain; setting yaad rehti hai.
  The sound button toggles game sounds (jump, coin, door, win); the
  choice is remembered.
- **🎨 रंग-पहचान आसान रंग** button unke liye hai jinhe laal-hara rang
  pehchanna mushkil hota hai: ye page ke button/panel ke rang badal
  deta hai aur setting yaad rehti hai. Dhyaan: canvas ke andar game ke
  rang isse nahi badalte.
  **🎨 Colour-blind safe colours** restyles the page's buttons/panels
  for people who find red/green hard to tell apart, and remembers the
  choice. Note: colours inside the game canvas do not change.

Hinglish: Bhasha upar se badlo — Hindi, English ya Hinglish, poori
UI badal jaati hai. Awaaz aur rang-pehchan wale button bhi upar hain,
dono ki setting yaad rehti hai.

## 10. Keyboard se banao / Build with the keyboard

Computer par bina mouse ke bhi bana sakte ho. Pehle canvas par click
karke use focus karo (बनाओ mode mein), phir:

- **← ↑ ↓ → / W A S D** — cursor chalao · **Enter / Space** — tile rakho
- **Shift+Enter** — chuni hui चीज़ rakho · **Shift+E** — चीज़ hatao
- **E** — tile mitao · **F** — hissa bharo
- **1 / 2 / 3** — parat badlo (पीछे, ज़मीन, आगे)
- **[ ]** — brush badlo (ईंट, प्लेटफ़ॉर्म, सजावट) · **{ }** — चीज़ badlo
- **Ctrl+Z** — वापस · **Ctrl+Shift+Z / Ctrl+Y** — फिर से
- **?** — ye madad page par hi dikh jaayegi

On a computer you can build without a mouse: click the canvas to
focus it (in Edit mode), then arrows/WASD move the cursor, Enter/Space
paints, Shift+Enter places the chosen entity, Shift+E removes an
entity, E erases, F fills, 1/2/3 switch layer, [ ] change brush,
{ } change entity, Ctrl+Z undo, Ctrl+Shift+Z / Ctrl+Y redo, and **?**
shows this help on the page.

Hinglish: Canvas par click karke focus karo, phir teer wale button se
cursor chalao, Enter se tile rakho, ? dabane se poori madad dikhegi.

## 11. App lagao, offline chalao / Install and offline (PWA)

- Pehli baar page khulne ke baad Kheluma **bina internet ke bhi**
  khul sakta hai (page phone/browser mein save ho jaata hai).
  After the first load, Kheluma can open **offline** too.
- Agar browser ijazat de to upar **📲 ऐप लगाओ (Install app)** button
  dikhega — use dabakar Kheluma ko phone ki home screen par app ki
  tarah laga sakte ho. Button na dikhe to browser ke menu se
  "Add to Home screen" dekho; button dikhna browser par nirbhar hai.
  If your browser offers it, an **📲 ऐप लगाओ** button appears to install
  Kheluma like an app. If it does not appear, check the browser menu
  for "Add to Home screen" — this depends on the browser.
- Naya version aaye to page par update ka banner dikhega — abhi update
  karo ya baad mein, tumhari marzi; beech session mein page apne aap
  nahi badlega.
  When a new version arrives, an update banner asks first; the page
  never swaps itself mid-session.

Hinglish: Ek baar khulne ke baad bina internet bhi chal sakta hai. App
lagane wala button browser de tabhi dikhta hai. Update aaye to banner
poochhega, apne aap nahi badlega.

## 12. Pilot राय do / Give pilot feedback (optional)

- Page ke neeche **पायलट राय** wala hissa hai: 1–5 rating, kya aasaan
  tha, kya mushkil tha, phone model (optional), dobara aaoge ya nahi.
  Ye **bilkul optional** hai — game banane/share karne ke liye zaroori
  nahi.
  Near the bottom is a **pilot feedback** form: 1–5 rating, what was
  easy/hard, optional phone model, will you return. It is **fully
  optional** — not needed to build or share.
- **राय सिर्फ़ इसी फ़ोन पर रहती है, कहीं भेजी नहीं जाती।** "राय summary
  copy करो" dabane se ek chhota text copy hota hai, jo tum chaaho to
  tutor ko de sakte ho. Na bhejo to kuch nahi hota.
  **Feedback stays on this phone only; it is sent nowhere.** The copy
  button copies a short summary you may hand to a tutor if you wish.

Hinglish: Neeche wala raay wala hissa optional hai. Raay sirf tumhare
phone par rehti hai, kahin bheji nahi jaati.

---

## Sachi seemayein / Honest limits

- Ye **2D platformer** maker hai — ek hi khiladi, ek level ek baar
  mein. 3D game, online multiplayer, ya bada RPG isse nahi banega.
  This makes single-player 2D platformers, one level at a time. No 3D,
  no online multiplayer, no big RPGs.
- Ek seema ab bhi hai: bana rule seedha badalne (edit) ka button
  nahi hai — hatao aur naya jodo. Naya khaali game, naam badalna,
  touch se चीज़ hatana aur rule hatana — ye sab ab hai, upar likha hai.
  One limit remains: there is no edit-in-place button for a rule —
  delete it and add a new one. Blank new game, rename, removing an
  entity by touch, and deleting a rule all exist now, as written
  above.
- Kaam tumhare browser mein save hota hai. Browser ka data saaf karne
  se game ja sakta hai — isliye tayyar game ka JSON/HTML export apne
  paas zaroor rakho. Work saves in your browser; clearing browser data
  can delete it, so keep an exported copy of finished games.
- Validator madad karta hai, guarantee nahi deta — aakhri test hamesha
  khud khelkar karo. The validator helps but doesn't guarantee; always
  play-test yourself.
- Asli phone par poora session abhi test hona baaki hai, isliye kahin
  atko to wo tool ki kami ho sakti hai, tumhari nahi — feedback mein
  likh do. A full session on a real phone is still to be tested; if
  something sticks, that may be the tool, not you — note it in feedback.
- **Paisa:** Kheluma khelne/banane par koi income, inaam ya
  play-and-earn vaada nahi hai. Agar aage kabhi paid pack aaye to wo
  sirf extra template/cheezein hongi, editor free rahega — aur keemat
  pehle saaf likhi hogi. **Money:** no income, prize, or play-and-earn
  promise. Any future paid pack would only add extra templates/assets;
  the editor stays free and prices would be stated up front.

Hinglish: Ye sirf 2D platformer banata hai. Rule seedha badalne ka
button nahi hai, baaki upar sach likha hai. Tayyar game ki file apne
paas rakho, aur paisa milne ka koi vaada nahi hai.

## Pehle game ke liye checklist (samay ESTIMATE hai)

1. Demo khelo (1 min) → 2. Template chuno (1 min) →
3. Zameen + sikke paint karo (3 min) → 4. Chabi, darwaza, manzil rakho
(2 min) → 5. Ek rule card lagao (1 min) → 6. जाँचो + khud khelo
(2 min) → 7. Link/QR/file share karo.

Ye samay andaaza (ESTIMATE) hai, naapa hua nahi — pehli baar isse
zyaada lage to koi baat nahi.

Ho gaya? Badhai ho — tumne apna pehla game bana liya. Ab ek aur banao,
thoda aur mushkil, thoda aur apna.
