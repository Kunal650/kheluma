// Wave 43 Task 277: select elements ki aria/lang jaanch.
// Wave 41/42 ne aam aria-label aur bhasha-select option
// jaanche the; is file mein har select (index ke 8 static +
// rule-param dynamic) ek saath bandha hai: (1) har select ka
// aria-label bhasha badalne par update ho, stale bilingual
// fallback na atke; (2) Hinglish mein html lang="hi-Latn" aur
// option/aria Roman, Hindi Devanagari, English Roman;
// (3) option label bhasha ke saath dobara banein aur chuni
// value bachi rahe; (4) stale select ke asal bug — game
// badalne/undo par theme-music-size purane game ke, projects
// refresh par chuna game gayab, non-standard size par select
// pehla size jhooth bolta tha, bhasha badalne par rule-param
// choice reset hoti thi — sab fix pin hue. Sach: real
// screen-reader/phone UNTESTED, users 0, revenue ₹0,
// pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/strings.js';
import { LANG_BINDINGS, applyLangTo } from '../src/apply-lang.js';
import {
  RULE_EVENTS, RULE_ACTIONS, ruleParamFormHTML,
} from '../src/rules.js';
import { THEMES } from '../src/renderer.js';
import { MUSIC_LOOPS } from '../src/sfx.js';
import { LEVEL_SIZES } from '../src/editor.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const dev = (t) => (String(t).match(/[\u0900-\u097F]/g) || []).length;
const lat = (t) => (String(t).match(/[A-Za-z]/g) || []).length;
const app = read('src/app.js');
const index = read('index.html');

// index.html ke saare static select aur unki aria binding key.
const SELECTS = {
  lang: 'language',
  'theme-select': 'themeLabel',
  'music-select': 'musicLabel',
  'level-size': 'levelSizeLabel',
  projects: 'myProjects',
  'rule-when': 'jab',
  'rule-then': 'toh',
  'fb-return': 'fbReturn',
};

test('inventory: index ke select exact yahi 8, sab par aria-label', () => {
  const found = [...index.matchAll(/<select id="([^"]+)"([^>]*)>/g)];
  assert.deepEqual(found.map((m) => m[1]).sort(),
    Object.keys(SELECTS).sort());
  for (const [, id, rest] of found) {
    const aria = rest.match(/aria-label="([^"]*)"/)?.[1] ?? '';
    assert.ok(aria, `${id} aria-label gayab`);
    // Static fallback bilingual hai (JS band ho to bhi dono
    // script), lang="hi" ke neeche ek-tarfa jhooth nahi.
    assert.ok(dev(aria) > 0 && lat(aria) > 0, `${id}: ${aria}`);
    // Select par lang override nahi — html lang hi uski awaaz,
    // isliye bhasha badalte hi aria bhi badalna zaroori hai.
    assert.doesNotMatch(rest, /\blang=/, id);
  }
  assert.match(index, /<html lang="hi">/);
});

test('har select aria binding bandha, text binding option na mitaaye', () => {
  for (const [id, key] of Object.entries(SELECTS)) {
    assert.ok(LANG_BINDINGS.some((b) =>
      b.id === id && b.key === key && b.attr === 'aria-label'),
    `${id} -> ${key} aria binding`);
    assert.ok(!LANG_BINDINGS.some((b) => b.id === id && !b.attr),
      `${id} par text binding nahi`);
    // Aria text teeno bhasha mein script-sahi.
    assert.ok(dev(STRINGS.hi[key]) > 0, `hi ${key}`);
    assert.equal(dev(STRINGS.en[key]), 0, `en ${key}`);
    assert.equal(dev(STRINGS.hinglish[key]), 0, `hinglish ${key}`);
    assert.ok(lat(STRINGS.hinglish[key]) >= 2, `hinglish ${key}`);
  }
});

