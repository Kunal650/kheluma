# Sound — Mobile Speaker Simulation Audit (Wave 24, Task 184)

Second sound check, this time simulating a small phone speaker.
Everything here is computed in Node from the oscillator parameters in
`src/sfx.js` (recipes, music note data, envelope, gain staging).
**Real phone speaker: UNTESTED.** No human has heard these sounds on a
real device yet; users 0, revenue ₹0, gate is pilot-serving only.
This audit proves audibility on paper under a stated model, nothing
more.

## The model (assumption, stated)

A small phone speaker as a 2nd-order Butterworth high-pass,
fc = 350 Hz: `H(f) = 1/sqrt(1+(350/f)^4)`.

| f | 90 Hz | 110 Hz | 150 Hz | 196 Hz | 300 Hz | 523 Hz | 988 Hz |
|---|---|---|---|---|---|---|---|
| response | −23.6 dB | −20.1 dB | −14.9 dB | −10.5 dB | −4.6 dB | −0.8 dB | −0.1 dB |

A note's "phone level" sums its harmonics through H (square odd 1/n,
triangle odd 1/n², sawtooth 1/n, sine fundamental only), sampled
against the exact envelope `play()` schedules (attack to recipe gain,
exponential decay). Triangle/sine notes below ~150 Hz have almost no
harmonic energy to rescue them — on a phone they effectively vanish.
Regression tests: `test/sound-mobile-speaker.test.mjs`.

## SFX — measured (after fix)

Peak gain is fraction of master; absolute = peak × master
(MAX_VOLUME 0.25 / DEFAULT_VOLUME 0.18). Phone peak is the
model-audible level at the loudest instant.

| sound | freq range (Hz) | wave | dur (s) | peak gain | abs @max | abs @default | phone peak |
|---|---|---|---|---|---|---|---|
| jump | 320–720 | square | 0.16 | 0.52 | 0.130 | 0.094 | 0.42 |
| coin | 988–1319 | square | 0.29 | 0.52 | 0.130 | 0.094 | 0.57 |
| door | 150–392 | triangle | 0.36 | 0.70 | 0.175 | 0.126 | 0.48 |
| win | 523–1047 | triangle | 0.76 | 0.72 | 0.180 | 0.130 | 0.72 |
| lose | 196–392 | triangle | 0.72 | 0.66 | 0.165 | 0.119 | 0.52 |
| tap | 660 | sine | 0.05 | 0.60 | 0.150 | 0.108 | 0.58 |
| hurt | 165–440 | sawtooth | 0.22 | 0.68 | 0.170 | 0.122 | 0.76 |
| checkpoint | 659–880 | sine | 0.30 | 0.60 | 0.150 | 0.108 | 0.59 |
| switch | 220–440 | square | 0.14 | 0.52 | 0.130 | 0.094 | 0.50 |
| key | 1175–1568 | triangle | 0.26 | 0.70 | 0.175 | 0.126 | 0.70 |
| stomp | 160–300 | triangle | 0.14 | 0.70 | 0.175 | 0.126 | 0.40 |

Phone peaks sit in one band, 0.40–0.76 (ratio 1.9×). No single sound
clips: worst absolute peak 0.180 at max volume.

### Dikkat mili, fix kiya (SFX)

- **stomp** glided 300 → **90 Hz**. At equal gain its phone level fell
  0.42 → 0.07 across the glide; the tail was inaudible and the thump
  sounded shorter than written. Fix: glide ends at **160 Hz**
  (phone level 0.16 at equal gain, 2.4× the old tail).
- **door** glided 196 → **147 Hz**, just under the floor (envelope
  there is already tiny, so impact was negligible). Fix: **150 Hz**,
  so the invariant "every SFX freq/freqEnd ≥ 150 Hz" holds exactly.
- hurt (440 → 165 Hz, sawtooth) was checked and left alone: rich
  harmonics keep its phone level at 0.46 even at the glide end.

## Music — measured

Melody gain 0.32, bass gain 0.22 (triangle), through musicGain
(musicVolume × 0.5) and the master cap.

| loop | line | midi | freq (Hz) | beats <150 Hz | phone level |
|---|---|---|---|---|---|
| gali-dhun | melody (square) | 69–79 | 440–784 | 0% | 0.31–0.35 |
| gali-dhun | bass | 60–67 | 262–392 | 0% | 0.11–0.17 |
| mela-dhun | melody (triangle) | 72–84 | 523–1047 | 0% | 0.30–0.32 |
| mela-dhun | bass | 60–69 | 262–440 | 0% | 0.11–0.19 |
| pahad-dhun | melody (sine) | 67–76 | 392–659 | 0% | 0.25–0.31 |
| pahad-dhun | bass | 53–57 | 175–220 | 0% | 0.06–0.09 |

### Dikkat mili, fix kiya (music) — sabse badi dikkat

Bass lines were written at midi 41–57 (87–220 Hz):

- **pahad-dhun bass was 100% under 150 Hz** (87–110 Hz), phone level
  0.020–0.029 against melody 0.25–0.31 — about **21 dB down, gone**.
  On a phone the loop was melody-only.
- gali-dhun bass: 38% of beats under 150 Hz, phone level 0.037–0.071.
- mela-dhun bass: 42% of beats under 150 Hz, phone level 0.037–0.085.

Fix: **every bass line up one octave** (+12 semitones, table above).
Harmony is unchanged, bass stays below each melody register, phone
level rises ~3× (pahad 0.06–0.09). Trade-off, stated honestly: on
headphones or a big speaker the bass is less deep than originally
written. Kheluma is phone-first, so audibility wins. Pahad bass is
still the quietest line (175–220 Hz triangle) — audible under the
model, but the first thing to check by ear on a real phone.

## Overlap — ek saath bajne par

Summed-envelope peaks, worst case same tick, max volume
(master 0.25; music worst case = (0.32+0.22) × 0.5 × 0.25 = 0.068):

| stack | absolute peak |
|---|---|
| loudest single SFX (win) | 0.180 |
| win + music | 0.247 |
| coin+stomp+hurt | 0.475 |
| coin+checkpoint+key+tap | 0.605 |
| win+coin+key+checkpoint+door | 0.810 |
| loudest 5 SFX + music | 0.943 |
| loudest 6 SFX (no music) | **1.040 — past clipping on paper** |
| all 11 SFX | 1.730 |

Realistic stacks are safe. Six-plus loud sounds on the exact same
tick at max volume could clip. Fix: `ensureContext()` now inserts a
limiter-style `DynamicsCompressor` between master and destination
where the browser provides one (threshold −12 dB = 0.25, knee 0,
ratio 20, attack 3 ms, release 250 ms). Normal play (single sound +
music ≈ 0.25) passes untouched; only stacked peaks are caught.
Guarded: contexts without it — test fakes, old browsers, or a
throwing factory — connect master directly to destination, exactly
as before. The limiter's actual sound is, like everything here,
**untested on a real device**.

## What was NOT changed

- No gains rebalanced (Wave 5 band still holds), MAX_VOLUME and
  DEFAULT_VOLUME unchanged, durations unchanged, melodies unchanged.
- BOARD / LEDGER / README / index / service worker / strings untouched.

## Sach (honest status)

- Model, not measurement: fc = 350 Hz is a stated assumption for a
  small speaker; real phones vary roughly 300–600 Hz. The ≥150 Hz
  floor and octave-up bass are robust across that range; exact dB
  numbers are not.
- **Real phone speaker UNTESTED** — needs a human ear, ideally
  pahad-dhun bass and stomp first. Users 0, revenue ₹0.
