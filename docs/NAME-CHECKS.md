# Kheluma (खेलुमा) — Final Name Checks

Date checked: **2026-12-28**
Descriptor locked for all public copy: **"Kheluma: make 2D games in your browser"**
Project: open-source browser game maker (maker tool, not a game, not real-money gaming).

> Overall verdict: **PASS to push to GitHub as a working name with the descriptor.**
> No blocker found. Domains, official trademark registers, and social handles could
> not be fully verified from this environment (marked UNKNOWN below) — recheck
> those on the official tools before buying a domain, claiming handles, or any
> commercial launch. A clean web search is **not legal clearance**.

## 1. GitHub — PASS

Checked read-only with `gh` CLI logged in as **Kunal650** on 2026-12-28. Nothing created.

- `gh api users/kheluma` → **404 Not Found** — no GitHub user named `kheluma`.
- `gh api orgs/kheluma` → **404 Not Found** — no GitHub org named `kheluma`
  (note: the orgs endpoint also flagged a missing `admin:org` scope, but the
  user lookup 404 is the authoritative namespace check; users and orgs share
  one namespace).
- `gh api 'search/repositories?q=kheluma'` → `total_count: 0` — no repos
  matching "kheluma" at all, so no exact-name game-maker repo exists.
- `gh api 'search/repositories?q=kheluma+in:name'` → `total_count: 0`.
- `gh api 'search/users?q=kheluma'` → 1 result, a different name:
  `Khelumaba123` (https://github.com/Khelumaba123) — not an exact match,
  no game-maker association visible from search.
- `gh api repos/Kunal650/kheluma` → **404** — repo name `kheluma` is free
  under Kunal650 for the push.

Caveat: a 404 namespace can still be unavailable if GitHub has it reserved or
it belonged to a deleted/renamed account. That only affects claiming the
`kheluma` username/org later, not pushing `Kunal650/kheluma`.

## 2. Domains — UNKNOWN (all five)

Checked 2026-12-28 for `kheluma.com`, `kheluma.in`, `kheluma.io`,
`kheluma.dev`, `kheluma.app`. **Registration status could not be verified
from this environment; do not treat any of them as available.**

Evidence of why:
- No `whois` binary on this machine.
- Local resolver returned synthetic benchmark-range addresses
  (`198.18.69.92`–`198.18.69.96`) for all five domains — that is the sandbox
  resolver answering everything, not real DNS data.
- Direct queries to public resolvers (`dig @8.8.8.8`, `dig @1.1.1.1`)
  returned empty for all five domains **and for the `example.com` control**,
  so external DNS is blocked/filtered here; empty answers prove nothing.
- Web search for `"kheluma.in" OR "kheluma.io" OR "kheluma.dev" OR
  "kheluma.app"` and `kheluma.com domain whois` surfaced no registration
  record, parked page, or live site for any of them — only generic WHOIS-tool
  pages (e.g. https://www.wix.com/domains/whois) and unrelated "Khelo…"
  brands. Absence in search is weak evidence, not availability.

Action before any domain purchase (Kunal's step, exact approval needed):
check each domain on a registrar / ICANN RDAP lookup
(https://www.wix.com/domains/whois explains the RDAP route) and record
registered/available then. Nothing was registered or bought in this check.

## 3. Trademark — UNKNOWN / no exact hit found (NOT legal clearance)

Web searches run 2026-12-28: `Kheluma trademark India software games`,
`"Kheluma" game`, `"kheluma"`, `USPTO trademark search Kheluma`,
`EUIPO trademark Kheluma`.

- **No exact "Kheluma" mark, product, game, or company surfaced** in any
  search. Exact-string search returned only near-spellings: **Khelma**
  (Sakachep community/language of Northeast India —
  https://en.wikipedia.org/wiki/Khelma_people), Khulum/Khuluma (names /
  a South African health intervention), and "Khelo…" game brands (section 5).
- The India trademark search returned WIPO Madrid records for unrelated
  game-software marks (the snippets never name "Kheluma") and guides to the
  official IP India public search — the official register itself was **not**
  queried: IP India's Trade Marks Public Search needs an interactive
  OTP/captcha session (per https://legalforever.in/blog/trademark-search-india),
  which this check did not perform.
- USPTO (tmsearch.uspto.gov) and EUIPO (eSearch plus / TMview,
  https://www.euipo.europa.eu/en/search) registers were **not** directly
  queried either; web search found only how-to guides, no "Kheluma" record.
  USPTO search also would not cover common-law or state marks
  (http://opentrademarks.org/guides/uspto-trademark-search).

Honest status: **no collision found, but India IP / USPTO / EUIPO registers
remain unverified.** Before commercial launch or filing anything, run the
official searches for exact + phonetic "Kheluma" in software/games classes
(9, 41, 42) on IP India, USPTO, and EUIPO/TMview, ideally with a trademark
attorney. **This section is a web-search screen, not legal clearance.**

## 4. Social handles (YouTube / Instagram / X) — UNKNOWN, no exact presence found

Web searches run 2026-12-28: `Kheluma YouTube Instagram X handle` and
`site:youtube.com/@kheluma OR site:instagram.com/kheluma OR site:x.com/kheluma`.

- No exact `@kheluma` channel/profile on YouTube, Instagram, or X appeared
  in results; hits were unrelated (e.g. Amir Khela's handles, generic
  handle-checker tools). Site-scoped search returned unrelated videos only.
- Search absence does **not** prove a handle is free: handles can be taken
  by unindexed/private/dormant accounts, and each platform's own signup /
  username field is the only authoritative check (noted by
  https://www.facelesskitai.com/social-handle-checker/).
- No accounts were created and no handles were claimed in this check.
  Claim `@kheluma` (or a descriptor variant like `@kheluma.games` /
  `@makewithkheluma` if taken) only when Kunal approves account creation.

## 5. Real-money-gaming neighbours — FLAG (manageable with descriptor)

"Khel…" is a crowded, sensitive neighbourhood in India:

- **Khelv / Khelv Win** — a real-money colour/crash/casino game app promoted
  as "skill… earn real rewards" (https://khelv.rationcard.in.net/). Online
  money games, their advertising, and their payments are prohibited in India
  under the Promotion and Regulation of Online Gaming Act, 2025, in force
  1 May 2026 (https://www.motherindiatoday.com/articles/scr-1796981400034.html,
  https://india.gg/law/).
- **KheloMore** — established sports-venue booking platform
  (https://yourstory.com/companies/khelomore), plus Khelo India (government
  sports programme), KhelWala, Khelika, Khel Party and other "Khel…" casual
  game apps from the `"Kheluma" game` search.
- Risk: "Kheluma" alone, especially with any "play and earn" wording, could
  be misread as a money-gaming app — bad for trust, app-store review, ads,
  and payments, and legally sensitive in India post-ban.

Mitigation (already the locked rule, keep it everywhere):
- Always pair the name with the descriptor: **"Kheluma: make 2D games in
  your browser"** — a maker tool for creators, in repo title, README,
  site, videos, and store listings.
- **Never** use play-and-earn / win-money / prize / stake / cashout
  positioning; no coins-for-cash, no betting, no prize pools, ever.
- Copy should say "make / build / publish your game", not "play to win";
  earning language only about selling asset packs / pro export of games
  the user made.
- With that descriptor, confusion risk is low: no exact-name RMG neighbour
  exists, and the maker positioning is clearly distinct from Khelv-style
  money games and from KheloMore-style sports booking.

## Summary table

| Check | Verdict | Basis |
|---|---|---|
| GitHub user/org `kheluma` | PASS | 404 via gh API; only near-name `Khelumaba123` |
| GitHub repos named/matching `kheluma` | PASS | search total_count 0; `Kunal650/kheluma` free (404) |
| Domains .com/.in/.io/.dev/.app | UNKNOWN | DNS/WHOIS unverifiable here; no record in web search |
| Trademark India IP / USPTO / EUIPO | UNKNOWN | No exact hit in web search; official registers not queried; not legal clearance |
| Handles YouTube/Instagram/X `@kheluma` | UNKNOWN | No exact presence in search; platform check still owed |
| Real-money-gaming confusion | FLAG | Crowded "Khel…" space incl. banned money games; descriptor + never play-and-earn mitigates |

**Final: safe to push to GitHub as working name "Kheluma" with the
descriptor "make 2D games in your browser". No blocker.** Before spending
anything or commercial launch: verify domains on a registrar/RDAP, run
official IP India + USPTO + EUIPO/TMview searches (classes 9/41/42), and
claim handles through each platform. Nothing was registered, bought,
created, or spent in this check.
