# Accessibility Audit — Wave 23 Task 180

Kheluma: make 2D games in your browser. Ye Wave 23 ka dobara
accessibility audit hai: `index.html` + `src/` ke interactive hisse +
`styles.css` ke asal rang naap kar. Jo theek tha use chhua nahi; jo
asal dikkat mili, chhota surakshit fix laga.

## Purana kaam (duplicate nahi kiya)

- Wave 2 Task 38: aria labels, `prefers-reduced-motion`, colour-blind
  safe (Okabe-Ito) palette — `test/a11y.test.js`.
- Wave 15 Task 139: screen-reader labels audit — Hindi-first labels,
  `aria-pressed` sync, QR/rules/exporter labels — `test/a11y.test.js`.
- Wave 3 Task 49: keyboard-only editor (`src/editor-keys.js`) cursor,
  trilingual aria-live announcements, `?` help.
- Wave 5/6/8: 48px touch targets, sticky touch controls, collapsed
  `<details>` help/feedback.

## Kya jaancha

| Hissa | Naap / jaanch | Natija |
|---|---|---|
| `lang` | `<html lang="hi">`, bhasha badalne par `documentElement.lang` (`en` / `hi-Latn`) | Theek; English hisso par `lang="en"` joda (neeche) |
| Heading order | h1 ×1, phir h2… koi level skip nahi (help ke h3 generated) | Theek |
| Alt text | Ek hi `<img>` (share card), alt Hindi; runtime par `shareCardAlt` bhasha ke hisaab se | Theek |
| Aria labels | Har button/select/input par aria-label; canvas `role="img"` + describedby; live regions status/card | Theek (Task 38/139) |
| Focus order | DOM kram: landing → templates → toolbar → palette → help → canvas → touch → file → rules → feedback; koi positive `tabindex` nahi | Kram theek, par canvas tak ~40 tab — skip link joda |
| Visible focus | `:focus-visible` 3px `#1c6b3c` (page par 6.18:1, safed par 6.53:1); `outline: none` kahin nahi | Theek; exported player ke fallback CSS mein gayab tha — joda |
| Keyboard editor | Canvas focus + arrows/WASD/Enter/E/F/1-3/`[ ]`/`{ }`/`?`, announcement status live region mein | Chalta hai, par cursor dikhta nahi tha — fix |
| Game keys vs form | `attachKeyboard` window par bina target dekhe Space/A/D/W/arrows `preventDefault` karta tha | **Toota tha** — fix (neeche) |
| Dialog/card focus | `showCard()` focus nahi le jaata tha, Escape nahi, band par focus kho jaata tha | **Kami thi** — fix |
| Rang contrast | Asal CSS hex se WCAG hisaab (neeche table) | Text sab AA pass; border 3:1 se kam tha — fix |
| Touch target | Button/select/summary/radio-label 48px, touch-btn 64px | Theek; range slider default chhota tha — fix |

### Contrast naap (asal `styles.css` hex, WCAG 2.x luminance)

Text (AA ≥ 4.5:1 chahiye) — sab pass:

| Jodi | Ratio |
|---|---|
| Body `#2b2118` on `#fff8ec` | 14.92:1 |
| Chuna button `#2b2118` on `#ffd97a` | 11.59:1 |
| Primary safed on `#207a44` | 5.35:1 |
| Touch button `#2b2118` on `#ffe9b8` | 13.20:1 |
| Landing `#2b2118` on `#eef8f0` | 14.49:1 |
| Card `#2b2118` on `#fff3d6` | 14.28:1 |
| Tutorial-done `#1c6b3c` on `#eef7ee` | 5.96:1 |
| Save-error `#b3261e` on `#fff8ec` | 6.19:1 |
| Board line (opacity .8 mila kar) | 7.96:1 |

Non-text (WCAG 1.4.11 ≥ 3:1 chahiye):

| Jodi | Pehle | Ab |
|---|---|---|
| Button/select/input border on page `#fff8ec` | `#c98f2e` = 2.67:1 ✗ | `#b57f24` = 3.30:1 ✓ |
| Wahi border safed par | 2.82:1 ✗ | 3.48:1 ✓ |
| Wahi border card `#fff3d6` par | 2.56:1 ✗ | 3.16:1 ✓ |
| Focus outline `#1c6b3c` page/safed par | 6.18 / 6.53:1 ✓ | waisa hi |

