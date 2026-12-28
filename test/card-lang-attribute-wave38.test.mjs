// Task 252 (Wave 38): card/dialog/page lang attribute jaanch.
// Hinglish ka BCP-47 roop har jagah hi-Latn hai (app html,
// share-notice, landing, backup-reminder, win-share, exporter);
// yahan pin hai ki koi card/page usse alag (lang="hinglish" ya
// Roman text par lang="hi") na bole, aur user ka likha signboard
// text apni asal script ki bhasha le — UI bhasha ki nahi.
// Real phone / screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED.
// Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createOnboarding, renderOnboardingHTML } from '../src/onboarding.js';
import { createTextCard, signboardCardHTML } from '../src/signboard.js';
import { renderShareNotice } from '../src/share-notice.js';
import { renderFirstVisit } from '../src/landing.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const board = (props) => ({ id: 'b1', type: 'signboard', props });
const pLang = (html) => html.match(/<p class="signboard-text" lang="([^"]+)">/)?.[1];

// ---------------------------------------------------------- onboarding
test('tour card: hinglish par lang="hi-Latn", kabhi lang="hinglish" nahi', () => {
  for (const [lang, attr] of [['hi', 'hi'], ['en', 'en'], ['hinglish', 'hi-Latn']]) {
    const tour = createOnboarding({ lang });
    tour.start({ force: true });
    const html = tour.renderHTML();
    assert.ok(html.includes(`lang="${attr}"`), `${lang} -> ${attr}: ${html}`);
    assert.ok(!html.includes('lang="hinglish"'), 'hinglish BCP-47 nahi hai');
    // seedha renderer bhi wahi bole
    assert.ok(renderOnboardingHTML(tour.current(), lang).includes(`lang="${attr}"`));
  }
  // galat bhasha Hindi (purana vyavhaar)
  const tour = createOnboarding({ lang: 'xx' });
  tour.start({ force: true });
  assert.ok(tour.renderHTML().includes('lang="hi"'));
});

// ---------------------------------------------------------- signboard user text
test('signboard generic user text: lang script se, UI bhasha se nahi', () => {
  // Roman text Hindi UI mein: lang="hi" (Devanagari) jhooth tha
  let card = createTextCard(board({ text: 'Yahan koodo!' }), 'hi');
  assert.equal(card.lang, 'hi-Latn');
  assert.equal(pLang(signboardCardHTML(card, 'hi')), 'hi-Latn');
  // Devanagari text English UI mein: lang="en" jhooth tha
  card = createTextCard(board({ text: 'यहाँ कूदो!' }), 'en');
  assert.equal(card.lang, 'hi');
  assert.equal(pLang(signboardCardHTML(card, 'en')), 'hi');
  // Roman text English UI mein English hi rahe
  card = createTextCard(board({ text: 'Jump here!' }), 'en');
  assert.equal(card.lang, 'en');
  // Devanagari Hindi/Hinglish UI mein hi
  assert.equal(createTextCard(board({ text: 'यहाँ कूदो!' }), 'hi').lang, 'hi');
  assert.equal(createTextCard(board({ text: 'यहाँ कूदो!' }), 'hinglish').lang, 'hi');
  // Roman Hinglish UI mein hi-Latn
  assert.equal(createTextCard(board({ text: 'Yahan koodo!' }), 'hinglish').lang, 'hi-Latn');
  // Mila-jula: zyada akshar wali script jeete
  assert.equal(createTextCard(board({ text: 'यहाँ कूदो, dost!' }), 'en').lang, 'hi');
  assert.equal(createTextCard(board({ text: 'Jump here, दोस्त!' }), 'hi').lang, 'hi-Latn');
  // Sirf ank/emoji: koi script nahi, UI bhasha (hinglish = hi-Latn)
  assert.equal(createTextCard(board({ text: '123 ⭐' }), 'hinglish').lang, 'hi-Latn');
  assert.equal(createTextCard(board({ text: '123 ⭐' }), 'en').lang, 'en');
});

test('signboard textHi/textEn fallback: lang asal field ka (purana sahi vyavhaar)', () => {
  let card = createTextCard(board({ textHi: 'चलो!' }), 'en');
  assert.deepEqual([card.text, card.lang], ['चलो!', 'hi']);
  assert.equal(pLang(signboardCardHTML(card, 'en')), 'hi');
  card = createTextCard(board({ textEn: 'Go!' }), 'hi');
  assert.deepEqual([card.text, card.lang], ['Go!', 'en']);
  assert.equal(pLang(signboardCardHTML(card, 'hi')), 'en');
  // Hinglish UI: Hindi text + lang hi (field hi nahi hai, sach yahi)
  card = createTextCard(board({ textHi: 'चलो!', textEn: 'Go!' }), 'hinglish');
  assert.deepEqual([card.text, card.lang], ['चलो!', 'hi']);
});

test('signboardCardHTML: card lang hi-Latn/hinglish dono hi-Latn banein', () => {
  assert.equal(pLang(signboardCardHTML({ id: 'x', text: 'Yahan koodo', lang: 'hi-Latn' }, 'hi')), 'hi-Latn');
  assert.equal(pLang(signboardCardHTML({ id: 'x', text: 'Yahan koodo', lang: 'hinglish' }, 'hinglish')), 'hi-Latn');
  assert.equal(pLang(signboardCardHTML({ id: 'x', text: 'Go', lang: 'en' }, 'hi')), 'en');
  assert.equal(pLang(signboardCardHTML({ id: 'x', text: 'चलो', lang: 'hi' }, 'en')), 'hi');
});