test('bhasha badalna: har select aria update, stale kabhi na atke', () => {
  const els = new Map(Object.keys(SELECTS).map((id) => [id, {
    attrs: { 'aria-label': 'STALE' },
    setAttribute(k, v) { this.attrs[k] = v; },
  }]));
  const doc = {
    getElementById: (id) => els.get(id) ?? null,
    querySelector: () => null, querySelectorAll: () => [],
  };
  // Poora chakkar: hi -> en -> hinglish -> hi, har kadam par
  // har select usi bhasha ka bole, pichhli bhasha ka nahi.
  for (const lang of ['hi', 'en', 'hinglish', 'hi', 'hinglish']) {
    applyLangTo(doc, lang);
    for (const [id, key] of Object.entries(SELECTS)) {
      assert.equal(els.get(id).attrs['aria-label'],
        STRINGS[lang][key], `${lang} ${id}`);
    }
  }
  // Hinglish html lang hi-Latn hai, 'hinglish' naam nahi.
  assert.match(app,
    /doc\.documentElement\.lang = lang === 'hinglish' \? 'hi-Latn' : lang;/);
});

test('option label: theme/music/size/rule tri script-sahi, rebuild pin', () => {
  const tables = [
    ...Object.values(THEMES), ...Object.values(MUSIC_LOOPS),
    ...LEVEL_SIZES,
    ...RULE_EVENTS, ...RULE_ACTIONS,
  ];
  assert.ok(tables.length >= 27, `tables ${tables.length}`);
  for (const item of tables) {
    assert.ok(dev(item.labelHi) > 0, JSON.stringify(item));
    assert.equal(dev(item.labelEn), 0, JSON.stringify(item));
    assert.equal(dev(item.labelHinglish), 0, JSON.stringify(item));
  }
  // Music ka 'none' option bhi teeno bhasha mein.
  assert.ok(dev(STRINGS.hi.musicNone) > 0);
  assert.equal(dev(STRINGS.en.musicNone), 0);
  assert.equal(dev(STRINGS.hinglish.musicNone), 0);
  // Rebuild raaste: applyLang rule + lang select, syncWave9
  // theme/music/size; chuni value har jagah bachi rehti hai.
  assert.match(app, /langSelect\.innerHTML = langOptionsHTML\(lang\); langSelect\.value = lang;/);
  assert.match(app, /if \(wv\) whenSelect\.value = wv;/);
  assert.match(app, /if \(tv\) thenSelect\.value = tv;/);
  assert.match(app, /themeSel\.value = THEMES\[st\.theme\] \? st\.theme : 'gali';/);
  assert.match(app, /musicSel\.value = MUSIC_LOOPS\[st\.music\] \? st\.music : 'none';/);
  assert.match(app, /if \(cur\) sizeSel\.value = cur\.id;/);
  // fb-return option text binding se badalte hain, value wahi.
  for (const [value, key] of [['', 'fbChoose'], ['haan', 'fbYes'],
    ['na', 'fbNo']]) {
    assert.ok(LANG_BINDINGS.some((b) =>
      b.selector === `#fb-return option[value="${value}"]` &&
      b.key === key && !b.attr), `fb-return ${value}`);
    assert.ok(index.includes(`<option value="${value}">`), value);
  }
});

test('bug: game badalne/undo par select purane game ke na rahein', () => {
  // adoptGame (import/project/template/new/remix/share) ab
  // theme/music/volume/size naye game se sync karta hai.
  const adopt = app.match(/function adoptGame[\s\S]*?\n  \}/)[0];
  assert.match(adopt, /syncWave9Controls\(\);/);
  // Undo/redo resize lauta sakta hai — button aur keyboard dono.
  assert.match(app,
    /undoBtn\?\..*if \(undo\(editor\)\) \{ queueAutosave\(\); syncWave9Controls\(\); \}/);
  assert.match(app,
    /redoBtn\?\..*if \(redo\(editor\)\) \{ queueAutosave\(\); syncWave9Controls\(\); \}/);
  assert.match(app,
    /if \(it\.type === 'undo' \|\| it\.type === 'redo'\) syncWave9Controls\(\);/);
});

test('bug: projects refresh chuna game na mitaaye, naam lang script ka', () => {
  // Task 282: preserve-chosen template/import ke baad purana
  // game jhooth bolta tha — ab refresh asal current
  // (autosaver id) chunta hai, purani async list stale hai.
  assert.match(app, /const current = autosaver\.id;/);
  assert.match(app,
    /projectSelect\.value = current && list\.some\(\(p\) => p\.id === current\) \? current : '';/);
  assert.match(app, /if \(seq !== refreshSeq\) return;/);
  // User-naam option apna lang leta hai (Wave 42), placeholder
  // UI bhasha ka hai isliye html lang se sahi padha jaata hai.
  assert.match(app, /lang="\$\{userTextLang\(p\.name, lang\)\}"/);
  assert.match(app, /<option value="">\$\{escapeHTML\(S\.myProjects\)\}<\/option>/);
});

