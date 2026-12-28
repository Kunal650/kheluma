# Kheluma — Themes + Music: Real-Device Risk Audit & Fallback Plan (Wave 10, Task 114)

Scope: Wave 9 themes (`gali` / `haveli` / `mela` / `pahad`, `src/renderer.js`
`THEMES`) + synth music loops (`gali-dhun` / `mela-dhun` / `pahad-dhun`,
`src/sfx.js` `MUSIC_LOOPS`), as wired in the editor (`src/app.js`), the
single-file export (`src/exporter.js`) and the six templates
(`src/templates.js`). Code-read audit only — **no code was changed for this
doc, and no real phone has run any of this yet** (see UNTESTED). Users 0,
revenue ₹0; every severity below is a prediction to verify in the pilot, not
a field report.

## TL;DR — top risks

1. **Mute is not a panic button (HIGH).** `stopMusic()` only clears the
   reschedule timer (`src/sfx.js:374-377`); the current loop's oscillators
   were all scheduled up-front for the whole loop, so music keeps playing
   for up to one full loop — **7.3 s (mela) / 9.6 s (gali) / 12.9 s (pahad)** —
   after mute, after choosing "none", and after exiting play mode. In a
   classroom that is the exact moment a kid needs silence *now*.
2. **Default is sound ON, not muted (HIGH for classroom).** First visit:
   `muted = false` (`src/sfx.js:194-199`), all six templates and the demo
   ship a music loop at `musicVolume: 0.6` (never `"none"`), so the first
   Play press starts music immediately. Mute only helps *after* someone
   presses it once (then it persists). There is no "quiet first run".
3. **Shared-link auto-play can stack scheduled notes (MEDIUM, unproven).**
   Opening a share link calls `enterPlayMode()` with no user gesture
   (`src/app.js:861`), which calls `startMusic` on a possibly-suspended
   AudioContext. The scheduler keeps firing `setTimeout` every loop and
   scheduling at `ctx.currentTime + 0.05`; while suspended, `currentTime`
   is frozen, so loops can pile up at the same timestamp and burst out
   together on the first real gesture. Same shape if a phone call /
   interruption freezes the context mid-music. Needs a device check.
4. **Export player has no volume slider and no music restart (MEDIUM).**
   The bootstrap looks for `#music-volume` (`src/exporter.js:787-794`) but
   the exported HTML never emits that element (export bar = restart + mute
   only, `src/exporter.js:1132-1134`), so a player who received a loud
   (creator-set 100%) game can only mute entirely. And mute → unmute in the
   export never restarts music (`musicStarted` stays `true`,
   `src/exporter.js:773-782`); only a reload brings it back. Same in the
   editor: unmute plays a `tap`, music does not resume (`src/app.js:659-662`).
5. **Theme contrast is unmeasured (MEDIUM).** Tile/entity colours never
   change per theme, so some pairs sit badly: purple enemy `#9b4dca` on
   mela's purple backdrop (`#4a478a`/`#6b5ca5`), gold coin `#f2c230` on
   haveli's pale sky `#f6d9a8`, green flag/grass on pahad's green near-hill
   `#5d8a6a`, blue platform `#4e7fa8` on gali's blue rooftops. Mela is a
   dark theme — worst case in bright sunlight / low brightness, exactly a
   schoolyard phone. No outline/shadow separates entities from backdrop.

Everything else (CPU, battery, file size) looks genuinely low-risk — see
"Already safe".

## What ships today (evidence)

### Music engine — `src/sfx.js`

- 3 loops, note data only, zero audio files (`MUSIC_LOOPS`, `src/sfx.js:107-123`):
  `gali-dhun` square 112 bpm, `mela-dhun` triangle 132 bpm, `pahad-dhun`
  sine 84 bpm; melody + triangle bass each.
- Loop lengths from `loopDurationSec` (`src/sfx.js:126-130`): gali 18 beats
  ≈ **9.6 s**, mela 16 beats ≈ **7.3 s**, pahad 18 beats ≈ **12.9 s**.
  Nodes per loop: 20 oscillator+gain pairs (gali, mela), 12 (pahad),
  all created in one burst by `scheduleLoop` (`src/sfx.js:323-348`).
