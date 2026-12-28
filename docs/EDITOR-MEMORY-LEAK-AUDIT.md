# Editor Memory-Leak Audit — Wave 32 Task 224

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot gate
**0/10** hai, aur **real phone par ye sab UNTESTED hai**. Ye audit code
padhkar + Node test (`test/editor-memory-leak.test.mjs`, fake-DOM /
fake-timer sim) se naapkar kiya gaya hai — asli browser heap, asli
phone ki memory, lambe asal session par kuch prove nahi hua. Neeche ke
number wahi hain jo probe/test mein asal mein naape gaye.

Jaanche gaye sthan: event listeners baar-baar judna, undo history cap,
autosave timers/intervals, canvas/RAF loop band na hona, object URL
revoke, bade map par baar-baar paint se array growth, entities/rules
growth.

Test result: **10 test, 10 pass** (`node --test
test/editor-memory-leak.test.mjs`). Poora suite bhi chalaya gaya:
**1721 test, 1721 pass, 0 fail** (audit ke samay ki ginti).

## Asal bug mile aur FIX hue (2)

### A. placeEntity par cap nahi tha — entities bina ruke badhti thi

Schema ka `MAX_ENTITIES = 2000` sirf `validateGame` mein tha; editor
ka `placeEntity` bina ruke entity jodta tha. Probe (fix se pehle):
5000 baar coin place = **5000 placed, kul 5002 entities**, game
`TOO_MANY_ENTITIES` se invalid — matlab draft/autosave ka validate
fail, kaam save hi nahi hota, aur array session bhar badhti rehti
(place mein ~2.9 second bhi lage, id scan O(n) har baar).

Fix: `MAX_ENTITIES` schema se export hua, `placeEntity` wahi cap
maanta hai. Cap par place `null` deta hai; naya start purane start ki
jagah phir bhi aa sakta hai (net count wahi rehta hai, jaanch
post-removal list par hai). App mein cap par Hindi status dikhta hai
("बहुत ज़्यादा चीज़ें रखी हैं — कुछ चीज़ें हटाओ।", pointer + keyboard
dono raaste). Fix ke baad wahi probe: **1998 placed, kul 2000
entities, `validateGame` ok**, 5000 koshish mein ~1.5 second (cap tak
ka O(n) id scan ab bhi hai, par seema bandh gayi).

### B. rule-add par cap nahi tha — rules bina ruke badhte the

`MAX_RULES = 100` bhi sirf schema/rules validate mein tha; app ka
rule-add handler bina jaanche rule jodta tha. Wahi haal: 100 ke baad
game invalid, autosave/draft fail, array badhti rehti.

