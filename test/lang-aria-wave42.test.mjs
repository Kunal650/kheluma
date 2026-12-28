// Wave 42 Task 272: aria bhasha jaanch aur gehri.
// Wave 41 ne static aria-label aur index ke bandhe hue aria
// jaanche the. Is file mein woh kinare hain jo wahan bache
// the: (1) bhasha-select ke option boot par ban kar purani
// bhasha mein reh jaate the aur apna lang nahi lete the;
// (2) rule Jab/Toh select Hinglish mein English label deta
// tha jabki labelHinglish maujood tha; (3) theme/music/size
// ke paas Hinglish label hi nahi tha, Devanagari label
// lang="hi-Latn" ke neeche padha jaata tha; (4) user-text
// (projects option, export h1, signboard card bina lang,
// showText dabba) script ka lang nahi leta tha; (5) tally
// page ki dynamic line shudh English thi lang="hi" ke
// neeche aur progressbar par aria-valuetext nahi tha;
// (6) feedback-status aria-live purani bhasha mein reh
// jaata tha. Sach: real screen-reader/phone UNTESTED,
// users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/strings.js';
import {
  LANG_BINDINGS, langOptionsHTML, userTextLang,
} from '../src/apply-lang.js';
import { RULE_EVENTS, RULE_ACTIONS, ruleParamFormHTML } from '../src/rules.js';
import { THEMES } from '../src/renderer.js';
import { MUSIC_LOOPS } from '../src/sfx.js';
import { LEVEL_SIZES } from '../src/editor.js';
import { signboardCardHTML } from '../src/signboard.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { createDemoGame } from '../src/app.js';
import { thumbnailCard } from '../src/thumbnail.js';
import { backupLabels } from '../src/pilot-backup.js';
import { GATE_CRITERIA } from '../src/scorecard-tally.js';
import { MILESTONES } from '../src/pilot-time-tracker.js';
import {
  createAutosaveIndicator, undoButtonState, redoButtonState,
} from '../src/save-indicator.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const dev = (t) => (String(t).match(/[\u0900-\u097F]/g) || []).length;
const lat = (t) => (String(t).match(/[A-Za-z]/g) || []).length;
const app = read('src/app.js');

test('bhasha-select option: har option apna lang, label UI bhasha ka', () => {
  const want = {
    hi: [['hi', 'hi', 'हिन्दी'], ['en', 'en', 'English'],
      ['hinglish', 'hi-Latn', 'Hinglish (Roman Hindi)']],
    en: [['hi', 'hi', 'हिन्दी'], ['en', 'en', 'English'],
      ['hinglish', 'hi-Latn', 'Hinglish (Roman Hindi)']],
    hinglish: [['hi', 'hi-Latn', 'Hindi (Devanagari)'],
      ['en', 'en', 'English'],
      ['hinglish', 'hi-Latn', 'Hinglish (Roman Hindi)']],
  };
  for (const [ui, options] of Object.entries(want)) {
    const html = langOptionsHTML(ui);
    for (const [value, attr, label] of options) {
      assert.ok(html.includes(
        `<option value="${value}" lang="${attr}">${label}</option>`),
      `${ui} ${value}: ${html}`);
      // Option text ki script uske apne lang se mile.
      if (attr === 'hi') assert.ok(dev(label) > 0, label);
      else assert.equal(dev(label), 0, label);
    }
  }
  assert.equal(langOptionsHTML('junk'), langOptionsHTML('hi'));
  // Boot aur bhasha-badalna dono helper use karein — purana
  // boot-only LANGS.map wala stale vyavhaar wapas na aaye.
  assert.ok((app.match(/langOptionsHTML\(lang\)/g) || []).length >= 2);
  assert.doesNotMatch(app, /LANGS\.map/);
  assert.match(app,
    /langSelect\.innerHTML = langOptionsHTML\(lang\); langSelect\.value = lang;/);
});

