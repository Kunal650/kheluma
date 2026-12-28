import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

test("LICENSE exists, MIT, correct copyright", () => {
  assert.ok(existsSync(join(root, "LICENSE")));
  const lic = read("LICENSE");
  assert.match(lic, /MIT License/);
  assert.match(lic, /Kunal Kumar Roshan and Kheluma contributors/);
  assert.match(lic, /2026/);
});

test("README has exact descriptor, Hindi title, honest board zeros", () => {
  const md = read("README.md");
  assert.ok(md.includes("Kheluma: make 2D games in your browser"));
  assert.ok(md.includes("खेलुमा — ब्राउज़र में 2D गेम बनाओ"));
  assert.ok(md.includes("Users | 0") || /Users\s*\|\s*0/.test(md));
  assert.ok(md.includes("₹0"));
  assert.ok(md.includes("142/100,000"));
  // Hindi before English title
  assert.ok(md.indexOf("खेलुमा") < md.indexOf("Kheluma: make"));
  // positioning + gross math + pack conditions
  assert.match(md, /never.*play-and-earn/i);
  assert.ok(md.includes("28 bundles × ₹999 = ₹27,972"));
  assert.match(md, /gross, before/i);
  assert.match(md, /free sample pack/i);
  assert.match(md, /No resale of the raw pack/);
  assert.match(md, /not.*legal clearance/i);
  assert.ok(md.includes("node --test"));
});

test("package.json: kheluma, private, module, no dependencies", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "kheluma");
  assert.equal(pkg.private, true);
  assert.equal(pkg.type, "module");
  assert.equal(pkg.scripts.test, "node --test");
  assert.ok(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0);
  assert.ok(!pkg.devDependencies || Object.keys(pkg.devDependencies).length === 0);
});

test("charter pack + board copied into docs/", () => {
  for (const f of ["docs/PROJECT.md", "docs/LEDGER.md", "docs/IDEA-LOCK.md", "docs/WAVE1-PLAN.md", "docs/BOARD.md"]) {
    assert.ok(existsSync(join(root, f)), `${f} missing`);
    assert.ok(read(f).length > 100, `${f} suspiciously small`);
  }
  const board = read("docs/BOARD.md");
  assert.ok(board.includes("₹0"));
  assert.ok(board.includes("142/100,000"));
  assert.match(board, /pilot/i);
});
