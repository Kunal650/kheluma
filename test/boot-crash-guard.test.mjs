// Wave 29 Task 206: boot crash guard — har page ke liye.
// Wave 28 mein editor boot par TDZ crash mila tha (`const el = el(id)`,
// teen jagah): page khulta hi nahi tha aur koi test nahi pakad raha tha
// kyunki boot sirf ek page par, ek fake-DOM se chalta tha. Ye file har
// root .html page ko guard karti hai:
//  1. Page ke script src / inline module imports asal mein exist karein,
//     bare/external specifier na ho, named import asal export se mile.
//  2. Har JS (src/*.js, sw.js, inline classic/module) parse ho
//     (vm se, node --check ke barabar, code chalaye bina).
//  3. TDZ-style use-before-declaration static pakda jaye jitna mumkin:
//     (a) `const/let x = ...x...` self-initializer (Wave 28 wala bug,
//         kisi bhi scope mein), destructuring samet;
//     (b) top-level par let/const/class ka istemal uski declaration
//         se pehle (function/arrow ke andar wala deferred istemal
//         legal hai, wo nahi pakda jata).
//     Guard khud synthetic snippets par test hota hai taaki wo
//     khaali/vacuous na ho.
//  4. Har page ka script asal mein boot ho fake-DOM mein bina throw
//     ke: classic inline vm context mein (browser order: classic
//     pehle, module deferred baad mein), module entry dynamic import
//     se, phir DOMContentLoaded/load, ek rAF frame, fake timers flush.
//     getElementById sirf wahi id deta hai jo page ke HTML mein asal
//     mein hai — galat id par bina-?. wala code yahin girega.
// Asal browser / asal phone UNTESTED — ye fake-DOM sim hai, layout,
// asal canvas, service worker aur phone behaviour isse sabit nahi hota.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

// ---------------------------------------------------------------- pages
const EXPECTED_PAGES = [
  'index.html', 'pilot-backup.html', 'pilot-day-checklist.html',
  'pilot-invite.html', 'pilot-pack.html', 'pilot-score-sheet.html',
  'pilot-time-tracker.html', 'poster.html', 'print-qr.html',
  'sample-pack.html', 'scorecard-tally.html', 'verify.html',
];
const PAGES = readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort();

/** HTML comments hatao — print-qr ke comment mein nakli <script> hai. */
const stripHtmlComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

/** Page ke scripts: [{kind: 'classic'|'module'|'json', src, code}] */
function pageScripts(page) {
  const html = stripHtmlComments(read(page));
  const out = [];
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    const type = /type\s*=\s*"([^"]*)"/i.exec(attrs)?.[1]?.toLowerCase() ?? '';
    const src = /src\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? null;
    if (type && type !== 'module' && !/javascript|ecmascript/.test(type)) {
      out.push({ kind: 'json', src, code: m[2] });
    } else {
      out.push({ kind: type === 'module' ? 'module' : 'classic', src, code: m[2] });
    }
  }
  return out;
}

// ------------------------------------------------- code scanner (static)
// Comments/strings/regex blank karo (newlines barkarar) taaki static
// jaanch shabdon ko code na samjhe. Template literal ka text blank,
// lekin ${...} ke andar ka code barkarar (wo turant chalta hai).
// keepStrings: import specifier padhne ke liye string content rakho.
function stripCode(src, { keepStrings = false } = {}) {
  const out = src.split('');
  const blank = (i) => { if (out[i] !== '\n') out[i] = ' '; };
  let i = 0;
  let prevSig = ''; // pichla significant char (regex vs divide)
  let prevWord = '';
  const tplStack = []; // template ${} brace depth
  const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'case', 'in', 'of',
    'new', 'delete', 'void', 'instanceof', 'do', 'else', 'yield', 'await']);
  while (i < src.length) {
    const c = src[i];
    const c2 = src[i + 1] ?? '';
    if (c === '/' && c2 === '/') {
      while (i < src.length && src[i] !== '\n') blank(i++);
      continue;
    }
    if (c === '/' && c2 === '*') {
      blank(i); blank(i + 1); i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) blank(i++);
      if (i < src.length) { blank(i); blank(i + 1); i += 2; }
      continue;
    }
    if (c === "'" || c === '"') {
      const q = c;
      if (!keepStrings) blank(i);
      i++;
      while (i < src.length && src[i] !== q && src[i] !== '\n') {
        if (src[i] === '\\') { if (!keepStrings) { blank(i); blank(i + 1); } i += 2; continue; }
        if (!keepStrings) blank(i);
        i++;
      }
      if (i < src.length && src[i] === q) { if (!keepStrings) blank(i); i++; }
      prevSig = q; prevWord = '';
      continue;
    }
    if (c === '`') {
      blank(i); i++;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\\') { blank(i); blank(i + 1); i += 2; continue; }
        if (src[i] === '`') { blank(i); i++; closed = true; break; }
        if (src[i] === '$' && src[i + 1] === '{') {
          blank(i); blank(i + 1); i += 2;
          tplStack.push(0);
          break; // code mode; matching } par wapas template mein
        }
        blank(i); i++;
      }
      if (closed) { prevSig = '`'; prevWord = ''; }
      continue;
    }
    if (c === '}' && tplStack.length && tplStack[tplStack.length - 1] === 0) {
      // template ${} band — wapas template text mode
      tplStack.pop();
      blank(i); i++;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\\') { blank(i); blank(i + 1); i += 2; continue; }
        if (src[i] === '`') { blank(i); i++; closed = true; break; }
        if (src[i] === '$' && src[i + 1] === '{') {
          blank(i); blank(i + 1); i += 2;
          tplStack.push(0);
          break;
        }
        blank(i); i++;
      }
      if (closed) { prevSig = '`'; prevWord = ''; }
      continue;
    }
    if (c === '{' && tplStack.length) tplStack[tplStack.length - 1]++;
    if (c === '}' && tplStack.length) tplStack[tplStack.length - 1]--;
    if (c === '/' && c2 !== '/' && c2 !== '*') {
      const regexOk = prevSig === '' || '([{,;:!&|?+-*%<>^~=\\'.includes(prevSig)
        || REGEX_AFTER_WORD.has(prevWord);
      if (regexOk) {
        blank(i); i++;
        let inClass = false;
        while (i < src.length && src[i] !== '\n') {
          if (src[i] === '\\') { blank(i); blank(i + 1); i += 2; continue; }
          if (src[i] === '[') inClass = true;
          if (src[i] === ']') inClass = false;
          if (src[i] === '/' && !inClass) { blank(i); i++; break; }
          blank(i); i++;
        }
        while (i < src.length && /[a-z]/i.test(src[i])) blank(i++); // flags
        prevSig = '/'; prevWord = '';
        continue;
      }
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i;
      while (j < src.length && /[\w$]/.test(src[j])) j++;
      prevWord = src.slice(i, j);
      prevSig = src[j - 1];
      i = j;
      continue;
    }
    if (!/\s/.test(c)) { prevSig = c; if (!/[\w$]/.test(c)) prevWord = ''; }
    i++;
  }
  return out.join('');
}

