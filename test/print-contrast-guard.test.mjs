// Wave 35 Task 238: print contrast guard — SAB HTML pages.
// Wave 36 Task 243: pages + linked CSS auto-discovery.
// Wave 37 Task 248: CSS kinare (edge cases) — asal parser.
//
// Wave 37 mein jaancha gaya ki purana regex guard kin raaston
// se dhokha kha sakta tha, aur har chhed synthetic case se
// saabit karke band kiya gaya (neeche ke synthetic tests):
//   - @media (prefers-color-scheme: dark) / all / only print /
//     screen,print / not screen / @supports ke andar ke rang
//     purana guard dekhta hi nahi tha (dark-mode rang print
//     mein leak ho sakta tha).
//   - Named/rgb/hsl/alpha-hex rang, Bade-akshar property
//     (COLOR:), transparent text, -webkit-text-fill-color,
//     opacity se faded text — sab adrishya the.
//   - CSS variable: --ink2 (ank wala naam), print mein var
//     ki nayi paribhasha, scoped var shadow, bina-paribhasha
//     var — sab nikal jaate the.
//   - Screen !important print override ko hara deta hai, aur
//     print block ke BAAD wala screen rule bhi — purana guard
//     sirf override ki maujoodgi dekhta tha, cascade nahi.
//   - Inline style single-quote/unquoted/entity/named/var
//     roop mein adrishya tha.
//   - @import comment-trick (@import/*c*/"x.css") aur bina
//     semicolon wala @import fail-closed jaanch se nikal
//     jaata tha; local @import ab asal mein resolve hokar
//     jaancha jaata hai, bahari ab bhi fail-closed hai.
//   - Nested rules (& / andar wala selector) aur string ke
//     andar "}" purane regex ko tod dete the.
//   - background-color override gradient background-image ko
//     nahi hatata — ab dono family alag jaanchi jaati hain.
// Asal page par mila ek leak: button:disabled opacity .45
// index/verify print mein faded chhapta (styles.css print
// mein opacity:1 joda gaya); tracker/backup mein woh button
// print-hidden container mein hai (allowlist mein joda).
// color-scheme: light ab har page par pinned hai (styles.css,
// pilot-pack, scorecard-tally mein joda; baaki par tha).
//
// Mapdand Wave 34/35 wala hi hai: text >= 7:1, border/lakeer
// >= 4.5:1, background sirf safed (ek apvaad: .bar-fill kaala
// + print-color-adjust exact, kyunki ginti/status shabd mein
// bhi likhi hai). Background graphics band hon to safed text
// safed kagaz par gayab hota hai — isiliye text ka rang
// background se alag, safed kagaz ke saapeksh naapa jaata hai.
//
// Ye SIM hai, asal print nahi: toner, kagaz, printer-PC ki
// Hindi font aur ek-page fit kagaz par hi sach honge — asal
// print abhi UNTESTED hai, note
// docs/PRINT-GUARD-CSS-WAVE37.md mein hai. Users 0,
// revenue ₹0. Guard PASS hone se print PASS nahi hota.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync, readdirSync, mkdtempSync, mkdirSync,
  writeFileSync, rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (p, base = root) => readFileSync(new URL(p, base), 'utf8');

// hidden: print mein chhupe hisse ke selector -> chhupane wala
// container. Test jaanchta hai ki container sach mein print
// mein display:none hai (ya HTML mein no-print class hai),
// taaki allowlist jhoothi na ban jaye.
//
// Ye sirf OVERRIDE hai, guard ki soochi nahi: page yahan na ho
// to bhi auto-discovery use guard mein laata hai (neeche).
const PAGE_OVERRIDES = [
  {
    file: 'pilot-backup.html',
    hidden: {
      button: '.row',
      'button.primary': '.row',
      'button:disabled': '.row',
      '.langs button': '.langs',
      '.langs button[aria-pressed="true"]': '.langs',
      'input[type="file"]': 'input[type="file"]',
    },
  },
  { file: 'pilot-day-checklist.html', hidden: { '.toolbar button': '.no-print' }, ticks: true },
  { file: 'pilot-invite.html', hidden: { '.toolbar button': '.no-print' } },
  { file: 'pilot-pack.html', hidden: {}, checkbox: 'ul.check input[type="checkbox"]' },
  { file: 'pilot-phone-checklist.html', hidden: { '.toolbar button': '.no-print' }, ticks: true },
  { file: 'pilot-score-sheet.html', hidden: { '.toolbar button': '.no-print' }, ticks: true },
  { file: 'pilot-time-tracker.html', hidden: { 'button:disabled': '.no-print' } },
  { file: 'poster.html', hidden: { '.toolbar button': '.no-print' } },
  {
    file: 'print-qr.html',
    hidden: {
      '.controls': '.no-print',
      '.controls textarea': '.no-print',
      '.controls button': '.no-print',
    },
  },
  { file: 'sample-pack.html', hidden: {} },
  { file: 'scorecard-tally.html', hidden: {}, checkbox: '.phone-check input[type="checkbox"]' },
];

// Auto-discovery: repo ki har .html file, subfolder samet
// (node_modules/.git chhod kar — woh hamari pages nahi hain).
// Nayi page jude to ye soochi apne aap badh jaati hai.
function discoverHtmlFiles(base = root, prefix = '') {
  const found = [];
  for (const entry of readdirSync(new URL(prefix || '.', base), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      found.push(...discoverHtmlFiles(base, `${prefix}${entry.name}/`));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      found.push(`${prefix}${entry.name}`);
    }
  }
  return found.sort();
}

const OVERRIDE_BY_FILE = new Map(PAGE_OVERRIDES.map((p) => [p.file, p]));
const PAGES = discoverHtmlFiles().map((file) => ({
  hidden: {},
  ...OVERRIDE_BY_FILE.get(file),
  file,
}));

