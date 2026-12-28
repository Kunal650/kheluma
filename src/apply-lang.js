// Kheluma apply-lang: static index.html text coverage.

import { STRINGS, LANGS, normalizeLang } from './strings.js';

const aria = (target, key) => ({ ...target, key, attr: 'aria-label' });
// Task 171: text() visible, both() text+aria.
const text = (target, key) => ({ ...target, key });
const both = (target, key) => [text(target, key), aria(target, key)];
const byId = (id) => ({ id });
const bySel = (selector) => ({ selector });

// Palette buttons app.js ENTITY_PALETTE order mein banata hai
// (id/data-type nahi), isliye '#palette button' index hi handle
const PALETTE_KEYS = [
  'entityStart', 'entityCoin', 'entityKey', 'entityDoor',
  'entityCheckpoint', 'entityGoal', 'entityHazard', 'entityEnemy',
  'entityFlyer', 'entityGuardian',
  'entityMovingPlatform', 'entitySignboard', 'entitySwitch',
];

export const LANG_BINDINGS = Object.freeze([
  // --- Header / landing leftovers ---
  text(bySel('header h1'), 'title'),
  text(bySel('.descriptor'), 'headerTagline'),
  text(bySel('.skeleton-text'), 'loading'),
  text(byId('guide-link'), 'guideLink'),
  text(bySel('.pilot a[href="docs/PILOT-SCORECARD.md"]'), 'pilotScorecard'),
  aria(byId('first-visit'), 'firstVisitAria'),

  // --- Templates section ---
  aria(bySel('section.templates'), 'templatesAria'),
  aria(byId('template-list'), 'templateListAria'),

  // Editor toolbar: aria for state/dynamic buttons, text+aria else
  aria(byId('mode'), 'modeAria'),
  aria(byId('lang'), 'language'),
  aria(byId('mute'), 'muteAria'),
  // Task 267: sirf aria (select par text option mita dega).
  aria(byId('theme-select'), 'themeLabel'),
  aria(byId('music-select'), 'musicLabel'),
  aria(byId('music-volume'), 'musicVolume'),
  aria(byId('level-size'), 'levelSizeLabel'),
  aria(byId('hud-customize'), 'hudCustomize'),
  aria(byId('endtext-customize'), 'endTextCustomize'),
  aria(byId('cb-toggle'), 'cbSafeAria'),
  ...both(byId('install'), 'install'),
  ...both(byId('undo'), 'undo'),
  ...both(byId('redo'), 'redo'),
  // Zoom text = src/zoom.js ZOOM_LABELS exact.
  ...both(byId('zoom-in'), 'zoomIn'),
  ...both(byId('zoom-out'), 'zoomOut'),
  ...both(byId('zoom-reset'), 'zoomReset'),

  // Tool / layer / tile button groups (data-* selectors, no ids)
  ...both(bySel('[data-tool="paint"]'), 'paint'),
  ...both(bySel('[data-tool="erase"]'), 'erase'),
  ...both(bySel('[data-tool="fill"]'), 'fill'),
  ...both(bySel('[data-tool="entity"]'), 'entity'),
  text(bySel('[data-layer="background"]'), 'layerBack'),
  aria(bySel('[data-layer="background"]'), 'background'),
  ...both(bySel('[data-layer="solid"]'), 'solid'),
  text(bySel('[data-layer="foreground"]'), 'layerFront'),
  aria(bySel('[data-layer="foreground"]'), 'foreground'),
  ...both(bySel('[data-tile="1"]'), 'tileSolid'),
  ...both(bySel('[data-tile="2"]'), 'tileOneWay'),
  ...both(bySel('[data-tile="3"]'), 'tileDecor'),

  // Entity palette (generated buttons, index order = ENTITY_PALETTE)
  aria(byId('palette'), 'paletteAria'),
  ...PALETTE_KEYS.flatMap((key, index) => [
    { selector: '#palette button', index, key },
    { selector: '#palette button', index, key, attr: 'title' },
  ]),

  // --- Canvas / touch ---
  aria(byId('game'), 'canvasLabel'),
  aria(byId('touch'), 'touchAria'),

  // Check/file toolbar aria (visible text already in applyLang)
  aria(byId('validate'), 'validate'),
  aria(byId('export'), 'export'),
  aria(byId('import'), 'import'),
  aria(byId('import-file'), 'importFileAria'),
  aria(byId('share'), 'share'),
  aria(byId('remix'), 'remix'),
  aria(byId('export-html'), 'exportHtml'),
  aria(byId('share-link'), 'shareLinkAria'),
  aria(byId('share-qr'), 'shareQrAria'),
  // Task 191: bada QR view (zoom button, overlay, hint, band).
  ...both(byId('share-qr-zoom'), 'shareQrZoom'),
  aria(byId('share-qr-overlay'), 'shareQrBigAria'),
  aria(byId('share-qr-big'), 'shareQrAria'),
  text(byId('share-qr-hint'), 'shareQrHint'),
  ...both(byId('share-qr-close'), 'shareQrClose'),
  // Task 153: share card button + auto preview panel labels.
  ...both(byId('thumbnail'), 'shareCardButton'),
  text(byId('share-card-heading'), 'shareCardHeading'),
  { ...byId('share-card-img'), key: 'shareCardAlt', attr: 'alt' },
  ...both(byId('share-card-download'), 'shareCardDownload'),
  ...both(byId('share-card-share'), 'shareCardShare'),
  // Task 158: haath se copy wale dabbe ka label + aria.
  text(byId('share-card-copy-label'), 'shareCardCopyLabel'),
  aria(byId('share-card-copy'), 'shareCardCopyLabel'),
  aria(byId('projects'), 'myProjects'),

  // --- Rules section ---
  aria(bySel('section.rules'), 'rules'),
  text(bySel('.rules h2'), 'rulesHeading'),
  aria(byId('rule-when'), 'jab'),
  aria(byId('rule-then'), 'toh'),
  aria(byId('rule-add'), 'ruleAdd'),
  aria(byId('rules-list'), 'rulesListAria'),

  // --- Pilot feedback section ---
  aria(bySel('section.feedback'), 'feedbackTitle'),
  text(bySel('.feedback h2'), 'feedbackTitle'),
  text(bySel('.feedback p'), 'feedbackIntro'), // Wave 8 F16: intro p ab collapsed <details> ke andar, pehla p wahi hai
  text(bySel('.feedback legend'), 'feedbackRating'),
  aria(byId('fb-easy'), 'fbEasy'),
  aria(byId('fb-hard'), 'fbHard'),
  aria(byId('fb-phone'), 'fbPhone'),
  aria(byId('fb-return'), 'fbReturn'),
  text(bySel('#fb-return option[value=""]'), 'fbChoose'),
  text(bySel('#fb-return option[value="haan"]'), 'fbYes'),
  text(bySel('#fb-return option[value="na"]'), 'fbNo'),
  ...both(byId('feedback-copy'), 'feedbackCopy'),

  // --- Help text + footer anchors ---
  text(byId('help-text'), 'help'),
  text(bySel('footer a[href="docs/BOARD.md"]'), 'honestBoard'),
  text(bySel('footer a[href="docs/CREATOR-GUIDE.md"]'), 'guideLink'),
  text(bySel('footer a[href="docs/PERF-GATE.md"]'), 'perfGate'),

  // needsId: no-op until coordinator adds the id/span (see header)
  // Group aria-labels: four identical span.group elements.
  { id: 'group-zoom', key: 'zoomGroupAria', attr: 'aria-label' },
  { id: 'group-tool', key: 'toolGroupAria', attr: 'aria-label' },
  { id: 'group-layer', key: 'layer', attr: 'aria-label' },
  { id: 'group-tile', key: 'tileGroupAria', attr: 'aria-label' },
  // The two div.toolbar elements (editor + check/file).
  { id: 'toolbar-editor', key: 'toolbarEditorAria', attr: 'aria-label' },
  { id: 'toolbar-file', key: 'toolbarFileAria', attr: 'aria-label' },
  // Visible label text wrapping its control: wrap text in <span id=...>.
  { id: 'rule-when-label', key: 'jab' },
  { id: 'rule-then-label', key: 'toh' },
  { id: 'fb-easy-label', key: 'fbEasy' },
  { id: 'fb-hard-label', key: 'fbHard' },
  { id: 'fb-phone-label', key: 'fbPhone' },
  { id: 'fb-return-label', key: 'fbReturn' },
].map((b) => Object.freeze(b)));

