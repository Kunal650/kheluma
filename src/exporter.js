// Kheluma single-file HTML export (Tasks 22/33/51). Player lang
// follows lang param (hi/en/hinglish); runtime minified at export.
// buildExportHtml(game, runtimeSources) -> ONE .html, plays
import { validateGame } from './schema.js';
import { sanitizeGame, gameFilename } from './transfer.js';
import { escapeHTML } from './signboard.js';

export const EXPORT_MAX_BYTES = 2 * 1024 * 1024;
/**
 * Hard cap on total runtime source (css + jsModules) accepted for
 * minification. The real player runtime is ~150 KB; anything near
 * this cap is not a Kheluma runtime and must not hang the exporter.
 */
export const EXPORT_MAX_RUNTIME_CHARS = 8 * 1024 * 1024;

/** Languages the exported player UI can speak. Hindi is the fallback. */
export const EXPORT_LANGS = ['hi', 'en', 'hinglish'];

/** Unknown/missing lang -> 'hi' (Hindi-first, never throws). */
export function normalizeExportLang(lang) {
  return EXPORT_LANGS.includes(lang) ? lang : 'hi';
}

const EXPORT_UI = {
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
/** Modules the standalone player needs. `sfx` is optional. */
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

/** 'src/sim.js' | './sim.js' | 'sim.js' | 'sim' -> 'sim' */
function normalizeModuleName(name) {
  return String(name).split('/').pop().replace(/\.m?js$/, '');
}

const IMPORT_FROM_RE = /^\s*import\s+(.+?)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/;
const IMPORT_SIDE_EFFECT_RE = /^\s*import\s+(['"])([^'"]+)\1\s*;?\s*$/;
const EXPORT_DECL_RE =
  /^(\s*)export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/;
const EXPORT_LIST_RE =
  /^\s*export\s*\{([^}]*)\}\s*(?:from\s+(['"])([^'"]+)\2)?\s*;?\s*$/;

/** Parse '{ a, b as c }' into [{ local, exported }] (import direction). */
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

/**
 * Transform one ES module source into registry-IIFE body code.
 * Returns { code, deps, exports } or { error }.
 */
function transformModule(name, source) {
  const lines = source.split('\n');
  const out = [];
  const deps = [];
  const exportEntries = []; // "exported: local" strings for the return object
  const unsupported = (what) => ({
    error: err(
      'EXPORT_UNSUPPORTED_SOURCE',
      `module "${name}": ${what} is not supported in single-file export`
    ),
  });

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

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
      const pairs = parseBindings(trimmed).map(({ first, second }) =>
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

    if (/^\s*export\s+default\b/.test(line)) return unsupported('default export');
    const exportList = line.match(EXPORT_LIST_RE);
    if (exportList) {
      const [, list, , specifier] = exportList;
      if (specifier) {
        const dep = normalizeModuleName(specifier);
        deps.push(dep);
        for (const { first, second } of parseBindings(`{${list}}`)) {
          exportEntries.push(
            `${second}: __kheluma_modules[${JSON.stringify(dep)}].${first}`
          );
        }
      } else {
        for (const { first, second } of parseBindings(`{${list}}`)) {
          exportEntries.push(first === second ? first : `${second}: ${first}`);
        }
      }
      continue;
    }
    const exportDecl = line.match(EXPORT_DECL_RE);
    if (exportDecl) {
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
    if (depth === 0 && /(^|[=(:,]\s*)await\s/.test(line.trim())) {
      return unsupported('top-level await');
    }
    for (const ch of line) {
      if (ch === '{') depth++;
      else if (ch === '}') depth = Math.max(0, depth - 1);
    }
  }

  return { code: body, deps, exportEntries };
}

/** Topological order (deps first); deterministic tie-break. Null on cycle. */
function orderModules(transformed) {
  const rank = (name) => {
    const idx = MODULE_ORDER.indexOf(name);
    return idx >= 0 ? idx : MODULE_ORDER.length;
  };
  const names = [...transformed.keys()].sort(
    (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)
  );
  const ordered = [];
  const state = new Map(); // name -> 'visiting' | 'done'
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
  { re: /@import\b/, what: '@import' },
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

/** Escape a JSON text for safe embedding inside an inline <script>. */
function escapeJsonForScript(json) {
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Neutralise script/style breakout sequences inside inlined sources.
 * '<\/script' inside a JS string/regex/comment means exactly '</script',
 * so behaviour is unchanged; in CSS strings '\/' is an escaped '/'.
 */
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
  /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?(?:[eE][+-]?[0-9_]+)?|\.[0-9_]+(?:[eE][+-]?[0-9_]+)?)n?/;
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
    if (src[j] === '\n') return j; // unterminated: stop, copy verbatim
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

/** i is just after '${'; returns the index just after the matching '}'. */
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

/** Space needed between two tokens so joining cannot re-tokenize? */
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
  return '';
}

/** Separator between two tokens: '\n', ' ' or '' (see rules above). */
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

function minifyJs(source) {
  const src = String(source);
  const tokens = [];
  const braceStack = []; // 'block' | 'object' per open '{'
  let pendingNewline = false;
  let prev = null;
  let i = 0;
  const push = (text, kind, extra) => {
    const tok = { text, kind, newlineBefore: pendingNewline, ...extra };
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
    return false; // string/template/regex/number: division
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
      continue; // the newline itself is handled as whitespace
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
    if (/[A-Za-z_$]/.test(c) || c.charCodeAt(0) >= 128) {
      let j = i + 1;
      while (j < src.length &&
             (/[A-Za-z0-9_$]/.test(src[j]) || src.charCodeAt(j) >= 128)) j++;
      push(src.slice(i, j), 'word');
      i = j;
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const text = src.slice(i).match(NUMBER_RE)[0];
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

  let out = '';
  for (let k = 0; k < tokens.length; k++) {
    if (k > 0) out += minifySeparator(tokens[k - 1], tokens[k]);
    out += tokens[k].text;
  }
  return out;
}

/**
 * Conservative CSS minifier: comments out, whitespace collapsed,
 * spaces around { } ; , > ~ and after ':' dropped, last ';' before
 * '}' dropped.
 * Strings and url(...) are copied verbatim; spaces around + / -
 * (calc) and before '(' (@media ... and (...)) are kept.
 */
function minifyCss(source) {
  const src = String(source);
  let out = '';
  let i = 0;
  let pendingSpace = false;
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
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      pendingSpace = true; // a comment still separates tokens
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
    emit(c);
    i++;
  }
  return out.trim();
}

function khelumaExportBootstrap(exportLang) {
  var M = __kheluma_modules;
  var game = __KHELUMA_GAME__;
  var lang = exportLang === 'en' || exportLang === 'hinglish' ? exportLang : 'hi';
  var FALLBACK = {
    hi: { score: 'सिक्के', won: '🎉 मंज़िल मिल गई!', dead: '💥 ओह! फिर कोशिश करो', restart: '🔁 फिर से शुरू करो', sound: 'आवाज़' },
    en: { score: 'Coins', won: '🎉 You reached the goal!', dead: '💥 Ouch! Try again', restart: '🔁 Restart', sound: 'Sound' },
    hinglish: { score: 'Sikke', won: '🎉 Manzil mil gayi!', dead: '💥 Oh! Phir koshish karo', restart: '🔁 Phir se shuru karo', sound: 'Awaaz' },
  };
  var S = {};
  var bundled = (M.strings && M.strings.STRINGS && M.strings.STRINGS[lang]) || {};
  for (var fk in FALLBACK[lang]) S[fk] = FALLBACK[lang][fk];
  for (var bk in bundled) S[bk] = bundled[bk];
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
  }
  var muteBtn = doc.getElementById('mute');
  if (muteBtn) {
    if (!sfx) muteBtn.hidden = true;
    else {
      var syncMute = function () {
        muteBtn.textContent = sfx.isMuted() ? '🔇' : '🔊';
        muteBtn.setAttribute('aria-label', S.sound);
        muteBtn.setAttribute('aria-pressed', String(sfx.isMuted()));
      };
      muteBtn.addEventListener('click', function () {
        sfx.setMuted(!sfx.isMuted());
        syncMute();
      });
      syncMute();
    }
  }

  var musicStarted = false;
  function startGameMusic() {
    if (musicStarted || !sfx || !sfx.startMusic) return;
    var st = game.settings || {};
    if (st.music && st.music !== 'none') {
      if (sfx.startMusic(st.music, typeof st.musicVolume === 'number' ? st.musicVolume : 0.6)) {
        musicStarted = true;
      }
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
      if (sfx && sfx.setMusicVolume) sfx.setMusicVolume(Number(volEl.value) / 100);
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

  function hideCard() {
    if (cardEl) { cardEl.hidden = true; cardEl.innerHTML = ''; }
    cardOpen = false;
  }
  function showCard(html) {
    if (!cardEl) return;
    cardEl.innerHTML = localizeChrome(html);
    cardEl.hidden = false;
    cardOpen = true;
    var btn = cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]');
    if (btn) btn.addEventListener('click', hideCard);
  }
  function hud() {
    if (M.sim.endTextFor) {
      var end = M.sim.endTextFor(sim, { won: S.won, dead: S.dead });
      if (end) return end;
    } else if (sim.won) return S.won;
    else if (sim.dead) return S.dead;
    if (M.sim.hudText) return M.sim.hudText(sim, { score: S.score });
    var time = sim.timeLeft === null || sim.timeLeft === undefined
      ? '' : ' · ⏱ ' + Math.ceil(sim.timeLeft);
    return S.score + ': ' + sim.score + ' · ❤️ ' + (sim.lives == null ? 3 : sim.lives) + time;
  }
  function draw() {
    M.renderer.drawGame(ctx, sim.game, sim, viewport, { freshStats: true });
    status.textContent = hud();
  }
  function handleEvents() {
    var events = sim.events || [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (sfx && M.sfx.soundForEvent) {
        var sound = M.sfx.soundForEvent(ev.type);
        if (sound) sfx.play(sound);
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
      var text = lang === 'en'
        ? sim.pendingText.textEn || sim.pendingText.textHi
        : sim.pendingText.textHi || sim.pendingText.textEn;
      if (text) showCard(M.signboard.signboardCardHTML({ id: 'rule-text', text: text, lang: lang }, lang));
      sim.pendingText = null;
    }
    if (sim.pendingSound) {
      if (sfx) sfx.play(sim.pendingSound);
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
    acc += Math.min(0.1, (now - last) / 1000);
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

function formatKb(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(bytes < 100 * 1024 ? 1 : 0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Safe download filename for the exported game: '<slug>.html'. */
export function exportFilename(game) {
  const name =
    game && typeof game === 'object' && !Array.isArray(game) ? game.name : undefined;
  return gameFilename(name).replace(/\.json$/, '.html');
}

/**
 * Build a single-file playable HTML export.
 *   buildExportHtml(game, { css, jsModules: { name: source, ... } }, { lang })
 * `lang` ('hi' | 'en' | 'hinglish', default/fallback 'hi') sets the
 * exported player's UI language: static chrome, HUD, touch labels,
 * signboard/rule cards (game text picks textEn for 'en', else textHi).
 * It may also be passed as runtimeSources.lang, or as a bare string
 * third argument; the options argument wins. Coordinator wiring:
 * pass the editor's current lang, e.g. buildExportHtml(game, sources,
 * { lang }) — and show sizeReport[lang] (hinglish included).
 * Returns { ok, html, bytes, overCap, lang, sizeReport: {hi,en,hinglish},
 *           externalRequests, filename, errors, warnings }.
 * - `bytes` is the UTF-8 byte length of `html`; `sizeReport` is a
 *   ready-to-show hi/en/hinglish line (size vs 2 MiB cap, 0 external requests,
 *   offline). Over-cap exports return ok:true, overCap:true + warning.
 * - Invalid game / missing or unsupported runtime / external-loading
 *   constructs return ok:false, html:null, named error codes:
 *   schema codes, EXPORT_MISSING_RUNTIME, EXPORT_UNSUPPORTED_SOURCE,
 *   EXPORT_EXTERNAL_REF, EXPORT_CYCLE.
 * - The embedded game is the sanitised form (transfer.js).
 */
export function buildExportHtml(game, runtimeSources = {}, options = {}) {
  const filename = exportFilename(game);
  const opts = typeof options === 'string' ? { lang: options }
    : options && typeof options === 'object' ? options : {};
  const lang = normalizeExportLang(
    opts.lang ?? (runtimeSources && typeof runtimeSources === 'object'
      ? runtimeSources.lang : undefined)
  );
  const ui = EXPORT_UI[lang];
  const fail = (errors, warnings = [], externalRequests = 0) => ({
    ok: false,
    html: null,
    bytes: 0,
    overCap: false,
    lang,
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
    if (typeof source === 'string') provided.set(normalizeModuleName(key), source);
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
      warnings
    );
  }
  const missing = EXPORT_REQUIRED_MODULES.filter((name) => !provided.has(name));
  if (missing.length) {
    return fail(
      [
        err(
          'EXPORT_MISSING_RUNTIME',
          `missing runtime module source(s): ${missing.join(', ')}`
        ),
      ],
      warnings
    );
  }

  const transformed = new Map();
  for (const [name, source] of provided) {
    const result = transformModule(name, source);
    if (result.error) return fail([result.error], warnings);
    transformed.set(name, result);
  }
  const unresolved = [];
  for (const [name, result] of transformed) {
    for (const dep of result.deps) {
      if (!transformed.has(dep)) unresolved.push(`${name} -> ${dep}`);
    }
  }
  if (unresolved.length) {
    return fail(
      [err('EXPORT_MISSING_RUNTIME', `unresolved import(s): ${unresolved.join(', ')}`)],
      warnings
    );
  }
  const ordered = orderModules(transformed);
  if (!ordered) {
    return fail([err('EXPORT_CYCLE', 'runtime modules have an import cycle')], warnings);
  }

  const css =
    typeof sources.css === 'string' && sources.css.trim() ? sources.css : FALLBACK_CSS;

  const findings = [];
  scanExternal(css, 'css', findings);
  for (const name of ordered) scanExternal(provided.get(name), `module "${name}"`, findings);
  if (findings.length) {
    return fail(
      [
        err(
          'EXPORT_EXTERNAL_REF',
          `export would load external resources: ${findings.join('; ')}`
        ),
      ],
      warnings,
      findings.length
    );
  }
  for (const name of ordered) {
    if (/https?:\/\//.test(provided.get(name))) {
      warnings.push({
        code: 'EXTERNAL_URL_TEXT',
        path: name,
        message: `module "${name}" contains a URL in text/comments (loads nothing)`,
      });
    }
  }
  if (/https?:\/\//.test(css)) {
    warnings.push({
      code: 'EXTERNAL_URL_TEXT',
      path: 'css',
      message: 'css contains a URL in text/comments (loads nothing)',
    });
  }

  const moduleCode = ordered
    .map((name) => {
      const { code, exportEntries } = transformed.get(name);
      return (
        `__kheluma_modules[${JSON.stringify(name)}]=(()=>{"use strict";` +
        escapeInlineJs(minifyJs(code)) +
        `\nreturn{${exportEntries.join(',')}};})();`
      );
    })
    .join('\n');

  const gameJson = escapeJsonForScript(JSON.stringify(clean));
  const title = escapeHTML(clean.name);
  const script = [
    '"use strict";',
    `const __KHELUMA_GAME__ = ${gameJson};`,
    'const __kheluma_modules={};',
    moduleCode,
    `(${escapeInlineJs(minifyJs(khelumaExportBootstrap.toString()))})(${JSON.stringify(lang)});`,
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
    `<style>${escapeInlineCss(minifyCss(css))}${EXPORT_CSS}</style>`,
    '</head>',
    '<body>',
    '<header>',
    `<h1>${title}</h1>`,
    `<p class="descriptor">${escapeHTML(ui.descriptorLine)}</p>`,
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
