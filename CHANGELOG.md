# Changelog / बदलावों की सूची

Kheluma ke sab bade badlaav yahan likhe jaate hain.
All notable changes to Kheluma are recorded here.

Format [Keep a Changelog](https://keepachangelog.com/) jaisa hai.
Version number tabhi "released" mana jaayega jab
[`docs/RELEASE-CHECKLIST.md`](docs/RELEASE-CHECKLIST.md) ke gate pass hon
aur boss/co-boss review mein release ko PASS mile. Tab tak har version
**unreleased / draft** hai — tareekh aur daave imaandaari se likhe gaye hain.

Honest board: users 0, revenue ₹0, cost ₹0. Ledger: 357/100,000 PASS
(Waves 1–59; Wave 9 tasks 104/106/107 deferred, not counted). Detail: [`docs/LEDGER.md`](docs/LEDGER.md),
[`docs/BOARD.md`](docs/BOARD.md).

## [Unreleased]

### Wave 59 — export CSS import/sfx music zombie/share chipka/dialog focus/docs stale sweep (tasks 356–360 PASS, 2026-12-29)
- Export CSS @import/url() kinare escaped/scheme/protocol-relative external scan se nikal jaate the — CSS-aware scan fix, asal style hissa byte-identical; sfx music zombie FIFO queue fix (beech-mein mute/stop/switch aadhi state overwrite karta tha) awaaz UNTESTED; share chipka viram/dash/date/prefix roop fix kata/badla kabhi nahi khulta CRC pin barkarar; dialog focus QR/share/card/export kinare fix hash pin barkarar; docs stale sweep Wave 57/58 supersede notes + guard sakht. Shell headroom 51.1 KiB cap nahi badhaya total 868.9 KiB initial 598.6 KiB gzip-sum 177.7 KiB, export pin 106 KiB nahi badhaya (demo 93,651 B 91.5 KiB, largest 95,738 B 93.5 KiB pin se 12,806 B neeche), load raw 584,126 B gzip 167,296 B. Real phone UNTESTED, pilot gate 0/10. Users 0, revenue ₹0.

### Wave 58 — export CSS uppercase/sfx music voice/share chipka/dialog Escape/retrospective (tasks 351–355 PASS, 2026-12-29)
- Export CSS uppercase kinare 1 bug fix (uppercase @IMPORT external scan se nikal jaata tha, ab fail-closed) asal style hissa byte-identical; sfx music voice tick timer throw par zombie dhun fix awaaz UNTESTED; share chipka ank/viram/5-6 ank/ank+shabd/do-bare-chipke fix kata/badla kabhi nahi khulta CRC pin barkarar; dialog Escape focus-bahar/repeat/modal-trap/opener-gaya/koi-focusable-nahi fix hash pin barkarar; Wave 56–57 retrospective gate 0/10 sach. Comment condense se shell headroom 50.2 KiB cap nahi badhaya total 869.8 KiB initial 605.3 KiB gzip-sum 181.1 KiB, export pin 106 KiB nahi badhaya (demo 93,573 B 91.4 KiB, largest 95,660 B 93.4 KiB pin se 12,884 B neeche), load raw 590,921 B gzip 170,720 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 57 — export CSS layer/sfx voice/share numbering/focus trap/docs stale sweep (tasks 346–350 PASS, 2026-12-29)
- Export CSS @layer kinare 2 bug fix (editor-only named layer girne se precedence flip — khaali named layer order rakhe; uppercase at-rule prune/dedup se bahar the) asal style hissa byte-identical; sfx voice cap kinare suspended dhun par music voice baadh fix awaaz UNTESTED; share numbering roop (dot-ke-baad segment, bina-space chipki numbering) fix kata/badla kabhi nahi khulta CRC pin barkarar; focus trap kinare (do dialog stack, koi focusable nahi, card Escape, modal mein card focus) fix hash pin barkarar; docs stale sweep Wave 55/56 supersede notes + guard sakht. Export minify shrink (const→let region-safe, undefined→void 0) se pin 106 KiB nahi badhaya (demo 93,573 B 91.4 KiB, largest 95,660 B 93.4 KiB pin se 12,884 B neeche), shell headroom 51.0 KiB cap nahi badhaya total 869.0 KiB initial 603.6 KiB gzip-sum 181.0 KiB, load raw 589,205 B gzip 170,631 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 56 — export CSS/sfx crash/share ank/input focus/retrospective (tasks 341–345 PASS, 2026-12-29)
- Export CSS prune kinare 6 bug fix (functional-pseudo editor rule, comment compound descendant, @layer precedence dedup, @keyframes takraav, escape scan, @starting-style) style hissa byte-identical; sfx crash 7 bug fix (never-throw API, per-note cleanup, 32-note voice cap, band AudioContext recovery, mute race) awaaz UNTESTED; share ank ~250 roop mile-jula numbering/keycap/combining viram/underscore separator fix kata/badla kabhi nahi khulta CRC pin barkarar; input focus 7 bug fix (Space/Enter holder, ARIA dabba hijack, card focus chori/yank, QR Tab trap, export card focus) hash pin barkarar; Wave 54–55 retrospective gate 0/10 sach. Comment condense se shell headroom 64.1 KiB cap nahi badhaya total 855.9 KiB initial 598.6 KiB gzip-sum 179.5 KiB (gzip cap 230→220 re-tighten), export pin 106 KiB nahi badhaya (demo 94,090 B 91.9 KiB, largest 96,177 B 93.9 KiB pin se 12,367 B neeche), load raw 584,016 B gzip 169,091 B (load gzip budget 200→195 re-tighten). Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 55 — export shrink/degraded sfx/share lipi/input shortcut/docs stale sweep (tasks 336–340 PASS, 2026-12-29)
- Export shrink 12,689 B (CSS editor-selector prune/arrow paren/strings ROWS lang-fold), demo 89.4 KiB largest 91.5 KiB pin 106 KiB nahi badhaya external 0 hash identical; degraded sfx partial object mari file/play-time crash/module-level toota sfx teeno parat fix degraded+notice+heal; share lipi ~300 roop sab 66 Nd ank-block + 30 Bharatiya lipi fix kata/badla kabhi nahi khulta CRC pin barkarar; input shortcut right/middle pointerup/IME/preventDefault throw/kharab getter/focus hold fix hash pin barkarar; docs stale sweep Wave 53/54 supersede notes + guard sakht mutation proof 7/7. Validator/storage dedupe + comment condense se shell headroom 53.8 KiB cap nahi badhaya total 866.2 KiB initial 607.3 KiB, load raw 592,308 B gzip 174,589 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 54 — export shrink/degraded cache/share encoded/input blur/retrospective (tasks 331–335 PASS, 2026-12-29)
- Export shrink 2,632 B (lang-fold/minifier/CSS rang/IIFE strict), demo 100.6 KiB largest 102.7 KiB pin 106 KiB nahi badhaya external 0; degraded cache css zehreela/createSfx non-function/kata source mari file teeno fix self-heal; share encoded markdown-escape/9 lipi ank/QP/unicode-space/keycap/entity fix kata/badla kabhi nahi khulta CRC pin barkarar; input blur pagehide/modifier/IME/lostpointercapture/unbind fix hash pin barkarar; Wave 52–53 retrospective gate 0/10 sach. Comment shrink se shell headroom 56.1 KiB cap nahi badhaya total 863.9 KiB initial 606.7 KiB, gzip cap 235→230 re-tighten, load raw 591,708 B gzip 174,815 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 53 — export degraded notice/share encoded/input holder/print p-band/docs stale sweep (tasks 326–330 PASS, 2026-12-29)
- Export degraded notice kinare: external-ref css/toota required module cache mein zehreela atak jaata tha, server theek hone par bhi retry fail — badSources se culprit cache khaali, self-heal; share encoded roop (%0B/%0C/%A0 ginati, percent-colon, fullwidth/unicode encoded, shabd-chipka bare, tehra-encoded wajah) fix, kata/badla kabhi nahi khulta CRC pin barkarar; input holder blur/visibility par daba atka, do ungliyan ek button par, primitive state throw — teeno fix hash pin barkarar; print p-band caption/table/select chhed synthetic band mutation proof asal print UNTESTED; docs stale sweep Wave 51/52 supersede notes + guard sakht. Comment condense shrink se shell headroom 52.5 KiB cap nahi badhaya total 867.5 KiB initial 615.3 KiB, export pin 106 KiB nahi badhaya (demo 102.7 KiB, largest 104.8 KiB), load raw 600,476 B gzip 179,619 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 52 — export degraded/share budget/sim snapshot/print basefont/retrospective (tasks 321–325 PASS, 2026-12-29)
- Export degraded 3 asal bug fix (degraded export chup tha, toota sfx stub/poora fail, comment-only css zehreela cache self-heal kabhi nahi — ab notice teeno bhasha + heal); share budget percent-encoded g1 aur g-space roop ginati se bahar the (doosra sahi game chhup jaata tha) + budget wajah sach, kata/badla kabhi nahi khulta CRC pin barkarar; sim snapshot keyboard+touch saajha holder (ek ka release doosre ka daba band karta tha) fix, hash pin barkarar; print basefont 5 chhed-parivaar synthetic band mutation proof asal print UNTESTED; Wave 50–51 retrospective gate 0/10 sach. Palette icons pixel-exact ~6.4 KiB chhote, shell headroom 52.5 KiB cap nahi badhaya total 867.5 KiB initial 615.4 KiB, gzip cap 240→235 re-tighten, export pin 106 KiB nahi badhaya (demo 101.3 KiB, largest 103.4 KiB), load raw 600,520 B gzip 179,551 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 51 — export runtime fail/share do-link/sim input boolean/print annotation/docs stale sweep (tasks 316–320 PASS, 2026-12-29)
- Export runtime fail 3 asal bug fix (200 HTML/partial module par tooti file safal download, optional sfx/css fail par poora export fail, retry par sab dobara fetch/do click do load — ab jaanch/degraded self-heal/per-module cache/timeout); share do-link encoded/QP aur Roman-chipka bare doosra link chhupa tha + king=g1. nishan bug + budget sab roop milakar, faisla CRC se kata/badla kabhi nahi khulta; sim input throwing/mutating getter hang aur keyboard/touch frozen state throw fix, hash pin barkarar; print annotation integration-point basefont/bgsound/isindex/frameset chhed synthetic band mutation proof asal print UNTESTED; docs stale sweep Wave 49/50 supersede notes + guard sakht. Shell comment condense headroom 51.6 KiB cap nahi badhaya total 868.4 KiB initial 617.8 KiB, export pin 106 KiB nahi badhaya (demo 100.9 KiB, largest 103.0 KiB), load raw 597,846 B gzip 179,314 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 50 — export stale/share paste aur/sim boolean/print cross-nested/retrospective (tasks 311–315 PASS, 2026-12-29)
- Export stale kinare 2 asal bug fix (runtime 404 par tooti HTML safal download, backup-note galat game par); share paste 164 roop jaanche 151 khule, do-link faisla CRC se (ek sahi + ek kata khulta hai, do alag sahi game par Hindi wajah), kata/badla kabhi nahi; sim boolean kharab maan (input/platform/HUD/won/rule count/switch rang) par jhoothi jeet/god-mode band, hash pin barkarar; print cross-nested 3 chhed synthetic band mutation proof asal print UNTESTED; Wave 48–49 retrospective gate 0/10 sach. Shell comment condense headroom 52.2 KiB cap nahi badhaya total 867.8 KiB initial 616.0 KiB, export pin 106 KiB nahi badhaya (demo 100.4 KiB, largest 102.4 KiB), load raw 595,979 B gzip 178,905 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 49 — export notice async fix/share paste aur roop CRC/sim seema boolean-container-platform-rules/print namespace cross-nested/docs stale sweep (tasks 306–310 PASS, 2026-12-29)
- Export notice async kinare fix (notice har raaste par sach, bhasha badalne par phir bane, purani warning saaf, duplicate ghoshna nahi); share paste aur roop (emoji/separator tukde judkar khulte hain) par har roop CRC+schema jaanch se hi khulta hai, kata/badla link kabhi nahi; sim seema kharab boolean/container/platform active/rules huge-array/context maan par hang/god-mode/jhoothi jeet band, hash pin barkarar; print namespace cross-nested svg/math parent namespace chhed synthetic band mutation proof asal print UNTESTED; docs stale sweep supersede notes + guard sakht (strings/CSV/headroom/deferred bandhe). Size re-naap initial 614.9 KiB total 868.2 KiB headroom 51.8 KiB cap nahi badhaya, export DCE slimRules se pin 106 KiB nahi badhaya (demo 100.0 KiB, largest 102.1 KiB, 160 KiB gate se ~58 KiB neeche), load raw 594,792 B gzip 179,552 B. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 48 — export signboard warning/share paste saaf/sim coord seema/print namespace/retrospective (tasks 301–305 PASS, 2026-12-29)
- Export par signboard kata/saaf/drop warning ab export karne wale ko teeno bhasha mein dikhti hai (pehle app warnings phenk deta tha), export file ke andar warning text nahi; share paste safai chat vaakya/wrapper/zero-width/URL-encoded/fullwidth roop kholti hai par kata/badla link CRC se kabhi nahi khulta; sim coord seema velocity/entity size/lives/timer/score/camera/theme kharab maan par hang/god-mode/amar band, hash pin barkarar; print namespace guard mglyph/foreign end tag/template seema chhed synthetic band mutation proof asal print UNTESTED; Wave 46–47 retrospective gate 0/10 sach. Shell comment condense + export-speed cache headroom 50.1 KiB cap nahi badhaya, export DCE shrink se pin nahi badhaya (largest 105.9 KiB, 160 KiB gate se ~54 KiB neeche). Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 47 — share landing/sim dt seema/print CDATA/signboard warning/docs sweep (tasks 296–300 PASS, 2026-12-29)
- Share landing 3 asal bug fix (boot par kharab-link message gayab, copy-paste mein bigda sahi link na khulna, save-fail unsaved kaam share link se gum); sim dt seema kharab coord/tileSize hang/freeze + timer 1-tick der + accumulator negative/NaN delta band, hash pin barkarar; print CDATA guard namespace element-stack se, chhed synthetic band mutation proof asal print UNTESTED; signboard kata/saaf/drop warning teeno bhasha user tak (import/share/editor), classification imaandaar; docs stale sweep guard header + supersede notes + guard sakht. Shell comment condense headroom 55.8 KiB cap nahi badhaya, export pin 104→106 KiB consciously (largest 105.6 KiB, 160 KiB gate se ~54 KiB neeche). Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 46 — signboard stored/play-mode load/print script escape/NaN seema/retrospective (tasks 291–295 PASS, 2026-12-29)
- Signboard stored safai (280 grapheme-safe cap, lone surrogate/non-string band); play-mode load 5 tarah ke stale bug fix (share-link hashchange, adoptGame safai, undo/redo play se bahar); print guard 7 chhed synthetic band mutation proof asal print UNTESTED; NaN seema sim/renderer hang + verify jhootha PASS samet kai bug fix; Wave 44–45 retrospective gate 0/10 sach. Shell comment condense headroom 56.4 KiB cap nahi badhaya, export pin 103→104 KiB consciously. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 45 — signboard clamp/select sync/print tokenizer/range seema/docs sweep (tasks 286–290 PASS, 2026-12-29)
- Signboard clamp grapheme-safe (display 280 + stored 120, truncated sach); select sync 2 asal bug fix (play mode project/import load, bogus value blank select); print tokenizer guard 7 chhed synthetic band mutation proof asal print UNTESTED; range seema 6 bug fix (NaN/Infinity seema bypass band); docs stale sweep size re-naap + supersede notes + guard sakht. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 44 — rule preview emoji/select sync/print meta/count range/retrospective (tasks 281–285 PASS, 2026-12-29)
- Rule text clamp grapheme-safe (ZWJ/flag/skin-tone/conjunct/combining poora bache ya poora gire); select sync 5 tarah ke stale/jhooth bug fix; print guard asal browser meta tokenizer model, Wave 43 ke 3 pin ulte, mutation proof asal print UNTESTED; count/range 3 seema bug fix; Wave 42–43 retrospective gate 0/10 sach. Shell comment condense headroom wapas cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 43 — rule preview/aria select/print charset/count form/docs sweep (tasks 276–280 PASS, 2026-12-29)
- Rule preview jaanch mein 4 asal bug fix — showText sandesh preview mein badal jaata tha, playSound English id bolta tha, cap par preview jhooth bolta tha, emoji clamp beech se kaat deta tha. Aria select jaanch — 4 stale bug fix (game badalne par select purane game ke, projects refresh chuna game mita deta tha, non-standard size jhooth, bhasha par rule-param reset; real screen-reader UNTESTED). Print charset guard — 8 chhed synthetic saabit karke band, meta x-user-defined = windows-1252 sudhaar, mutation proof, asal print UNTESTED. Count form — khaali rules ki jhoothi range copy fix. Docs stale sweep — Wave 41 supersede notes + size re-naap + guard sakht. Shell comment condense headroom 51.4 KiB cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 42 — rule dangling/lang aria/print encoding/count form/retrospective (tasks 271–275 PASS, 2026-12-29)
- Rule dangling jaanch mein 3 asal bug fix — preview dangling ref chupke se gira deta tha (ab wahi error bole jo add bolega), game badalne par picker purane game ke dangling choice dikhaata tha, pattern-galti par double error; hash pins barkarar. Lang aria jaanch gehri — 6 tarah ke bug fix (bhasha-select stale option, rule Jab/Toh Hinglish mein English, theme/music/size Hinglish label, user-text script-lang, tally page dynamic English line, feedback stale aria-live; real screen-reader UNTESTED). Print encoding guard — meta charset prescan/utf-16 alias/@charset/import/null-FFFD samet 9 chhed synthetic saabit karke band, mutation proof, asal page leak koi nahi, asal print UNTESTED. Count form CLI ke aage — remix validator ekvachan copy fix, baaki sahi pin. Wave 40–41 retrospective gate 0/10 sach. Shell comment condense headroom 50.4 KiB cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 41 — rule entity ref/lang aria/print escape/count form CLI/docs sweep (tasks 266–270 PASS, 2026-12-29)
- Rule entity ref jaanch mein asal bug fix — picker ka dangling when-ref error nigal jaata tha aur rule bina ref ke jud jaata tha, ab dono side ke errors laute hain, hash pins barkarar; lang aria jaanch mein 4 tarah ke bug fix (chhote English aria-label, bhasha par update na hone wale 13 aria-label, signboard Hinglish Devanagari label, palette hint galat button-naam — real screen-reader UNTESTED); print guard mein 8 naye escape/encoding chhed synthetic saabit karke band, mutation proof, asal print UNTESTED; count form CLI — 10 tools jaanche, 3 jagah ekvachan copy fix; docs stale sweep 9 fix + guard sakht. Shell comment condense headroom wapas cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 40 — entity id huge/lang guard naya page/print escaped/count form/retrospective (tasks 261–265 PASS, 2026-12-29)
- Entity id huge jaanch mein asal bug fix — editor 65..128-char id mint karta tha par rule entity-reference 64-char par rukta tha, rule schema-invalid hokar import par chupke se drop ho jaata tha, ab pattern entity cap tak, hash pins barkarar; lang guard naya page mutation proof — .HTML/.htm/symlink/script-lang/aria-label samet 7 chhed band, descriptor English span mitne ka bug fix (real screen-reader UNTESTED); print escaped kinare — escaped rang/!important/selector/@import chhed synthetic saabit karke band, mutation proof, asal print UNTESTED; count form aur jagah — 7 copy bug fix teeno bhasha jahan laagu; Wave 38–39 retrospective gate 0/10 sach. Shell comment condense headroom 51.3 KiB cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 39 — door id reuse/lang attribute sab pages/print layer/count form/docs sweep (tasks 256–260 PASS, 2026-12-29)
- Door id reuse jaanch mein asal bug fix — import/share se aayi huge id par naya darwaza rakhte hi editor infinite loop mein atak jata tha, ab BigInt + cap fallback, hash pins barkarar; sab 13 pages + export HTML ka lang attribute jaancha, 6 jagah fix (Hinglish lang="hi-Latn", English lang="en" — real screen-reader UNTESTED); print guard @layer ke 5 chhed synthetic saabit karke band (escaped/galat naam, @import layer() grammar, shart wali ghoshna, galat media query; mutation proof, asal print UNTESTED); count form sab jagah — tutorial/verify/import copy ekvachan fix teeno bhasha; docs stale sweep 7 fix + guard sakht. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 38 — door resurrect/card lang attribute/print cascade/Hindi ank copy/retrospective (tasks 251–255 PASS, 2026-12-29)
- Door resurrect gehri jaanch mein asal bug fix — openDoor ghost stale opened id saaf nahi karta tha, wahi id ka darwaza bina chaabi khula resurrect ho sakta tha, hash pins barkarar; card lang attribute jaanch mein 5 bug fix (tour ka invalid lang="hinglish" → hi-Latn, signboard user text script se lang, ek-tarfa rule text par asal bhasha ka lang — real screen-reader UNTESTED); print guard cascade aur sakht (shart-wala override/@layer/CSS var/:focus chhed band, mutation proof, asal page leak fix sirf print CSS mein — asal print UNTESTED); Hindi ank copy — rule vaakya ekvachan/bahuvachan count par sahi, teeno bhasha; Wave 36–37 retrospective gate 0/10 sach. Size dobara naap initial 613.7 KiB total 867.2 KiB cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 37 — card bhasha aur/door ghost aur/print guard CSS/warning count Hindi/docs sweep (tasks 246–250 PASS, 2026-12-29)
- Khula card bhasha kinare jaanch mein 2 asal bug fix (rule card Hinglish mein English sandesh + Hindi button/lang ulta; update banner bhasha badalne par focus node mar jaata tha — real phone/screen-reader UNTESTED); door ghost jaanch mein asal bug fix — rule openDoor ghost id reh jaati thi aur wahi id ka darwaza baad mein bina chaabi khula resurrect hota tha, ab guard + har-tick prune, hash pins barkarar; print guard ab asal CSS parser/cascade winner naapta hai (media leak, rang roop, variables, @import, inline style chhed band, mutation proof) aur asal page leak fix hue (asal print UNTESTED); rules warning Hindi kinare pin, copy bug nahi mila; docs stale sweep 8 fix + guard sakht. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 36 — khula card bhasha/door stacked/print guard/rules warning count/retrospective (tasks 241–245 PASS, 2026-12-28)
- Khula card bhasha badalne par purani bhasha mein atka tha — ab nayi bhasha mein re-render, content/state/focus bacha (real phone/screen-reader UNTESTED); door stacked gehri jaanch mein 3 bug fix (same-length swap index ko nahi dikhta tha, rule closeDoor band darwaza khol deta tha, ghost id prune), hash pins barkarar; print guard ab recursive auto-discovery — nayi page (subfolder samet) bina print CSS ke fail, mutation proof (asal print UNTESTED); rules warning count — contradictory warnings par invent sankhya band, sahmati ke baad hi number; Wave 34–35 retrospective gate 0/10 sach. Shell comment condense headroom 58.5 KiB cap nahi badhaya, export pin consciously 100→102 KiB. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 35 — door index/HUD live text/print contrast/rules warning copy/docs sweep (tasks 236–240 PASS, 2026-12-28)
- Door index gehri jaanch mein 3 bug fix (stacked 999 darwaze ~550ms/tick se ~2ms/tick, hash identical; rule closeDoor doorway pending-hold; mid-sim door add/remove); HUD live text jaanch mein 7 bug fix (duplicate announcement, validate stale, space-only jeet/haar chup — real screen-reader UNTESTED); print contrast guard sab 13 pages — safed-on-rang gayab risk aur halki lakeerein print CSS mein fix (asal print UNTESTED); rules warning copy — jhootha daava hata, sankhya+kaaran+action teeno bhasha; docs stale sweep — CREATOR-GUIDE 3→6 templates sach, size disk-naap. Shell headroom comment condense se 53.3 KiB, cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 34 — rules import kinare/HUD aria-live/checklist B&W/entities cap playtest/retrospective (tasks 231–235 PASS, 2026-12-28)
- Rules import kinare jaanch mein 3 bug fix (rule chup-chaap chhootta tha, notice nahi aata tha; warnings-cap mein rule-loss warning gum ho jaata tha); editor HUD aria-live har frame likhta tha — ab sirf badlaav par, keyboard/validate duplicate band (real screen-reader UNTESTED); checklist B&W print sim — day/score print CSS fix, tick-box 16pt, contrast majboor (asal print UNTESTED); entities cap playtest — 999 enemy + 999 door sim bahut slow tha, door index se ~10x fast, vyavhaar identical; Wave 32–33 retrospective gate 0/10 sach. Size dobara naap initial 614.1 KiB, total 869.2 KiB, cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 33 — entities cap copy/export darwaza/checklist print docs/rules cap/docs sweep (tasks 226–230 PASS, 2026-12-28)
- Entities cap copy jaanch mein 2 bug fix (keyboard par cap wajah announcement se overwrite hokar jhootha "रखा" screen-reader ko jaata tha; copy mein 2000 seema number teeno bhasha); export band darwaza gehri jaanch mein 2 bug fix (HUD aria-live har frame likha jaata tha, switch/rule darwaze par galat "चाबी लो" salah); pilot checklist print-test docs Hindi + page print bug fix (tick-box 16pt, clip guard, B&W rang, asal print UNTESTED); editor rules cap jaanch mein 3 bug fix (delete+re-add duplicate id se game invalid, import kaatne ka kram, rule chhootne ka tri-bhasha notice); docs stale sweep ~14 daave fix + guard sakht (nonzero users/revenue mana, size disk-naap). Shell headroom bachane comment condense, cap nahi badhaya. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 32 — pinch kinare/export haar-jeet copy/phone checklist print/memory leak/retrospective (tasks 221–225 PASS, 2026-12-28)
- Pinch/pan kinare jaanch mein 3 asal bug fix (mili ungliyan snap-back, rect badalne par jump, pan toggle beech-drag paint); export haar/jeet copy jaanch — haar copy editor ki thi, ab kaaran + asal restart naam teeno bhasha, band darwaze ka Hindi sandesh, jeet par share line, koi prize daava nahi; pilot phone checklist ek-page A4 Hindi printable (asal print UNTESTED); editor memory leak jaanch naapkar — entities/rules cap bug fix, baaki bounded prove; Wave 30–31 retrospective gate 0/10 sach. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 31 — shell headroom/pinch-pan/export play sim/phone checklist/docs sweep (tasks 216–220 PASS, 2026-12-28)
- Shell headroom wapas: comment condense se total 899.8 → 858.8 KiB (headroom 61.2 KiB), code identical, cap nahi badhaya; pinch/pan gehri jaanch mein 4 asal bug fix; export khel asal play sim — 6/6 templates jeet tak, external requests 0; pilot din phone checklist Hindi (10 jaanchen, UNTESTED sach); docs stale sweep + size pins. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 30 — export shrink/canvas tile/backup naam/Hindi guard/retrospective (tasks 211–215 PASS, 2026-12-28)
- Export runtime shrink: demo export 146,626 → 91,363 B (−37.7%), 160 KiB gate headroom ~15 → ~69 KiB, behaviour trace byte-identical, size budget pin (real phone UNTESTED); canvas tile coverage mein 3 asal bug fix (border mapping, resize par atka pan, pinch center drift); pilot backup file naam Hindi mein samjhaya page par, restore naam par nirbhar nahi — content jaanch, purana/badla naam bhi chalta hai (asal phone download UNTESTED); Hindi copy guard auto-discovery 679 entries tak badha, mutation proof, asal copy fix; Wave 28–29 retrospective gate 0/10 sach. Users 0, revenue ₹0.

### Wave 29 — boot guard/backup restore/drag gap/Hindi copy/perf remeasure (tasks 206–210 PASS, 2026-12-28)
- Har page ke liye boot crash guard test (12 pages, TDZ/import/fake-DOM boot, mutation proof); pilot backup restore adversarial jaanch mein aadha-restore bug fix (validate-pehle + rollback, galat-type reject, timestamp smuggling band); editor drag gap mein 3 asal bug fix (bada/chhota level galat tile, kinare-bahar gap, NaN stray line); Hindi copy audit ~63 fix + guard test; performance dobara naap — koi regression nahi, sim door-cache fix, naye size budgets, export runtime flag. Real phone UNTESTED. Users 0, revenue ₹0.

### Wave 28 — print-qr host allowlist/pilot backup/touch audit/template naam/retrospective (tasks 201–205 PASS, 2026-12-28)
- Print-QR ab sirf apni site (kunal650.github.io) aur localhost ke link ka QR banata hai, dusra host Hindi error ke saath reject (asal scan/print UNTESTED); pilot data backup page — teeno pilot tools ka data ek JSON file mein download/restore, galat file reject, data device par hi rehta hai (asal phone download UNTESTED); editor touch re-audit mein 6 asal bug mile aur fix hue, boot crash samet (real phone UNTESTED); templates ke Hindi/English naam-description sudhre, id nahi badli; Wave 25–27 retrospective gate 0/10 sach. Users 0, revenue ₹0.

### Wave 27 — reserve contact saaf/print-qr scheme/tracker-score-sheet/naam emoji/docs sweep (tasks 196–200 PASS, 2026-12-28)
- Reserve outreach pack se teesre paksh ke phone/email public repo se hataye (naam+website bache) + guard test; print-qr sirf https/http link ka QR banata hai, baaki scheme Hindi error ke saath reject (asal scan/print UNTESTED); pilot tracker se score-sheet CSV row copy hoti hai, anjaan khaane khaali rehte hain; editor naam emoji round-trip test mein 3 bug mile aur fix hue (bidi naam project corrupt karta tha, subdivision flag, tab-warning kaat); docs stale sweep + numbers guard badha. Users 0, revenue ₹0.

### Wave 26 — QR small-screen/autosave re-audit/pilot tracker/naam/security (tasks 191–195 PASS, 2026-12-28)
- Share QR chhoti screen par edge-to-edge + tap-to-zoom fullscreen (asal scan UNTESTED); autosave dobara audit mein 8 asal bug mile aur fix hue; pilot session time tracker Hindi (30-min gate, offline); game naam Hindi validation (emoji/ZWJ/grapheme, hidden-char reject); security dobara audit — koi High/Critical nahi, 8 findings fix (import size cap, export scan+CSP). Shell comment shrink + pilot-page modules editor-shell se alag gine, cap nahi badhaya. Users 0, revenue ₹0.

### Wave 25 — QR scan sim/error recovery/tutor FAQ/win share/retrospective (tasks 186–190 PASS, 2026-12-28)
- Share QR scan sim: 6 templates encode→independent decode exact, blur/noise/shift sim, asal phone scan UNTESTED; editor error-recovery audit mein 4 asal bug mile aur fix hue (autosave purana project overwrite, undo purana game, stale draft, memory-fallback chetaavni); pilot FAQ tutor version Hindi; jeet par ek-baar Hindi share prompt wired; Wave 22–24 retrospective gate 0/10 sach. Shell comment shrink se headroom wapas, cap nahi badhaya. Users 0, revenue ₹0.

### Wave 24 — keyboard test/share compression/pilot checklist/sound audit/docs sweep (tasks 181–185 PASS, 2026-12-28)
- Keyboard editor pura test (28 tests, text-input hijack + Flyer/Guardian variant fix, asal keyboard UNTESTED); share link compression frame v2 — templates ke link ~47% chhote, sab QR-fit, purane links chalte hain; pilot din checklist ek-page Hindi printable (asal print UNTESTED); sound mobile-speaker sim jaanch — bass octave upar, limiter (real phone UNTESTED); docs purane numbers sweep — 10 stale fix + guard test. Users 0, revenue ₹0.

### Wave 23 — load budget/score sheet/share warning/template balance/a11y (tasks 176–180 PASS, 2026-12-28)
- Editor load-time budget test asal boot graph par (~590KiB/650KiB, real phone UNTESTED); pilot session score sheet printable Hindi A4 (gate tick-box, consent/guardian, asal print UNTESTED); share link lamba warning do tier (QR >2,331 bytes, long >8,000 chars, hi/en/hinglish, HTML file salah); templates balance jaanch — 6/6 bot jeet, easy puddle 1-tile fix; accessibility audit fixes — form key hijack band, contrast, skip link, dialog focus, keyboard cursor (asal screen-reader UNTESTED). Shell comment shrink se headroom 23.7KiB, cap nahi badhaya. Users 0, revenue ₹0.

### Wave 22 — shell shrink/phone-sim/consent form/upload pack/retrospective (tasks 171–175 PASS, 2026-12-28)
- Shell lazy-load + asli shrink: total headroom 1.8KiB → 20.4KiB, initial 724,040→650,085B; bade map phone-sim test (throttle estimate, real phone UNTESTED); pilot recording consent Hindi form (guardian, mana par session phir bhi); demo video YouTube upload pack DRAFT (upload nahi, Kunal pass gate); Wave 19–21 retrospective gate 0/10 sach. Users 0, revenue ₹0.

### Wave 21 — validate speed/undo memory/progress indicator/print test/cron setup (tasks 166–170 PASS, 2026-12-28)
- validateLevel dense bada map warm median ~1995ms → ~168ms interleaved A/B (~12x, semantics byte-identical, 650-level differential fuzz 0 mismatch), diff-based undo 71.7KiB → ~50-105B per paint entry (cap 1000 par ~70MiB → ~52-102KiB), Hindi "जाँच हो रही है…" progress indicator, pilot invite print-test Hindi docs (asal print UNTESTED), board snapshot cron setup taiyaari docs (cron laga NAHI). Users 0, revenue ₹0, real phone UNTESTED.

### Wave 20 — weekly snapshot cron docs/thumbnail/pilot invite/big-map perf/README demo (tasks 161–165 PASS, 2026-12-28)
- Weekly snapshot cron runbook + pehla asal snapshot row, demo thumbnail PNG 1280x720, pilot invite ek-page Hindi PDF-ready HTML QR ke saath, bade map (48x16) performance test + measured docs (validateLevel >1s flag, real phone UNTESTED), README demo video section sach bina fake link (video repo/public link par nahi). Users 0, revenue ₹0.

### Wave 19 — captions/QR scan/share fallback/weekly snapshot/retrospective (tasks 156–160 PASS, 2026-12-28)
- Hindi SRT captions demo video ke liye, poster QR independent decode verify + phone-scan docs (UNTESTED), share card copy-link/manual fallback, weekly board snapshot script (cron schedule nahi), Wave 16–18 retrospective. Users 0, revenue ₹0.

### Wave 16 — jam demo/screenshots/SEO/tab warning/share notice (tasks 141–145 PASS, 2026-12-28)
- Theme-agnostic jam demo taiyaari (tools/jam-demo.mjs, validator PASS, koi submission nahi), asal-render itch draft screenshots, honest SEO meta (0 users, ₹0, early prototype), do-tab autosave warning, share-link expiry-nahi notice UI mein.

### Wave 13 — tutorial/help/sample/thumbnail/consent (tasks 126–130 PASS, 2026-12-28)
- 3 guided tutorial levels, Hindi help overlay har tool ke liye,
  sample-pack landing page (CC BY sach, zip build command),
  share thumbnail PNG generator, pilot consent+notes Hindi template.
  Users 0, revenue ₹0, real phone UNTESTED.

### Wave 11 — pilot-serving taiyaari (tasks 116–120 PASS, 2026-12-28)
- 5-minute Hindi pilot demo script (`docs/PILOT-DEMO-SCRIPT-HINDI.md`),
  tutor FAQ Hindi (`docs/PILOT-FAQ-HINDI.md`), offline classroom guide
  (`docs/OFFLINE-CLASSROOM-GUIDE.md`), local scorecard tally tool
  (`scorecard-tally.html`, defaults 0 — no fake data), README pilot
  status section. Users 0, revenue ₹0, replies awaited.

### Wave 10 — pilot-gate taiyaari (tasks 111–115 PASS, 2026-12-28)
- Phone-check one-page Hindi guide (`docs/PHONE-CHECK-HINDI.md`),
  printable pilot pack (`pilot-pack.html`: handout + tutor checklist +
  scorecard, zero external requests), follow-up timing plan
  (`docs/FOLLOW-UP-TIMING-PLAN.md`, plan only — nothing sent),
  themes/music real-device risk audit
  (`docs/THEMES-MUSIC-DEVICE-RISK.md`) with mute/stop now silencing
  already-scheduled music immediately, and an automated board/ledger
  consistency check (`tools/check-board.mjs`).
- Real phone still UNTESTED, pilot replies awaited, users 0, ₹0/₹0.

### Wave 9 — pilot-serving depth (tasks 101–103, 105, 108–110 PASS; 104/106/107 DEFERRED, 2026-12-28)
- 4 background themes (gali/haveli/mela/pahad), 3 chiptune music loops
  with volume/mute, level size options (chhota/beech/bada), enemy
  variants (udne wala flyer, bada rakshak guardian), custom HUD labels,
  custom win/lose text, template gallery theme/music preview.
- Deferred by co-boss pilot gate (scope expansion before pilot proof):
  multi-level games, power-ups, coin magnet/heart. Not counted.
- All settings validated in schema; share/JSON/HTML export parity tested.

### Wave 8 — bache frictions + naye templates (tasks 91–100 PASS, 2026-12-28)

- Template card ke do button saaf alag (गाइड के साथ शुरू करो vs
  रीमिक्स बिना गाइड), difficulty Hindi/Hinglish mein; board line ke
  neeche imaandaar-report explainer (number wahi); feedback form
  optional collapsed; help canvas ke paas collapsed, keyboard `?`
  ke liye pehle game select karna likha.
- 3 naye तैयार गेम: स्कूल की छत (आसान), मेले की रात (मध्यम,
  चाबी-दरवाज़ा), पहाड़ी रास्ता (कठिन, चलती प्लेटफ़ॉर्म) — teeno
  validator PASS zero error/warning, bot playability check pass.
  Gallery ab 6 templates ki, difficulty imaandaar, samay ESTIMATE.
- Touch button hinglish labels (Baayaan/Daayaan/Koodo).
- Wave 1–8 retrospective + pilot readiness checklist final
  (docs/RETROSPECTIVE-WAVE1-8.md), UNTESTED list imaandaar.
  Users 0, revenue ₹0, pilot replies awaited, real phone UNTESTED.

### Wave 7 — MEDIUM frictions + pilot reserve (tasks 81–90 PASS, 2026-12-28)

- Naya khaali game + naam badalna, palette sirf चीज़ रखो tool par,
  bhasha badalne par poori UI, मिटाओ se entity hatana (aakhri
  start/goal surakshit), rule हटाओ, error message Hindi mein,
  board ka sandesh baad mein badalna, ✋ घुमाओ one-finger pan.
- Pilot reserve outreach drafts + reply playbook taiyaar (docs only,
  kuch bheja nahi). Users 0, revenue ₹0, real phone UNTESTED.

### Wave 5 — quality audits + fixes (tasks 61–70 PASS, 2026-12-28)

- Novice audit (docs/NOVICE-AUDIT.md): first-visit→share ESTIMATE 7–15 min,
  17 frictions, top HIGH touch-buttons-at-bottom / tour below canvas /
  no zoom; creator guide rewritten against actual features.
- Hindi copy: 40 strings fixed, one term per thing (गेम, प्लेटफ़ॉर्म,
  लेवल जाँच, तैयार गेम, शेयर).
- Security: hostile-input caps (errors/warnings ≤100, entity id ≤128,
  pre-cap allocation bounded, exporter scan widened); error recovery:
  corrupt project no longer hides the list, quota/IDB failures get Hindi
  messages and graceful fallback.
- Performance: shell measured 519.2 KiB raw / 177.9 KiB gzip with
  regression caps; 320px mobile CSS fixes (48px targets, no overflow).
- Templates: Monsoon Gali unfair first-jump trap fixed (bot-verified);
  11 SFX loudness normalized. Pilot dry-run simulation doc (labelled,
  counts toward nothing).
- Coordinator re-ran full suite 533/533. Users 0, revenue ₹0, cost ₹0;
  pilot replies awaited, real-phone still UNTESTED.

### Wave 4 — earning-prep + export shrink (tasks 51–60 PASS, 2026-12-28)

- Export shrink: lexer-based JS/CSS minify at export time; bazaar template
  export 158.9 → 104.7 KiB (−34%), gate unchanged ≤160 KiB, zero external.
- Free sample pack (CC BY 4.0): 9 tiles, 10 sprites, 11 sound recipes,
  2 validator-PASS templates + zero-dep zip builder (zip not committed).
- Paid pack spec + itch.io page draft: DRAFT ONLY, not for sale, no page
  created; pricing plan unchanged, sale decision after pilot gate.
- Creator-guide video script outline, template gallery, QR print sheet
  (print-qr.html), issue templates, CONTRIBUTING + code of conduct,
  release checklist v0.1.
- Coordinator re-ran full suite 467/467. Users 0, revenue ₹0, cost ₹0;
  pilot replies awaited, real-phone still UNTESTED.

## [0.1.0] — unreleased / draft (Waves 1–3, 2026-12-28)

Ye v0.1.0 ka draft record hai, release ghoshna nahi. Pilot gate abhi
PENDING hai (0 creators) aur real low-end phone test abhi UNTESTED hai —
[`docs/RELEASE-CHECKLIST.md`](docs/RELEASE-CHECKLIST.md) dekho.

This is a draft record of v0.1.0, not a release announcement. The pilot
gate is still PENDING (0 creators) and the real low-end phone test is
still UNTESTED.

### Wave 1 — MVP platformer slice (tasks 1–30)

- Repo scaffold: MIT licence, Hindi/English README, `node:test` setup,
  project charter. Vanilla JS (ES modules) + Canvas 2D, zero dependencies,
  no build step.
- Game JSON schema v1 + validator with named error codes and size cap.
- Deterministic platformer simulation: run/gravity/jump (coyote time,
  jump buffer, variable jump), tile collision, one-way platforms.
- Canvas renderer (3 tile layers, camera, culling, parallax), keyboard
  input (arrows/WASD + jump), touch controls (≥48px targets).
- Editor: paint/erase/fill, 11 entity types, undo/redo, edit⇄play toggle.
- Gameplay: coins/score, lives, timer, win/lose, checkpoint respawn,
  key+door, switch, moving platforms, patrol/chase/stomp enemies.
- Hindi signboard cards aur Jab/Agar/Toh rule cards (whitelist
  interpreter, no `eval`).
- Level validator: reachability, key-before-door, spawn safety,
  soft-lock/unreachable report Hindi + English mein. Ye physics
  approximation hai, proof nahi.
- Autosave + project list (IndexedDB; real-browser persistence manual
  check baaki), sanitised JSON export/import round-trip.
- Share links (game URL hash mein; kholne par play + remix copy),
  single-file HTML export (zero external requests, offline khelta hai),
  PWA manifest + service worker, Hindi/English/Hinglish UI.
- 3 validator-passed templates with tutorials: Monsoon Gali, Haveli
  escape, Bazaar coin-run. WebAudio synth SFX with mute (zero audio files).
- Performance/accessibility gate measured ([`docs/PERF-GATE.md`](docs/PERF-GATE.md));
  real-phone FPS UNTESTED.
- Pilot pack: landing, creator guide, honest board, pilot scorecard.
- Coordinator re-ran full suite at wave end: 273/273 tests pass.

### Wave 2 — Hardening + pilot readiness (tasks 31–40)

- PNG icons (192/512, maskable) zero-dependency generator se; manifest update.
- Verify harness (`verify.html`) IndexedDB/PWA offline checks ke liye —
  UNTESTED-honest, asal device run baaki.
- Export player language Hindi/English/Hinglish; rule builder param form.
- Enemy gravity/walls, platform-wall aur door-on-player hardening.
- Validator mein moving-platform modelling (pose/slot BFS; phir bhi
  approximation hai, proof nahi).
- Share QR offline, apna encoder (koi library nahi); phone scan baaki.
- Accessibility: aria labels, reduced-motion, colour-blind-safe toggle.
- Pilot handout + tutor checklist (CC BY 4.0, safeguarding ke saath);
  community mod-ask drafts (drafts hi hain, bheje nahi gaye the us samay).
- Coordinator re-ran full suite at wave end: 348/348 tests pass.

### Wave 3 — Pilot-support hardening (tasks 41–50)

- 30-minute pilot session runbook (consent, safeguarding, minute script,
  scorecard guide, abort rules).
- First-session phone-check: FPS measurement (avg/p95) aur 48px
  tap-target check — UNTESTED-honest, auto-PASS nahi.
- First-run Hindi tour overlay (Hindi/English/Hinglish, reduced-motion aware).
- Template remix one-tap (deep copy, naya id, validator gate).
- Share-link play-first landing; hostile/invalid link par Hindi message.
- Export size regression gate: demo 157.0 KiB, templates ≤158.9 KiB,
  gate ≤160 KiB, zero external requests. Headroom patla hai (1.1 KiB).
- Validator Hindi/Hinglish fix-hint messages (57 codes).
- Offline PWA update prompt; keyboard-only editor path with aria
  announcements; local pilot feedback form (copy summary, koi server nahi).
- Coordinator re-ran full suite at wave end: 452/452 tests pass.

### Known limits / ज्ञात सीमाएँ (v0.1.0 draft)

- Real low-end phone par kuch bhi proven nahi hai: FPS, airplane-mode
  reload, IndexedDB persistence, QR scan, install prompt — sab UNTESTED.
- Pilot gate PENDING: 0 creators, koi paid commitment nahi, revenue ₹0.
- "Kheluma" working name hai; final trademark/domain/handle check baaki
  hai. Web/GitHub search legal clearance nahi hai.
- Validator physics approximation hai; moving platforms wait-for-pose
  model se jaanche jaate hain, enemies simulate nahi hote.
