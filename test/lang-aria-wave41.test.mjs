// Wave 41 Task 267: aria-label / aria-describedby / title /
// placeholder / alt ki bhasha jaanch aur gehri.
// Wave 40 guard sirf lamba (>=20 Roman / >=10 Devanagari) label
// pakadta tha aur sirf static HTML ke chaar attribute dekhta
// tha. Is file mein: (1) chhota shudh-English label bhi
// lang="hi" ke neeche fail (brand-naam apvaad), ulta bhi;
// (2) aria-description/roledescription/valuetext bhi dayre
// mein; (3) aria-describedby/labelledby ka target maujood ho
// aur uske text ki script effective lang se mile; (4) src ke
// aria string-table aur generated HTML (onboarding/signboard/
// touch) teeno bhasha mein; (5) index ke woh aria-label jo
// bhasha badalne par update hi nahi hote the (theme/music/
// volume/size/hud/endtext/pan/new-game/rename/rating) ab bandhe
// hain. Sach: real screen-reader/phone UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { discoverHtmlFiles, parseAttrs } from './lang-guard-core.mjs';
import { STRINGS } from '../src/strings.js';
import { LANG_BINDINGS, applyLangTo } from '../src/apply-lang.js';
import { PALETTE_HINTS, TOOL_LABELS } from '../src/palette-visibility.js';
import { renderOnboardingHTML } from '../src/onboarding.js';
import { signboardCardHTML } from '../src/signboard.js';
import { touchControlsHTML } from '../src/touch.js';
import { qrToSVG } from '../src/qr.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const dev = (t) => (t.match(/[\u0900-\u097F]/g) || []).length;
const lat = (t) => (t.match(/[A-Za-z]/g) || []).length;
const TEXT_ATTRS = ['aria-label', 'aria-description',
  'aria-roledescription', 'aria-valuetext', 'placeholder',
  'title', 'alt'];
// Brand-naam apni pehchan hai, anuvaad nahi (descriptor wala
// hi niyam). Sirf exact ye ek value chhoot-ti hai.
const BRAND_OK = new Set(['Kheluma']);
const VOID = new Set(['meta', 'link', 'input', 'br', 'hr', 'img',
  'source', 'col', 'wbr', 'area', 'base', 'track', 'embed']);

// Ek page/fragment ki aria-bhasha samasyaein. Effective lang =
// element ka apna lang, warna sabse paas wala purvaj, warna
// diya gaya default (fragment ke liye UI bhasha).
export function ariaLangProblems(html, file = 'page.html', defaultLang = null) {
  const problems = [];
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  // id -> {text, lang} describedby/labelledby target ke liye.
  const byId = new Map();
  const refs = [];
  const stack = [];
  const token = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let m;
  while ((m = token.exec(clean))) {
    if (m[4] != null) {
      for (const frame of stack) {
        if (frame.id) {
          const rec = byId.get(frame.id);
          if (rec) rec.text += ` ${m[4]}`;
        }
      }
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1] === '/') {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
      continue;
    }
    const { attrs } = parseAttrs(m[3] || '');
    const effective = attrs.get('lang') ||
      [...stack].reverse().find((s) => s.lang)?.lang || defaultLang;
    for (const name of TEXT_ATTRS) {
      if (!attrs.has(name)) continue;
      const value = attrs.get(name).trim();
      if (!value || BRAND_OK.has(value)) continue;
      const d = dev(value);
      const l = lat(value);
      // Chhota label bhi jhooth hai: shudh Roman >=4 akshar
      // lang="hi" ke neeche, shudh Devanagari >=4 en/hi-Latn
      // ke neeche. Mila-jula bilingual static fallback hai
      // (bhasha badalne par dynamic wala use badal deta hai).
      if (effective === 'hi' && d === 0 && l >= 4) {
        problems.push(`${file}: <${tag}> ${name}="${value.slice(0, 60)}" ` +
          'shudh Roman hai par lang="hi" ke neeche hai');
      }
      if ((effective === 'en' || effective === 'hi-Latn') &&
          l === 0 && d >= 4) {
        problems.push(`${file}: <${tag}> ${name}="${value.slice(0, 60)}" ` +
          `Devanagari hai par lang="${effective}" ke neeche hai`);
      }
    }
    for (const name of ['aria-describedby', 'aria-labelledby']) {
      if (!attrs.has(name)) continue;
      for (const id of attrs.get(name).split(/\s+/).filter(Boolean)) {
        refs.push({ name, id, effective, tag });
      }
    }
    const id = attrs.get('id') || null;
    if (id && !byId.has(id)) byId.set(id, { text: '', lang: effective });
    if (!VOID.has(tag) && !/\/\s*$/.test(m[3] || '')) {
      stack.push({ tag, lang: attrs.get('lang') || null, id });
    }
  }
  for (const ref of refs) {
    const target = byId.get(ref.id);
    if (!target) {
      problems.push(`${file}: <${ref.tag}> ${ref.name}="${ref.id}" ` +
        'ka target page mein hai hi nahi');
      continue;
    }
    // Target ka apna effective lang hi uski awaaz hai; woh
    // referring element se alag ho sakta hai par text ki script
    // usi se milni chahiye.
    const text = target.text.replace(/\s+/g, ' ').trim();
    const d = dev(text);
    const l = lat(text);
    if (target.lang === 'hi' && d === 0 && l >= 20) {
      problems.push(`${file}: ${ref.name} target #${ref.id} shudh ` +
        `Roman hai par lang="hi" ke neeche: "${text.slice(0, 60)}"`);
    }
    if ((target.lang === 'en' || target.lang === 'hi-Latn') &&
        l === 0 && d >= 10) {
      problems.push(`${file}: ${ref.name} target #${ref.id} ` +
        `Devanagari hai par lang="${target.lang}" ke neeche`);
    }
  }
  return problems;
}

