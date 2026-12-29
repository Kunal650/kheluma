import { validateGame } from './schema.js';
import { sanitizeGame, gameFilename } from './transfer.js';
import { escapeHTML } from './signboard.js';
export const EXPORT_MAX_BYTES = 2 * 1024 * 1024;
export const EXPORT_MAX_RUNTIME_CHARS = 8 * 1024 * 1024;
export const EXPORT_LANGS = ['hi', 'en', 'hinglish'];
export function normalizeExportLang(lang) {
  return EXPORT_LANGS.includes(lang) ? lang : 'hi';
}
function nameLang(name, lang) {
  const dev = (String(name).match(/[\u0900-\u097F]/g) || []).length;
  const lat = (String(name).match(/[A-Za-z]/g) || []).length;
  if (dev > lat) return 'hi';
  if (lat > dev) return lang === 'en' ? 'en' : 'hi-Latn';
  return lang === 'hinglish' ? 'hi-Latn' : lang;
}
export const EXPORT_UI = {
  hi: {
    htmlLang: 'hi',
    titleBrand: 'खेलुमा | Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. ऑफ़लाइन खेलो, बिना खाता बनाए, एक ही फ़ाइल।',
    descriptorLine: 'Kheluma: make 2D games in your browser · ऑफ़लाइन खेलो, बिना खाता बनाए।',
    canvasAria: 'गेम की जगह',
    restart: '🔁 फिर से शुरू करो',
    sound: 'आवाज़',
    help: 'कीबोर्ड: ← → चलो, ↑ / Space कूदो। फ़ोन पर नीचे वाले बटन दबाओ।',
    footer: 'खेलुमा से बनाया गया — गेम बनाना हमेशा मुफ़्त, MIT ओपन सोर्स। बनाने का औज़ार है — खेलकर कमाई वाला नहीं।',
  },
  en: {
    htmlLang: 'en',
    titleBrand: 'Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. Playable offline, single file, no account.',
    descriptorLine: 'Kheluma: make 2D games in your browser · Play offline, no account needed.',
    canvasAria: 'Game canvas',
    restart: '🔁 Restart',
    sound: 'Sound',
    help: 'Keyboard: ← → move, ↑ / Space jump. On phone use the buttons below.',
    footer: 'Made with Kheluma — editor free forever, MIT open source. Maker tool — never play-and-earn.',
  },
  hinglish: {
    htmlLang: 'hi-Latn',
    titleBrand: 'Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. Offline khelo, bina khata banaye, ek hi file.',
    descriptorLine: 'Kheluma: make 2D games in your browser · Offline khelo, bina khata banaye.',
    canvasAria: 'Game ki jagah',
    restart: '🔁 Phir se shuru karo',
    sound: 'Awaaz',
    help: 'Keyboard: ← → chalo, ↑ / Space koodo. Phone par neeche wale button dabao.',
    footer: 'Kheluma se banaya gaya — game banana hamesha muft, MIT open source. Banane ka auzaar hai — khelkar kamai wala nahi.',
  },
};
export const EXPORT_REQUIRED_MODULES = [
  'signboard',
  'rules',
  'schema',
  'sim',
  'renderer',
  'input',
  'touch',
  'strings',
];
const MODULE_ORDER = [...EXPORT_REQUIRED_MODULES, 'sfx'];
function err(code, message) {
  return { code, path: '', message };
}
function byteLength(text) {
  return new TextEncoder().encode(text).length;
}
function normalizeModuleName(name) {
  return String(name).split('/').pop().replace(/\.m?js$/, '');
}
const IMPORT_FROM_RE = /^\s*import\s+(.+?)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/;
const IMPORT_SIDE_EFFECT_RE = /^\s*import\s+(['"])([^'"]+)\1\s*;?\s*$/;
const EXPORT_DECL_RE =
  /^(\s*)export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/;
const EXPORT_LIST_RE =
  /^\s*export\s*\{([^}]*)\}\s*(?:from\s+(['"])([^'"]+)\2)?\s*;?\s*$/;
function parseBindings(text) {
  const inner = text.trim().replace(/^\{/, '').replace(/\}$/, '');
  if (!inner.trim()) return [];
  return inner
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [first, second] = part.split(/\s+as\s+/).map((s) => s.trim());
      return { first, second: second || first };
    });
}
function transformModule(name, source) {
  const lines = source.split('\n');
  const out = [];
  const deps = [];
  const imports = []; // {dep,exported,local}
  const reExports = []; // {dep,exported,as}
  const exportMap = new Map(); // exported -> local|null
  const exportEntries = [];
  const unsupported = (what) => ({
    error: err(
      'EXPORT_UNSUPPORTED_SOURCE',
      `module "${name}": ${what} is not supported in single-file export`
    ),
  });
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (line.includes('import')) {
      if (/^\s*import\s*\{/.test(line) && !IMPORT_FROM_RE.test(line)) {
        const start = i;
        while (i < lines.length && !IMPORT_FROM_RE.test(lines[i])) i++;
        if (i >= lines.length) return unsupported('unterminated import');
        line = lines.slice(start, i + 1).join(' ');
      }
      const importFrom = line.match(IMPORT_FROM_RE);
      if (importFrom) {
        const [, bindings, , specifier] = importFrom;
        const dep = normalizeModuleName(specifier);
        deps.push(dep);
        const trimmed = bindings.trim();
        if (trimmed.startsWith('*')) return unsupported('namespace import');
        if (!trimmed.startsWith('{')) return unsupported('default import');
        const parsed = parseBindings(trimmed);
        for (const { first, second } of parsed) {
          imports.push({ dep, exported: first, local: second });
        }
        const pairs = parsed.map(({ first, second }) =>
          first === second ? first : `${first}: ${second}`
        );
        if (pairs.length) {
          out.push(`const { ${pairs.join(', ')} } = __kheluma_modules[${JSON.stringify(dep)}];`);
        }
        continue;
      }
      const sideEffect = line.match(IMPORT_SIDE_EFFECT_RE);
      if (sideEffect) {
        deps.push(normalizeModuleName(sideEffect[2]));
        continue;
      }
      if (/^\s*import[\s({]/.test(line)) return unsupported('import form');
    }
    if (!line.includes('export')) {
      out.push(line);
      continue;
    }
    if (/^\s*export\s+default\b/.test(line)) return unsupported('default export');
    const exportList = line.match(EXPORT_LIST_RE);
    if (exportList) {
      const [, list, , specifier] = exportList;
      if (specifier) {
        const dep = normalizeModuleName(specifier);
        deps.push(dep);
        for (const { first, second } of parseBindings(`{${list}}`)) {
          reExports.push({ dep, exported: first, as: second });
          exportMap.set(second, null);
          exportEntries.push(
            `${second}: __kheluma_modules[${JSON.stringify(dep)}].${first}`
          );
        }
      } else {
        for (const { first, second } of parseBindings(`{${list}}`)) {
          exportMap.set(second, first);
          exportEntries.push(first === second ? first : `${second}: ${first}`);
        }
      }
      continue;
    }
    const exportDecl = line.match(EXPORT_DECL_RE);
    if (exportDecl) {
      exportMap.set(exportDecl[3], exportDecl[3]);
      exportEntries.push(exportDecl[3]);
      out.push(line.replace(/^(\s*)export\s+/, '$1'));
      continue;
    }
    if (/^\s*export[\s{]/.test(line)) return unsupported('export form');
    out.push(line);
  }
  const body = out.join('\n');
  if (/\bimport\s*\(/.test(body)) return unsupported('dynamic import()');
  let depth = 0;
  for (const line of body.split('\n')) {
    if (depth === 0 && line.includes('await') &&
        /(^|[=(:,]\s*)await\s/.test(line.trim())) {
      return unsupported('top-level await');
    }
    for (let p = 0; p < line.length;) {
      const open = line.indexOf('{', p);
      const close = line.indexOf('}', p);
      if (open === -1 && close === -1) break;
      if (close === -1 || (open !== -1 && open < close)) {
        depth++; p = open + 1;
      } else {
        depth = Math.max(0, depth - 1); p = close + 1;
      }
    }
  }
  return { code: body, deps, imports, reExports, exportMap, exportEntries };
}
function orderModules(transformed) {
  const rank = (name) => {
    const idx = MODULE_ORDER.indexOf(name);
    return idx >= 0 ? idx : MODULE_ORDER.length;
  };
  const names = [...transformed.keys()].sort(
    (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)
  );
  const ordered = [];
  const state = new Map(); // name -> visiting|done
  let cycle = false;
  const visit = (name) => {
    if (state.get(name) === 'done') return;
    if (state.get(name) === 'visiting') {
      cycle = true;
      return;
    }
    state.set(name, 'visiting');
    for (const dep of transformed.get(name).deps) {
      if (transformed.has(dep)) visit(dep);
    }
    state.set(name, 'done');
    ordered.push(name);
  };
  for (const name of names) visit(name);
  return cycle ? null : ordered;
}
const EXTERNAL_PATTERNS = [
  { re: /@import\b/i, what: '@import' },
  { re: /url\(\s*['"]?\s*(?:https?:)?\/\//i, what: 'url(//...)' },
  { re: /url\(\s*['"]?\s*(?:javascript|vbscript):/i, what: 'url(javascript:...)' },
  { re: /\b(?:src|href)\s*=\s*['"]\s*(?:https?:)?\/\//i, what: 'src/href to external URL' },
  { re: /\bfetch\s*\(/, what: 'fetch()' },
  { re: /\bXMLHttpRequest\b/, what: 'XMLHttpRequest' },
  { re: /\bWebSocket\s*\(/, what: 'WebSocket' },
  { re: /\bimportScripts\s*\(/, what: 'importScripts()' },
  { re: /\bsendBeacon\s*\(/, what: 'sendBeacon()' },
  { re: /\beval\s*\(/, what: 'eval()' },
  { re: /\bFunction\s*\(/, what: 'Function()' },
  { re: /\bdocument\.write(?:ln)?\s*\(/, what: 'document.write()' },
  { re: /\bnew\s+Image\s*\(/, what: 'new Image() (external load)' },
  { re: /\bnew\s+Audio\s*\(/, what: 'new Audio() (external load)' },
  { re: /\bwindow\.open\s*\(/, what: 'window.open()' },
  { re: /\blocation\.(?:assign|replace)\s*\(/, what: 'location navigation' },
  { re: /createElement\s*\(\s*['"](?:script|img|iframe|link|audio|video|source|embed|object)['"]/i, what: 'createElement(external-load tag)' },
  { re: /image-set\s*\(/i, what: 'image-set()' },
  { re: /(?<![-\w])action\s*=\s*['"]?\s*(?:https?:)?\/\//i, what: 'form action to external URL' },
  { re: /http-equiv\s*=\s*['"]?\s*refresh/i, what: 'meta refresh' },
];
function scanExternal(text, where, findings) {
  for (const { re, what } of EXTERNAL_PATTERNS) {
    if (re.test(text)) findings.push(`${where}: ${what}`);
  }
}
// Wave 59: CSS scan alag hai
function cssEscapeAt(src, i, inString) {
  // src[i]='\\' -> {value,next}|null
  const c = src[i + 1];
  if (c === undefined) return { value: '\uFFFD', next: i + 1 };
  if (c === '\n' || c === '\r' || c === '\f') {
    if (!inString) return null;
    return { value: '', next: i + 2 + (c === '\r' && src[i + 2] === '\n' ? 1 : 0) };
  }
  if (/[0-9a-fA-F]/.test(c)) {
    let j = i + 1;
    while (j < src.length && j < i + 7 && /[0-9a-fA-F]/.test(src[j])) j++;
    let next = j;
    if (src[next] === '\r' && src[next + 1] === '\n') next += 2;
    else if (/[ \t\n\r\f]/.test(src[next] || '')) next++;
    const cp = parseInt(src.slice(i + 1, j), 16);
    const bad = cp === 0 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF);
    return { value: bad ? '\uFFFD' : String.fromCodePoint(cp), next };
  }
  const ch = String.fromCodePoint(src.codePointAt(i + 1));
  return { value: ch, next: i + 1 + ch.length };
}
function cssIdentStart(src, i) {
  const c = src[i];
  if (c === '\\') return cssEscapeAt(src, i, false) !== null;
  return c !== undefined && (/[A-Za-z_\u0080-\uFFFF]/.test(c) ||
    (c === '-' && /[A-Za-z_\u0080-\uFFFF-]/.test(src[i + 1] || '') ||
      (c === '-' && src[i + 1] === '\\' &&
        cssEscapeAt(src, i + 1, false) !== null)));
}
function readCssIdent(src, i) {
  let value = '';
  let j = i;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') {
      const esc = cssEscapeAt(src, j, false);
      if (!esc) break;
      value += esc.value; j = esc.next;
    } else if (/[-\w\u0080-\uFFFF]/.test(c)) {
      value += c; j++;
    } else break;
  }
  return { value, next: j };
}
function readCssString(src, i) {
  const quote = src[i];
  let value = '';
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === quote) return { value, next: j + 1 };
    if (c === '\n' || c === '\r' || c === '\f') return { value, next: j };
    if (c === '\\') {
      const esc = cssEscapeAt(src, j, true);
      value += esc.value; j = esc.next;
    } else { value += c; j++; }
  }
  return { value, next: j };
}
function skipCssSpaceComments(src, i) {
  let j = i;
  for (;;) {
    while (j < src.length && /[ \t\n\r\f]/.test(src[j])) j++;
    if (src[j] === '/' && src[j + 1] === '*') {
      const end = src.indexOf('*/', j + 2);
      j = end === -1 ? src.length : end + 2;
      continue;
    }
    return j;
  }
}
function cssUrlFinding(value) {
  // URL-parser normalize (tab/newline hate)
  const v = value.replace(/[\t\n\r]/g, '')
    .replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '');
  if (/^[\\/]{2}/.test(v)) return 'url(//...)';
  const scheme = v.match(/^([A-Za-z][A-Za-z0-9+.-]*):/)?.[1].toLowerCase();
  if (!scheme || scheme === 'data' || scheme === 'blob') return null;
  if (scheme === 'http' || scheme === 'https') return 'url(//...)';
  return `url(${scheme}:...)`;
}
function scanCssFunctionStrings(src, i, name, findings) {
  // image()/src() string se bhi load
  let depth = 1;
  let j = i;
  while (j < src.length && depth) {
    const c = src[j];
    if (c === '/' && src[j + 1] === '*') {
      j = skipCssSpaceComments(src, j);
    } else if (c === '"' || c === "'") {
      const s = readCssString(src, j);
      if (cssUrlFinding(s.value)) findings.push(`css: ${name}()`);
      j = s.next;
    } else {
      if (c === '(') depth++;
      else if (c === ')') depth--;
      j++;
    }
  }
}
function scanExternalCss(css, findings) {
  const src = String(css);
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      i = skipCssSpaceComments(src, i);
      continue;
    }
    if (c === '"' || c === "'") {
      i = readCssString(src, i).next;
      continue;
    }
    if (c === '@' && cssIdentStart(src, i + 1)) {
      const id = readCssIdent(src, i + 1);
      if (id.value.toLowerCase() === 'import') findings.push('css: @import');
      i = id.next;
      continue;
    }
    if (cssIdentStart(src, i) && !/[-\w.#]/.test(src[i - 1] || '')) {
      const id = readCssIdent(src, i);
      const name = id.value.toLowerCase();
      if (src[id.next] !== '(') { i = id.next; continue; }
      if (name === 'image-set' || name === '-webkit-image-set') {
        findings.push('css: image-set()');
        i = id.next + 1;
        continue;
      }
      if (name === 'cross-fade' || name === '-webkit-cross-fade' ||
          name === 'image' || name === 'src') {
        scanCssFunctionStrings(src, id.next + 1, name, findings);
        i = id.next + 1;
        continue;
      }
      if (name !== 'url') { i = id.next; continue; }
      // url( mein comment = bad-url
      let j = skipCssSpaceComments(src, id.next + 1);
      let value = '';
      if (src[j] === '"' || src[j] === "'") {
        const s = readCssString(src, j);
        value = s.value; j = s.next;
      } else {
        while (j < src.length && !/[ \t\n\r\f()"' ]/.test(src[j])) {
          if (src[j] === '\\') {
            const esc = cssEscapeAt(src, j, true);
            value += esc.value; j = esc.next;
          } else { value += src[j]; j++; }
        }
      }
      const finding = cssUrlFinding(value);
      if (finding) findings.push(`css: ${finding}`);
      i = j;
      continue;
    }
    i++;
  }
}
function escapeJsonForScript(json) {
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
function escapeInlineJs(source) {
  return source.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
}
function escapeInlineCss(source) {
  return source.replace(/<\/style/gi, '<\\/style').replace(/<!--/g, '<\\!--');
}
const REGEX_AFTER_KEYWORD = new Set([
  'return', 'typeof', 'case', 'delete', 'void', 'in', 'instanceof',
  'new', 'do', 'else', 'yield', 'await', 'throw',
]);
const RESTRICTED_KEYWORD = new Set(['return', 'throw', 'break', 'continue', 'yield']);
const NEWLINE_AFTER_KEYWORD = new Set([
  'const', 'let', 'var', 'function', 'class', 'extends', 'import',
  'export', 'default', 'if', 'for', 'while', 'switch', 'catch',
  'with', 'static', 'get', 'set', 'of',
]);
const WORD_CHAR_RE = /[A-Za-z0-9_$]/;
const NUMBER_RE =
  /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?(?:[eE][+-]?[0-9_]+)?|\.[0-9_]+(?:[eE][+-]?[0-9_]+)?)n?/y;
const PUNCT3 = ['...', '===', '!==', '**=', '<<=', '>>=', '&&=', '||=', '??=', '>>>'];
const PUNCT2 = [
  '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '**', '<<', '>>', '&=', '|=', '^=',
];
function scanJsString(src, i) {
  const quote = src[i];
  let j = i + 1;
  while (j < src.length) {
    if (src[j] === '\\') { j += 2; continue; }
    if (src[j] === quote) return j + 1;
    if (src[j] === '\n') return j;
    j++;
  }
  return j;
}
function scanJsTemplate(src, i) {
  let j = i + 1;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === '`') return j + 1;
    if (ch === '$' && src[j + 1] === '{') { j = scanJsTemplateExpr(src, j + 2); continue; }
    j++;
  }
  return j;
}
function scanJsTemplateExpr(src, i) {
  let j = i;
  let depth = 1;
  let prevKind = 'start';
  let word = '';
  let lastCh = '';
  const flushWord = () => {
    if (word) prevKind = REGEX_AFTER_KEYWORD.has(word) ? 'keyword' : 'operand';
    word = '';
  };
  while (j < src.length) {
    const ch = src[j];
    if (/[A-Za-z0-9_$]/.test(ch)) { word += ch; lastCh = ch; j++; continue; }
    flushWord();
    if (ch === "'" || ch === '"') { j = scanJsString(src, j); prevKind = 'operand'; lastCh = ch; continue; }
    if (ch === '`') { j = scanJsTemplate(src, j); prevKind = 'operand'; lastCh = ch; continue; }
    if (ch === '/' && src[j + 1] === '/') {
      while (j < src.length && src[j] !== '\n') j++;
      continue;
    }
    if (ch === '/' && src[j + 1] === '*') {
      const end = src.indexOf('*/', j + 2);
      j = end === -1 ? src.length : end + 2;
      continue;
    }
    if (ch === '/' && (prevKind === 'start' || prevKind === 'operator' || prevKind === 'keyword')) {
      let k = j + 1;
      let inClass = false;
      while (k < src.length) {
        if (src[k] === '\\') { k += 2; continue; }
        if (src[k] === '\n') break;
        if (src[k] === '[') inClass = true;
        else if (src[k] === ']') inClass = false;
        else if (src[k] === '/' && !inClass) { k++; break; }
        k++;
      }
      while (k < src.length && /[a-z]/i.test(src[k])) k++;
      j = k;
      prevKind = 'operand';
      lastCh = '/';
      continue;
    }
    if (ch === '{') { depth++; prevKind = 'operator'; }
    else if (ch === '}') {
      depth--;
      if (depth === 0) return j + 1;
      prevKind = 'operand';
    } else if (!/\s/.test(ch)) {
      const postfix = (ch === '+' && lastCh === '+') || (ch === '-' && lastCh === '-');
      prevKind = postfix || ch === ')' || ch === ']' ? 'operand' : 'operator';
    }
    if (!/\s/.test(ch)) lastCh = ch;
    j++;
  }
  return j;
}
function minifySpaceIfNeeded(prev, tok) {
  const pLast = prev.text[prev.text.length - 1];
  const tFirst = tok.text[0];
  if (WORD_CHAR_RE.test(pLast) && WORD_CHAR_RE.test(tFirst)) return ' ';
  if (pLast === '+' && tFirst === '+') return ' ';
  if (pLast === '-' && tFirst === '-') return ' ';
  if (pLast === '/' && (tFirst === '/' || tFirst === '*')) return ' ';
  if (pLast === '<' && (tFirst === '!' || tFirst === '/')) return ' ';
  if (prev.text === '--' && tFirst === '>') return ' ';
  if (prev.kind === 'number' && tFirst === '.' && !/[.eExXbBoO]/.test(prev.text)) return ' ';
  if (pLast === '.' && tok.kind === 'number') return ' ';
  if (prev.kind === 'word' && tok.kind === 'number' && tFirst === '.') return ' ';
  return '';
}
function minifySeparator(prev, tok) {
  if (!tok.newlineBefore) return minifySpaceIfNeeded(prev, tok);
  if (prev.kind === 'word' && RESTRICTED_KEYWORD.has(prev.text) &&
      tok.text !== ';' && tok.text !== '}') {
    return '\n';
  }
  if (tok.text === '++' || tok.text === '--') return '\n';
  if (prev.kind === 'punct' && ![')', ']', '}', '++', '--'].includes(prev.text)) {
    return minifySpaceIfNeeded(prev, tok);
  }
  if (prev.kind === 'word' &&
      (REGEX_AFTER_KEYWORD.has(prev.text) || NEWLINE_AFTER_KEYWORD.has(prev.text))) {
    return minifySpaceIfNeeded(prev, tok);
  }
  if ([';', ')', ']', '}', ',', '.', '?.'].includes(tok.text)) {
    return minifySpaceIfNeeded(prev, tok);
  }
  if (tok.kind === 'punct' &&
      ['*', '%', '<', '>', '=', '&', '|', '^', '?'].includes(tok.text[0])) {
    return minifySpaceIfNeeded(prev, tok);
  }
  if (['===', '!==', '==', '!=', '<=', '>=', '&&', '||', '??', '**',
       '<<', '>>', 'instanceof', 'in'].includes(tok.text)) {
    return minifySpaceIfNeeded(prev, tok);
  }
  return '\n';
}
function tokenizeJsUncached(source) {
  const src = String(source);
  const tokens = [];
  const braceStack = [];
  let pendingNewline = false;
  let prev = null;
  let i = 0;
  const push = (text, kind, extra) => {
    const tok = { text, kind, index: i, end: i + text.length,
      newlineBefore: pendingNewline, ...extra };
    tokens.push(tok);
    prev = tok;
    pendingNewline = false;
    return tok;
  };
  const regexAllowed = () => {
    if (!prev) return true;
    if (prev.kind === 'word') return REGEX_AFTER_KEYWORD.has(prev.text);
    if (prev.kind === 'punct') {
      if (prev.text === '}') return prev.closesBlock === true;
      return ![')', ']', '++', '--'].includes(prev.text);
    }
    return false;
  };
  const braceIsObject = () => {
    if (!prev) return false;
    if (prev.kind === 'word') return REGEX_AFTER_KEYWORD.has(prev.text);
    if (prev.kind !== 'punct') return false;
    return ![')', ';', '{', '}', '=>'].includes(prev.text);
  };
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n' ||
        c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff') {
      if (c === '\n' || c === '\r') pendingNewline = true;
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? src.length : end + 2;
      if (src.slice(i, stop).includes('\n')) pendingNewline = true;
      i = stop;
      continue;
    }
    if (c === "'" || c === '"') {
      const j = scanJsString(src, i);
      push(src.slice(i, j), 'string');
      i = j;
      continue;
    }
    if (c === '`') {
      const j = scanJsTemplate(src, i);
      push(src.slice(i, j), 'template');
      i = j;
      continue;
    }
    if (c === '/' && regexAllowed()) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < src.length) {
        const ch = src[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === '\n') break;
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) { j++; closed = true; break; }
        j++;
      }
      if (closed) {
        while (j < src.length && /[a-z]/i.test(src[j])) j++; // flags
        push(src.slice(i, j), 'regex');
        i = j;
        continue;
      }
    }
    const code = c.charCodeAt(0);
    if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122) ||
        c === '_' || c === '$' || code >= 128) {
      let j = i + 1;
      while (j < src.length) {
        const cj = src.charCodeAt(j);
        if (!((cj >= 65 && cj <= 90) || (cj >= 97 && cj <= 122) ||
              (cj >= 48 && cj <= 57) || src[j] === '_' || src[j] === '$' ||
              cj >= 128)) break;
        j++;
      }
      push(src.slice(i, j), 'word');
      i = j;
      continue;
    }
    if ((code >= 48 && code <= 57) ||
        (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      NUMBER_RE.lastIndex = i;
      const text = NUMBER_RE.exec(src)[0];
      push(text, 'number');
      i += text.length;
      continue;
    }
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    let text = c;
    if (PUNCT3.includes(three)) text = three;
    else if (PUNCT2.includes(two) &&
             !(two === '?.' && /[0-9]/.test(src[i + 2] || ''))) text = two;
    if (text === '{') braceStack.push(braceIsObject() ? 'object' : 'block');
    const closesBlock = text === '}' ? braceStack.pop() === 'block' : undefined;
    push(text, 'punct', closesBlock === undefined ? undefined : { closesBlock });
    i += text.length;
  }
  return tokens;
}
const tokenCache = new Map();
let tokenCacheChars = 0;
function tokenizeJs(source) {
  const src = String(source);
  let tokens = tokenCache.get(src);
  if (tokens) return tokens;
  tokens = tokenizeJsUncached(src);
  if (tokenCacheChars + src.length > 2 * 1024 * 1024) {
    tokenCache.clear();
    tokenCacheChars = 0;
  }
  tokenCache.set(src, tokens);
  tokenCacheChars += src.length;
  return tokens;
}
function shortenNumber(text, nextText) {
  if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(text)) return text;
  const value = Number(text);
  const candidates = [text];
  const [intPart, fracRaw = ''] = text.split('.');
  const frac = fracRaw.replace(/0+$/, '');
  if (frac) candidates.push(`${intPart === '0' ? '' : intPart}.${frac}`);
  else candidates.push(intPart);
  if (!frac && intPart.length > 1) {
    const trimmed = intPart.replace(/0+$/, '');
    const zeros = intPart.length - trimmed.length;
    if (zeros) candidates.push(`${trimmed}e${zeros}`);
    if (trimmed.length > 1) {
      candidates.push(
        `${trimmed[0]}.${trimmed.slice(1)}e${intPart.length - 1}`);
    }
  }
  if (intPart === '0' && frac) {
    const leadZeros = frac.match(/^0*/)[0].length;
    const digits = frac.slice(leadZeros);
    if (digits) candidates.push(`${digits}e-${leadZeros + digits.length}`);
  }
  let best = text;
  for (const cand of candidates) {
    if (nextText === '.' && !/[.e]/.test(cand)) continue;
    if (cand.length < best.length && Number(cand) === value) best = cand;
  }
  return best;
}
function shortenBool(tokens, k) {
  const text = tokens[k].text;
  if (text !== 'true' && text !== 'false') return text;
  const prev = tokens[k - 1]?.text;
  const next = tokens[k + 1]?.text;
  if (prev === '.' || prev === '?.' || prev === '#' ||
      prev === 'as' || next === 'as') return text;
  if ((next === ':' || next === '(') &&
      ['{', ',', ';', '}', 'get', 'set', 'static', 'async'].includes(prev)) {
    return text;
  }
  return text === 'true' ? '!0' : '!1';
}
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=',
  '&&=', '||=', '??=', '<<=', '>>=', '>>>=', '&=', '|=', '^=']);
function declaratorNames(tokens, k) {
  const names = [];
  let depth = 0;
  let expectName = true;
  let sawEq = false;
  for (let i = k + 1; i < tokens.length; i++) {
    const t = tokens[i];
    if (depth === 0) {
      if (expectName) {
        if (t.kind === 'word') {
          names.push({ name: t.text, index: i });
          expectName = false;
          continue;
        }
        if (t.text === '{' || t.text === '[') {
          const close = t.text === '{' ? '}' : ']';
          let d = 0;
          let j = i;
          for (; j < tokens.length; j++) {
            if (tokens[j].text === t.text) d++;
            else if (tokens[j].text === close && --d === 0) break;
            const w = tokens[j];
            if (w.kind === 'word' && tokens[j + 1]?.text !== ':' &&
                tokens[j - 1]?.text !== '.') {
              names.push({ name: w.text, index: j });
            }
          }
          if (j >= tokens.length) return [];
          i = j;
          expectName = false;
          continue;
        }
        return [];
      }
      if (t.text === ',') { expectName = true; sawEq = false; continue; }
      if (t.text === ';' || t.text === ')' || t.text === '}') break;
      if (!sawEq && (t.text === 'of' || t.text === 'in')) break;
      if (t.text === '=') sawEq = true;
    }
    if (['(', '{', '['].includes(t.text)) depth++;
    else if ([')', '}', ']'].includes(t.text)) {
      if (--depth < 0) break;
    }
  }
  return names;
}
function assignmentSites(tokens, declIndexes) {
  const sites = [];
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.kind !== 'word' || declIndexes.has(k)) continue;
    const prev = tokens[k - 1]?.text;
    const next = tokens[k + 1]?.text;
    if (prev === '.' || prev === '?.' || prev === '#') continue;
    if (ASSIGN_OPS.has(next) || next === '++' || next === '--' ||
        prev === '++' || prev === '--') sites.push({ name: t.text, index: k });
    else if (prev === '(' && (next === 'of' || next === 'in')) {
      sites.push({ name: t.text, index: k });
    }
  }
  for (let k = 1; k < tokens.length; k++) {
    if (tokens[k].text !== '=' ||
        !['}', ']'].includes(tokens[k - 1].text)) continue;
    const close = tokens[k - 1].text;
    const open = close === '}' ? '{' : '[';
    let depth = 0;
    let start = -1;
    for (let j = k - 1; j >= 0; j--) {
      if (tokens[j].text === close) depth++;
      else if (tokens[j].text === open && --depth === 0) { start = j; break; }
    }
    if (start === -1) continue;
    if (['const', 'let', 'var'].includes(tokens[start - 1]?.text)) continue;
    for (let j = start; j < k - 1; j++) {
      const t = tokens[j];
      if (t.kind === 'word' && !declIndexes.has(j) &&
          tokens[j + 1]?.text !== ':' && tokens[j - 1]?.text !== '.') {
        sites.push({ name: t.text, index: j });
      }
    }
  }
  return sites;
}
function constToLet(tokens) {
  const declIndexes = new Set();
  const constDecls = [];
  for (let k = 0; k < tokens.length; k++) {
    if (!['const', 'let', 'var'].includes(tokens[k].text) ||
        tokens[k].kind !== 'word') continue;
    const prev = tokens[k - 1]?.text;
    const next = tokens[k + 1]?.text;
    if (prev === '.' || prev === '?.' || prev === '#') continue;
    if ((next === ':' || next === '(') &&
        ['{', ',', ';', '}', 'get', 'set', 'static', 'async'].includes(prev)) {
      continue;
    }
    const names = declaratorNames(tokens, k);
    for (const n of names) declIndexes.add(n.index);
    if (tokens[k].text === 'const' && prev !== 'export' && names.length) {
      constDecls.push({ index: k, names: names.map((n) => n.name) });
    }
  }
  const sites = assignmentSites(tokens, declIndexes);
  const spans = [];
  const stack = [];
  for (let k = 0; k < tokens.length; k++) {
    if (tokens[k].text === '{') stack.push(k);
    else if (tokens[k].text === '}' && stack.length) {
      spans.push([stack.pop(), k]);
    }
  }
  const convertible = new Set();
  for (const decl of constDecls) {
    let region = [0, tokens.length];
    for (const span of spans) {
      if (span[0] < decl.index && decl.index < span[1] &&
          span[1] - span[0] < region[1] - region[0]) region = span;
    }
    const blocked = sites.some((site) =>
      decl.names.includes(site.name) &&
      site.index > region[0] && site.index < region[1]);
    if (!blocked) convertible.add(decl.index);
  }
  return convertible;
}
function shortenWord(tokens, k, letConsts) {
  const text = tokens[k].text;
  if (text === 'true' || text === 'false') return shortenBool(tokens, k);
  if (text === 'const') return letConsts.has(k) ? 'let' : text;
  if (text !== 'undefined') return text;
  const prev = tokens[k - 1]?.text;
  const next = tokens[k + 1]?.text;
  if (['.', '?.', '#', 'as', 'const', 'let', 'var', 'function', 'class']
    .includes(prev) || next === 'as') return text;
  if ([':', '(', '[', '.', '?.', '++', '--'].includes(next) ||
      ASSIGN_OPS.has(next)) return text;
  if (tokens[k + 1]?.kind === 'template') return text;
  if (['{', ','].includes(prev) && ['}', ','].includes(next)) return text;
  return 'void 0';
}
// Wave 59: lagatar same-kind decl merge (let a=1,b=2; var/
// const->let bhi). Sirf pakka statement-start (prev start/;/{/}/:,
// if/for-body kabhi nahi) + dusra usi depth par turant baad.
const DECL_CONTINUATION = new Set(['.', '?.', '(', '[', '+', '-', '*',
  '/', '%', '**', '<', '>', '<=', '>=', '==', '!=', '===', '!==', '&',
  '|', '^', '&&', '||', '??', '<<', '>>', '>>>', '=', '+=', '-=', '*=',
  '/=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '&&=',
  '||=', '??=', '?', ':', ',', '=>', 'instanceof', 'in']);
function mergeDecls(tokens, letConsts) {
  const mergeAt = new Set();
  const dropSemi = new Set();
  const kindOf = (k) => {
    const t = tokens[k];
    if (!t || t.kind !== 'word') return null;
    if (t.text === 'let' || t.text === 'var') return t.text;
    if (t.text === 'const' && letConsts.has(k)) return 'let';
    return null;
  };
  const declaratorNext = (k) => {
    const n = tokens[k + 1];
    return !!n && (n.kind === 'word' || n.text === '{' || n.text === '[');
  };
  for (let k = 0; k < tokens.length; k++) {
    const kind = kindOf(k);
    if (!kind || !declaratorNext(k)) continue;
    const prevText = tokens[k - 1]?.text;
    if (prevText !== undefined &&
        ![';', '{', '}', ':'].includes(prevText)) continue;
    let brace = 0; let paren = 0; let bracket = 0;
    let endSemi = -1; let nextAt = -1;
    for (let m = k + 1; m < tokens.length; m++) {
      const t = tokens[m];
      if (!brace && !paren && !bracket) {
        if (t.text === ';') { endSemi = m; nextAt = m + 1; break; }
        if (t.text === '}' || t.text === ')' || t.text === ']') break;
        if (t.newlineBefore && m > k + 1) {
          const p = tokens[m - 1];
          const prevOperand = ['string', 'template', 'regex', 'number']
              .includes(p.kind) ||
            (p.kind === 'word' && !REGEX_AFTER_KEYWORD.has(p.text) &&
              !NEWLINE_AFTER_KEYWORD.has(p.text) &&
              p.text !== 'else' && p.text !== 'do') ||
            (p.kind === 'punct' &&
              [')', ']', '}', '++', '--'].includes(p.text));
          // ++/-- ke baad newline = ASI; template tag = continuation
          const continuation = t.kind === 'template' ||
            DECL_CONTINUATION.has(t.text);
          if (prevOperand && !continuation) { nextAt = m; break; }
        }
      }
      if (t.kind === 'punct') {
        const d = DEPTH_DELTA[t.text];
        if (d) { brace += d[0]; paren += d[1]; bracket += d[2]; }
      }
    }
    if (nextAt === -1 || kindOf(nextAt) !== kind ||
        !declaratorNext(nextAt)) continue;
    mergeAt.add(nextAt);
    if (endSemi !== -1) dropSemi.add(endSemi);
  }
  return { mergeAt, dropSemi };
}
function minifyJs(source) {
  const tokens = tokenizeJs(source);
  const letConsts = constToLet(tokens);
  const { mergeAt, dropSemi } = mergeDecls(tokens, letConsts);
  let out = '';
  let prev = null;
  let dropNewline = false;
  for (let k = 0; k < tokens.length; k++) {
    if (dropSemi.has(k)) continue;
    if (mergeAt.has(k)) {
      out += ',';
      prev = { text: ',', kind: 'punct', newlineBefore: false };
      dropNewline = false;
      continue;
    }
    if (tokens[k].text === ';' && tokens[k + 1]?.text === '}') continue;
    if (tokens[k].text === ',' &&
        ['}', ']', ')'].includes(tokens[k + 1]?.text) &&
        !['{', '[', '(', ','].includes(tokens[k - 1]?.text)) continue;
    if (tokens[k].text === '(' && tokens[k + 1]?.kind === 'word' &&
        tokens[k + 2]?.text === ')' && tokens[k + 3]?.text === '=>') {
      dropNewline = true;
      continue;
    }
    if (tokens[k].text === ')' && tokens[k - 1]?.kind === 'word' &&
        tokens[k - 2]?.text === '(' && tokens[k + 1]?.text === '=>') continue;
    const text = tokens[k].kind === 'number'
      ? shortenNumber(tokens[k].text, tokens[k + 1]?.text)
      : tokens[k].kind === 'word' ? shortenWord(tokens, k, letConsts)
        : tokens[k].text;
    const tok = text === tokens[k].text && !dropNewline
      ? tokens[k]
      : { ...tokens[k], text, newlineBefore: dropNewline
          ? false : tokens[k].newlineBefore };
    dropNewline = false;
    if (prev) out += minifySeparator(prev, tok);
    out += text;
    prev = tok;
  }
  return out;
}
const DEAD_CSS_NAMES = new Set(('board-explainer cb-safe feedback ' +
  'group help-details landing loading-skeleton on onboarding palette ' +
  'pilot playing primary rules save-status skip-link templates ' +
  'text-card theme-swatch toolbar tour-highlight tutorial win-share'
).split(' '));
const DEAD_CSS_ELEMENTS = new Set(
  'a fieldset h2 img input label li select summary svg video'.split(' '));
function deadCssName(name) {
  return DEAD_CSS_NAMES.has(name) || /-banner$/.test(name) ||
    /^(?:share|skeleton|template|tutorial|verify|first-visit|feedback|landing|onboarding|rule|rules)-/
      .test(name);
}
function cssCommentSep(a, b) {
  if (!a || !b) return '';
  const name = (c) => /[-\w]/.test(c) || c >= '\u0080';
  if (name(a) && (name(b) || b === '(')) return ' ';
  if ('@#.'.includes(a) && name(b)) return ' ';
  if (/\d/.test(a) && '.%'.includes(b)) return ' ';
  if (a === '.' && /\d/.test(b)) return ' ';
  if ('+-'.includes(a) && /[\d.]/.test(b)) return ' ';
  if ((a === '/' && b === '*') || (a === '<' && b === '!')) return ' ';
  return '';
}
function deadCssSelector(sel) {
  let bare = '';
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === '\\') { bare += sel.slice(i, i + 2); i++; continue; }
    if (c !== '[' && c !== '(') { bare += c; continue; }
    const close = c === '[' ? ']' : ')';
    let depth = 1; const start = i; i++;
    while (i < sel.length && depth) {
      const d = sel[i];
      if (d === '"' || d === "'") { i = scanJsString(sel, i); continue; }
      if (d === '\\') { i += 2; continue; }
      if (d === c) depth++;
      else if (d === close) depth--;
      i++;
    }
    if (depth) return false;
    if (c === '[') {
      const attr = sel.slice(start + 1, i - 1).match(
        /^\s*(class|id)\s*(~=|=)\s*(?:"([^"]*)"|'([^']*)'|([-\w]+))\s*([is])?\s*$/i);
      if (attr && attr[6]?.toLowerCase() !== 'i' &&
          (attr[3] ?? attr[4] ?? attr[5]).split(/\s+/)
            .some((n) => deadCssName(n))) return true;
    }
    bare += ' '; i--;
  }
  if (/[\\("']/.test(bare)) return false; // escape: rakho
  for (const m of bare.matchAll(/[.#](-?[_A-Za-z][\w-]*)/g)) {
    if (deadCssName(m[1])) return true;
  }
  for (const compound of bare.split(/[\s>+~]+/)) {
    const el = compound.match(/^([A-Za-z][\w-]*)/);
    if (el && DEAD_CSS_ELEMENTS.has(el[1].toLowerCase())) return true;
  }
  return false;
}
function splitCssSelectors(prelude) {
  const parts = [];
  let start = 0; let paren = 0; let bracket = 0;
  for (let i = 0; i < prelude.length; i++) {
    const c = prelude[i];
    if (c === '\\') { i++; continue; }
    if (c === '"' || c === "'") { i = scanJsString(prelude, i) - 1; continue; }
    if (c === '(') paren++;
    else if (c === ')') paren--;
    else if (c === '[') bracket++;
    else if (c === ']') bracket--;
    else if (c === ',' && !paren && !bracket) {
      parts.push(prelude.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (paren || bracket) return null;
  parts.push(prelude.slice(start).trim());
  return parts.every(Boolean) ? parts : null;
}
function pruneCssRules(src, kfRefs) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    let j = i; let paren = 0; let bracket = 0; let term = '';
    while (j < src.length) {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '"' || c === "'") { j = scanJsString(src, j); continue; }
      if (c === '(') paren++;
      else if (c === ')') paren--;
      else if (c === '[') bracket++;
      else if (c === ']') bracket--;
      else if (!paren && !bracket && (c === '{' || c === ';' || c === '}')) {
        term = c; break;
      }
      j++;
    }
    if (!term) {
      const rest = src.slice(i).trim();
      if (rest) out.push(rest);
      break;
    }
    const prelude = src.slice(i, j).trim();
    if (term === ';') {
      if (prelude) out.push(`${prelude};`);
      i = j + 1;
      continue;
    }
    if (term === '}' || !prelude) return null;
    let depth = 1; let k = j + 1;
    while (k < src.length && depth) {
      const c = src[k];
      if (c === '\\') { k += 2; continue; }
      if (c === '"' || c === "'") { k = scanJsString(src, k); continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      k++;
    }
    if (depth) return null;
    const inner = src.slice(j + 1, k - 1);
    i = k;
    const at = prelude.match(/^@([\w-]+)\s*([\s\S]*)$/);
    if (at && /^(?:media|supports|layer|container|scope|starting-style)$/i
        .test(at[1])) {
      const pruned = pruneCssRules(inner, kfRefs);
      if (pruned === null) return null;
      if (pruned.trim()) out.push(`${prelude}{${pruned}}`);
      else if (/^layer$/i.test(at[1]) && at[2].trim()) {
        out.push(`${prelude}{}`);
      }
    } else if (at) {
      const kfName = at[2].trim().split(/\s+/)[0];
      if (!/keyframes$/i.test(at[1]) || !deadCssName(kfName) ||
          !kfRefs || kfRefs.has(kfName)) {
        out.push(`${prelude}{${inner}}`);
      }
    } else if (/\{/.test(inner.replace(
        /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ''))) {
      out.push(`${prelude}{${inner}}`);
    } else {
      const sels = splitCssSelectors(prelude);
      if (!sels) return null;
      const kept = sels.filter((s) => !deadCssSelector(s));
      if (kept.length) out.push(`${kept.join(',')}{${inner}}`);
    }
  }
  return out.filter((rule, idx) => !rule.includes('{') ||
    /@layer/i.test(rule) ||
    out.lastIndexOf(rule) === idx).join('\n');
}
function pruneExportCss(css) {
  const src = String(css);
  if (/url\s*\(/i.test(src)) return src;
  let clean = '';
  for (let i = 0; i < src.length;) {
    if (src[i] === '"' || src[i] === "'") {
      const j = scanJsString(src, i);
      clean += src.slice(i, j); i = j;
    } else if (src[i] === '\\') {
      clean += src.slice(i, i + 2); i += 2;
    } else if (src[i] === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) return src;
      clean += cssCommentSep(clean[clean.length - 1], src[end + 2]);
      i = end + 2;
    } else { clean += src[i]; i++; }
  }
  const first = pruneCssRules(clean, null);
  if (first === null) return src;
  const kfRefs = new Set();
  for (const m of first.matchAll(
      /(?:-webkit-)?animation(?:-name)?\s*:([^;}]*)/gi)) {
    if (/var\s*\(/i.test(m[1])) return first;
    for (const t of m[1].matchAll(
        /"([^"]*)"|'([^']*)'|(-?[_A-Za-z][\w-]*)/g)) {
      kfRefs.add(t[1] ?? t[2] ?? t[3]);
    }
  }
  return pruneCssRules(clean, kfRefs) ?? src;
}
function minifyCss(source) {
  const src = String(source);
  let out = '';
  let i = 0;
  let pendingSpace = false;
  let braceDepth = 0;
  let inValue = false;
  const emit = (text) => {
    if (pendingSpace && out) {
      const pLast = out[out.length - 1];
      const tFirst = text[0];
      const droppable = '{}:;,>~'.includes(pLast) || '{};,>~)'.includes(tFirst) ||
        pLast === '(' || tFirst === '!';
      if (!droppable) out += ' ';
    }
    pendingSpace = false;
    if (text === '}' && out.endsWith(';')) out = out.slice(0, -1);
    out += text;
  };
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { pendingSpace = true; i++; continue; }
    if (c === '\\') { emit(src.slice(i, i + 2)); i += 2; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const sep = end === -1 ? '' :
        cssCommentSep(out[out.length - 1], src[end + 2]);
      i = end === -1 ? src.length : end + 2;
      if (sep && out && !out.endsWith(' ')) { out += ' '; pendingSpace = false; }
      continue;
    }
    if (c === "'" || c === '"') {
      const j = scanJsString(src, i);
      emit(src.slice(i, j));
      i = j;
      continue;
    }
    if ((c === 'u' || c === 'U') && /^url\(/i.test(src.slice(i, i + 4))) {
      let j = i + 4;
      let depth = 1;
      while (j < src.length && depth > 0) {
        if (src[j] === "'" || src[j] === '"') { j = scanJsString(src, j); continue; }
        if (src[j] === '(') depth++;
        else if (src[j] === ')') depth--;
        j++;
      }
      emit(src.slice(i, j));
      i = j;
      continue;
    }
    if (inValue && c === '#') {
      const hex = src.slice(i + 1).match(/^[0-9a-fA-F]+/)?.[0] || '';
      const after = src[i + 1 + hex.length] || '';
      if ((hex.length === 6 || hex.length === 8) && !/[\w-]/.test(after) &&
          [...hex].every((ch, p) => p % 2 === 0 || ch === hex[p - 1])) {
        emit('#' + [...hex].filter((_, p) => p % 2 === 0).join(''));
        i += 1 + hex.length;
        continue;
      }
    }
    if (inValue && c === '0' && src[i + 1] === '.' &&
        !/[\w#.-]/.test(src[i - 1] || '')) {
      const frac = src.slice(i + 2).match(/^\d+/)?.[0];
      if (frac) {
        const trimmed = frac.replace(/0+$/, '');
        emit(trimmed ? `.${trimmed}` : '0');
        i += 2 + frac.length;
        continue;
      }
    }
    if (c === '{') { braceDepth++; inValue = false; }
    else if (c === '}') { braceDepth = Math.max(0, braceDepth - 1); inValue = false; }
    else if (c === ':' && braceDepth > 0) inValue = true;
    else if (c === ';') inValue = false;
    emit(c);
    i++;
  }
  return out.trim();
}
const PLAYER_STRING_KEYS = ['score', 'won', 'restart', 'sound'];
const DEPTH_DELTA = { '{': [1, 0, 0], '}': [-1, 0, 0], '(': [0, 1, 0],
  ')': [0, -1, 0], '[': [0, 0, 1], ']': [0, 0, -1] };
function matchDecl(src, tokens, k) {
  let j = k;
  let kind = tokens[j].text;
  if (kind === 'async') {
    if (!tokens[j + 1] || tokens[j + 1].text !== 'function') return null;
    kind = 'function'; j++;
  }
  if (kind === 'function' && tokens[j + 1] && tokens[j + 1].text === '*') j++;
  const nameTok = tokens[j + 1];
  if (!nameTok || nameTok.kind !== 'word') return null;
  kind = kind === 'function' || kind === 'class' ? kind : 'var';
  let brace = 0; let paren = 0; let bracket = 0; let enteredBody = false;
  for (let m = k; m < tokens.length; m++) {
    const t = tokens[m];
    if (kind === 'var' && m > k && !brace && !paren && !bracket) {
      if (t.text === ';') {
        return { name: nameTok.text, kind, start: tokens[k].index, end: t.end };
      }
      if (t.text === ',') return 'failed';
      if (t.newlineBefore) {
        const p = tokens[m - 1];
        const prevOperand = ['string', 'template', 'regex', 'number'].includes(p.kind) ||
          (p.kind === 'word' && !REGEX_AFTER_KEYWORD.has(p.text) &&
            !NEWLINE_AFTER_KEYWORD.has(p.text) &&
            p.text !== 'else' && p.text !== 'do') ||
          (p.kind === 'punct' && [')', ']', '}', '++', '--'].includes(p.text));
        const continuation = t.kind === 'template' ||
          (t.kind === 'punct' && '.?:+-*/%<>=&|^,;)]}(['.includes(t.text));
        if (prevOperand && !continuation) return 'failed'; // ASI ends it
      }
    }
    if (t.kind !== 'punct') continue;
    if (kind !== 'var' && t.text === '{' && !brace && !paren && !bracket) {
      enteredBody = true;
    }
    const d = DEPTH_DELTA[t.text];
    if (d) { brace += d[0]; paren += d[1]; bracket += d[2]; }
    if (kind !== 'var' && enteredBody && t.text === '}' && brace === 0) {
      const semi = tokens[m + 1] && tokens[m + 1].text === ';';
      return { name: nameTok.text, kind, start: tokens[k].index,
        end: semi ? tokens[m + 1].end : t.end };
    }
  }
  return 'failed';
}
function topDecls(src) {
  const tokens = tokenizeJs(src);
  const decls = []; let failed = false;
  let brace = 0; let paren = 0; let bracket = 0;
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (!brace && !paren && !bracket && t.kind === 'word' &&
        (t.index === 0 || src[t.index - 1] === '\n') &&
        /^(async|function|class|const|let|var)$/.test(t.text)) {
      const decl = matchDecl(src, tokens, k);
      if (decl === 'failed') failed = true;
      else if (decl) decls.push(decl);
    }
    const d = t.kind === 'punct' && DEPTH_DELTA[t.text];
    if (d) {
      brace = Math.max(0, brace + d[0]);
      paren = Math.max(0, paren + d[1]);
      bracket = Math.max(0, bracket + d[2]);
    }
  }
  return { decls, failed };
}
function blankLiterals(src, replacer) {
  return tokenizeJs(src).map((t) =>
    ['string', 'template', 'regex'].includes(t.kind)
      ? replacer(t.kind, t.text) : t.text).join(' ');
}
const WORD_MATCH_RE = /[A-Za-z_$][\w$]*/g;
function refWordCounts(src, counts = new Map()) {
  for (const t of tokenizeJs(src)) {
    if (t.kind === 'word' || t.kind === 'number') {
      for (const w of t.text.match(WORD_MATCH_RE) || []) {
        counts.set(w, (counts.get(w) || 0) + 1);
      }
    } else if (t.kind === 'template') {
      const text = t.text;
      for (let i = 1; i < text.length - 1; i++) {
        if (text[i] === '\\') i++;
        else if (text[i] === '$' && text[i + 1] === '{') {
          const end = scanJsTemplateExpr(text, i + 2);
          refWordCounts(text.slice(i + 2, end - 1), counts);
          i = end - 1;
        }
      }
    }
  }
  return counts;
}
const refWords = (src) => new Set(refWordCounts(src).keys());
function pureVarDecl(src, decl) {
  const text = blankLiterals(src.slice(decl.start, decl.end),
    (kind) => (kind === 'template' ? '`0`' : '0'));
  const eq = text.indexOf('=');
  if (eq === -1) return true; // `let x;`
  const init = text.slice(eq + 1).trim();
  if (/^(async\s+)?function\b/.test(init)) return true;
  if (/^(async\s*)?(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>/.test(init)) return true;
  if (/\b(new|await|yield|delete)\b/.test(text)) return false;
  if (text.includes('++') || text.includes('--')) return false;
  if (/[A-Za-z_$][\w$]*\s*`/.test(text)) return false;
  const eqs = text.match(/(?<![=!<>+\-*/%&|^])=(?![=>])/g);
  if (!eqs || eqs.length !== 1) return false;
  const scan = text.replace(/\bObject\s*\.\s*keys\s*\(/g, 'freeze(');
  for (const call of scan.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (!/^(tri|triTable|freeze|if|for|while|switch|catch|function|return|typeof|new|delete|void|in|of|instanceof|else|do|async|await|yield)$/.test(call[1])) {
      return false;
    }
  }
  return true;
}
function removeSpans(code, spans) {
  const parts = [];
  let pos = 0;
  for (const d of [...spans].sort((a, b) => a.start - b.start)) {
    if (d.start < pos) {
      let cur = code;
      for (const x of [...spans].sort((a, b) => b.start - a.start)) {
        cur = cur.slice(0, x.start) + cur.slice(x.end);
      }
      return cur;
    }
    parts.push(code.slice(pos, d.start));
    pos = d.end;
  }
  parts.push(code.slice(pos));
  return parts.join('');
}
function dropDeadDecls(code, keepNames) {
  const { decls } = topDecls(code);
  if (!decls.length) return code;
  const byName = new Map(decls.map((d) => [d.name, d]));
  const outside = removeSpans(code, decls);
  const live = new Set(); const queue = [];
  const mark = (name) => {
    if (byName.has(name) && !live.has(name)) { live.add(name); queue.push(name); }
  };
  for (const name of keepNames) mark(name);
  for (const name of refWords(outside)) mark(name);
  for (const d of decls) {
    if (d.kind === 'class' || (d.kind === 'var' && !pureVarDecl(code, d))) {
      mark(d.name);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const d = byName.get(queue[head]);
    for (const name of refWords(code.slice(d.start, d.end))) mark(name);
  }
  return removeSpans(code, decls.filter((x) => !live.has(x.name)));
}
const IMPORT_LINE_RE = /^const \{([^}]*)\} = __kheluma_modules\[("[^"]*")\];$/;
function pruneImports(code, keepNames) {
  const lines = code.split('\n');
  let inHeader = true;
  const importAt = new Map();
  lines.forEach((line, idx) => {
    const match = inHeader ? line.match(IMPORT_LINE_RE) : null;
    if (inHeader && !match && line.trim() !== '' &&
        !/^\s*(\/\/|\/\*|\*)/.test(line)) inHeader = false;
    if (match) importAt.set(idx, match);
  });
  let counts = null;
  if (importAt.size) {
    const seen = new Map();
    for (const l of lines) seen.set(l, (seen.get(l) || 0) + 1);
    const head = lines.slice(0, Math.max(...importAt.keys()) + 1);
    if ([...importAt.keys()].every((i) => seen.get(lines[i]) === 1) &&
        !head.some((l) => l.includes('/*'))) counts = refWordCounts(code);
  }
  const out = [];
  for (const [idx, line] of lines.entries()) {
    const match = importAt.get(idx);
    if (!match) { out.push(line); continue; }
    let restHas;
    if (counts) {
      const own = refWordCounts(line);
      restHas = (local) => (counts.get(local) || 0) > (own.get(local) || 0);
    } else {
      const rest = refWords(lines.filter((l) => l !== line).join('\n'));
      restHas = (local) => rest.has(local);
    }
    const kept = match[1].split(',').map((x) => x.trim()).filter((binding) => {
      const local = binding.split(':').pop().trim();
      return binding && (keepNames.has(local) || restHas(local));
    });
    if (kept.length) {
      out.push(`const { ${kept.join(', ')} } = __kheluma_modules[${match[2]}];`);
    }
  }
  return out.join('\n');
}
function pureModule(code) {
  const { decls, failed } = topDecls(code);
  if (failed) return false;
  const rest = removeSpans(code, decls)
    .split('\n').filter((l) => !IMPORT_LINE_RE.test(l)).join('\n');
  return minifyJs(rest).replace(/;/g, '').trim() === '';
}
function bootRefs() {
  const src = khelumaExportBootstrap.toString();
  const refs = new Map();
  for (const m of src.matchAll(/\bM\.([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?/g)) {
    if (!refs.has(m[1])) refs.set(m[1], new Set());
    if (m[2]) refs.get(m[1]).add(m[2]);
  }
  return refs;
}
function slimStrings(code, lang) {
  const rows = topDecls(code).decls.find((d) => d.name === 'ROWS' && d.kind === 'var');
  if (!rows) return code;
  const span = code.slice(rows.start, rows.end);
  const idx = lang === 'en' ? 1 : lang === 'hinglish' ? 2 : 0;
  const slim = [];
  for (const key of PLAYER_STRING_KEYS) {
    const match = span.match(new RegExp(`^\\s*${key}:\\s*(\\[.*\\]),?\\s*$`, 'm'));
    if (!match) return code;
    let values;
    try { values = JSON.parse(match[1]); } catch { return code; }
    if (!Array.isArray(values) || values.length !== 3 ||
        values.some((v) => typeof v !== 'string')) return code;
    slim.push(`${key}:[${','.repeat(idx)}${JSON.stringify(values[idx])}]`);
  }
  return code.slice(0, rows.start) +
    `const ROWS = {${slim.join(',')}};` + code.slice(rows.end);
}
const PLAYER_RULE_EXPORTS = new Set(['createRuleEngine', 'validateRules',
  'MAX_RULES', 'MAX_RULE_TEXT_CHARS', 'RULE_SOUNDS', 'normalizeRuleLang',
  'truncateGraphemes']);
function slimRules(code) {
  const { decls, failed } = topDecls(code);
  const byName = new Map(decls.map((d) => [d.name, d]));
  const need = ['RULE_EVENTS', 'RULE_ACTIONS', 'HINGLISH_ENTRIES',
    'PARAM_FORM_META'];
  if (failed || !need.every((n) => byName.has(n))) return code;
  const tokens = tokenizeJs(code);
  let loop = null;
  for (let k = 0; k < tokens.length && !loop; k++) {
    if (tokens[k].text !== 'for' || code[tokens[k].index - 1] !== '\n') continue;
    let brace = 0;
    for (let m = k; m < tokens.length; m++) {
      if (tokens[m].text === '{') brace++;
      else if (tokens[m].text === '}' && --brace === 0) {
        const span = { start: tokens[k].index, end: tokens[m].end };
        const text = code.slice(span.start, span.end);
        if (text.includes('HINGLISH_ENTRIES') &&
            text.includes('PARAM_FORM_META')) loop = span;
        break;
      }
    }
  }
  if (!loop) return code;
  const rest = removeSpans(code, [...decls, loop]).split('\n')
    .filter((l) => !IMPORT_LINE_RE.test(l)).join('\n');
  if (minifyJs(rest).replace(/;/g, '').trim() !== '') return code;
  const edits = [...need.slice(2).map((n) => ({ ...byName.get(n), text: '' })),
    { ...loop, text: '' }];
  const tables = need.slice(0, 2).map((n) => byName.get(n));
  let entries = 0;
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (!['ruleEntry', 'param'].includes(t.text) ||
        !tables.some((d) => t.index >= d.start && t.index < d.end) ||
        tokens[k + 1]?.text !== '(') continue;
    const args = [[]]; let depth = 0; let closed = false;
    for (let m = k + 1; m < tokens.length; m++) {
      const tok = tokens[m];
      if (m > k + 1 && depth === 1 && tok.text === ',') { args.push([]); continue; }
      const d = tok.kind === 'punct' && DEPTH_DELTA[tok.text];
      if (d && (depth += d[0] + d[1] + d[2]) === 0) { closed = true; break; }
      if (m > k + 1) args[args.length - 1].push(tok);
    }
    const isEntry = t.text === 'ruleEntry';
    if (!closed || !(isEntry ? [6, 7] : [5, 6]).includes(args.length)) return code;
    for (const i of isEntry ? [1, 2, 3, 4] : [3, 4]) {
      if (args[i].length !== 1 || args[i][0].kind !== 'string') return code;
      edits.push({ start: args[i][0].index, end: args[i][0].end, text: "''" });
    }
    if (isEntry && ++entries && args.length === 7) {
      edits.push({ start: args[5].at(-1).end, end: args[6].at(-1).end, text: '' });
    }
  }
  if (!entries) return code;
  let out = code;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  return /HINGLISH_ENTRIES|PARAM_FORM_META/.test(out) ? code : out;
}
function shrinkRuntime(transformed, lang) {
  const refs = bootRefs();
  const inlined = new Set(); const queue = [];
  const enqueue = (name) => {
    if (transformed.has(name) && !inlined.has(name)) {
      inlined.add(name); queue.push(name);
    }
  };
  const drain = () => {
    for (let head = 0; head < queue.length; head++) {
      for (const dep of transformed.get(queue[head]).deps) enqueue(dep);
    }
    queue.length = 0;
  };
  for (const name of refs.keys()) enqueue(name);
  drain();
  for (const [name, mod] of transformed) {
    if (!inlined.has(name) && !pureModule(mod.code)) enqueue(name);
  }
  drain();
  const usedExports = new Map();
  const markUsed = (mod, exported) => {
    if (!usedExports.has(mod)) usedExports.set(mod, new Set());
    const before = usedExports.get(mod).size;
    usedExports.get(mod).add(exported);
    return usedExports.get(mod).size > before;
  };
  for (const [mod, names] of refs) {
    for (const exported of names) markUsed(mod, exported);
  }
  const keepNamesFor = (name) => {
    const mod = transformed.get(name);
    const keepNames = new Set();
    for (const exported of usedExports.get(name) || []) {
      const local = mod.exportMap.get(exported);
      if (local) keepNames.add(local);
    }
    return keepNames;
  };
  const prunedCache = new Map();
  const prunedFor = (name) => {
    const key = `${name}|${[...(usedExports.get(name) || [])].sort().join(',')}`;
    if (!prunedCache.has(key)) {
      const keepNames = keepNamesFor(name);
      prunedCache.set(key, pruneImports(
        dropDeadDecls(transformed.get(name).code, keepNames), keepNames));
    }
    return prunedCache.get(key);
  };
  const wordsCache = new Map();
  const wordsFor = (name) => {
    const code = prunedFor(name);
    if (!wordsCache.has(code)) wordsCache.set(code, refWords(
      code.split('\n').filter((l) => !IMPORT_LINE_RE.test(l)).join('\n')));
    return wordsCache.get(code);
  };
  const scannedAt = new Map();
  let changed = true;
  while (changed) {
    changed = false;
    for (const name of inlined) {
      const usedSize = (usedExports.get(name) || new Set()).size;
      if (scannedAt.get(name) === usedSize) continue;
      scannedAt.set(name, usedSize);
      const mod = transformed.get(name);
      const words = wordsFor(name);
      const keepNames = keepNamesFor(name);
      for (const imp of mod.imports) {
        if (inlined.has(imp.dep) &&
            (words.has(imp.local) || keepNames.has(imp.local)) &&
            markUsed(imp.dep, imp.exported)) changed = true;
      }
      for (const re of mod.reExports) {
        if (inlined.has(re.dep) &&
            (usedExports.get(name) || new Set()).has(re.as) &&
            markUsed(re.dep, re.exported)) changed = true;
      }
    }
  }
  const stringsImports = new Set();
  for (const name of inlined) {
    if (name === 'strings') continue;
    const mod = transformed.get(name);
    const words = wordsFor(name);
    for (const imp of mod.imports) {
      if (imp.dep === 'strings' &&
          (words.has(imp.local) || keepNamesFor(name).has(imp.local))) {
        stringsImports.add(imp.exported);
      }
    }
  }
  const canSlimStrings = [...stringsImports].every((n) => n === 'tri' || n === 'triTable');
  const result = new Map();
  for (const name of inlined) {
    const mod = transformed.get(name);
    const used = usedExports.get(name) || new Set();
    const keepNames = keepNamesFor(name);
    let code = name === 'strings' && canSlimStrings
      ? pruneImports(dropDeadDecls(slimStrings(mod.code, lang), keepNames), keepNames)
      : name === 'rules' &&
          [...used].every((n) => PLAYER_RULE_EXPORTS.has(n))
        ? pruneImports(dropDeadDecls(slimRules(mod.code), keepNames), keepNames)
        : prunedFor(name);
    const exportEntries = [];
    for (const [exported, local] of mod.exportMap) {
      if (!used.has(exported)) continue;
      if (local === null) {
        const re = mod.reExports.find((r) => r.as === exported);
        if (re) {
          exportEntries.push(
            `${exported}: __kheluma_modules[${JSON.stringify(re.dep)}].${re.exported}`);
        }
      } else {
        exportEntries.push(exported === local ? exported : `${exported}: ${local}`);
      }
    }
    result.set(name, { code, exportEntries });
  }
  return result;
}
function khelumaExportBootstrap(exportLang) {
  var M = __kheluma_modules;
  var game = __KHELUMA_GAME__;
  var lang = exportLang === 'en' || exportLang === 'hinglish' ? exportLang : 'hi';
  var FALLBACK = {
    hi: { score: 'सिक्के', won: '🎉 मंज़िल मिल गई!', dead: '💥 ओह! फिर कोशिश करो — 🔁 फिर से शुरू करो दबाओ', deadLives: '💥 जान खत्म! 🔁 फिर से शुरू करो दबाकर दोबारा खेलो', deadTime: '⏱ समय खत्म! 🔁 फिर से शुरू करो दबाकर दोबारा खेलो', doorLocked: '🔒 दरवाज़ा बंद है — पहले चाबी लो', doorSwitch: '🔒 दरवाज़ा बंद है — बटन दबाओ', doorClosed: '🔒 दरवाज़ा बंद है', sharePrompt: '🔗 ये गेम दोस्तों को भेजो — ये फ़ाइल आगे भेज दो', restart: '🔁 फिर से शुरू करो', sound: 'आवाज़' },
    en: { score: 'Coins', won: '🎉 You reached the goal!', dead: '💥 Ouch! Try again — press 🔁 Restart', deadLives: '💥 Out of lives! Press 🔁 Restart to play again', deadTime: '⏱ Time up! Press 🔁 Restart to play again', doorLocked: '🔒 The door is locked — get the key first', doorSwitch: '🔒 The door is locked — press the switch', doorClosed: '🔒 The door is locked', sharePrompt: '🔗 Send this game to your friends — forward this file', restart: '🔁 Restart', sound: 'Sound' },
    hinglish: { score: 'Sikke', won: '🎉 Manzil mil gayi!', dead: '💥 Oh! Phir koshish karo — 🔁 Phir se shuru karo dabao', deadLives: '💥 Jaan khatam! 🔁 Phir se shuru karo dabakar dobara khelo', deadTime: '⏱ Samay khatam! 🔁 Phir se shuru karo dabakar dobara khelo', doorLocked: '🔒 Darwaza band hai — pehle chaabi lo', doorSwitch: '🔒 Darwaza band hai — button dabao', doorClosed: '🔒 Darwaza band hai', sharePrompt: '🔗 Ye game doston ko bhejo — ye file aage bhej do', restart: '🔁 Phir se shuru karo', sound: 'Awaaz' },
  };
  var S = {};
  var bundled = (M.strings && M.strings.STRINGS && M.strings.STRINGS[lang]) || {};
  for (var fk in FALLBACK[lang]) S[fk] = FALLBACK[lang][fk];
  for (var bk in bundled) S[bk] = bundled[bk];
  var exportOnly = ['dead', 'deadLives', 'deadTime', 'doorLocked', 'doorSwitch', 'doorClosed', 'sharePrompt'];
  for (var ei = 0; ei < exportOnly.length; ei++) S[exportOnly[ei]] = FALLBACK[lang][exportOnly[ei]];
  function localizeChrome(html) {
    var swaps = {
      hi: [
        ['खेल के बटन / Game controls', 'खेल के बटन'],
        ['aria-label="बायाँ / Left"', 'aria-label="बायाँ"'],
        ['aria-label="दायाँ / Right"', 'aria-label="दायाँ"'],
        ['aria-label="कूदो / Jump"', 'aria-label="कूदो"'],
      ],
      en: [
        ['Game controls / खेल के बटन', 'Game controls'],
        ['aria-label="बायाँ / Left"', 'aria-label="Left"'],
        ['aria-label="दायाँ / Right"', 'aria-label="Right"'],
        ['aria-label="कूदो / Jump"', 'aria-label="Jump"'],
      ],
      hinglish: [
        ['खेल के बटन / Game controls', 'Khel ke button'],
        ['aria-label="बायाँ / Left"', 'aria-label="Baayaan"'],
        ['aria-label="दायाँ / Right"', 'aria-label="Daayaan"'],
        ['aria-label="कूदो / Jump"', 'aria-label="Koodo"'],
        ['>बायाँ<', '>Baayaan<'],
        ['>दायाँ<', '>Daayaan<'],
        ['>कूदो<', '>Koodo<'],
        ['aria-label="बोर्ड का संदेश"', 'aria-label="Board ka sandesh"'],
        ['>ठीक है<', '>Theek hai<'],
      ],
    }[lang];
    var out = html;
    for (var i = 0; i < swaps.length; i++) out = out.split(swaps[i][0]).join(swaps[i][1]);
    return out;
  }
  var doc = document;
  var canvas = doc.getElementById('game');
  var ctx = canvas.getContext('2d');
  var status = doc.getElementById('status');
  var cardEl = doc.getElementById('card');
  var viewport = { w: canvas.width, h: canvas.height };
  var input = M.input.createInputState();
  var touchEl = doc.getElementById('touch');
  if (touchEl && M.touch) {
    touchEl.innerHTML = localizeChrome(M.touch.touchControlsHTML(lang));
    M.touch.bindTouchButtons(touchEl, input);
  }
  M.input.attachKeyboard(doc.defaultView || doc, input);
  var sfx = null;
  if (M.sfx && typeof M.sfx.createSfx === 'function') {
    try { sfx = M.sfx.createSfx(); } catch (e) { sfx = null; }
    if (!sfx || typeof sfx.isMuted !== 'function' ||
        typeof sfx.setMuted !== 'function' ||
        typeof sfx.play !== 'function') sfx = null;
  }
  function playSound(name) {
    if (sfx) { try { sfx.play(name); } catch (e) { /* awaaz best-effort */ } }
  }
  var muteBtn = doc.getElementById('mute');
  if (muteBtn) {
    if (!sfx) muteBtn.hidden = true;
    else {
      var syncMute = function () {
        var muted = false;
        try { muted = !!sfx.isMuted(); } catch (e) { /* upar wala sach */ }
        muteBtn.textContent = muted ? '🔇' : '🔊';
        muteBtn.setAttribute('aria-label', S.sound);
        muteBtn.setAttribute('aria-pressed', String(muted));
      };
      muteBtn.addEventListener('click', function () {
        try { sfx.setMuted(!sfx.isMuted()); } catch (e) {}
        syncMute();
      });
      syncMute();
    }
  }
  var musicStarted = false;
  function startGameMusic() {
    if (musicStarted || !sfx || typeof sfx.startMusic !== 'function') return;
    var st = game.settings || {};
    if (st.music && st.music !== 'none') {
      try {
        if (sfx.startMusic(st.music, typeof st.musicVolume === 'number' ? st.musicVolume : 0.6)) {
          musicStarted = true;
        }
      } catch (e) { /* dhun best-effort, khel nahi ruke */ }
    }
  }
  if (doc.addEventListener) {
    doc.addEventListener('pointerdown', startGameMusic);
    doc.addEventListener('keydown', startGameMusic);
  }
  var volEl = doc.getElementById('music-volume');
  if (volEl) {
    var st0 = game.settings || {};
    volEl.value = String(Math.round((typeof st0.musicVolume === 'number' ? st0.musicVolume : 0.6) * 100));
    volEl.addEventListener('input', function () {
      if (sfx && typeof sfx.setMusicVolume === 'function') {
        try { sfx.setMusicVolume(Number(volEl.value) / 100); } catch (e) {}
      }
    });
  }
  var EVENT_TO_RULE = {
    coin: 'coinCollected', key: 'keyCollected', doorOpen: 'doorOpened',
    switch: 'switchPressed', checkpoint: 'checkpointReached', enemyStomp: 'enemyStomped',
  };
  var sim = null;
  var ruleEngine = null;
  var stomps = 0;
  var cardOpen = false;
  var cardBack = null; // Wave 56
  function inCard(el) {
    return !!(el && cardEl && (el === cardEl ||
      (cardEl.contains && cardEl.contains(el))));
  }
  // Wave 59: app card niyam export par bhi
  function usable(n) {
    return !!(n && n !== doc.body && !n.disabled && !n.hidden &&
      n.isConnected !== false && !n.closest?.('[hidden]'));
  }
  function typing(n) {
    var t = n && n.tagName ? String(n.tagName).toUpperCase() : '';
    return !!(n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t)));
  }
  function tryFocus(n) { try { n.focus(); } catch (e) {} }
  function hideCard() {
    var a = doc.activeElement;
    if (cardEl) { cardEl.hidden = true; if (cardEl.innerHTML !== '') cardEl.innerHTML = ''; }
    cardOpen = false;
    var back = cardBack;
    cardBack = null;
    if (a && a !== doc.body && !inCard(a)) return;
    var target = usable(back) && !inCard(back) ? back : canvas;
    tryFocus(target);
    if (doc.activeElement !== target && target !== canvas) tryFocus(canvas);
  }
  function showCard(html) {
    if (!cardEl) return;
    html = localizeChrome(html);
    if (cardOpen && !cardEl.hidden && cardEl.innerHTML === html) return;
    var a = doc.activeElement;
    if (a && a !== doc.body && !inCard(a)) cardBack = a;
    cardEl.innerHTML = html;
    cardEl.hidden = false;
    cardOpen = true;
    var btn = cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]');
    if (btn) btn.addEventListener('click', hideCard);
    if (typing(a)) return;
    var target = usable(btn) ? btn : cardEl;
    cardEl.tabIndex = -1;
    tryFocus(target);
    if (target !== cardEl && doc.activeElement !== target) tryFocus(cardEl);
  }
  function cardEscape(ev) {
    var a = doc.activeElement;
    if (!ev || ev.key !== 'Escape' || !cardOpen || ev.ctrlKey ||
        ev.metaKey || ev.altKey || ev.isComposing ||
        ev.keyCode === 229 || ev.defaultPrevented ||
        (!inCard(a) && typing(a))) return;
    ev.preventDefault?.();
    if (!ev.repeat) hideCard();
  }
  if (cardEl && cardEl.addEventListener) cardEl.addEventListener('keydown', cardEscape);
  if (doc.addEventListener) doc.addEventListener('keydown', cardEscape);
  function lockedDoorText() {
    var p = sim.player;
    if (!p || !sim.openedDoors || !sim.keys) return null;
    var ts = (sim.game && sim.game.tileSize) || 32;
    var ents = (sim.game && sim.game.entities) || [];
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (!e || e.type !== 'door' || sim.openedDoors.has(e.id)) continue;
      var near = p.x < e.x * ts + ts + 6 && p.x + p.w > e.x * ts - 6 &&
        p.y < e.y * ts + ts + 6 && p.y + p.h > e.y * ts - 6;
      if (!near) continue;
      var keyId = e.props && e.props.keyId;
      var hasKey = keyId === undefined || keyId === null
        ? sim.keys.size > 0 : sim.keys.has(keyId);
      if (hasKey) continue;
      var keyExists = false;
      var switchOpens = false;
      for (var j = 0; j < ents.length; j++) {
        var o = ents[j];
        if (!o) continue;
        if (o.type === 'key') {
          var gives = o.props && o.props.keyId !== undefined && o.props.keyId !== null
            ? o.props.keyId : o.id;
          if (keyId === undefined || keyId === null || gives === keyId) keyExists = true;
        }
        if (o.type === 'switch' && o.props && o.props.targetId === e.id) switchOpens = true;
      }
      if (keyExists) return S.doorLocked;
      if (switchOpens) return S.doorSwitch;
      return S.doorClosed;
    }
    return null;
  }
  function hud() {
    var deadText = sim.lostReason === 'time' ? S.deadTime
      : sim.lostReason === 'lives' ? S.deadLives : S.dead;
    if (M.sim.endTextFor) {
      var end = M.sim.endTextFor(sim, { won: S.won, dead: deadText });
      if (end) return sim.won ? end + ' · ' + S.sharePrompt : end;
    } else if (sim.won) return S.won + ' · ' + S.sharePrompt;
    else if (sim.dead) return deadText;
    var doorText = lockedDoorText();
    if (doorText) return doorText;
    if (M.sim.hudText) return M.sim.hudText(sim, { score: S.score });
    var time = sim.timeLeft === null || sim.timeLeft === undefined
      ? '' : ' · ⏱ ' + Math.ceil(sim.timeLeft);
    return S.score + ': ' + sim.score + ' · ❤️ ' + (sim.lives == null ? 3 : sim.lives) + time;
  }
  function draw() {
    M.renderer.drawGame(ctx, sim.game, sim, viewport, { freshStats: true });
    var text = hud();
    if (status.textContent !== text) status.textContent = text;
  }
  function handleEvents() {
    var events = sim.events || [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (sfx && typeof M.sfx.soundForEvent === 'function') {
        var sound = null;
        try { sound = M.sfx.soundForEvent(ev.type); } catch (e) {}
        if (sound) playSound(sound);
      }
      if (ev.type === 'signboard') {
        var entity = null;
        for (var j = 0; j < sim.game.entities.length; j++) {
          if (sim.game.entities[j].id === ev.id) entity = sim.game.entities[j];
        }
        var card = entity && M.signboard.createTextCard(entity, lang);
        if (card) showCard(M.signboard.signboardCardHTML(card, lang));
      }
      if (ev.type === 'enemyStomp') stomps += 1;
      var ruleEvent = EVENT_TO_RULE[ev.type];
      if (ruleEngine && ruleEvent) {
        ruleEngine.fire(ruleEvent, {
          coins: sim.collected.size, stomps: stomps, score: sim.score,
          doorId: ev.id, switchId: ev.id, checkpointId: ev.id,
        }, sim);
      }
    }
    if (ruleEngine) {
      ruleEngine.fire('scoreAtLeast', { score: sim.score }, sim);
      if (sim.timeLeft !== null && sim.timeLeft !== undefined) {
        ruleEngine.fire('timerBelow', { timeLeft: sim.timeLeft }, sim);
      }
    }
    if (sim.pendingText) {
      var p = sim.pendingText;
      var text = lang === 'en' ? p.textEn || p.textHi : p.textHi || p.textEn;
      if (text) showCard(M.signboard.signboardCardHTML({ id: 'rule-text', text: text, lang: lang === 'en' ? (p.textEn ? 'en' : 'hi') : (p.textHi ? 'hi' : 'en') }, lang));
      sim.pendingText = null;
    }
    if (sim.pendingSound) {
      playSound(sim.pendingSound);
      sim.pendingSound = null;
    }
  }
  function restart() {
    sim = M.sim.createSim(JSON.parse(JSON.stringify(game)));
    stomps = 0;
    hideCard();
    ruleEngine = M.rules.createRuleEngine(sim.game.rules || []);
    if (ruleEngine.ok) ruleEngine.fire('gameStart', {}, sim);
    draw();
  }
  var restartBtn = doc.getElementById('restart');
  if (restartBtn) {
    restartBtn.textContent = S.restart;
    restartBtn.addEventListener('click', restart);
  }
  restart();
  var last = performance.now();
  var acc = 0;
  function frame(now) {
    var delta = (now - last) / 1000; // Wave 47
    if (isFinite(delta) && delta > 0) acc += Math.min(0.1, delta);
    last = now;
    if (!cardOpen && !sim.won && !sim.dead) {
      while (acc >= 1 / 60) {
        M.sim.stepSim(sim, input, 1 / 60);
        handleEvents();
        acc -= 1 / 60;
        if (cardOpen) break;
      }
      draw();
    } else {
      acc = 0;
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
const FALLBACK_CSS = [
  '*{box-sizing:border-box}',
  'body{margin:0;font-family:system-ui,"Noto Sans Devanagari",sans-serif;background:#fff8ec;color:#2b2118}',
  'header,main,footer{max-width:1060px;margin:0 auto;padding:10px 12px}',
  'h1{margin:6px 0 2px;font-size:28px}',
  'button{min-height:48px;min-width:48px;padding:8px 12px;border:2px solid #b57f24;border-radius:12px;background:#fff;font:inherit;font-size:15px;cursor:pointer;touch-action:manipulation}',
  'canvas#game{display:block;width:100%;height:auto;border:3px solid #2b2118;border-radius:12px;background:#bfe8ff;touch-action:none}',
  '#status{min-height:24px;font-weight:700;margin:8px 2px}',
  '.touch-controls{display:flex;justify-content:space-between;gap:10px;margin:8px 0}',
  '.touch-btn{flex:1;min-width:48px;min-height:64px;font-size:22px;font-weight:700;background:#ffe9b8;touch-action:none;user-select:none}',
  '.text-card,.signboard-card{border:3px solid #6b4423;border-radius:12px;background:#fff3d6;padding:12px 14px;font-size:17px;line-height:1.5}',
  '.help{font-size:14px;line-height:1.5}',
].join('\n');
const EXPORT_CSS = '.export-bar{display:flex;gap:6px;align-items:center;margin:6px 0}'
  + ':focus-visible{outline:3px solid #1c6b3c;outline-offset:2px}';
function sourceBalanced(source) {
  const tokens = tokenizeJs(source);
  const stack = [];
  const close = { ')': '(', ']': '[', '}': '{' };
  const gapBad = (gap) => gap
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
    .includes('/*');
  let prevEnd = 0;
  for (const t of tokens) {
    if (gapBad(source.slice(prevEnd, t.index))) return false;
    prevEnd = t.end;
    if (t.kind === 'string' &&
        (t.text.length < 2 || t.text.at(-1) !== t.text[0])) return false;
    if (t.kind === 'template' &&
        (t.text.length < 2 || !t.text.endsWith('`'))) return false;
    if (t.kind !== 'punct') continue;
    if ('([{'.includes(t.text)) stack.push(t.text);
    else if (close[t.text] && stack.pop() !== close[t.text]) return false;
  }
  return !stack.length && !gapBad(source.slice(prevEnd));
}
function specializeBootstrap(source, lang) {
  const tokens = tokenizeJs(source);
  const edits = [];
  for (const name of ['FALLBACK', 'swaps']) {
    let open = -1;
    for (let k = 0; k + 3 < tokens.length; k++) {
      if (tokens[k].text === 'var' && tokens[k + 1].text === name &&
          tokens[k + 2].text === '=' && tokens[k + 3].text === '{') {
        open = k + 3;
        break;
      }
    }
    if (open === -1) return source;
    const entries = [];
    let depth = 0;
    let entryKey = null;
    let entryStart = -1;
    let close = -1;
    for (let k = open; k < tokens.length; k++) {
      const t = tokens[k];
      const d = t.kind === 'punct' && DEPTH_DELTA[t.text];
      if (k > open && depth === 1 && entryKey === null &&
          (t.kind === 'word' || t.kind === 'string') &&
          tokens[k + 1]?.text === ':') {
        entryKey = t.kind === 'string' ? t.text.slice(1, -1) : t.text;
        entryStart = t.index;
      }
      if (d) depth += d[0] + d[1] + d[2];
      if (depth === 0) { close = k; break; }
      if (depth === 1 && t.text === ',' && entryKey !== null) {
        entries.push({ key: entryKey, start: entryStart,
          end: tokens[k - 1].end });
        entryKey = null;
      }
    }
    if (close === -1) return source;
    if (entryKey !== null) {
      entries.push({ key: entryKey, start: entryStart,
        end: tokens[close - 1].end });
    }
    const keys = entries.map((e) => e.key).sort().join(',');
    const kept = entries.find((e) => e.key === lang);
    if (keys !== 'en,hi,hinglish' || !kept) return source;
    edits.push({ start: tokens[open].index, end: tokens[close].end,
      text: `{${source.slice(kept.start, kept.end)}}` });
  }
  let out = source;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  // Wave 59 lang-fold: lang init seedha literal; hi/en par
  // [lang]->.hi/.en. Pattern na mile to fail-safe.
  const langInit =
    "var lang = exportLang === 'en' || exportLang === 'hinglish' ? exportLang : 'hi';";
  if (out.split(langInit).length === 2) {
    out = out.replace(langInit, `var lang = '${lang}';`);
    if (lang.length <= 2) {
      out = out.split('FALLBACK[lang]').join(`FALLBACK.${lang}`);
      out = out.split('M.strings.STRINGS[lang]')
        .join(`M.strings.STRINGS.${lang}`);
      if (out.split('}[lang]').length === 2) {
        out = out.replace('}[lang]', `}.${lang}`);
      }
    }
  }
  return out;
}
function buildRuntimeBundle(provided, css, lang) {
  const transformed = new Map();
  for (const [name, source] of provided) {
    if (MODULE_ORDER.includes(name) && !sourceBalanced(source)) {
      return { externalRequests: 0, badSources: [name],
        errors: [err('EXPORT_MISSING_RUNTIME',
          `module "${name}" is truncated or unbalanced (partial file)`)] };
    }
    const result = transformModule(name, source);
    if (result.error) {
      return { errors: [result.error], externalRequests: 0, badSources: [name] };
    }
    transformed.set(name, result);
  }
  for (const name of MODULE_ORDER) {
    const result = transformed.get(name);
    if (!result || result.exportMap.size) continue;
    if (name === 'sfx') { transformed.delete(name); continue; }
    return { externalRequests: 0, badSources: [name],
      errors: [err('EXPORT_MISSING_RUNTIME',
        `module "${name}" has no exports (empty or wrong file)`)] };
  }
  const ordered = orderModules(transformed);
  if (!ordered) {
    return { externalRequests: 0, badSources: [...transformed.keys()],
      errors: [err('EXPORT_CYCLE', 'runtime modules have an import cycle')] };
  }
  const unresolved = [];
  const unresolvedBad = new Set();
  for (const [name, result] of transformed) {
    for (const dep of result.deps) {
      if (!transformed.has(dep)) {
        unresolved.push(`${name} -> ${dep}`);
        unresolvedBad.add(name); unresolvedBad.add(dep);
      }
    }
    for (const { dep, exported } of result.imports) {
      const target = transformed.get(dep);
      if (target && !target.exportMap.has(exported)) {
        unresolved.push(`${name} -> ${dep}.${exported}`);
        unresolvedBad.add(name); unresolvedBad.add(dep);
      }
    }
  }
  if (unresolved.length) {
    return { externalRequests: 0, badSources: [...unresolvedBad],
      errors: [err('EXPORT_MISSING_RUNTIME',
        `unresolved ${unresolved.length} ` +
          `import${unresolved.length === 1 ? '' : 's'}: ${unresolved.join(', ')}`)] };
  }
  const findings = [];
  scanExternalCss(css, findings);
  for (const name of ordered) scanExternal(provided.get(name), `module "${name}"`, findings);
  if (findings.length) {
    const bad = new Set();
    for (const f of findings) {
      const m = f.match(/^(?:css|module "([^"]+)"):/);
      if (m) bad.add(m[1] ?? 'css');
    }
    return { externalRequests: findings.length, badSources: [...bad],
      errors: [err(
        'EXPORT_EXTERNAL_REF',
        `export would load ${findings.length} external ` +
          `resource${findings.length === 1 ? '' : 's'}: ${findings.join('; ')}`)] };
  }
  const urlWarnings = [];
  for (const name of ordered) {
    if (/https?:\/\//.test(provided.get(name))) urlWarnings.push({
      code: 'EXTERNAL_URL_TEXT', path: name,
      message: `module "${name}" contains a URL in text/comments (loads nothing)`,
    });
  }
  if (/https?:\/\//.test(css)) urlWarnings.push({
    code: 'EXTERNAL_URL_TEXT', path: 'css',
    message: 'css contains a URL in text/comments (loads nothing)',
  });
  const shrunk = shrinkRuntime(transformed, lang);
  const moduleCode = ordered.filter((name) => shrunk.has(name))
    .map((name) => {
      const { code, exportEntries } = shrunk.get(name);
      return `__kheluma_modules[${JSON.stringify(name)}]=(()=>{` +
        escapeInlineJs(minifyJs(code)) +
        `\nreturn{${exportEntries.join(',')}}})();`;
    }).join('\n');
  return { moduleCode, urlWarnings,
    styleCss: escapeInlineCss(minifyCss(pruneExportCss(css))),
    bootstrapCode: escapeInlineJs(minifyJs(
      specializeBootstrap(khelumaExportBootstrap.toString(), lang))) };
}
function sfxFunctionForm(code, decls, local, seen = new Set()) {
  if (!local || seen.has(local)) return null;
  seen.add(local);
  const joined = tokenizeJs(code).map((t) => t.text).join(' ');
  const n = local.replace(/\$/g, '\\$');
  if (new RegExp(`(?<!const |let |var |function |\\. |\\?\\. )\\b${n} ` +
      `(?:=|\\+=|-=|\\*=|/=|%=|\\*\\*=|&&=|\\|\\|=|\\?\\?=|\\+\\+|--)`)
      .test(joined) ||
      new RegExp(`(?:\\+\\+|--) ${n}\\b`).test(joined)) return null;
  const decl = decls.find((d) => d.name === local);
  if (!decl) return null;
  const text = code.slice(decl.start, decl.end);
  if (decl.kind === 'function') {
    return /^\s*(?:async\s|function\s*\*)/.test(text) ? null : decl;
  }
  if (decl.kind !== 'var' || !text.includes('=')) return null;
  const rhs = text.slice(text.indexOf('=') + 1).replace(/;\s*$/, '').trim();
  if (/^\([\s\S]*\)\s*\(\s*\)$/.test(rhs)) return null;
  if (/^(?:function\s*(?:[\w$]+\s*)?\(|\([^)]*\)\s*=>|[\w$]+\s*=>)/
    .test(rhs)) return decl;
  const alias = rhs.match(/^([\w$]+)$/);
  return alias ? sfxFunctionForm(code, decls, alias[1], seen) : null;
}
const SFX_METHODS = ['play', 'isMuted', 'setMuted'];
function sfxReturnValueOk(value) {
  const v = [...value];
  while (v.length && v.at(-1).text === ';') v.pop();
  if (!v.length) return false;
  const first = v[0];
  if (first.text === '(' && v.at(-1).text === ')') {
    return sfxReturnValueOk(v.slice(1, -1));
  }
  if (first.text !== '{') {
    return !['null', 'undefined', 'true', 'false', '['].includes(first.text) &&
      !['number', 'string', 'template'].includes(first.kind) &&
      !(first.text === 'Promise' && v[1]?.text === '.');
  }
  const keys = new Set();
  let depth = 0;
  for (let k = 0; k < v.length; k++) {
    const t = v[k];
    const prev = v[k - 1]?.text;
    if (depth === 1 && (t.text === '...' ||
        (t.text === '[' && (prev === '{' || prev === ',')))) return true;
    if (t.kind === 'punct') {
      const d = DEPTH_DELTA[t.text];
      if (d) depth += d[0] + d[1] + d[2];
      continue;
    }
    const next = v[k + 1]?.text;
    if (depth !== 1 || !['word', 'string'].includes(t.kind) ||
        ![':', '(', ',', '}'].includes(next) ||
        !['{', ',', 'get', 'set', 'async'].includes(prev)) continue;
    const key = t.kind === 'string' ? t.text.slice(1, -1) : t.text;
    keys.add(key);
    const val = v[k + 2];
    if (next === ':' && SFX_METHODS.includes(key) && val &&
        (['null', 'undefined', 'true', 'false', '{', '[']
          .includes(val.text) ||
          ['number', 'string', 'template'].includes(val.kind))) return false;
  }
  return SFX_METHODS.every((k) => keys.has(k));
}
function sfxReturnOk(code, decl) {
  const text = code.slice(decl.start, decl.end);
  const tokens = tokenizeJs(text);
  const fnBody = decl.kind === 'function' || /=\s*function\b/.test(text);
  let arrow = -1;
  let body = -1;
  let paren = 0;
  let bracket = 0;
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k].text;
    if (t === '(') paren++;
    else if (t === ')') paren--;
    else if (t === '[') bracket++;
    else if (t === ']') bracket--;
    else if (!paren && !bracket && t === '=>' && arrow === -1) arrow = k;
    else if (!paren && !bracket && t === '{') {
      if (fnBody || arrow !== -1) body = k;
      break;
    }
  }
  if (decl.kind !== 'function' && arrow !== -1 &&
      tokens[arrow + 1]?.text !== '{') {
    return sfxReturnValueOk(tokens.slice(arrow + 1));
  }
  if (body === -1) return false;
  let depth = 0;
  let sawReturn = false;
  for (let k = body; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.kind === 'punct') {
      const d = DEPTH_DELTA[t.text];
      if (d) depth += d[0] + d[1] + d[2];
      continue;
    }
    if (t.text !== 'return' || depth !== 1) continue;
    sawReturn = true;
    const value = [];
    let inner = 0;
    for (let m = k + 1; m < tokens.length; m++) {
      const tok = tokens[m];
      if (!inner && (tok.text === ';' || tok.text === '}')) break;
      if (tok.kind === 'punct') {
        const d = DEPTH_DELTA[tok.text];
        if (d) inner += d[0] + d[1] + d[2];
      }
      value.push(tok);
    }
    if (value[0]?.newlineBefore || !sfxReturnValueOk(value)) return false;
  }
  return sawReturn;
}
function sfxUsable(provided) {
  const source = provided.get('sfx');
  if (typeof source !== 'string' || !sourceBalanced(source)) return false;
  const findings = [];
  scanExternal(source, 'sfx', findings);
  if (findings.length) return false;
  const r = transformModule('sfx', source);
  if (!r || r.error || !r.exportMap.has('createSfx')) return false;
  if (r.deps.some((d) => d === 'sfx' || !MODULE_ORDER.includes(d) ||
      !provided.has(d))) return false;
  if (!r.imports.every(({ dep, exported }) => {
    const t = transformModule(dep, provided.get(dep));
    return !t.error && t.exportMap.has(exported);
  })) return false;
  const code = `${r.code}\n;`;
  if (!pureModule(code)) return false;
  const { decls } = topDecls(code);
  const names = decls.map((d) => d.name);
  if (new Set(names).size !== names.length) return false;
  const decl = sfxFunctionForm(code, decls, r.exportMap.get('createSfx'));
  if (!decl || !sfxReturnOk(code, decl)) return false;
  return !r.exportMap.has('soundForEvent') ||
    !!sfxFunctionForm(code, decls, r.exportMap.get('soundForEvent'));
}
function cssUsable(css) {
  if (typeof css !== 'string') return false;
  if (css.replace(/^[\s\ufeff\u200b-\u200d]+/, '').startsWith('<')) {
    return false;
  }
  const bare = css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  return /[^{}]+\{[^{}]*:[^{}]*\}/.test(bare);
}
let bundleCache = null;
function runtimeBundle(provided, css, lang) {
  const entries = [...provided.entries()];
  const hit = bundleCache && bundleCache.css === css &&
    bundleCache.lang === lang &&
    bundleCache.entries.length === entries.length &&
    bundleCache.entries.every(([n, src], i) =>
      n === entries[i][0] && src === entries[i][1]);
  if (!hit) {
    bundleCache = { css, lang, entries,
      bundle: buildRuntimeBundle(provided, css, lang) };
  }
  return bundleCache.bundle;
}
export function formatKb(bytes) {
  const n = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) {
    const kb = (n / 1024).toFixed(n < 100 * 1024 ? 1 : 0);
    if (Number(kb) < 1024) return `${kb} KB`;
  }
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
export function exportFilename(game) {
  const name =
    game && typeof game === 'object' && !Array.isArray(game) ? game.name : undefined;
  return gameFilename(name).replace(/\.json$/, '.html');
}
export function buildExportHtml(game, runtimeSources = {}, options = {}) {
  const filename = exportFilename(game);
  const opts = typeof options === 'string' ? { lang: options }
    : options && typeof options === 'object' ? options : {};
  const lang = normalizeExportLang(
    opts.lang ?? (runtimeSources && typeof runtimeSources === 'object'
      ? runtimeSources.lang : undefined)
  );
  const ui = EXPORT_UI[lang];
  let degraded = []; // Task 321
  const fail = (errors, warnings = [], externalRequests = 0, badSources = []) => ({
    ok: false,
    html: null,
    bytes: 0,
    overCap: false,
    lang,
    degraded,
    badSources: [...badSources], // Task 326+332
    sizeReport: { hi: '', en: '', hinglish: '' },
    externalRequests,
    filename,
    errors,
    warnings,
  });
  const { ok, errors } = validateGame(game);
  if (!ok) return fail(errors);
  const { game: clean, warnings } = sanitizeGame(game);
  const sources =
    runtimeSources && typeof runtimeSources === 'object' ? runtimeSources : {};
  const jsModules =
    sources.jsModules && typeof sources.jsModules === 'object' ? sources.jsModules : {};
  const provided = new Map();
  for (const [key, source] of Object.entries(jsModules)) {
    if (typeof source !== 'string') continue;
    const name = normalizeModuleName(key);
    const head = source.trimStart();
    if (MODULE_ORDER.includes(name) && (!head || head.startsWith('<'))) continue;
    provided.set(name, source);
  }
  let runtimeChars = typeof sources.css === 'string' ? sources.css.length : 0;
  for (const source of provided.values()) runtimeChars += source.length;
  if (runtimeChars > EXPORT_MAX_RUNTIME_CHARS) {
    return fail(
      [
        err(
          'EXPORT_TOO_LARGE',
          `runtime sources exceed ${EXPORT_MAX_RUNTIME_CHARS} chars`
        ),
      ],
      warnings,
      0,
      ['css', ...provided.keys()] // Task 326
    );
  }
  if (!sfxUsable(provided)) {
    provided.delete('sfx');
    degraded.push('sfx');
  }
  const cssOk = cssUsable(sources.css);
  if (!cssOk) degraded.push('css');
  const missing = EXPORT_REQUIRED_MODULES.filter((name) => !provided.has(name));
  if (missing.length) {
    return fail(
      [
        err(
          'EXPORT_MISSING_RUNTIME',
          `missing ${missing.length} runtime module ` +
            `source${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}`
        ),
      ],
      warnings
    );
  }
  const cssFindings = [];
  if (typeof sources.css === 'string') scanExternalCss(sources.css, cssFindings);
  const css = cssOk || cssFindings.length
    ? sources.css : FALLBACK_CSS;
  const bundle = runtimeBundle(provided, css, lang);
  if (bundle.errors) {
    return fail(bundle.errors.map((e) => ({ ...e })), warnings,
      bundle.externalRequests, bundle.badSources ?? []);
  }
  warnings.push(...bundle.urlWarnings.map((w) => ({ ...w })));
  for (const name of degraded) warnings.push({
    code: `EXPORT_DEGRADED_${name.toUpperCase()}`, path: name,
    message: `exported file degraded: ${name} missing or broken`,
  });
  const moduleCode = bundle.moduleCode;
  const gameJson = escapeJsonForScript(JSON.stringify(clean));
  const title = escapeHTML(clean.name);
  const script = [
    '"use strict";',
    `const __KHELUMA_GAME__ = ${gameJson};`,
    'const __kheluma_modules={};',
    moduleCode,
    `(${bundle.bootstrapCode})(${JSON.stringify(lang)});`,
  ].join('\n');
  const html = [
    '<!DOCTYPE html>',
    `<html lang="${ui.htmlLang}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; media-src \'none\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title} — ${escapeHTML(ui.titleBrand)}</title>`,
    `<meta name="description" content="${escapeHTML(ui.meta)}">`,
    `<style>${bundle.styleCss}${EXPORT_CSS}</style>`,
    '</head>',
    '<body>',
    '<header>',
    `<h1 lang="${nameLang(clean.name, lang)}">${title}</h1>`,
    `<p class="descriptor"><span lang="en">${escapeHTML(ui.descriptorLine.split(' · ')[0])}</span> · ${escapeHTML(ui.descriptorLine.split(' · ').slice(1).join(' · '))}</p>`,
    '</header>',
    '<main>',
    `<canvas id="game" width="1024" height="448" role="img" tabindex="0" aria-describedby="help" aria-label="${escapeHTML(ui.canvasAria)}"></canvas>`,
    '<div id="card" hidden aria-live="polite"></div>',
    '<p id="status" role="status" aria-live="polite"></p>',
    '<div class="export-bar">',
    `<button id="restart" type="button">${escapeHTML(ui.restart)}</button>`,
    `<button id="mute" type="button" aria-pressed="false" aria-label="${escapeHTML(ui.sound)}">🔊</button>`,
    '</div>',
    '<div id="touch"></div>',
    `<p class="help" id="help">${escapeHTML(ui.help)}</p>`,
    '</main>',
    '<footer>',
    `<p>${escapeHTML(ui.footer)}</p>`,
    '</footer>',
    '<script>',
    script,
    '</script>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
  const bytes = byteLength(html);
  const overCap = bytes > EXPORT_MAX_BYTES;
  if (overCap) {
    warnings.push({
      code: 'EXPORT_OVER_CAP',
      path: '',
      message: `export is ${formatKb(bytes)}, over the ${formatKb(EXPORT_MAX_BYTES)} cap`,
    });
  }
  return {
    ok: true,
    html,
    bytes,
    overCap,
    lang,
    degraded,
    badSources: [],
    sizeReport: {
      hi: `फ़ाइल का आकार: ${formatKb(bytes)} (सीमा ${formatKb(EXPORT_MAX_BYTES)}) · बाहर से लोड: 0 · इंटरनेट के बिना चलेगी${overCap ? ' · ⚠️ सीमा से बड़ी है' : ''}`,
      en: `File size: ${formatKb(bytes)} (cap ${formatKb(EXPORT_MAX_BYTES)}) · External requests: 0 · Plays offline${overCap ? ' · ⚠️ over cap' : ''}`,
      hinglish: `File ka size: ${formatKb(bytes)} (seema ${formatKb(EXPORT_MAX_BYTES)}) · Bahar se load: 0 · Internet ke bina chalegi${overCap ? ' · ⚠️ seema se badi hai' : ''}`,
    },
    externalRequests: 0,
    filename,
    errors: [],
    warnings,
  };
}