- Rescheduling is one `setTimeout` per loop (`src/sfx.js:365-370`) — not a
  per-note timer, not `requestAnimationFrame`. Tick schedules from
  `ctx.currentTime + 0.05`, so a late/throttled timer causes a gap, never a
  catch-up burst (except the frozen-`currentTime` case in risk 3).
- Volume chain: master gain = `DEFAULT_VOLUME 0.18`, hard-capped at
  `MAX_VOLUME 0.25` whatever the caller asks (`src/sfx.js:19-20, 171-172`);
  music gain = `musicVolume × 0.5` (default `0.6 → 0.30`, `src/sfx.js:314,
  362`); melody peak `0.32`, bass peak `0.22` (`src/sfx.js:346-347`).
  Absolute music peak at defaults ≈ `0.18 × 0.30 × (0.32+0.22) ≈ 0.029`
  of full scale — very quiet vs SFX (peak ≈ `0.18 × 0.72 ≈ 0.13`). Even at
  music volume 100% the summed peak is ≈ 0.049. Clipping/ear-blast from
  music alone is essentially impossible; the opposite risk (inaudible on a
  small speaker in a noisy room, square-wave `gali-dhun` harshness at close
  range) is more plausible.
- Mute: persisted in `localStorage` key `kheluma.sfx.muted`
  (`src/sfx.js:17, 301-308`); unreadable storage defaults to sound **on**
  (`src/sfx.js:199`). `setMuted(true)` also calls `stopMusic()`
  (`src/sfx.js:388`) — subject to the scheduled-notes tail in risk 1.
  `startMusic` refuses to start while muted (`src/sfx.js:351`).
- AudioContext is lazy, created on first `unlock()`/`play()`/`startMusic()`,
  with `webkitAudioContext` fallback (`src/sfx.js:133-136, 207-232`);
  `resume()` is fire-and-forget with the promise rejection swallowed
  (`src/sfx.js:234-242`). No `ctx.suspend()` / `close()` anywhere: once
  created, the context (and possibly the audio hardware path) stays running
  for the page's life, even after music stops. No `visibilitychange`,
  `pagehide`, `statechange`, or cross-tab `storage` listener exists in
  `src/` — backgrounding, calls and second tabs are unhandled.

### Editor wiring — `src/app.js`

- Play press: `sfx.unlock()` then `startMusic(settings.music, …)` unless
  `"none"` (`src/app.js:246-247`) — a real gesture, autoplay-policy safe.
  Exit to edit: `stopMusic()` (`src/app.js:252`) — with the tail.
- Music select is a **live preview in edit mode**: choosing a loop starts
  it immediately and it loops in the editor until "none", mute, or a mode
  change (`src/app.js:616-621`). Surprise-sound surface: a kid exploring
  the dropdown in class gets music before ever pressing Play. Switching
  loops overlaps old + new for up to ~13 s (old scheduled notes are not
  cancelled; `startMusic` → `stopMusic()` only clears the timer,
  `src/sfx.js:359`).
- Template cards have a listen/stop toggle (`src/app.js:718-727`), fixed
  volume 0.6, same tail on stop; the button label does not resync if music
  is stopped/started elsewhere (mute button, music select, another card),
  so it can show "stop" while silent or "listen" while playing.
- Volume slider applies live via `setMusicVolume` (`src/app.js:623-627`) —
  this one *does* affect already-scheduled notes (shared gain node), so
  dragging to 0 is the fastest true silence in the editor today.
- Shared-link landing auto-enters play mode (`src/app.js:855-861`) — risk 3.
- Mute button is in the top bar, labelled, `aria-pressed` synced
  (`index.html:55`, `src/app.js:653-662`).

### Export player — `src/exporter.js`

