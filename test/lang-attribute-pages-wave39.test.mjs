// Task 257 (Wave 39): sab HTML pages ka lang attribute jaanch.
// Wave 38 (Task 252) ne card/dialog lang bandha tha; yahan har
// page (recursive auto-discover, print guard wala tareeka) aur
// export hue HTML ka <html lang> asal content ki bhasha se
// milaya gaya hai. Hinglish ka BCP-47 roop hi-Latn hai —
// lang="hinglish" kahin nahi chalega. Shudh English/Hinglish
// block lang="hi" ke neeche nahi rehna chahiye (aur ulta bhi).
// Real phone / screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import {
  buildExportHtml, EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

// Print guard (test/print-guard-core.mjs) wala auto-discovery:
// repo ki har .html, subfolder samet, node_modules/.git chhod kar.
function discoverHtmlFiles(prefix = '') {
  const found = [];
  for (const entry of readdirSync(new URL(prefix || '.', root),
    { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      found.push(...discoverHtmlFiles(`${prefix}${entry.name}/`));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      found.push(`${prefix}${entry.name}`);
    }
  }
  return found.sort();
}
const PAGES = discoverHtmlFiles();

// Chhota HTML text-node parser: har text tukde ka effective
// lang (sabse paas wala lang attribute, warna html wala).
const VOID = new Set(['meta', 'link', 'input', 'br', 'hr', 'img',
  'source', 'col', 'wbr', 'area', 'base', 'track', 'embed']);
function textNodes(html) {
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ');
  const out = [];
  const stack = [];
  const token = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let m;
  while ((m = token.exec(clean))) {
    if (m[4] != null) {
      const text = m[4].replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const lang = [...stack].reverse().find((s) => s.lang)?.lang || null;
      const tag = stack.at(-1)?.tag || '?';
      const cls = stack.at(-1)?.cls || '';
      out.push({ tag, cls, lang, text });
    } else if (m[1] === '/') {
      const tag = m[2].toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
    } else {
      const tag = m[2].toLowerCase();
      const attrs = m[3] || '';
      const lang = /\blang="([^"]+)"/.exec(attrs)?.[1] || null;
      const cls = /\bclass="([^"]+)"/.exec(attrs)?.[1] || '';
      if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) {
        stack.push({ tag, lang, cls });
      }
    }
  }
  return out;
}
const dev = (t) => (t.match(/[\u0900-\u097F]/g) || []).length;
const lat = (t) => (t.match(/[A-Za-z]/g) || []).length;

// Board line (numbers wali English patti) jaan-bujhkar nahi
// chhui gayi: uske numbers board-check/wave8 pin se bandhe
// hain aur coordinator numbers sambhalta hai (doc mein seema).
// URL/code-filename bhasha nahi hain. Title mila-jula hai
// (Hindi + English descriptor) — uska lang html wala hi hai.
const isExempt = (n) =>
  n.tag === 'title' || n.tag === 'code' ||
  n.cls.split(/\s+/).includes('board') ||
  /^https?:\/\//.test(n.text) ||
  /^[\w.-]+\.(github\.io|html|md|json|svg|zip)\b/.test(n.text) ||
  n.text.includes('github.io/kheluma');

test('auto-discover: kam se kam 13 pages, sab ka html lang="hi" (Hindi-first static)', () => {
  assert.ok(PAGES.length >= 13, `pages mile: ${PAGES.join(', ')}`);
  for (const file of PAGES) {
    const html = read(file);
    const tags = html.match(/<html\b[^>]*>/g) || [];
    assert.equal(tags.length, 1, `${file}: ek hi <html> tag`);
    assert.match(tags[0], /<html lang="hi">/,
      `${file}: static Hindi-first page ka lang hi ho: ${tags[0]}`);
  }
});

test('koi invalid BCP-47 nahi: har lang value hi/en/hi-Latn mein se ek', () => {
  for (const file of PAGES) {
    const html = read(file);
    assert.ok(!/(?<![-\w])lang="hinglish"/.test(html),
      `${file}: lang="hinglish" valid BCP-47 nahi hai`);
    for (const m of html.matchAll(/(?<![-\w])lang="([^"]+)"/g)) {
      assert.ok(['hi', 'en', 'hi-Latn'].includes(m[1]),
        `${file}: lang="${m[1]}" is project ki bhashaon mein nahi`);
    }
  }
});

test('shudh English/Hinglish block lang="hi" ke neeche nahi (aur ulta bhi nahi)', () => {
  for (const file of PAGES) {
    for (const n of textNodes(read(file))) {
      if (isExempt(n)) continue;
      const d = dev(n.text);
      const l = lat(n.text);
      assert.ok(!(n.lang === 'hi' && d === 0 && l >= 25),
        `${file}: <${n.tag}> Roman block lang="hi" mein: "${n.text.slice(0, 80)}"`);
      assert.ok(!((n.lang === 'en' || n.lang === 'hi-Latn') && d >= 10 && d > l),
        `${file}: <${n.tag} lang="${n.lang}"> Devanagari block: "${n.text.slice(0, 80)}"`);
    }
  }
});

test('descriptor: English hissa har page par lang="en" mein', () => {
  for (const file of PAGES) {
    const html = read(file);
    for (const m of html.matchAll(/<p class="descriptor"([^>]*)>([\s\S]*?)<\/p>/g)) {
      if (!m[2].includes('Kheluma: make 2D games in your browser')) continue;
      const ok = /lang="en"/.test(m[1]) ||
        m[2].includes('<span lang="en">Kheluma: make 2D games in your browser</span>');
      assert.ok(ok, `${file}: descriptor bina lang="en" ke: ${m[0].slice(0, 120)}`);
    }
  }
});