test('asal sab pages: chhota aria/title/placeholder/alt bhi lang se mile', () => {
  const files = discoverHtmlFiles();
  assert.ok(files.length >= 13, `pages ${files.length}`);
  const problems = files.flatMap((f) => ariaLangProblems(read(f), f));
  assert.deepEqual(problems, []);
});

test('mutation: chhote galat label har attribute par pakde jaayein', () => {
  const page = (inner, lang = 'hi') =>
    `<html lang="${lang}"><body>${inner}</body></html>`;
  for (const attr of TEXT_ATTRS) {
    const tag = attr === 'alt' || attr === 'placeholder'
      ? `<input ${attr}="Backup download">`
      : `<section ${attr}="Backup download"></section>`;
    assert.equal(ariaLangProblems(page(tag)).length, 1, attr);
    const devTag = attr === 'alt' || attr === 'placeholder'
      ? `<input ${attr}="बैकअप डाउनलोड">`
      : `<section ${attr}="बैकअप डाउनलोड"></section>`;
    assert.equal(
      ariaLangProblems(page(`<div lang="en">${devTag}</div>`)).length, 1,
      `${attr} ulta`);
    assert.equal(
      ariaLangProblems(page(`<div lang="hi-Latn">${devTag}</div>`)).length, 1,
      `${attr} hi-Latn ulta`);
  }
  // Sahi: Hinglish hi-Latn mein, English en mein, Hindi hi
  // mein, bilingual fallback, brand-naam, ank-matra label.
  assert.deepEqual(ariaLangProblems(page(
    '<section lang="hi-Latn" aria-label="Backup download karo"></section>')), []);
  assert.deepEqual(ariaLangProblems(page(
    '<section lang="en" aria-label="Backup download"></section>')), []);
  assert.deepEqual(ariaLangProblems(page(
    '<section aria-label="बैकअप डाउनलोड"></section>')), []);
  assert.deepEqual(ariaLangProblems(page(
    '<section aria-label="बैकअप Backup"></section>')), []);
  assert.deepEqual(ariaLangProblems(page(
    '<section aria-label="Kheluma"></section>')), []);
  assert.deepEqual(ariaLangProblems(page(
    '<section aria-label="QR"></section>')), []);
  // Brand chhoot exact hai, uske aage English jodte hi fail.
  assert.equal(ariaLangProblems(page(
    '<section aria-label="Kheluma backup download"></section>')).length, 1);
});

test('aria-describedby/labelledby: target ho aur script lang se mile', () => {
  const page = (inner) => `<html lang="hi"><body>${inner}</body></html>`;
  assert.equal(ariaLangProblems(page(
    '<canvas aria-describedby="gayab"></canvas>')).length, 1);
  assert.equal(ariaLangProblems(page(
    '<canvas aria-labelledby="gayab"></canvas>')).length, 1);
  assert.equal(ariaLangProblems(page(
    '<canvas aria-describedby="help"></canvas>' +
    '<p id="help">Use the arrow keys to move and jump here</p>')).length, 1);
  assert.equal(ariaLangProblems(page(
    '<div lang="en"><canvas aria-describedby="help"></canvas>' +
    '<p id="help">यहाँ तीर वाले बटन से चलो और कूदो</p></div>')).length, 1);
  assert.deepEqual(ariaLangProblems(page(
    '<canvas aria-describedby="help"></canvas>' +
    '<p id="help">तीर वाले बटन से चलो और कूदो</p>')), []);
  // Target apna lang le to wahi sach hai, referring wala nahi.
  assert.deepEqual(ariaLangProblems(page(
    '<canvas aria-describedby="help"></canvas>' +
    '<p id="help" lang="en">Use the arrow keys to move and jump</p>')), []);
  // Asal index: canvas -> help-text maujood, Hindi text.
  const index = read('index.html');
  assert.match(index, /aria-describedby="help-text"/);
  assert.match(index, /id="help-text">[^<]*[\u0900-\u097F]/);
});

