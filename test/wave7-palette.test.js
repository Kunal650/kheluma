// Wave 7 Task 82: entity palette sirf "चीज़ रखो" (entity) tool par dikhe
// (NOVICE-AUDIT F8). Pure logic — coordinator app.js/index wiring karega.
// Run: node --test test/wave7-palette.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  TOOL_IDS,
  ENTITY_TOOL,
  PALETTE_ELEMENT_ID,
  PALETTE_LANGS,
  TOOL_LABELS,
  PALETTE_HINTS,
  normalizePaletteLang,
  normalizeTool,
  isKnownTool,
  shouldShowPalette,
  paletteVisibility,
  toolOrder,
} from '../src/palette-visibility.js';

// ---- Asal tool ids: index.html se drift guard -----------------------------

test('TOOL_IDS index.html ke [data-tool] order se exact match karte hain', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...html.matchAll(/data-tool="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['paint', 'erase', 'fill', 'entity']);
  assert.deepEqual([...TOOL_IDS], ids);
  assert.equal(ENTITY_TOOL, 'entity');
  assert.ok(html.includes(`id="${PALETTE_ELEMENT_ID}"`), '#palette element maujood hai');
  assert.ok(html.includes('चीज़ रखो'), 'entity button ka asal label');
});

test('TOOL_LABELS strings.js ke paint/erase/fill/entity se match karte hain', async () => {
  const { STRINGS } = await import('../src/strings.js');
  for (const id of TOOL_IDS) {
    for (const lang of PALETTE_LANGS) {
      assert.equal(TOOL_LABELS[id][lang], STRINGS[lang][id], `${id}/${lang}`);
    }
  }
});

// ---- Har tool --------------------------------------------------------------

test('palette sirf entity tool par dikhti hai', () => {
  assert.equal(shouldShowPalette('entity'), true);
  assert.equal(shouldShowPalette('paint'), false);
  assert.equal(shouldShowPalette('erase'), false);
  assert.equal(shouldShowPalette('fill'), false);
});

test('paletteVisibility har tool ke liye sahi shape deta hai', () => {
  const shown = paletteVisibility('entity');
  assert.deepEqual(
    { tool: shown.tool, known: shown.known, visible: shown.visible, hidden: shown.hidden, ariaHidden: shown.ariaHidden },
    { tool: 'entity', known: true, visible: true, hidden: false, ariaHidden: false },
  );
  for (const tool of ['paint', 'erase', 'fill']) {
    const v = paletteVisibility(tool);
    assert.equal(v.tool, tool);
    assert.equal(v.known, true);
    assert.equal(v.visible, false, tool);
    assert.equal(v.hidden, true, tool);
    assert.equal(v.ariaHidden, true, tool);
    assert.equal(v.visible, shouldShowPalette(tool), 'shouldShowPalette se consistent');
  }
});

test('case/space wali spelling normalise hoti hai', () => {
  assert.equal(normalizeTool(' Entity '), 'entity');
  assert.equal(normalizeTool('PAINT'), 'paint');
  assert.equal(shouldShowPalette('ENTITY'), true);
  assert.equal(isKnownTool(' fill '), true);
});

// ---- Unknown / null / hostile ----------------------------------------------

test('unknown tool par palette chhupi rehti hai, hint raasta dikhata hai', () => {
  for (const bad of ['select', 'entityy', 'entit', '', '   ', 'paintt', 'coin']) {
    assert.equal(normalizeTool(bad), null, JSON.stringify(bad));
    assert.equal(isKnownTool(bad), false, JSON.stringify(bad));
    assert.equal(shouldShowPalette(bad), false, JSON.stringify(bad));
    const v = paletteVisibility(bad);
    assert.equal(v.tool, null);
    assert.equal(v.known, false);
    assert.equal(v.visible, false);
    assert.equal(v.ariaHidden, true);
    assert.ok(v.hint.includes('चीज़ रखो'), 'hint recovery button ka naam deta hai');
  }
});

test('null/undefined/non-string hostile input crash nahi karta, palette nahi kholta', () => {
  const hostile = [
    null, undefined, 0, 1, true, false, NaN,
    [], ['entity'], {}, { tool: 'entity' },
    { toString: () => 'entity' },
    { valueOf: () => 'entity' },
    Symbol('entity'),
    () => 'entity',
    '__proto__', 'constructor', 'prototype', 'toString',
    'entity\0', 'entity\npaint', 'चीज़ रखो',
  ];
  for (const bad of hostile) {
    assert.equal(normalizeTool(bad), null, String(typeof bad));
    assert.equal(shouldShowPalette(bad), false, String(typeof bad));
    const v = paletteVisibility(bad);
    assert.equal(v.visible, false);
    assert.equal(v.known, false);
    assert.ok(v.hint.length > 0);
  }
});

