// Wave 8 Tasks 91-94 (NOVICE-AUDIT F7/F15/F16/F17): template card ke
// do button + difficulty, board explainer, collapsed feedback, aur
// canvas ke paas collapsed help. Code-reading tests — real phone aur
// asal novice abhi bhi UNTESTED hain (users 0).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/strings.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const app = read('src/app.js');
const LANGS = ['hi', 'en', 'hinglish'];
const NEW_KEYS = ['templateRemix', 'templateButtonsHint', 'difficultyLabel',
  'difficultyEasy', 'difficultyMedium', 'difficultyHard', 'boardExplainer',
  'feedbackOptionalSummary', 'feedbackOptionalNote', 'helpSummary'];

// --- F7: template buttons distinct + difficulty localized ---

test('F7: new strings exist non-empty in hi/en/hinglish (key parity)', () => {
  for (const lang of LANGS) {
    for (const key of NEW_KEYS) {
      assert.equal(typeof STRINGS[lang][key], 'string', `${lang}.${key}`);
      assert.ok(STRINGS[lang][key].trim(), `${lang}.${key} empty`);
    }
  }
});

test('F7: use/guide button and remix/copy button say different things', () => {
  for (const lang of LANGS) {
    const S = STRINGS[lang];
    assert.notEqual(S.templateUse, S.templateRemix, lang);
    assert.match(S.templateUse, /📖/, `${lang} use = guide`);
    assert.match(S.templateRemix, /♻️/, `${lang} remix = copy`);
  }
  assert.match(STRINGS.hi.templateUse, /गाइड के साथ शुरू/);
  assert.match(STRINGS.hi.templateRemix, /अपनी कॉपी बनाओ, बिना गाइड/);
  assert.match(STRINGS.en.templateUse, /start with the guide/i);
  assert.match(STRINGS.en.templateRemix, /your own copy, no guide/i);
  assert.match(STRINGS.hinglish.templateUse, /guide ke saath shuru/i);
  assert.match(STRINGS.hinglish.templateRemix, /apni copy banao, bina guide/i);
  // Hint sach bolta hai: dono mein asli template nahi badalta.
  assert.match(STRINGS.hi.templateButtonsHint, /असली तैयार गेम नहीं बदलता/);
  assert.match(STRINGS.en.templateButtonsHint, /Neither one changes the original/);
  assert.match(STRINGS.hinglish.templateButtonsHint, /asli taiyaar game nahi badalta/);
});

test('F7: difficulty labels localized, no raw easy/medium/hard in hi/hinglish', () => {
  assert.deepEqual(
    [STRINGS.hi.difficultyEasy, STRINGS.hi.difficultyMedium, STRINGS.hi.difficultyHard],
    ['आसान', 'बीच का', 'मुश्किल']);
  assert.deepEqual(
    [STRINGS.hinglish.difficultyEasy, STRINGS.hinglish.difficultyMedium, STRINGS.hinglish.difficultyHard],
    ['Aasan', 'Beach ka', 'Mushkil']);
  assert.deepEqual(
    [STRINGS.en.difficultyEasy, STRINGS.en.difficultyMedium, STRINGS.en.difficultyHard],
    ['Easy', 'Medium', 'Hard']);
  for (const lang of ['hi', 'hinglish']) {
    for (const key of ['difficultyEasy', 'difficultyMedium', 'difficultyHard']) {
      assert.doesNotMatch(STRINGS[lang][key], /^(easy|medium|hard)$/i, `${lang}.${key}`);
    }
  }
});