- Music starts on the **first `pointerdown` or `keydown` anywhere**
  (`src/exporter.js:774-786`) — including tapping Restart, or tapping the
  mute button itself (`pointerdown` fires before `click`, so the tap that
  means "silence" first starts the loop, then mute stops only the timer:
  up to ~13 s of music from the silence button). Any key, including
  scrolling, also starts it. This is gesture-gated (autoplay-safe) but not
  intent-gated: the player never chose sound.
- If muted, `startMusic` returns false and `musicStarted` stays false, so
  a later unmute + tap *can* start it — the one path that works. The
  reverse (mute after start, then unmute) never restarts (risk 4).
- No `#music-volume` element is emitted (risk 4); creator's
  `settings.musicVolume` travels inside the game JSON / share link, so the
  player's only controls are mute-or-nothing. `localStorage` mute
  persistence from `file://` is browser-dependent and may not survive
  between exported files — each WhatsApp-forwarded copy may start unmuted.
- If the `sfx` module is omitted from an export, the player is silent and
  fully playable, mute button hidden (`src/exporter.js:753-770`) — a real,
  already-built silent fallback at build time.

### Templates — `src/templates.js`

All six set a theme + a loop at 0.6, none `"none"`:
Monsoon Gali `gali`/`gali-dhun` (`:92`), Haveli `haveli`/`pahad-dhun`
(`:147` — theme/music names intentionally crossed), Bazaar `mela`/`mela-dhun`
(`:211`), School `gali`/`gali-dhun` (`:282`), Mela Raat `mela`/`mela-dhun`
(`:332`), Pahadi `pahad`/`pahad-dhun` (`:399`). Demo game likewise
`gali`/`gali-dhun` (`src/app.js:72`). First-run experience is therefore
always "press Play → music", on every entry path.

### Themes / backdrop cost — `src/renderer.js`

- 4 themes, pure colour tables (`THEMES`, `src/renderer.js:41-46`);
  unknown/missing theme falls back to `gali` (`:47-50`) — old games and
  hand-edited JSON cannot break rendering.
- Backdrop is deterministic shapes only (`drawThemeBackdrop`, `:53-101`):
  no images, gradients, shadows or text. Per-frame shape counts at the
  fixed 1024×448 canvas: gali ≈ 66 rects, haveli ≈ 40, pahad ≈ 15
  triangles, mela ≈ 45 (wheel + 8 cabins + tents + 24 string lights).
  Plus sky rect, sun/moon, 4 clouds (`:385-400`) — white 85% clouds are
  drawn on mela's night sky too. This is trivial next to tile drawing;
  theme choice will not decide frame rate on any phone that can run the
  game at all.
- Canvas backing store is fixed 1024×448 (`index.html:96`) and CSS-scaled;
  `capDpr` is computed but only stored in `canvas.dataset`
  (`src/app.js:950-951`), never applied. Predictable cost on low-end
  (good), but a small phone GPU still composites a 1024-wide canvas every
  frame, and hi-dpi phones get a slightly soft image. Backdrop redraws
  every play frame even when the camera is still (whole-scene redraw is
  the existing design, not a theme regression).
- Contrast: see risk 5. Also the key entity's hole is hardcoded sky-blue
  `#aee7ff` (`drawEntity` "key"), which reads as a pale dot on haveli/mela
  instead of a hole. The colour-blind toggle (`cb-safe` class) is CSS/UI
  only — canvas colours, themes included, do not change.

## Risk register (low-end phone, classroom-first)

