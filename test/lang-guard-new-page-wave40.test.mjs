// Task 262 (Wave 40): lang guard nayi page par.
// Wave 38/39 ne lang="hinglish" -> hi-Latn fix kiya tha;
// yahan mutation proof hai: astayi nayi page (root/subfolder)
// bina lang / galat lang / khaali lang ke saath daali to
// Wave 39 guard fail karta hai ya nahi. Buniyadi galtiyan
// pakdi gayin, par saat chhed mile — .HTML/.htm extension,
// symlink page, script mein el.lang='hinglish', single-quote
// lang='en' ke neeche Devanagari, chhote-chhote English
// block, lamba English aria-label, aur sahi page
// <html dir="ltr" lang="hi"> par jhootha fail. Guard
// test/lang-guard-core.mjs mein sakht hua; neeche wahi
// mutation ab permanent test hain (page asal mein nahi
// banti, guard ko seedha khilayi jaati hai; discovery ke
// liye astayi folder banta aur mit jaata hai).
// Dynamic kinare: bhasha badalne par descriptor ka English
// hissa lang="en" mein rahe, export mein user ka game naam
// lang nahi tode. Real phone/screen-reader UNTESTED.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync, mkdtempSync, mkdirSync, writeFileSync,
  symlinkSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { discoverHtmlFiles, langProblems } from './lang-guard-core.mjs';
import { descriptorHTML, applyLangTo } from '../src/apply-lang.js';
import { STRINGS } from '../src/strings.js';
import { createDemoGame } from '../src/app.js';
import {
  buildExportHtml, EXPORT_REQUIRED_MODULES, normalizeExportLang,
} from '../src/exporter.js';
import { createTextCard, signboardCardHTML } from '../src/signboard.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const HINDI = '<p>यह एक हिंदी पृष्ठ है जिसमें काफी हिंदी पाठ ' +
  'लिखा हुआ है ताकि भाषा साफ रहे।</p>';
const page = (htmlAttrs, body) =>
  `<!DOCTYPE html><html${htmlAttrs}><head><title>x</title></head>` +
  `<body>${body}</body></html>`;
const bad = (html, label) => {
  const problems = langProblems(html, 'zz-mut.html');
  assert.ok(problems.length > 0, `${label}: guard fail hona chahiye tha`);
  return problems;
};
const good = (html, label) =>
  assert.deepEqual(langProblems(html, 'zz-mut.html'), [], label);

test('mutation: root/subfolder nayi page bina lang, hinglish, khaali, en — sab fail', () => {
  bad(page('', HINDI), 'bina lang');
  bad(page(' lang="hinglish"', HINDI), 'lang=hinglish');
  bad(page(' lang=""', HINDI), 'khaali lang');
  bad(page(' lang="en"', HINDI), 'Hindi content par en');
  bad(page(' lang="hi-Latn"', HINDI), 'Devanagari par hi-Latn');
  bad(page(' lang="HI"', HINDI), 'bada HI canonical nahi');
  bad(page(' lang="hi "', HINDI), 'trailing space');
  bad(page(" lang='hinglish'", HINDI), 'single-quote hinglish');
  bad(page(' lang=hinglish', HINDI), 'unquoted hinglish');
  bad(page(' LANG="hinglish"', HINDI), 'uppercase LANG');
  bad(page(' lang = "hinglish"', HINDI), 'space wala lang');
  bad(page(' lang="hi" lang="en"', HINDI), 'duplicate lang');
  bad('<!DOCTYPE html><body>' + HINDI + '</body>', 'html tag hi nahi');
  bad(page(' lang="hi"', HINDI) + '<html lang="en"></html>', 'do html tag');
});

test('mutation: sahi nayi page pass — attribute kram/quoting jhootha fail nahi', () => {
  good(page(' lang="hi"', HINDI), 'seedha sahi page');
  good(page(' dir="ltr" lang="hi"', HINDI), 'dir pehle (pehle jhootha fail tha)');
  good(page(" lang='hi'", HINDI), 'single-quote hi');
  good(page(' lang=hi', HINDI), 'unquoted hi');
  good(page(' lang="hi"',
    HINDI + '<p lang="en">This English line is marked correctly here</p>' +
    '<p lang="hi-Latn">Ye Roman Hindi line sahi chinhit hai doston</p>' +
    '<button data-lang="hinglish">Hinglish</button>'),
  'andar ke sahi lang + data-lang=hinglish (woh code hai, attribute nahi)');
  // Comment mein likha lang=hinglish asal page nahi hai.
  good(page(' lang="hi"', HINDI + '<!-- lang="hinglish" mat likho -->'),
    'comment wala zikr');
});