// ---------- Rang naap ----------
// Alpha wala rang safed kagaz par composite karke naapa
// jaata hai (background graphics band = kagaz hi background).
function contrastRgb(r, g, b, a = 1) {
  const lin = (c) => {
    const v = (a * c + (1 - a) * 255) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (lum + 0.05);
}
function contrastVsWhite(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return contrastRgb(r, g, b);
}
const isWhiteRgb = ({ r, g, b, a }) =>
  a < 0.02 ||
  [r, g, b].every((c) => a * c + (1 - a) * 255 >= 254);

// CSS ke 148 named rang (CSS Color 4).
const NAMED = Object.fromEntries(
  ('aliceblue:F0F8FF antiquewhite:FAEBD7 aqua:00FFFF aquamarine:7FFFD4 azure:F0FFFF beige:F5F5DC bisque:FFE4C4 black:000000 blanchedalmond:FFEBCD blue:0000FF blueviolet:8A2BE2 brown:A52A2A burlywood:DEB887 cadetblue:5F9EA0 chartreuse:7FFF00 chocolate:D2691E coral:FF7F50 cornflowerblue:6495ED cornsilk:FFF8DC crimson:DC143C cyan:00FFFF darkblue:00008B darkcyan:008B8B darkgoldenrod:B8860B darkgray:A9A9A9 darkgreen:006400 darkgrey:A9A9A9 darkkhaki:BDB76B darkmagenta:8B008B darkolivegreen:556B2F darkorange:FF8C00 darkorchid:9932CC darkred:8B0000 darksalmon:E9967A darkseagreen:8FBC8F darkslateblue:483D8B darkslategray:2F4F4F darkslategrey:2F4F4F darkturquoise:00CED1 darkviolet:9400D3 deeppink:FF1493 deepskyblue:00BFFF dimgray:696969 dimgrey:696969 dodgerblue:1E90FF firebrick:B22222 floralwhite:FFFAF0 forestgreen:228B22 fuchsia:FF00FF gainsboro:DCDCDC ghostwhite:F8F8FF gold:FFD700 goldenrod:DAA520 gray:808080 green:008000 greenyellow:ADFF2F grey:808080 honeydew:F0FFF0 hotpink:FF69B4 indianred:CD5C5C indigo:4B0082 ivory:FFFFF0 khaki:F0E68C lavender:E6E6FA lavenderblush:FFF0F5 lawngreen:7CFC00 lemonchiffon:FFFACD lightblue:ADD8E6 lightcoral:F08080 lightcyan:E0FFFF lightgoldenrodyellow:FAFAD2 lightgray:D3D3D3 lightgreen:90EE90 lightgrey:D3D3D3 lightpink:FFB6C1 lightsalmon:FFA07A lightseagreen:20B2AA lightskyblue:87CEFA lightslategray:778899 lightslategrey:778899 lightsteelblue:B0C4DE lightyellow:FFFFE0 lime:00FF00 limegreen:32CD32 linen:FAF0E6 magenta:FF00FF maroon:800000 mediumaquamarine:66CDAA mediumblue:0000CD mediumorchid:BA55D3 mediumpurple:9370DB mediumseagreen:3CB371 mediumslateblue:7B68EE mediumspringgreen:00FA9A mediumturquoise:48D1CC mediumvioletred:C71585 midnightblue:191970 mintcream:F5FFFA mistyrose:FFE4E1 moccasin:FFE4B5 navajowhite:FFDEAD navy:000080 oldlace:FDF5E6 olive:808000 olivedrab:6B8E23 orange:FFA500 orangered:FF4500 orchid:DA70D6 palegoldenrod:EEE8AA palegreen:98FB98 paleturquoise:AFEEEE palevioletred:DB7093 papayawhip:FFEFD5 peachpuff:FFDAB9 peru:CD853F pink:FFC0CB plum:DDA0DD powderblue:B0E0E6 purple:800080 rebeccapurple:663399 red:FF0000 rosybrown:BC8F8F royalblue:4169E1 saddlebrown:8B4513 salmon:FA8072 sandybrown:F4A460 seagreen:2E8B57 seashell:FFF5EE sienna:A0522D silver:C0C0C0 skyblue:87CEEB slateblue:6A5ACD slategray:708090 slategrey:708090 snow:FFFAFA springgreen:00FF7F steelblue:4682B4 tan:D2B48C teal:008080 thistle:D8BFD8 tomato:FF6347 turquoise:40E0D0 violet:EE82EE wheat:F5DEB3 white:FFFFFF whitesmoke:F5F5F5 yellow:FFFF00 yellowgreen:9ACD32')
    .split(' ')
    .map((pair) => {
      const [name, hex] = pair.split(':');
      return [name, {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      }];
    })
);

// Value mein se rang nikalo: hex (3/4/6/8), rgb/rgba,
// hsl/hsla, named, transparent, var() (resolver se).
// Jo rang guard naap nahi sakta (oklch, lab, color-mix,
// light-dark, system rang, bina-paribhasha var) woh
// unresolved mein aata hai — winner declaration mein ho to
// fail-closed ullanghan, chupchaap pass nahi.
const SYSTEM_COLORS = new Set([
  'canvas', 'canvastext', 'buttonface', 'buttontext',
  'buttonborder', 'field', 'fieldtext', 'highlight',
  'highlighttext', 'selecteditem', 'selecteditemtext',
  'mark', 'marktext', 'graytext', 'linktext', 'visitedtext',
  'activetext', 'accentcolor', 'accentcolortext',
]);
function extractColors(value, resolveVar, depth = 0) {
  const colors = [];
  const unresolved = [];
  let rest = ` ${value} `;
  const cut = (start, end) => { rest = `${rest.slice(0, start)} ${rest.slice(end)}`; };
  // String aur url(...) ke andar ka text rang nahi hai.
  rest = rest.replace(/"[^"]*"|'[^']*'/g, ' ');
  // var(...) — balanced, fallback samet.
  for (;;) {
    const m = /\bvar\s*\(/i.exec(rest);
    if (!m) break;
    const open = rest.indexOf('(', m.index);
    let d = 0; let j = open;
    for (; j < rest.length; j++) {
      if (rest[j] === '(') d++;
      else if (rest[j] === ')' && --d === 0) break;
    }
    const inner = rest.slice(open + 1, j);
    cut(m.index, Math.min(j + 1, rest.length));
    const comma = topLevelIndex(inner, ',');
    const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma === -1 ? null : inner.slice(comma + 1).trim();
    if (!/^--[a-zA-Z0-9_-]+$/.test(name) || depth > 8) {
      unresolved.push(`var(${inner.trim()})`);
      continue;
    }
    const resolved = resolveVar ? resolveVar(name) : null;
    if (resolved != null) {
      const sub = extractColors(resolved, resolveVar, depth + 1);
      colors.push(...sub.colors);
      unresolved.push(...sub.unresolved);
    } else if (fallback) {
      const sub = extractColors(fallback, resolveVar, depth + 1);
      colors.push(...sub.colors);
      unresolved.push(...sub.unresolved);
    } else {
      unresolved.push(`var(${name}) bina paribhasha`);
    }
  }
  // Naap-na-sakne wale rang function: fail-closed.
  for (const fn of ['oklch', 'oklab', 'lab', 'lch', 'color', 'color-mix', 'light-dark', 'hwb']) {
    const re = new RegExp(`\\b${fn}\\s*\\(`, 'i');
    let m;
    while ((m = re.exec(rest))) {
      unresolved.push(`${fn}(...) guard naap nahi sakta`);
      const open = rest.indexOf('(', m.index);
      let d = 0; let j = open;
      for (; j < rest.length; j++) {
        if (rest[j] === '(') d++;
        else if (rest[j] === ')' && --d === 0) break;
      }
      cut(m.index, Math.min(j + 1, rest.length));
    }
  }
  // rgb()/rgba()/hsl()/hsla()
  for (;;) {
    const m = /\b(rgba?|hsla?)\s*\(([^()]*)\)/i.exec(rest);
    if (!m) break;
    cut(m.index, m.index + m[0].length);
    const parsed = parseRgbHsl(m[1].toLowerCase(), m[2]);
    if (parsed) colors.push(parsed);
    else unresolved.push(`${m[1]}(${m[2].trim()})`);
  }
  // Hex: 3/4/6/8 ank; 5/7 ank wala galat hai — fail-closed.
  rest = rest.replace(/#([0-9a-fA-F]+)\b/g, (whole, h) => {
    if ([3, 4, 6, 8].includes(h.length)) {
      const full = h.length <= 4 ? [...h].map((c) => c + c).join('') : h;
      colors.push({
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
        a: full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1,
      });
    } else {
      unresolved.push(whole);
    }
    return ' ';
  });
  // Gradient/calc function ke naam hatao, andar ke rang upar
  // nikal chuke hain; calc ke andar ka size rang nahi hai.
  rest = rest.replace(/\b(repeating-)?(linear|radial|conic)-gradient\s*\(/gi, ' (');
  for (;;) {
    const m = /\b(calc|min|max|clamp)\s*\(/i.exec(rest);
    if (!m) break;
    const open = rest.indexOf('(', m.index);
    let d = 0; let j = open;
    for (; j < rest.length; j++) {
      if (rest[j] === '(') d++;
      else if (rest[j] === ')' && --d === 0) break;
    }
    cut(m.index, Math.min(j + 1, rest.length));
  }
  const idents = [];
  for (const m of rest.matchAll(/[a-zA-Z][a-zA-Z-]*/g)) {
    const word = m[0].toLowerCase();
    if (NAMED[word]) colors.push({ ...NAMED[word] });
    else if (word === 'transparent') colors.push({ r: 255, g: 255, b: 255, a: 0 });
    else if (SYSTEM_COLORS.has(word)) unresolved.push(`system rang ${word}`);
    else idents.push(word);
  }
  return { colors, unresolved, idents };
}
function parseRgbHsl(fn, argsRaw) {
  const args = argsRaw.replace('/', ' / ').split(/[\s,]+/).filter(Boolean);
  const num = (s, pctBase) => {
    if (s == null) return null;
    if (s.endsWith('%')) {
      const v = parseFloat(s);
      return Number.isNaN(v) ? null : (v / 100) * pctBase;
    }
    const v = parseFloat(s);
    return Number.isNaN(v) ? null : v;
  };
  let alpha = 1;
  const slash = args.indexOf('/');
  const main = slash === -1 ? args : args.slice(0, slash);
  const alphaRaw = slash === -1 ? main[3] : args[slash + 1];
  if (alphaRaw != null) {
    alpha = num(alphaRaw, 1);
    if (alpha == null) return null;
    alpha = Math.min(1, Math.max(0, alpha));
  }
  if (fn.startsWith('rgb')) {
    if (main.length < 3) return null;
    const [r, g, b] = main.slice(0, 3).map((s) => num(s, 255));
    if ([r, g, b].some((v) => v == null)) return null;
    const cl = (v) => Math.min(255, Math.max(0, v));
    return { r: cl(r), g: cl(g), b: cl(b), a: alpha };
  }
  // hsl: hue (deg/turn/rad), saturation %, lightness %
  if (main.length < 3) return null;
  let h = parseFloat(main[0]);
  if (Number.isNaN(h)) return null;
  if (/turn$/i.test(main[0])) h *= 360;
  else if (/rad$/i.test(main[0])) h *= 180 / Math.PI;
  else if (/grad$/i.test(main[0])) h *= 0.9;
  const s = num(main[1], 1);
  const l = num(main[2], 1);
  if (s == null || l == null) return null;
  const c = (1 - Math.abs(2 * l - 1)) * Math.min(1, Math.max(0, s));
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m0 = l - c / 2;
  const seg = ((Math.floor(h / 60) % 6) + 6) % 6;
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][seg];
  return {
    r: (rgb[0] + m0) * 255, g: (rgb[1] + m0) * 255,
    b: (rgb[2] + m0) * 255, a: alpha,
  };
}

// ---------- CSS parser (string/comment/nesting samajh kar) ----------
// Context teen hain:
//   'print'  — sirf kagaz par lagta hai (@media print, only
//              print, link media="print" ...)
//   'leak'   — kagaz par bhi lag sakta hai (base rule,
//              @media all/dark/feature, @supports, not screen)
//   'screen' — kagaz par nahi lag sakta (@media screen,
//              max-width:640px A4 chaudaai par, hover:hover)
// Leak + print dono ke winner declaration cascade
// (!important, phir order) se tay hote hain.
function stripComments(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) {
        if (css[j] === '\\') j++;
        j++;
      }
      out += css.slice(i, Math.min(j + 1, css.length));
      i = j + 1;
    } else if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      out += ' ';
      i = end === -1 ? css.length : end + 2;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}
// s mein top-level (paren/bracket/string ke bahar) char dhundho.
function topLevelIndex(s, ch) {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < s.length && s[i] !== c) { if (s[i] === '\\') i++; i++; }
    } else if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') d--;
    else if (c === ch && d === 0) return i;
  }
  return -1;
}
function splitTopLevel(s, ch) {
  const parts = [];
  let d = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < s.length && s[i] !== c) { if (s[i] === '\\') i++; i++; }
    } else if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') d--;
    else if (c === ch && d === 0) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts;
}
// i se shuru karke agla top-level ';' ya '{' dhundho.
function scanItem(css, i) {
  let d = 0;
  for (let j = i; j < css.length; j++) {
    const c = css[j];
    if (c === '"' || c === "'") {
      j++;
      while (j < css.length && css[j] !== c) { if (css[j] === '\\') j++; j++; }
    } else if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') d--;
    else if (d === 0 && (c === ';' || c === '{')) return { at: j, kind: c };
    else if (d === 0 && c === '}') return { at: j, kind: c };
  }
  return { at: css.length, kind: 'eof' };
}
function matchingBrace(css, open) {
  let d = 0;
  for (let j = open; j < css.length; j++) {
    const c = css[j];
    if (c === '"' || c === "'") {
      j++;
      while (j < css.length && css[j] !== c) { if (css[j] === '\\') j++; j++; }
    } else if (c === '{') d++;
    else if (c === '}' && --d === 0) return j;
  }
  return css.length;
}
const normSel = (s) =>
  s.trim().replace(/\s+/g, ' ')
    .replace(/\s*([>+~])\s*/g, '$1')
    .replace(/\[\s+/g, '[').replace(/\s+\]/g, ']')
    .replace(/\s*=\s*/g, '=')
    .replace(/(^|[\s>+~])([a-zA-Z][a-zA-Z0-9-]*)/g,
      (m, pre, el) => pre + el.toLowerCase())
    .replace(/::?([a-zA-Z][a-zA-Z-]*)/g,
      (m, p) => m.slice(0, m.length - p.length) + p.toLowerCase());