Fix: handler cap par rukta hai aur Hindi status deta hai ("बहुत
ज़्यादा नियम हैं — कुछ नियम हटाओ।"). Test: boot sim mein **150 click =
theek 100 rules** (shuru mein demo ka 1 rule tha).

## Bounded mile (naapkar prove)

### Undo history — cap 1000, kul kabhi cap se upar nahi
- Bade map (48×16) par **5000 paint**: undo stack theek **1000**,
  teeno layer array **768-768** cells par sthir. Stack ka JSON
  (shared `game` reference chhodkar) **51,891 bytes**.
- Undo-all **1000** baar: redo stack 1000, undo+redo kul har kadam
  ≤1000. Redo-all ke baad undo phir 1000.
- Interleaved **1000 paint+undo cycle**: kul ≤1000, phulta nahi.
- **2000 baar poori-layer flood fill**: stack 1000, sabse upar wali
  entry mein sirf **1 run** (run-length encoding kaam kar raha hai).
- **2000 baar musicVolume setting** (slider drag jaisa): stack 1000.
- Sabse bhaari entry resize ki hai (poori layers copy). Alternating
  bada/chhota **1000 resize** worst-case mein stack 1000 entries aur
  retained layer cells **1,512,000** naape gaye (bound
  1000×3×768 = 2,304,000). Bounded hai, par halka nahi — asal user
  1000 baar size nahi badalta, aur per-action undo semantics maujooda
  teston mein pin hai, isliye coalesce karke behaviour nahi badla.
  Ye jaana-boojha trade-off hai, chhupa leak nahi.

### Event listeners — baar-baar judte nahi
- Share par `wireShareQrZoom` har baar bulaaya jaata hai: **100 baar
  wire = kul 5 listener** (WeakSet guard).
- Touch buttons **1000 bind/unbind cycle**: bandhe hue 12 listener
  (3 button × 4 event), unbind ke baad **0**.
- Keyboard **1000 attach/detach cycle**: 2 → **0**.
- Boot sim mein **1000 paint cycle** (pointerdown+move+up) ke baad
  persistent elementon par listener kul **pehle ke barabar** (test
  equality assert karta hai), editor history cap ke andar.
- Code padhkar (fake-DOM se prove nahi): `applyLang` touch buttons
  `innerHTML` badalkar dobara bind karta hai — purane node detach
  hokar GC ke liye chhoot-te hain; template/card/banner render bhi
  `innerHTML = ''` ke baad naye node banate hain. Asli browser GC
  **UNTESTED** hai.

### Timers/intervals — har ek single, band par saaf
Fake-timer registry se naapa gaya:
- Autosaver: **1000 schedule = 1 live timer**; flush/cancel ke baad 0.
- Save-indicator: **1000 saving() = 1 timer**; saved/cancel ke baad 0.
- Draft-recovery heartbeat: **100 begin() = 1 interval** (bfcache
  resume jaisa); saaf exit/stop ke baad 0.
- Tab-conflict: **100 start() = 1 interval + 1 storage listener**;
  100 stop/start cycle ke baad bhi wahi; stop ke baad **0 + 0**.
  Peers map par cap + stale prune code mein hai (padhkar jaancha).
- Music: **50 startMusic = 1 timer**; stopMusic ke baad 0. Har start
  par loop ke 20 oscillator bante hain (12 melody + 8 bass, code se
  gine) aur har ek par `stop()` schedule hota hai; `onended`
  disconnect nahi hai — asli browser mein ended node kab GC hota hai,
  ye **UNTESTED** hai.

### Canvas / RAF loop — ek hi loop, dohra nahi hota
Boot sim mein RAF queue naapi gayi: boot par **1 frame pending**,
edit mode mein **1000 frame** aur play mode mein **120 frame** chalane
par har baar theek 1 agla frame pending raha; 1000 paint cycle ke
baad bhi 1. Loop page ki umar bhar chalta hai (cancel nahi hai) aur
edit mode mein bhi har frame jaagta hai, bas draw nahi karta — ye
memory leak nahi, halki CPU/battery laagat hai; behaviour badalne ka
risk lekar is audit mein chheda nahi gaya.

### Object URL — create ke saath revoke
Poore `src/` ka scan test mein pin hai: **createObjectURL 2,
revokeObjectURL 2** (app.js mein JSON export aur HTML export, dono
click ke turant baad revoke). Baaki download data-URL se hote hain,
object URL banta hi nahi.

### Baaki jaanch (code padhkar)
- Pointer map: up/cancel/blur par saaf hota hai; atka pointer agli
  tap ko pinch nahi banata (purane taskon mein pin hai).
- Renderer ka non-empty-tile cache `WeakMap` hai — layer array jaane
  par entry bhi jaati hai.
- Export runtime cache (`runtimeCache`) ek hi copy rakhta hai, pehle
  HTML export ke baad rehta hai — bounded, jaana-boojha.
- Sim events har step par nayi array se badalte hain, badhte nahi.

## Bache hue risk / UNTESTED

- **Real phone UNTESTED**: asli browser heap, GC timing, WebAudio
  node saafai, lambe asal session (ghanton) ki memory — kuch naapa
  nahi gaya. Fake-DOM sim sirf count/cap prove karta hai.
- `boot()` ek hi page par do baar bulaaya jaaye to listener/RAF/
  interval dohre ho jaayenge. Asal page mein module ek baar load
  hokar boot ek baar chalta hai, isliye ye raasta asal istemaal mein
  band hai; guard nahi lagaya gaya (test harness dobara boot karte
  hain, behaviour badalne ka risk tha).
- Cap tak entity place karna ab bhi O(n²) kul kaam hai (har place par
  id scan): 2000 tak pahunchne mein probe mein ~1.5 second lage.
  Seema bandh hai, raftaar ka kaam alag task hai.
- Resize-history ka worst-case retained size (1,512,000 cells) upar
  likha hai — bounded hai, par kamzor phone par bhaari pad sakta hai;
  asal phone par naapa nahi gaya.

## Files badli

- `src/schema.js` — `MAX_ENTITIES` export (value wahi 2000).
- `src/editor.js` — `placeEntity` cap.
- `src/app.js` — rule-add cap, entity cap par Hindi status
  (pointer + keyboard).
- `test/editor-memory-leak.test.mjs` — naya, 10 test.
- `docs/EDITOR-MEMORY-LEAK-AUDIT.md` — ye file.

Board/README/LEDGER/CHANGELOG number nahi badle gaye, push nahi kiya
gaya.
