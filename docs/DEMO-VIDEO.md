# Kheluma Demo Video — Render Note (Wave 18, Task 151)

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0**

## File (repo ke bahar, commit nahi karna)

- **Path:** `~/workspace/100000-agents/media/kheluma-demo-hindi.mp4`
  (repo ke bahar rakhi hai taaki bada binary git mein na jaaye —
  ye file repo mein **nahi** hai, sirf ye note hai)
- **Duration:** 68.6 second (script ka target 60–90 second tha)
- **Size:** 8,289,343 bytes (~7.9 MiB)
- **Format:** 1280×720, 24 fps, H.264 + AAC (mono, 24 kHz)
- **Upload:** **bilkul nahi hua** — sirf local file hai. Kahin
  publish/post nahi ki gayi.

## Ye video kya hai, kya nahi

- Script: `docs/DEMO-VIDEO-VO-HINDI.md` (Wave 17) ki 7 scene wali
  Hindi VO lines, shabd-shabd wahi.
- Ye **screen recording nahi hai** — code se bana hua animated
  render hai jo har scene ki baat dikhata hai (taiyaar game chunna,
  रीमिक्स, ईंट/सिक्का/बोर्ड/वापस, अटकना-ठीक करना, शेयर लिंक,
  सच्ची बात, end card). Asli phone/browser recording pilot ke samay
  alag se banegi; is video ko asli device recording kehkar mat
  dikhana.
- **Still image + zoom nahi hai.** Jo asal mein move hota hai:
  - Rig hero: haath-pair swing, daud ka bob, kood (jump arc),
    land par squash, scarf flutter, idle breathing/sway
  - Parallax: baadal (dheere), pahadi, ghar, zameen ki tiles aur
    ghaas (tez) — alag-alag raftaar
  - Particles: baarish (Scene 1), sikke ke sparkle, coin-collect
    burst, daud ki dhool, confetti (Scene 7), editor sparkles
  - Sikke ghoomte hain (spin), ईंट bounce ke saath girti hain,
    board par sandesh type hota hai, undo par ईंट wapas udti hai,
    kagaz ka jahaaz link lekar phone tak udta hai, phone ke andar
    mini game chalta hai
  - Kinetic captions: Devanagari caption mein bola gaya shabd
    peela hota jaata hai, current shabd highlight hota hai

## Awaaz (VO)

- **Hindi VO hua hai** — free local TTS **Kokoro** (hm_omega, male
  voice), speed 0.95, koi paid API nahi, cost ₹0.
- Kul VO 63.8 second (scene-wise 9.1 / 8.6 / 9.6 / 9.8 / 8.6 / 9.1 /
  9.0 second), beech ki chhoti khamoshi milakar video 68.6 second.
- Audio jaanch: mean volume −17.5 dB, max −0.4 dB (awaaz hai,
  khaali track nahi). Kaan se sunke jaanch abhi baaki hai — publish
  se pehle ek baar sunna zaroori hai, khaaskar खेलुमा / रीमिक्स /
  प्ले-एंड-अर्न ka uchcharan.

## Motion gate (frames diff naapkar)

Tareeka: video ko 4 fps par sample karke (275 frames, 320×180
grayscale) har agle frame se mean absolute pixel diff naapa gaya.

- Overall mean |diff| = **7.37/255**, median 4.10, min 0.52
- Badle hue pixel (>12 ka farak): mean **12.2%**, min 1.0%
- Near-static jode (mean |diff| < 0.5): **0/274**
- Scene-wise mean |diff|: S1 10.45 · S2 6.56 · S3 2.63 · S4 9.89 ·
  S5 3.55 · S6 4.05 · S7 11.22
  (Scene 3 editor sabse shaant hai, phir bhi har sampled frame
  badla; Scene 6 jaan-boojhkar shaant rakha hai, script ke hisaab se)
- **Result: PASS** — koi still/zoom wala hissa nahi mila.

## Sachchi baat, video mein bhi

Scene 6 mein screen par aur VO mein dono jagah saaf hai:
"Pilot stage - Users 0 - Revenue ₹0" aur "प्ले-एंड-अर्न बिल्कुल
नहीं". Koi earning/prize ka vaada nahi, koi jhootha number nahi.
End card par sirf naam, descriptor ("Kheluma: make 2D games in
your browser") aur link hai.

## Baaki kaam (publish se pehle)

1. VO kaan se sunna (uchcharan + connected-flow jaanch).
2. Asli phone par jaanch abhi pilot ka hissa hai — ye render uska
   badal nahi hai.
3. Upload ka faisla alag se hoga; is task mein upload nahi hua.

## Licence note

VO script CC BY 4.0 hai (`docs/DEMO-VIDEO-VO-HINDI.md` dekho).
Tool ka code MIT hai. Creators ke game unke apne hain.