test('userTextLang: script se lang, barabar par UI bhasha', () => {
  assert.equal(userTextLang('बारिश वाली गली', 'en'), 'hi');
  assert.equal(userTextLang('बारिश वाली गली', 'hinglish'), 'hi');
  assert.equal(userTextLang('Monsoon Lane', 'hi'), 'hi-Latn');
  assert.equal(userTextLang('Monsoon Lane', 'hinglish'), 'hi-Latn');
  assert.equal(userTextLang('Monsoon Lane', 'en'), 'en');
  assert.equal(userTextLang('गली Lane', 'en'), 'en'); // barabar: UI
  assert.equal(userTextLang('123 🎮', 'hinglish'), 'hi-Latn');
  assert.equal(userTextLang('', 'junk'), 'hi');
  assert.equal(userTextLang(null, 'en'), 'en');
  // Projects select ka user-naam option yahi lang leta hai.
  assert.match(app, /lang="\$\{userTextLang\(p\.name, lang\)\}"/);
});

test('rule Jab/Toh select: Hinglish mein Hinglish label, English nahi', () => {
  for (const entry of [...RULE_EVENTS, ...RULE_ACTIONS]) {
    assert.ok(entry.labelHinglish, entry.id);
    assert.equal(dev(entry.labelHinglish), 0, entry.id);
    assert.ok(dev(entry.labelHi) > 0, entry.id);
    assert.equal(dev(entry.labelEn), 0, entry.id);
  }
  // Boot + applyLang dono jagah tri pick; purana hi/en-only
  // pick (Hinglish = English) kahin na bache.
  assert.equal((app.match(/\be\.labelHinglish/g) || []).length, 2);
  assert.equal((app.match(/\ba\.labelHinglish/g) || []).length, 2);
  assert.doesNotMatch(app, /lang === 'hi' \? [ea]\.labelHi : [ea]\.labelEn/);
});

test('theme/music/size Hinglish label Roman, har jagah wahi pick', () => {
  for (const [where, table] of [['theme', THEMES], ['music', MUSIC_LOOPS]]) {
    for (const [id, item] of Object.entries(table)) {
      assert.ok(item.labelHinglish, `${where} ${id}`);
      assert.equal(dev(item.labelHinglish), 0, `${where} ${id}`);
      assert.ok(dev(item.labelHi) > 0, `${where} ${id}`);
    }
  }
  for (const size of LEVEL_SIZES) {
    assert.ok(size.labelHinglish, size.id);
    assert.equal(dev(size.labelHinglish), 0, size.id);
  }
  // Select option, template card aur share caption — teeno
  // Hinglish mein labelHinglish lein, Devanagari labelHi nahi.
  for (const pin of ['t.labelHinglish', 'm.labelHinglish',
    'z.labelHinglish', 'MUSIC_LOOPS[preview.music].labelHinglish',
    'theme.labelHinglish', 'card.theme.labelHinglish']) {
    assert.ok(app.includes(pin), pin);
  }
  assert.doesNotMatch(app, /lang === 'en' \? [tmz]\.labelEn : [tmz]\.labelHi/);
  // Share-card theme Hinglish label saath le jaaye.
  const card = thumbnailCard(createDemoGame());
  assert.equal(card.theme.labelHinglish, 'Gali');
});

test('rule form: showText dabba apna lang, hint describedby sahi', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const html = ruleParamFormHTML('then', 'showText', { lang });
    assert.match(html, /id="rule-then-param-textHi"[^>]*lang="hi"/, lang);
    assert.match(html, /id="rule-then-param-textEn"[^>]*lang="en"/, lang);
    // Label UI bhasha ka; sirf textHi dabbe ka Devanagari
    // default (शाबाश!) lang="hi" ke andar hai.
    const label = html.match(/<label[^>]*>([^<]*)<\/label>/)[1];
    if (lang === 'hi') assert.ok(dev(label) > 0, label);
    else assert.equal(dev(label), 0, label);
  }
  // aria-describedby ka target maujood, hint text UI script mein.
  for (const lang of ['hi', 'en', 'hinglish']) {
    const html = ruleParamFormHTML('when', 'coinCollected', { lang });
    assert.match(html, /aria-describedby="rule-when-param-count-hint"/);
    const hint = html.match(/id="rule-when-param-count-hint">([^<]*)</)[1];
    if (lang === 'hi') assert.ok(dev(hint) > 0, hint);
    else assert.equal(dev(hint), 0, hint);
  }
});