function parseDeclaration(chunk, state) {
  const colon = topLevelIndex(chunk, ':');
  if (colon === -1) return null;
  let prop = chunk.slice(0, colon).trim();
  if (!prop) return null;
  if (!prop.startsWith('--')) prop = prop.toLowerCase();
  let value = chunk.slice(colon + 1).trim();
  let important = false;
  const imp = /!\s*important\s*$/i.exec(value);
  if (imp) { important = true; value = value.slice(0, imp.index).trim(); }
  return { prop, value, important, order: state.order++ };
}

// Media query list -> 'print' | 'leak' | 'screen'
const KNOWN_MEDIA = new Set([
  'print', 'screen', 'all', 'speech', 'tv', 'projection',
  'handheld', 'braille', 'embossed', 'tty',
]);
function lengthPx(s) {
  const m = /^([\d.]+)(px|em|rem|mm|cm|in|pt|pc)?$/.exec(s.trim());
  if (!m) return null;
  const v = parseFloat(m[1]);
  const f = { px: 1, em: 16, rem: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 }[m[2] || 'px'];
  return v * f;
}
// Feature A4 portrait print (chaudaai ~700-794px, unchaai
// ~1000-1123px) par: 'always' | 'never' | 'maybe'
function featurePrintState(inner) {
  const s = inner.trim().toLowerCase();
  // Range roop: (width >= 700px), (700px <= width)
  const range = /^([a-z-]+)\s*(>=|<=|>|<)\s*([\d.]+[a-z%]*)$/.exec(s) ||
    /^([\d.]+[a-z%]*)\s*(>=|<=|>|<)\s*([a-z-]+)$/.exec(s);
  let name; let value = null;
  if (range && /^[a-z-]+$/.test(range[1])) {
    name = range[1];
    value = (range[2].includes('>') ? 'min-' : 'max-') + range[3];
    name = `${range[2].includes('>') ? 'min' : 'max'}-${name}`;
    value = range[3];
  } else if (range) {
    name = `${range[2].includes('<') ? 'min' : 'max'}-${range[3]}`;
    value = range[1];
  } else {
    const colon = s.indexOf(':');
    name = colon === -1 ? s : s.slice(0, colon).trim();
    value = colon === -1 ? null : s.slice(colon + 1).trim();
  }
  const dim = (min, max, lo, hi) => {
    const v = lengthPx(value || '');
    if (v == null) return 'maybe';
    if (min) return v <= lo ? 'always' : v > hi ? 'never' : 'maybe';
    if (max) return v >= hi ? 'always' : v < lo ? 'never' : 'maybe';
    return v >= lo && v <= hi ? 'maybe' : 'never';
  };
  switch (name) {
    case 'width': case 'device-width': return dim(false, false, 700, 794);
    case 'min-width': case 'min-device-width': return dim(true, false, 700, 794);
    case 'max-width': case 'max-device-width': return dim(false, true, 700, 794);
    case 'height': case 'device-height': return dim(false, false, 1000, 1123);
    case 'min-height': case 'min-device-height': return dim(true, false, 1000, 1123);
    case 'max-height': case 'max-device-height': return dim(false, true, 1000, 1123);
    case 'orientation':
      return value === 'portrait' ? 'always' : value === 'landscape' ? 'never' : 'maybe';
    case 'hover': case 'any-hover':
      return value === 'none' ? 'always' : 'never';
    case 'pointer': case 'any-pointer':
      return value === 'none' ? 'always' : 'never';
    default:
      // prefers-color-scheme (dark print mein bhi ho sakta
      // hai), forced-colors, monochrome/color, reduced-
      // motion, resolution, unknown feature — sab 'maybe':
      // rule kagaz par lag sakta hai, guard jaanchega.
      return 'maybe';
  }
}
function classifyQuery(query) {
  let q = query.trim().toLowerCase();
  let negate = false;
  if (/^not\b/.test(q)) { negate = true; q = q.replace(/^not\b/, '').trim(); }
  if (/^only\b/.test(q)) q = q.replace(/^only\b/, '').trim();
  let type = null;
  const typeMatch = /^([a-z][a-z-]*)\b/.exec(q);
  if (typeMatch && !['and', 'or'].includes(typeMatch[1])) type = typeMatch[1];
  const features = [];
  for (let i = 0; i < q.length; i++) {
    if (q[i] === '(') {
      let d = 0; let j = i;
      for (; j < q.length; j++) {
        if (q[j] === '(') d++;
        else if (q[j] === ')' && --d === 0) break;
      }
      features.push(q.slice(i + 1, j));
      i = j;
    }
  }
  const hasOr = /\bor\b/.test(q.replace(/\([^)]*\)/g, ' '));
  const states = features.map(featurePrintState);
  const typePrint = !type || type === 'print' || type === 'all';
  const typeScreen = !type || type === 'screen' || type === 'all';
  const knownType = !type || KNOWN_MEDIA.has(type);
  let printPossible = knownType && typePrint &&
    (hasOr ? states.some((s) => s !== 'never') || !states.length
           : states.every((s) => s !== 'never'));
  let printAlways = knownType && typePrint && !hasOr &&
    states.every((s) => s === 'always');
  let screenPossible = knownType && typeScreen;
  const screenAlways = knownType && typeScreen && !features.length;
  if (negate) {
    printPossible = !printAlways;
    screenPossible = !screenAlways;
    return { canPrint: printPossible, printOnly: false };
  }
  return {
    canPrint: printPossible,
    printOnly: printPossible && !screenPossible && type === 'print',
  };
}
function mediaCtx(list) {
  if (!list || !list.trim()) return 'leak';
  const results = splitTopLevel(list, ',').map(classifyQuery);
  if (!results.some((r) => r.canPrint)) return 'screen';
  const printOnly = results.every((r) => !r.canPrint || r.printOnly);
  return printOnly ? 'print' : 'leak';
}
function combineCtx(outer, inner) {
  if (outer === 'screen' || inner === 'screen') return 'screen';
  if (outer === 'print' || inner === 'print') return 'print';
  return 'leak';
}