Note: `.group` ki halki separator line (`#e5d5b8`, 1.37:1) sajawati
hai, koi jaankari usi par nahi tikti — chhua nahi. Disabled button
(opacity .45, ~2.75:1) WCAG mein contrast se chhoot par hai; haal
`disabled` + aria se bhi pata chalta hai — chhua nahi. Canvas ke
andar ke game rang (tile/entity) text nahi hain; cb-safe class
canvas rang nahi badalti (Task 38 se hi likha hai) — is audit mein
canvas rang nahi naape.

## Kya fix kiya (Wave 23 Task 180)

1. **`src/input.js` — game keys form ko hijack nahi karti.**
   Pehle text dabbe (feedback, rule text) mein `a`/`d`/`w`/space type
   hi nahi hota tha, select/range/radio par arrow kaam nahi karta
   tha, aur focused button Space se dabta nahi tha — kyunki global
   handler bina target dekhe `preventDefault` karta tha. Ab
   `isFormControlKeyEvent()`: input/select/textarea/contenteditable
   par saari game keys chhodi jaati hain; button/summary/link par
   sirf Space (native activation), arrows game ke rehte hain taaki
   play mode mein button focus par bhi khel chale. Keyup par state
   hamesha saaf hota hai, focus badalne par key atkti nahi. Exported
   player bhi yahi module use karta hai, wahan bhi fix lagta hai.
2. **`styles.css` + `src/exporter.js` — border rang `#c98f2e` →
   `#b57f24`** (upar table). Exported fallback CSS mein bhi wahi.
3. **`index.html` + `styles.css` — skip link** "गेम पर सीधे जाओ /
   Skip to the game", pehla focusable, focus par dikhta hai, seedha
   `#game` canvas par. English descriptor/footer par `lang="en"`
   (Hinglish hisse par `lang="hi-Latn"`) taaki screen reader sahi
   uchchaaran kare.
4. **`src/app.js` — dialog focus.** Card/dialog khulte hi focus uske
   band/aage button par, Escape se band, band hone par focus wapas
   wahi jahan se khula tha (canvas/button). Tour ke agle kadam par
   focus card ke andar hi rehta hai. Palette chhupte waqt focus uske
   andar ho to canvas par le jaate hain (aria-hidden ke andar focus
   nahi rehta).
5. **`src/app.js` — keyboard cursor dikhai deta hai.** Pehle cursor
   sirf status announcement mein tha; dekhne wale keyboard user ko
   pata nahi chalta tha cursor kis tile par hai. Ab edit mode mein
   gehre hare + safed dohari kinari wala dabba banta hai (zoom/camera
   ke hisaab se), pointer dabate hi chhup jaata hai.
6. **`styles.css` — range slider 48px** (`input[type="range"]`
   min-height/min-width 48px, `accent-color` theme ke hisaab se).
7. **`src/exporter.js` — exported player mein `:focus-visible`
   hamesha**, chahe coordinator `styles.css` de ya fallback CSS lage.

Tests: `test/accessibility-audit.test.mjs` — asal CSS hex se contrast
budget (text ≥ 4.5:1, border/focus ≥ 3:1), lang/heading/alt/tabindex,
skip link, touch-target ≥ 48px, input-guard ke functional test
(fake event target ke saath), dialog/cursor/palette contracts.

## UNTESTED (sach)

- **Asal screen reader par UNTESTED hai** — TalkBack (Android),
  VoiceOver (iOS), NVDA/JAWS (desktop) kisi par ye audit nahi chala.
  Aria/live-region/focus vyavhaar markup aur code padh kar jaancha
  gaya hai, sun kar nahi. Canvas `role="img"` + `tabindex="0"` ka
  sanyog (interactive canvas par img role) asal SR par kaisa bolta
  hai, ye bina device test ke nahi badla gaya — jaanboojh kar chhua
  nahi.
- **Asal phone par UNTESTED hai** — skip link ka anchor-focus,
  dialog focus, cursor dabba, range slider ka 48px target, ye sab
  kisi asal phone/browser mein nahi dekha gaya. Kuch browser anchor
  par sirf scroll karte hain, focus nahi le jaate; skip link tab bhi
  scroll se canvas tak le jaayega, par ye naapa nahi gaya.
- Canvas ke andar ke game rangon ka contrast (tile/entity/HUD text
  canvas par) is audit mein nahi naapa gaya.
- Inline link (pilot/footer/help ke beech wale) 48px se chhote hain;
  WCAG 2.5.8 mein vaakya ke beech ke link chhoot par hain, isliye
  nahi badle — par ungli se dabana mushkil ho sakta hai, ye asal
  phone par hi pata chalega.
- `prompt()`/`confirm()` (naam badlo, signboard text, naya game)
  browser ke native dialog hain — aam taur par keyboard/SR ke liye
  theek, par is project mein unka vyavhaar naapa nahi gaya.
