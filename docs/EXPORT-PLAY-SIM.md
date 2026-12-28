# Export khel asal play sim (Task 218)

Single-file export sirf inspect nahi hota — asal mein **khela** jaata
hai. Test: `test/export-play-sim.test.mjs`
(`node --test test/export-play-sim.test.mjs`).

## Kya sim hota hai

Har template (6 ke 6) ke liye:

1. `buildExportHtml()` se standalone export banta hai. External
   requests **0**: exporter ka count, HTML mein koi `http(s)://` /
   `src=` / `<link>` nahi, CSP `connect-src 'none'`, aur boot + play
   ke dauraan runtime network traps (`fetch`, `XMLHttpRequest`,
   `WebSocket`, `Image`, `Audio` — `globalThis` par bhi) ek bhi baar
   nahi fire hote.
2. Export ke **andar ka runtime/sim** nikaala jaata hai (probe boot
   mein script ke aakhir mein ek expose line judti hai, bas itna hi
   farq) aur scripted bot — key ki taraf, phir goal ki taraf; hazard /
   enemy / step par jump — embedded sim ko jeet tak khelta hai.
   Coin, key, `doorOpen`, win events aur state (score, collected,
   openedDoors, respawns) exact check hote hain.
3. Bot ke har tick ke inputs **byte-verbatim** exported file mein
   replay hote hain: fake DOM mein boot, keyboard events +
   `requestAnimationFrame` frames, signboard/rule card aaye to player
   ki tarah dismiss (card sim ko pause karta hai). HUD par khud
   "🎉 मंज़िल मिल गई!" aana chahiye, HUD coin score badhna chahiye,
   canvas draw hona chahiye, aur restart HUD ko "सिक्के: 0" par
   laana chahiye. Key/door templates mein jeet hi saboot hai ki
   verbatim run mein darwaza khula — darwaze ke upar ki deewaar
   full-height hai, doosra raasta nahi.

Alag se verify:

- **Haar (lives):** careless player (hamesha right, hazard par jump
  nahi) monsoon-gali mein saari lives gavaata hai — `hurt` /
  `respawn` / `lose` events, `lostReason: "lives"` — aur wahi inputs
  verbatim export mein HUD par 💥 haar dikhaate hain.
- **Haar (timer):** bazaar-coin-run mein idle khade rehne par time
  limit par `lostReason: "time"` se haar.
- **Band darwaza:** haveli-escape mein chaabi liye bina ground route
  par daudne wala player band darwaze se takra kar rukta hai —
  `keys` khaali, `openedDoors` khaali, jeet nahi, maut bhi nahi.
- **Touch:** verbatim export ke touch button (`pointerdown` right)
  se player chal kar signboard card tak pahunchta hai.

## Measured run (2026-12-28)

Bot embedded sim mein, phir wahi inputs verbatim export mein.
HUD max score probe score se zyada hai jahan rules bonus dete hain
(door khulne / coin-count par `addScore`) — matlab export ke andar
rule engine bhi asal mein chala.

| Template | Export bytes | Bot ticks | Coins | Probe score | HUD max score | Cards dismissed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| monsoon-gali | 91,909 | 292 | 5 | 5 | 5 | 2 |
| haveli-escape | 92,510 | 313 | 2 | 2 | 52 | 3 |
| bazaar-coin-run | 93,328 | 342 | 6 | 6 | 6 | 2 |
| school-ki-chhat | 91,952 | 301 | 4 | 4 | 54 | 2 |
| mela-ki-raat | 92,742 | 333 | 6 | 6 | 56 | 3 |
| pahadi-rasta | 93,450 | 373 | 7 | 7 | 7 | 2 |

Sab 6 jeet, 0 respawn, 0 external request. Haar wala run 400 ticks
mein khatm hua (5 lives, 4 respawn, phir lose).

## Sach / limits

- Fake DOM + canvas proxy hai: pixels nahi dekhe gaye, awaaz nahi
  suni gayi, layout nahi naapa gaya.
- **Real phone / real browser: UNTESTED.** Ye sim export ke logic
  (sim, rules, HUD, cards, keyboard/touch input, restart, offline)
  ko prove karta hai, asal device par rendering/touch/audio ko nahi.
- Bot ek scripted policy hai, insaan nahi; jeet ka matlab hai
  intended route export ke andar bhi completable hai.
