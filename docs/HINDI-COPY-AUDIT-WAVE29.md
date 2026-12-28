# Hindi Copy Audit — Wave 29 Task 209

Kheluma: make 2D games in your browser. Users 0 · Revenue ₹0 · Cost ₹0.
Ye audit user-facing Hindi copy ki dobara jaanch hai: `src/` ke saare
tri/triTable label (513 entries, 29 modules), HTML pages ki Hindi, aur
docs ki pilot Hindi. Jo sahi tha use nahi chheda; asal galtiyan fix ki.

## Kya jaancha

- Galat vyakaran/vartani, ek hi cheez ke alag-alag naam, aadhe-adhure
  anuvaad (Hindi string mein Latin angrezi, English string mein
  Hinglish), placeholder `{name}` mismatch teeno bhashaon mein,
  khaali string, Hindi mein Devanagari hai ya nahi, lambi string jo
  chhoti screen par tode.
- Placeholder: koi `{name}`-style mismatch nahi mila. Function labels
  (backup/draft/onboarding/remix/signboard/tab/tutorial) ki arity
  teeno bhashaon mein barabar hai — guard test ab ye lock karta hai.
- Lambi strings: sabse lambi Hindi strings paragraph hain (onboarding
  body 264 akshar, help 233, share-notice 232), button nahi.
  `styles.css` mein button/p/li par `overflow-wrap: break-word` hai,
  isliye chhoti screen par tootne ka khatra nahi mila. Koi string
  sirf lambai ke liye chhoti nahi ki.

## Kya mila aur kya fix kiya (~63 string fixes)

1. **Aadha anuvaad (English mein Hinglish)** — `strings.js` fbPhone:
   English tha "Phone model (chaaho to)", ab "Phone model (optional)".
2. **Hindi string mein Latin angrezi** — `pilot-backup.js` ke saare
   23 Hindi label Latin shabdon se bhare the (backup/file/browser/
   data/page/restore/version…). Ab Devanagari loanword hain, app ke
   baaki style (सेव/कॉपी/शेयर) jaisa: बैकअप, फ़ाइल, ब्राउज़र, डेटा,
   पेज, रीस्टोर, वर्शन. `backup-reminder.js` mein bhi wahi: message,
   "⬇ JSON बैकअप" / "⬇ HTML बैकअप" button (pehle teeno bhashaon mein
   ek jaise English the), aur aria hinglish "Backup reminder" →
   "Backup yaad dilana".
3. **Hinglish spelling inconsistency** — app ki hinglish "me" likhti
   hai, par pilot-backup/backup-reminder "mein" likh rahe the
   ("Baad mein" vs baaki jagah "Baad me"). Ab sab "me".
4. **Purane button-naam docs/HTML mein** — UI button प्लेटफ़ॉर्म /
   शेयर करो / तैयार गेम hai, par pilot-pack, PILOT-HANDOUT aur
   CREATOR-GUIDE पटरी / साझा करो keh rahe the, sample-pack टेम्पलेट.
   Naya user wo button dhundh hi nahi paata. Sab asal button-naam par
   laaye (पटरी 5, साझा करो 2, टेम्पलेट 5 jagah).
5. **Vartani inconsistency** — हिन्दी (src ka canonical) ke badle
   हिंदी sample-pack/verify/PHONE-CHECK mein tha (6 jagah); खाली ke
   badle ख़ाली pilot docs mein (5 jagah). Dono canonical par laaye.

Saath mein un tests ki assertions update ki jo purani copy lock kar
rahe the (backup-reminder, pilot-backup, sample-pack-page).

## Guard test

`test/hindi-copy-guard.test.mjs` (11 tests): saare 29 label modules
se tri entries ikatthi karke — teeno bhashaon mein keys barabar,
placeholder match, function-label arity + sample, khaali string nahi,
Hindi mein Devanagari, en/hinglish mein Devanagari nahi, Hindi mein
bekaar Latin angrezi nahi, hinglish canonical spelling (mein wapas
nahi), aur HTML/pilot docs mein purane button-naam nahi. Allowlist
sirf jaan-boojh kar chhode gaye apvaadon ki hai (neeche).

## Jaan-boojh kar chhoda (galti nahi)

- **Descriptor/board/language-naam** teeno bhashaon mein ek jaise:
  "Kheluma: make 2D games in your browser", honest board line,
  English/Hinglish naam. Ye pehchan hai, anuvaad nahi.
- **Palette hint** English/hinglish mein asal Hindi button "चीज़ रखो"
  quote karta hai — toolbar label Hindi rehta hai, isliye naam waisa
  hi dikhana sahi hai (module comment mein wajah likhi hai).
- **Share-notice "expiry (समय-सीमा)"** — angrezi shabd Hindi matlab
  ke saath sikhaaya gaya hai, aadha anuvaad nahi.
- **गलत (src) / ग़लती (pilot docs), खराब/ख़राब** — nukta wale aur
  bina-nukta dono roop aam Hindi mein chalte hain; 28 jagah churn
  karne se user ko kuch nahi milta. Ek roop par laana ho to alag
  task mein hoga.
- **साझा device** (PILOT-FAQ) — "shared device" ka sahi Hindi hai,
  button-naam nahi, isliye rakha.
- **CREATOR-GUIDE ki hinglish prose mein "mein"** — wo lambi guide
  prose hai, app label nahi; wahan "mein" swabhavik hai.
- **Pilot pages ke English tool-naam** (Session Time Tracker,
  Scorecard Tally) — tutor-facing page ke naam hain, teeno jagah
  ek jaise hain.
- Board/ledger/README numbers, claims, pricing — nahi chhede.
  Users 0, ₹0, play-and-earn nahi.
