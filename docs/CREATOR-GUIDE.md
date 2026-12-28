# Kheluma Creator Guide — apna pehla game banao

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 60/100,000 PASS**

Kheluma ek **maker tool** hai: tum apna 2D platformer game banate ho,
link se doston ko khilate ho. Ye **play-and-earn nahi hai** — game
khelne ya banane se paisa milne ka koi vaada nahi hai, aur koi income
promise nahi kiya jata. Editor free hai, account ki zaroorat nahi,
aur game browser mein chalta hai.

Kheluma is a **maker tool**: you build your own 2D platformer and share
it by link. It is **never play-and-earn** — no income is promised for
playing or making games. The editor is free, needs no account, and runs
in the browser.

---

## 1. Open karo / Open it

- Browser mein Kheluma kholo (phone ya computer, dono chalega).
  Open Kheluma in any modern browser — phone or computer.
- Pehle ek demo level dikhega: "बारिश वाली गली". **▶ खेलो (Play)**
  dabakar pehle khud khelo, taaki samajh aaye game kaisa lagta hai.
  First press **▶ खेलो** and play the demo level once.
- Khelna: keyboard par **← →** chalo, **↑ / Space** koodo. Phone par
  neeche wale bade button dabao. Sikke lo, chabi se darwaza kholo,
  jhande (goal) tak pahuncho.
  Move with **← →**, jump with **↑ / Space**, or use the big touch
  buttons on a phone. Collect coins, open the door with the key, reach
  the goal flag.
- Wapas banane ke liye wahi button phir dabao (**बनाओ / Edit**).
  Press the same button again to return to editing.

## 2. Template chuno / Pick a template

- Shuruaat ke liye khali page se behtar hai ek **template** lena —
  ready-made level jisme zameen, sikke aur goal pehle se hain. Tum
  bas use apna bana lo: rang badlo, cheezein idhar-udhar karo.
  Start from a **template** instead of a blank page, then make it yours.
- Agar template button na dikhe to demo level ko hi badal kar apna
  game banao — wahi sabse aasan pehla game hai.
  If you don't see templates yet, just remix the demo level — that is
  the easiest first game.
- Apna kaam browser mein apne aap save hota hai (autosave). "मेरे गेम"
  list se purana game wapas khol sakte ho.
  Your work autosaves in the browser; reopen it from the "मेरे गेम"
  (My games) list.

## 3. Paint karo / Paint your level

Banane wale mode mein canvas par tap/click karo:

- **रंगो (Paint)** — chuni hui tile lagao. **ईंट** = thos zameen/deewar,
  **पटरी** = one-way platform (neeche se paar, upar khade ho sakte ho),
  **सजावट** = sajawat wali tile.
- **मिटाओ (Erase)** — tile hatao. **भरो (Fill)** — ek saath bada hissa bharo.
- **परत (Layer)**: **पीछे** = background sajawat, **ज़मीन** = asli
  zameen jahan khiladi chalta hai, **आगे** = saamne ki sajawat.
  Zyaadatar kaam **ज़मीन** parat par hoga.
- **चीज़ रखो (Place entity)** — palette se cheez chuno, phir canvas par
  tap karo: shuruaat (start), sikka (coin), chabi (key), darwaza
  (door), dushman (enemy), kaanta/khatra (hazard), checkpoint,
  signboard (sandesh wala board), switch, hilti patri (moving
  platform), aur goal.
- Galti ho jaye to **↩ वापस (Undo)** / **↪ फिर से (Redo)** hai. Darne
  ki baat nahi — kuch bhi bigaadna mushkil hai.
- Ek achha pehla level: shuruaat → kuch sikke → ek chhoti kood →
  chabi → darwaza → goal. Bas. Chhota level jo pura ho sake, bade
  adhoore level se behtar hai.

In edit mode, tap the canvas: **रंगो** paints tiles (ईंट solid, पटरी
one-way platform, सजावट decoration), **मिटाओ** erases, **भरो** fills.
Layers: **पीछे** background, **ज़मीन** the ground the player walks on,
**आगे** foreground. **चीज़ रखो** places entities — start, coin, key,
door, enemy, hazard, checkpoint, signboard, switch, moving platform,
goal. Undo/redo always has your back. A good first level is small:
start → coins → a small jump → key → door → goal.

## 4. Rule card lagao / Add a rule card

Neeche **नियम — जब / अगर / तो (Rules)** wala hissa hai. Code likhne ki
zaroorat nahi, bas do cheezein chuno:

- **जब (When)** — kab ho? Jaise: sikke milein, chabi mile, darwaza
  khule, switch dabe, score itna ho, time kam bache.
- **तो (Then)** — kya ho? Jaise: ek life badhe, score badhe, darwaza
  khule, sandesh dikhe ("शाबाश!"), awaaz baje, khiladi jeete/haare.
- **नियम जोड़ो (Add rule)** dabao. Rule seedhe shabdon mein list mein
  dikhega, jaise "जब 3 sikke milein, तो 1 life badhe".

Rules are tap-to-build cards: pick **जब (when)** and **तो (then)**,
press **नियम जोड़ो**. No code, and every rule reads back as a plain
sentence so you can check it says what you meant.

Signboard par apna sandesh bhi likh sakte ho — Hindi ya English, jo
khelne wale ko raasta bataye. ("Koodkar sikke lo!")

