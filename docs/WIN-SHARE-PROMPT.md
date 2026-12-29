# Win Share Prompt — Wave 25 Task 189 (coordinator wiring note)

Game jeetne par ek baar Hindi-first prompt: **"🎉 तुम जीत गए! ये गेम
दोस्तों को भेजो?"** `[🔗 दोस्तों को भेजो] [बाद में]` — hi/en/hinglish.
Module: `src/win-share-prompt.js` (4,241 B, pure state + render helper,
strings module ke andar `triTable` pattern se; `src/strings.js` untouched).
Tests: `test/win-share-prompt.test.mjs` (11 tests). Koi prize/cash/
play-and-earn claim nahi — sirf jeet ki khushi doston ko bhejne ka sawaal.
Users 0, revenue ₹0, pilot gate 0/10, real phone UNTESTED. Prompt
Wave 25 mein hi wired ho gaya tha (`src/app.js` import + render;
Task 230 sweep mein ye line sudhri — pehle yahan galat "wired nahi
hai" likha tha). Neeche wiring kadam us samay ka record hain.

## API

- `createWinSharePrompt()` → `{ shown, dismissed, shared }` session state.
  **Boot par EK baar** banao, page-life bhar wahi rakho. Play dobara
  shuru karne par naya state banaya to prompt phir aayega (nag). Storage
  nahi hai — page reload = naya session, prompt phir aa sakta hai (design).
- `offerWinSharePrompt(state, sim, lang)` → frame loop se har frame.
  Dikhana ho to `{ lang, title, share, later, aria }` aur `state.shown`
  usi pal `true` (dobara kabhi nahi milega); warna `null`. Sirf
  `sim.won === true && sim.dead !== true` par. Jeet nahi / sim `null`
  (edit mode) / dikh chuka / dismiss ya share ho chuka → `null`.
- `dismissWinSharePrompt(state)` — "बाद में" par; session bhar band.
- `noteWinShareShared(state)` — share dabne par; session bhar band
  (native sheet cancel ho tab bhi band — dobara nag nahi).
- `winShareText(lang, gameName)` — `shareFlow()` ka `text`
  ("🎉 मैंने “नाम” जीत लिया! तुम भी खेलो", naam saaf + 80 cap).
- `renderWinSharePrompt(el, { lang, onShare, onLater }, doc)` — host mein
  `<div class="win-share-prompt" role="group" aria-label>` + title +
  do button (`data-action="win-share"` / `"win-share-later"`). Button
  pehle host chhupata hai, phir handler usi click mein synchronously —
  `shareFlow()` ka user-gesture (`navigator.share`) bana rehta hai.
  Host dikhana (`hidden = false`) caller ka kaam. Bhasha badle to dobara
  render karo, doosra prompt nahi judega.

## Wiring steps (coordinator)

1. **sw.js (zaroori, warna `test/pwa.test.js` fail):** `PRECACHE_URLS`
   mein `'./src/win-share-prompt.js'` jodo aur `CACHE_VERSION` bump karo
   (us samay `v25` → `v26`; ab wired hai, cache version aage badh chuka hai — current `sw.js` dekho).
2. **index.html:** `#status` (line ~155) ke turant baad host:
   `<div id="win-share" hidden role="status" aria-live="polite"></div>`
3. **styles.css:** `#backup-banner` wali line (line ~124) ke pattern par
   `.win-share-prompt` + `#win-share[hidden] { display: none; }` +
   button touch-target (≥44px). Dhyaan: host `hidden` attribute se
   chhupta hai, andar wale div par flex lagao to hidden rule zaroor do.
4. **src/app.js import** (share-notice import, line ~32, ke paas):
   `import { createWinSharePrompt, offerWinSharePrompt, dismissWinSharePrompt, noteWinShareShared, winShareText, renderWinSharePrompt } from './win-share-prompt.js';`
   Static import theek hai (module chhota hai; frame loop ko sync chahiye).
5. **src/app.js state + show function** (boot ke andar, `backupBanner`
   line ~156 ke aas-paas):
   ```js
   const winShare = createWinSharePrompt(); // page-session mein ek baar
   function showWinSharePrompt() {
     const host = el('win-share');
     if (!host) return;
     const root = renderWinSharePrompt(host, {
       lang,
       onShare: () => { noteWinShareShared(winShare); shareCurrentGame(); },
       onLater: () => dismissWinSharePrompt(winShare),
     }, doc);
     if (root) host.hidden = false;
   }
   ```
6. **Share flow reuse:** maujooda `#share` click handler (line ~1125)
   ka share hissa `shareCurrentGame()` function mein nikalo taaki dono
   button wahi chalaye (encode + `shareFlow` + lamba-link chetaavni +
   QR + share card + backup reminder). Ek farq: win prompt se `text`
   mein `'Mera game khelo!'` ki jagah `winShareText(lang, editor.game.name)`
   bhejo — isliye `shareCurrentGame(text)` param rakho, default purana text.
   (Jaldi wala rasta: `doc.getElementById('share')?.click()` — par text
   purana rahega aur synthetic click par bharosa hai; function wala saaf hai.)
7. **Frame loop hook:** `frame()` mein tutorial-jeet wale block
   (line ~1376, `if (session.sim.won && activeTutorialId …)`) ke paas,
   `draw()` se pehle:
   ```js
   if (offerWinSharePrompt(winShare, session.sim, lang)) showWinSharePrompt();
   ```
   Ye block pehle se `session.mode === 'play' && !cardOpen` ke andar hai,
   isliye card khula ho to prompt card band hone ke baad wale frame mein
   aayega (sim.won bana rehta hai). Tutorial level jeetne par bhi prompt
   aayega — ek hi baar, isliye theek; rokna ho to `!activeTutorialId` jodo.
8. **Bhasha badle to:** `applyLang()` mein `renderShareNotice` wali line
   (line ~765) ke paas: host dikh raha ho to `showWinSharePrompt()` dobara
   (state `shown` pehle se true hai, offer dobara nahi chahiye — seedha render).
9. **Edit mode jaane par** (modeBtn handler, line ~404, `exitToEdit`
   wali branch): `const ws = el('win-share'); if (ws) ws.hidden = true;`
   — prompt edit screen par latka na rahe. State consumed hi rehta hai.

## ⚠️ Shell size — Task 189 ke samay ka record (historical)

Us samay `test/perf-wave5.test.js`: total shell (initial + lazy) cap 920 KiB aur
headroom **≥ 20 KiB** assert hota tha (ab pin ≥ 50 KiB hai, Task 171/216;
current naap `docs/PERF-GATE.md` mein hai). Task 189 se pehle total
921,451 B (headroom 20,629 B — gate se sirf 149 B upar). Naya module
5,287 B jodne se headroom **15,342 B** reh jata hai → **perf test fail
hoga** jab tak coordinator kahin aur se **≥ 5,138 B + wiring bytes**
(app.js/index/styles/sw jod, andazan 1.5–2.5 KB) trim na kare, ya boss
conscious total-cap review na kare (test ka sandesh: "shrink karo, cap
mat badhao"). Module ko `LAZY_SHELL_MODULES` mein daalne se initial
shell bachega par total nahi — gate total par hai. Initial shell
638.1 KiB + module ≈ 643.3 KiB, 700 KiB cap ke andar hai.

## Verify (wiring ke baad)

- `node --test test/win-share-prompt.test.mjs test/pwa.test.js test/perf-wave5.test.js`
- Phone par (UNTESTED abhi): jeeto → prompt ek baar; "बाद में" → dobara
  jeetne par bhi nahi; share → native sheet/clipboard + Hindi confirm;
  reload ke baad jeetne par phir ek baar (naya session).