| # | Risk | Sev | Evidence / note |
| --- | --- | --- | --- |
| 1 | Mute / "none" / exit-play leaves up to 7.3–12.9 s of scheduled music | High | `sfx.js:374-377` timer-only stop; whole loop pre-scheduled `:323-348` |
| 2 | First run unmuted + every template/demo has music → surprise sound on first Play, music-select, template listen, export first tap | High | `sfx.js:194-199`; `templates.js` settings above; `app.js:616-621, 718-727`; `exporter.js:784-785` |
| 3 | Suspended/interrupted context: share-link auto-play or phone call freezes `currentTime` while timer keeps scheduling → stacked burst on resume | Med | `app.js:861`; `sfx.js:365-370`; no state/visibility handling in `src/` |
| 4 | Export: no volume control, mute→unmute kills music till reload, mute tap itself starts music first | Med | `exporter.js:773-794, 1132-1134` |
| 5 | Theme/entity contrast (mela dark + purple enemy; haveli pale + gold coin; pahad green-on-green; gali blue-on-blue), sunlight washout | Med | `renderer.js:41-46` vs `TILE_COLORS`/entity colours, unchanged per theme |
| 6 | Music too quiet to hear (peak ≈0.029 FS at defaults) → kids crank device volume, then SFX (peak ≈0.13) jump out; square `gali-dhun` harsh on cheap speaker | Med | gain math above, `sfx.js:19-20, 314, 346-347` |
| 7 | Background tab / screen lock: `setTimeout` throttling → music gaps, then resumes mid-loop; context never suspended → possible battery/audio-path wakefulness; two tabs = two loops, mute in one doesn't sync | Low | `sfx.js:365-370`; no suspend/visibility/storage listeners |
| 8 | iOS silent switch mutes WebAudio (music "broken" with no on-screen reason); Bluetooth latency; interrupted-state after calls/Siri | Low | `webkitAudioContext` fallback exists `sfx.js:134`; behaviour itself UNTESTED |
| 9 | Backdrop/theme CPU & battery | Low | ≤~66 shapes/frame, no assets; fixed 1024×448 canvas is the bigger constant |
| 10 | Shared classroom device: previous child's unmute/volume persists (`localStorage`, game `musicVolume` in share/export) for the next child | Low | `sfx.js:17, 301-308`; settings travel in game JSON |

Autoplay policy itself is **not** a risk in the editor/export normal paths:
every start is inside a tap/click/key handler, context creation is lazy,
and failure is a silent no-op (`sfx.js:207-232, 349-372` — `startMusic`
returns false, game continues). The failure mode is the opposite: sound
starting when the human didn't mean it (risks 2, 4), and not stopping when
they do (risk 1).

## Already safe (keep, don't regress)

- Hard master cap `MAX_VOLUME 0.25`, default `0.18`, caller cannot exceed
  it (`sfx.js:19-20, 171-172`); music sits far below SFX in the same chain.
- Zero audio files: loops are ~20 numbers each; nothing to download, decode
  or fail on a slow network; export size impact is negligible.
- Scheduler cost is one timer per 7–13 s and ≤20 short-lived nodes per
  loop — CPU/battery impact is noise next to the 60 fps canvas loop.
- Mute persists across visits on the same origin; `startMusic` while muted
  is a no-op; unknown loop/theme ids fall back safely (`"none"`/gali).
- Every audio failure path is caught and returns false — broken audio can
  never break the game (`sfx.js:207-232, 372`; exporter wraps `createSfx`
  in try/catch, `exporter.js:754-756`).
- Themes are data-only colour swaps with a safe default; no per-theme
  assets, layout or physics change; backdrop cost is bounded and tiny.
- Silent export is already possible (omit `sfx` module) and stays playable.

## UNTESTED on a real device (all of it)

No theme or loop has run on a physical phone. Specifically unknown:
actual loudness/harshness of each loop on a cheap speaker at 0.6 and 1.0;
whether the mute tail (risk 1) is as audible as the code predicts;
share-link stacked-burst (risk 3); Android Chrome / Samsung Internet /
iOS Safari autoplay + silent-switch + interruption behaviour; background
throttling gaps; backdrop frame time on a low-end GPU at 1024×448;
mela/haveli readability outdoors and at low brightness; `file://`
localStorage persistence for exported games; Bluetooth/headphone latency.
Node tests cover scheduling logic with fakes — they say nothing about
speakers, policies or sunlight.

