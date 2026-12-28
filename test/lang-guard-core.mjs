// Lang guard core — Wave 40 Task 262 mein Wave 39 guard ke
// chhed band karne ke liye alag module bana, taaki
// test/lang-attribute-pages-wave39.test.mjs aur
// test/lang-guard-new-page-wave40.test.mjs ek hi sakht guard
// jaanchein. Mutation proof (astayi page daal kar) se mile
// chhed: .HTML/.htm extension, symlink page, script mein
// el.lang='hinglish', single-quote/unquoted/uppercase/space
// wala lang attribute, khaali lang="", chhote-chhote English
// block (har ek <25 akshar), aur lamba English aria-label —
// ye sab pehle guard se nikal jaate the. Saath mein jhootha
// fail bhi theek hua: <html dir="ltr" lang="hi"> sahi page
// hai, pehle exact-string regex use fail kar deta tha.
// Sach: real phone / screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import { readdirSync, statSync, realpathSync } from 'node:fs';

export const ALLOWED_LANGS = ['hi', 'en', 'hi-Latn'];
const root = new URL('../', import.meta.url);

// Auto-discovery: repo ki har HTML page, subfolder samet.
// Extension .html/.htm, bada/chhota akshar dono; symlink page
// aur symlink folder bhi (cycle guard ke saath). Sirf
// node_modules/.git chhode — woh hamari pages nahi hain.
export function discoverHtmlFiles(base = root, prefix = '', seen = new Set()) {
  const dirUrl = new URL(prefix || '.', base);
  let real;
  try { real = realpathSync(dirUrl); } catch { return []; }
  if (seen.has(real)) return [];
  seen.add(real);
  const found = [];
  for (const entry of readdirSync(dirUrl, { withFileTypes: true })) {
    const rel = `${prefix}${entry.name}`;
    let isDir = entry.isDirectory();
    let isFile = entry.isFile();
    if (entry.isSymbolicLink()) {
      try {
        const st = statSync(new URL(rel, base));
        isDir = st.isDirectory();
        isFile = st.isFile();
      } catch { continue; } // toota symlink page nahi hai
    }
    if (isDir) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      found.push(...discoverHtmlFiles(base, `${rel}/`, seen));
    } else if (isFile && /\.html?$/i.test(entry.name)) {
      found.push(rel);
    }
  }
  return found.sort();
}

// Ek tag ke attribute parse karo: naam chhote akshar mein
// (HTML mein LANG= bhi lang hai), value double/single/
// unquoted teeno, khaali value "" bhi dikhe. Duplicate
// attribute ki soochi alag rakho (browser pehla leta hai,
// dusra chhupa jhooth ban sakta hai).
export function parseAttrs(attrText = '') {
  const attrs = new Map();
  const duplicates = [];
  const re = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(attrText))) {
    const name = m[1].toLowerCase();
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (attrs.has(name)) duplicates.push(name);
    else attrs.set(name, value);
  }
  return { attrs, duplicates };
}

const VOID = new Set(['meta', 'link', 'input', 'br', 'hr', 'img',
  'source', 'col', 'wbr', 'area', 'base', 'track', 'embed']);
const dev = (t) => (t.match(/[\u0900-\u097F]/g) || []).length;
const lat = (t) => (t.match(/[A-Za-z]/g) || []).length;

// Board line (numbers wali English patti) coordinator ke
// numbers ke saath bandhi hai — Wave 39 wali seema waisi hi.
// URL/code-filename bhasha nahi hain; title mila-jula hai.
const isExemptText = (n) =>
  n.tag === 'title' || n.tag === 'code' ||
  n.cls.split(/\s+/).includes('board') ||
  /^https?:\/\//.test(n.text) ||
  /^[\w.-]+\.(github\.io|html|md|json|svg|zip)\b/.test(n.text) ||
  n.text.includes('github.io/kheluma');