const lineOf = (code, pos) => code.slice(0, pos).split('\n').length;

/** Initializer ka text: bracket depth + ASI-ish line continuation. */
function initializerText(code, start) {
  let depth = 0;
  let i = start;
  while (i < code.length) {
    const c = code[i];
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (depth === 0) break; depth--; }
    else if (depth === 0 && (c === ';' || c === ',')) break;
    else if (depth === 0 && c === '\n') {
      const before = code.slice(start, i).trimEnd();
      const after = code.slice(i + 1).trimStart();
      const continues = /[+\-*/%.,?:&|=<>\^~]$/.test(before)
        || /^[.+\-*/%?:&|=<>\^]/.test(after)
        || /^(instanceof|in)\b/.test(after);
      if (!continues && before) break;
    }
    i++;
  }
  return code.slice(start, i);
}

/** Initializer mein naam ka turant (non-deferred) istemal hai? */
function immediateUse(init, name) {
  for (const m of init.matchAll(new RegExp(`\\b${name}\\b`, 'g'))) {
    const before = init.slice(0, m.index).trimEnd();
    const after = init.slice(m.index + name.length).trimStart();
    if (before.endsWith('.')) continue; // obj.name — property
    if (after.startsWith(':') && /[{,]$/.test(before)) continue; // {name: ...} key
    // Arrow/function/method body ke andar wala istemal deferred hai
    // (legal): `const f = () => f`, `const o = { get x() { return o; } }`
    // chalte hain jab tak bulaya na jaye. Lekin `const o = { v: o }`
    // turant TDZ hai — isliye brace stack mein 'body' block dekho:
    // body brace wo hai jiske pehle ')' ya '=>' aaya ho.
    if (/\bfunction\b|=>/.test(init.slice(0, m.index))) continue;
    const stack = [];
    const upto = init.slice(0, m.index);
    for (let i = 0; i < upto.length; i++) {
      if (upto[i] === '{') {
        const prev = upto.slice(0, i).trimEnd();
        stack.push(prev.endsWith(')') || prev.endsWith('=>') ? 'body' : 'literal');
      } else if (upto[i] === '}') stack.pop();
    }
    if (stack.includes('body')) continue;
    return true;
  }
  return false;
}

/**
 * TDZ violations ki list: [{line, name, kind}].
 * kind 'self-init' = const/let x = ...x... (kisi bhi scope mein).
 * kind 'use-before-decl' = top-level istemal declaration se pehle.
 * Jaan-bujh kar seemit: block-scope ke andar ka use-before-decl,
 * multi-declarator ka dusra naam, object literal ke andar ka istemal
 * static nahi pakda jata — wo boot execution (neeche) pakadta hai
 * jab wo code asal mein chale.
 */
function findTDZ(code) {
  const stripped = stripCode(code);
  const violations = [];
  // (a) self-initializer, seedha naam
  for (const m of stripped.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=(?![=>])/g)) {
    const init = initializerText(stripped, m.index + m[0].length);
    if (immediateUse(init, m[1])) {
      violations.push({ line: lineOf(stripped, m.index), name: m[1], kind: 'self-init' });
    }
  }
  // (a2) self-initializer, destructuring: const {el} = el(...)
  for (const m of stripped.matchAll(/\b(?:const|let)\s*(?:\{([^{};]*)\}|\[([^\[\];]*)\])\s*=(?![=>])/g)) {
    const names = (m[1] ?? m[2]).split(',').map((part) => {
      const bound = part.includes(':') ? part.split(':').pop() : part;
      return /([A-Za-z_$][\w$]*)/.exec(bound.split('=')[0])?.[1];
    }).filter(Boolean);
    const init = initializerText(stripped, m.index + m[0].length);
    for (const name of names) {
      if (immediateUse(init, name)) {
        violations.push({ line: lineOf(stripped, m.index), name, kind: 'self-init' });
      }
    }
  }
  // (b) top-level use-before-declaration
  const depth = new Int32Array(stripped.length + 1);
  for (let i = 0; i < stripped.length; i++) {
    depth[i + 1] = depth[i] + (stripped[i] === '{' ? 1 : stripped[i] === '}' ? -1 : 0);
  }
  // Identifier tokens ek baar index karo (badi file par O(n^2) na ho).
  const tokensByName = new Map();
  for (const t of stripped.matchAll(/[A-Za-z_$][\w$]*/g)) {
    if (depth[t.index] !== 0) continue;
    if (!tokensByName.has(t[0])) tokensByName.set(t[0], []);
    tokensByName.get(t[0]).push(t.index);
  }
  // Har position ke liye pichla top-level ';' (statement shuruaat).
  const stmtStartAt = new Int32Array(stripped.length + 1);
  let lastSemi = 0;
  for (let i = 0; i < stripped.length; i++) {
    stmtStartAt[i] = lastSemi;
    if (stripped[i] === ';' && depth[i] === 0) lastSemi = i + 1;
  }
  stmtStartAt[stripped.length] = lastSemi;
  const declRe = /(?:^|[;\n}])([ \t]*)(?:export\s+(?:default\s+)?)?(const|let|class)\s+([A-Za-z_$][\w$]*)/g;
  for (const m of stripped.matchAll(declRe)) {
    const namePos = m.index + m[0].length - m[3].length;
    if (depth[namePos] !== 0) continue;
    const name = m[3];
    for (const pos of tokensByName.get(name) ?? []) {
      if (pos >= m.index) break;
      const before = stripped.slice(Math.max(0, pos - 24), pos).trimEnd();
      const after = stripped.slice(pos + name.length, pos + name.length + 8).trimStart();
      if (before.endsWith('.')) continue;
      if (after.startsWith(':') && /[{,]$/.test(before)) continue;
      if (/\b(?:const|let|var|function|class)$/.test(before)) continue;
      // Usi statement mein pehle => / function = deferred istemal, legal.
      if (/\bfunction\b|=>/.test(stripped.slice(stmtStartAt[pos], pos))) continue;
      violations.push({ line: lineOf(stripped, pos), name, kind: 'use-before-decl' });
      break; // ek declaration par ek report kaafi
    }
  }
  return violations;
}