test('print-qr: controls Hinglish (hi-Latn), sheet Hindi, status lang sandesh ke saath', () => {
  const html = read('print-qr.html');
  assert.match(html, /<section class="controls no-print" lang="hi-Latn"/);
  assert.match(html, /<main class="sheet" aria-label="छपने वाली QR शीट">/);
  // Safalta/ khaali sandesh Hinglish, check-error Hindi,
  // QR-encode error Hinglish+English.
  assert.equal((html.match(/status\.lang = 'hi-Latn';/g) || []).length, 3);
  assert.equal((html.match(/status\.lang = 'hi';/g) || []).length, 1);
});

test('pilot-invite/poster: kicker + toolbar Hinglish hissa hi-Latn', () => {
  for (const file of ['pilot-invite.html', 'poster.html']) {
    const html = read(file);
    assert.match(html, /<p class="kicker" lang="hi-Latn">/, file);
    assert.match(html, /<span lang="hi-Latn"><strong>Print karo<\/strong>/, file);
    assert.match(html, /<button id="print-btn" type="button" lang="hi-Latn">/, file);
  }
});

test('verify: English anuvaad wale hisse lang="en"', () => {
  const html = read('verify.html');
  assert.match(html, /<p lang="en"><strong>Honest note:<\/strong>/);
  assert.match(html, /<p lang="en">Work the pilot items above in order:/);
  assert.match(html, /<span lang="en">Open Kheluma once online first/);
  assert.match(html, /<p lang="en">MIT open source/);
});

test('pilot-pack: English heading/table hisse lang="en"', () => {
  const html = read('pilot-pack.html');
  for (const frag of [
    '<h1 lang="en">2 · Kheluma Pilot — Tutor Checklist</h1>',
    '<h1 lang="en">3 · Kheluma Founding Pilot — Scorecard</h1>',
    '<h2 lang="en">Safeguarding + consent (non-negotiable)</h2>',
    '<th lang="en">Minutes to publish</th>',
    '<th lang="en">Paid commitment (approved path)?</th>',
    '<td lang="en">Published unaided &lt; 30 min</td>',
    '<strong lang="en">Gate clearly failed</strong>',
  ]) assert.ok(html.includes(frag), `pilot-pack: ${frag}`);
});

test('bhasha badalne wale pages lang update karte hain (index app + pilot-backup)', () => {
  // App: html lang chuni bhasha ka, hinglish = hi-Latn.
  assert.match(read('src/app.js'),
    /doc\.documentElement\.lang = lang === 'hinglish' \? 'hi-Latn' : lang;/);
  // Pilot-backup: page static Hindi hai isliye html lang hi
  // sthir, badalne wale hisse apna lang lete hain (Wave 38).
  const backup = read('pilot-backup.html');
  assert.match(backup, /document\.documentElement\.lang = 'hi';/);
  assert.match(backup,
    /const attrLangFor = \(\) => \(lang === 'hinglish' \? 'hi-Latn' : lang\);/);
  assert.match(backup, /<h2 lang="en">Backup download<\/h2>/);
});

test('export hua HTML: html lang export bhasha ka, shell text usi bhasha mein', () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  const sources = { css: read('styles.css'), jsModules };
  const expected = { hi: 'hi', en: 'en', hinglish: 'hi-Latn' };
  for (const [lang, attr] of Object.entries(expected)) {
    const out = buildExportHtml(createDemoGame(), sources, { lang });
    assert.equal(out.ok, true, `${lang} export bane`);
    assert.ok(out.html.includes(`<html lang="${attr}">`),
      `${lang}: html lang ${attr}`);
    assert.ok(!out.html.includes('lang="hinglish"'),
      `${lang}: lang="hinglish" kabhi nahi`);
    const shell = out.html.replace(/<script[\s\S]*?<\/script>/g, ' ');
    for (const m of shell.matchAll(/(?<![-\w])lang="([^"]+)"/g)) {
      assert.ok(['hi', 'en', 'hi-Latn'].includes(m[1]),
        `${lang} export: lang="${m[1]}"`);
    }
    // Descriptor ka English hissa hamesha lang="en" span mein.
    assert.ok(out.html.includes(
      '<span lang="en">Kheluma: make 2D games in your browser</span>'),
      `${lang}: descriptor span`);
    // Shell ke text tukde (game naam = user text, chhod kar)
    // export bhasha ki script mein hon.
    for (const n of textNodes(out.html)) {
      if (n.tag === 'title' || n.tag === 'h1') continue;
      const d = dev(n.text);
      const l = lat(n.text);
      assert.ok(!(n.lang === 'hi' && d === 0 && l >= 25),
        `${lang} export: Roman block lang="hi" mein: "${n.text.slice(0, 60)}"`);
      assert.ok(!((n.lang === 'en' || n.lang === 'hi-Latn') && d >= 10 && d > l),
        `${lang} export: Devanagari block lang="${n.lang}" mein: "${n.text.slice(0, 60)}"`);
    }
  }
  // Galat/anjaan bhasha Hindi par gire (purana vyavhaar).
  const bad = buildExportHtml(createDemoGame(), sources, { lang: 'xx' });
  assert.ok(bad.html.includes('<html lang="hi">'));
});
