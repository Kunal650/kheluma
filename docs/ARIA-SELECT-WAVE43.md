# Aria Select Jaanch — Wave 43 (Task 277)

> **Wave 45 sweep note:** neeche wale chaar select fix ke baad aur stale-select kinare mile — projects select jhooth, rule-param picker stale, when/then keep, import reset, fail-resync — Wave 44 Task 282 mein fix hue (`test/select-sync-task282.test.mjs`). Ye doc us samay ka record hai. Real phone/screen-reader ab bhi UNTESTED hai.

Wave 41 (`docs/LANG-ARIA-WAVE41.md`) ne aam aria-label aur
Wave 42 (`docs/LANG-ARIA-WAVE42.md`) ne bhasha-select ke
option jaanche the. Is task mein har select ek saath bandha
hai: `index.html` ke 8 static select (`lang`, `theme-select`,
`music-select`, `level-size`, `projects`, `rule-when`,
`rule-then`, `fb-return`) aur rule-param form ke dynamic
select (sound/entity). Har select ka aria-label bhasha
badalne par update hota hai, option label usi bhasha mein
dobara bante hain, Hinglish mein html `lang="hi-Latn"` rehta
hai aur aria/option Roman hote hain. Chaar stale-select asal
bug mile, sab fix hue.

**Sach:** real phone aur real screen-reader (TalkBack /
VoiceOver / NVDA) par **UNTESTED** hai — yahan source-pin,
fake-DOM aur asal generated HTML se vyavhaar bandha hai.
`<option lang>` ko har screen-reader maanta hai ya nahi, ye
bhi UNTESTED hai. Pilot gate 0/10, users 0, revenue ₹0.

## Jaanch ka naksha

- Har static select par static bilingual aria-label hai
  (JS band ho to bhi dono script, `lang="hi"` ke neeche
  ek-tarfa jhooth nahi) aur koi `lang` override nahi — html
  lang hi uski awaaz hai.
- Har select `src/apply-lang.js` mein aria binding se bandha
  hai (`language`, `themeLabel`, `musicLabel`,
  `levelSizeLabel`, `myProjects`, `jab`, `toh`, `fbReturn`);
  select par text binding nahi hai (woh option mita deta).
  Fake-DOM par hi → en → hinglish → hi chakkar mein har
  select ka aria har kadam par usi bhasha ka mila, stale
  kabhi nahi atka.
- Option label: theme/music/size/rule-event/rule-action ki
  tri table (27 entry) script-sahi hai — Hindi Devanagari,
  English/Hinglish Roman. Rebuild par chuni value bachi
  rehti hai (lang, rule-when/then, theme, music, size).
  `fb-return` ke option text binding se badalte hain, value
  wahi rehti hai.
- Rule-param select par aria-label ki jagah juda hua
  `<label for>` hai; sound/any/choose option UI bhasha mein,
  entity-id option pehchan hai (anuvaad nahi). Mit gaya
  entity current ho to stale option selected ban kar dikhta
  hai, chup-chaap gayab nahi hota.

## Bug 1: game badalne par select purane game ke rehte the

`adoptGame()` (import, project load, template, new game,
remix, share-link) theme/music/volume/size select sync hi
nahi karta tha — naya game khulta, par select purane game
ka theme/size bolta rehta, jab tak bhasha na badlo. Fix:
`adoptGame()` ab `syncWave9Controls()` bulata hai. Wahi
stale undo/redo par bhi tha (resize undo karne par size
select naya size bolta rehta) — button aur keyboard dono
raaston par sync jud gaya.

## Bug 2: projects refresh chuna game mita deta tha

`refreshProjects()` option dobara banata tha aur chuni hui
value pehle placeholder ("मेरे गेम") par gir jaati thi —
bhasha badalne par bhi, har autosave ke baad bhi. Screen-
reader ko lagta koi game chuna hi nahi. Fix: refresh se
pehle value yaad rakho, list mein ho to wapas lagao.

## Bug 3: non-standard size par select pehla size jhooth bolta tha

Import wala game kisi bhi size ka ho sakta hai (schema
sirf min/max bandhta hai), par `level-size` select mein
sirf teen standard size hain. Size match na ho to select
pehla option (छोटा 20×12) selected dikhata tha — asal size
kuch aur, ghoshna kuch aur. Fix: match na ho to pehle
"अभी वाला आकार / Current size / Abhi wala size (W×H)"
option selected banta hai (naya `levelSizeCurrent` string,
teeno bhasha script-sahi); standard size par extra option
nahi banta.

## Bug 4: bhasha badalne par rule-param choice reset hoti thi

`applyLang()` rule-when/then ki value to bacha leta tha,
par `renderRuleParams()` param form default value se
dobara banata tha — chuna sound/entity, likha count/text,
sab bhasha badalte hi reset. Fix: `renderRuleParams(true)`
sirf bhasha-badalne wale raaste par maujooda param value
`collectRuleParams` se utha kar default ke upar lagata hai.
Naya game ya naya when/then chunna ab bhi default leta hai.

## Test

`test/aria-select-wave43.test.mjs` — 9 test: select
inventory, aria binding + tri script, fake-DOM bhasha
chakkar (stale na atke), option tri table + rebuild pin,
chaaro bug ke source-pin, rule-param select ka asal HTML
(label juda, script, stale current selected).
