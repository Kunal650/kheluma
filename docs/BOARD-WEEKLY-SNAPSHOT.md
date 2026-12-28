# Board weekly snapshot — note (Wave 19, Task 159)

Weekly trend ke liye board numbers ki ek row har ISO week mein
`docs/board-weekly-history.csv` mein jati hai. Daily snapshot
(`tools/board-snapshot.mjs`, `docs/board-history.csv`) alag hai aur
waisa hi rehta hai; weekly file mein `cost_inr` bhi hai jo daily
schema mein nahi tha.

## Script

```sh
node tools/board-weekly-snapshot.mjs            # aaj (Asia/Kolkata) ki week row
node tools/board-weekly-snapshot.mjs --dry-run  # sirf dikhao, file mat likho
node tools/board-weekly-snapshot.mjs --help
```

CSV format: `week,date,ledger,users,revenue_inr,cost_inr`
(`week` = ISO week key jaise `2026-W53`; numbers sirf ank, ₹ nahi).

## Sach ke niyam

- Numbers sirf `tools/check-board.mjs` se verified board se aate hain.
  Board inconsistent ho to snapshot mana hai, kuch nahi likhta.
- Koi backfill ya fake history nahi. File **2026-12-28 ki asal row**
  se shuru hui hai (ledger 152, users 0, revenue ₹0, cost ₹0) —
  usse pehle ki weeks invent nahi ki gayin, kyunki project usi din
  shuru hua tha.
- **Duplicate week guard:** ek ISO week = ek hi row. Usi week dobara
  chalane par nayi row nahi banti; numbers badle hon to wahi row
  latest verified numbers se update hoti hai, wahi hon to `unchanged`.
- `--date` asal write mein sirf aaj (Asia/Kolkata) ho sakti hai —
  past/future date par aaj ke numbers likhna jhoothi history hoti.
  Alag date sirf `--dry-run` mein chalegi.
- Write atomic hai (temp file + rename), taaki beech mein ruka run
  aadhi CSV na chhode.

## Exit codes (cron ke liye)

| Code | Matlab |
| --- | --- |
| 0 | Row added/updated/unchanged, ya `--dry-run` theek chala |
| 1 | Board inconsistent, CSV malformed, ya IO fail — kuch nahi likha |
| 2 | Usage galti — unknown flag, galat `--date`, ya backdate write ki koshish |

Koi prompt nahi; stdout par ek line, error stderr par.

## Cron — abhi schedule NAHI hai

Ye script cron-ready hai, lekin **asal cron schedule abhi lagaya nahi
gaya hai**; lagana boss ka faisla hai. Example (har Somvaar 09:00
Asia/Kolkata; `CRON_TZ` har cron implementation mein nahi hota, wahan
machine ka timezone check karna hoga):

```cron
CRON_TZ=Asia/Kolkata
0 9 * * 1 cd /path/to/kheluma && node tools/board-weekly-snapshot.mjs >> board-weekly.log 2>&1
```

Cron miss ho jaye to usi week mein kisi bhi din haath se chala sakte
ho — week row usi week ki banegi. Poori week miss ho jaye to wo week
history mein khaali rahegi; baad mein backfill nahi hoga, yahi sach hai.