test('signboard card: lang na ho/anjaan ho to script hi sach', () => {
  // Devanagari board Hinglish/English UI mein bhi lang="hi".
  for (const ui of ['hi', 'en', 'hinglish']) {
    assert.match(signboardCardHTML({ text: 'यहाँ कूदो!' }, ui),
      /<p class="signboard-text" lang="hi">/, ui);
    assert.match(signboardCardHTML({ text: 'यहाँ कूदो!', lang: 'fr' }, ui),
      /lang="hi"/, `${ui} anjaan lang`);
  }
  // Roman board: English UI mein en, baaki mein hi-Latn.
  assert.match(signboardCardHTML({ text: 'Yahan koodo!' }, 'en'),
    /lang="en"/);
  assert.match(signboardCardHTML({ text: 'Yahan koodo!' }, 'hinglish'),
    /lang="hi-Latn"/);
  assert.match(signboardCardHTML({ text: 'Yahan koodo!' }, 'hi'),
    /lang="hi-Latn"/);
  // Diya gaya sahi lang bharosa hai (textHi/textEn field).
  assert.match(signboardCardHTML({ text: 'x', lang: 'hi' }, 'en'),
    /lang="hi"/);
  assert.match(signboardCardHTML({ text: 'x', lang: 'hinglish' }, 'hi'),
    /lang="hi-Latn"/);
});

test('export h1 user-naam script-lang, shell aria export bhasha mein', () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  const sources = { css: read('styles.css'), jsModules };
  const cases = [
    ['बारिश वाली गली', 'en', 'hi'],
    ['बारिश वाली गली', 'hinglish', 'hi'],
    ['Monsoon Lane', 'hi', 'hi-Latn'],
    ['Monsoon Lane', 'hinglish', 'hi-Latn'],
    ['Monsoon Lane', 'en', 'en'],
    ['बारिश वाली गली', 'hi', 'hi'],
  ];
  for (const [name, lang, attr] of cases) {
    const game = createDemoGame();
    game.name = name;
    const out = buildExportHtml(game, sources, { lang });
    assert.equal(out.ok, true, JSON.stringify(out.errors));
    assert.ok(out.html.includes(`<h1 lang="${attr}">`), `${name} ${lang}`);
    // Shell ke aria-label describedby samet export bhasha mein.
    const shell = out.html
      .replace(/<script>[\s\S]*?<\/script>/, '')
      .replace(/<style>[\s\S]*?<\/style>/, '');
    const htmlLang = lang === 'hinglish' ? 'hi-Latn' : lang;
    assert.ok(shell.includes(`<html lang="${htmlLang}">`));
    for (const m of shell.matchAll(/aria-label="([^"]*)"/g)) {
      if (htmlLang === 'hi') assert.ok(dev(m[1]) > 0, m[1]);
      else assert.equal(dev(m[1]), 0, m[1]);
    }
    assert.match(shell, /aria-describedby="help"/);
    assert.match(shell, /id="help">/);
  }
});

test('STRINGS script invariant: apvaad sirf jaane-pehchane', () => {
  // en/hinglish mein Devanagari sirf bhasha-naam autonym.
  for (const lang of ['en', 'hinglish']) {
    const bad = Object.entries(STRINGS[lang])
      .filter(([, v]) => typeof v === 'string' && dev(v) > 0)
      .map(([k]) => k);
    assert.deepEqual(bad, lang === 'en' ? ['langHi'] : [], lang);
  }
  // hi mein shudh-Roman sirf descriptor (lang="en" span),
  // board line (coordinator seema) aur do bhasha-naam.
  const romanHi = Object.entries(STRINGS.hi)
    .filter(([, v]) => typeof v === 'string' && dev(v) === 0 && lat(v) >= 4)
    .map(([k]) => k).sort();
  assert.deepEqual(romanHi,
    ['board', 'descriptor', 'langEn', 'langHinglish']);
});