test('F7: app.js renders localized difficulty + distinct buttons + hint', () => {
  assert.match(app, /difficultyEasy/);
  assert.match(app, /S\.difficultyLabel/);
  assert.match(app, /S\.templateButtonsHint/);
  assert.match(app, /template-use-btn/);
  assert.match(app, /template-remix-btn/);
  assert.match(app, /btn\.textContent = S\.templateUse/);
  assert.match(app, /remixStartBtn\.textContent = S\.templateRemix/);
  // Raw difficulty string ab card par seedha nahi chhapti.
  assert.doesNotMatch(app, /template-meta">\$\{escapeHTML\(tpl\.difficulty\)\}/);
  // Pehla button primary (alag dikhta hai), dono aria-label ke saath.
  assert.match(app, /className = 'primary template-use-btn'/);
  assert.match(css, /\.template-card \.template-use-btn, \.template-card \.template-remix-btn \{[^}]*min-height: 48px/);
});

// --- F15: board explainer, numbers untouched ---

test('F15: honest board numbers still on first screen, explainer below', () => {
  assert.match(html, /<p class="board">Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 107\/100,000 PASS/);
  const boardAt = html.indexOf('class="board"');
  const explainerAt = html.indexOf('id="board-explainer"');
  assert.ok(boardAt > -1 && explainerAt > boardAt, 'explainer board ke baad');
  assert.match(html, /id="board-explainer">ऊपर वाली लाइन खेलुमा की सच्ची रिपोर्ट है/);
  assert.doesNotMatch(html, /id="board-explainer"[^>]*hidden/);
  // Ledger number coordinator ke bump ke liye aasani se mile (comment).
  assert.match(html, /coordinator yahin se bump/);
});

test('F15: explainer in all languages, says reading it is not required', () => {
  assert.match(STRINGS.hi.boardExplainer, /सच्ची रिपोर्ट/);
  assert.match(STRINGS.hi.boardExplainer, /पढ़ना ज़रूरी नहीं/);
  assert.match(STRINGS.en.boardExplainer, /honest Kheluma report/);
  assert.match(STRINGS.en.boardExplainer, /do not need to read it/i);
  assert.match(STRINGS.hinglish.boardExplainer, /sachchi report/);
  assert.match(STRINGS.hinglish.boardExplainer, /padhna zaroori nahi/);
  // Bhasha badalne par explainer badalta hai, number wali line nahi.
  assert.match(app, /setText\('board-explainer', S\.boardExplainer\)/);
  for (const lang of LANGS) {
    assert.equal(STRINGS[lang].board, 'Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 107/100,000');
  }
});

// --- F16: feedback collapsed/optional, form intact ---

test('F16: feedback is collapsed by default with optional summary', () => {
  const details = html.match(/<details class="feedback-details" id="feedback-details"[^>]*>/);
  assert.ok(details, 'feedback details present');
  assert.doesNotMatch(details[0], /\bopen\b/, 'default band (collapsed)');
  assert.match(html, /<summary id="feedback-summary">💬 पायलट राय दो \(optional — चाहो तो बाद में\)<\/summary>/);
  assert.match(html, /id="feedback-optional-note">ये भरना ज़रूरी नहीं है/);
  assert.match(STRINGS.en.feedbackOptionalSummary, /optional — later is fine/);
  assert.match(STRINGS.hinglish.feedbackOptionalSummary, /optional — chaaho to baad me/);
  assert.match(app, /setText\('feedback-summary', S\.feedbackOptionalSummary\)/);
  assert.match(app, /setText\('feedback-optional-note', S\.feedbackOptionalNote\)/);
});

test('F16: form controls still inside the details and functional hooks kept', () => {
  const start = html.indexOf('id="feedback-details"');
  const end = html.indexOf('</details>', start);
  const block = html.slice(start, end);
  for (const id of ['fb-easy', 'fb-hard', 'fb-phone', 'fb-return',
    'feedback-copy', 'feedback-status']) {
    assert.ok(block.includes(`id="${id}"`), `${id} details ke andar`);
  }
  assert.equal((block.match(/name="fb-rating"/g) ?? []).length, 5, 'rating radios');
  // Summary 48px tap target.
  assert.match(css, /\.feedback-details > summary[^{]*\{[^}]*min-height: 48px/);
});

// --- F17: help near canvas/toolbar, collapsible, ? focus explained ---

test('F17: help details sits between toolbar and canvas, not at page bottom', () => {
  const toolbarAt = html.indexOf('id="toolbar-editor"');
  const helpAt = html.indexOf('id="help-details"');
  const canvasAt = html.indexOf('<canvas id="game"');
  const rulesAt = html.indexOf('class="rules"');
  assert.ok(toolbarAt > -1 && helpAt > toolbarAt, 'help toolbar ke baad');
  assert.ok(helpAt < canvasAt, 'help canvas se pehle (paas)');
  assert.ok(helpAt < rulesAt, 'help rules/feedback se pehle');
  assert.equal((html.match(/id="help-text"/g) ?? []).length, 1, 'ek hi help-text');
  const details = html.match(/<details class="help-details" id="help-details"[^>]*>/);
  assert.ok(details && !/\bopen\b/.test(details[0]), 'help default band');
  assert.match(html, /<summary id="help-summary">❓ मदद — कैसे खेलें, कैसे बनाएँ<\/summary>/);
  assert.match(css, /\.help-details > summary[^{]*\{[^}]*min-height: 48px/);
  assert.match(app, /setText\('help-summary', S\.helpSummary\)/);
});

test('F17: canvas aria-describedby still points at the (moved) help-text', () => {
  const canvas = html.match(/<canvas\b[^>]*>/)[0];
  assert.match(canvas, /aria-describedby="help-text"/);
  const helpBlock = html.slice(html.indexOf('id="help-details"'),
    html.indexOf('</details>', html.indexOf('id="help-details"')));
  assert.match(helpBlock, /<p class="help" id="help-text">/);
});

test('F17: help text explains ? needs canvas tap/click (focus) first', () => {
  assert.match(STRINGS.hi.help, /पहले गेम पर टैप या क्लिक करके उसे चुनो, फिर \? दबाओ/);
  assert.match(STRINGS.hi.help, /बिना चुने \? काम नहीं करेगा/);
  assert.match(STRINGS.en.help, /first tap or click the game \(canvas\) to select it, then press \?/);
  assert.match(STRINGS.en.help, /\? will not work until the game is selected/);
  assert.match(STRINGS.hinglish.help, /pehle game par tap ya click karke use chuno, phir \? dabao/);
  assert.match(STRINGS.hinglish.help, /bina chune \? kaam nahi karega/);
  // Static Hindi help in index.html matches strings (first paint sach hai).
  assert.ok(html.includes(STRINGS.hi.help), 'index help == STRINGS.hi.help');
  assert.ok(html.includes(STRINGS.hi.helpSummary), 'index summary == hi.helpSummary');
  assert.ok(html.includes(STRINGS.hi.feedbackOptionalSummary));
  assert.ok(html.includes(STRINGS.hi.boardExplainer));
});
