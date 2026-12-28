# Board weekly snapshot cron — setup taiyaari (Wave 21, Task 170)

`tools/board-weekly-snapshot.mjs` ko asal scheduled cron job banane ki
taiyaari: exact job spec, lagane se pehle checklist, two-key approval
gate, pehle manual run ka proof, aur rollback. Tool ke sach ke niyam
`docs/BOARD-WEEKLY-SNAPSHOT.md` mein hain, chalane ka runbook
`docs/WEEKLY-SNAPSHOT-CRON.md` mein hai; ye file sirf **cron lagane
ke faisle** ke liye hai.

> **Sach: cron abhi laga NAHI hai.** Is doc ke likhne tak koi scheduled
> job create nahi hua, koi crontab line nahi lagi, aur ye doc lagne ka
> daava nahi karta. Neeche ki spec sirf prastaav hai — asal mein lagana
> Kunal + Captain650 ke two-key approval ke baad hi hoga (neeche gate
> dekho). Tab tak snapshot haath se chalta rahega, runbook ke hisaab se.
>
> Sach abhi (2026-12-28): users **0**, revenue **₹0**, cost **₹0**.
> Is taiyaari ke dauraan sirf read-only dry-run chala:
> `Board weekly snapshot dry-run unchanged: 2026-W53,2026-12-28,162,0,0,0`,
> exit 0, file nahi likhi gayi. CSV mein kul 1 row hai.

## Exact cron job spec (prastaav — approval ke baad hi bane)

Ye spec ek **scheduled agent job** (Muse cron) ke liye hai, system
crontab ke liye nahi. Dono ek saath kabhi mat lagao — script
idempotent hai isliye duplicate row to nahi banegi, lekin ownership
aur report ka sach dhundhla ho jayega. Agar boss crontab wala raasta
chune, to ye spec dobara approve hogi.

| Field | Exact value |
| --- | --- |
| Proposed job id / naam | `kheluma-board-weekly-snapshot` |
| Platform internal id | Job bante waqt platform jo id de, wo approval record mein is naam ke saath likho; duplicate check dono se hoga |
| Schedule | Har **Ravivaar (Sunday) 21:00 Asia/Kolkata** — cron expression `0 21 * * 0`, timezone `Asia/Kolkata` (UTC nahi) |
| Owner / operator | Muse (boss) — job chalana, report lena, fail par action lena usi ka kaam hai |
| Approvers (owner se alag) | Kunal + Captain650 (co-boss), two-key — neeche gate dekho |
| Working directory | `~/workspace/100000-agents/repo` (is machine par; dusri machine ho to clone root approval mein confirm karke badlo) |
| Command | `node tools/board-weekly-snapshot.mjs` — koi flag nahi, khaaskar `--date` / `--csv` override kabhi nahi |
| Attempts | Ek attempt per schedule; auto-retry loop nahi (retry ka faisla boss ka, usi Ravivaar raat 24:00 IST se pehle) |
| Report | Har run ka chhota report boss ko; fail ho to usi raat Kunal + Captain650 ko. Success ki line weekly board report mein jayegi, alag ping nahi |
| Status abhi | **Not created** — disabled job bhi maujood nahi hai |

Schedule Ravivaar 21:00 kyun:

- ISO week Somvaar 00:00 IST par badal jati hai. Ravivaar raat ka run
  week ke aakhir ke verified numbers usi week ki row mein rakhta hai,
  aur fail ho to theek karke dobara chalane ke liye usi raat ~3 ghante
  bachte hain.
- `docs/BOARD-WEEKLY-SNAPSHOT.md` ka Somvaar 09:00 example nahi chuna:
  wo nayi week ki row week ke shuru ke numbers se banata hai aur
  pichli week ke final numbers kabhi capture nahi hote.
