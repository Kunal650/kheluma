// Wave 13 Task 127: editor help overlay data — every real editor
// control in index.html has Hindi/English/Hinglish help (name + what
// + how), unknown tools get a safe fallback, nothing is invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HELP_ENTRIES,
  HELP_TOOLS,
  HELP_GROUPS,
  HELP_LANGS,
  helpFor,
  allHelp,
  allHelpGrouped,
  hasHelp,
  missingHelp,
  validateHelp,
  canonicalHelpId,
} from '../src/help-overlay.js';

const DEVANAGARI = /[\u0900-\u097F]/;
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/** Slice of index.html between two markers (both must exist). */
function section(from, to) {
  const a = html.indexOf(from);
  const b = html.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `index.html section ${from} … ${to}`);
  return html.slice(a, b);
}

/**
 * The real editor tool ids, parsed from index.html: button/select/
 * input ids inside #toolbar-editor, #toolbar-file and the rules
 * builder, plus [data-tool] values, [data-layer] as layer-* and
 * [data-tile] as tile-*. Hidden <input> plumbing (#import-file,
 * #share-link) is not a tool the maker presses, so it is excluded;
 * hidden buttons (#install, #remix) ARE tools and stay in.
 */
function realToolIds() {
  const regions = [
    section('id="toolbar-editor"', 'id="palette"'),
    section('id="toolbar-file"', 'class="rules"'),
    section('class="rules"', 'class="feedback"'),
  ].join('\n');
  const ids = [];
  for (const m of regions.matchAll(/<(button|select|input)\b[^>]*>/g)) {
    const tag = m[0];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    if (!id) continue; // data-tool/layer/tile buttons, handled below
    if (m[1] === 'input' && /\bhidden\b/.test(tag)) continue;
    ids.push(id);
  }
  for (const m of regions.matchAll(/\bdata-tool="([^"]+)"/g)) ids.push(m[1]);
  for (const m of regions.matchAll(/\bdata-layer="([^"]+)"/g)) ids.push(`layer-${m[1]}`);
  for (const m of regions.matchAll(/\bdata-tile="([^"]+)"/g)) ids.push(`tile-${m[1]}`);
  return ids;
}

test('coverage: help entries are exactly the real index.html editor tools', () => {
  const real = realToolIds();
  assert.ok(real.length >= 30, `parsed a real toolbar, got ${real.length}`);
  assert.equal(new Set(real).size, real.length, 'index.html tool ids unique');
  assert.deepEqual([...HELP_TOOLS].sort(), [...real].sort(),
    'no missing tool, no invented tool');
  assert.deepEqual(missingHelp(real), [], 'missingHelp agrees: nothing missing');
  // The four [data-tool] tools onboarding names are all covered.
  for (const tool of ['paint', 'erase', 'fill', 'entity']) assert.ok(hasHelp(tool), tool);
});

test('every entry: name/what/how non-empty in hi + en + hinglish', () => {
  assert.deepEqual(validateHelp(), [], 'validateHelp finds no gaps');
  assert.equal(new Set(HELP_TOOLS).size, HELP_TOOLS.length, 'ids unique');
  for (const entry of HELP_ENTRIES) {
    assert.ok(Object.hasOwn(HELP_GROUPS, entry.group), `${entry.id} group`);
    for (const lang of HELP_LANGS) {
      for (const field of ['name', 'what', 'how']) {
        const value = entry[lang][field];
        assert.equal(typeof value, 'string', `${entry.id}.${lang}.${field}`);
        assert.ok(value.trim().length >= 2, `${entry.id}.${lang}.${field} non-empty`);
        assert.ok(!value.includes('\n'), `${entry.id}.${lang}.${field} is 1 line`);
      }
    }
    // Hindi is Devanagari; English/Hinglish carry no Devanagari.
    assert.match(entry.hi.name + entry.hi.what + entry.hi.how, DEVANAGARI, `${entry.id} hi`);
    assert.doesNotMatch(entry.en.name + entry.en.what + entry.en.how, DEVANAGARI, `${entry.id} en`);
    assert.doesNotMatch(entry.hinglish.name + entry.hinglish.what + entry.hinglish.how,
      DEVANAGARI, `${entry.id} hinglish`);
  }
});