// ------------------------------------------------------- import graph
/** File ke imports: [{spec, names:[...], hasDefault, dynamic}] */
function parseImports(code) {
  const kept = stripCode(code, { keepStrings: true });
  const out = [];
  for (const m of kept.matchAll(/\bimport\s+(?:([^'";]*?)\s+from\s+)?['"]([^'"]+)['"]/g)) {
    const clause = (m[1] ?? '').trim();
    const names = [];
    const brace = /\{([^}]*)\}/.exec(clause);
    if (brace) {
      for (const part of brace[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0].trim();
        if (name) names.push(name);
      }
    }
    const beforeBrace = clause.replace(/\{[^}]*\}/, '').replace(/,/g, ' ').trim();
    const hasDefault = /^[A-Za-z_$][\w$]*$/.test(beforeBrace);
    out.push({ spec: m[2], names, hasDefault, dynamic: false });
  }
  for (const m of kept.matchAll(/\bexport\s+(?:\*|\{[^}]*\})\s+from\s+['"]([^'"]+)['"]/g)) {
    out.push({ spec: m[1], names: [], hasDefault: false, dynamic: false, reexport: m[0] });
  }
  for (const m of kept.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    out.push({ spec: m[1], names: [], hasDefault: false, dynamic: true });
  }
  return out;
}

