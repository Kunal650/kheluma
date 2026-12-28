// Wave 16 Task 143: Hindi landing SEO/meta — sach claims only.
//
// index.html ke <head> mein meta description (Hindi+English), Open
// Graph/Twitter tags, canonical aur JSON-LD WebApplication hai.
// Ye test lock karta hai:
//   - lang="hi" (Hindi-first page), title/descriptor sach hai
//   - ek hi description meta = OG = Twitter = JSON-LD (drift nahi)
//   - canonical/og:url/JSON-LD url ek hi: kunal650.github.io/kheluma/
//   - JSON-LD price 0, free, MIT; koi rating/review fake nahi
//   - koi jhootha daava nahi: bade users/downloads numbers nahi,
//     superlative nahi, paise-kamane wala daava bilkul nahi
//     (negated phrase bhi nahi — search snippet aadha kat sakta hai)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const CANONICAL = 'https://kunal650.github.io/kheluma/';
const DEVANAGARI = /[ऀ-ॿ]/;

const headMatch = html.match(/<head>([\s\S]*?)<\/head>/);
assert.ok(headMatch, 'index.html has a <head>');
const head = headMatch[1];

// Claim surfaces = jo search/social snippet mein dikh sakta hai:
// title, har meta content, aur JSON-LD ke saare string values.
// HTML comments snippet nahi bante, isliye scan se bahar hain.
function metaContent(attr, key) {
  const re = new RegExp(
    `<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s+content="([^"]*)"`,
  );
  const m = head.match(re);
  return m ? m[1] : null;
}
const byName = (name) => metaContent('name', name);
const byProperty = (prop) => metaContent('property', prop);

const title = head.match(/<title>([^<]*)<\/title>/)?.[1] ?? null;
const description = byName('description');

const ldMatch = head.match(
  /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
);
const jsonLd = ldMatch ? JSON.parse(ldMatch[1]) : null;

function allStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => allStrings(v, out));
  }
  return out;
}
function allKeys(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => allKeys(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      allKeys(v, out);
    }
  }
  return out;
}

const claimSurfaces = [
  title,
  ...[...head.matchAll(/<meta\s+[^>]*content="([^"]*)"/g)].map((m) => m[1]),
  ...(jsonLd ? allStrings(jsonLd) : []),
].filter((s) => typeof s === 'string');

test('lang="hi" hai aur title Hindi + sach descriptor hai', () => {
  assert.match(html, /^<!DOCTYPE html>\s*<html lang="hi">/);
  assert.ok(title, 'title present');
  assert.match(title, DEVANAGARI, 'title mein Hindi');
  assert.ok(
    title.includes('Kheluma: make 2D games in your browser'),
    'title mein sach descriptor',
  );
});

test('meta description: Hindi+English, sach claims (free, 2D, pilot)', () => {
  assert.ok(description, 'meta description present');
  assert.match(description, DEVANAGARI, 'description mein Hindi');
  assert.ok(description.includes('ब्राउज़र'), 'browser mein — Hindi mein');
  assert.ok(description.includes('मुफ़्त'), 'free — Hindi mein');
  assert.ok(description.includes('2D'), '2D platformer maker');
  assert.ok(description.includes('Hindi-first'), 'Hindi-first');
  assert.ok(description.includes('open source'), 'open source');
  assert.ok(description.includes('pilot stage'), 'pilot stage sach likha hai');
  // Co-boss note: metadata honest board se match kare — early
  // prototype, users 0, revenue ₹0, real-phone test baaki.
  assert.ok(description.includes('early prototype'), 'early prototype sach');
  assert.ok(description.includes('users 0'), 'users 0 — board se match');
  assert.ok(description.includes('revenue ₹0'), 'revenue ₹0 — board se match');
  assert.ok(
    description.includes('real-phone test बाकी है'),
    'real phone untested sach',
  );
  assert.ok(
    description.includes('Kheluma: make 2D games in your browser'),
    'English descriptor bhi hai',
  );
  // Snippet ke liye sane length: na khaali, na keyword-stuffed essay.
  assert.ok(description.length >= 80, `bahut chhota: ${description.length}`);
  assert.ok(description.length <= 320, `bahut lamba: ${description.length}`);
});

test('canonical ek hi sach URL hai', () => {
  const m = head.match(/<link rel="canonical" href="([^"]*)">/);
  assert.ok(m, 'canonical link present');
  assert.equal(m[1], CANONICAL);
  // Ek se zyada canonical search engine ko confuse karta hai.
  assert.equal([...head.matchAll(/rel="canonical"/g)].length, 1);
});

test('Open Graph tags pure hain aur description/title se match karte hain', () => {
  assert.equal(byProperty('og:type'), 'website');
  assert.equal(byProperty('og:site_name'), 'Kheluma');
  assert.equal(byProperty('og:locale'), 'hi_IN');
  assert.equal(byProperty('og:title'), title);
  assert.equal(byProperty('og:description'), description);
  assert.equal(byProperty('og:url'), CANONICAL);
  assert.equal(byProperty('og:image'), `${CANONICAL}icon-512.png`);
  assert.match(byProperty('og:image:alt') ?? '', DEVANAGARI);
  // OG image sach mein repo mein hai — dead image link nahi.
  assert.ok(
    existsSync(new URL('../icon-512.png', import.meta.url)),
    'icon-512.png repo mein hai',
  );
});