test('Wave 41 static fix pin: aath chhote English label Hindi hue', () => {
  const pins = [
    ['verify.html', 'aria-label="जाँच की ईमानदार टिप्पणी"'],
    ['pilot-backup.html', 'aria-label="बैकअप डाउनलोड"'],
    ['pilot-backup.html', 'aria-label="बैकअप रीस्टोर"'],
    ['pilot-backup.html', 'aria-label="सुरक्षा और डेटा का सच"'],
    ['pilot-day-checklist.html', 'aria-label="ऑफ़लाइन बैकअप योजना"'],
    ['pilot-score-sheet.html', 'aria-label="पायलट गेट टिक-बॉक्स"'],
    ['pilot-time-tracker.html', 'aria-label="Creator code चुनना"'],
    ['pilot-time-tracker.html', 'aria-label="मील के पत्थर — milestone"'],
    ['index.html', 'aria-label="बनाने के बटन Editor"'],
  ];
  for (const [file, pin] of pins) assert.ok(read(file).includes(pin), pin);
  // Heading/visible text nahi badla — sirf aria-label.
  assert.ok(read('pilot-backup.html').includes('<h2 lang="en">Backup download</h2>'));
});

test('apply-lang: theme/music/volume/size/hud/endtext aria teeno bhasha', () => {
  const want = {
    'theme-select': 'themeLabel', 'music-select': 'musicLabel',
    'music-volume': 'musicVolume', 'level-size': 'levelSizeLabel',
    'hud-customize': 'hudCustomize',
    'endtext-customize': 'endTextCustomize',
  };
  for (const [id, key] of Object.entries(want)) {
    assert.ok(LANG_BINDINGS.some((b) =>
      b.id === id && b.key === key && b.attr === 'aria-label'),
    `${id} aria binding`);
    // Select par text binding option mita dega — woh na ho.
    assert.ok(!LANG_BINDINGS.some((b) => b.id === id && !b.attr),
      `${id} par text binding nahi`);
  }
  for (const lang of ['hi', 'en', 'hinglish']) {
    const els = new Map(Object.keys(want).map((id) => [id, {
      attrs: {},
      setAttribute(k, v) { this.attrs[k] = v; },
    }]));
    const doc = { getElementById: (id) => els.get(id) ?? null,
      querySelector: () => null, querySelectorAll: () => [] };
    applyLangTo(doc, lang);
    for (const [id, key] of Object.entries(want)) {
      assert.equal(els.get(id).attrs['aria-label'], STRINGS[lang][key],
        `${lang} ${id}`);
    }
  }
});