// Stylesheet parse karke state.rules / pageRules mein jodo.
// state: {order, rules, pageRules, onImport}
// onImport(prelude, ctx, nested) — pageCss deta hai; synthetic
// mein na ho to @import unresolved maana jaata hai.
function parseStylesheet(cssRaw, ctx, state, nested = false) {
  const css = stripComments(cssRaw);
  let i = 0;
  let seenRule = false;
  while (i < css.length) {
    const item = scanItem(css, i);
    const prelude = css.slice(i, item.at).trim();
    if (item.kind === 'eof') {
      if (prelude) handleStatement(prelude, ctx, state, nested, seenRule);
      break;
    }
    if (item.kind === ';' || item.kind === '}') {
      if (prelude) {
        if (handleStatement(prelude, ctx, state, nested, seenRule)) seenRule = true;
      }
      i = item.at + 1;
      continue;
    }
    // Block rule
    const close = matchingBrace(css, item.at);
    const body = css.slice(item.at + 1, close);
    i = close + 1;
    if (!prelude) continue;
    seenRule = true;
    handleBlock(prelude, body, ctx, state);
  }
}
// Statement (@import/@charset/...) — true agar ye "rule" gina
// jaaye (iske baad @import browser ignore karta hai).
function handleStatement(prelude, ctx, state, nested, seenRule) {
  const m = /^@([a-z-]+)\b/i.exec(prelude);
  if (!m) return true;
  const at = m[1].toLowerCase();
  if (at === 'charset') return false;
  if (at === 'import') {
    if (state.onImport) state.onImport(prelude, ctx, nested || seenRule);
    else state.unresolvedImports?.push(prelude);
    return false;
  }
  if (at === 'layer') return false; // @layer a, b; ke baad import chal sakta hai
  return true;
}
const SKIP_BLOCKS = new Set([
  'font-face', 'counter-style', 'font-feature-values',
  'viewport', '-ms-viewport', 'color-profile', 'font-palette-values',
]);
function handleBlock(prelude, body, ctx, state) {
  const m = /^@([a-z-]+)\b/i.exec(prelude);
  if (m) {
    const at = m[1].toLowerCase();
    const rest = prelude.slice(m[0].length).trim();
    if (at === 'media') {
      parseStylesheet(body, combineCtx(ctx, mediaCtx(rest)), state, true);
    } else if (at === 'supports' || at === 'layer' || at === 'container' || at === 'scope') {
      // Shart sach ho sakti hai — andar ke rang kagaz par
      // lag sakte hain, guard jaanchega (fail-closed).
      parseStylesheet(body, ctx, state, true);
    } else if (at === 'page') {
      if (ctx !== 'screen') state.pageRules.push({ head: prelude, body, ctx });
    } else if (at === 'property') {
      // @property --x { initial-value: ... } var ki paribhasha hai.
      const name = rest.split(/\s+/)[0];
      for (const chunk of splitTopLevel(body, ';')) {
        const decl = parseDeclaration(chunk, state);
        if (decl && decl.prop === 'initial-value' && name.startsWith('--')) {
          state.rules.push({
            sel: ':root', selList: ':root', ctx,
            decls: [{ prop: name, value: decl.value, important: false, order: decl.order }],
          });
        }
      }
    } else if (at === 'import') {
      // Block wala @import galat CSS hai — fail-closed.
      if (state.onImport) state.onImport(prelude, ctx, true);
      else state.unresolvedImports?.push(prelude);
    } else if (at.endsWith('keyframes') || SKIP_BLOCKS.has(at)) {
      // Animation/font: kagaz par rang nahi laata.
    } else {
      // Unknown at-rule: andar ke rules jaancho (fail-closed).
      parseStylesheet(body, ctx, state, true);
    }
    return;
  }
  const selectors = splitTopLevel(prelude, ',').map(normSel).filter(Boolean);
  if (selectors.length) parseRuleBody(body, selectors, prelude, ctx, state);
}
// Style rule ka body: declarations + nested rules (& samet).
function parseRuleBody(body, selectors, selListRaw, ctx, state) {
  const decls = [];
  let i = 0;
  const flush = () => {
    if (!decls.length) return;
    const selList = selectors.join(', ');
    for (const sel of selectors) {
      state.rules.push({ sel, selList, ctx, decls: [...decls] });
    }
    decls.length = 0;
  };
  while (i < body.length) {
    const item = scanItem(body, i);
    const chunk = body.slice(i, item.at).trim();
    if (item.kind === '{') {
      const close = matchingBrace(body, item.at);
      const inner = body.slice(item.at + 1, close);
      i = close + 1;
      if (!chunk) continue;
      flush();
      const at = /^@([a-z-]+)\b/i.exec(chunk);
      if (at && at[1].toLowerCase() === 'media') {
        const ctx2 = combineCtx(ctx, mediaCtx(chunk.slice(at[0].length)));
        parseRuleBody(inner, selectors, selListRaw, ctx2, state);
      } else if (at && ['supports', 'layer', 'container', 'scope'].includes(at[1].toLowerCase())) {
        parseRuleBody(inner, selectors, selListRaw, ctx, state);
      } else if (at) {
        handleBlock(chunk, inner, ctx, state);
      } else {
        const nestedSels = [];
        for (const parent of selectors) {
          for (const part of splitTopLevel(chunk, ',')) {
            const n = part.trim();
            if (!n) continue;
            nestedSels.push(normSel(n.includes('&') ? n.replaceAll('&', parent) : `${parent} ${n}`));
          }
        }
        if (nestedSels.length) parseRuleBody(inner, nestedSels, chunk, ctx, state);
      }
    } else {
      if (chunk) {
        const decl = parseDeclaration(chunk, state);
        if (decl) decls.push(decl);
      }
      i = item.at + 1;
      if (item.kind === 'eof') break;
    }
  }
  flush();
}
function newState(onImport) {
  return { order: 0, rules: [], pageRules: [], unresolvedImports: [], onImport };
}
function serializeRules(rules, ctx) {
  const seen = new Set();
  const out = [];
  for (const rule of rules) {
    if (rule.ctx !== ctx) continue;
    const key = `${rule.selList}|${rule.decls.map((d) => d.order).join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(
      `${rule.selList} { ${rule.decls.map((d) =>
        `${d.prop}: ${d.value}${d.important ? ' !important' : ''};`).join(' ')} }`
    );
  }
  return out.join('\n');
}

// ---------- Print-effective ullanghan ----------
// Property -> rang family. background shorthand rang aur
// image dono set karta hai; background-color sirf rang —
// gradient image usse nahi hat-ti, isliye family alag hain.
// border shorthand chaaron kinare set karta hai.
function familiesOf(prop) {
  if (prop === 'color') return ['text'];
  if (prop === '-webkit-text-fill-color' || prop === 'text-fill-color') return ['text-fill'];
  if (prop === 'background') return ['bg-color', 'bg-image'];
  if (prop === 'background-color') return ['bg-color'];
  if (prop === 'background-image') return ['bg-image'];
  if (prop === 'border' || prop === 'border-color') {
    return ['border-top', 'border-right', 'border-bottom', 'border-left'];
  }
  const side = /^border-(top|right|bottom|left)(?:-color)?$/.exec(prop);
  if (side) return [`border-${side[1]}`];
  if (prop === 'outline' || prop === 'outline-color') return ['outline'];
  if (prop === 'accent-color') return ['accent'];
  if (prop === 'text-decoration' || prop === 'text-decoration-color') return ['decoration'];
  if (prop === 'fill') return ['fill'];
  if (prop === 'stroke') return ['stroke'];
  if (prop === 'caret-color') return ['caret'];
  if (prop === 'column-rule' || prop === 'column-rule-color') return ['column-rule'];
  if (prop === '-webkit-text-stroke' || prop === 'text-stroke' ||
      prop === '-webkit-text-stroke-color') return ['text-stroke'];
  return [];
}
const FAMILY_STANDARD = {
  text: 7, 'text-fill': 7,
  'border-top': 4.5, 'border-right': 4.5,
  'border-bottom': 4.5, 'border-left': 4.5,
  outline: 4.5, accent: 4.5, decoration: 4.5, fill: 4.5,
  stroke: 4.5, caret: 4.5, 'column-rule': 4.5, 'text-stroke': 4.5,
};
// Shorthand ke woh shabd jo rang nahi hain.
const KEYWORD_OK = new Set([
  'none', 'solid', 'dashed', 'dotted', 'double', 'groove',
  'ridge', 'inset', 'outset', 'hidden', 'thin', 'medium',
  'thick', 'auto', 'inherit', 'initial', 'unset', 'revert',
  'currentcolor', 'transparent', 'repeat', 'no-repeat',
  'repeat-x', 'repeat-y', 'space', 'round', 'center', 'top',
  'bottom', 'left', 'right', 'cover', 'contain', 'fixed',
  'scroll', 'local', 'border-box', 'padding-box',
  'content-box', 'text', 'underline', 'overline',
  'line-through', 'blink', 'wavy', 'to', 'circle', 'ellipse',
  'closest-side', 'farthest-side', 'closest-corner',
  'farthest-corner', 'at', 'from', 'in', 'srgb', 'hsl',
  'rgb', 'rgba', 'hsla', 'var', 'url', 'image-set',
  'cross-fade', 'element', 'paint',
  // Lambai/kon ke unit (border: 1.5px solid ...)
  'px', 'pt', 'pc', 'em', 'rem', 'vw', 'vh', 'vmin', 'vmax',
  'svw', 'svh', 'lvw', 'lvh', 'dvw', 'dvh', 'mm', 'cm', 'in',
  'ch', 'ex', 'cap', 'ic', 'lh', 'rlh', 'deg', 'grad', 'rad',
  'turn', 's', 'ms', 'hz', 'khz', 'dpi', 'dpcm', 'dppx', 'fr',
]);
const winnerOf = (cands) =>
  cands.reduce((best, c) =>
    !best ||
    (c.decl.important && !best.decl.important) ||
    (c.decl.important === best.decl.important && c.decl.order > best.decl.order)
      ? c : best, null);

function findViolationsFromRules(rules, hidden = {}) {
  const violations = [];
  // Var paribhashaayein (leak + print dono; print wali
  // cascade se jeet sakti hai — wahi purana chhed tha).
  const varDefs = [];
  for (const rule of rules) {
    if (rule.ctx === 'screen') continue;
    for (const decl of rule.decls) {
      if (decl.prop.startsWith('--')) {
        varDefs.push({ name: decl.prop, sel: rule.sel, decl });
      }
    }
  }
  const resolveVarFor = (forSel) => (name) => {
    const near = varDefs.filter((d) =>
      d.name === name &&
      (d.sel === forSel || [':root', 'html', 'body', '*', ':host'].includes(d.sel) ||
        forSel.startsWith(`${d.sel} `) || forSel.startsWith(`${d.sel}>`) ||
        forSel.startsWith(`${d.sel}.`) || forSel.startsWith(`${d.sel}:`) ||
        forSel.startsWith(`${d.sel}#`) || forSel.startsWith(`${d.sel}[`)));
    // Scope anjaan ho (paribhasha kisi aur selector par) to
    // woh ancestor ho sakta hai — worst case lo (fail-closed).
    const pool = near.length ? near : varDefs.filter((d) => d.name === name);
    if (!pool.length) return null;
    // Paas wala scope (:root se lamba selector) pehle, phir
    // !important, phir order.
    const best = pool.reduce((b, d) => {
      if (!b) return d;
      const rank = (x) =>
        x.sel === forSel ? 1000 + x.sel.length
        : [':root', 'html', 'body', '*', ':host'].includes(x.sel) ? x.sel.length
        : 500 + x.sel.length;
      if (rank(d) !== rank(b)) return rank(d) > rank(b) ? d : b;
      if (d.decl.important !== b.decl.important) return d.decl.important ? d : b;
      return d.decl.order > b.decl.order ? d : b;
    }, null);
    return best.decl.value;
  };

  // Print mein chhupa selector: allowlist, ya display/
  // visibility ka winner none/hidden (cascade samet — screen
  // display:block !important print display:none ko hara de
  // to woh chhupa NAHI hai).
  const bySelProp = new Map();
  for (const rule of rules) {
    if (rule.ctx === 'screen' || /:hover|:focus/.test(rule.sel)) continue;
    for (const decl of rule.decls) {
      const key = `${rule.sel}\0${decl.prop}`;
      if (!bySelProp.has(key)) bySelProp.set(key, []);
      bySelProp.get(key).push({ decl, ctx: rule.ctx, sel: rule.sel });
    }
  }
  const hiddenSels = new Set(Object.keys(hidden));
  for (const [key, cands] of bySelProp) {
    const [sel, prop] = key.split('\0');
    const win = winnerOf(cands);
    const v = win.decl.value.trim().toLowerCase();
    if (prop === 'display' && v === 'none') hiddenSels.add(sel);
    if (prop === 'visibility' && (v === 'hidden' || v === 'collapse')) hiddenSels.add(sel);
  }

  // Har (selector, family) ka cascade winner naapo.
  const families = new Map();
  for (const rule of rules) {
    if (rule.ctx === 'screen' || /:hover|:focus/.test(rule.sel)) continue;
    if (hiddenSels.has(rule.sel)) continue;
    for (const decl of rule.decls) {
      for (const family of familiesOf(decl.prop)) {
        const key = `${rule.sel}\0${family}`;
        if (!families.has(key)) families.set(key, []);
        families.get(key).push({ decl, ctx: rule.ctx, sel: rule.sel });
      }
    }
  }
  const familyWinner = new Map();
  for (const [key, cands] of families) {
    const [sel, family] = key.split('\0');
    const win = winnerOf(cands);
    familyWinner.set(key, win);
    violations.push(...checkColorWinner(sel, family, win, rules, resolveVarFor(sel)));
  }

  // Opacity/filter se faded: winner opacity < 1 ho to us
  // selector ke rang utne hi halke karke dobara naapo;
  // rang na ho to kaala text maan kar 0.66 ki seema
  // (kaala 0.66 par ~7:1; .45 wala disabled button fail).
  for (const [key, cands] of bySelProp) {
    const [sel, prop] = key.split('\0');
    if (prop !== 'opacity' && prop !== 'filter') continue;
    if (hiddenSels.has(sel) || /:hover|:focus/.test(sel)) continue;
    const win = winnerOf(cands);
    let opacity = null;
    if (prop === 'opacity') {
      const v = win.decl.value.trim();
      opacity = v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v);
    } else {
      const m = /opacity\(\s*([\d.]+)(%?)\s*\)/.exec(win.decl.value);
      if (m) opacity = m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
      else continue;
    }
    if (opacity == null || Number.isNaN(opacity)) {
      violations.push(`${sel} ${prop}:${win.decl.value} (opacity guard naap nahi sakta)`);
      continue;
    }
    if (opacity >= 1) continue;
    let checked = false;
    for (const [fkey, fwin] of familyWinner) {
      const [fsel, family] = fkey.split('\0');
      if (fsel !== sel || family === 'bg-color' || family === 'bg-image') continue;
      const { colors } = extractColors(fwin.decl.value, resolveVarFor(sel));
      for (const c of colors) {
        if (isWhiteRgb(c)) continue;
        checked = true;
        const faded = contrastRgb(c.r, c.g, c.b, c.a * opacity);
        if (faded < FAMILY_STANDARD[family]) {
          violations.push(
            `${sel} opacity:${opacity} se ${family} rang faded (${faded.toFixed(2)}:1 < ${FAMILY_STANDARD[family]})`
          );
        }
      }
    }
    if (!checked && opacity < 0.66) {
      violations.push(`${sel} ${prop}:${win.decl.value} (print mein faded, opacity 1 override nahi)`);
    }
  }

  // background-clip:text = gradient text; background
  // graphics band hon to text gayab. Winner wahi ho to fail.
  for (const [key, cands] of bySelProp) {
    const [sel, prop] = key.split('\0');
    if (prop !== 'background-clip' && prop !== '-webkit-background-clip') continue;
    if (hiddenSels.has(sel)) continue;
    const win = winnerOf(cands);
    if (/\btext\b/.test(win.decl.value)) {
      violations.push(`${sel} background-clip:text (gradient text print mein gayab ho sakta hai)`);
    }
  }
  return [...new Set(violations)];
}

