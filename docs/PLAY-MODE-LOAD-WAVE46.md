# Play Mode Load Aur — Wave 46 (Task 292)

Wave 45 (`docs/SELECT-SYNC-WAVE45.md`, Task 287) ne
`adoptGame()` ko play mode se bahar laana bandha tha. Is task
mein play ke dauraan load ke baaki raaste jaanche — share-link
khulna, template chunna, remix, new game, undo/redo, tutorial
shuru, draft restore — aur screen/state ke bache stale hisse
dhoondhe: HUD, card, timer, RAF, panel, prompt, input. Kai
asal bug mile, sab pehle probe se saabit karke fix hue; baaki
kinare pin test bann gaye.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM boot
aur frame step se vyavhaar bandha hai. Asal browser mein
hashchange, native confirm/prompt ke dauraan timer, aur touch
button dabaye hue doosri ungli se load dabana UNTESTED hai.
Pilot gate 0/10, users 0, revenue ₹0.

## Bug 1: khule app mein share-link khulta hi nahi tha

Share-link sirf boot par padha jaata tha. App khula ho, play
chal raha ho, aur wahi tab mein doosra share-link khule to
URL ka hash badal jaata tha par screen purana game khelta
rehta tha — URL kuch aur bolta tha, screen kuch aur. Ab boot
aur `hashchange` ek hi `openShareLanding()` raasta lete hain:
sahi link naya game seedha play mein kholta hai (remix button
aur player notice naye shared game ke), kharab link asal game
nahi mitaata — play mein card se bolta hai (status HUD har
frame mita deta, card play rokta hai, band karne par wahi
session aage badhta hai), edit mein status se. Bina payload
wala hash (skip-link `#game`, khaali) kuch nahi badalta, isliye
back dabakar khaali hash par aane se game reset nahi hota.
Wahi link dobara kholne par hash nahi badalta, browser event
bhi nahi bhejta — woh kinara waisa hi hai.

## Bug 2: load ke baad purane game ki cheezein atki rehti thi

`adoptGame()` mode to badal deta tha, par purane game ke
dikhte hisse naye game par atke rehte the:

- **Win-share prompt:** jeet ke baad doosra game load karo to
  "तुम जीत गए" prompt edit mein bhi dikhta rehta tha, aur share
  dabane par naye game ke naam se jeet ka jhooth bolta tha.
- **Tutorial panel:** tutorial ke baad new game / remix /
  draft load par purane steps dikhte rehte the, jabki
  `activeTutorialId` saaf ho chuka tha. Template/tutorial
  raasta adopt ke *baad* apna panel lagata hai, woh bacha hai.
- **Share card/link/QR:** purana link, QR aur card dikhte
  rehte the — share karne par purana game jaata tha. Ab
  `hideShareCard()` link/QR/zoom/overlay bhi chhupata aur
  link saaf karta hai (rename/theme badalne par bhi).
- **Backup banner:** purane game ke naam wala banner naye
  game par atka rehta tha, button naye game ko export karte the.
- **Shared remix:** share-link ke baad template load karne par
  bhi remix button aur player notice bache rehte the; remix
  dabane par purana shared game template ko kuchal kar wapas
  aa jaata tha. Ab adopt shared state saaf karta hai, landing
  raasta adopt ke baad apna shared lagata hai.
- **Atka input, rule engine, card:** daba hua direction load
  ke baad bhi atka rehta tha; purana rule engine aur stomps
  bache rehte the (naya play unhein banata to tha, par stale
  state tha); edit mein khula validate/help/tour card purane
  game ka dikhta rehta tha. Ab adopt teeno saaf karta hai,
  tour highlight bhi, aur load dabane wale ka focus nahi hilta.
- **Template listen button:** adopt dhun band kar deta tha par
  button ⏹ aur `aria-pressed=true` atka rehta tha.
- **Remix save indicator:** remix haath se schedule/flush
  karta tha, indicator purana (error bhi) atka rehta tha aur
  tab-conflict project nahi badalta tha. Ab aam
  `queueAutosave()` raasta hai.

Fix kendriya hai: safai `adoptGame()` ke andar hai, isliye
har load raasta (project, import, template, template-remix,
tutorial, new game, remix, first-visit remix, draft restore,
share-link) apne aap sahi hai.

## Bug 3: undo/redo play ke andar chupke se editor badalta tha

Play karte hue undo dabao to editor game badal jaata tha,
autosave bhi ho jaata tha, par screen aur HUD purana game
khelte rehte the — edit par lautne par game alag milta tha.
Ab undo/redo (history ho tabhi) pehle play se bahar laata hai
(card/win-share band, dhun band, input saaf), phir badlaav
edit screen par dikhta hai. Khaali history par undo play
nahi todta. Keyboard undo/redo pehle se edit-only tha.

## Bug 4: keyboard cursor ke kinare boot demo par atke the

Cursor ke width/height boot wale demo (32×14) se bante the
aur kabhi badalte nahi the. Chhota game (10×6) load karne par
End dabane se cursor column 32, row 14 bolta tha — game ke
bahar; bada game load karne par dahina/neeche hissa milta hi
nahi tha. Ab `syncKeysToGame()` adopt, undo/redo (button aur
keyboard) aur size badalne par kinare asal game ke karta hai,
cursor andar clamp hota hai, layer/brush/entity bache rehte hain.

## Bug 5: bhasha badalne par daba touch button input atkaata tha

Bhasha badalne par touch button dobara bante the, par purane
button unbind nahi hote the — daba hua button hat jaata tha,
release kabhi aata nahi tha, input atka rehta tha. Ab purana
binding pehle unbind hota hai (woh dabaye button chhodta hai).

## Pin hue kinare (bug nahi mile)

- **Template/tutorial/first-visit remix/draft restore play
  mein:** sab edit mein laate hain, status HUD ki jagah edit
  status, sim/timer gaya. Draft discard play nahi todta.
  Draft banner load ke baad bhi apni jagah rehta hai — woh
  crash draft ka jaan-bujh kar diya gaya chunav hai, naam ke
  saath dikhta hai; restore/discard dono sahi game par jaate hain.
- **Timer/RAF:** ek hi RAF loop hai (boot par ek, frame ke
  andar ek), koi `setInterval` nahi. Load ke baad purana
  sim/timer discard, edit frame purana HUD nahi likhta, naya
  play score 0 aur naye game ke timer se shuru hota hai.
  Card khula ho to frame sim nahi badhaata, accumulator saaf
  rehta hai — card band karne par jhatka nahi aata.
- **Async load ke beech jeet:** project/import/template-remix
  load chalte hue play aage badhta hai; load aate hi adopt
  safai win-share/card bhi band kar deti hai, isliye beech
  mein aaya prompt naye game par nahi atkta.
- **New game cancel:** confirm/prompt cancel karne par play
  session waisa hi rehta hai jaisa save ke dauraan hua tha
  (timer asal samay se chala tha) — cancel kuch load nahi karta.

## Test

`test/play-mode-load-wave46.test.mjs` — 14 test: play ke beech
share-link, kharab link card + bina-payload hash no-op, new
game par stale safai (win-share/tutorial/share/backup/input),
template ke baad purana remix na jage, undo/redo play se
bahar + khaali history, cursor kinare chhota/bada game, edit
card load par band, listen button reset, draft restore/
discard, tutorial/template-remix/first-visit remix, timer/
HUD/RAF ek loop, touch unbind, remix save indicator, source
pin. Fix se pehle probe mein yahi vyavhaar ulta dikha tha
(hashchange listener 0, win-share/tutorial/share atke, undo
play mein, cursor column 32).
