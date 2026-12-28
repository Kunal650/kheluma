# Pinch/Pan Kinare — Wave 32 Task 221

Wave 31 ke pinch-pan-more (bug M–P) ke aage bache kinaron ki
jaanch. Nayi file: `test/pinch-pan-edge.test.mjs`.
Board/README/LEDGER/CHANGELOG ke numbers coordinator badlega —
yahan koi number daava nahi hai.

## Kya cover kiya

- **Bahut chhota/bada pinch ratio** — ratio 0 (ungliyan exactly
  mili), subnormal, 1e12/1e308/Infinity, hostile ratio, anchor
  dono kinaron par.
- **Ek ungli uthte hi dusri se pan continue** — pehli uthi,
  pinch mein na-hili bachi ungli, 2→1→2→1 ka poora chakkar,
  cancel/view-cancel ke baad bhi.
- **Pinch ke beech level resize / orientation** — level bada/
  chhota (teen ungliyon par bhi), galat size, canvas rect aadha/
  dugna/aspect-swap/shift, rect badalna do ungliyon ke beech,
  ek-ungli pan aur paint drag ke beech rect badalna.
- **Zoom min/max kinare par atka na rahe** — max se halka out,
  min se halka in, overshoot ke kadam-kadam wapas, gradual
  pinch-out, min overshoot ke baad wahi gesture mein wapas.
- **Teesri/chauthi ungli** — chaar ungliyan hilein to paint
  nahi, 4→2 rebaseline, hatheli baar-baar chhue to pinch wahi
  se jaari, teesri ungli pan toggle dabaye.
- **pointercancel** — ek cancel, view par cancel, dono cancel
  ke baad stale move aur wahi pointer id dobara, blur
  beech-pinch, duplicate pointerdown.

## Mile asal bug (teeno FIXED, regression test ke saath)

- **Q. Mili ungliyan / overflow ratio** — doori exactly 0
  (ratio 0) par zoom min ki jagah gesture-shuru par snap-back
  ho jaata tha; bahut bada ratio overflow hokar Infinity banta
  tha aur clamp use min maanta tha, zoom max ki jagah min par
  gir jaata tha. Fix `src/zoom.js`: ratio 0 = min clamp, ratio
  Infinity/overflow = max clamp, `clampScale(Infinity)` =
  ZOOM_MAX, `-Infinity` = ZOOM_MIN. Purane pinch-pan-more test
  ke do pin (ratio 0 aur Infinity hostile) isiliye naye sahi
  vyavhaar par update hue.
- **R. Rect/orientation badalne par jump** — pointer jagah
  client px mein rakhi jaati thi; pinch/pan ke beech rect badle
  (orientation, split-screen, browser chrome) to ungliyan wahi
  relative jagah par hote hue bhi pinch 2x se 1x gir jaata tha
  (rect aadha), 3x kud jaata tha (rect dugna), aur ek-ungli pan
  bada jump maarta tha. Fix `src/app.js`: pointer jagah
  canvas-internal px mein; 24 CSS px floor gesture-shuru ke
  rect se canvas px mein badla jaata hai.
- **S. Pan toggle beech-drag** — teesri ungli beech-drag mein
  pan ON dabaye to chalti ungli paint/erase jaari rakhti thi,
  "rang nahi lagega" hint ke khilaf. Fix `src/app.js`: ek ungli
  ho to toggle wahi ungli ko pan par le jaata hai (paint band);
  OFF karne par ungli dead rehti hai, jhatka-paint nahi. Pinch
  ke beech toggle ka faisla pehle ki tarah ungli uthne par hota
  hai.

## Sach

Real phone, asal ungli aur asal orientation badalna
**UNTESTED** hai — ye fake-DOM sim aur pure-maths test hain.
Orientation wala hisaab rect badalkar sim kiya gaya hai, asal
device par ghumakar verify nahi hua. Users 0, revenue ₹0.
