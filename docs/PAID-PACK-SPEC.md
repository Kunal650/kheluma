# Paid Pack Spec — DRAFT ONLY / NOT FOR SALE

> **NOT FOR SALE. Draft only. अभी बिक्री के लिए नहीं है — यह सिर्फ़
> एक draft spec है।**
>
> No checkout, no payment link, no store listing, no sale setup of
> any kind exists for this pack, and none is to be created from this
> document. The contents below are a **plan**, not finished assets:
> most of them do not exist yet. Kheluma currently has 0 users and
> ₹0 revenue; this document promises no income to anyone.
>
> कोई checkout, payment link या store listing नहीं है, और इस
> document से बनाना भी नहीं है। नीचे की सूची **योजना** है, तैयार
> assets नहीं — ज़्यादातर चीज़ें अभी बनी ही नहीं हैं। खेलुमा के अभी
> 0 users और ₹0 revenue हैं; यह document किसी को कमाई का वादा
> नहीं करता।

## Pack / पैक

- **Name (working):** Hindi Platformer Creator Pack /
  हिन्दी प्लेटफ़ॉर्मर क्रिएटर पैक
- **Price in the locked plan: ₹499.** Pricing is already locked in
  the project plan (asset packs ₹199–₹499, bundle ₹999); this spec
  does **not** change pricing. ₹499 is the planned price for this
  pack, recorded here so the contents can be scoped against it —
  it is not a live price, because nothing is for sale.
  **Locked plan में दाम ₹499 है** (packs ₹199–₹499, bundle ₹999);
  यह spec दाम **नहीं बदलती**। यह live price नहीं है, क्योंकि कुछ
  भी बिक्री पर नहीं है।
- **For whom:** Hindi-first creators making 2D platformer games in
  Kheluma who want more art, sounds and ready levels than the free
  sample pack.
- **Format:** SVG tiles/sprites (text files, editable), WebAudio
  synth-parameter JSON for sounds (no audio files), Kheluma schema
  v1 template JSON levels, Hindi/English README and licence.
  Delivered as one zip, built by a zero-dependency script like
  `tools/build-sample-pack.mjs`. No DRM, no account check in files.

## Planned contents / योजनाबद्ध सामग्री (counts are spec targets)

सभी assets **original** होंगे — खेलुमा के लिए नए बने हुए, कोई copied
art/sound/level नहीं। गिनती spec के लक्ष्य हैं, तैयार माल नहीं।

All assets would be **original**, made for Kheluma — no copied art,
sounds, or levels. Counts are spec targets, not finished inventory.

### Tiles — 72 SVG (32×32)

8 Hindi theme sets × 9 tiles each (ids 1–9, same meaning as the
free pack: earth, one-way wood, grass, stone, brick, blue, golden,
purple, teal):

1. गाँव / Village
2. बाज़ार / Bazaar
3. हवेली / Haveli
4. बारिश गली / Monsoon lane
5. खेत-खलिहान / Farm fields
6. पहाड़ी / Hills
7. रेगिस्तान / Desert
8. रात का शहर / Night city

### Sprites — 60 SVG (64×64)

- 6 hero characters × 4 poses each (stand, run, jump, hurt) = 24
- 8 enemies × 2 poses each (patrol, chase/alert) = 16
- Pickups & objects: coin ×3 styles, key, door (closed + open),
  checkpoint diya (lit + unlit), goal flag, hazard ×3 (thorns,
  water puddle, broken glass), signboard, switch (off + on),
  moving platform plank, spring — 20

### Sounds — 60 synth recipes (JSON)

WebAudio parameter recipes in the same format as
`assets/sample-pack/sounds/sounds.json`, names extending the
`src/sfx.js` set: the 11 core sounds in 3 flavour variants each
(33), plus 27 extra event/UI sounds (spring bounce, splash, door
lock rattle, coin streak, countdown beep, level-start jingle,
game-over sting, button hover, page turn, success chime, …).
No audio files; parameters only.

### Template levels — 12 JSON

Kheluma schema v1 games, each required to pass the level validator
with no errors and no warnings before inclusion (same bar as the
free pack templates):

- 4 easy (first-game remix starters, Hindi signboards, tutorial
  steps in Hindi/English/Hinglish)
- 5 medium (key-door, switch + moving platform, timer runs)
- 3 hard (guard chase, tight jumps, coin-route challenges)
- Each with at least one Jab/Agar/Toh rule and Hindi-first naming.