// ---------------------------------------------- rule showText ek-tarfa fallback
test('rule card: ek-tarfa text par lang asal field ka, UI ka nahi (app + exporter)', () => {
  const app = read('src/app.js');
  const exporter = read('src/exporter.js');
  // Pehle dono lang: l / lang: lang dete the — sirf textEn ho aur UI
  // Hindi ho to English sandesh lang="hi" mein jaata tha (ulta bhi).
  assert.ok(!app.includes("signboardCardHTML({ id: 'rule-text', text, lang: l }, l)"), 'app purana galat lang');
  assert.ok(!exporter.includes("signboardCardHTML({ id: 'rule-text', text: text, lang: lang }, lang)"), 'exporter purana galat lang');
  assert.match(app, /textLang = l === 'en' \? \(pending\.textEn \? 'en' : 'hi'\) : \(pending\.textHi \? 'hi' : 'en'\)/);
  assert.match(exporter, /lang: lang === 'en' \? \(p\.textEn \? 'en' : 'hi'\) : \(p\.textHi \? 'hi' : 'en'\)/);
});

// ---------------------------------------------------------- html lang badlaav
test('app html lang: bhasha badalne par hi/en/hi-Latn (source pin)', () => {
  assert.match(read('src/app.js'),
    /doc\.documentElement\.lang = lang === 'hinglish' \? 'hi-Latn' : lang/);
});

test('pilot-backup: page zyadaatar Hindi hai, html lang hi rahe; badalte hisse apna lang lein', () => {
  const page = read('pilot-backup.html');
  // Pehle en chunne par poora page (zyadaatar static Hindi)
  // lang="en" ho jaata tha, hinglish par Roman label lang="hi" mein.
  assert.ok(!page.includes("document.documentElement.lang = lang === 'en' ? 'en' : 'hi'"));
  assert.match(page, /document\.documentElement\.lang = 'hi'/);
  assert.match(page, /const attrLang = lang === 'hinglish' \? 'hi-Latn' : lang/);
  assert.ok(page.includes("$(id).lang = attrLang"), 'badalte hisso par lang lage');
  for (const id of ['headline', 'download-btn', 'restore-btn', 'choose-label', 'filename-hint', 'restore-name-hint']) {
    assert.ok(page.includes(`'${id}'`), `${id} lang wali list mein ho`);
  }
  // status + list bhi chuni bhasha mein bante hain
  assert.match(page, /el\.lang = attrLangFor\(\);\n  el\.textContent = text;/); // setStatus
  assert.match(page, /li\.lang = attrLangFor\(\)/);
});

test('exporter descriptor: English hissa lang="en" span mein (source pin)', () => {
  assert.match(read('src/exporter.js'),
    /<p class="descriptor"><span lang="en">\$\{escapeHTML\(ui\.descriptorLine\.split/);
});

// ---------------------------------------------------------- static pages
test('sab static page: html lang hi, descriptor English par lang="en", koi lang="hinglish" nahi', () => {
  const pages = readdirSync(new URL('../', import.meta.url)).filter((f) => f.endsWith('.html'));
  assert.ok(pages.length >= 12, `pages mile: ${pages.length}`);
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes('<html lang="hi">'), `${page} html lang`);
    assert.ok(!/[\s<]lang="hinglish"/.test(html), `${page} lang="hinglish" nahi`);
    for (const m of html.matchAll(/<p class="descriptor"([^>]*)>([^<]*)/g)) {
      if (m[2].startsWith('Kheluma: make 2D games')) {
        assert.ok(m[1].includes('lang="en"') || m[2] === '',
          `${page} descriptor English hai, lang="en" chahiye: ${m[0]}`);
      }
    }
    // har lang attribute BCP-47 roop mein ho (data-lang alag hai)
    for (const m of html.matchAll(/[\s<]lang="([^"]+)"/g)) {
      assert.ok(['hi', 'en', 'hi-Latn'].includes(m[1]), `${page} lang="${m[1]}"`);
    }
  }
});

// ------------------------------------- pehle se sahi jagah (regression pin)
function fakeHost() {
  const made = [];
  const doc = {
    createElement(tag) {
      const el = {
        tag, children: [], dataset: {}, attrs: {}, className: '', textContent: '',
        setAttribute(k, v) { this.attrs[k] = v; },
        appendChild(c) { this.children.push(c); return c; },
      };
      made.push(el);
      return el;
    },
  };
  const host = { ownerDocument: doc, children: [], appendChild(c) { this.children.push(c); return c; }, replaceChildren() { this.children = []; } };
  return { host, doc, made };
}

test('share-notice + first-visit: hinglish = hi-Latn (pehle se sahi, pin)', () => {
  const a = fakeHost();
  const p = renderShareNotice(a.host, 'hinglish', 'creator', a.doc);
  assert.equal(p.attrs.lang, 'hi-Latn');
  const b = fakeHost();
  const ol = renderFirstVisit(b.host, 'hinglish', b.doc);
  assert.equal(ol.attrs.lang, 'hi-Latn');
});