test('mutation: andar ke galat lang har quoting mein pakde jaayein', () => {
  const roman = 'Yahan koodo doston'; // chhota: block guard akela nahi pakdega
  bad(page(' lang="hi"', HINDI + `<p lang='hinglish'>${roman}</p>`), 'single-quote');
  bad(page(' lang="hi"', HINDI + `<p lang=hinglish>${roman}</p>`), 'unquoted');
  bad(page(' lang="hi"', HINDI + `<p LANG="hinglish">${roman}</p>`), 'uppercase');
  bad(page(' lang="hi"', HINDI + `<p lang = "hinglish">${roman}</p>`), 'space');
  bad(page(' lang="hi"', HINDI + `<p lang="">${HINDI}</p>`), 'khaali andar wala');
  bad(page(' lang="hi"', HINDI + `<p xml:lang="hinglish">${roman}</p>`), 'xml:lang');
  bad(page(' lang="hi"', HINDI + `<p lang="fr">${roman}</p>`), 'anjaan bhasha');
  // Pehle nikal jaata tha: single-quote lang='en' ke neeche Devanagari.
  bad(page(' lang="hi"',
    "<p lang='en'>यह पूरा अनुच्छेद हिंदी में लिखा हुआ है दोस्तों</p>"),
  'single-quote en ke neeche Devanagari');
});

test('mutation: script mein lang badalna bhi guard mein hai', () => {
  bad(page(' lang="hi"', HINDI +
    "<script>document.documentElement.lang='hinglish';</script>"),
  "el.lang='hinglish' (pehle nikal jaata tha)");
  bad(page(' lang="hi"', HINDI +
    '<script>el.setAttribute("lang", "hinglish");</script>'),
  'setAttribute lang hinglish');
  bad(page(' lang="hi"', HINDI +
    "<script>box.innerHTML = `<p lang='hinglish'>Yahan koodo</p>`;</script>"),
  'template mein lang=hinglish');
  good(page(' lang="hi"', HINDI +
    "<script>let lang = 'hinglish'; el.lang = lang === 'hinglish' " +
    "? 'hi-Latn' : lang; btn.dataset.lang = 'hinglish';</script>"),
  'andar ka code hinglish + hi-Latn mapping + dataset sahi hai');
});

test('mutation: chhote English block aur lamba aria-label bhi pakde jaayein', () => {
  // Har block <25 akshar — pehle poora English page nikal jaata tha.
  bad(page(' lang="hi"',
    Array.from({ length: 10 }, (_, i) =>
      `<p>English line number ${i} here ok</p>`).join('')),
  'chhote-chhote English block');
  bad(page(' lang="hi"', HINDI +
    '<button aria-label="Download the complete backup file right now please">' +
    'ठीक</button>'),
  'lamba English aria-label lang=hi ke neeche (pehle nikal jaata tha)');
  bad(page(' lang="hi"', HINDI +
    '<section lang="en" aria-label="यह खंड हिंदी में है दोस्तों"></section>'),
  'Devanagari aria-label lang=en ke neeche');
  good(page(' lang="hi"', HINDI +
    '<button aria-label="जाँच चलाओ — Run the automatic checks">जाँचो</button>'),
  'mila-jula aria-label purana vyavhaar hai');
});

