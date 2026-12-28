# Print Contrast Guard — Wave 35 Task 238

> **Wave 37 sweep note:** nayi page ki haath-se-list / subfolder page guard se bahar wali seema Wave 36 Task 243 mein fix ho gayi hai (`docs/PRINT-GUARD-NEW-PAGE-WAVE36.md`, auto-discovery) — ye doc us samay ka record hai. Asal print ab bhi UNTESTED hai.

Sab HTML pages ke print CSS ka contrast / tick-box / overflow
guard. Wave 34 (Task 233) mein checklist/score-sheet ka B&W
print fix hua tha; is wave mein baaki sab pages jaanche gaye:
poster, pilot-invite, pilot-backup, pilot-pack,
pilot-time-tracker, print-qr, sample-pack, scorecard-tally,
index, verify (styles.css se).

**Sach board: users 0 · revenue ₹0 · cost ₹0 · pilot gate 0/10.
Asal print abhi UNTESTED hai** — ye CSS-level sim hai, kagaz
par kuch chhapa nahi hai. Guard PASS hone se print PASS nahi
hota; toner, kagaz, printer-PC ki Hindi font, background-
graphics setting aur ek-page fit asal print par hi sach honge.

## Asal dikkat jo mili

Print mein screen ke rang tab tak chalte hain jab tak print
block unhe override na kare. Wave 34 wala test sirf print
block ke andar ke rang naapta tha — screen se leak hone wale
rang usse dikhte hi nahi the. Is guard ne print-effective
rang naapa (screen + print override) aur ye mila:

1. **Safed-on-rang text gayab hone ka risk** (browser mein
   background graphics band ho to safed text safed kagaz par):
   poster ke step number (safed-on-hara), sample-pack ka
   `.free` badge aur gehra `pre` block (halka text gehre
   background par — command hi gayab), pilot-backup ka primary
   button, index/verify ka primary button (cb-safe wala bhi).
2. **Print CSS hi nahi tha** teen jagah: pilot-backup.html,
   sample-pack.html, aur styles.css (index + verify).
3. **Halki lakeerein B&W mein gayab jaisi**: poster step border
   1.5:1, invite side-col 1.5:1 / safe 2.0:1 / honest-contact
   2.6:1, tracker box/codes/bar/input 1.5:1, pack table #999
   2.9:1 / footer #bbb 1.9:1, scorecard bar #bbb 1.9:1,
   print-qr honest lakeer 1.5:1, sheet border 3.4:1 kai pages.
4. **Hari/laal heading-verdict text 5.1–6.5:1** (mapdand 7:1):
   kicker/h2, tracker verdict/timer-over, scorecard met/pass,
   verify pass/fail, sample-pack link.
5. **Rang-par-nirbhar jaankari**: tracker ka chuna hua creator
   code aur milestone-done sirf halke background se pehchane
   ja rahe the; bar-fill (tracker + scorecard) sirf background
   rang tha — background band to progress gayab.
6. **Scorecard-tally par `@page` hi nahi tha**, checkbox ka
   print roop pinned nahi tha. Tracker textarea ki print
   border 0 thi — likhne ka khana kagaz par dikhta hi nahi tha.

## Fix (sirf print CSS; screen roop nahi badla)

Wave 33/34 wala hi pattern: print mein rang kaale/grey majboor,
background sirf safed, safe box ki pehchan moti border +
heading se (rang se nahi), honest dashed hi rehta hai.

- **poster**: sheet border #222, step border #555, step number
  kaala-on-safed kaali border ke saath, kicker/strong kaale.
- **pilot-invite**: sheet #222, side-col/contact/safe/honest
  #555, safe moti border, heading kaali.
- **print-qr**: honest lakeer #555, text #222.
- **pilot-time-tracker**: sheet #222, box/codes/bar/input #555,
  chuna code moti kaali border se, verdict/timer kaale,
  bar-fill kaala + `print-color-adjust: exact`, textarea ki
  seema wapas (1pt #555), button bhi print-safe.
- **pilot-pack**: table lakeer #555, th/board/honest/code
  background safed, footer lakeer #555, khana lapet-ta hai.
- **scorecard-tally**: `@page` A4 12mm, bar lakeer #555,
  bar-fill kaala + exact, met/pass kaale, checkbox 5mm kaali
  border wala (pen ke layak).
- **pilot-backup** (naya print block): data/status kaale/grey
  mein chhapta hai; bhasha/button/file-chunna screen action
  print mein chhupe hain.
- **sample-pack** (naya print block): `pre` safed par kaala,
  lapet kar (wrap) chhapta hai; `.free` kaala badge border ke
  saath; table/counts lakeer #555.
- **styles.css** (index + verify, naya print block): sab
  kaale/grey/safed, column page-chaudaai par, touch controls /
  skip link / loading skeleton / QR overlay kagaz par nahi
  (QR khud chhapta hai), cb-safe selectors alag override
  (zyada specificity ki wajah se), board/footer opacity 1.
- **pilot-phone-checklist**: plain `.box` border bhi #555
  (aage ke liye; abhi sirf safe/honest box hain).

## Guard test

`test/print-contrast-guard.test.mjs` — har HTML page ke liye:

- Screen rule ka har rang ya khud mapdand paar kare (text
  ≥ 7:1, border/lakeer ≥ 4.5:1, background safed), ya print
  block mein usi selector ka compliant override ho, ya woh
  hissa print mein sach mein chhupa ho (allowlist container
  ki jaanch ke saath — jhoothi allowlist nahi chalegi).
  Ek apvaad: `.bar-fill` kaala + `print-color-adjust: exact`
  (ginti/status shabd mein bhi likhi hai).
- Print block ke apne rang bhi naape jaate hain — halka rang
  ya safed text print mein aate hi fail.
- Synthetic fail/pass case guard ko khud jaanchta hai: bina
  override safed-on-rang + halki border = 3 ullanghan, halka
  override bhi fail.
- Repo ki har `.html` file guard ki soochi mein honi chahiye —
  nayi page bina guard ke nahi aayegi.
- `@page` A4 har page par, print width ≤ 190mm, table/pre
  overflow guard, tick-box 16pt (checklist/score-sheet),
  checkbox kaali border + ≥ 4mm (pack, scorecard).

## Sim ki seema (honest)

- `max-width` media query wale screen niyam sim mein nahi
  gine gaye (A4 print chaudaai par woh lagte nahi; bahut
  sankra custom print size ho to alag baat hai).
- Emoji, QR SVG ke andar ke rang, canvas bitmap aur JS se
  bane inline style is guard ke bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot se pehle
  kisi asal printer par karke dekhna hai (B&W, background
  graphics band karke bhi ek copy). Users 0, revenue ₹0 —
  is fix se koi kamai ka daava nahi hai.