/** index.html additions the coordinator should make for needsId bindings. */
export const NEEDS_ID_SUGGESTIONS = Object.freeze([
  'id="group-zoom" on the zoom span.group, id="group-tool" on the tool span.group, id="group-layer" on the layer span.group, id="group-tile" on the tile span.group',
  'id="toolbar-editor" on the first div.toolbar, id="toolbar-file" on the second div.toolbar',
  'wrap "जब" in <span id="rule-when-label"> and "तो" in <span id="rule-then-label"> inside their <label> (textContent on the label would delete the <select>)',
  'wrap feedback label text in <span id="fb-easy-label">, <span id="fb-hard-label">, <span id="fb-phone-label">, <span id="fb-return-label"> inside their <label> (same reason: input/select inside)',
]);

const escText = (v) => String(v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Header descriptor ka HTML: English hissa hamesha
 * lang="en" span mein, baaki hissa html lang se (hi/en/
 * hi-Latn — wahi uski asal bhasha hai). Wave 40 Task 262:
 * pehle applyLangTo textContent se poora tagline likh deta
 * tha, isliye bhasha badalte hi static page wala lang="en"
 * span mit jaata tha aur English hissa Hindi/Hinglish awaaz
 * mein padha jaata tha. Unknown lang Hindi. */
export function descriptorHTML(lang) {
  const code = normalizeLang(lang);
  const tagline = STRINGS[code]?.headerTagline ?? STRINGS.hi.headerTagline;
  const [head, ...rest] = tagline.split(' · ');
  const tail = rest.length ? ` · ${escText(rest.join(' · '))}` : '';
  return `<span lang="en">${escText(head)}</span>${tail}`;
}

/** User ke likhe text (game naam aadi) ka lang script se:
 * Devanagari zyada to hi, Roman zyada to English UI mein en
 * warna hi-Latn, barabar/ank-matra to UI bhasha. Wave 42
 * Task 272: projects select ke option par yahi lagta hai,
 * taaki Devanagari naam English UI mein en awaaz na le. */
export function userTextLang(text, uiLang) {
  const t = String(text ?? '');
  const dev = (t.match(/[\u0900-\u097F]/g) || []).length;
  const lat = (t.match(/[A-Za-z]/g) || []).length;
  const ui = normalizeLang(uiLang);
  if (dev > lat) return 'hi';
  if (lat > dev) return ui === 'en' ? 'en' : 'hi-Latn';
  return ui === 'hinglish' ? 'hi-Latn' : ui;
}

/** Bhasha-select ke option HTML: har option apna lang khud
 * leta hai (हिन्दी = hi, English = en, Hinglish = hi-Latn),
 * aur label UI bhasha ka hota hai. Wave 42 Task 272: pehle
 * option sirf boot par bante the, bhasha badalne par purani
 * bhasha ke label naye html lang ke neeche reh jaate the. */
export function langOptionsHTML(lang) {
  const code = normalizeLang(lang);
  const table = STRINGS[code] ?? STRINGS.hi;
  return LANGS.map((l) => {
    const label = table[l.labelKey] || l.label;
    const attr = /[\u0900-\u097F]/.test(label) ? 'hi'
      : l.code === 'en' ? 'en' : 'hi-Latn';
    return `<option value="${l.code}" lang="${attr}">${escText(label)}</option>`;
  }).join('');
}

function resolve(doc, binding) {
  try {
    if (binding.id) return doc.getElementById?.(binding.id) ?? null;
    if (binding.index !== undefined && binding.index !== null) {
      const all = doc.querySelectorAll?.(binding.selector);
      return all?.[binding.index] ?? null;
    }
    return doc.querySelector?.(binding.selector) ?? null;
  } catch {
    return null; // a selector the host DOM rejects must not break applyLang
  }
}

/** Ek bhasha har bound static element par lagao. Asal ya fake
 * DOM dono; missing elements (needsId samet) skip, throw kabhi
 * nahi; unknown lang Hindi. {lang,applied,missing} — missing se
 * coordinator coverage sach mein log kar sakta hai. */
export function applyLangTo(doc, lang, bindings = LANG_BINDINGS) {
  const code = normalizeLang(lang);
  const table = STRINGS[code] ?? STRINGS.hi;
  let applied = 0;
  const missing = [];
  if (!doc || typeof doc !== 'object') return { lang: code, applied, missing: [...bindings] };
  for (const binding of bindings) {
    const value = table[binding.key] ?? STRINGS.hi[binding.key];
    const el = value === undefined ? null : resolve(doc, binding);
    if (!el) { missing.push(binding); continue; }
    try {
      if (binding.attr) {
        if (typeof el.setAttribute === 'function') el.setAttribute(binding.attr, value);
        else el[binding.attr] = value;
      } else {
        el.textContent = value;
      }
      applied += 1;
    } catch {
      missing.push(binding);
    }
  }
  return { lang: code, applied, missing };
}