test('discovery: .HTML/.htm/subfolder/symlink page bhi guard mein aaye', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-lang-`);
  try {
    writeFileSync(`${dir}/a.html`, page(' lang="hi"', HINDI));
    writeFileSync(`${dir}/b.HTML`, page('', HINDI));
    writeFileSync(`${dir}/c.htm`, page('', HINDI));
    mkdirSync(`${dir}/sub`);
    writeFileSync(`${dir}/sub/d.html`, page('', HINDI));
    writeFileSync(`${dir}/target.txt`, page('', HINDI));
    symlinkSync(`${dir}/target.txt`, `${dir}/e.html`);
    mkdirSync(`${dir}/node_modules`);
    writeFileSync(`${dir}/node_modules/f.html`, page('', HINDI));
    const found = discoverHtmlFiles(pathToFileURL(`${dir}/`));
    assert.deepEqual(found,
      ['a.html', 'b.HTML', 'c.htm', 'e.html', 'sub/d.html']);
    // Bina lang wali har mili page guard fail kare.
    for (const file of found.slice(1)) {
      bad(readFileSync(`${dir}/${file}`, 'utf8'), file);
    }
    good(readFileSync(`${dir}/a.html`, 'utf8'), 'a.html sahi hai');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('asal repo ki sab pages naye sakht guard mein saaf hain', () => {
  const pages = discoverHtmlFiles();
  assert.ok(pages.length >= 13, `pages: ${pages.join(', ')}`);
  for (const file of pages) {
    assert.deepEqual(langProblems(read(file), file), [], file);
  }
  // Wave 40 fix: verify ka English aria-label Hindi hua.
  assert.match(read('verify.html'),
    /aria-label="पायलट पहली बैठक — फ़ोन जाँच"/);
});

test('dynamic: bhasha badalne par descriptor ka English hissa lang="en" mein rahe', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const html = descriptorHTML(lang);
    assert.ok(html.startsWith(
      '<span lang="en">Kheluma: make 2D games in your browser</span> · '),
    `${lang}: ${html}`);
    assert.ok(html.includes(STRINGS[lang].headerTagline.split(' · ')[1]),
      `${lang}: baaki hissa apni bhasha mein`);
    assert.ok(!html.includes('lang="hinglish"'));
  }
  // Anjaan bhasha Hindi par gire, span phir bhi rahe.
  assert.equal(descriptorHTML('xx'), descriptorHTML('hi'));
  assert.equal(descriptorHTML(undefined), descriptorHTML('hi'));
  // App applyLang ke baad descriptor span dobara lagata hai
  // (textContent binding use mita deta tha).
  assert.match(read('src/app.js'),
    /desc\.innerHTML = descriptorHTML\(lang\);/);
  assert.match(read('src/app.js'),
    /doc\.documentElement\.lang = lang === 'hinglish' \? 'hi-Latn' : lang;/);
  // applyLangTo khud html lang nahi chhuta — woh app ka kaam hai;
  // anjaan bhasha par Hindi text lage.
  const el = { textContent: '' };
  const doc = {
    documentElement: { lang: 'hi' },
    getElementById: () => null,
    querySelector: (sel) => (sel === '.descriptor' ? el : null),
    querySelectorAll: () => [],
  };
  assert.equal(applyLangTo(doc, 'xx').lang, 'hi');
  assert.equal(el.textContent, STRINGS.hi.headerTagline);
  assert.equal(doc.documentElement.lang, 'hi');
});

test('export kinare: user ka game naam lang nahi todta, anjaan bhasha Hindi', () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  const sources = { css: read('styles.css'), jsModules };
  const evilNames = [
    '"><html lang="hinglish">x',
    'मेरा खेल lang="hinglish"',
    '</title><script>alert(1)</script>',
    'a & b <c> "d"',
  ];
  for (const name of evilNames) {
    const game = createDemoGame();
    game.name = name;
    const out = buildExportHtml(game, sources, { lang: 'hinglish' });
    assert.equal(out.ok, true, name);
    assert.equal((out.html.match(/<html\b/g) || []).length, 1,
      `${name}: ek hi html tag`);
    assert.ok(out.html.includes('<html lang="hi-Latn">'), name);
    assert.ok(!out.html.includes('lang="hinglish"'),
      `${name}: user text se lang="hinglish" nahi bane`);
  }
  for (const lang of ['HINGLISH', 'hi-Latn', 'en-US', '', ' hinglish ',
    null, undefined, 42]) {
    assert.equal(normalizeExportLang(lang), 'hi', `lang=${String(lang)}`);
  }
  assert.equal(normalizeExportLang('hinglish'), 'hinglish');
});

test('user signboard text lang attribute nahi todta', () => {
  const card = createTextCard(
    { id: 'b1', type: 'signboard',
      props: { text: '"><p lang="hinglish">yahan koodo doston' } }, 'hi');
  const html = signboardCardHTML(card, 'hi');
  assert.ok(!html.includes('lang="hinglish"'), html);
  assert.match(html, /<p class="signboard-text" lang="(hi|en|hi-Latn)">/);
});