- `docs/WEEKLY-SNAPSHOT-CRON.md` ka roz-raat 23:55 option script ke
  liye sabse mazboot hai, lekin agent job ke roop mein roz ka run
  report-shor aur roz badalti hui uncommitted CSV deta hai. Hafte mein
  ek run is kaam ke liye kaafi hai; beech week mein numbers chahiye
  hon to haath se wahi command chalao, row usi week ki update hogi.

Ek zaroori sach working directory ke baare mein: is machine par
`~/workspace/100000-agents/repo` git repo **nahi** hai — public git
source alag push-staging copy hai. Cron sirf `repo/` ki
`docs/board-weekly-history.csv` badlega. Us change ko review karke
public repo tak sync/commit/push karna boss/coordinator ka alag,
aam-review wala step hai; cron khud copy, commit ya push **kabhi**
nahi karega. Jab tak sync na ho, public history purani dikhegi — ye
gap report mein saaf likha jayega, chhupaya nahi jayega.

### Job body draft (approval ke liye exact shabdon mein)

Neeche ka body jaisa hai waisa hi job mein jayega. Ek shabd bhi badle
to two-key approval dobara lagega.

```text
Tum Kheluma board weekly snapshot cron ho (job: kheluma-board-weekly-snapshot).
Kaam sirf itna hai: is Ravivaar ki ISO week ki verified board row
docs/board-weekly-history.csv mein rakhna.

1. Working directory ~/workspace/100000-agents/repo mein jao.
2. Pehle read-only check chalao:
   node tools/board-weekly-snapshot.mjs --dry-run
   Exit code aur stdout ki ek line note karo.
3. Dry-run exit 0 ho tabhi asal run chalao:
   node tools/board-weekly-snapshot.mjs
   Koi flag mat lagao — --date aur --csv override mana hai.
4. Asal run ke baad dobara --dry-run chalao; `unchanged` aana chahiye.
   CSV ki aakhri row bhi padho: cat docs/board-weekly-history.csv
5. Sirf docs/board-weekly-history.csv badal sakti hai. BOARD.md,
   LEDGER.md, README.md ya koi aur file mat chhuo. CSV haath se edit
   mat karo. Board inconsistent ho (exit 1) to board khud theek mat
   karo — error line report karo, boss theek karega. Backfill kabhi
   nahi: guzri week ki row banana mana hai.
6. Commit, push ya push-staging sync mat karo. CSV badli ho to wo
   change boss ke review/sync ke liye chhodo aur report mein saaf
   likho ki sync baaki hai.
7. Report boss ko do, in fields ke saath: run ka date/time (IST),
   dry-run exit + line, asal run exit + stdout line, action
   (added/updated/unchanged), CSV ki nayi/aakhri row, kul rows,
   badli hui files (sirf CSV ya koi nahi), aur "commit/push: nahi
   kiya". Fail ho to stderr ki error line jaisi hai waisi do, aur
   likho ki CSV nahi badli (script fail par kuch nahi likhta; phir
   bhi aakhri row padhkar confirm karo). Fail ki report usi raat
   Kunal + Captain650 tak bhi jayegi.
8. Sach ke numbers board se hi aayenge. Users/revenue/cost 0 hon to
   row aur report mein 0 hi rahega — koi estimate, koi sajawat nahi.
```

## Lagane se pehle checklist

Har item check karke approval record mein tick karo; ek bhi baaki ho
to job mat banao.

- [ ] Two-key approval mil gaya hai (neeche gate) — exact is spec aur
      exact is body par, shabdon ke reference ke saath record hai.
- [ ] Duplicate job nahi hai: scheduled jobs ki list mein
      `kheluma-board-weekly-snapshot` naam/id search kiya, kuch nahi
      mila; system crontab mein bhi is script ki koi line nahi hai
      (sirf padhkar check, kuch badla nahi).
- [ ] Working directory sahi hai: `~/workspace/100000-agents/repo`
      maujood hai aur wahi copy hai jismein board files taaza hain.
      CSV change ka push-staging sync raasta boss ko pata hai.
- [ ] Node milta hai: usi environment mein `node --version` chala aur
      version record hai (cron ka PATH chhota hota hai; zaroorat ho to
      body mein `which node` ka pura path approval ke saath likho).
