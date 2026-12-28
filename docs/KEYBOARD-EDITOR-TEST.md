# Keyboard Editor Test — sach note (Wave 24, Task 181)

Gate: pilot-serving only. Users 0, revenue ₹0. Koi fake claim nahi.
Real phone par keyboard editor **UNTESTED** hai.

## Kya test hua

`test/keyboard-editor-full.test.mjs` — 28 naye tests, sab pass
(`node --test test/keyboard-editor-full.test.mjs`). Purane
`test/editor-keys.test.js` (Task 49) ke saath milakar 44/44 pass.
Ye `src/editor-keys.js` ki pure logic hai — DOM nahi, asal keyboard nahi.

- Har key/action: arrows + WASD (chhota/bada/code-only), Home/End,
  Enter/Space/Spacebar paint, E erase, F fill, Shift+Enter/Shift+Space
  place, Shift+E remove, 1–3 layer (key/Digit code/Shift+digit),
  `[ ]` brush cycle, `{ }` entity cycle (13 choices, aage-peeche pura
  chakkar), `?`/Shift+/ help.
- Cursor bounds: chaaron kinare/kone, 1×1 grid, 256×256 clamp, lambi
  chaal deewar par rukti hai (wrap nahi), 500 mili-juli keys ki
  invariant walk — cursor kabhi grid se bahar nahi.
- Modifier: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z aur Ctrl/Cmd+Y redo
  (caps/code-only roop bhi); baaki Ctrl/Alt combo browser ke rehte
  hain (`preventDefault: false`).
- Text-input hijack guard (Wave 23 fix ka editor hissa): INPUT /
  TEXTAREA / SELECT / contenteditable mein koi editor key nahi
  chhinti (dabbe ka apna Ctrl+Z bhi salamat), IME composition
  (`isComposing`/`Process`) inert, focused button/summary/link par
  Space/Enter activation salamat. Canvas/body par editor normal.
- Edge cases: garbage/float/NaN state aur key input crash nahi karte,
  stale cursor re-clamp hota hai, input state mutate nahi hota
  (frozen state par bhi), unknown keys inert, har announcement
  trilingual (hi/en/hinglish) `ariaLive: 'polite'`.
- Integration: intents asal editor core (`src/editor.js`) par lagaye —
  paint row, flyer/guardian variant place, undo/redo chain.

## Mile bug (fix isi task mein, `src/editor-keys.js`)

1. **Text-input hijack**: `handleEditorKey` event ka `target` /
   `isComposing` dekhta hi nahi tha — caller kahin se bhi event bheje
   to text dabbe ki typing editor key ban jaati. (App mein listener
   canvas par hai, isliye wahan ye raasta band tha; ab module khud
   guard karta hai.) Fix: form-control/composition par
   `{type:'none', reason:'form-control'|'composing'}`,
   `preventDefault: false`.
2. **Flyer/Guardian variant girta tha**: `ENTITY_CHOICES` palette ke
   `props.variant` ko chhod deta tha, to "उड़ने वाला" chun kar rakhne
   par bhi saada `enemy` banta tha — announcement Flyer bolta tha.
   Fix: choice mein `props`, `placeEntity` intent mein `entityProps`.

## Coordinator ke liye wiring gap (is task mein chhua nahi)

- `src/app.js` abhi `placeEntity(editor, it.entityType, it.x, it.y)`
  bulata hai — `it.entityProps` aage dena baaki hai, tabhi Flyer/
  Guardian asal app mein variant ke saath banega (test mein intent
  sahi hai, app wiring pending).
- `src/app.js` mein `status.textContent = r.announcement` hai, par
  announcement ek object hai `{hi, en, hinglish, ariaLive}` — screen
  par `[object Object]` aayega. `r.announcement[lang]` hona chahiye.

## UNTESTED (sach)

- Asal physical keyboard, koi bhi browser, koi screen-reader
  (NVDA/JAWS/VoiceOver/TalkBack) — aria-live announcement asal mein
  sunai deta hai ya nahi, ye kisi ne nahi suna.
- Real phone (on-screen keyboard, Bluetooth keyboard) — UNTESTED.
- Doosre keyboard layouts (AZERTY, Hindi/InScript) par `code`
  fallback ka asal vyavhaar; dead-key/IME ke asal browser event.
- Key repeat (Enter dabaye rakhna), focus order, canvas focus dikhta
  hai ya nahi — ye sab DOM/app ki baat hai, is pure-logic test ke
  bahar hai.
