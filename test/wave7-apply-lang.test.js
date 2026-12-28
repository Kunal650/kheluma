// Wave 7 Task 83 (NOVICE-AUDIT F9): applyLang coverage for static UI.
// Bindings map index.html elements -> strings.js keys; applyLangTo must
// work on a fake DOM, switch hi -> en -> hinglish, and never throw on
// missing elements (needsId bindings are no-ops until ids exist).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/strings.js';
import { LANG_BINDINGS, NEEDS_ID_SUGGESTIONS, applyLangTo } from '../src/apply-lang.js';
import { ENTITY_PALETTE } from '../src/editor.js';

const LANGS = ['hi', 'en', 'hinglish'];
const indexHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// --- Minimal fake DOM: tag/id/class/attr + descendant selectors only ---
function el(tag, { id = '', classes = [], attrs = {}, parent = null, text = '' } = {}) {
  const node = {
    tag, id, classes, attrs: { ...attrs }, parent, children: [], textContent: text,
    setAttribute(name, value) { this.attrs[name] = value; },
    getAttribute(name) { return this.attrs[name] ?? null; },
  };
  if (parent) parent.children.push(node);
  return node;
}
function matchesSimple(node, part) {
  const m = part.match(/^([a-z0-9]*)((?:[#.][\w-]+|\[[^\]]+\])*)$/i);
  if (!m) return false;
  if (m[1] && node.tag !== m[1].toLowerCase()) return false;
  for (const token of m[2].match(/[#.][\w-]+|\[[^\]]+\]/g) ?? []) {
    if (token[0] === '#') { if (node.id !== token.slice(1)) return false; }
    else if (token[0] === '.') { if (!node.classes.includes(token.slice(1))) return false; }
    else {
      const am = token.slice(1, -1).match(/^([\w-]+)(?:="([^"]*)")?$/);
      if (!am || !(am[1] in node.attrs)) return false;
      if (am[2] !== undefined && node.attrs[am[1]] !== am[2]) return false;
    }
  }
  return true;
}
function matches(node, selector) {
  const parts = selector.trim().split(/\s*>\s*|\s+/);
  if (!matchesSimple(node, parts[parts.length - 1])) return false;
  let ancestor = node.parent;
  for (let i = parts.length - 2; i >= 0; i -= 1) {
    while (ancestor && !matchesSimple(ancestor, parts[i])) ancestor = ancestor.parent;
    if (!ancestor) return false;
    ancestor = ancestor.parent;
  }
  return true;
}
function fakeDoc(nodes) {
  const all = [];
  const walk = (n) => { all.push(n); n.children.forEach(walk); };
  nodes.forEach(walk);
  return {
    getElementById: (id) => all.find((n) => n.id === id) ?? null,
    querySelector: (sel) => all.find((n) => matches(n, sel)) ?? null,
    querySelectorAll: (sel) => all.filter((n) => matches(n, sel)),
  };
}

// A fake page mirroring the real index.html static structure (no needsId
// ids — those do not exist yet, exactly like the real page today).
function buildPage() {
  const header = el('header');
  const h1 = el('h1', { parent: header, text: 'खेलुमा — ब्राउज़र में 2D गेम बनाओ' });
  const descriptor = el('p', { classes: ['descriptor'], parent: header });
  const skeleton = el('p', { classes: ['skeleton-text'] });
  const pilot = el('p', { classes: ['pilot'] });
  const guideLink = el('a', { id: 'guide-link', parent: pilot, attrs: { href: 'docs/CREATOR-GUIDE.md' } });
  const scorecard = el('a', { parent: pilot, attrs: { href: 'docs/PILOT-SCORECARD.md' } });
  const firstVisit = el('div', { id: 'first-visit' });
  const templates = el('section', { classes: ['templates'] });
  const templateList = el('div', { id: 'template-list', parent: templates });
  const ids = ['mode', 'lang', 'mute', 'cb-toggle', 'install', 'undo', 'redo',
    'zoom-in', 'zoom-out', 'zoom-reset', 'game', 'touch', 'validate', 'export',
    'import', 'import-file', 'share', 'remix', 'export-html', 'share-link',
    'share-qr', 'share-qr-zoom', 'share-qr-overlay', 'share-qr-big',
    'share-qr-hint', 'share-qr-close', // Task 191 bada QR view
    'thumbnail', 'share-card-heading', 'share-card-img',
    'share-card-download', 'share-card-share',
    'share-card-copy-label', 'share-card-copy', // Task 158 manual dabba
    'projects', 'rule-when', 'rule-then', 'rule-add', 'rules-list',
    'fb-easy', 'fb-hard', 'fb-phone', 'feedback-copy', 'help-text'];
  const byId = Object.fromEntries(ids.map((id) => [id, el('button', { id })]));
  const tools = ['paint', 'erase', 'fill', 'entity']
    .map((t) => el('button', { attrs: { 'data-tool': t } }));
  const layers = ['background', 'solid', 'foreground']
    .map((l) => el('button', { attrs: { 'data-layer': l } }));
  const tiles = ['1', '2', '3'].map((t) => el('button', { attrs: { 'data-tile': t } }));
  const palette = el('div', { id: 'palette' });
  const paletteBtns = ENTITY_PALETTE.map((item) =>
    el('button', { parent: palette, text: item.labelHi, attrs: { title: item.labelEn } }));
  const rules = el('section', { classes: ['rules'] });
  const rulesH2 = el('h2', { parent: rules, text: 'नियम — जब / अगर / तो' });
  const feedback = el('section', { classes: ['feedback'] });
  const fbH2 = el('h2', { parent: feedback });
  const fbIntro = el('p', { parent: feedback });
  const fbLegend = el('legend', { parent: el('fieldset', { parent: feedback }) });
  const fbReturn = el('select', { id: 'fb-return', parent: feedback });
  const fbOptions = ['', 'haan', 'na'].map((v) => el('option', { parent: fbReturn, attrs: { value: v } }));
  const fbStatus = el('p', { id: 'feedback-status', parent: feedback });
  const footer = el('footer');
  const footLinks = ['docs/BOARD.md', 'docs/CREATOR-GUIDE.md', 'docs/PERF-GATE.md']
    .map((href) => el('a', { parent: footer, attrs: { href } }));
  const doc = fakeDoc([header, skeleton, pilot, firstVisit, templates, palette,
    rules, feedback, footer, ...Object.values(byId), ...tools, ...layers, ...tiles]);
  return { doc, h1, descriptor, skeleton, guideLink, scorecard, firstVisit, templates,
    templateList, byId, tools, layers, tiles, palette, paletteBtns, rules, rulesH2,
    feedback, fbH2, fbIntro, fbLegend, fbReturn, fbOptions, fbStatus, footLinks };
}

test('every binding key exists non-empty in hi, en and hinglish', () => {
  assert.ok(LANG_BINDINGS.length >= 80, `bindings ${LANG_BINDINGS.length}`);
  for (const b of LANG_BINDINGS) {
    assert.ok(b.id || b.selector, `binding target for ${b.key}`);
    for (const lang of LANGS) {
      assert.equal(typeof STRINGS[lang][b.key], 'string', `${lang}.${b.key}`);
      assert.ok(STRINGS[lang][b.key].trim(), `${lang}.${b.key} empty`);
    }
  }
});

test('bindings use real index.html ids/selectors (Wave 7 coordinator ids jode)', () => {
  for (const b of LANG_BINDINGS) {
    if (b.id) {
      assert.ok(indexHTML.includes(`id="${b.id}"`), `id ${b.id} not in index.html`);
    } else {
      const data = b.selector.match(/\[data-(tool|layer|tile)="([^"]+)"\]/);
      if (data) assert.ok(indexHTML.includes(`data-${data[1]}="${data[2]}"`), b.selector);
      const href = b.selector.match(/\[href="([^"]+)"\]/);
      if (href) assert.ok(indexHTML.includes(`href="${href[1]}"`), b.selector);
      const opt = b.selector.match(/#fb-return option\[value="([^"]*)"\]/);
      if (opt) assert.ok(indexHTML.includes(`value="${opt[1]}"`), b.selector);
    }
  }
  assert.ok(NEEDS_ID_SUGGESTIONS.length >= 3);
  assert.equal(LANG_BINDINGS.filter((b) => b.needsId).length, 0);
});

test('honest board + state-dependent text are never bound', () => {
  for (const b of LANG_BINDINGS) {
    assert.notEqual(b.key, 'board');
    assert.notEqual(b.key, 'descriptor');
    if (['mode', 'mute', 'cb-toggle'].includes(b.id)) {
      assert.equal(b.attr, 'aria-label', `${b.id} visible text is state-dependent`);
    }
  }
});

test('palette index order matches ENTITY_PALETTE labels', () => {
  const palette = LANG_BINDINGS.filter((b) => b.selector === '#palette button' && !b.attr);
  assert.equal(palette.length, ENTITY_PALETTE.length);
  palette.forEach((b, i) => {
    assert.equal(b.index, i);
    assert.equal(STRINGS.hi[b.key], ENTITY_PALETTE[i].labelHi, `hi ${b.key}`);
    assert.equal(STRINGS.en[b.key], ENTITY_PALETTE[i].labelEn, `en ${b.key}`);
  });
});

test('hi -> en -> hinglish switches the whole static UI on a fake doc', () => {
  const p = buildPage();
  const seen = {};
  for (const lang of LANGS) {
    const r = applyLangTo(p.doc, lang);
    assert.equal(r.lang, lang);
    // Fake page mein group/label-span ids nahi hain (asal index.html mein
    // Wave 7 coordinator ne jod diye); Wave 41 ke 6 aria binding
    // (theme/music/volume/size/hud/endtext) bhi fake page mein
    // nahi hain — kul 18 miss ho sakte hain.
    assert.equal(r.missing.length, 18, `${lang} missing: ${r.missing.map((b) => b.id || b.selector)}`);
    assert.equal(r.applied, LANG_BINDINGS.length - 18);
    const S = STRINGS[lang];
    assert.equal(p.h1.textContent, S.title);
    assert.equal(p.descriptor.textContent, S.headerTagline);
    assert.equal(p.skeleton.textContent, S.loading);
    assert.equal(p.guideLink.textContent, S.guideLink);
    assert.equal(p.scorecard.textContent, S.pilotScorecard);
    assert.equal(p.tools[0].textContent, S.paint);
    assert.equal(p.tools[1].textContent, S.erase);
    assert.equal(p.tools[3].textContent, S.entity);
    assert.equal(p.tools[0].attrs['aria-label'], S.paint);
    assert.equal(p.layers[0].textContent, S.layerBack);
    assert.equal(p.layers[1].textContent, S.solid);
    assert.equal(p.layers[2].textContent, S.layerFront);
    assert.equal(p.tiles[0].textContent, S.tileSolid);
    assert.equal(p.tiles[2].textContent, S.tileDecor);
    assert.equal(p.byId['zoom-in'].textContent, S.zoomIn);
    assert.equal(p.byId['zoom-reset'].textContent, S.zoomReset);
    assert.equal(p.byId.undo.textContent, S.undo);
    assert.equal(p.byId['cb-toggle'].attrs['aria-label'], S.cbSafeAria);
    assert.equal(p.byId.mode.attrs['aria-label'], S.modeAria);
    assert.equal(p.byId.lang.attrs['aria-label'], S.language);
    assert.equal(p.palette.attrs['aria-label'], S.paletteAria);
    p.paletteBtns.forEach((btn, i) => {
      const key = LANG_BINDINGS.find((b) => b.selector === '#palette button' && b.index === i && !b.attr).key;
      assert.equal(btn.textContent, S[key], `palette ${i}`);
      assert.equal(btn.attrs.title, S[key], `palette title ${i}`);
    });
    assert.equal(p.byId.game.attrs['aria-label'], S.canvasLabel);
    assert.equal(p.byId.touch.attrs['aria-label'], S.touchAria);
    assert.equal(p.rulesH2.textContent, S.rulesHeading);
    assert.equal(p.byId['rule-when'].attrs['aria-label'], S.jab);
    assert.equal(p.byId['rule-then'].attrs['aria-label'], S.toh);
    assert.equal(p.fbH2.textContent, S.feedbackTitle);
    assert.equal(p.fbIntro.textContent, S.feedbackIntro);
    assert.equal(p.fbLegend.textContent, S.feedbackRating);
    assert.equal(p.byId['fb-easy'].attrs['aria-label'], S.fbEasy);
    assert.deepEqual(p.fbOptions.map((o) => o.textContent), [S.fbChoose, S.fbYes, S.fbNo]);
    assert.equal(p.byId['feedback-copy'].textContent, S.feedbackCopy);
    assert.equal(p.byId['help-text'].textContent, S.help);
    assert.deepEqual(p.footLinks.map((a) => a.textContent),
      [S.honestBoard, S.guideLink, S.perfGate]);
    // Dynamic regions untouched.
    assert.equal(p.fbStatus.textContent, '');
    seen[lang] = p.tools[0].textContent;
  }
  assert.deepEqual(seen, { hi: 'रंगो', en: 'Paint', hinglish: 'Rango' });
});

test('missing elements / empty / junk docs never throw', () => {
  for (const doc of [{}, { getElementById: () => null }, null, undefined, 42]) {
    const r = applyLangTo(doc, 'en');
    assert.equal(r.applied, 0);
    assert.equal(r.missing.length, LANG_BINDINGS.length);
  }
  const throwing = {
    getElementById() { throw new Error('boom'); },
    querySelector() { throw new Error('boom'); },
    querySelectorAll() { throw new Error('boom'); },
  };
  assert.equal(applyLangTo(throwing, 'hi').applied, 0);
  // Partial page: one element only.
  const only = el('button', { attrs: { 'data-tool': 'paint' } });
  const r = applyLangTo(fakeDoc([only]), 'en');
  assert.equal(only.textContent, 'Paint');
  assert.equal(r.applied, 2); // text + aria-label
});

test('unknown language falls back to Hindi', () => {
  const p = buildPage();
  const r = applyLangTo(p.doc, 'fr');
  assert.equal(r.lang, 'hi');
  assert.equal(p.tools[0].textContent, STRINGS.hi.paint);
  assert.equal(p.rulesH2.textContent, STRINGS.hi.rulesHeading);
});

test('group/label bindings light up with the coordinator ids', () => {
  const group = el('span', { id: 'group-tool', classes: ['group'] });
  const label = el('span', { id: 'fb-easy-label' });
  const r = applyLangTo(fakeDoc([group, label]), 'en');
  assert.equal(group.attrs['aria-label'], STRINGS.en.toolGroupAria);
  assert.equal(label.textContent, STRINGS.en.fbEasy);
  assert.equal(r.applied, 2);
});