// Script ke andar lang badalne ke seedhe literal:
//   el.lang = 'hinglish'  /  setAttribute('lang', 'hinglish')
//   innerHTML template mein lang='hinglish' / lang=hinglish
// dataset.lang data-lang hai, lang attribute nahi — chhoda.
// Dynamic value (el.lang = attrLangFor()) static jaanch se
// bahar hai; woh pages ke apne pin test mein bandha hai.
export function scriptLangLiterals(html) {
  const values = [];
  for (const sm of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    const code = sm[1]
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, ' ')
      .replace(/;\s*\/\/.*$/gm, ';');
    for (const m of code.matchAll(/(?<!dataset)\.lang\s*=(?!=)\s*(['"])([^'"]*)\1/g)) {
      values.push(m[2]);
    }
    for (const m of code.matchAll(
      /setAttribute\(\s*(['"])lang\1\s*,\s*(['"])([^'"]*)\2\s*\)/g)) {
      values.push(m[3]);
    }
    // Sirf tag-jaisi string ke andar wala lang= — akela
    // `let lang = 'hinglish'` andar ka code hai, attribute nahi.
    for (const m of code.matchAll(
      /<[^<>]*?(?<![-\w])lang\s*=\s*(?:"([^"${]+)"|'([^'${]+)'|([A-Za-z][\w-]*))/g)) {
      values.push(m[1] ?? m[2] ?? m[3]);
    }
  }
  return values;
}

// Ek page ki saari lang samasyaein soochi mein do (khaali =
// page sahi). Nayi page ke liye yahi guard hai: static page
// Hindi-first hai isliye <html lang="hi"> chahiye (attribute
// kisi bhi kram/quoting mein chalega, value exact "hi").
export function langProblems(html, file = 'page.html') {
  const problems = [];
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');

  for (const value of scriptLangLiterals(html)) {
    if (!ALLOWED_LANGS.includes(value)) {
      problems.push(`${file}: script mein lang="${value}" ` +
        `(sahi: ${ALLOWED_LANGS.join('/')})`);
    }
  }
  const stack = [];
  let htmlTags = 0;
  // Chhote block jod kar: page bhar ke chhote Roman block
  // lang="hi" ke neeche Devanagari se zyada hon to page asal
  // mein Roman hai, lang jhooth hai (aur ulta bhi).
  let smallRomanUnderHi = 0;
  let devUnderHi = 0;
  let smallDevUnderRoman = 0;
  let latUnderRoman = 0;
  const token = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let m;
  while ((m = token.exec(clean))) {
    if (m[4] != null) {
      const text = m[4].replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const lang = [...stack].reverse().find((s) => s.lang)?.lang || null;
      const node = {
        tag: stack.at(-1)?.tag || '?',
        cls: stack.at(-1)?.cls || '',
        lang, text,
      };
      if (isExemptText(node)) continue;
      const d = dev(text);
      const l = lat(text);
      if (lang === 'hi' && d === 0 && l >= 25) {
        problems.push(`${file}: <${node.tag}> Roman block ` +
          `lang="hi" mein: "${text.slice(0, 80)}"`);
      }
      if ((lang === 'en' || lang === 'hi-Latn') && d >= 10 && d > l) {
        problems.push(`${file}: <${node.tag} lang="${lang}"> ` +
          `Devanagari block: "${text.slice(0, 80)}"`);
      }
      if (lang === 'hi') {
        devUnderHi += d;
        if (d === 0 && l >= 8 && l < 25) smallRomanUnderHi += l;
      }
      if (lang === 'en' || lang === 'hi-Latn') {
        latUnderRoman += l;
        if (l === 0 && d >= 4 && d < 10) smallDevUnderRoman += d;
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
    const { attrs, duplicates } = parseAttrs(m[3] || '');
    for (const name of duplicates) {
      if (name === 'lang' || name === 'xml:lang') {
        problems.push(`${file}: <${tag}> par duplicate ${name} attribute`);
      }
    }
    // lang aur xml:lang dono asal lang hain; data-lang nahi.
    for (const name of ['lang', 'xml:lang']) {
      if (!attrs.has(name)) continue;
      const value = attrs.get(name);
      if (!ALLOWED_LANGS.includes(value)) {
        problems.push(`${file}: <${tag} ${name}="${value}"> ` +
          `(sahi: ${ALLOWED_LANGS.join('/')}; khaali/hinglish nahi chalega)`);
      }
    }
    if (tag === 'html') {
      htmlTags += 1;
      if (!attrs.has('lang')) {
        problems.push(`${file}: <html> par lang attribute hi nahi hai`);
      } else if (attrs.get('lang') !== 'hi') {
        problems.push(`${file}: <html lang="${attrs.get('lang')}"> — ` +
          'static Hindi-first page ka lang "hi" ho');
      }
    }
    // aria-label/placeholder/title/alt bhi screen-reader
    // padhta hai: lamba shudh Roman label lang="hi" ke neeche
    // (ya Devanagari label en/hi-Latn ke neeche) jhooth hai.
    // Mila-jula (dono script) purana jaan-bujhkar vyavhaar hai.
    const effectiveLang = attrs.get('lang') ||
      [...stack].reverse().find((s) => s.lang)?.lang || null;
    for (const name of ['aria-label', 'placeholder', 'title', 'alt']) {
      if (!attrs.has(name)) continue;
      const value = attrs.get(name);
      const d = dev(value);
      const l = lat(value);
      if (effectiveLang === 'hi' && d === 0 && l >= 20) {
        problems.push(`${file}: <${tag}> ${name}="${value.slice(0, 60)}" ` +
          'shudh Roman hai par lang="hi" ke neeche hai');
      }
      if ((effectiveLang === 'en' || effectiveLang === 'hi-Latn') &&
          l === 0 && d >= 10) {
        problems.push(`${file}: <${tag}> ${name}="${value.slice(0, 60)}" ` +
          `Devanagari hai par lang="${effectiveLang}" ke neeche hai`);
      }
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(m[3] || '')) {
      stack.push({
        tag,
        lang: attrs.get('lang') || null,
        cls: attrs.get('class') || '',
      });
    }
  }
  if (htmlTags !== 1) {
    problems.push(`${file}: ek hi <html> tag chahiye, mile ${htmlTags}`);
  }
  if (smallRomanUnderHi >= 75 && smallRomanUnderHi > devUnderHi) {
    problems.push(`${file}: chhote Roman block kul ${smallRomanUnderHi} ` +
      `akshar lang="hi" ke neeche, Devanagari sirf ${devUnderHi} — ` +
      'page asal mein Roman hai');
  }
  if (smallDevUnderRoman >= 40 && smallDevUnderRoman > latUnderRoman) {
    problems.push(`${file}: chhote Devanagari block kul ` +
      `${smallDevUnderRoman} akshar en/hi-Latn ke neeche, Roman ` +
      `sirf ${latUnderRoman}`);
  }
  return problems;
}