function checkColorWinner(sel, family, win, rules, resolveVar) {
  const { decl } = win;
  const label = `${sel} ${decl.prop}:${decl.value}`;
  if (family === 'bg-image' && /url\s*\(/i.test(decl.value)) {
    return [`${label} (background image guard naap nahi sakta — print mein safed rakho)`];
  }
  // background shorthand: bg-color family mein gradient ke
  // rang nahi (woh image hai), bg-image family mein sirf
  // gradient ke rang (shorthand ka saada rang image nahi hai;
  // background-color override use badal sakta hai).
  let value = decl.value;
  if (family === 'bg-color' || family === 'bg-image') {
    const gradients = [];
    let rest = value;
    for (;;) {
      const m = /\b(repeating-)?(linear|radial|conic)-gradient\s*\(/i.exec(rest);
      if (!m) break;
      const open = rest.indexOf('(', m.index);
      let d = 0; let j = open;
      for (; j < rest.length; j++) {
        if (rest[j] === '(') d++;
        else if (rest[j] === ')' && --d === 0) break;
      }
      gradients.push(rest.slice(m.index, Math.min(j + 1, rest.length)));
      rest = `${rest.slice(0, m.index)} ${rest.slice(Math.min(j + 1, rest.length))}`;
    }
    value = family === 'bg-image' ? gradients.join(' ') : rest;
    if (family === 'bg-image' && /\b(cross-fade|image-set|image)\s*\(/i.test(decl.value)) {
      return [`${label} (background image guard naap nahi sakta — print mein safed rakho)`];
    }
  }
  const { colors, unresolved, idents } = extractColors(value, resolveVar);
  const out = [];
  for (const u of unresolved) out.push(`${label} (${u})`);
  for (const word of idents) {
    if (!KEYWORD_OK.has(word)) out.push(`${label} (anjaan shabd "${word}" — rang hai to guard naap nahi sakta)`);
  }
  if (family === 'bg-color' || family === 'bg-image') {
    // Kaala-fill apvaad: .bar-fill (ginti/status shabd mein
    // bhi likhi hai) aur checked checkbox ka tick — dono
    // print-color-adjust: exact ke saath, taaki background
    // graphics band hon to bhi fill chhape (Wave 37: pack/
    // scorecard checked tick par exact gayab tha, joda gaya).
    const barFillOk = (sel.includes('.bar-fill') || sel.includes(':checked')) &&
      colors.some((c) => contrastRgb(c.r, c.g, c.b, c.a) >= 7) &&
      rules.some((r) => r.sel === sel && r.ctx !== 'screen' &&
        r.decls.some((d) =>
          (d.prop === 'print-color-adjust' || d.prop === '-webkit-print-color-adjust') &&
          d.value.trim().toLowerCase() === 'exact'));
    if (!barFillOk) {
      for (const c of colors) {
        if (!isWhiteRgb(c)) {
          out.push(`${label} (background safed nahi — background graphics band hon to bhi text padhna chahiye)`);
          break;
        }
      }
    }
    return out;
  }
  const standard = FAMILY_STANDARD[family];
  for (const c of colors) {
    if (family !== 'text' && family !== 'text-fill' && isWhiteRgb(c)) continue;
    const ratio = contrastRgb(c.r, c.g, c.b, c.a);
    if (ratio < standard) {
      out.push(`${label} (${ratio.toFixed(2)}:1 < ${standard}, safed kagaz par)`);
    }
  }
  return out;
}

// Poori stylesheet (screen+print ek saath, order samet).
function findViolationsInCss(css, hidden = {}) {
  const state = newState(null);
  parseStylesheet(css, 'leak', state);
  return [
    ...state.unresolvedImports.map((p) => `@import guard jaanch nahi sakta: ${p}`),
    ...findViolationsFromRules(state.rules, hidden),
  ];
}
// Purana roop: screen CSS alag, print block ka body alag
// (print body screen ke baad maana jaata hai).
function findViolations(screenCss, printCss, hidden = {}) {
  const state = newState(null);
  parseStylesheet(screenCss, 'leak', state);
  if (printCss) parseStylesheet(printCss, 'print', state);
  return [
    ...state.unresolvedImports.map((p) => `@import guard jaanch nahi sakta: ${p}`),
    ...findViolationsFromRules(state.rules, hidden),
  ];
}
// color-scheme: dark UA rang (form control, scrollbar)
// print mein bhi aa sakte hain — har page par light pinned.
function colorSchemeViolations(rules) {
  const cands = [];
  for (const rule of rules) {
    if (rule.ctx === 'screen') continue;
    if (![':root', 'html', 'body', '*'].includes(rule.sel)) continue;
    for (const decl of rule.decls) {
      if (decl.prop === 'color-scheme') cands.push({ decl, ctx: rule.ctx, sel: rule.sel });
    }
  }
  if (!cands.length) return ['color-scheme: light pinned nahi hai (dark UA rang print mein leak ho sakte hain)'];
  const win = winnerOf(cands);
  const v = win.decl.value.toLowerCase();
  if (/\bdark\b/.test(v) || !/\blight\b/.test(v)) {
    return [`color-scheme:${win.decl.value} (light pinned chahiye)`];
  }
  return [];
}

// ---------- Page ki saari CSS (document order mein) ----------
// Inline <style> + linked local stylesheet, jis kram mein
// HTML mein hain (cascade order wahi hai). media attribute
// classify hota hai (print/screen/dark/...). Local @import
// asal mein resolve hokar jaancha jaata hai (linked CSS ke
// andar wala bhi, usi folder ke hisaab se); bahari (http/
// data) @import ya stylesheet, gayab file, cycle, aur der
// se aaya @import (browser ignore karta hai) fail-closed
// soochi mein aate hain.
function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-fA-F]+);?/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&colon;/gi, ':').replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'").replace(/&amp;/gi, '&');
}
function pageCss(page, base = root) {
  const html = read(page.file, base);
  const externalStylesheets = [];
  const missingStylesheets = [];
  const state = newState(null);
  const pageUrl = new URL(page.file, base);

  // Ek CSS file/inline block parse karo; @import usi jagah
  // (order samet) resolve hota hai.
  const loadCss = (css, ctx, cssUrl, stack) => {
    const prevOnImport = state.onImport;
    state.onImport = (prelude, importCtx, late) => {
      const parsed = parseImport(prelude);
      if (!parsed) { state.unresolvedImports.push(prelude); return; }
      if (late) {
        state.unresolvedImports.push(`${prelude} (der se @import — browser ignore karega)`);
        return;
      }
      const { href, media } = parsed;
      if (/^(https?:)?\/\//i.test(href) || /^data:/i.test(href)) {
        externalStylesheets.push(href);
        return;
      }
      const hrefPath = href.split(/[?#]/)[0];
      const target = hrefPath.startsWith('/')
        ? new URL(hrefPath.slice(1), base)
        : new URL(hrefPath, cssUrl);
      if (stack.includes(target.href)) {
        state.unresolvedImports.push(`${prelude} (@import cycle)`);
        return;
      }
      let imported;
      try {
        imported = readFileSync(target, 'utf8');
      } catch {
        missingStylesheets.push(href);
        return;
      }
      loadCss(imported, combineCtx(importCtx, mediaCtx(media)), target, [...stack, target.href]);
    };
    parseStylesheet(css, ctx, state);
    state.onImport = prevOnImport;
  };

  const attr = (tag, name) => {
    const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
    return decodeEntities(m?.[1] ?? m?.[2] ?? m?.[3] ?? '');
  };
  // <link> aur <style> document order mein.
  for (const m of html.matchAll(/<link\b[^>]*>|<style\b([^>]*)>([\s\S]*?)<\/style>/gi)) {
    if (m[2] !== undefined) {
      loadCss(m[2], mediaCtx(attr(m[1], 'media')), pageUrl, [pageUrl.href]);
      continue;
    }
    if (!/\bstylesheet\b/i.test(attr(m[0], 'rel'))) continue;
    const href = attr(m[0], 'href').trim();
    if (!href) continue;
    if (/^(https?:)?\/\//i.test(href) || /^data:/i.test(href)) {
      externalStylesheets.push(href);
      continue;
    }
    const hrefPath = href.split(/[?#]/)[0];
    const cssUrl = hrefPath.startsWith('/')
      ? new URL(hrefPath.slice(1), base)
      : new URL(hrefPath, pageUrl);
    let css;
    try {
      css = readFileSync(cssUrl, 'utf8');
    } catch {
      missingStylesheets.push(href);
      continue;
    }
    loadCss(css, mediaCtx(attr(m[0], 'media')), cssUrl, [cssUrl.href]);
  }

  const printText = [
    ...state.pageRules.map((b) => `@page { ${b.body.trim()} }`),
    serializeRules(state.rules, 'print'),
  ].filter(Boolean).join('\n');
  return {
    html,
    rules: state.rules,
    pageRules: state.pageRules,
    externalStylesheets,
    missingStylesheets,
    unresolvedImports: state.unresolvedImports,
    hasPrintRules: state.rules.some((r) => r.ctx === 'print'),
    print: printText,
    screen: serializeRules(state.rules, 'leak'),
  };
}
function parseImport(prelude) {
  // @import "x.css" print; / @import url(x.css) screen and (...);
  // @import url("x.css") layer supports(...) print;
  let rest = prelude.replace(/^@import\b/i, '').trim();
  let href = null;
  const urlMatch = /^url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\)/i.exec(rest);
  const strMatch = /^(?:"([^"]*)"|'([^']*)')/.exec(rest);
  if (urlMatch) {
    href = (urlMatch[1] ?? urlMatch[2] ?? urlMatch[3] ?? '').trim();
    rest = rest.slice(urlMatch[0].length).trim();
  } else if (strMatch) {
    href = strMatch[1] ?? strMatch[2];
    rest = rest.slice(strMatch[0].length).trim();
  } else {
    return null;
  }
  // layer / supports(...) hatao; baaki media query hai.
  rest = rest.replace(/^layer(\([^)]*\))?\s*/i, '');
  rest = rest.replace(/^supports\([^)]*\)\s*/i, '');
  return { href, media: rest };
}