### Text & guide

- 100 ready Hindi signboard lines (welcome, hint, joke, warning,
  victory) with English translations — copy-paste into signboards.
- Hindi creator guide (Markdown + printable HTML): how to remix a
  template, swap a theme set, tune sound parameters, and export /
  share a finished game. Written for first-time makers on phones.

### Total planned

72 tiles + 60 sprites + 60 sound recipes + 12 template levels +
100 signboard lines + guide. (Free sample pack, for comparison:
9 tiles + 10 sprites + 11 sounds + 2 templates.)

## Free sample vs paid pack / मुफ़्त सैंपल बनाम paid pack

|  | Free sample pack (exists) | Paid pack (this draft) |
| --- | --- | --- |
| Price | ₹0, free download | ₹499 planned, **not for sale** |
| Tiles | 9 (1 theme) | 72 (8 themes) |
| Sprites | 10 | 60 (poses, more enemies/objects) |
| Sounds | 11 core recipes | 60 recipes |
| Templates | 2 | 12, with tutorial steps |
| Signboard lines | — | 100 Hindi lines |
| Guide | README only | Full Hindi creator guide |
| Licence | CC BY 4.0 (attribution) | Commercial-use licence below |

The free pack stays free and CC BY 4.0 whatever happens with this
draft; the paid pack would add breadth (themes, poses, levels,
guide), not lock away anything the free pack already gives.

## Licence draft / लाइसेंस draft (not final, not legal advice)

This is a plain-language draft for planning. It is **not** a final
licence and **not legal advice**; it needs a proper review before
any sale, and the final text shipped in the pack is what would
count.

- **Commercial use in the buyer's games:** the buyer may use,
  modify and ship the assets inside games (and game pages/videos
  promoting those games) that they sell or monetise, with no
  per-copy royalty. खरीददार assets को अपने बेचे/कमाई वाले games के
  अंदर इस्तेमाल और बदलकर शामिल कर सकता है, बिना per-copy royalty।
- **No raw resale:** the buyer may not resell, redistribute, or
  give away the pack itself or its raw assets (SVG/JSON files, in
  whole or in substantial part), free or paid, and may not upload
  them to an asset store or file-sharing site. Pack या उसके raw
  assets को आगे बेचना/बाँटना मना है।
- **Original assets:** all assets are original work made for
  Kheluma; no third-party art, audio, fonts, or levels. If any
  asset is ever found to infringe, it will be replaced or removed
  in an update.
- **Attribution:** appreciated but not required inside a shipped
  game; required if assets are shown outside a game context (for
  example in a tutorial about the pack itself).
- **One buyer, their own projects:** the licence covers the
  buyer's own games, including games made with a small team where
  the buyer is the pack owner. It does not transfer to clients or
  other creators as a standalone asset licence.
- **No trademark rights:** buying the pack gives no rights to the
  Kheluma name or logo.
- **As-is:** assets are provided as-is, without warranty; updates,
  if any, are at the project's discretion. No income, sales, or
  audience outcome is promised to the buyer.

Note the deliberate difference from the free pack: free assets are
CC BY 4.0 (anyone may redistribute with credit), while paid-pack
assets would be commercial-use-in-games only, with no raw resale.

## Gate before any sale decision / बिक्री के फैसले से पहले की शर्त

**Pilot gate first.** No sale decision — and no checkout, listing,
or payment setup — until the Kheluma pilot gate passes:

- 10 creators try Kheluma,
- at least 7 of them publish a game in under 30 minutes,
- at least 3 share or remix a game,
- at least 2 come back for another session,
- at least 1 makes a real paid commitment (a genuine willingness
  to pay, not a survey answer).

पहले pilot gate: 10 creators, उनमें से ≥7 तीस मिनट से कम में game
publish करें, ≥3 share/remix करें, ≥2 वापस आएँ, और ≥1 असली paid
commitment दे। Gate pass हुए बिना बिक्री का फैसला नहीं होगा।

If the gate does not pass, this spec stays a draft and the pack is
not built for sale. If it passes, the sale decision is taken then,
separately — including final licence review, payment/payout setup
by the project owner, and honest pricing-page copy with no income
promise.

## Honest status / सच्ची स्थिति

- Users: 0. Revenue: ₹0. Nothing in this document changes that.
- This spec is planning paper only: **NOT FOR SALE, draft only.**
- No income is promised — to the project, or to any future buyer.