test('tally page: valuetext update, dynamic line shudh English nahi', () => {
  const html = read('scorecard-tally.html');
  assert.match(html, /aria-valuetext', '0 \/ ' \+ criterion\.target/);
  assert.match(html, /aria-valuetext', c\.actual \+ ' \/ ' \+ c\.target/);
  assert.ok(html.includes('पायलट गेट Pilot gate'));
  assert.ok(html.includes('असली फ़ोन जाँच Real-phone check'));
  assert.ok(html.includes('कुल मिलाकर Overall: PASS'));
  assert.ok(html.includes('कुल मिलाकर Overall: pending'));
  assert.doesNotMatch(html, /'Real-phone check: /);
  assert.doesNotMatch(html, /'Overall: /);
  // Progressbar aria-label Hindi, page lang="hi" ke neeche sahi.
  for (const c of GATE_CRITERIA) assert.ok(dev(c.labelHi) > 0, c.key);
});

test('pilot dynamic label: backup tri script, tracker milestone Hindi', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const [key, value] of Object.entries(backupLabels(lang))) {
      if (typeof value !== 'string') continue;
      if (lang === 'hi') {
        assert.ok(dev(value) > 0 || lat(value) < 4, `${key}: ${value}`);
      } else {
        assert.equal(dev(value), 0, `${lang} ${key}: ${value}`);
      }
    }
  }
  for (const m of MILESTONES) assert.ok(dev(m.labelHi) > 0, m.key);
  // Verify checkbox aria jaan-bujhkar bilingual (Hindi pehle),
  // page lang="hi" — dono script, ek-tarfa jhooth nahi.
  const verify = read('src/verify.js');
  assert.match(verify, /aria-label', `\$\{check\.hi\} \/ \$\{check\.en\}`/);
});

test('bhasha badalne par stale aria-live na rahe, bandhe hisse update', () => {
  // Feedback summary purani bhasha mein aria-live mein na atke.
  assert.match(app,
    /if \(langChanged\) setLiveText\(el\('feedback-status'\), ''\);/);
  // Canvas aria-label aur uska describedby target (help-text)
  // dono binding mein — ek badle, doosra purana, aisa nahi.
  assert.ok(LANG_BINDINGS.some((b) =>
    b.id === 'game' && b.key === 'canvasLabel' && b.attr === 'aria-label'));
  assert.ok(LANG_BINDINGS.some((b) => b.id === 'help-text' && b.key === 'help'));
  for (const lang of ['hi', 'en', 'hinglish']) {
    if (lang === 'hi') {
      assert.ok(dev(STRINGS.hi.canvasLabel) > 0);
      assert.ok(dev(STRINGS.hi.help) > 0);
    } else {
      assert.equal(dev(STRINGS[lang].canvasLabel), 0, lang);
      assert.equal(dev(STRINGS[lang].help), 0, lang);
    }
  }
  // Save indicator bhasha badalne par dikhta state dobara bole.
  const seen = [];
  const indicator = createAutosaveIndicator(
    (state) => seen.push(state.text), 0, { lang: 'hi' });
  indicator.saved(Date.now());
  indicator.setLang('en');
  indicator.setLang('hinglish');
  assert.equal(seen.length, 3);
  assert.ok(dev(seen[0]) > 0, seen[0]);
  assert.equal(dev(seen[1]), 0, seen[1]);
  assert.equal(dev(seen[2]), 0, seen[2]);
  // Undo/redo aria teeno bhasha mein script-sahi.
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const state of [undoButtonState(null, lang),
      redoButtonState(null, lang)]) {
      if (lang === 'hi') assert.ok(dev(state.ariaLabel) > 0);
      else assert.equal(dev(state.ariaLabel), 0, state.ariaLabel);
    }
  }
});