- [ ] Board consistent hai: `node tools/check-board.mjs` exit 0 deta
      hai. Board toota ho to pehle board theek karo, cron baad mein.
- [ ] CSV ki haal ki haalat record hai: `cat
      docs/board-weekly-history.csv` ka output approval record mein
      hai, taaki pehle cron run ke baad badlav saaf dikhe.
- [ ] Pehle manual run ka proof ho gaya hai (neeche wala section) —
      script haath se sahi chalta hai, ye saboot approval se pehle
      maujood hai.
- [ ] Timezone confirm hai: job spec mein `Asia/Kolkata` likha jayega,
      machine/platform ka default timezone jo bhi ho. Schedule
      Ravivaar 21:00 IST hai, UTC mein badla hua nahi.
- [ ] Report ka raasta confirm hai: boss ko har run ka report, fail
      par usi raat Kunal + Captain650 ko — channel approval mein
      naam se likha hai.
- [ ] Rollback ka owner aur tareeka pata hai (neeche section), aur
      job band karne ke liye kisi aur ki permission ka intezaar nahi
      karna padega.

## Approval gate — Kunal + Captain650 two-key

Cron lagana public-history ko chhoota hai (weekly row sach ka record
hai), isliye ye two-key faisla hai:

1. **Kunal ki explicit haan** — exact schedule (Ravivaar 21:00 IST),
   owner (Muse boss), aur upar wale body draft par. Purani aam
   permission ("full access", "kaam karte raho") is gate ke liye
   kaafi **nahi** hai; haan isi spec ke liye honi chahiye. Chuppi
   haan nahi hai.
2. **Captain650 (co-boss) ka PASS** — usi exact spec aur body par.
   Captain650 koi badlav maange to badlav karke dono keys dobara lo.
3. **Record:** dono approvals ka date/time (IST), shabdon ka reference
   (chat/message), spec ki pehchan (ye file + schedule + body), aur
   checklist ke ticks ek jagah likho. Koi nakli signature ya andaze
   se "approve ho gaya hoga" nahi chalega.
4. **Ek key mile, dusri na mile** to cron **nahi** lagega. Snapshot
   haath se chalta rahega; gate dobara tabhi khulega jab dusri key
   asal mein mile. Kisi ko baar-baar yaad dilakar haan nikalwana bhi
   nahi hai — ek baar saaf prastaav, phir intezaar.
5. Approval ke baad bhi owner (Muse) hi job banayega aur turant
   verify karega ki bani hui job ke fields spec se exact milte hain
   (naam, schedule, timezone, owner, body). Ek bhi field alag ho to
   job band karke pehle theek karo, chalne mat do.

## Pehle manual run ka proof kaise milega

Do alag saboot chahiye — script ka, aur phir job-body ka. Dono ke
bina cron ko "chal raha hai" nahi kaha jayega.

### A. Script ka manual proof (approval se pehle)

Operator haath se, repo root se, ye chalaye aur output jaisa hai waisa
approval record mein rakhe:

```sh
node tools/check-board.mjs
node tools/board-weekly-snapshot.mjs --dry-run
node tools/board-weekly-snapshot.mjs
node tools/board-weekly-snapshot.mjs --dry-run
cat docs/board-weekly-history.csv
```

Pass ke nishan:

- Har command exit 0; asal run ki line `added` / `updated` /
  `unchanged` mein se ek saaf bole, row ke numbers verified board se
  milein (ledger/users/revenue/cost).
- Dusra dry-run `unchanged` bole — matlab CSV board ke saath taaza
  hai aur duplicate week row nahi bani (kul rows ki ginti pehle se
  zyada se zyada ek badhi ho, wo bhi sirf nayi week par).
- Sirf `docs/board-weekly-history.csv` badli ho; koi aur file nahi.
  (`repo/` git nahi hai, isliye yahan `git diff` nahi chalega —
  saboot stdout lines + CSV ka pehle/baad ka output hai. Git clone
  mein ho to `git diff -- docs/board-weekly-history.csv` bhi rakho.)

