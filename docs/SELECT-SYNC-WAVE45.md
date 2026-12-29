# Select Sync Aur Kinare — Wave 45 (Task 287)

> **Wave 47 sweep note:** neeche wala adoptGame play-mode fix aage badha — share-link hashchange, load ke baad atke stale hisse (win-share prompt, tutorial panel, share card/QR, backup banner, shared remix, input/rule engine/card) aur undo/redo play-mode kinare Wave 46 Task 292 mein fix hue (`docs/PLAY-MODE-LOAD-WAVE46.md`). Ye doc us samay ka record hai. Real phone/screen-reader ab bhi UNTESTED hai.

Wave 43 (`docs/ARIA-SELECT-WAVE43.md`, Task 277) ne
adoptGame/undo/redo par theme/music/size sync, projects
refresh, current-size option aur rule-param choice bandhi
thi; Wave 44 (Task 282) ne projects select ka asal current,
async race, rule-param entity picker, when/then default aur
theme/music/size fail-resync bandha tha. Is task mein bache
kinare jaanche: bhasha badalna, template/remix load, draft
restore, keyboard se select badalna, disabled select, aur
value jo options mein nahi. Do asal bug mile, dono pehle
fail test se saabit karke fix hue; baaki kinare pin test
bann gaye.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan fake-DOM
boot, source-pin aur asal generated HTML se vyavhaar bandha
hai. Keyboard arrow asal browser mein `change` bhejta hai,
yeh maanak vyavhaar maana gaya hai, asal browser mein
UNTESTED hai. Pilot gate 0/10, users 0, revenue ₹0.

## Bug 1: play mode mein project/import load screen nahi badalta tha

Template, template-remix, tutorial, new game, remix,
first-visit remix aur draft restore — har adopt raasta play
mode se bahar laata tha. Sirf do raaste nahi laate the:
projects select se game load karna aur JSON import karna.
Play karte hue projects select se doosra game chuno to
editor naya game le leta tha, theme/music/size/projects
select naye game ke ho jaate the, par session purana game
khelta rehta tha — select kuch aur bolta tha, screen kuch
aur dikhati thi. Import par bhi wahi.

Fix kendriya hai: `adoptGame()` ab khud play mode se bahar
laata hai (`exitToEdit` + khula card band), isliye aage
koi naya adopt raasta bane to woh bhi apne aap sahi rahega.
Share-link landing par adopt ke baad `enterPlayMode()`
chalta hai, woh raasta waisa hi hai. Baaki raaston ke apne
exit-check ab redundant hain par haani-rahit hain; mode
button ka label har raaste par `draw()` se sach banta hai.

## Bug 2: options mein na hone wali value par select blank ho jaata tha

`applyLang()` rule-when/then ki chuni value option dobara
banakar wapas lagata tha, bina jaanche ki woh value options
mein hai bhi ya nahi. Value bogus ho (ya aage koi event/
action hat jaaye aur purani value atki ho) to asal browser
mein select blank ho jaata hai (`selectedIndex` -1) aur
rule-param form khaali event par banta tha. `fb-return` ki
bogus value bhi waisi hi atki rehti thi. Theme/music/size/
projects/lang pehle se guard the; yahi teen bache the.

Fix: bhasha badalne par rule-when/then ki value jaanchi
jaati hai — options mein na ho to pehli sahi value
(`coinCollected` / `openDoor`) lagti hai; sahi choice
bachi rehti hai. `fb-return` ki bogus value khaali
("चुनो") par lautti hai, `haan`/`na` bache rehte hain.

## Pin hue kinare (bug nahi mile)

- **Bhasha badalna:** stored ya chuni bogus lang Hindi par
  lautti hai, lang select aur html `lang` sach bolte hain.
  `fb-return` ke option text bhasha se badalte hain, chuni
  value nahi mit ti. Bogus theme/music/projects value bina
  change event ke bhi bhasha badalne par asal setting/
  current par laut aati hai.
- **Template/remix load:** template-remix button, tutorial
  button aur first-visit remix — teeno par theme/music
  select naye game ke, projects select purani id nahi
  bolta, autosave ki nayi id chuni dikhti hai. Chalti hui
  project load ke beech template load ho jaaye to purani
  load baad mein aakar template ko nahi kuchalti.
- **Draft restore:** crash draft ka banner bhasha badalne
  par nayi bhasha mein phir banta hai; restore par theme/
  music/size draft ke hote hain (music gayab ho to `none`
  sach, non-standard size current-size option mein), aur
  draft ki project id store mein na ho tab bhi autosave use
  list mein laakar chuni dikhata hai; bina id wala draft
  nayi id leta hai. Discard par select asal game ke hi
  rehte hain. Play mode mein restore play se bahar laata
  hai.
- **Keyboard se select badalna:** game-keys handler select
  par arrow/space/letter keys ko nahi rokta
  (`isFormControlKeyEvent`), isliye keyboard se select
  badalna browser ke paas rehta hai; arrow se aaya `change`
  wahi sync raasta leta hai jo mouse ka hai. Focus badal
  jaane par bhi game key atki nahi rehti.
- **Disabled select:** koi select ya option disabled nahi
  hai (index.html aur generated option dono jaanche), aur
  app kisi select ko disabled karta bhi nahi. Agar koi
  select disabled ho bhi jaaye to sync uski value phir bhi
  asal game ki likhta hai — disabled select jhooth nahi
  bolta.

## Test

`test/select-sync-wave45.test.mjs` — 14 test: play-mode
project load aur import (bug 1), bogus rule/fb value
(bug 2), bogus lang, fb-return text/value, draft
restore/discard/play-restore, template-remix/tutorial/
first-visit remix load, chalti load ke beech template,
keyboard guard + change sync, disabled inventory + sync,
bogus theme/music/projects, adoptGame source-pin. Fix se
pehle bug wale 4 test fail the (play load, play import,
bogus value, source-pin); baaki pin pehle se pass the.
