# Jam Demo — theme-agnostic practice game (Kheluma)

> **Status: sirf taiyaari / practice.** Ye demo koi **jam entry nahi**
> hai, aur is file se kuch submit, register ya post karna authorised
> nahi hota. Kheluma abhi early prototype hai: **0 users, revenue
> ₹0** — ye demo usi sach ke saath hai, koi claim nahi.
> Jam ke poore rules, team/film shartein aur permission gates ke
> liye pehle `docs/GAME-JAM-JAN-2027-CHECKLIST.md` padho.

## Ye demo kya hai

`tools/jam-demo.mjs` (app shell mein nahi, jam taiyaari data) mein ek chhota, original, theme-agnostic game hai:
**"जैम डेमो: छोटी यात्रा (थीम बाकी)"** — teen act, ek level.

1. **Shuruaat** (`sign-act1`): daudna, koodna, sikke — ek halka
   step, ek hazard, checkpoint.
2. **Rukawat** (`sign-act2`): chhaanv ke neeche chaabi, beech mein
   pahredaar (patrol enemy), phir chaabi se khulne wala darwaza
   (poori unchaai ki deewaar, sirf darwaza khulta hai).
3. **Manzil** (`sign-act3`): checkpoint, aakhri hazard, bonus sikkon
   wala chalta platform (neeche ka raasta hamesha khula), phir goal.

Signboards par `[थीम: …]` / `[Theme: …]` placeholder saaf dikhta
hai, music `none` hai, HUD/end text generic hai — jaan-boojh kar,
taaki koi bhi theme is par dhaala ja sake. Jaanch ki haalat
(`test/jam-demo.test.js` mein band hai): schema valid, validator
PASS (koi error/warning nahi, kuch unreachable nahi), scripted
novice bot bina jaan gawaaye poora karta hai (chaabi + darwaza
samet), share link aur single-file HTML export dono round-trip
hote hain. Ye sab local test evidence hai — kisi asal khiladi ne
abhi ye demo nahi khela (0 users), isliye "mazedaar hai" jaisa
koi daava yahan nahi hai.

## Theme aane par adapt kaise karein

Jam theme kickoff par **theme reveal** ke samay milta hai (BYOG:
8 Jan 2027, 6 PM IST — checklist §1 mein verify kiya gaya). Usse
pehle jam-specific content banana BYOG rules mein mana hai, isliye
ye demo pehle se bana hua **abhyas** hai, entry nahi. Theme milne
ke baad, aur sirf tab jab neeche wali shartein poori hon,
`adaptJamDemo()` ek copy par theme laga deta hai (demo khud kabhi
nahi badalta):

```js
import { adaptJamDemo } from "../tools/jam-demo.mjs";

const game = adaptJamDemo({
  name: "Theme ke hisaab se naam",
  theme: "pahad",          // gali / haveli / mela / pahad
  music: "pahad-dhun",     // none / gali-dhun / mela-dhun / pahad-dhun
  signTexts: {
    "sign-act1": { hi: "Kahani ki shuruaat…", en: "The story opens…" },
    "sign-act2": { hi: "Rukawat ye hai…", en: "The obstacle is…" },
    "sign-act3": { hi: "Kahani ka ant…", en: "The ending…" },
  },
  hud: { scoreLabel: "Taare" },       // sikke kis naam se dikhein
  endText: { win: "Jeet gaye!", lose: "Phir koshish karo." },
});
```

Saare slots `JAM_DEMO.adaptationSlots` mein listed hain. Galat
theme/music id ignore ho jaata hai, lamba text schema seema par
kat jaata hai, aur layout/entities/rules nahi badalte — isliye
adapted copy ka validator PASS test mein saabit hai, assume nahi
kiya gaya. Seema bhi saaf hai: sikke, pahredaar aur hazard ki
tasveer nahi badalti, sirf unka matlab kahani se badalta hai;
theme ko aur gehra karna ho to editor mein tiles/entities jam ke
dauraan badlo, phir validator + bot dobara chalao.

## Jam mein istemaal — pehle ye shartein

1. **Organizer se eligibility confirm karo** (checklist §4):
   Kheluma pehle se bana maker tool hai, aur ye demo bhi pehle se
   bana hai. Jam ke dauraan isse banana / isey adapt karna allowed
   hai ya nahi, aur kitna hissa jam ke andar banana zaroori hai —
   ye organizer tay karega. Jawab "nahi" ho to demo sirf practice
   rahega aur entry (agar bane) jam ke andar shuru se banegi.
2. **Team + film (BYOG):** solo entry nahi hai (2–7 log), aur game
   ke saath usi world ki 60s–5min standalone animated short bhi
   chahiye. Sirf ye demo qualify nahi karega.
3. **Keyboard/mouse:** BYOG game browser mein sirf keyboard/mouse
   se chalna chahiye. Export karke asal mein test karo, assume mat
   karo (checklist §10 ki khuli list).
4. **AI disclosure:** jahan AI use hua (code, art, audio, writing),
   form par bhi aur in-game credits mein bhi — imaandaari se,
   chhupana kabhi nahi.
5. **Permission bina post nahi:** kisi jam channel/server mein
   Kheluma ka post sirf mod/organizer permission ke baad, unki
   sharton par. Ye demo local repo mein hi hai; kahin submit ya
   post nahi kiya gaya hai.

---

*Licence: ye note CC BY 4.0 (docs); demo code MIT, original content.
Numbers wahi jo sach hain: 0 users, revenue ₹0, koi prize/earning
vaada nahi. Kheluma game banane ka maker tool hai, play-and-earn
nahi.*