## 5. Play test karo / Test it yourself

- **🔍 जाँचो (Validate)** dabao. Ye check karta hai: goal tak pahuncha
  ja sakta hai ya nahi, chabi darwaze se pehle milti hai ya nahi,
  shuruaat surakshit hai ya nahi. Galti mile to Hindi mein bataega.
  Press **🔍 जाँचो** — it checks the goal is reachable, the key comes
  before the door, and the spawn is safe, and explains problems in
  Hindi.
- Phir **▶ खेलो** dabakar khud pura level khelo, shuru se goal tak.
  Jo kood tumhe mushkil lage, khelne wale ko aur mushkil lagega —
  thoda aasan kar do.
  Then play the whole level yourself, start to goal. If a jump feels
  hard for you, it will feel harder for your players — soften it.
- Awaaz pasand na aaye to mute button se band kar sakte ho; setting
  yaad rehti hai. Sound can be muted; the choice is remembered.

## 6. Share link bhejo / Share the link

- Jab game tayyar ho, **share link** banao aur link doston ko bhejo
  (WhatsApp, jahan chaaho). Link kholte hi game browser mein chalega —
  kuch install nahi karna, account nahi banana.
  When your game is ready, create the **share link** and send it to
  friends. It plays in the browser — nothing to install, no account.
- Dhyaan do: link jiske paas hai, wo game khel sakta hai. Apni niji
  jaankari (naam, number, pata) game ya signboard mein mat likho.
  Anyone with the link can play. Don't put private details (name,
  phone number, address) in your game or signboards.
- Agar share button abhi na dikhe, to **⬇ JSON निकालो** se game ki file
  nikaal kar bhej sakte ho; dusra vyakti **⬆ JSON लाओ** se use khol
  lega. If share links aren't in your build yet, export the JSON file
  and send that instead; the other person imports it.

## 7. Remix karo / Remix someone's game

- Kisi ka game pasand aaya? Uska link kholo aur **remix** karo — usi
  level se shuru karke apna version banao: naye sikke, naya raasta,
  apna sandesh. Asli banane wale ka game waisa ka waisa rehta hai;
  tumhara version alag banta hai.
  Like someone's game? Open its link and **remix** it — start from
  their level and make your own version. Their original stays untouched.
- Remix karte waqt asli creator ka kaam izzat se lo: unka sandesh ya
  naam bina wajah mat hatao, aur apna version apna keh kar share karo,
  unka nahi. Be fair to the original creator: don't pass their work
  off as yours.

## 8. HTML export karo / Export as HTML

- **HTML export** se tumhare game ki ek akeli file banti hai jo
  browser mein khulti hai — bina internet ke bhi. File ko apne paas
  rakho, doston ko bhejo, ya apni website par lagao.
  **HTML export** makes one self-contained file that plays in a
  browser, even offline. Keep it, send it, or put it on your own site.
- Export ki hui file tumhari hai. Kheluma editor se banaya game tumhara
  hai — use jahan chaaho rakho. Your exported game is yours to keep
  and share where you like.
- Agar HTML export button abhi na dikhe, JSON export (step 6) wahi
  kaam backup ke roop mein karta hai. If HTML export isn't in your
  build yet, JSON export works as your backup.

---

## Sachi seemayein / Honest limits

- Ye **2D platformer** maker hai — ek hi khiladi, ek level ek baar
  mein. 3D game, online multiplayer, ya bada RPG isse nahi banega.
  This makes single-player 2D platformers, one level at a time. No 3D,
  no online multiplayer, no big RPGs.
- Kuch button (template, share link, remix, HTML export) naye build
  mein aa rahe hain; agar tumhare version mein na dikhein to upar diye
  JSON wale tareeke se kaam chalao. Some features (templates, share
  link, remix, HTML export) are landing in newer builds; use the JSON
  route until you see them.
- Kaam tumhare browser mein save hota hai. Browser ka data saaf karne
  se game ja sakta hai — isliye tayyar game ka JSON/HTML export apne
  paas zaroor rakho. Work saves in your browser; clearing browser data
  can delete it, so keep an exported copy of finished games.
- Validator madad karta hai, guarantee nahi deta — aakhri test hamesha
  khud khelkar karo. The validator helps but doesn't guarantee; always
  play-test yourself.
- **Paisa:** Kheluma khelne/banane par koi income, inaam ya
  play-and-earn vaada nahi hai. Agar aage kabhi paid pack aaye to wo
  sirf extra template/cheezein hongi, editor free rahega — aur keemat
  pehle saaf likhi hogi. **Money:** no income, prize, or play-and-earn
  promise. Any future paid pack would only add extra templates/assets;
  the editor stays free and prices would be stated up front.

## Pehle game ke liye 10-minute checklist

1. Demo khelo (1 min) → 2. Template/demo chuno (1 min) →
3. Zameen + sikke paint karo (3 min) → 4. Chabi, darwaza, goal rakho
(2 min) → 5. Ek rule card lagao (1 min) → 6. जाँचो + khud khelo
(2 min) → 7. Link/file share karo.

Ho gaya? Badhai ho — tumne apna pehla game bana liya. Ab ek aur banao,
thoda aur mushkil, thoda aur apna.