// ---- Hint teeno bhasha -------------------------------------------------------

test('chhupi palette ka hint teeno bhasha mein asal button ki taraf ishara karta hai', () => {
  // Wave 41: button text bhasha ke saath badalta hai, isliye
  // hint har bhasha mein usi bhasha ka button-naam leta hai.
  const buttonName = { hi: 'चीज़ रखो', en: 'Place', hinglish: 'Cheez rakho' };
  for (const lang of PALETTE_LANGS) {
    const v = paletteVisibility('paint', lang);
    assert.equal(v.lang, lang);
    assert.equal(v.hint, PALETTE_HINTS.hidden[lang]);
    assert.ok(v.hint.includes(buttonName[lang]), `${lang} hint asal button text naam deta hai`);
    assert.deepEqual(v.hints, { ...PALETTE_HINTS.hidden });
  }
  assert.equal(paletteVisibility('paint', 'hi').hint, 'चीज़ रखने के लिए चीज़ रखो दबाओ');
  assert.ok(paletteVisibility('erase', 'en').hint.includes('Place'));
  assert.ok(paletteVisibility('fill', 'hinglish').hint.includes('Cheez rakho'));
});

test('dikhti palette ka hint agla kadam batata hai, teeno bhasha mein', () => {
  for (const lang of PALETTE_LANGS) {
    const v = paletteVisibility('entity', lang);
    assert.equal(v.hint, PALETTE_HINTS.visible[lang]);
    assert.ok(v.hint.length > 0);
    assert.deepEqual(v.hints, { ...PALETTE_HINTS.visible });
  }
  assert.notEqual(PALETTE_HINTS.visible.hi, PALETTE_HINTS.hidden.hi);
});

test('unknown lang Hindi par girta hai (Hindi-first)', () => {
  assert.equal(normalizePaletteLang('en'), 'en');
  assert.equal(normalizePaletteLang('hinglish'), 'hinglish');
  for (const bad of ['fr', '', null, undefined, 42, {}]) {
    assert.equal(normalizePaletteLang(bad), 'hi');
    assert.equal(paletteVisibility('paint', bad).hint, PALETTE_HINTS.hidden.hi);
  }
  assert.equal(paletteVisibility('paint').lang, 'hi', 'default lang hi');
});

// ---- TOOL order/labels helper ------------------------------------------------

test('toolOrder toolbar order + labels + sirf ek showsPalette deta hai', () => {
  const hi = toolOrder('hi');
  assert.deepEqual(hi.map((t) => t.id), ['paint', 'erase', 'fill', 'entity']);
  assert.deepEqual(hi.map((t) => t.label), ['रंगो', 'मिटाओ', 'भरो', 'चीज़ रखो']);
  assert.deepEqual(hi.filter((t) => t.showsPalette).map((t) => t.id), ['entity']);
  assert.deepEqual(toolOrder('en').map((t) => t.label), ['Paint', 'Erase', 'Fill', 'Place']);
  assert.deepEqual(toolOrder('hinglish').map((t) => t.label), ['Rango', 'Mitao', 'Bharo', 'Cheez rakho']);
  assert.deepEqual(toolOrder('junk').map((t) => t.label), hi.map((t) => t.label));
  for (const t of hi) assert.deepEqual(t.labels, { ...TOOL_LABELS[t.id] });
});

test('constants frozen hain — bahar se badle nahi ja sakte', () => {
  assert.ok(Object.isFrozen(TOOL_IDS));
  assert.ok(Object.isFrozen(TOOL_LABELS));
  assert.ok(Object.isFrozen(TOOL_LABELS.entity));
  assert.ok(Object.isFrozen(PALETTE_HINTS));
  assert.ok(Object.isFrozen(PALETTE_HINTS.hidden));
  assert.throws(() => { TOOL_IDS.push('hack'); }, TypeError);
  // hints copy hai: caller badle to module ka asal hint nahi badalta
  const v = paletteVisibility('paint', 'hi');
  v.hints.hi = 'hack';
  assert.equal(PALETTE_HINTS.hidden.hi, 'चीज़ रखने के लिए चीज़ रखो दबाओ');
});