// ---------- Inline style + presentation attribute ----------
// Inline rang print CSS se override nahi hote (!important
// wala print rule apvaad guard nahi maanta — fail-closed),
// isliye wahi mapdand. Quote ke teeno roop, entity, named/
// rgb/var rang, opacity — sab jaanche jaate hain.
function inlineStyleViolations(htmlRaw, rules = []) {
  // Script/style ke andar ka text HTML attribute nahi hai
  // (JS ka `text = await ...` presentation attribute nahi).
  const html = htmlRaw
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const violations = [];
  const varDefs = [];
  for (const rule of rules) {
    if (rule.ctx === 'screen') continue;
    for (const decl of rule.decls) {
      if (decl.prop.startsWith('--')) varDefs.push({ name: decl.prop, sel: rule.sel, decl });
    }
  }
  const resolveVar = (name) => {
    const pool = varDefs.filter((d) => d.name === name);
    if (!pool.length) return null;
    return winnerOf(pool.map((d) => ({ decl: d.decl }))).decl.value;
  };
  const styleAttrs = [];
  for (const m of html.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    styleAttrs.push(decodeEntities(m[1] ?? m[2] ?? m[3] ?? ''));
  }
  for (const styleText of styleAttrs) {
    const state = { order: 0 };
    const decls = splitTopLevel(stripComments(styleText), ';')
      .map((chunk) => parseDeclaration(chunk.trim(), state))
      .filter(Boolean);
    const display = winnerOf(decls.filter((d) => d.prop === 'display').map((decl) => ({ decl })));
    if (display && display.decl.value.trim().toLowerCase() === 'none') continue;
    const visibility = winnerOf(decls.filter((d) => d.prop === 'visibility').map((decl) => ({ decl })));
    if (visibility && /^(hidden|collapse)$/.test(visibility.decl.value.trim().toLowerCase())) continue;
    // Family winner (ek hi style attribute ke andar cascade).
    const families = new Map();
    for (const decl of decls) {
      for (const family of familiesOf(decl.prop)) {
        if (!families.has(family)) families.set(family, []);
        families.get(family).push({ decl, ctx: 'leak', sel: 'inline' });
      }
    }
    for (const [family, cands] of families) {
      violations.push(
        ...checkColorWinner('inline', family, winnerOf(cands), rules, resolveVar)
      );
    }
    const opacityDecl = winnerOf(decls.filter((d) => d.prop === 'opacity').map((decl) => ({ decl })));
    if (opacityDecl) {
      const v = opacityDecl.decl.value.trim();
      const opacity = v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v);
      if (Number.isNaN(opacity)) {
        violations.push(`inline opacity:${v} (guard naap nahi sakta)`);
      } else if (opacity < 0.66) {
        violations.push(`inline opacity:${v} (print mein faded)`);
      }
    }
    const clip = decls.find((d) =>
      (d.prop === 'background-clip' || d.prop === '-webkit-background-clip') &&
      /\btext\b/.test(d.value));
    if (clip) violations.push('inline background-clip:text (gradient text print mein gayab ho sakta hai)');
  }
  // (dedupe neeche return par hai)
  // Presentation attribute: fill/stroke (SVG), bgcolor, text
  // — sirf asal tag ke andar. SVG <text> ka fill text rang hai.
  for (const tag of html.matchAll(/<([a-z][a-z0-9-]*)((?:\s+[^<>]*?)?)>/gi)) {
    const tagName = tag[1].toLowerCase();
    for (const m of (tag[2] || '').matchAll(/\b(fill|stroke|bgcolor|text)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const attrName = m[1].toLowerCase();
    const value = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '').trim();
    if (!value || value.includes('${')) continue;
    if (/^(none|currentcolor|inherit|transparent)$/i.test(value)) continue;
    const family = attrName === 'bgcolor' ? 'bg-color'
      : attrName === 'text' || (attrName === 'fill' && (tagName === 'text' || tagName === 'tspan'))
        ? 'text' : attrName;
    violations.push(...checkColorWinner(
      `${attrName}=`, family,
      { decl: { prop: attrName, value, important: false, order: 0 }, ctx: 'leak', sel: `${attrName}=` },
      rules, resolveVar
    ));
    }
  }
  return [...new Set(violations)];
}

// ---------- Synthetic jaanch: guard khud sahi hai? ----------
test('guard sach mein kam contrast pakadta hai (synthetic fail/pass)', () => {
  assert.ok(contrastVsWhite('#cfd8cf') < 2, 'halki lakeer ~1.5:1');
  assert.ok(contrastVsWhite('#2e9e5b') < 4.5, 'hari border ~3.4:1');
  assert.ok(contrastVsWhite('#1c6b3c') < 7, 'hari heading ~6.5:1 text mapdand se neeche');
  assert.ok(contrastVsWhite('#555') >= 4.5 && contrastVsWhite('#000') >= 7);
  // Bina override: safed-on-rang text + halki border = ullanghan.
  const bad = findViolations(
    '.x { color: #fff; background: #2e9e5b; border: 2px solid #cfd8cf; }',
    ''
  );
  assert.equal(bad.length, 3, bad.join(' | ')); // text + background + border
  // Compliant print override ke saath saaf.
  const good = findViolations(
    '.x { color: #fff; background: #2e9e5b; border: 2px solid #cfd8cf; }',
    '.x { color: #000; background: #fff; border-color: #555; }'
  );
  assert.deepEqual(good, []);
  // Halka override bhi fail — override hona hi kaafi nahi.
  const weak = findViolations(
    '.x { border: 2px solid #cfd8cf; }',
    '.x { border-color: #8aa892; }'
  );
  assert.ok(weak.length >= 1, weak.join(' | '));
});