test('Twitter tags pure hain aur description/title se match karte hain', () => {
  assert.equal(byName('twitter:card'), 'summary');
  assert.equal(byName('twitter:title'), title);
  assert.equal(byName('twitter:description'), description);
  assert.equal(byName('twitter:image'), `${CANONICAL}icon-512.png`);
  assert.match(byName('twitter:image:alt') ?? '', DEVANAGARI);
});

test('JSON-LD WebApplication honest hai: price 0, free, MIT, koi fake rating nahi', () => {
  assert.ok(jsonLd, 'JSON-LD present aur valid JSON hai');
  assert.equal(jsonLd['@context'], 'https://schema.org');
  assert.equal(jsonLd['@type'], 'WebApplication');
  assert.equal(jsonLd.name, 'Kheluma: make 2D games in your browser');
  assert.equal(jsonLd.alternateName, 'खेलुमा');
  assert.equal(jsonLd.url, CANONICAL);
  assert.equal(jsonLd.description, description, 'JSON-LD description drift nahi');
  assert.equal(jsonLd.isAccessibleForFree, true);
  assert.equal(jsonLd.offers?.['@type'], 'Offer');
  assert.equal(Number(jsonLd.offers?.price), 0, 'price 0');
  assert.ok(jsonLd.inLanguage?.includes('hi'), 'inLanguage mein hi');
  assert.match(jsonLd.license ?? '', /MIT/, 'MIT license sach hai');
  // Fake social proof bilkul nahi — users abhi 0 hain.
  const keys = allKeys(jsonLd).map((k) => k.toLowerCase());
  for (const banned of [
    'aggregaterating',
    'review',
    'reviews',
    'ratingvalue',
    'ratingcount',
    'reviewcount',
    'downloadcount',
    'interactionstatistic',
    'userinteractioncount',
  ]) {
    assert.ok(!keys.includes(banned), `JSON-LD mein ${banned} nahi hona chahiye`);
  }
});

test('head ke saare https URLs sirf allowed metadata URLs hain', () => {
  // Canonical/OG/JSON-LD URLs fetch nahi hote; iske alawa koi bhi
  // external URL (tracker, CDN, font) head mein nahi ghus sakta.
  const allowed = new Set([
    CANONICAL,
    `${CANONICAL}icon-512.png`,
    'https://schema.org',
    'https://opensource.org/licenses/MIT',
  ]);
  const urls = [...head.matchAll(/https:\/\/[^\s"']+/g)].map((m) => m[0]);
  assert.ok(urls.length >= 6, 'canonical/OG/JSON-LD URLs mile');
  for (const url of urls) assert.ok(allowed.has(url), `allowed nahi: ${url}`);
  assert.doesNotMatch(head, /http:\/\//, 'plain http URL nahi');
});

test('head mein sirf JSON-LD script hai — koi extra executable script nahi', () => {
  const scripts = [...head.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(scripts, ['<script type="application/ld+json">']);
});

test('no fake claims: bade numbers, superlative, kamai ka daava — kuch nahi', () => {
  assert.ok(claimSurfaces.length >= 10, 'claim surfaces mile');
  for (const surface of claimSurfaces) {
    // Paise kamane wala daava bilkul nahi, negated roop mein bhi nahi.
    assert.doesNotMatch(
      surface,
      /play[- ]and[- ]earn|earn money|make money|कमाई|पैसे कमाओ|paise kamao/i,
      `kamai daava: ${surface}`,
    );
    // Superlative / award / ranking daave nahi.
    assert.doesNotMatch(
      surface,
      /\b(best|#1|number one|top[- ]rated|award[- ]winning|popular|world'?s)\b|सबसे (बड़ा|अच्छा|बेहतरीन)|लोकप्रिय/i,
      `superlative daava: ${surface}`,
    );
    // Badi bheed ke shabd nahi (lakh/million/crore users jaisa jhooth).
    assert.doesNotMatch(
      surface,
      /\b(lakh|million|crore|thousands? of users|lakhs? of)\b|लाखों|करोड़ों|हज़ारों यूज़र/i,
      `bheed daava: ${surface}`,
    );
    // Users/players/downloads ke saath 0 se bada number nahi.
    for (const m of surface.matchAll(
      /(\d[\d,]*)\+?\s*(users?|players?|downloads?|यूज़र|खिलाड़ी|डाउनलोड)/gi,
    )) {
      assert.equal(
        Number(m[1].replaceAll(',', '')),
        0,
        `users number jhootha: ${surface}`,
      );
    }
    // ₹ ke saath 0 se badi rakam ka daava nahi.
    for (const m of surface.matchAll(/₹\s*([\d,]+)/g)) {
      assert.equal(Number(m[1].replaceAll(',', '')), 0, `₹ daava: ${surface}`);
    }
    // Star rating jaisa daava nahi (4.9/5, ★★★★★).
    assert.doesNotMatch(surface, /\d(\.\d)?\s*\/\s*5|★{2,}/, `rating daava: ${surface}`);
  }
  // Description surfaces ke numbers bilkul yahi hain: "2D" (Hindi),
  // users 0, revenue ₹0, "2D" (English descriptor). Iske alawa koi
  // number nahi — bada users/revenue number galti se bhi nahi ghus
  // sakta, aur board badle to ye test jaan-bujh kar update maangega.
  for (const surface of [description, byProperty('og:description'), jsonLd.description]) {
    const numbers = [...surface.matchAll(/\d+/g)].map((m) => m[0]);
    assert.deepEqual(numbers, ['2', '0', '0', '2'], `description numbers: ${surface}`);
  }
});