Fail ho (exit 1 board/CSV/IO, exit 2 usage) to cron ki taiyaari wahin
rukegi: pehle wajah theek karo (`docs/WEEKLY-SNAPSHOT-CRON.md` ki
fail table dekho), phir manual proof dobara. CSV haath se "theek"
karke proof pass mat karo.

### B. Job-body ka proof (approval aur job banne ke baad)

1. Job bante hi uski listing/spec wapas padho: naam
   `kheluma-board-weekly-snapshot`, schedule Ravivaar 21:00
   `Asia/Kolkata`, owner Muse, body shabdon mein wahi jo approve
   hua. Ye **banne** ka saboot hai, chalne ka nahi — report mein
   dono alag likho.
2. Platform manual trigger deta ho aur dono approvers raazi hon, to
   ek manual trigger chalakar body ka saboot usi din le lo. Usi week
   mein chalega isliye action `updated` ya `unchanged` aayega,
   duplicate row nahi banegi — yahi ummeed hai, ghabrana nahi.
   Manual trigger na mile ya approval na ho, to pehla saboot pehle
   scheduled Ravivaar run se milega; tab tak "cron laga hai, pehla
   run baaki hai" hi sach hai.
3. Pehle scheduled run ke baad evidence packet boss ke paas ho: run
   ka timestamp (IST, Ravivaar ~21:00), exit code, stdout ki line,
   CSV ki row, baad wala dry-run `unchanged`, aur sync ki haalat
   (CSV change push-staging gaya ya baaki hai). Packet na mile to run
   hua hi nahi mana jayega, chahe schedule laga ho.

## Rollback

Cron galat chale, shor kare, ya dono approvers mein se koi band karne
ko kahe — rollback turant, bina bahas:

1. **Job band karo:** `kheluma-board-weekly-snapshot` ko disable ya
   remove karo (platform jo deta ho), phir jobs list mein wapas
   dekhkar confirm karo ki wo disabled/gayab hai. Sirf "band kar
   diya" bolna kaafi nahi, listing ka saboot rakho.
2. **CSV ko haath mat lagao:** cron se bani row verified board se aayi
   hai; rollback ke naam par sach ki row delete karna history mitana
   hai. Row galat saabit ho (board hi galat tha) to sudhaar boss ke
   review se alag, saaf record ke saath hoga — chupchaap edit nahi,
   aur guzri week ki row dobara likhna/backfill phir bhi mana hai.
3. **Scope check:** dekho cron ne CSV ke alawa kuch badla to nahi.
   Badla ho to wo body se deviation hai — Kunal + Captain650 ko usi
   din report karo, kya badla aur kyun, aur sudhaar unke faisle se.
4. **Manual raasta wapas:** snapshot haath se chalta rahega
   (`node tools/board-weekly-snapshot.mjs`, runbook ke hisaab se).
   Rollback ke dauraan koi poori week nikal jaye to wo week history
   mein khaali rahegi — baad mein backfill nahi hoga, khaali week hi
   sach hai.
5. **Dobara lagana** ho to ye poori taiyaari phir se: checklist,
   manual proof, aur two-key approval naye sire se. Purani approval
   dobara istemal nahi hogi.

## Fail ya miss ho to (sankshep)

Poori table `docs/WEEKLY-SNAPSHOT-CRON.md` mein hai; cron ke liye
itna yaad rakho: exit 0 = theek (`unchanged` bhi safalta hai),
exit 1 = board inconsistent / CSV malformed / IO fail — CSV nahi
badli, boss board theek karke usi Ravivaar raat 24:00 IST se pehle
haath se dobara chalaye, warna week khaali rahegi; exit 2 = usage
galti, matlab body/command galat hai — job band karke pehle spec
theek karo. Koi bhi fail chhupaya nahi jayega; error line report mein
jaisi hai waisi jayegi.