test('bug: non-standard size par select asal size bole, pehla nahi', () => {
  assert.ok(dev(STRINGS.hi.levelSizeCurrent) > 0);
  assert.equal(dev(STRINGS.en.levelSizeCurrent), 0);
  assert.equal(dev(STRINGS.hinglish.levelSizeCurrent), 0);
  assert.match(app, /escapeHTML\(S\.levelSizeCurrent\)\} \(\$\{editor\.game\.width\}×\$\{editor\.game\.height\}\)/);
  assert.match(app, /<option value="" selected>/);
  // Standard size par woh extra option nahi banta.
  assert.match(app, /sizeSel\.innerHTML = \(cur \? '' :/);
});

test('bug: bhasha badalne par rule-param choice reset na ho', () => {
  assert.match(app, /function renderRuleParams\(keepValues = false\)/);
  assert.match(app, /collectRuleParams\(el\.querySelectorAll\('\[data-rule-param\]'\)\)/);
  assert.match(app, /renderRuleParams\(true\); \/\/ Task 277/);
  // Task 282: seedha listener dene se Event keepValues ban
  // jaata tha (badli side purani value rakhti thi) — ab badli
  // side default, dusri side bachi; keep-true bhasha +
  // entity-sync dono par hai.
  assert.doesNotMatch(app,
    /addEventListener\('change', renderRuleParams\)/);
  assert.match(app,
    /whenSelect\?\.addEventListener\('change', \(\) => renderRuleParams\('then'\)\);/);
  assert.match(app,
    /thenSelect\?\.addEventListener\('change', \(\) => renderRuleParams\('when'\)\);/);
});

test('rule-param select: label juda, option script sahi, stale current bache', () => {
  const entities = [
    { id: 'door-1', type: 'door' }, { id: 'switch-1', type: 'switch' },
  ];
  for (const lang of ['hi', 'en', 'hinglish']) {
    // Sound select: label for=id, har option UI script mein.
    const sound = ruleParamFormHTML('then', 'playSound',
      { lang, values: { name: 'coin' } });
    assert.match(sound,
      /<label for="rule-then-param-name">[^<]+<\/label><select id="rule-then-param-name"/,
      lang);
    assert.match(sound, /<option value="coin" selected>/, lang);
    const label = sound.match(/<label[^>]*>([^<]*)<\/label>/)[1];
    if (lang === 'hi') assert.ok(dev(label) > 0, label);
    else assert.equal(dev(label), 0, `${lang} ${label}`);
    for (const m of sound.matchAll(/<option[^>]*>([^<]*)<\/option>/g)) {
      if (lang === 'hi') assert.ok(dev(m[1]) > 0, m[1]);
      else assert.equal(dev(m[1]), 0, `${lang} ${m[1]}`);
    }
    // Entity select: any/choose UI bhasha mein, id option
    // pehchan hai (anuvaad nahi), chuna hua selected rahe.
    const door = ruleParamFormHTML('when', 'doorOpened',
      { lang, entities, values: { doorId: 'door-1' } });
    assert.match(door, /<option value="door-1" selected>door-1<\/option>/);
    const any = door.match(/<option value=""[^>]*>([^<]*)<\/option>/)[1];
    if (lang === 'hi') assert.ok(dev(any) > 0, any);
    else assert.equal(dev(any), 0, `${lang} ${any}`);
    // Stale current (entity mit gaya) chup-chaap gayab nahi —
    // selected option ban kar dikhta hai, SR wahi bolega.
    const stale = ruleParamFormHTML('then', 'openDoor',
      { lang, entities, values: { doorId: 'door-9' } });
    assert.match(stale,
      /<option value="door-9" selected>door-9<\/option>/, lang);
  }
  // Param label table bhi tri script-sahi.
  for (const entry of [...RULE_EVENTS, ...RULE_ACTIONS]) {
    for (const p of entry.params) {
      assert.ok(dev(p.labelHi) > 0, `${entry.id}.${p.name}`);
      assert.equal(dev(p.labelEn), 0, `${entry.id}.${p.name}`);
      assert.equal(dev(p.labelHinglish), 0, `${entry.id}.${p.name}`);
    }
  }
});
