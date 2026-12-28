# Boot Crash Guard (Wave 29 Task 206)

Wave 28 mein editor boot par TDZ crash mila tha (`const el = el(id)`,
teen jagah) — page khulta hi nahi tha, aur koi test use pakad nahi
raha tha. `test/boot-crash-guard.test.mjs` ab repo root ke har
`.html` page ko guard karta hai. Naya page judte hi wo apne aap
guard mein aa jata hai (script wale page ke liye boot marker jodna
padega, test yaad dilayega).

## Kya jaancha jata hai

1. **Script/import existence** — har page ke script `src` asal file
   ho, external script na ho, inline module ke imports exist karein,
   bare specifier na ho, aur har named/default import asal export se
   mile (har `src/*.js` ke liye bhi). JSON-LD parse ho.
2. **Parse** — har `src/*.js`, `sw.js` aur har inline classic/module
   script parse ho (vm se, `node --check` ke barabar, code chalaye
   bina).
3. **TDZ static jaanch** — `const/let x = ...x...` self-initializer
   (destructuring samet, kisi bhi scope mein) aur top-level par
   `let/const/class` ka declaration se pehle istemal. Function,
   arrow aur getter/method body ke andar wala deferred istemal legal
   hai, wo nahi pakda jata. Guard khud synthetic snippets par test
   hota hai taaki wo khaali na ho.
4. **Fake-DOM boot** — har page ka script asal mein chalta hai:
   classic inline vm context mein, module entry dynamic import se
   (browser order: classic pehle, module deferred), phir
   `DOMContentLoaded`/`load`, ek rAF frame aur fake timers flush.
   `getElementById` sirf wahi id deta hai jo page ke HTML mein asal
   mein hai, aur har script wale page par boot marker assert hota
   hai ki boot asal mein chala (id-guard ke peeche chup-chaap skip
   na ho gaya ho). Unhandled promise rejection bhi fail hai.

## Seema (sach)

- Asal browser / asal phone **UNTESTED** hai. Ye fake-DOM sim hai:
  layout, asal canvas rendering, service worker lifecycle, asal
  IndexedDB aur phone behaviour isse sabit nahi hote.
- Static TDZ jaanch jaan-bujh kar seemit hai: block-scope ke andar
  ka use-before-declaration, multi-declarator ka dusra naam aur
  object literal ke andar ka istemal static nahi pakda jata — wo
  boot execution tabhi pakadta hai jab wo code boot par asal mein
  chale. Click ke peeche chhupa crash is guard se bahar hai.
- Fake DOM mein tree nahi hai; `querySelector` descendant selector
  ka aakhri hissa match karta hai. Galat descendant nesting wala
  bug yahan nahi pakdega.
- Users 0, revenue ₹0 — ye guard koi user ya kamai sabit nahi karta.