const exportCache = new Map();
/** Module ke export naam (export * follow karke). */
function exportsOf(absFile) {
  if (exportCache.has(absFile)) return exportCache.get(absFile);
  const names = new Set();
  exportCache.set(absFile, names); // cycle par infinite loop na ho
  const kept = stripCode(readFileSync(absFile, 'utf8'), { keepStrings: true });
  for (const m of kept.matchAll(/\bexport\s+(?:async\s+function|function|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of kept.matchAll(/\bexport\s+(?:const|let|var)\s+([^;]+)/g)) {
    let depth = 0;
    let cur = '';
    const parts = [];
    for (const ch of m[1]) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    for (const part of parts) {
      const name = /^\s*([A-Za-z_$][\w$]*)/.exec(part)?.[1];
      if (name) names.add(name);
    }
  }
  for (const m of kept.matchAll(/\bexport\s*\{([^}]*)\}(\s+from\s+['"]([^'"]+)['"])?/g)) {
    for (const part of m[1].split(',')) {
      const seg = part.trim().split(/\s+as\s+/);
      const exported = (seg[1] ?? seg[0]).trim();
      if (exported) names.add(exported);
    }
  }
  if (/\bexport\s+default\b/.test(kept)) names.add('default');
  for (const m of kept.matchAll(/\bexport\s*\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const target = resolve(dirname(absFile), m[1]);
    if (existsSync(target)) {
      for (const n of exportsOf(target)) if (n !== 'default') names.add(n);
    }
  }
  return names;
}

/** Ek import list ki jaanch; problems ki list lautao. */
function importProblems(imports, fromDir, label) {
  const problems = [];
  for (const imp of imports) {
    if (!imp.spec.startsWith('./') && !imp.spec.startsWith('../')) {
      problems.push(`${label}: bare/external specifier '${imp.spec}' — browser bina import-map ke nahi chalayega`);
      continue;
    }
    const target = resolve(fromDir, imp.spec);
    if (!existsSync(target)) {
      problems.push(`${label}: '${imp.spec}' exist nahi karta (boot par module load fail)`);
      continue;
    }
    const exported = exportsOf(target);
    for (const name of imp.names) {
      if (!exported.has(name)) {
        problems.push(`${label}: '${name}' ${imp.spec} se import hai lekin wahan export nahi (boot crash)`);
      }
    }
    if (imp.hasDefault && !exported.has('default')) {
      problems.push(`${label}: default import ${imp.spec} se hai lekin wahan default export nahi`);
    }
    if (imp.reexport) {
      const brace = /\{([^}]*)\}/.exec(imp.reexport);
      if (brace) {
        for (const part of brace[1].split(',')) {
          const orig = part.trim().split(/\s+as\s+/)[0].trim();
          if (orig && !exported.has(orig)) {
            problems.push(`${label}: re-export '${orig}' ${imp.spec} mein nahi hai`);
          }
        }
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------- fake DOM
// getElementById strict hai: sirf page HTML mein asal id milega.
// querySelector(All) page ke asal tags (id/class/data-*) par match
// karta hai; innerHTML se bane tags bhi registry mein jud jaate hain,
// jaise browser mein hota. Layout/canvas asal nahi — sirf boot crash
// pakadna maksad hai.
class FakeEl {
  constructor(tag = 'div', doc = null) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.id = ''; this.className = ''; this.dataset = {};
    this.children = []; this.childNodes = this.children;
    this.parentNode = null; this.parentElement = null;
    this.listeners = {}; this.attributes = {};
    this.textContent = ''; this.innerText = ''; this._innerHTML = '';
    this.value = ''; this.checked = false; this.disabled = false;
    this.hidden = false; this.open = false; this.files = [];
    this.href = ''; this.src = ''; this.title = ''; this.name = '';
    this.type = ''; this.width = 1024; this.height = 448;
    this.offsetWidth = 100; this.offsetHeight = 100;
    this.clientWidth = 100; this.clientHeight = 100;
    this.scrollWidth = 100; this.scrollHeight = 100;
    this.scrollTop = 0; this.scrollLeft = 0;
    this.validity = { valid: true };
    const classes = new Set();
    this._classes = classes;
    this.classList = {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => {
        const on = force ?? !classes.has(c);
        if (on) classes.add(c); else classes.delete(c);
        return on;
      },
      contains: (c) => classes.has(c),
    };
    this.style = new Proxy({
      setProperty() {}, removeProperty() {}, getPropertyValue: () => '',
      cssText: '',
    }, {
      get: (o, k) => (k in o ? o[k] : ''),
      set: (o, k, v) => { o[k] = v; return true; },
    });
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(html) {
    this._innerHTML = String(html);
    this.children.length = 0;
    this.ownerDocument?.registerHTML(this._innerHTML);
  }
  get firstChild() { return this.children[0] ?? null; }
  get lastChild() { return this.children[this.children.length - 1] ?? null; }
  get firstElementChild() { return this.firstChild; }
  get options() { return this.children; }
  get elements() { return this.children; }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    this.listeners[t] = (this.listeners[t] ?? []).filter((x) => x !== f);
  }
  dispatchEvent(ev) { this.fire(ev.type, ev); return true; }
  fire(t, ev = {}) {
    ev.type ??= t; ev.target ??= this; ev.currentTarget = this;
    ev.preventDefault ??= () => {}; ev.stopPropagation ??= () => {};
    for (const f of [...(this.listeners[t] ?? [])]) f(ev);
    const handler = this[`on${t}`];
    if (typeof handler === 'function') handler(ev);
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'class') String(v).split(/\s+/).filter(Boolean).forEach((c) => this._classes.add(c));
  }
  getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
  hasAttribute(k) { return k in this.attributes; }
  removeAttribute(k) { delete this.attributes[k]; }
  appendChild(c) {
    if (c && typeof c === 'object') { c.parentNode = this; c.parentElement = this; this.children.push(c); }
    return c;
  }
  append(...nodes) { nodes.forEach((n) => this.appendChild(n)); }
  prepend(...nodes) { nodes.forEach((n) => this.appendChild(n)); }
  insertBefore(c) { return this.appendChild(c); }
  replaceChildren(...nodes) { this.children.length = 0; this.append(...nodes); }
  removeChild(c) {
    this.children = this.children.filter((x) => x !== c);
    this.childNodes = this.children;
    return c;
  }
  remove() { this.parentNode?.removeChild?.(this); }
  before() {} after() {} replaceWith() {}
  insertAdjacentHTML(_pos, html) { this.ownerDocument?.registerHTML(String(html)); }
  cloneNode() {
    const c = new FakeEl(this.tagName.toLowerCase(), this.ownerDocument);
    c.dataset = { ...this.dataset };
    this._classes.forEach((x) => c._classes.add(x));
    return c;
  }
  contains() { return false; }
  closest() { return null; }
  matches(sel) { return matchesSelector(this, sel); }
  querySelector(sel) { return this.ownerDocument?.querySelector(sel) ?? null; }
  querySelectorAll(sel) { return this.ownerDocument?.querySelectorAll(sel) ?? []; }
  getElementsByTagName(tag) { return this.querySelectorAll(tag); }
  getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 100, width: 100, height: 100 };
  }
  getContext() {
    const grad = { addColorStop() {} };
    return new Proxy({
      canvas: this,
      measureText: () => ({ width: 0 }),
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
    }, {
      get: (o, k) => (k in o ? o[k] : () => {}),
      set: () => true,
    });
  }
  toDataURL() { return 'data:,'; }
  toBlob(cb) { cb?.(null); }
  focus() {} blur() {} click() { this.fire('click', {}); }
  select() {} setSelectionRange() {} scrollIntoView() {}
  setPointerCapture() {} releasePointerCapture() {}
  checkValidity() { return true; } setCustomValidity() {}
  showModal() { this.open = true; } show() { this.open = true; }
  close() { this.open = false; }
  reset() {} submit() {} requestSubmit() {}
  play() { return Promise.resolve(); } pause() {}
}

function matchesSelector(el, sel) {
  sel = sel.trim();
  if (!sel) return false;
  // Descendant/child combinator: aakhri hissa match karo (approx —
  // registry mein tree nahi hai; boot crash ke liye kaafi).
  const last = sel.split(/[\s>+~]+/).filter(Boolean).pop() ?? sel;
  const tag = /^[a-zA-Z][\w-]*/.exec(last)?.[0];
  if (tag && el.tagName !== tag.toUpperCase()) return false;
  const id = /#([\w-]+)/.exec(last)?.[1];
  if (id && el.id !== id) return false;
  for (const m of last.matchAll(/\.([\w-]+)/g)) {
    if (!el._classes.has(m[1])) return false;
  }
  for (const m of last.matchAll(/\[([\w-]+)(?:\s*[*^$|~]?=\s*"?([^"\]]*)"?)?\]/g)) {
    const [, attr, val] = m;
    let actual;
    if (attr.startsWith('data-')) {
      const key = attr.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      actual = el.dataset[key];
    } else if (attr === 'id') actual = el.id;
    else if (attr === 'class') actual = [...el._classes].join(' ');
    else actual = el.attributes[attr] ?? el[attr];
    if (actual === undefined || actual === null || actual === '') return false;
    if (val !== undefined && String(actual) !== val) return false;
  }
  return true;
}

class FakeDocument {
  constructor(html) {
    this.registry = [];
    this.byId = new Map();
    this.listeners = {};
    this.readyState = 'complete';
    this.visibilityState = 'visible';
    this.hidden = false;
    this.title = '';
    this.cookie = '';
    this.registerHTML(stripHtmlComments(html));
    this.documentElement = this.registry.find((e) => e.tagName === 'HTML')
      ?? new FakeEl('html', this);
    this.head = this.registry.find((e) => e.tagName === 'HEAD') ?? new FakeEl('head', this);
    this.body = this.registry.find((e) => e.tagName === 'BODY') ?? new FakeEl('body', this);
    this.activeElement = this.body;
    this.scrollingElement = this.body;
  }
  registerHTML(html) {
    for (const m of String(html).matchAll(/<([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>/g)) {
      const el = new FakeEl(m[1], this);
      for (const a of m[2].matchAll(/([\w-]+)(?:\s*=\s*"([^"]*)")?/g)) {
        const [, name, val = ''] = a;
        el.attributes[name] = val;
        if (name === 'id') el.id = val;
        else if (name === 'class') val.split(/\s+/).filter(Boolean).forEach((c) => el._classes.add(c));
        else if (name.startsWith('data-')) {
          el.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = val;
        } else if (name === 'value') el.value = val;
        else if (name === 'checked') el.checked = true;
        else if (name === 'disabled') el.disabled = true;
        else if (name === 'hidden') el.hidden = true;
        else if (name === 'href') el.href = val;
        else if (name === 'src') el.src = val;
        else if (name === 'name') el.name = val;
        else if (name === 'type') el.type = val;
        else if (name === 'width') el.width = Number(val) || el.width;
        else if (name === 'height') el.height = Number(val) || el.height;
      }
      el.className = [...el._classes].join(' ');
      this.registry.push(el);
      if (el.id && !this.byId.has(el.id)) this.byId.set(el.id, el);
    }
  }
  getElementById(id) { return this.byId.get(id) ?? null; }
  createElement(tag) { return new FakeEl(tag, this); }
  createElementNS(_ns, tag) { return new FakeEl(tag, this); }
  createTextNode(text) {
    const el = new FakeEl('#text', this);
    el.textContent = String(text);
    return el;
  }
  createDocumentFragment() { return new FakeEl('#fragment', this); }
  querySelector(sel) {
    return sel.split(',').map((s) => this.registry.find((e) => matchesSelector(e, s)))
      .find(Boolean) ?? null;
  }
  querySelectorAll(sel) {
    const parts = sel.split(',');
    return this.registry.filter((e) => parts.some((s) => matchesSelector(e, s)));
  }
  getElementsByTagName(tag) { return this.querySelectorAll(tag); }
  getElementsByClassName(cls) { return this.querySelectorAll(`.${cls}`); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener() {}
  dispatchEvent(ev) { this.fire(ev.type, ev); return true; }
  fire(t, ev = {}) {
    ev.type ??= t; ev.target ??= this;
    ev.preventDefault ??= () => {}; ev.stopPropagation ??= () => {};
    for (const f of [...(this.listeners[t] ?? [])]) f(ev);
  }
  execCommand() { return true; }
  hasFocus() { return true; }
  getSelection() { return { removeAllRanges() {}, addRange() {}, toString: () => '' }; }
}

// ------------------------------------------------------- boot harness
function makeBootEnv(page) {
  const html = read(page);
  const doc = new FakeDocument(html);
  const timers = { timeouts: [], intervals: [], rafs: [] };
  let timerSeq = 0;
  const storage = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(String(k), String(v)),
      removeItem: (k) => map.delete(k),
      clear: () => map.clear(),
      key: (i) => [...map.keys()][i] ?? null,
      get length() { return map.size; },
    };
  };
  const localStorage = storage();
  const location = {
    href: `http://localhost/${page}`, hash: '', search: '',
    pathname: `/${page}`, origin: 'http://localhost',
    protocol: 'http:', host: 'localhost', hostname: 'localhost',
    reload() {}, assign() {}, replace() {},
  };
  doc.location = location;
  const winListeners = {};
  class ObserverStub {
    constructor(cb) { this.cb = cb; }
    observe() {} unobserve() {} disconnect() {}
    takeRecords() { return []; }
  }
  class ImageStub extends FakeEl { constructor() { super('img', doc); } }
  class AudioStub extends FakeEl { constructor() { super('audio', doc); } }
  const win = {
    document: doc, location, localStorage, sessionStorage: storage(),
    navigator: {
      userAgent: 'BootGuardFakeDOM', language: 'hi-IN', languages: ['hi-IN', 'en'],
      onLine: true, vibrate: () => true,
      clipboard: { writeText: async () => {}, readText: async () => '' },
      storage: { estimate: async () => ({ usage: 0, quota: 0 }), persist: async () => false },
      serviceWorker: {
        register: async () => ({ addEventListener() {}, update: async () => {} }),
        addEventListener() {}, ready: Promise.resolve({}),
      },
    },
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
    screen: { width: 390, height: 844 },
    visualViewport: { width: 390, height: 844, addEventListener() {}, removeEventListener() {} },
    history: { pushState() {}, replaceState() {}, back() {} },
    matchMedia: (q) => ({
      matches: false, media: q,
      addEventListener() {}, removeEventListener() {},
      addListener() {}, removeListener() {},
    }),
    getComputedStyle: () => new Proxy({ getPropertyValue: () => '' }, {
      get: (o, k) => (k in o ? o[k] : ''),
    }),
    requestAnimationFrame: (cb) => { timers.rafs.push(cb); return ++timerSeq; },
    cancelAnimationFrame() {},
    setTimeout: (cb, _ms, ...args) => { timers.timeouts.push(() => cb(...args)); return ++timerSeq; },
    clearTimeout() {},
    setInterval: (cb, _ms, ...args) => { timers.intervals.push(() => cb(...args)); return ++timerSeq; },
    clearInterval() {},
    requestIdleCallback: (cb) => { timers.timeouts.push(() => cb({ didTimeout: false, timeRemaining: () => 50 })); return ++timerSeq; },
    cancelIdleCallback() {},
    alert() {}, confirm: () => false, prompt: () => null, print() {},
    open: () => null, scrollTo() {}, scrollBy() {}, focus() {}, blur() {},
    addEventListener: (t, f) => { (winListeners[t] ??= []).push(f); },
    removeEventListener() {},
    dispatchEvent: (ev) => { fireWin(ev.type, ev); return true; },
    fetch: async () => ({
      ok: true, status: 200,
      json: async () => ({}), text: async () => '',
      blob: async () => new Blob([]),
    }),
    speechSynthesis: { speak() {}, cancel() {}, getVoices: () => [] },
    IntersectionObserver: ObserverStub,
    ResizeObserver: ObserverStub,
    MutationObserver: ObserverStub,
    Image: ImageStub, Audio: AudioStub,
    HTMLElement: FakeEl, Element: FakeEl, Node: FakeEl,
    Event, CustomEvent, EventTarget,
    URL, URLSearchParams, Blob, TextEncoder, TextDecoder,
    atob, btoa, crypto, performance, console, queueMicrotask,
    FileReader: class {
      readAsText() { this.onload?.({ target: { result: '' } }); }
      readAsDataURL() { this.onload?.({ target: { result: '' } }); }
    },
  };
  win.window = win; win.self = win; win.globalThis = win; win.top = win; win.parent = win;
  doc.defaultView = win;
  function fireWin(t, ev = {}) {
    ev.type ??= t; ev.target ??= win;
    ev.preventDefault ??= () => {}; ev.stopPropagation ??= () => {};
    for (const f of [...(winListeners[t] ?? [])]) f(ev);
    const handler = win[`on${t}`];
    if (typeof handler === 'function') handler(ev);
  }
  async function flush() {
    // Ek rAF frame, phir timeouts (jo naye timeout queue karein wo bhi,
    // seemit chakkar), har interval ek baar, microtasks beech-beech mein.
    const rafs = timers.rafs.splice(0);
    for (const cb of rafs) cb(performance.now());
    for (let round = 0; round < 20 && timers.timeouts.length; round++) {
      for (const cb of timers.timeouts.splice(0)) cb();
      await Promise.resolve();
    }
    for (const cb of timers.intervals.splice(0)) cb();
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => setImmediate(r));
  }
  return { doc, win, fireWin, flush };
}

const GLOBAL_KEYS = ['document', 'window', 'self', 'localStorage', 'sessionStorage',
  'location', 'navigator', 'matchMedia', 'requestAnimationFrame',
  'cancelAnimationFrame', 'alert', 'confirm', 'prompt', 'print',
  'getComputedStyle', 'IntersectionObserver', 'ResizeObserver',
  'MutationObserver', 'Image', 'Audio', 'speechSynthesis', 'fetch',
  'innerWidth', 'innerHeight', 'devicePixelRatio', 'addEventListener',
  'removeEventListener', 'dispatchEvent', 'scrollTo', 'open', 'history',
  'screen', 'visualViewport', 'HTMLElement', 'Element', 'Node',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestIdleCallback', 'cancelIdleCallback'];

/** Page ko browser order mein boot karo; throw kare to wahi error. */
async function bootPage(page) {
  const scripts = pageScripts(page);
  const env = makeBootEnv(page);
  const saved = new Map();
  for (const k of GLOBAL_KEYS) {
    saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    if (k in env.win) {
      Object.defineProperty(globalThis, k, {
        value: env.win[k], writable: true, configurable: true,
      });
    }
  }
  const unhandled = [];
  const onUnhandled = (reason) => unhandled.push(reason);
  process.on('unhandledRejection', onUnhandled);
  const tmp = mkdtempSync(join(tmpdir(), 'kheluma-boot-'));
  try {
    // Classic inline pehle (parse ke dauraan), module deferred baad mein.
    const ctx = vm.createContext(env.win);
    for (const s of scripts.filter((x) => x.kind === 'classic')) {
      if (s.src) {
        const file = resolve(ROOT, s.src.replace(/^\.\//, ''));
        vm.runInContext(readFileSync(file, 'utf8'), ctx, { filename: s.src });
      } else {
        vm.runInContext(s.code, ctx, { filename: `${page} (inline classic)` });
      }
    }
    let seq = 0;
    for (const s of scripts.filter((x) => x.kind === 'module')) {
      if (s.src) {
        const file = resolve(ROOT, s.src.replace(/^\.\//, ''));
        await import(`${pathToFileURL(file).href}?boot-guard=${page}-${Date.now()}-${seq++}`);
      } else {
        // Inline module: relative imports ko asal file URL se badlo.
        const rewritten = s.code.replace(
          /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.\.?\/[^'"]+)['"]/g,
          (_m, pre, spec) => `${pre}'${pathToFileURL(resolve(ROOT, spec)).href}'`);
        const file = join(tmp, `inline-${seq++}.mjs`);
        writeFileSync(file, rewritten);
        await import(pathToFileURL(file).href);
      }
    }
    env.doc.fire('DOMContentLoaded', {});
    env.fireWin('DOMContentLoaded', {});
    env.fireWin('load', {});
    await env.flush();
  } finally {
    process.removeListener('unhandledRejection', onUnhandled);
    for (const k of GLOBAL_KEYS) {
      const desc = saved.get(k);
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
  }
  assert.deepEqual(unhandled.map(String), [],
    `${page}: boot par unhandled promise rejection`);
  return env;
}

// ------------------------------------------------------------- tests
test('sab expected pages maujood hain (naya page auto-guard mein aayega)', () => {
  for (const page of EXPECTED_PAGES) {
    assert.ok(PAGES.includes(page), `${page} gayab hai — jaan-bujh kar hataya to EXPECTED_PAGES badlo`);
  }
  assert.ok(PAGES.length >= EXPECTED_PAGES.length);
});

for (const page of PAGES) {
  test(`${page}: script src exist, JSON-LD valid, inline imports sahi`, () => {
    for (const s of pageScripts(page)) {
      if (s.kind === 'json') {
        assert.doesNotThrow(() => JSON.parse(s.code), `${page}: JSON-LD parse fail`);
        continue;
      }
      if (s.src) {
        assert.ok(!/^(https?:)?\/\//.test(s.src),
          `${page}: external script src '${s.src}' — offline/boot bharosa tootta hai`);
        assert.ok(existsSync(resolve(ROOT, s.src.replace(/^\.\//, ''))),
          `${page}: script src '${s.src}' exist nahi karta`);
      } else if (s.kind === 'module') {
        assert.deepEqual(importProblems(parseImports(s.code), ROOT, `${page} inline module`), []);
      } else {
        assert.deepEqual(parseImports(s.code).filter((i) => !i.dynamic), [],
          `${page}: classic script mein import nahi chalega`);
      }
    }
  });
}

test('import graph: har src/*.js ke imports exist + named export milein', () => {
  const problems = [];
  for (const f of readdirSync(join(ROOT, 'src')).filter((x) => x.endsWith('.js'))) {
    problems.push(...importProblems(
      parseImports(read(join('src', f))), join(ROOT, 'src'), `src/${f}`));
  }
  assert.deepEqual(problems, []);
});

test('parse: har src/*.js + sw.js + har inline script parse ho', () => {
  // node --check har file par spawn karna dheema hai; ek hi child
  // process mein vm se wahi parse jaanch (module ke liye
  // SourceTextModule, classic ke liye Script) — code chalta nahi,
  // sirf parse hota hai, bilkul node --check ki tarah.
  const jobs = [];
  for (const f of readdirSync(join(ROOT, 'src')).filter((x) => x.endsWith('.js'))) {
    jobs.push({ label: `src/${f}`, kind: 'module', file: join(ROOT, 'src', f) });
  }
  jobs.push({ label: 'sw.js', kind: 'classic', file: join(ROOT, 'sw.js') });
  for (const page of PAGES) {
    for (const s of pageScripts(page)) {
      if (s.kind === 'json' || s.src) continue;
      jobs.push({ label: `${page} inline ${s.kind}`, kind: s.kind, code: s.code });
    }
  }
  const child = `
    const vm = require('node:vm');
    const fs = require('node:fs');
    let input = '';
    process.stdin.on('data', (d) => { input += d; });
    process.stdin.on('end', () => {
      const failures = [];
      for (const job of JSON.parse(input)) {
        const code = job.code ?? fs.readFileSync(job.file, 'utf8');
        try {
          if (job.kind === 'module') new vm.SourceTextModule(code);
          else new vm.Script(code);
        } catch (err) {
          failures.push(job.label + ': ' + err.message);
        }
      }
      process.stdout.write(JSON.stringify(failures));
    });`;
  const out = execFileSync(
    process.execPath,
    ['--experimental-vm-modules', '-e', child],
    { input: JSON.stringify(jobs), stdio: ['pipe', 'pipe', 'pipe'] });
  assert.deepEqual(JSON.parse(out.toString()), []);
});

test('TDZ static: har src/*.js + sw.js saaf (self-init + top-level use-before-decl)', () => {
  const problems = [];
  const files = readdirSync(join(ROOT, 'src')).filter((x) => x.endsWith('.js'))
    .map((f) => join('src', f));
  files.push('sw.js');
  for (const f of files) {
    for (const v of findTDZ(read(f))) {
      problems.push(`${f}:${v.line} ${v.kind} '${v.name}'`);
    }
  }
  assert.deepEqual(problems, []);
});

for (const page of PAGES) {
  test(`${page}: inline scripts mein TDZ pattern nahi`, () => {
    const scripts = pageScripts(page);
    const problems = [];
    // Classic scripts ek hi global lexical scope share karte hain —
    // ek saath jod kar jaancho (script1 ka istemal, script2 ki decl).
    const classics = scripts.filter((s) => s.kind === 'classic' && !s.src)
      .map((s) => s.code).join('\n;\n');
    if (classics.trim()) {
      for (const v of findTDZ(classics)) {
        problems.push(`classic line~${v.line} ${v.kind} '${v.name}'`);
      }
    }
    for (const s of scripts.filter((x) => x.kind === 'module' && !x.src)) {
      for (const v of findTDZ(s.code)) {
        problems.push(`module line ${v.line} ${v.kind} '${v.name}'`);
      }
    }
    assert.deepEqual(problems, []);
  });
}

// Guard khud vacuous na ho: jaane-pehchane TDZ pakde, legal chhode.
test('TDZ guard synthetic: Wave 28 wala `const el = el(id)` pakda jaye', () => {
  const v = findTDZ('function f(id) {\n  const el = el(id);\n  return el;\n}');
  assert.equal(v.length, 1);
  assert.equal(v[0].kind, 'self-init');
  assert.equal(v[0].name, 'el');
});

test('TDZ guard synthetic: destructuring self-init + top-level use-before-decl', () => {
  assert.ok(findTDZ('const { el } = el("x");').some((v) => v.kind === 'self-init'));
  assert.ok(findTDZ('boot();\nconst boot = () => {};')
    .some((v) => v.kind === 'use-before-decl' && v.name === 'boot'));
  assert.ok(findTDZ('class A extends B {}\nclass B {}')
    .some((v) => v.kind === 'use-before-decl' && v.name === 'B'));
  assert.ok(findTDZ('const o = { v: o };').some((v) => v.kind === 'self-init'));
  assert.ok(findTDZ('const x = y + 1;\nconst y = 2;')
    .some((v) => v.kind === 'use-before-decl' && v.name === 'y'));
});

test('TDZ guard synthetic: legal pattern galti se na pakde', () => {
  const legal = [
    'const f = () => f;', // deferred self-reference
    'function g() { return later; }\nconst later = 1;\ng();',
    'const o = { el: 1 };\nconst el = o.el;', // key + property
    'const a = 1;\nconst b = a + 1;',
    'addEventListener("x", () => later);\nconst later = 1;',
    'const s = "const el = el(id)";', // string ke andar
    '// const el = el(id)\nconst el = 1;', // comment ke andar
    'const t = `value ${1 + 1}`;',
    'let count = 0;\ncount = count + 1;', // assignment, declaration nahi
    'const o = { get x() { return o; } };', // getter body deferred
    'for (const { key } of rows) { use(key); }', // for-of destructuring
    'for (const [k, v] of entries) { use(k, v); }',
  ];
  for (const code of legal) {
    assert.deepEqual(findTDZ(code), [], `legal code par false positive: ${code}`);
  }
});

// Boot sirf "throw nahi hua" nahi — asal mein chala bhi ho. index/
// verify ka boot id-guard ke peeche hai: id badal jaye to boot chup-
// chaap skip ho jayega aur page mara hua khulega; marker wahi pakadta
// hai. Script wala naya page aaye to yahan marker jodna padega.
const BOOT_MARKERS = {
  'index.html': (doc) => doc.getElementById('landing-title')?.textContent.length > 0,
  'verify.html': (doc) => (doc.getElementById('verify-list')?.children.length ?? 0) > 0
    && /Overall/.test(doc.getElementById('verify-summary')?.textContent ?? ''),
  'pilot-backup.html': (doc) => doc.getElementById('headline')?.textContent.length > 0,
  'print-qr.html': (doc) => doc.getElementById('status')?.textContent.length > 0,
  'pilot-time-tracker.html': (doc) => doc.getElementById('timer')?.textContent.length > 0
    || doc.getElementById('status')?.textContent.length > 0,
  'scorecard-tally.html': (doc) => (doc.getElementById('rows')?.children.length ?? 0) > 0
    || doc.getElementById('gate-line')?.textContent.length > 0,
  'pilot-day-checklist.html': (doc) => (doc.getElementById('print-btn')?.listeners.click?.length ?? 0) > 0,
  'pilot-phone-checklist.html': (doc) => (doc.getElementById('print-btn')?.listeners.click?.length ?? 0) > 0,
  'pilot-invite.html': (doc) => (doc.getElementById('print-btn')?.listeners.click?.length ?? 0) > 0,
  'pilot-score-sheet.html': (doc) => (doc.getElementById('print-btn')?.listeners.click?.length ?? 0) > 0,
  'poster.html': (doc) => (doc.getElementById('print-btn')?.listeners.click?.length ?? 0) > 0,
};

for (const page of PAGES) {
  test(`${page}: fake-DOM boot bina throw ke + boot asal mein chala`, async () => {
    const env = await bootPage(page);
    const scripts = pageScripts(page).filter((x) => x.kind !== 'json');
    if (scripts.length === 0) return; // static page, boot karne ko kuch nahi
    const marker = BOOT_MARKERS[page];
    assert.ok(marker, `${page}: script hai lekin BOOT_MARKERS mein marker nahi — jodo`);
    assert.ok(marker(env.doc),
      `${page}: boot chala hi nahi (marker khaali) — id-guard ne skip kiya ya init mara hua hai`);
  });
}