test('Wave 37 kinare: media query leak (dark/all/only-print/supports)', () => {
  const leakCases = [
    // Dark-mode rang print mein leak (prefers-color-scheme
    // print par bhi dark ho sakta hai).
    'body{color:#111;background:#fff} @media (prefers-color-scheme: dark){body{color:#eee;background:#111}} @media print{body{color:#000}}',
    '@media only print{.x{color:#ffffff}}',
    '@media screen, print{.x{color:#ffffff;background:#2e9e5b}}',
    '@media all{.x{color:#ffffff}}',
    '@media not screen{.x{color:#ffffff}}',
    '@supports (display:grid){.x{color:#ffffff}}',
    '@supports (display:grid){@media print{.x{color:#ffffff}}}',
    '@layer base{.x{color:#ffffff}}',
    '@media (max-width:2000px){.x{color:#ffffff}}',
    '@media (min-width:100px){.x{color:#ffffff}}',
    '@media (forced-colors: active){.x{color:CanvasText;background:Canvas}}',
  ];
  for (const css of leakCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const safeCases = [
    '@media screen{.x{color:#ffffff;background:#2e9e5b}}',
    '@media (max-width:640px){.x{color:#ffffff}}', // A4 chaudaai par nahi lagta
    '@media (hover:hover){.x{color:#ffffff}}',
    '@media (orientation:landscape){.x{color:#ffffff}}',
    '@media not print{.x{color:#ffffff}}',
    // Dark leak par print override ho to saaf.
    '@media (prefers-color-scheme: dark){body{color:#eee;background:#111}} @media print{body{color:#000;background:#fff}}',
    // only print override bhi override hai.
    '.x{color:#ffffff} @media only print{.x{color:#000}}',
  ];
  for (const css of safeCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: rang ke roop (named/rgb/hsl/alpha/uppercase)', () => {
  const badCases = [
    '.x{color:white;background:green;border:1px solid lightgrey}',
    '.x{color:rgb(255,255,255)}',
    '.x{color:rgb(255 255 255 / 1)}',
    '.x{color:hsl(0 0% 100%)}',
    '.x{color:#00000040}', // alpha wala kaala = halka grey
    '.x{background:#2e9e5bff}',
    '.x{color:rgba(0,0,0,.25)}',
    '.x{COLOR:#ffffff;BACKGROUND:#2e9e5b}',
    '.x{color:transparent}',
    '.x{color:#000;-webkit-text-fill-color:#ffffff}',
    '.x{color:oklch(1 0 0)}', // guard naap nahi sakta — fail-closed
    '.x{color:light-dark(#000,#fff)}',
    '.x{color:#12345}', // galat hex
    '.x{opacity:.2;color:#000}',
    '.x{background:linear-gradient(#111,#111);color:#fff}',
    '.x{background-clip:text;color:transparent}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    '.x{color:rgb(0,0,0);background:white;border:1px solid dimgray}',
    '.x{color:hsl(0 0% 0%)}',
    '.x{color:#000;background:transparent}',
    '.x{opacity:.85;color:#000}',
    // background-color override gradient ko NAHI hatata:
    // ye fail hona chahiye, neeche alag se jaancha hai.
    '.x{background:linear-gradient(#fff,#fff);color:#000}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
  assert.ok(
    findViolationsInCss(
      '.x{color:#fff;background:linear-gradient(#111,#111)} @media print{.x{color:#000;background-color:#fff}}'
    ).length >= 1,
    'background-color override gradient image nahi hatata'
  );
  assert.deepEqual(
    findViolationsInCss(
      '.x{color:#fff;background:linear-gradient(#111,#111)} @media print{.x{color:#000;background:#fff}}'
    ),
    [],
    'background shorthand override dono family dhakta hai'
  );
});

test('Wave 37 kinare: CSS variable (print redef/scoped/fallback)', () => {
  const badCases = [
    ':root{--ink2:#ffffff} .x{color:var(--ink2)}', // ank wala naam
    ':root{--ink:#111111} body{color:var(--ink)} @media print{:root{--ink:#ffffff}}',
    '.card{--ink:#ffffff} :root{--ink:#111111} .card{color:var(--ink)}', // scoped shadow
    '.x{color:var(--missing)}', // bina paribhasha
    '.x{color:var(--missing,#ffffff)}', // fallback halka
    ':root{--a:var(--b);--b:#ffffff} .x{color:var(--a)}', // chain
    '@property --ink { syntax:"<color>"; inherits:false; initial-value:#ffffff; } .x{color:var(--ink)}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    ':root{--ink:#111111} .x{color:var(--ink,#ffffff)}', // fallback istemal nahi hota
    ':root{--ink:#ffffff} .x{color:#fff} @media print{.x{color:var(--ink2,#000)}}',
    'body.cb-safe{--ink:#0072b2} body.cb-safe button{border-color:var(--ink)} @media print{body.cb-safe button{border-color:#555}}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: cascade (!important/order/hidden)', () => {
  const badCases = [
    // Screen !important print override ko harata hai.
    '.x{color:#ffffff !important} @media print{.x{color:#000}}',
    // Print block ke BAAD wala screen rule jeet-ta hai.
    '@media print{.x{color:#000}} .x{color:#ffffff}',
    // Chhupana bhi cascade se: display:block !important
    // print display:none ko harata hai — rang dikhega.
    '.x{color:#ffffff;display:block !important} @media print{.x{display:none}}',
    // Opacity print mein bhi faded (override nahi).
    'button:disabled{opacity:.45}',
  ];
  for (const css of badCases) {
    assert.ok(findViolationsInCss(css).length >= 1, css);
  }
  const goodCases = [
    '.x{color:#ffffff !important} @media print{.x{color:#000 !important}}',
    '.x{color:#ffffff} .x{color:#000}', // baad wala compliant jeet-ta hai
    '.x{color:#ffffff} @media print{.x{display:none}}', // sach mein chhupa
    '.x{color:#ffffff;display:none}', // screen+print dono chhupa
    'button:disabled{opacity:.45} @media print{button:disabled{opacity:1}}',
  ];
  for (const css of goodCases) {
    assert.deepEqual(findViolationsInCss(css), [], css);
  }
});

test('Wave 37 kinare: nested rule + string ke andar brace', () => {
  assert.ok(
    findViolationsInCss('.card{color:#111;.title{color:#ffffff;background:#2e9e5b}}').length >= 1,
    'nested screen rule'
  );
  assert.ok(
    findViolationsInCss('.card{&.title{color:#ffffff}}').length >= 1,
    '& nested rule'
  );
  assert.deepEqual(
    findViolationsInCss('.wrap{.x{color:#ffffff}} @media print{.wrap{.x{color:#000}}}'),
    [],
    'nested print override wahi descendant selector'
  );
  assert.deepEqual(
    findViolationsInCss('.x{color:#ffffff; @media print{color:#000}}'),
    [],
    'rule ke andar @media print'
  );
  assert.ok(
    findViolationsInCss('.x{color:#ffffff} @media print{.wrap{.x{color:#000}}}').length >= 1,
    '.wrap .x override akele .x ko nahi dhakta (fail-closed)'
  );
  assert.ok(
    findViolationsInCss('.x{content:"}";color:#ffffff}').length >= 1,
    'string ke andar } ke baad wala rang bhi dikhta hai'
  );
});

test('Wave 37 kinare: inline style ke saare roop', () => {
  const badHtml = [
    "<p style='color:#ffffff'>x</p>",
    '<p style=color:#ffffff>x</p>',
    '<p style="color:white">x</p>',
    '<p style="color:var(--ink)">x</p>',
    '<p style="color&#58;#ffffff">x</p>',
    '<p style="opacity:.2">x</p>',
    '<p style="background:#2e9e5b;color:#fff">x</p>',
    '<svg><text fill="#ffffff">x</text></svg>',
    '<body bgcolor="#2e9e5b">x</body>',
  ];
  for (const html of badHtml) {
    assert.ok(inlineStyleViolations(html).length >= 1, html);
  }
  const goodHtml = [
    '<p style="color:#000;background:#fff">x</p>',
    '<p style="display:none;color:#ffffff">x</p>',
    '<svg><rect fill="#ffffff"/><rect fill="#000000"/></svg>',
  ];
  for (const html of goodHtml) {
    assert.deepEqual(inlineStyleViolations(html), [], html);
  }
});

test('Wave 37 kinare: color-scheme light pinned', () => {
  const stateOf = (css) => {
    const state = newState(null);
    parseStylesheet(css, 'leak', state);
    return colorSchemeViolations(state.rules);
  };
  assert.ok(stateOf('body{color:#000}').length >= 1, 'pinned nahi');
  assert.ok(stateOf(':root{color-scheme:dark}').length >= 1, 'dark');
  assert.ok(stateOf(':root{color-scheme:light dark}').length >= 1, 'light dark');
  assert.deepEqual(stateOf(':root{color-scheme:light}'), []);
  assert.deepEqual(stateOf(':root{color-scheme:only light}'), []);
});

test('auto-discovery: repo ki har HTML page (subfolder samet) guard ke andar hai', () => {
  const onDisk = discoverHtmlFiles();
  assert.deepEqual(PAGES.map((p) => p.file), onDisk);
  assert.ok(onDisk.length >= 13, `kam se kam 13 pages, mile ${onDisk.length}`);
  for (const file of OVERRIDE_BY_FILE.keys()) {
    assert.ok(onDisk.includes(file), `override wali page disk par hai: ${file}`);
  }
});

test('auto-discovery: nayi page bina print CSS ke apne aap fail hoti hai (synthetic)', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-print-guard-`);
  try {
    mkdirSync(`${dir}/sub`);
    mkdirSync(`${dir}/node_modules`);
    const badPage =
      '<!doctype html><html><head><style>' +
      'body { color: #8aa892; background: #2e9e5b; }' +
      '</style></head><body>nayi page, print CSS nahi</body></html>';
    writeFileSync(`${dir}/nayi-page.html`, badPage);
    writeFileSync(`${dir}/sub/andheri-page.html`, badPage);
    writeFileSync(`${dir}/node_modules/bahari.html`, badPage);
    const base = pathToFileURL(`${dir}/`);
    assert.deepEqual(discoverHtmlFiles(base), [
      'nayi-page.html',
      'sub/andheri-page.html',
    ]);
    for (const file of discoverHtmlFiles(base)) {
      const page = { hidden: {}, file };
      const got = pageCss(page, base);
      assert.equal(got.hasPrintRules, false, `${file}: print rule nahi hai`);
      assert.equal(got.pageRules.length, 0, `${file}: @page nahi hai`);
      assert.ok(
        findViolationsFromRules(got.rules, page.hidden).length >= 2,
        `${file}: bina override rang ullanghan pakde gaye`
      );
      assert.ok(colorSchemeViolations(got.rules).length >= 1, `${file}: color-scheme pinned nahi`);
    }
    // Wahi page sahi print CSS ke saath saaf nikalti hai.
    writeFileSync(
      `${dir}/nayi-page.html`,
      '<!doctype html><html><head><style>' +
        ':root { color-scheme: light; }' +
        'body { color: #8aa892; background: #2e9e5b; }' +
        '@page { size: A4; margin: 12mm; }' +
        '@media print { body { color: #000; background: #fff; } }' +
        '</style></head><body>nayi page, print CSS ke saath</body></html>'
    );
    const good = pageCss({ hidden: {}, file: 'nayi-page.html' }, base);
    assert.ok(good.hasPrintRules, 'print rule mila');
    assert.ok(good.pageRules.some((b) => /size:\s*A4/.test(b.body)), '@page A4 mila');
    assert.deepEqual(findViolationsFromRules(good.rules, {}), []);
    assert.deepEqual(colorSchemeViolations(good.rules), []);
    // Linked local stylesheet bhi apne aap padhi jaati hai,
    // bahari CSS fail-closed soochi mein aati hai.
    writeFileSync(`${dir}/sub/print.css`, '@media print { body { color: #000; } }');
    writeFileSync(
      `${dir}/sub/andheri-page.html`,
      '<!doctype html><html><head>' +
        '<link rel="stylesheet" href="print.css">' +
        '<link rel="stylesheet" href="https://example.invalid/x.css">' +
        '</head><body>linked CSS wali page</body></html>'
    );
    const linked = pageCss({ hidden: {}, file: 'sub/andheri-page.html' }, base);
    assert.match(linked.print, /color: #000/, 'linked print CSS padhi gayi');
    assert.deepEqual(linked.externalStylesheets, ['https://example.invalid/x.css']);
    assert.deepEqual(linked.missingStylesheets, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Wave 37 kinare: @import resolution (linked CSS ke andar bhi)', () => {
  const dir = mkdtempSync(`${tmpdir()}/kheluma-print-import-`);
  try {
    mkdirSync(`${dir}/css`);
    const base = pathToFileURL(`${dir}/`);
    const pageWith = (head) => {
      writeFileSync(
        `${dir}/page.html`,
        `<!doctype html><html><head>${head}</head><body>x</body></html>`
      );
      return pageCss({ hidden: {}, file: 'page.html' }, base);
    };
    // Linked CSS ke andar local @import: print rang jaancha
    // jaata hai (achha ho to pass, bura ho to ullanghan).
    // Imported print rule order mein pehle aata hai, isliye
    // use !important chahiye warna baad wala base rule
    // cascade jeet jaata hai (guard ye bhi pakadta hai).
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #000 !important; background: #fff !important; } }');
    writeFileSync(`${dir}/css/main.css`,
      '@import "print.css"; :root{color-scheme:light} body{color:#8aa892;background:#2e9e5b}');
    let got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(got.unresolvedImports, []);
    assert.deepEqual(got.externalStylesheets, []);
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'imported print override kaam karta hai');
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #ffffff; } }');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(findViolationsFromRules(got.rules, {}).length >= 1, 'imported bura print rang pakda gaya');
    // @import media query: print-only import override hai,
    // screen-only import kagaz par nahi lagta.
    writeFileSync(`${dir}/css/print.css`, 'body { color: #000 !important; background: #fff !important; }');
    writeFileSync(`${dir}/css/main.css`,
      '@import "print.css" print; body{color:#8aa892;background:#2e9e5b}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'print-media import');
    // Bahari @import: comment-trick aur bina-semicolon bhi
    // fail-closed (purana guard dono se dhokha khata tha).
    for (const css of [
      '@import "https://example.invalid/x.css"; body{color:#000}',
      '@import/*c*/"https://example.invalid/x.css"; body{color:#000}',
      '@import "https://example.invalid/x.css"',
      '@import url(https://example.invalid/x.css); body{color:#000}',
    ]) {
      writeFileSync(`${dir}/css/main.css`, css);
      got = pageWith('<link rel="stylesheet" href="css/main.css">');
      assert.ok(got.externalStylesheets.length >= 1, css);
    }
    // Der se @import (browser ignore karta hai) aur cycle:
    // fail-closed, chupchaap pass nahi.
    writeFileSync(`${dir}/css/main.css`,
      'body{color:#000} @import "print.css";');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(got.unresolvedImports.length >= 1, 'der se @import');
    writeFileSync(`${dir}/css/main.css`, '@import "main.css"; body{color:#000}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.ok(got.unresolvedImports.length >= 1, '@import cycle');
    // Gayab imported file bhi fail-closed.
    writeFileSync(`${dir}/css/main.css`, '@import "nahi-hai.css"; body{color:#000}');
    got = pageWith('<link rel="stylesheet" href="css/main.css">');
    assert.deepEqual(got.missingStylesheets, ['nahi-hai.css']);
    // Inline <style> ke andar local @import bhi resolve hota hai.
    writeFileSync(`${dir}/css/print.css`, '@media print { body { color: #000 !important; background: #fff !important; } }');
    got = pageWith('<style>@import "css/print.css"; body{color:#8aa892;background:#2e9e5b}</style>');
    assert.deepEqual(findViolationsFromRules(got.rules, {}), [], 'inline style @import');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const page of PAGES) {
  const got = pageCss(page);
  const { html, print, screen, pageRules } = got;

  test(`${page.file}: print-effective contrast mapdand paar (text 7:1, lakeer 4.5:1, bg safed)`, () => {
    assert.ok(got.hasPrintRules, '@media print rule hai');
    assert.deepEqual(
      got.externalStylesheets, [],
      'bahari stylesheet guard jaanch nahi sakta — local CSS rakho'
    );
    assert.deepEqual(got.missingStylesheets, [], 'linked/imported stylesheet disk par hai');
    assert.deepEqual(got.unresolvedImports, [], '@import resolve hona chahiye');
    assert.deepEqual(findViolationsFromRules(got.rules, page.hidden), []);
    assert.deepEqual(inlineStyleViolations(html, got.rules), []);
    assert.deepEqual(colorSchemeViolations(got.rules), []);
  });

  test(`${page.file}: hidden allowlist sach hai (container print mein chhupa hai)`, () => {
    for (const [sel, container] of Object.entries(page.hidden)) {
      if (container === '.no-print') {
        assert.match(html, /class="[^"]*no-print/, `${sel} ka container no-print hai`);
        assert.match(print, /\.no-print \{[^}]*display: none/, '.no-print print mein chhupa');
      } else {
        const esc = container.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.match(
          print,
          new RegExp(`${esc}[^{]*\\{[^}]*display: none`),
          `${sel} ka container ${container} print mein chhupa`
        );
      }
    }
  });

  test(`${page.file}: @page hai, print chaudaai page se bahar nahi (overflow guard)`, () => {
    const inPrint = /@page \{[^}]*size:\s*A4/.test(print);
    const outside = pageRules.some((b) => /size:\s*A4/.test(b.body));
    assert.ok(inPrint || outside, '@page A4 pinned');
    for (const m of print.matchAll(/(?:^|[;{]\s*)width:\s*([\d.]+)mm/g)) {
      assert.ok(Number(m[1]) <= 190, `print width ${m[1]}mm A4 ke andar`);
    }
    if (html.includes('<table')) {
      assert.match(
        print,
        /overflow-wrap: break-word|table-layout: fixed/,
        'table overflow guard print mein hai'
      );
    }
    if (html.includes('<pre')) {
      assert.match(print, /pre \{[^}]*white-space: pre-wrap/, 'pre print mein lapet-ta hai');
    }
  });

  const hasTicks = page.ticks ?? ((html.match(/☐/g) || []).length >= 10);
  if (hasTicks) {
    test(`${page.file}: tick-box pen ke layak (16pt pinned)`, () => {
      const m = print.match(/\.tick \{[^}]*font-size:\s*([\d.]+)pt/);
      assert.ok(m && Number(m[1]) >= 15, `tick font-size ${m?.[1]}pt >= 15pt`);
      assert.ok((html.match(/☐/g) || []).length >= 10, 'tick-box maujood hain');
    });
  }

  const checkboxSel =
    page.checkbox ?? (html.includes('type="checkbox"') ? 'input[type="checkbox"]' : null);
  if (checkboxSel) {
    test(`${page.file}: checkbox print mein kaali border, pen ke layak size`, () => {
      const esc = checkboxSel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = print.match(new RegExp(`${esc} \\{([^}]*)\\}`));
      assert.ok(m, 'print checkbox rule hai');
      assert.match(m[1], /border:[^;]*#000/, 'checkbox border kaali');
      assert.match(m[1], /background: #fff/, 'checkbox background safed');
      const mm = m[1].match(/width:\s*([\d.]+)mm/);
      if (mm) {
        assert.ok(Number(mm[1]) >= 4, `checkbox ${mm[1]}mm >= 4mm`);
      } else {
        const em = screen.match(new RegExp(`${esc} \\{[^}]*width:\\s*([\\d.]+)em`));
        const bodyPt = print.match(/body \{[^}]*font-size:\s*([\d.]+)pt/);
        assert.ok(em && bodyPt, 'checkbox em size + print body pt pinned');
        const sizeMm = Number(em[1]) * Number(bodyPt[1]) * (25.4 / 72);
        assert.ok(sizeMm >= 4, `checkbox andaza ${sizeMm.toFixed(2)}mm >= 4mm`);
      }
    });
  }
}

test('index/verify (styles.css): app print mein touch/skip/overlay chhupe, QR chhapta hai', () => {
  const { print } = pageCss(PAGES.find((p) => p.file === 'index.html'));
  assert.match(print, /\.skip-link, #touch, #loading-skeleton, #share-qr-overlay \{[^}]*display: none/);
  assert.doesNotMatch(print, /#share-qr \{[^}]*display: none/, 'QR print se chhupa nahi');
  assert.match(print, /header, main, footer \{[^}]*max-width: none/, 'column page chaudaai par');
});

test('sach board: guard doc UNTESTED + users 0 + revenue ₹0 kehta hai', () => {
  for (const path of [
    'docs/PRINT-CONTRAST-GUARD-WAVE35.md',
    'docs/PRINT-GUARD-NEW-PAGE-WAVE36.md',
    'docs/PRINT-GUARD-CSS-WAVE37.md',
  ]) {
    const doc = read(path);
    assert.match(doc, /UNTESTED/, path);
    assert.match(doc, /users 0/, path);
    assert.match(doc, /revenue ₹0/, path);
    assert.doesNotMatch(doc, /users [1-9]/i, path);
  }
});
