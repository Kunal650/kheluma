// Wave 20, Task 161: cron runbook (docs/WEEKLY-SNAPSHOT-CRON.md) aur
// asal weekly CSV ke beech drift guard. Tool ke behaviour ke tests
// test/board-weekly-snapshot.test.js mein hain; yahan sirf ye pakka
// hota hai ki runbook mein exact command/schedule/fail-handling maujood
// hai aur CSV sach mein parse hoti hai — koi number yahan hardcode
// nahi hai, taaki ledger badhne par test jhootha fail na ho.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  isoWeekKey,
  parseWeeklyCsv,
  WEEKLY_CSV_HEADER,
} from "../tools/board-weekly-snapshot.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runbook = readFileSync(join(root, "docs/WEEKLY-SNAPSHOT-CRON.md"), "utf8");
const csvText = readFileSync(join(root, "docs/board-weekly-history.csv"), "utf8");

test("runbook mein exact command aur dry-run dono hain", () => {
  assert.match(runbook, /^node tools\/board-weekly-snapshot\.mjs$/m);
  assert.match(runbook, /node tools\/board-weekly-snapshot\.mjs --dry-run/);
});

test("runbook schedule suggestion deta hai, laga hua cron daava nahi karta", () => {
  assert.match(runbook, /CRON_TZ=Asia\/Kolkata/);
  assert.match(runbook, /55 23 \* \* \*/);
  assert.match(runbook, /Cron abhi laga NAHI hai/);
});

test("runbook fail-handling aur no-fake-data niyam batata hai", () => {
  for (const code of ["| 0 |", "| 1 |", "| 2 |"]) {
    assert.ok(runbook.includes(code), `exit code row gayab: ${code}`);
  }
  assert.match(runbook, /backfill/i);
  assert.match(runbook, /auto-push kabhi mat lagao/);
  assert.match(runbook, /CSV haath se edit mat karo/);
});

test("asal CSV parse hoti hai: header exact, week=date ki ISO week, sorted unique", () => {
  assert.equal(csvText.split("\n")[0].trim(), WEEKLY_CSV_HEADER);
  const rows = parseWeeklyCsv(csvText);
  assert.ok(rows.length >= 1, "pehla asal snapshot row hona chahiye");
  const weeks = rows.map((r) => r.week);
  assert.deepEqual(weeks, [...weeks].sort());
  assert.equal(new Set(weeks).size, weeks.length);
  for (const row of rows) {
    assert.equal(row.week, isoWeekKey(row.date));
    for (const key of ["ledger", "users", "revenue_inr", "cost_inr"]) {
      assert.ok(Number.isInteger(row[key]) && row[key] >= 0, `${key} galat: ${row[key]}`);
    }
  }
});