test('helpFor: known tool in each language, Hindi by default', () => {
  for (const lang of HELP_LANGS) {
    const h = helpFor('paint', lang);
    assert.equal(h.known, true);
    assert.equal(h.id, 'paint');
    assert.equal(h.lang, lang);
    assert.equal(h.group, 'tool');
    assert.ok(h.name && h.what && h.how);
  }
  assert.equal(helpFor('paint').lang, 'hi', 'Hindi-first default');
  assert.equal(helpFor('paint', 'fr').lang, 'hi', 'unknown language falls back to Hindi');
  assert.equal(helpFor('paint', null).lang, 'hi');
  assert.match(helpFor('entity', 'hi').name, DEVANAGARI);
});

test('helpFor: raw dataset values resolve via aliases', () => {
  assert.equal(canonicalHelpId('background'), 'layer-background');
  assert.equal(canonicalHelpId('solid'), 'layer-solid');
  assert.equal(canonicalHelpId('foreground'), 'layer-foreground');
  assert.equal(canonicalHelpId('1'), 'tile-1');
  assert.equal(canonicalHelpId(2), 'tile-2');
  const h = helpFor('3', 'en');
  assert.equal(h.id, 'tile-3');
  assert.equal(h.requestedId, '3');
  assert.equal(h.known, true);
});

test('helpFor: unknown tool gets a safe, non-empty fallback, never throws', () => {
  for (const bad of ['no-such-tool', '', '   ', null, undefined, {}, [], true]) {
    for (const lang of HELP_LANGS) {
      const h = helpFor(bad, lang);
      assert.equal(h.known, false, `${String(bad)} ${lang}`);
      assert.equal(h.group, null);
      assert.equal(h.lang, lang);
      assert.ok(h.name.trim() && h.what.trim() && h.how.trim(),
        `fallback copy present for ${String(bad)} ${lang}`);
    }
  }
  assert.match(helpFor('nope', 'hi').what, DEVANAGARI, 'Hindi fallback is Devanagari');
  assert.equal(hasHelp('nope'), false);
  assert.equal(canonicalHelpId(null), null);
});

test('allHelp / allHelpGrouped: full list in order, fresh copies', () => {
  for (const lang of HELP_LANGS) {
    const all = allHelp(lang);
    assert.equal(all.length, HELP_TOOLS.length);
    assert.deepEqual(all.map((h) => h.id), [...HELP_TOOLS]);
    assert.ok(all.every((h) => h.known && h.lang === lang && h.name && h.what && h.how));
  }
  const grouped = allHelpGrouped('hi');
  assert.deepEqual(grouped.map((s) => s.group), Object.keys(HELP_GROUPS));
  assert.equal(grouped.reduce((n, s) => n + s.items.length, 0), HELP_TOOLS.length);
  for (const s of grouped) assert.match(s.title, DEVANAGARI, `${s.group} Hindi title`);
  // Mutating a returned copy must not poison the frozen source data.
  const copy = helpFor('paint', 'hi');
  copy.name = 'बदला हुआ';
  assert.notEqual(helpFor('paint', 'hi').name, 'बदला हुआ');
  assert.ok(Object.isFrozen(HELP_ENTRIES) && Object.isFrozen(HELP_ENTRIES[0].hi));
});

test('missingHelp / validateHelp: gaps are reported, not hidden', () => {
  assert.deepEqual(missingHelp([]), []);
  assert.deepEqual(missingHelp(['paint', 'background', '1']), [], 'aliases count as covered');
  assert.deepEqual(missingHelp(['paint', 'nope', 'also-nope']), ['nope', 'also-nope']);
  assert.deepEqual(missingHelp('paint'), [...HELP_TOOLS], 'non-array proves nothing covered');
  const broken = [
    { id: 'x', group: 'tool', hi: { name: 'क', what: '', how: 'ख' },
      en: { name: 'a', what: 'b', how: 'c' }, hinglish: { name: 'a', what: 'b' } },
    { id: 'x', group: 'nope', hi: { name: 'क', what: 'ख', how: 'ग' },
      en: { name: 'a', what: 'b', how: 'c' }, hinglish: { name: 'a', what: 'b', how: 'c' } },
  ];
  const problems = validateHelp(broken);
  assert.ok(problems.some((p) => p.field === 'what' && p.lang === 'hi'));
  assert.ok(problems.some((p) => p.field === 'how' && p.lang === 'hinglish'));
  assert.ok(problems.some((p) => p.field === 'duplicate'));
  assert.ok(problems.some((p) => p.field === 'group'));
});