Pilot device checklist (one low-end Android + if possible one iPhone,
~15 min): (1) fresh profile → Play a template in a quiet room: how loud,
how sudden? (2) mute mid-loop: time the tail. (3) switch loops in the
dropdown: hear the overlap? (4) open a share link, wait 30 s, then tap:
burst or clean start? (5) export a game, first-tap mute, mute→unmute.
(6) each theme outdoors / brightness 30%: can you see enemy, coin, key,
hazard? (7) lock screen 1 min with music on: gap/resume/battery note.
(8) iPhone silent switch on: any on-screen hint needed?

## Fallback plan

### Today, no code change (what a teacher/kid/pilot host does)

- **Before class:** open Kheluma once and press the mute button (top bar,
  🔊 आवाज़) — it persists on that device/browser. Verify by pressing Play:
  silence. This is the single most effective step; do it on shared devices
  at setup, not in front of the class.
- **If music starts unexpectedly:** mute button stops *future* loops but
  the current loop tails up to ~13 s — for instant silence drag the
  **धुन की आवाज़ (music volume) slider to 0** (applies to scheduled notes
  immediately) or use the phone's volume-down / silent switch. In an
  exported game there is no slider: phone volume/silent is the instant
  control; mute alone tails.
- **Per game:** set धुन (music) to **"कोई नहीं / none"** in the editor
  before sharing/exporting a classroom copy — `"none"` games never start
  music on any path (Play, share link, export first tap). Theme choice is
  cosmetic and safe to leave; if readability is the issue, switch mela →
  gali/pahad for bright rooms.
- **Volume:** if music is inaudible, raise the in-game slider before the
  phone volume (SFX are ~4–5× hotter than music; device-volume-first makes
  coin/jump sounds jump out).
- **Exported files:** treat each copy as unmuted until proven otherwise
  (file:// storage may not persist); first tap starts music, so open it
  once privately or with phone on silent.

### Future code options (NOT done here — for a later wave, in order)

1. **True instant mute/stop:** ramp `musicGain` to 0 on `stopMusic`/mute
   (and restore on start), or track scheduled oscillators and stop them.
   Fixes risks 1, 4 and loop-switch overlap in one place (`sfx.js` only).
2. **Quiet-first default:** default muted on first run (persisted choice
   wins after), or a one-time "आवाज़ चालू करें?" prompt on first Play.
   Fixes risk 2; decide with pilot feedback, since discoverability of
   music is also a feature. Cheaper variant: templates keep music, but
   editor preview (music-select / template listen) gets an explicit
   "सुनो" affordance it already half-has, plus auto-stop preview after
   one loop.
3. **Suspended-context guard:** in the scheduler tick, skip scheduling
   while `ctx.state !== 'running'`; add `visibilitychange`/`pagehide` →
   pause timer (+ optional `ctx.suspend()`), resume on return. Fixes
   risks 3, 7 and the never-suspended battery question.
4. **Export parity:** emit the `#music-volume` slider the bootstrap
   already wires; make mute→unmute restart music (`musicStarted = false`
   on mute, or restart in the unmute handler); ignore `pointerdown` on
   the mute button for music start. Fixes risk 4.
5. **Theme contrast pass:** measure entity-vs-backdrop pairs per theme
   (enemy/coin/key/hazard/player), add a dark outline or backdrop dimming
   on mela, fix the key-hole colour to follow theme sky. Fixes risk 5.
6. **Loudness rebalance (only after device listening):** if music is
   inaudible at 0.6 on real speakers, raise melody/bass peaks within the
   existing master cap rather than raising the cap.

Until 1–2 land, the honest pilot instruction is: **mute once at setup,
slider-to-zero for instant silence, "none" for classroom copies.**

### Coordinator update (Wave 10, same day)

Future option 1 landed in this wave: `stopMusic()`/mute now zeroes the
music gain immediately (already-scheduled notes go silent), the volume
slider cannot raise it while stopped, and `startMusic` restores it —
covered by `test/wave10.test.js`. Mute is now a real panic button.
Still open: quiet-first default (option 2, pilot feedback first),
suspended-context guard, export volume slider, theme contrast pass —
all UNTESTED on a real phone until the phone check runs.
