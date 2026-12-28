# Kheluma Demo Video — Hindi Captions (SRT) Note (Wave 19, Task 156)

> Kheluma: make 2D games in your browser
> खेलुमा — ब्राउज़र में 2D गेम बनाओ

Board: **Users 0 · Revenue ₹0 · Cost ₹0**

## File

- **Captions:** `docs/assets/kheluma-demo-hindi.srt` — 14 cues,
  Devanagari Hindi, har scene ke 2 cues.
- **Video:** `~/workspace/100000-agents/media/kheluma-demo-hindi.mp4`
  (repo ke bahar hai, `docs/DEMO-VIDEO.md` dekho). Captions file ka
  naam jaan-boojhkar video jaisa hi rakha hai
  (`kheluma-demo-hindi`), taaki dono ek folder mein hon to aam
  player captions khud utha le.
- **Upload:** video kahin upload **nahi** hua hai, isliye ye
  captions bhi kahin publish nahi hue. Jab upload ka faisla ho,
  is SRT ko Hindi captions ke roop mein alag se joda ja sakta hai —
  bina awaaz dekhne wale ko bhi poori baat samajh aayegi.

## Text kahan se aaya (sach)

- Caption ka text `docs/DEMO-VIDEO-VO-HINDI.md` ki 7 VO lines se
  **shabd-shabd wahi** hai — auto-caption ya sunke likha hua nahi.
  Har scene ki line comma wale hisse par do cues mein tooti hai,
  par dono cues jodne par asal line hi banti hai (test ye jaanchta
  hai).
- Scene 6 ki sachchi line captions mein bhi poori hai: यूज़र शून्य
  हैं, कमाई शून्य है, और ये प्ले-एंड-अर्न बिल्कुल नहीं है। Koi
  earning/prize ka vaada captions mein bhi nahi hai.
- **Ek seema sach-sach:** VO ka uchcharan kaan se sunke jaanchna
  abhi baaki hai (`docs/DEMO-VIDEO.md`). Caption mein wohi shabd
  hai jo script mein tha; agar TTS ne koi shabd galat bola ho to
  caption use chhupayega nahi — publish se pehle ek baar sunna
  zaroori hai, khaaskar खेलुमा / रीमिक्स / प्ले-एंड-अर्न.

## Timing: naapa hua, par seema ke saath (estimate label)

Script mein kul video **~80 second (estimate)** tha. Asal render
**68.625 second** ka hai (ffprobe se naapa), isliye captions script
ke estimate par nahi, **asal video ki awaaz par** rakhe gaye hain:

- Tareeka: `ffmpeg` ka `silencedetect` (noise −35 dB, kam-se-kam
  0.25 second ki khamoshi) asal MP4 par chalaya gaya. Scene ke
  beech ki lambi khamoshi (~0.82–0.88 second) aur line ke andar
  comma par ki chhoti khamoshi (~0.3–0.45 second) saaf mili.
- Har cue wahi shuru hota hai jahan khamoshi khatm hokar awaaz
  aati hai, aur wahi khatm hota hai jahan awaaz ruk kar khamoshi
  shuru hoti hai. Cue ka tod bhi comma wali khamoshi par hai.
- **Estimate wala hissa:** ye khamoshi-kinare hain, shabd-dar-shabd
  naap nahi. Awaaz ka asal pehla/akhri pal in kinaron se kuch
  sau millisecond idhar-udhar ho sakta hai — dekhne mein caption
  sync lagega, par ise frame-perfect mat samjho.
- Agar video dobara render ho, VO dobara bane, ya koi scene
  kate/jude, to ye timing **purani pad jaayegi** — nayi file par
  khamoshi dobara naapkar SRT banana hoga, purane number copy
  nahi karne.

### Scene timing (asal render, second mein)

| Scene | Awaaz shuru | Awaaz khatm | Cues |
| --- | ---: | ---: | --- |
| 1 — Hook | 0.381 | 9.310 | 1–2 |
| 2 — Taiyaar game, apni copy | 10.188 | 18.627 | 3–4 |
| 3 — Banao | 19.477 | 28.941 | 5–6 |
| 4 — Khelo, atko, theek karo | 29.761 | 39.425 | 7–8 |
| 5 — Share link | 40.278 | 48.738 | 9–10 |
| 6 — Sachchi baat | 49.580 | 58.530 | 11–12 |
| 7 — Band | 59.400 | 68.192 | 13–14 |

Video kul 68.625 second ka hai; aakhri cue 68.192 par khatm hota
hai, uske baad sirf khamoshi hai.

## Padhne ki aasani

- Har cue zyada-se-zyada 2 line, har line ~42 akshar ke andar,
  tod hamesha vaakya ke hisse par — shabd beech mein nahi tootta.
- Har cue kam-se-kam 1 second screen par rehta hai aur padhne ki
  raftaar 17 akshar/second se neeche hai (test jaanchta hai).
- Cues aapas mein overlap nahi karte aur samay hamesha aage
  badhta hai (monotonic) — ye bhi test jaanchta hai.

## Istemal (jab zaroorat pade)

- Player mein: SRT ko video ke saath ek hi folder mein ek hi naam
  se rakho (`kheluma-demo-hindi.mp4` + `kheluma-demo-hindi.srt`).
- MP4 ke andar soft caption track jodna ho to (asal video badle
  bina, nayi file banegi):

  ```bash
  ffmpeg -i kheluma-demo-hindi.mp4 -i docs/assets/kheluma-demo-hindi.srt \
    -c copy -c:s mov_text kheluma-demo-hindi-captioned.mp4
  ```

  Ye command abhi chalayi **nahi** gayi hai — sirf tareeka likha
  hai, taaki jab upload ka faisla ho tab kaam aaye.

## Licence note

Captions ka text VO script ke saath **CC BY 4.0** hai
(`docs/DEMO-VIDEO-VO-HINDI.md` dekho). Tool ka code MIT hai.
Creators ke game unke apne hain; commercial use allowed hai, koi
royalty ya revenue share nahi.