test('app.js: pan/new-game/rename/rating aria bhasha ke saath badle', () => {
  const app = read('src/app.js');
  assert.match(app,
    /panBtn\.setAttribute\('aria-label', panLabel\(lang, 'toggle'\)\)/);
  assert.match(app,
    /el\('new-game'\)\?\.setAttribute\?\.\('aria-label', ng\.newGameButton\)/);
  assert.match(app,
    /el\('rename-game'\)\?\.setAttribute\?\.\('aria-label', ng\.renameButton\)/);
  assert.match(app, /input\[name="fb-rating"\]/);
  assert.match(app, /aria-label', `\$\{S\.ratingWord\} \$\{r\.value\}`/);
  assert.match(STRINGS.hi.ratingWord, /[\u0900-\u097F]/);
  assert.doesNotMatch(STRINGS.en.ratingWord, /[\u0900-\u097F]/);
  assert.doesNotMatch(STRINGS.hinglish.ratingWord, /[\u0900-\u097F]/);
});

test('palette hint: en/hinglish asal button-naam, Devanagari quote nahi', () => {
  assert.doesNotMatch(PALETTE_HINTS.hidden.en, /[\u0900-\u097F]/);
  assert.doesNotMatch(PALETTE_HINTS.hidden.hinglish, /[\u0900-\u097F]/);
  assert.ok(PALETTE_HINTS.hidden.en.includes(TOOL_LABELS.entity.en));
  assert.ok(PALETTE_HINTS.hidden.hinglish.includes(TOOL_LABELS.entity.hinglish));
  assert.ok(PALETTE_HINTS.hidden.hi.includes(TOOL_LABELS.entity.hi));
});

test('print-qr dynamic QR label Hindi, default English nahi', () => {
  const html = read('print-qr.html');
  assert.match(html,
    /qrToSVG\(link, \{ scale: 10, border: 4, label: 'QR कोड/);
  const made = qrToSVG('https://kunal650.github.io/kheluma/', {
    scale: 10, border: 4,
    label: 'QR कोड — फ़ोन कैमरे से स्कैन करके गेम खोलो',
  });
  assert.ok(made.ok);
  assert.match(made.svg, /aria-label="QR कोड — फ़ोन कैमरे से स्कैन करके गेम खोलो"/);
  assert.deepEqual(
    ariaLangProblems(`<html lang="hi"><body>${made.svg}</body></html>`), []);
});

test('src aria string-table: hi Devanagari, en/hinglish Roman', async () => {
  const seen = new WeakSet();
  const entries = [];
  const walk = (value, where) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    const keys = Object.keys(value);
    if (keys.length && keys.every((k) => ['hi', 'en', 'hinglish'].includes(k))) {
      if (typeof value.hi === 'string') {
        if (/aria/i.test(where)) entries.push([where, value]);
        return;
      }
      for (const key of Object.keys(value.hi ?? {})) {
        // Function aria (remix) neeche sample se jaancha hai.
        if (/aria/i.test(key) && typeof value.hi[key] === 'string') {
          entries.push([`${where}.${key}`, {
            hi: value.hi[key], en: value.en?.[key],
            hinglish: value.hinglish?.[key],
          }]);
        }
      }
      return;
    }
    for (const [key, item] of Object.entries(value)) walk(item, `${where}.${key}`);
  };
  const files = readdirSync(new URL('src/', root))
    .filter((f) => f.endsWith('.js')).sort();
  for (const file of files) {
    const mod = await import(new URL(`src/${file}`, root));
    for (const [key, value] of Object.entries(mod)) {
      walk(value, `${file.replace(/\.js$/, '')}:${key}`);
    }
  }
  assert.ok(entries.length >= 20, `aria entries ${entries.length}`);
  for (const [where, value] of entries) {
    assert.match(value.hi, /[\u0900-\u097F]/, `${where}.hi`);
    assert.doesNotMatch(value.en, /[\u0900-\u097F]/, `${where}.en`);
    assert.doesNotMatch(value.hinglish, /[\u0900-\u097F]/, `${where}.hinglish`);
  }
  const { listRemixStarters } = await import('../src/remix.js');
  const starters = listRemixStarters();
  assert.ok(starters.length >= 1);
  for (const starter of starters) {
    assert.match(starter.ariaLabel.hi, /[\u0900-\u097F]/);
    assert.doesNotMatch(starter.ariaLabel.en, /[\u0900-\u097F]/);
    assert.doesNotMatch(starter.ariaLabel.hinglish, /[\u0900-\u097F]/);
  }
});

test('generated HTML aria: onboarding/signboard/touch teeno bhasha', () => {
  const view = {
    stepId: 's1', target: 'canvas', progressText: '1/3',
    title: 'T', body: 'B', isFirst: true, isLast: false,
  };
  for (const [lang, attr] of [['hi', 'hi'], ['en', 'en'],
    ['hinglish', 'hi-Latn']]) {
    const html = renderOnboardingHTML(view, lang);
    assert.ok(html.includes(`lang="${attr}"`), lang);
    assert.deepEqual(ariaLangProblems(html, 'onboarding', attr), [], lang);
  }
  for (const [lang, attr] of [['hi', 'hi'], ['en', 'en'],
    ['hinglish', 'hi-Latn']]) {
    const html = signboardCardHTML({ text: 'x', lang: attr }, lang);
    assert.deepEqual(ariaLangProblems(html, 'signboard', attr), [], lang);
  }
  const hinglishCard = signboardCardHTML(
    { text: 'Yahan koodo', lang: 'hi-Latn' }, 'hinglish');
  assert.match(hinglishCard, /aria-label="Board ka sandesh"/);
  assert.match(hinglishCard, />Theek hai</);
  assert.doesNotMatch(hinglishCard, /[\u0900-\u097F]/);
  // Touch: hinglish Roman-only; hi/en jaan-bujhkar bilingual
  // (Wave 38 seema) — dono script, isliye guard pass.
  for (const [lang, attr] of [['hi', 'hi'], ['en', 'en'],
    ['hinglish', 'hi-Latn']]) {
    assert.deepEqual(
      ariaLangProblems(touchControlsHTML(lang), 'touch', attr), [], lang);
  }
  assert.doesNotMatch(touchControlsHTML('hinglish'), /[\u0900-\u097F]/);
});
