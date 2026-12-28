// Wave 27, Task 196: third-party contact guard.
//
// Public repo ke docs mein teesre paksh (third-party) ke phone number
// ya email address nahi hone chahiye — sanstha ka naam aur website
// rakho, sampark ke liye "website se sampark" jaisi generic line.
// Ye test docs/*.md aur root *.md scan karke email/phone pattern
// milne par fail karta hai.
//
// Allowlist: example domains (example.com/.org/.net, *.example,
// *.test, *.invalid) aur localhost — ye apne project ke fake/example
// contacts hain, asli third-party data nahi.
//
// Run: node --test test/no-third-party-contact.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

// Allowlisted (fake/example) email domains.
const ALLOWED_DOMAIN_RE =
  /(^|\.)example\.(com|org|net)$|\.example$|\.test$|\.invalid$|(^|\.)localhost$/i;

const PHONE_PATTERNS = [
  // +91 followed by 10 digits, with optional spaces/hyphens grouping.
  /\+91[\s-]?\d{5}[\s-]?\d{5}\b/g,
  /\+91[\s-]?\d{10}\b/g,
  // Bare Indian mobile: 10 digits starting 6-9.
  /\b[6-9]\d{9}\b/g,
  // 0-prefixed Indian mobile, plain or grouped 5-5.
  /\b0[6-9]\d{9}\b/g,
  /\b0[6-9]\d{4}[\s-]\d{5}\b/g,
  // Direct-contact links.
  /\bwa\.me\/\d+/g,
  /\btel:\+?\d[\d\s-]{6,}\d/g,
];

function findContacts(text) {
  const hits = [];
  for (const match of text.matchAll(EMAIL_RE)) {
    const domain = match[0].split("@")[1];
    if (!ALLOWED_DOMAIN_RE.test(domain)) hits.push(match[0]);
  }
  for (const re of PHONE_PATTERNS) {
    for (const match of text.matchAll(re)) hits.push(match[0]);
  }
  return hits;
}

function docFiles() {
  const files = readdirSync(join(root, "docs"))
    .filter((name) => name.endsWith(".md"))
    .map((name) => join("docs", name));
  for (const name of readdirSync(root)) {
    if (name.endsWith(".md")) files.push(name);
  }
  return files.sort();
}

test("docs aur root .md mein koi third-party email/phone nahi hai", () => {
  const files = docFiles();
  assert.ok(files.length > 0, "koi doc file mili hi nahi — scan khaali hai");
  const problems = [];
  for (const rel of files) {
    const text = readFileSync(join(root, rel), "utf8");
    for (const hit of findContacts(text)) {
      problems.push(`${rel}: ${hit}`);
    }
  }
  assert.deepEqual(
    problems,
    [],
    "third-party contact mila — hatao, sirf naam + website rakho aur " +
      '"website se sampark" likho:\n' +
      problems.join("\n"),
  );
});

test("RESERVE-OUTREACH-PACK mein naam + website hai, contact nahi", () => {
  const pack = readFileSync(
    join(root, "docs", "RESERVE-OUTREACH-PACK.md"),
    "utf8",
  );
  assert.deepEqual(findContacts(pack), []);
  for (const name of ["SkillNest", "Science with Shobha", "Code Club India"]) {
    assert.ok(pack.includes(name), `sanstha ka naam gayab: ${name}`);
  }
  assert.ok(pack.includes("skillnest.co.in"), "SkillNest website gayab");
  assert.ok(
    pack.includes("sciencewithshobha.com"),
    "Science with Shobha website gayab",
  );
  assert.ok(pack.includes("codeclub.org"), "Code Club website gayab");
  assert.ok(
    pack.includes("website se sampark"),
    "generic sampark line gayab",
  );
});

test("guard asli email aur phone pakadta hai (synthetic sample)", () => {
  // Samples jod-jod kar banaye hain taaki is test file mein bhi koi
  // asli-jaisa contact literal na rahe.
  const email = ["someone", "real-org", "com"].join("@").replace("@com", ".com");
  const phone = ["+91", "98765", "43210"].join(" ");
  const bare = ["98765", "43210"].join("");
  assert.ok(findContacts(`sampark: ${email}`).length >= 1, "email nahi pakda");
  assert.ok(findContacts(`call: ${phone}`).length >= 1, "+91 phone nahi pakda");
  assert.ok(findContacts(`call: ${bare}`).length >= 1, "bare mobile nahi pakda");
});

test("allowlist: example domains aur localhost pass hote hain", () => {
  const samples = [
    "user@example.com",
    "user@example.org",
    "user@example.net",
    "pass@example.test",
    "dev@localhost",
    "a@sub.example.com",
  ];
  for (const sample of samples) {
    assert.deepEqual(findContacts(sample), [], `allowlist fail: ${sample}`);
  }
});
