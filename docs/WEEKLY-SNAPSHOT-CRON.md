# Weekly snapshot — cron-ready runbook (Wave 20, Task 161)

`docs/board-weekly-history.csv` mein har ISO week ki ek verified row
rakhne ka operator runbook. Tool ka design aur sach ke niyam
`docs/BOARD-WEEKLY-SNAPSHOT.md` mein hain; ye file sirf **chalane**
ke liye hai — exact command, schedule suggestion, kya update hota
hai, aur fail ho to kya karna hai.

> Sach abhi (2026-12-28): users **0**, revenue **₹0**, cost **₹0**.
> Pehla asal snapshot isi din chala: week `2026-W53` ki row pehle
> ledger 152 par thi, tool dobara chalane par usi week ki row latest
> verified board numbers se update hui — `2026-W53,2026-12-28,157,0,0,0`.
> Koi nayi/duplicate row nahi bani, koi number haath se nahi badla gaya.

> **Cron abhi laga NAHI hai.** Neeche schedule sirf suggestion hai;
> asal mein lagana boss ka faisla hai. Ye doc schedule lagne ka
> daava nahi karta.

## Exact command

Repo root se (koi dependency install nahi chahiye, sirf Node):

```sh
node tools/board-weekly-snapshot.mjs
```

Pehle bina likhe dekhna ho to:

```sh
node tools/board-weekly-snapshot.mjs --dry-run
```

Dono mein stdout par ek hi line aati hai, jaise:

```text
Board weekly snapshot updated: 2026-W53,2026-12-28,157,0,0,0 (usi week ki row latest numbers se update hui (duplicate week nahi bani); .../docs/board-weekly-history.csv mein kul 1 row)
```

`added` = nayi week ki row bani, `updated` = usi week ki row latest
verified numbers se badli, `unchanged` = sab wahi tha, kuch nahi likha.

## Schedule suggestion

Tool idempotent hai — ek ISO week = ek hi row, dobara chalane par
row sirf latest verified numbers se update hoti hai. Isi liye sabse
mazboot schedule **roz raat** ka hai: week ke aakhri din tak row
hamesha taaza rehti hai, aur beech mein ek din miss ho jaye to agla
run usi week mein khud theek kar deta hai.

```cron
CRON_TZ=Asia/Kolkata
55 23 * * * cd /path/to/kheluma && flock -n /tmp/kheluma-weekly-snapshot.lock node tools/board-weekly-snapshot.mjs >> board-weekly.log 2>&1
```

Kam se kam wala option — hafte mein ek baar, week khatm hone se pehle
(Ravivaar raat), taaki row week ke aakhir ke numbers dikhaye:

```cron
CRON_TZ=Asia/Kolkata
0 21 * * 0 cd /path/to/kheluma && flock -n /tmp/kheluma-weekly-snapshot.lock node tools/board-weekly-snapshot.mjs >> board-weekly.log 2>&1
```

Notes:

- `/path/to/kheluma` asal repo path se badlo. Cron ka `PATH` chhota
  hota hai — `node` na mile to `which node` ka pura path likho.
- `CRON_TZ` har cron implementation mein nahi hota; wahan machine ka
  timezone Asia/Kolkata hai ya nahi, pehle check karo. Tool date
  khud Asia/Kolkata se nikalta hai, lekin schedule ka din/ghanta
  machine timezone par chalega.
- `flock -n` do run ek saath takrane se rokta hai (dusra run chupchaap
  skip hoga, jo theek hai — agla run row update kar dega).
- Log file `board-weekly.log` badhti rahegi; kabhi-kabhi purani lines
  saaf karna operator ka kaam hai, tool log rotate nahi karta.

## Kya update hota hai — aur kya nahi

Update hota hai, sirf ye:

- `docs/board-weekly-history.csv` — aaj ki ISO week ki ek row
  (`week,date,ledger,users,revenue_inr,cost_inr`), numbers
  `tools/check-board.mjs` se verified board se. Write atomic hai
  (temp file + rename), beech mein ruka run aadhi CSV nahi chhodta.

Update **nahi** hota:

- `docs/BOARD.md`, `docs/LEDGER.md`, `README.md` — ye coordinator/
  boss ke haath ke hain, snapshot tool inhe chhuta hi nahi.
- Git commit/push — tool kuch commit nahi karta. CSV badli ho to use
  aam review ke saath commit karna insaan/coordinator ka kaam hai;
  cron se auto-push kabhi mat lagao.
- Purani weeks — guzri week ki row kabhi dobara nahi likhi jati.

## Fail ho to kya

Exit code hi signal hai; error hamesha stderr par aata hai aur fail
par CSV bilkul nahi badalti.

| Exit | Matlab | Kya karo |
| --- | --- | --- |
| 0 | `added` / `updated` / `unchanged` / dry-run theek | Kuch nahi. `unchanged` bhi safalta hai. |
| 1 | Board inconsistent, CSV malformed, ya IO fail | Log ki error line padho. Board inconsistent ho to pehle board theek karo (`node tools/check-board.mjs` chalakar problems dekho), phir snapshot dobara chalao. CSV malformed ho to haath se "theek" mat karo — pehle samjho row galat kyun hai, sach wali history hi rakho. |
| 2 | Usage galti — unknown flag, galat `--date`, backdate write | Command theek karo. `--date` asal write mein sirf aaj (Asia/Kolkata) ho sakti hai; alag date sirf `--dry-run` mein chalegi. |

Cron miss ho jaye:

- Usi week mein yaad aaye to haath se wahi exact command chala do —
  row usi week ki banegi/update hogi.
- Poori week nikal jaye to wo week history mein **khaali rahegi**.
  Baad mein us week ki row banana backfill hoga — aaj ke numbers
  purani date par chipkana jhoothi history hai, tool isiliye mana
  karta hai. Khaali week hi sach hai.

## Koi fake data nahi

- Numbers sirf verified board se aate hain; board inconsistent ho to
  snapshot mana hai, kuch nahi likhta.
- Koi backfill, estimate, ya "lagbhag" number nahi. Users/revenue/cost
  jab tak asal mein 0 hain, row mein 0 hi rahega — zeros chhupaye
  nahi jate.
- CSV haath se edit mat karo. Number galat lage to board check karo;
  board sahi ho to tool dobara chalao, row khud sahi ho jayegi.

## Chalane ke baad verify

```sh
cat docs/board-weekly-history.csv
node tools/board-weekly-snapshot.mjs --dry-run   # unchanged aana chahiye
git diff -- docs/board-weekly-history.csv        # sirf git clone mein
```

Dry-run mein `unchanged` aaye to samjho CSV board ke saath taaza hai.
