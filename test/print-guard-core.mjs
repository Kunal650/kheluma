// Print guard core — Wave 35/36/37 mein bana, Wave 38
// Task 253 mein cascade kinaron ke liye sakht kiya gaya aur
// test/print-contrast-guard.test.mjs se alag module bana
// taaki test/print-cascade-wave38.test.mjs bhi wahi guard
// jaanch sake. Wave 39 Task 258 mein @layer ke kinare
// (escaped/galat naam, @import layer() grammar, shart
// wali ghoshna ka kram) band kiye gaye. Wave 40 Task 263
// mein escaped/encoded kinare aur band kiye gaye: value
// aur selector ke escape decode hote hain (string ke
// andar nahi), comment hex-escape ko jod nahi sakta.
// Wave 41 Task 268 mein aur kinare band kiye gaye:
// punctuation/digit escape se bana nakli shield
// (\!important, \#000, rgb\(0,0,0), opacity:\31),
// media attribute mein CSS escape (browser decode nahi
// karta), HTML entity ke kinare (&#X..;, bina-semicolon),
// bad-string newline ke baad comment mein ghula shield,
// CSS-whitespace-na-hone wale akshar (VT/NBSP), textarea/
// title/bogus-comment/script-double-escape ke andar nakli
// shield, aur BOM/UTF-16/@charset/meta-charset encoding.
// Wave 42 Task 273 mein encoding kinare aur band kiye
// gaye: meta charset ka asal prescan (comment/attribute
// ke andar nakli meta, data-charset, bina http-equiv wala
// content, anjaan label ke baad doosra meta), utf-16 ke
// alias label (unicode/ucs-2), anjaan @charset par page
// encoding fallback, x-user-defined ka asal decode,
// der se/escaped @charset ke baad @import, aur null/
// U+FFFD/control akshar wala nakli shield.
// Wave 43 Task 278 mein charset kinare aur band kiye
// gaye: prescan ab spec ka asal algorithm hai (<!-->
// overlap comment, generic tag ke naam mein slash,
// <meta = charset=...> mein = se shuru attribute naam,
// bogus charset attribute ke saath content wali ghoshna
// nahi lagti, content mein unmatched quote, 1024 byte
// mein adhoora meta tag), meta mein x-user-defined
// browser windows-1252 maanta hai (CSS @charset mein
// nahi), aur @charset ka label pehle 1024 byte tak
// padha jaata hai (purana guard 128 par rukta tha).
// Sach: asal print UNTESTED hai, users 0, revenue ₹0 —
// ye CSS-level sim hai, kagaz ka saboot nahi.
// Detail: docs/PRINT-CASCADE-WAVE38.md,
// docs/PRINT-LAYER-WAVE39.md, docs/PRINT-ESCAPED-WAVE40.md,
// docs/PRINT-ESCAPE-WAVE41.md, docs/PRINT-ENCODING-WAVE42.md,
// Wave 44 Task 283 mein meta scan asal browser wala
// hua: entity wala charset/http-equiv/content, head
// mein 1024 ke baad wala meta, script/title/attribute
// ke andar nakli meta ke baad asal meta, <!-- --!>
// ke baad meta, aur <?xml encoding?> ghoshna band
// hue; noscript/template/foreign meta par guard
// fail-closed hai (browser alag-alag maante hain).
// docs/PRINT-CHARSET-WAVE43.md,
// docs/PRINT-META-WAVE44.md.
// Wave 45 Task 288 mein tokenizer kinare aur band
// hue: script double-escape ke andar nakli meta/style,
// <!-- --!-> band comment, bogus doctype ke baad meta,
// template ke baad head mein late meta, entity-space
// text, kai ambiguous meta, aur attribute/unclosed/
// iframe ke andar nakli style/link shield (style/link/
// inline ab regex nahi, asal element tokenizer se
// aate hain). Detail: docs/PRINT-TOKENIZER-WAVE45.md.
// Wave 46 Task 293 mein script/style raw-text escape
// ke aur roop band hue: HTML style mein CDATA nakli
// shield, SVG style mein mila-jula CDATA/comment leak,
// noscript raw-text ant (comment/script/textarea ke
// andar ka </noscript> asal ant hai) aur scripting-
// band mahaul ka leak-only scan, SVG/MathML ke andar
// template/noscript (wahan woh aam tatva hain, andar
// ka style lagta hai), MathML text integration point
// (mtext/mi aadi) ka link/CDATA, galat namespace ke
// integration point (math desc/title, svg annotation-
// xml) ka nakli shield, select ke andar ignore hone
// wala style/link/title/noscript, shadowrootmode
// template, <base href> se badla stylesheet raasta,
// font/body-link/SVG color presentation attribute,
// iframe/object/embed ka nested document, aur CSS
// top-level CDO/CDC. Detail:
// docs/PRINT-SCRIPT-ESCAPE-WAVE46.md.
// Wave 47 Task 298 mein CDATA ke aur roop band hue:
// template ke andar svg/math ka asal CDATA (uske andar
// ka </template> band nahi karta, shield inert hai),
// SVG style ke andar integration point
// (foreignObject/desc/title, math mtext) mein CDATA
// bogus comment, style ke andar breakout tag se style
// band, integration ke peeche </style> ignore, style
// text mein entity decode aur HTML template ka text
// descendant na hona, integration ke andar khule
// special tatva ke peeche </desc>/</mtext> ignore
// (CDATA bogus hi rehta hai), aur meta scan mein
// integration/breakout ke baad CDATA bogus comment ke
// peeche wala meta ghoshna. Namespace ab poore
// element stack se tay hota hai. Detail:
// docs/PRINT-CDATA-WAVE47.md.
// Wave 48 Task 304 mein namespace ke aur kinare band
// hue: MathML text integration point ke andar
// mglyph/malignmark MathML tatva hain (HTML nahi —
// unke andar CDATA asal hai, link/style nakli
// shield hai), foreign end tag integration/special
// foreign tatva ke peeche bhi apne tatva ko band
// karta hai (</g> desc ke peeche, </math> mtext ke
// peeche — purana guard ignore karke CDATA bogus
// maan kar nakli shield PASS deta tha), template/
// noscript ke andar ka end tag bahar ka tatva band
// nahi karta (purana guard stack bigaad kar crash
// bhi karta tha), svg ke andar ka <html> foreign
// tatva hai, integration ke andar body/head/html/
// caption/td/tr aadi token tatva bante hi nahi,
// SVG style ke andar foreign select/template ke
// peeche </style> asal ant hai (special sirf asal
// namespace se hai), style ke andar integration ke
// neeche nested foreign se breakout style band
// nahi karta, select ke andar svg/math token
// ignore hai aur input/textarea select band karta
// hai, aur svg/math tatva ka apna color
// presentation attribute bhi jaancha jaata hai.
// Detail: docs/PRINT-NAMESPACE-WAVE48.md.
// Wave 49 Task 309 mein cross-nested svg/math band
// hua: foreign tatva ke andar <math>/<svg> token
// apna namespace nahi laata, parent ka namespace
// leta hai (svg>math SVG tatva hai, uska mtext
// integration nahi hai; math>svg MathML tatva hai,
// uska desc integration nahi hai). Sirf MathML
// annotation-xml ke andar <svg> SVG namespace ka
// hai, aur integration point/HTML jagah mein
// svg/math apne namespace ke hain. Purana guard
// token naam se namespace maan kar svg>math>mtext
// aur math>svg>desc ke link/style/CDATA shield
// asal maan kar PASS deta tha, aur svg>math ke
// andar ka safed SVG style dekh hi nahi paata tha.
// Detail: docs/PRINT-NAMESPACE-WAVE49.md.
// Wave 50 Task 314 mein cross-nested aur kinare
// band hue: breakout pop MathML annotation-xml par
// rukta hai (encoding na ho tab bhi div usi ke
// andar HTML banta hai, uske baad CDATA asal hai),
// SVG style ke andar ka nested style khud bhi
// stylesheet hai (uska media outer se alag ho
// sakta hai), aur style ke andar noscript ka text
// kaccha markup samet hai (tag samet kaala rule
// shield nahi hai). Purana guard teeno par PASS
// deta tha jabki kagaz par safed chhapta tha.
// Detail: docs/PRINT-CROSS-NESTED-WAVE50.md.
// Wave 51 Task 319 mein annotation/foreign-content
// ke aur kinare band hue: integration point
// (desc/title/foreignObject, mtext/mi aadi,
// annotation-xml encoding text/html) ke andar
// basefont/bgsound turant band hone wale tatva
// hain, isindex tatva banta hi nahi (form banta
// hai) aur frameset token ignore hai (svg/math
// frameset-ok band kar chuka hai) — purana guard
// inhe special tatva stack mein rakh kar
// </desc>/</mtext>/</annotation-xml> rok deta tha,
// isliye uske baad wala foreign link/CDATA shield
// asal maan kar PASS deta tha, jabki kagaz par
// safed chhapta tha. Foreign jagah mein yehi naam
// aam svg/math tatva hain, wahan kuch nahi badla.
// Detail: docs/PRINT-ANNOTATION-WAVE51.md.
// Wave 52 Task 324 mein basefont ke aur roop aur
// doosre purane tatva band hue: xmp raw-text hai
// par p band karta hai (raw skip stack nahi badalta
// tha, isliye desc>p>xmp ke baad wala nakli shield
// asal maan kar PASS deta tha), li/dd/dt/search bhi
// p band karte hain, rb/rtc/rp/rt ruby scope mein
// implied end tag chalate hain (ruby>p/li>rb ke
// peeche p/li girta hai), caption/colgroup/tbody/
// td/tfoot/th/thead/tr integration ke andar ignore
// hain chahe table foreign seema ke bahar ho (purana
// guard table ancestor dekh kar unhe special tatva
// rakh kar </desc> rok deta tha), frame void/ignore
// hai aur frameset ke andar frame src nested
// document hai (fail-closed), aur dialog/search/
// keygen special tatva hain. Foreign jagah mein
// yehi naam aam svg/math tatva hain, wahan kuch
// nahi badla.
// Detail: docs/PRINT-BASEFONT-WAVE52.md.
// Wave 53 Task 329 mein p-band aur kinare band
// hue: address/article/aside/div jaise p-band
// tatva aur button-scope seema jaanchi gayi —
// woh sahi the, par caption button-scope seema
// hai aur uske andar ka p caption band hone par
// girta hai: caption/col/colgroup/tbody/td/
// tfoot/th/thead/tr token aur </table> caption
// (p samet) band karte hain, table ke andar
// doosra table (td/caption ke bina) purani table
// band karta hai, aur </table> caption/select/
// object/marquee/applet ke peeche bhi table band
// karta hai. Purana guard caption/table khula
// rakh kar </desc> rok deta tha aur nakli shield
// asal maan kar PASS deta tha. Saath mein jhoothe
// fail band hue: button-button scope seema ke
// paar nahi girta, doosra form ignore hai (p
// nahi girta), option/optgroup sirf current node
// giraata hai, li/dd/dt special tatva ke peeche
// nahi girta, a marker seema ke paar nahi girta,
// aur select ke andar plaintext meta scan nahi
// rokta. Foreign jagah mein yehi naam aam
// svg/math tatva hain, wahan kuch nahi badla.
// Detail: docs/PRINT-P-BAND-WAVE53.md.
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
  const varIdents = [];
  let rest = ` ${value} `;
  const cut = (start, end) => { rest = `${rest.slice(0, start)} ${rest.slice(end)}`; };
  // String aur url(...) ke andar ka text rang nahi hai.
  rest = rest.replace(/"[^"\n\r\f]*"|'[^'\n\r\f]*'/g, ' ');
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
    // resolveVar {values, maybeUndefined} deta hai: values
    // woh saari paribhashaayein jo kisi print mahaul/DOM
    // jagah par asal value ban sakti hain (Wave 38: dark-
    // only achhi paribhasha light print ki buri paribhasha
    // ko nahi dhakti, ancestor scope wali bhi sambhav hai).
    // maybeUndefined ho to fallback bhi sambhav value hai;
    // fallback na ho to fail-closed.
    const resolved = resolveVar ? resolveVar(name) : null;
    if (resolved != null) {
      for (const value of resolved.values) {
        const sub = extractColors(value, resolveVar, depth + 1);
        colors.push(...sub.colors);
        unresolved.push(...sub.unresolved);
        varIdents.push(...sub.idents);
      }
      if (resolved.maybeUndefined) {
        if (fallback) {
          const sub = extractColors(fallback, resolveVar, depth + 1);
          colors.push(...sub.colors);
          unresolved.push(...sub.unresolved);
          varIdents.push(...sub.idents);
        } else {
          unresolved.push(`var(${name}) kuch print mahaul mein bina paribhasha`);
        }
      }
    } else if (fallback) {
      const sub = extractColors(fallback, resolveVar, depth + 1);
      colors.push(...sub.colors);
      unresolved.push(...sub.unresolved);
      varIdents.push(...sub.idents);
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
    // Var ke andar ke anjaan shabd bhi ullanghan hain
  // (Wave 41: --ink:banana wala var nakli shield tha,
  // sub.idents gir jaate the).
  return { colors, unresolved, idents: [...idents, ...varIdents] };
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
// CSS whitespace sirf tab/LF/FF/CR/space hai. VT, NBSP,
// U+2028 aadi JS ke \s/trim mein aate hain par CSS mein
// woh ident/delim akshar hain — trim karne se nakli
// shield banta tha (Wave 41: color:\v#000, @media\vprint,
// !\u00a0important browser mein galat hain, guard unhe
// sahi maan kar PASS deta tha).
const CSS_WS = '[ \t\n\f\r]';
const cssTrim = (s) =>
  s.replace(new RegExp(`^${CSS_WS}+|${CSS_WS}+$`, 'g'), '');
// String token ka ant: band quote ke baad wala index.
// Bina-escape newline string ko wahi khatm kar deta hai
// (bad-string token, Wave 41) — uske baad wala /* asal
// comment hai aur shield ko ghula sakta hai; purana
// scanner agle quote tak string maan kar shield bacha
// leta tha. Escape ke baad newline line-continuation hai.
function skipString(s, i) {
  const quote = s[i];
  let j = i + 1;
  while (j < s.length) {
    const c = s[j];
    if (c === quote) return j + 1;
    if (c === '\n' || c === '\r' || c === '\f') return j;
    if (c === '\\') {
      j += s[j + 1] === '\r' && s[j + 2] === '\n' ? 3 : 2;
      continue;
    }
    j++;
  }
  return j;
}
function stripComments(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      const j = skipString(css, i);
      out += css.slice(i, j);
      i = j;
    } else if (c === '\\' && i + 1 < css.length && !/[\n\r\f]/.test(css[i + 1])) {
      // Escaped slash comment shuru nahi karta (\/ ident ka
      // hissa hai); \\ ke baad wala /* asal comment hai.
      out += css.slice(i, i + 2);
      i += 2;
    } else if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      // Comment tokenon ke beech whitespace hai, par hex
      // escape ke turant baad woh ident ko aage ke aksharon
      // se jod nahi sakta: \62/**/lack browser mein "b" aur
      // "lack" do ident hain (galat value), "black" nahi.
      // Wahan space ki jagah sentinel rakho taaki baad wala
      // escape-decode use jod na de (Wave 40: warna nakli
      // kaala shield ban jaata tha). Comment ke andar ka
      // escape comment khatm nahi karta — pehla */ hi
      // khatm karta hai, browser ki tarah.
      out += /\\[0-9a-fA-F]{1,6}$/.test(out) ? '\u0000' : ' ';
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
      i = skipString(s, i) - 1;
    } else if (c === '\\') i++; // escaped char structural nahi hai (Wave 40)
    else if (c === '(' || c === '[') d++;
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
      i = skipString(s, i) - 1;
    } else if (c === '\\') i++; // escaped char structural nahi hai (Wave 40)
    else if (c === '(' || c === '[') d++;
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
      j = skipString(css, j) - 1;
    } else if (c === '\\') j++; // \{ \; \} block nahi kholte/band karte
    else if (c === '(' || c === '[') d++;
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
      j = skipString(css, j) - 1;
    } else if (c === '\\') j++;
    else if (c === '{') d++;
    else if (c === '}' && --d === 0) return j;
  }
  return css.length;
}
const normSel = (s) =>
  canonicalizeSelectorEscapes(cssTrim(s))
    .replace(new RegExp(`${CSS_WS}+`, 'g'), ' ')
    .replace(new RegExp(`${CSS_WS}*([>+~])${CSS_WS}*`, 'g'), '$1')
    .replace(new RegExp(`\\[${CSS_WS}+`, 'g'), '[')
    .replace(new RegExp(`${CSS_WS}+\\]`, 'g'), ']')
    .replace(new RegExp(`${CSS_WS}*=${CSS_WS}*`, 'g'), '=')
    .replace(/(^|[ \t\n\f\r>+~])([a-zA-Z][a-zA-Z0-9-]*)/g,
      (m, pre, el) => pre + el.toLowerCase())
    .replace(/::?([a-zA-Z][a-zA-Z-]*)/g,
      (m, p) => m.slice(0, m.length - p.length) + p.toLowerCase());

// CSS ident token (escape samet): \61 = a, a\-b = a-b.
// Wave 39: escaped layer/at-rule/property naam purane guard
// ko alag naam dikhta tha — @layer \61, b; ghoshna ke baad
// @layer a print override naya (baad wala) layer maan kar
// shield ban jaata tha, jabki kagaz par b ka safed jeet-ta
// tha. Naam hamesha decode karke milao.
function decodeEscapeAt(s, i) {
  // s[i] === '\\'; newline/EOF ke baad escape galat hai.
  if (i + 1 >= s.length || /[\n\r\f]/.test(s[i + 1])) return null;
  const hex = /^[0-9a-fA-F]{1,6}/.exec(s.slice(i + 1));
  if (hex) {
    let end = i + 1 + hex[0].length;
    // Ek whitespace escape ka terminator hai, naam ka hissa nahi.
    if (end < s.length && /[ \t\n\r\f]/.test(s[end])) {
      end += s[end] === '\r' && s[end + 1] === '\n' ? 2 : 1;
    }
    const cp = parseInt(hex[0], 16);
    const value = cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)
      ? '\uFFFD' : String.fromCodePoint(cp);
    return { value, end };
  }
  return { value: s[i + 1], end: i + 2 };
}
function decodeCssEscapes(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    // Comment-sentinel (stripComments) token separator hai,
    // ident jodne wala terminator nahi (Wave 40).
    if (s[i] === '\u0000') { out += ' '; continue; }
    if (s[i] === '\\') {
      const esc = decodeEscapeAt(s, i);
      if (esc) { out += esc.value; i = esc.end - 1; continue; }
    }
    out += s[i];
  }
  return out;
}
// String ke andar ka escape (Wave 40): \22 = ", \ newline
// line-continuation hai (gayab), \x = x. Ye sirf string
// token ke liye hai — ident escape se alag hai.
function decodeStringEscapes(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\\') { out += s[i]; continue; }
    const next = s[i + 1];
    if (next === undefined) { out += '\uFFFD'; break; }
    if (/[\n\r\f]/.test(next)) {
      i += next === '\r' && s[i + 2] === '\n' ? 2 : 1;
      continue;
    }
    const esc = decodeEscapeAt(s, i);
    out += esc.value;
    i = esc.end - 1;
  }
  return out;
}
// Declaration value ke escape decode karo, string ke andar
// ke nahi (Wave 40). Purana guard value jaisi hai waisi
// padhta tha, isliye poori-escaped value adrishya thi:
// color:\77\68\69\74\65 (white), color:#\66\66\66 (#fff),
// color:\72\67\62(255,255,255), var ka fallback, escaped
// !important (!import\61nt), background-clip:te\78t,
// filter:opacit\79(.2), color-scheme:light dar\6b — sab
// PASS de dete the jabki kagaz par safed/adrishya chhapta
// tha. String ke andar ka escape rang nahi hai
// (content:"\77hite" safed text nahi hai), isliye string
// jaisi hai waisi rehti hai. Ek hi baar decode hota hai:
// \\77hite (escaped backslash) white nahi banta.
function decodeValueEscapes(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      const j = skipString(s, i);
      out += s.slice(i, j);
      i = j - 1;
    } else if (c === '\u0000') {
      out += ' '; // comment-sentinel: separator, jod nahi
    } else if (c === '\\') {
      const esc = decodeEscapeAt(s, i);
      if (esc) { out += esc.value; i = esc.end - 1; }
      else out += c;
    } else out += c;
  }
  return out;
}
// Selector ke escape canonical roop mein (Wave 40):
// .\78 = .x aur :\72oot = :root hai, isliye escaped
// selector plain print override/hidden container se
// milna chahiye (purana guard alag maan kar jhootha fail
// deta tha). Ulta chhed zyada khatarnak tha: .x\:hover
// class "x:hover" hai, :hover pseudo nahi — purana guard
// use print-adrishya maan kar safed rang PASS de deta
// tha. Isliye ident-safe akshar decode hota hai, baaki
// (colon, space, dot...) 6-ank canonical escape mein
// rehta hai taaki uska matlab na badle. Attribute string
// ka escape bhi decode hota hai: [class="\78"] = [class="x"].
function canonicalizeSelectorEscapes(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      const j = skipString(s, i);
      const closed = j > i + 1 && s[j - 1] === c;
      const raw = s.slice(i, j);
      const inner = s.slice(i + 1, closed ? j - 1 : j);
      const decoded = decodeStringEscapes(inner);
      out += /["\\]/.test(decoded) || /[\u0000-\u001f]/.test(decoded)
        ? raw : `"${decoded}"`;
      i = j - 1;
    } else if (c === '\\') {
      const esc = decodeEscapeAt(s, i);
      if (!esc) { out += c; continue; }
      const v = esc.value;
      out += /[a-zA-Z0-9_-]/.test(v) || v.codePointAt(0) >= 0x80
        ? v
        : `\\${v.codePointAt(0).toString(16).padStart(6, '0')}`;
      i = esc.end - 1;
    } else if (c === '\u0000') out += ' ';
    else out += c;
  }
  return out;
}
const isIdentStart = (c) =>
  c !== undefined && (/[a-zA-Z_]/.test(c) || c.codePointAt(0) >= 0x80);
const isIdentChar = (c) =>
  c !== undefined && (/[a-zA-Z0-9_-]/.test(c) || c.codePointAt(0) >= 0x80);
function parseIdentToken(s, start = 0) {
  let i = start;
  let value = '';
  if (s[i] === '-') {
    const next = s[i + 1];
    if (!(isIdentStart(next) || next === '-' || next === '\\')) return null;
    value = '-';
    i++;
  } else if (isIdentStart(s[i])) {
    value = s[i];
    i++;
  } else if (s[i] !== '\\') {
    return null;
  }
  while (i < s.length) {
    if (s[i] === '\\') {
      const esc = decodeEscapeAt(s, i);
      if (!esc) return null;
      value += esc.value;
      i = esc.end;
    } else if (isIdentChar(s[i])) {
      value += s[i];
      i++;
    } else break;
  }
  return value ? { value, end: i } : null;
}
// @layer naam: <ident> ('.' <ident>)* — dot ke aas-paas
// whitespace nahi chalti (@layer a . b galat hai, browser
// poora rule phenk deta hai; purana guard use parent layer
// a maan kar shield bana deta tha — Wave 39).
function parseLayerNameAt(s, start) {
  const first = parseIdentToken(s, start);
  if (!first) return null;
  const segments = [first.value];
  let i = first.end;
  while (s[i] === '.') {
    const seg = parseIdentToken(s, i + 1);
    if (!seg) return null;
    segments.push(seg.value);
    i = seg.end;
  }
  return { segments, end: i };
}
const skipWs = (s, i) => { while (i < s.length && /[ \t\n\f\r\u0000]/.test(s[i])) i++; return i; };
// @layer block ka naam: khaali = anonymous, warna ek hi
// layer-name aur kuch nahi (@layer a b / @layer a, b {}
// galat hain). null = galat, fail-closed.
function parseLayerBlockName(rest) {
  const s = cssTrim(rest);
  if (!s) return { segments: null };
  const name = parseLayerNameAt(s, 0);
  if (!name || skipWs(s, name.end) !== s.length) return null;
  return { segments: name.segments };
}
// @layer a, b.c; ghoshna: naam-soochi, trailing comma ya
// bina-comma do naam galat hain. null = galat, fail-closed.
function parseLayerStatementNames(rest) {
  const names = [];
  let i = skipWs(rest, 0);
  if (i >= rest.length) return null;
  for (;;) {
    const name = parseLayerNameAt(rest, i);
    if (!name) return null;
    names.push(name.segments);
    i = skipWs(rest, name.end);
    if (i >= rest.length) return names;
    if (rest[i] !== ',') return null;
    i = skipWs(rest, i + 1);
    if (i >= rest.length) return null;
  }
}
// Prelude ka at-rule naam, escape decode karke (@lay\65r =
// @layer). rest naam ke turant baad ka hissa hai.
function parseAtPrelude(prelude) {
  if (!prelude.startsWith('@')) return null;
  const ident = parseIdentToken(prelude, 1);
  if (!ident) return null;
  return { at: ident.value.toLowerCase(), rest: prelude.slice(ident.end) };
}

// Value/media mein woh escape jo browser mein token ka
// roop badal deta hai (Wave 41): punctuation ka escape
// ident akshar hai, structural nahi — \!important
// important nahi hai, \#000 hash rang nahi hai,
// rgb\(0,0,0) function nahi hai, rgb(0\,0\,0) aur
// opacity:100\% galat hain; browser poori declaration
// phenk deta hai. Guard decode karke unhe asal kaala
// shield maan leta tha aur safed chhapta tha. Waisa hi
// ank ka escape token ki shuruaat mein ident hai, number
// nahi: opacity:\31, rgb(\30,0,0). String ke andar ka
// escape aur url(...) ke andar ka escape (url(w\.css))
// asal hai, woh nahi ginna jaata. Aisi declaration
// fail-closed ullanghan hai aur shield kabhi nahi banti.
function hasInvalidEscape(raw, allowReplacement = false) {
  let prev = '';
  let prevWasEscape = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '"' || c === "'") {
      i = skipString(raw, i) - 1;
      prev = '"'; prevWasEscape = false;
      continue;
    }
    if ((c === 'u' || c === 'U') &&
        /^url\(/i.test(raw.slice(i, i + 4)) &&
        !/[a-zA-Z0-9_-]/.test(prev)) {
      // url token ke andar escape asal file-naam hai.
      let j = i + 4;
      while (j < raw.length && raw[j] !== ')') {
        if (raw[j] === '"' || raw[j] === "'") j = skipString(raw, j);
        else if (raw[j] === '\\') j += 2;
        else j++;
      }
      i = j;
      prev = ')'; prevWasEscape = false;
      continue;
    }
    // VT/NBSP/U+2028 aadi CSS whitespace nahi hain —
    // value mein woh ident/delim hain, declaration galat
    // hai (color:\v#000 nakli shield tha, Wave 41).
    if (/[\u000b\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]/.test(c)) {
      return true;
    }
    // Null/control/U+FFFD (Wave 42): tooti encoding se bana
    // akshar value mein kachra ident/delim hai — browser
    // declaration phenk deta hai, par guard rang nikaal kar
    // use kaala shield maan leta tha (color:<FFFD>#000,
    // opacity:1<FFFD>, display:none<null> inline chhupana).
    // Media query mein U+FFFD feature value ka asal ident
    // ho sakta hai ((unknown:<FFFD>) lag sakta hai), isliye
    // wahan allowReplacement hai; type ka milaan token se
    // hota hai (print<FFFD> print nahi hai).
    if (/[\u0001-\u0008\u000e-\u001f\u007f]/.test(c) ||
        (c === '\uFFFD' && !allowReplacement)) {
      return true;
    }
    if (c === '\\') {
      const esc = decodeEscapeAt(raw, i);
      if (!esc) return true; // newline/EOF ke baad escape
      const v = esc.value;
      const identSafe = /[a-zA-Z0-9_-]/.test(v) || v.codePointAt(0) >= 0x80;
      if (!identSafe) return true;
      // \0 / \fffd escape bhi wahi kachra ident hai (Wave 42).
      if (/[\u0001-\u0008\u000b\u000e-\u001f\u007f]/.test(v) ||
          (v === '\uFFFD' && !allowReplacement)) return true;
      if (/[0-9]/.test(v) && !prevWasEscape &&
          !/[a-zA-Z0-9_#-]/.test(prev)) return true;
      prev = v; prevWasEscape = true;
      i = esc.end - 1;
      continue;
    }
    prev = c === '\u0000' ? ' ' : c;
    prevWasEscape = false;
  }
  return false;
}
function parseDeclaration(chunk, state) {
  const colon = topLevelIndex(chunk, ':');
  if (colon === -1) return null;
  const propRaw = cssTrim(chunk.slice(0, colon));
  if (!propRaw) return null;
  const ident = parseIdentToken(propRaw, 0);
  let prop = ident && ident.end === propRaw.length ? ident.value : propRaw;
  if (!prop.startsWith('--')) prop = prop.toLowerCase();
  // Value escape decode (string ke andar nahi) taaki
  // escaped rang/keyword/!important asal roop mein
  // jaancha jaaye (Wave 40).
  const rawValue = cssTrim(chunk.slice(colon + 1));
  const invalidEscape = hasInvalidEscape(rawValue);
  let value = decodeValueEscapes(rawValue);
  let important = false;
  const imp = /![ \t\n\f\r]*important[ \t\n\f\r]*$/i.exec(value);
  if (imp) { important = true; value = cssTrim(value.slice(0, imp.index)); }
  return { prop, value, important, invalidEscape, order: state.order++ };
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
  const s = cssTrim(inner).toLowerCase();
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
    name = colon === -1 ? s : cssTrim(s.slice(0, colon));
    value = colon === -1 ? null : cssTrim(s.slice(colon + 1));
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
// Media query ka vyakaran: [only|not] [type] (and|or
// (feature))* ya (feature) (and|or (feature))*. Galat
// query ("print layer", "supports (display:grid)") browser
// "not all" maan kar kabhi nahi lagata — purana guard type
// dekh kar use pakka print shield bana deta tha (Wave 39).
// Media ident token: CSS mein escape decode hota hai,
// HTML media attribute mein guard escape decode nahi
// karta (Wave 41 fail-closed: media="pr\69nt" shield
// nahi banta).
function mediaIdentToken(q, i, cssEscapes) {
  if (cssEscapes) return parseIdentToken(q, i);
  const m = /^-{0,2}[a-zA-Z_\u0080-\uFFFF][a-zA-Z0-9_\-\u0080-\uFFFF]*/
    .exec(q.slice(i));
  return m ? { value: m[0], end: i + m[0].length } : null;
}
function validMediaQuery(q, cssEscapes = true) {
  const tokens = [];
  let i = 0;
  while (i < q.length) {
    if (/[ \t\n\f\r]/.test(q[i])) { i++; continue; }
    if (q[i] === '(') {
      let d = 0; let j = i;
      for (; j < q.length; j++) {
        if (q[j] === '(') d++;
        else if (q[j] === ')' && --d === 0) break;
      }
      if (j >= q.length || !q.slice(i + 1, j).trim()) return false;
      tokens.push('()');
      i = j + 1;
      continue;
    }
    const ident = mediaIdentToken(q, i, cssEscapes);
    if (!ident) return false;
    tokens.push(ident.value.toLowerCase());
    i = ident.end;
  }
  let t = 0;
  if (tokens[t] === 'only' || tokens[t] === 'not') {
    const modifier = tokens[t++];
    if (modifier === 'only' && (tokens[t] === '()' || !tokens[t])) return false;
  }
  if (tokens[t] && tokens[t] !== '()' && !['and', 'or'].includes(tokens[t])) t++;
  else if (tokens[t] === '()') t++;
  else return false;
  while (t < tokens.length) {
    if (!['and', 'or'].includes(tokens[t])) return false;
    t++;
    if (tokens[t] !== '()') return false;
    t++;
  }
  return true;
}
function classifyQuery(query, cssEscapes = true) {
  // @media pr\69nt = print hai; escape decode na ho to
  // anjaan type maan kar print ka safed adrishya ho jaata.
  // Par punctuation/ank escape token badal deta hai
  // ((max-width\:2000px), (max-width:\32 000px) galat
  // query hain, kabhi nahi lagti — Wave 41 nakli shield).
  // HTML media attribute mein CSS escape hota hi nahi:
  // media="pr\69nt" browser ke liye anjaan type hai,
  // guard use print shield maan leta tha (Wave 41).
  if (cssEscapes && hasInvalidEscape(query, true)) {
    return { canPrint: false, printOnly: false, sure: false };
  }
  let q = cssTrim(cssEscapes ? decodeCssEscapes(cssTrim(query)) : cssTrim(query))
    .toLowerCase();
  if (!validMediaQuery(q, cssEscapes)) {
    return { canPrint: false, printOnly: false, sure: false };
  }
  // Type/modifier poora ident token hai (Wave 42):
  // print<FFFD> aur not<FFFD>print print nahi hain —
  // purana \b milaan unhe print shield maan leta tha,
  // jabki browser ke liye woh anjaan media type hai,
  // kabhi nahi lagta. Null byte bhi HTML/CSS mein
  // U+FFFD ban kar yahi karta hai.
  let negate = false;
  let head = mediaIdentToken(q, 0, cssEscapes);
  if (head && (head.value === 'not' || head.value === 'only')) {
    negate = head.value === 'not';
    q = cssTrim(q.slice(head.end));
    head = mediaIdentToken(q, 0, cssEscapes);
  }
  let type = null;
  if (head && !['and', 'or'].includes(head.value)) type = head.value;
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
  // printState: 'always' (har print mein lagega) | 'never'
  // | 'maybe' (dark/light, kagaz chaudaai par nirbhar).
  // Wave 38: 'maybe' wala achha override buri declaration
  // ko nahi dhak sakta — jis mahaul mein woh nahi lagta,
  // wahan bura rang chhapta hai.
  let printState;
  if (!knownType || !typePrint) printState = 'never';
  else if (hasOr) {
    printState = states.some((st) => st !== 'never') || !states.length
      ? 'maybe' : 'never';
  } else if (states.every((st) => st === 'always')) printState = 'always';
  else if (states.some((st) => st === 'never')) printState = 'never';
  else printState = 'maybe';
  const screenPossible = knownType && typeScreen;
  if (negate) {
    const flipped = printState === 'always' ? 'never'
      : printState === 'never' ? 'always' : 'maybe';
    return { canPrint: flipped !== 'never', printOnly: false, sure: flipped === 'always' };
  }
  return {
    canPrint: printState !== 'never',
    printOnly: printState !== 'never' && !screenPossible && type === 'print',
    sure: printState === 'always',
  };
}
// Context ab {ctx, sure} hai: ctx print/leak/screen, sure
// matlab ye shart har print mahaul mein sach hai (A4
// portrait maan kar). Bina media wali stylesheet pakki hai.
function mediaCtx(list, cssEscapes = true) {
  if (!list || !cssTrim(list)) return { ctx: 'leak', sure: true };
  const results = splitTopLevel(list, ',')
    .map((q) => classifyQuery(q, cssEscapes));
  if (!results.some((r) => r.canPrint)) return { ctx: 'screen', sure: false };
  const printOnly = results.every((r) => !r.canPrint || r.printOnly);
  return {
    ctx: printOnly ? 'print' : 'leak',
    sure: results.some((r) => r.sure),
  };
}
function combineCtx(outer, inner) {
  const ctx = outer.ctx === 'screen' || inner.ctx === 'screen' ? 'screen'
    : outer.ctx === 'print' || inner.ctx === 'print' ? 'print' : 'leak';
  return { ctx, sure: outer.sure && inner.sure };
}
const BASE_CTX = { ctx: 'leak', sure: true };
const PRINT_CTX = { ctx: 'print', sure: true };
// Shart anjaan hai (@supports/@container/@scope/unknown
// at-rule): andar ka bura rang sambhav hai, achha override
// pakka nahi — sure gira do (Wave 38).
const unsureCtx = (c) => ({ ctx: c.ctx, sure: false });

// Stylesheet parse karke state.rules / pageRules mein jodo.
// state: {order, rules, pageRules, onImport}
// onImport(prelude, ctx, nested) — pageCss deta hai; synthetic
// mein na ho to @import unresolved maana jaata hai.
// Cascade layer registry (Wave 38, Wave 39 mein sakht):
// layer ka kram pehli ghoshna se banta hai. Bina-layer
// normal declaration har layered normal ko harata hai;
// !important mein ulta — layered !important bina-layer ko,
// aur pehla layer baad wale ko harata hai. Parent layer ke
// apne rule uske sublayeron ko harate hain (beats mein
// Infinity), !important mein ulta.
//
// Ghoshna ki shart (Wave 39): pakki shart (@media print,
// all, portrait — har print mahaul mein sach) ke andar ki
// ghoshna kagaz par pakki hai; shart wali (dark, supports)
// ghoshna ka kram anishchit hai — us par shield nahi
// banta; screen-only ghoshna kagaz par kram banati hi
// nahi, isliye register hi nahi hoti (baad wali asal
// ghoshna apni jagah legi). Pehle se bane layer ko shart
// ke andar dobara ghoshit karna kram anishchit nahi karta.
function layerMode(ctxObj) {
  if (ctxObj.ctx === 'screen') return 'never';
  return ctxObj.sure ? 'certain' : 'uncertain';
}
function registerLayer(state, segments, mode) {
  const rank = [];
  const prefixKeys = [];
  let parent = '';
  for (const seg of segments) {
    const segKey = typeof seg === 'string' ? `n:${seg}` : `a:${seg.anon}`;
    const prefix = parent ? `${parent}\0${segKey}` : segKey;
    prefixKeys.push(prefix);
    if (!state.layerParents.has(parent)) state.layerParents.set(parent, new Map());
    const siblings = state.layerParents.get(parent);
    if (mode === 'never') {
      // Kagaz par ye ghoshna hui hi nahi — jagah mat ghiro.
      rank.push(siblings.has(segKey) ? siblings.get(segKey) : Infinity);
    } else {
      if (!siblings.has(segKey)) {
        siblings.set(segKey, siblings.size);
        if (mode === 'uncertain') state.layerUncertain.add(prefix);
      }
      rank.push(siblings.get(segKey));
    }
    parent = prefix;
  }
  return {
    path: parent,
    segments,
    rank,
    uncertain: mode === 'never' ||
      prefixKeys.some((k) => state.layerUncertain.has(k)),
  };
}
function layerInfoFor(state, parentLayer, segments, ctxObj) {
  const segs = [
    ...(parentLayer ? parentLayer.segments : []),
    ...(segments || [{ anon: state.anonLayers++ }]),
  ];
  return registerLayer(state, segs, layerMode(ctxObj));
}
function parseStylesheet(cssRaw, ctxObj, state, nested = false, layer = null) {
  // CSS preprocessing: null akshar U+FFFD banta hai
  // (comment-sentinel se takraav bhi nahi hota).
  const css = stripComments(cssRaw.replace(/\u0000/g, '\uFFFD'));
  let i = 0;
  let seenRule = false;
  let firstItem = true;
  while (i < css.length) {
    // CDO/CDC (<!-- / -->) sirf stylesheet ke top-level
    // par ruleon ke beech ignore hote hain (Wave 46:
    // <!-- @media print{...} --> ka shield asal hai,
    // purana guard prelude mein ghula kar jhootha fail
    // deta tha). @media/@layer ke andar (nested) woh
    // asal nahi hain — wahan ka shield nakli hi rehta
    // hai. CDO ke baad @charset asal ghoshna nahi hai,
    // isliye firstItem girta hai.
    if (!nested) {
      let j = i;
      while (j < css.length && /[ \t\n\f\r]/.test(css[j])) j++;
      if (css.startsWith('<!--', j)) {
        i = j + 4; firstItem = false; continue;
      }
      if (css.startsWith('-->', j)) {
        i = j + 3; firstItem = false; continue;
      }
    }
    const item = scanItem(css, i);
    const prelude = cssTrim(css.slice(i, item.at));
    if (item.kind === 'eof') {
      if (prelude) {
        handleStatement(prelude, ctxObj, state, nested, seenRule, layer, firstItem);
      }
      break;
    }
    if (item.kind === ';' || item.kind === '}') {
      if (prelude) {
        if (handleStatement(
          prelude, ctxObj, state, nested, seenRule, layer, firstItem
        )) seenRule = true;
        firstItem = false;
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
    firstItem = false;
    handleBlock(prelude, body, ctxObj, state, layer);
  }
}
// Statement (@import/@charset/...) — true agar ye "rule" gina
// jaaye (iske baad @import browser ignore karta hai).
function handleStatement(
  prelude, ctxObj, state, nested, seenRule, layer = null, firstItem = false
) {
  const parsed = parseAtPrelude(prelude);
  if (!parsed) return true;
  const { at, rest } = parsed;
  if (at === 'charset') {
    // Sirf stylesheet ke bilkul shuru ka asal roop
    // @charset "..."; hi @import se pehle chal sakta hai
    // (Wave 42). Der se aaya, escaped naam wala
    // (@charse\74), bina-quote wala ya nested @charset
    // browser ke liye anjaan/galati rule hai — uske baad
    // wala @import der se hai, browser ignore karta hai.
    // Purana guard har @charset ko chhod deta tha, isliye
    // imported kaala shield nakli ban jaata tha.
    const asal = firstItem && !nested &&
      /^@charset[ \t\n\f\r]*("[^"\n\r\f]*"|'[^'\n\r\f]*')$/i.test(prelude);
    return !asal;
  }
  if (at === 'import') {
    if (state.onImport) state.onImport(prelude, ctxObj, nested || seenRule, layer);
    else state.unresolvedImports?.push(prelude);
    return false;
  }
  if (at === 'layer') {
    // @layer a, b; kram ghoshna hai; iske baad import chal
    // sakta hai. Galat ghoshna (@layer; @layer b, a c;)
    // browser phenk deta hai — kram mat banao, fail-closed
    // ullanghan jodo (Wave 39: phantom naam kram badal kar
    // safed ko shield ke peeche chhupa deta tha).
    const names = parseLayerStatementNames(rest);
    if (!names) {
      state.unresolvedImports?.push(`@layer guard jaanch nahi sakta: ${prelude}`);
      return false;
    }
    for (const segments of names) layerInfoFor(state, layer, segments, ctxObj);
    return false;
  }
  return true;
}
const SKIP_BLOCKS = new Set([
  'counter-style', 'font-feature-values',
  'viewport', '-ms-viewport', 'color-profile',
]);
function handleBlock(prelude, body, ctxObj, state, layer = null) {
  const parsed = parseAtPrelude(prelude);
  if (parsed) {
    const { at } = parsed;
    const rest = cssTrim(parsed.rest);
    if (at === 'media') {
      parseStylesheet(body, combineCtx(ctxObj, mediaCtx(rest)), state, true, layer);
    } else if (at === 'layer') {
      // Galat naam wala block (@layer a b / a, b / a . b /
      // .a / 123) browser phenk deta hai — andar ka kaala
      // shield nahi hai, fail-closed ullanghan jodo.
      const name = parseLayerBlockName(rest);
      if (!name) {
        state.unresolvedImports?.push(`@layer guard jaanch nahi sakta: ${prelude}`);
        return;
      }
      const info = layerInfoFor(state, layer, name.segments, ctxObj);
      parseStylesheet(body, ctxObj, state, true, info);
    } else if (at === 'supports' || at === 'container' || at === 'scope') {
      // Shart sach ho sakti hai — andar ke rang kagaz par
      // lag sakte hain, guard jaanchega (fail-closed); par
      // achha override pakka nahi (sure gira, Wave 38).
      parseStylesheet(body, unsureCtx(ctxObj), state, true, layer);
    } else if (at === 'page') {
      if (ctxObj.ctx !== 'screen') {
        state.pageRules.push({ head: prelude, body, ctx: ctxObj.ctx });
        parsePageBody(body, '@page', ctxObj, state, layer);
      }
    } else if (at === 'property') {
      // @property --x { initial-value: ... } var ki paribhasha hai.
      // Naam escaped ho sakta hai: --\69nk = --ink (Wave 40).
      const nameIdent = parseIdentToken(rest, 0);
      const name = nameIdent ? nameIdent.value : rest.split(/\s+/)[0];
      for (const chunk of splitTopLevel(body, ';')) {
        const decl = parseDeclaration(chunk, state);
        if (decl && decl.prop === 'initial-value' && name.startsWith('--')) {
          state.rules.push({
            sel: ':root', selList: ':root', ctx: ctxObj.ctx,
            sure: ctxObj.sure, layer,
            decls: [{
              prop: name, value: decl.value, important: false,
              invalidEscape: decl.invalidEscape, order: decl.order,
            }],
          });
        }
      }
    } else if (at === 'import') {
      // Block wala @import galat CSS hai — fail-closed.
      if (state.onImport) state.onImport(prelude, ctxObj, true, layer);
      else state.unresolvedImports?.push(prelude);
    } else if (at.endsWith('keyframes')) {
      // Wave 38: animation ka rang print par dikh sakta hai
      // (fill forwards) — keyframe rang jaancho. Kaun sa
      // selector animate hota hai guard nahi jaanta, isliye
      // bura keyframe rang fail-closed ullanghan hai.
      const kfName = parseIdentToken(rest, 0);
      parseKeyframeBody(body, kfName ? kfName.value : '?', ctxObj, state, layer);
    } else if (at === 'font-face') {
      // Wave 41: src wala @font-face (unicode-range samet)
      // saara text aise font mein daal sakta hai jiske
      // glyph khaali/safed hon — rang kaala hote hue bhi
      // kagaz khaali chhapta hai. Guard font binary naap
      // nahi sakta, fail-closed ullanghan hai. Bina src
      // wala block inert hai.
      if (ctxObj.ctx !== 'screen') {
        const decls = splitTopLevel(body, ';')
          .map((chunk) => parseDeclaration(cssTrim(chunk), state))
          .filter(Boolean);
        if (decls.some((d) => d.prop === 'src')) {
          state.unresolvedImports?.push(
            '@font-face guard jaanch nahi sakta: src/unicode-range wala font kagaz par khaali glyph chhaap sakta hai'
          );
        }
      }
    } else if (at === 'font-palette-values') {
      // override-colors rang-font ke rang badal deta hai —
      // safed override kagaz par adrishya hai (Wave 41).
      if (ctxObj.ctx !== 'screen') {
        for (const chunk of splitTopLevel(body, ';')) {
          const decl = parseDeclaration(cssTrim(chunk), state);
          if (decl && decl.prop === 'override-colors') {
            state.rules.push({
              sel: '@font-palette-values', selList: '@font-palette-values',
              ctx: ctxObj.ctx, sure: ctxObj.sure, layer,
              decls: [{ ...decl, prop: 'color' }],
            });
          }
        }
      }
    } else if (SKIP_BLOCKS.has(at)) {
      // Font aadi: kagaz par rang nahi laata.
    } else {
      // Unknown at-rule (@starting-style, @-moz-document):
      // andar ka bura rang sambhav, achha override pakka
      // nahi (Wave 38).
      parseStylesheet(body, unsureCtx(ctxObj), state, true, layer);
    }
    return;
  }
  const selectors = splitTopLevel(prelude, ',').map(normSel).filter(Boolean);
  if (selectors.length) parseRuleBody(body, selectors, prelude, ctxObj, state, layer);
}
function parseKeyframeBody(body, name, ctxObj, state, layer) {
  let i = 0;
  while (i < body.length) {
    const item = scanItem(body, i);
    if (item.kind !== '{') { i = item.at + 1; if (item.kind === 'eof') break; continue; }
    const close = matchingBrace(body, item.at);
    const inner = body.slice(item.at + 1, close);
    i = close + 1;
    const decls = splitTopLevel(inner, ';')
      .map((chunk) => parseDeclaration(cssTrim(chunk), state)).filter(Boolean);
    if (decls.length) {
      state.rules.push({
        sel: `@keyframes ${name}`, selList: `@keyframes ${name}`,
        ctx: ctxObj.ctx, sure: ctxObj.sure, layer, decls,
      });
    }
  }
}
// @page ke andar ke rang: page background aur margin-box
// text (@top-center aadi) kagaz par chhapte hain (Wave 38).
function parsePageBody(body, sel, ctxObj, state, layer) {
  const decls = [];
  const flush = () => {
    if (!decls.length) return;
    state.rules.push({
      sel, selList: sel, ctx: ctxObj.ctx, sure: ctxObj.sure,
      layer, decls: [...decls],
    });
    decls.length = 0;
  };
  let i = 0;
  while (i < body.length) {
    const item = scanItem(body, i);
    const chunk = cssTrim(body.slice(i, item.at));
    if (item.kind === '{') {
      const close = matchingBrace(body, item.at);
      const inner = body.slice(item.at + 1, close);
      i = close + 1;
      flush();
      const at = parseAtPrelude(chunk);
      if (at && at.at === 'media') {
        parsePageBody(inner, sel, combineCtx(ctxObj, mediaCtx(at.rest)), state, layer);
      } else if (chunk) {
        parsePageBody(inner, `${sel} ${chunk}`, ctxObj, state, layer);
      }
    } else {
      if (chunk) {
        const at = parseAtPrelude(chunk);
        if (at && (at.at === 'layer' || at.at === 'import')) {
          // @page ke andar layer/import ghoshna guard ke
          // kram mein nahi aati — fail-closed.
          state.unresolvedImports?.push(`@${at.at} guard jaanch nahi sakta: ${chunk}`);
        } else {
          const decl = parseDeclaration(chunk, state);
          if (decl) decls.push(decl);
        }
      }
      i = item.at + 1;
      if (item.kind === 'eof') break;
    }
  }
  flush();
}
// Style rule ka body: declarations + nested rules (& samet).
function parseRuleBody(body, selectors, selListRaw, ctxObj, state, layer = null) {
  const decls = [];
  let i = 0;
  const flush = () => {
    if (!decls.length) return;
    const selList = selectors.join(', ');
    for (const sel of selectors) {
      state.rules.push({
        sel, selList, ctx: ctxObj.ctx, sure: ctxObj.sure,
        layer, decls: [...decls],
      });
    }
    decls.length = 0;
  };
  while (i < body.length) {
    const item = scanItem(body, i);
    const chunk = cssTrim(body.slice(i, item.at));
    if (item.kind === '{') {
      const close = matchingBrace(body, item.at);
      const inner = body.slice(item.at + 1, close);
      i = close + 1;
      if (!chunk) continue;
      flush();
      const at = parseAtPrelude(chunk);
      if (at && at.at === 'media') {
        const ctx2 = combineCtx(ctxObj, mediaCtx(at.rest));
        parseRuleBody(inner, selectors, selListRaw, ctx2, state, layer);
      } else if (at && at.at === 'layer') {
        const name = parseLayerBlockName(at.rest);
        if (!name) {
          state.unresolvedImports?.push(`@layer guard jaanch nahi sakta: ${chunk}`);
          continue;
        }
        const info = layerInfoFor(state, layer, name.segments, ctxObj);
        parseRuleBody(inner, selectors, selListRaw, ctxObj, state, info);
      } else if (at && ['supports', 'container', 'scope'].includes(at.at)) {
        parseRuleBody(inner, selectors, selListRaw, unsureCtx(ctxObj), state, layer);
      } else if (at) {
        // Unknown at-rule rule ke andar (@starting-style):
        // declarations isi selector par sambhav hain, pakke nahi.
        parseRuleBody(inner, selectors, selListRaw, unsureCtx(ctxObj), state, layer);
      } else {
        const nestedSels = [];
        for (const parent of selectors) {
          for (const part of splitTopLevel(chunk, ',')) {
            const n = cssTrim(part);
            if (!n) continue;
            nestedSels.push(normSel(n.includes('&') ? n.replaceAll('&', parent) : `${parent} ${n}`));
          }
        }
        if (nestedSels.length) parseRuleBody(inner, nestedSels, chunk, ctxObj, state, layer);
      }
    } else {
      if (chunk) {
        const at = parseAtPrelude(chunk);
        if (at && (at.at === 'layer' || at.at === 'import')) {
          // Style rule ke andar @layer ghoshna ka kram guard
          // nahi bana sakta — chupchaap chhodne se phantom
          // kram shield bana sakta tha, fail-closed rakho.
          state.unresolvedImports?.push(`@${at.at} guard jaanch nahi sakta: ${chunk}`);
        } else {
          const decl = parseDeclaration(chunk, state);
          if (decl) decls.push(decl);
        }
      }
      i = item.at + 1;
      if (item.kind === 'eof') break;
    }
  }
  flush();
}
function newState(onImport) {
  return {
    order: 0, rules: [], pageRules: [], unresolvedImports: [],
    onImport, layerParents: new Map(), layerUncertain: new Set(),
    anonLayers: 0,
  };
}
const candOf = (rule, decl) => ({
  decl, ctx: rule.ctx, sure: rule.sure, layer: rule.layer, sel: rule.sel,
});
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
  // Logical border (Wave 38): block/inline writing-mode par
  // nirbhar hai — chaaron kinare maan kar jaancho.
  if (/^border-(block|inline)(-(start|end))?(?:-color)?$/.test(prop)) {
    return ['border-top', 'border-right', 'border-bottom', 'border-left'];
  }
  if (prop === 'stop-color') return ['stop'];
  if (prop === 'flood-color') return ['flood'];
  if (prop === 'lighting-color') return ['lighting'];
  if (prop === 'text-emphasis' || prop === 'text-emphasis-color') return ['text-emphasis'];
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
  stop: 4.5, flood: 4.5, lighting: 4.5, 'text-emphasis': 4.5,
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
  'filled', 'open', 'dot', 'double-circle', 'triangle',
  'sesame', 'over', 'under',
  // Lambai/kon ke unit (border: 1.5px solid ...)
  'px', 'pt', 'pc', 'em', 'rem', 'vw', 'vh', 'vmin', 'vmax',
  'svw', 'svh', 'lvw', 'lvh', 'dvw', 'dvh', 'mm', 'cm', 'in',
  'ch', 'ex', 'cap', 'ic', 'lh', 'rlh', 'deg', 'grad', 'rad',
  'turn', 's', 'ms', 'hz', 'khz', 'dpi', 'dpcm', 'dppx', 'fr',
]);
// Cascade precedence (ek hi selector = ek hi specificity;
// alag selector ki buri declaration apne aap ullanghan hai,
// isliye specificity ka jhootha pass nahi banta — Wave 38
// mein jaancha gaya). beats(a, b): a har mahaul mein b ko
// harata hai kya? !important pehle, phir layer (normal mein
// bina-layer > baad wala layer > pehla layer; !important
// mein ulta), phir order. Layer kram anishchit ho to shield
// nahi banta (false).
function beats(a, b) {
  if (a.decl.important !== b.decl.important) return a.decl.important;
  const la = a.layer || null;
  const lb = b.layer || null;
  if (!la && !lb) return a.decl.order > b.decl.order;
  if (a.decl.important) {
    if (la && !lb) return true;
    if (!la && lb) return false;
  } else {
    if (!la && lb) return true;
    if (la && !lb) return false;
  }
  if (la.path === lb.path) return a.decl.order > b.decl.order;
  if (la.uncertain || lb.uncertain) return false;
  const len = Math.max(la.rank.length, lb.rank.length);
  for (let i = 0; i < len; i++) {
    const ra = i < la.rank.length ? la.rank[i] : Infinity;
    const rb = i < lb.rank.length ? lb.rank[i] : Infinity;
    if (ra !== rb) return a.decl.important ? ra < rb : ra > rb;
  }
  return a.decl.order > b.decl.order;
}
const winnerOf = (cands) =>
  cands.reduce((best, c) => (!best || beats(c, best) ? c : best), null);
// Print mein kabhi nahi dikhne wale selector: hover (print
// mein pointer nahi) aur selection/highlight pseudo.
// :focus/:focus-visible jaancha jaata hai (Wave 38 — pehle
// chhoot tha; focused element ka outline chhap sakta hai).
const PRINT_INVISIBLE_SEL =
  /:hover\b|::selection|::highlight|::spelling-error|::grammar-error|::target-text/;

function findViolationsFromRules(rules, hidden = {}) {
  const violations = [];
  // Var paribhashaayein (leak + print dono). Wave 38 model:
  // var ki sambhav value woh har paribhasha hai jo kisi
  // mahaul/DOM jagah par jeet sakti hai — dark-only achhi
  // paribhasha light print ki buri ko nahi dhakti, kisi aur
  // selector (ancestor ho sakta hai) wali buri paribhasha
  // bhi sambhav hai. Paribhasha tabhi hat-ti hai jab usi
  // selector par pakki paribhasha use cascade mein haraye.
  const varDefs = [];
  for (const rule of rules) {
    if (rule.ctx === 'screen' || PRINT_INVISIBLE_SEL.test(rule.sel)) continue;
    for (const decl of rule.decls) {
      if (decl.prop.startsWith('--')) {
        varDefs.push({ name: decl.prop, ...candOf(rule, decl) });
      }
    }
  }
  const ROOT_SELS = [':root', 'html', 'body', '*', ':host'];
  const resolveVarFor = (forSel) => (name) => {
    const defs = varDefs.filter((d) => d.name === name);
    if (!defs.length) return null;
    const possible = defs.filter((d) =>
      !defs.some((g) => g !== d && g.sel === d.sel && g.sure && beats(g, d)));
    const guaranteed = defs.some((d) => d.sure &&
      (d.sel === forSel || ROOT_SELS.includes(d.sel) ||
        forSel.startsWith(`${d.sel} `) || forSel.startsWith(`${d.sel}>`) ||
        forSel.startsWith(`${d.sel}.`) || forSel.startsWith(`${d.sel}:`) ||
        forSel.startsWith(`${d.sel}#`) || forSel.startsWith(`${d.sel}[`)));
    return {
      // Galat-escape wali paribhasha (\#000) asal rang
      // nahi hai — anjaan shabd jod kar fail-closed rakho
      // taaki woh kaala shield na bane (Wave 41).
      values: [...new Set(possible.map((d) =>
        d.decl.invalidEscape ? `${d.decl.value} guard-invalid-escape` : d.decl.value))],
      maybeUndefined: !guaranteed,
    };
  };

  const bySelProp = new Map();
  for (const rule of rules) {
    if (rule.ctx === 'screen' || PRINT_INVISIBLE_SEL.test(rule.sel)) continue;
    for (const decl of rule.decls) {
      const key = `${rule.sel}\0${decl.prop}`;
      if (!bySelProp.has(key)) bySelProp.set(key, []);
      bySelProp.get(key).push(candOf(rule, decl));
    }
  }
  // Print mein pakka chhupa selector: allowlist, ya pakki
  // display:none / visibility:hidden jo har dikhane wali
  // declaration ko haraye. Shart wala (dark-only) chhupana
  // pakka nahi hai (Wave 38).
  const hiddenSels = new Set(Object.keys(hidden));
  const sels = new Set(rules.map((r) => r.sel));
  for (const sel of sels) {
    if (isSureHiddenFrom(bySelProp, sel)) hiddenSels.add(sel);
  }

  // Har (selector, family) ki har declaration: buri
  // declaration tabhi bache jab pakki (sure) achhi
  // declaration use cascade mein haraye. Shart wali achhi
  // declaration shield nahi hai (Wave 38 ka mool fix).
  const families = new Map();
  for (const rule of rules) {
    if (rule.ctx === 'screen' || PRINT_INVISIBLE_SEL.test(rule.sel)) continue;
    if (hiddenSels.has(rule.sel)) continue;
    for (const decl of rule.decls) {
      for (const family of familiesOf(decl.prop)) {
        const key = `${rule.sel}\0${family}`;
        if (!families.has(key)) families.set(key, []);
        families.get(key).push(candOf(rule, decl));
      }
    }
  }
  const familyChecked = new Map(); // key -> [{cand, bad[]}]
  for (const [key, cands] of families) {
    const [sel, family] = key.split('\0');
    const resolveVar = resolveVarFor(sel);
    const checked = cands.map((cand) => ({
      cand,
      bad: checkColorWinner(sel, family, cand, rules, resolveVar),
    }));
    familyChecked.set(key, checked);
    for (const { cand, bad } of checked) {
      if (!bad.length) continue;
      const shielded = checked.some(({ cand: g, bad: gBad }) =>
        g !== cand && g.sure && !gBad.length && beats(g, cand));
      if (!shielded) violations.push(...bad);
    }
  }

  // Opacity/filter se faded: jo opacity declaration pakki
  // opacity:1 (ya paryaapt) declaration se shield nahi hai,
  // woh kisi mahaul mein lag sakti hai — usi se naapo.
  for (const [key, cands] of bySelProp) {
    const [sel, prop] = key.split('\0');
    if (!['opacity', 'filter', 'backdrop-filter',
      'mix-blend-mode', 'background-blend-mode'].includes(prop)) continue;
    if (hiddenSels.has(sel) || PRINT_INVISIBLE_SEL.test(sel)) continue;
    const parseOpacity = (cand) => {
      if (cand.decl.invalidEscape) return null;
      if (prop === 'opacity') {
        const v = cssTrim(cand.decl.value);
        return v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v);
      }
      const m = /opacity\([ \t\n\f\r]*([\d.]+)(%?)[ \t\n\f\r]*\)/
        .exec(cand.decl.value);
      return m ? (m[2] ? parseFloat(m[1]) / 100 : parseFloat(m[1])) : null;
    };
    // Wave 41: filter ke invert/brightness/contrast/blur
    // aur blend-mode kaala text kagaz par safed/faded kar
    // sakte hain (filter:invert(1), mix-blend-mode:
    // difference) — escaped keyword samet jaancho. Pakka
    // neutral (none/normal) override hi shield hai.
    const nonNeutral = (cand) => {
      const v = cand.decl.value.toLowerCase();
      if (prop.endsWith('blend-mode')) {
        return v.split(/[, \t\n\f\r]+/).filter(Boolean)
          .some((t) => t !== 'normal');
      }
      if (/\b(var|url)\s*\(/.test(v)) return true;
      for (const m of v.matchAll(/([a-z-]+)\(([^()]*)\)/g)) {
        const arg = parseFloat(m[2]);
        const pct = cssTrim(m[2]).endsWith('%');
        const ratio = pct ? arg / 100 : arg;
        if (m[1] === 'invert' && ratio !== 0) return true;
        if (m[1] === 'brightness' && ratio !== 1) return true;
        if (m[1] === 'contrast' && ratio !== 1) return true;
        if (m[1] === 'blur' && arg !== 0) return true;
      }
      return false;
    };
    for (const cand of cands) {
      if (prop !== 'opacity') {
        const shieldedNeutral = cands.some((g) =>
          g !== cand && g.sure && !g.decl.invalidEscape &&
          !nonNeutral(g) && beats(g, cand));
        if (!shieldedNeutral &&
            (cand.decl.invalidEscape || nonNeutral(cand))) {
          violations.push(
            `${sel} ${prop}:${cand.decl.value} (print mein rang ulta/faded ho sakta hai, pakka neutral override nahi)`
          );
          if (prop !== 'filter') continue;
        }
      }
      if (prop !== 'opacity' && prop !== 'filter') continue;
      const opacity = parseOpacity(cand);
      const shielded = cands.some((g) => {
        if (g === cand || !g.sure || !beats(g, cand)) return false;
        const go = parseOpacity(g);
        return go != null && !Number.isNaN(go) && go >= 1;
      });
      if (shielded) continue;
      if (cand.decl.invalidEscape) {
        violations.push(`${sel} ${prop}:${cand.decl.value} (galat escape — guard naap nahi sakta)`);
        continue;
      }
      if (opacity == null) continue; // filter bina opacity ke
      if (Number.isNaN(opacity)) {
        violations.push(`${sel} ${prop}:${cand.decl.value} (opacity guard naap nahi sakta)`);
        continue;
      }
      if (opacity >= 1) continue;
      let checked = false;
      for (const [fkey, entries] of familyChecked) {
        const [fsel, family] = fkey.split('\0');
        if (fsel !== sel || family === 'bg-color' || family === 'bg-image') continue;
        for (const { cand: colorCand } of entries) {
          const { colors } = extractColors(colorCand.decl.value, resolveVarFor(sel));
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
      }
      if (!checked && opacity < 0.66) {
        violations.push(`${sel} ${prop}:${cand.decl.value} (print mein faded, pakka opacity 1 override nahi)`);
      }
    }
  }

  // background-clip:text = gradient text; pakka non-text
  // clip shield na ho to fail.
  for (const [key, cands] of bySelProp) {
    const [sel, prop] = key.split('\0');
    if (prop !== 'background-clip' && prop !== '-webkit-background-clip') continue;
    if (hiddenSels.has(sel)) continue;
    const isTextClip = (cand) =>
      cand.decl.value.toLowerCase().split(/[^a-z-]+/).includes('text');
    for (const cand of cands) {
      if (!isTextClip(cand)) continue;
      const shielded = cands.some((g) =>
        g !== cand && g.sure && !g.decl.invalidEscape &&
        !isTextClip(g) && beats(g, cand));
      if (!shielded) {
        violations.push(`${sel} background-clip:text (gradient text print mein gayab ho sakta hai)`);
      }
    }
  }
  return [...new Set(violations)];
}
// Pakka chhupa hai kya (allowlist container jaanch ke liye bhi).
function isSureHiddenFrom(bySelProp, sel) {
  const sureBeatsAll = (prop, isHiddenValue) => {
    const cands = bySelProp.get(`${sel}\0${prop}`) || [];
    return cands.some((h) => h.sure && !h.decl.invalidEscape &&
      isHiddenValue(h.decl.value) &&
      cands.every((d) => d === h || isHiddenValue(d.decl.value) || beats(h, d)));
  };
  return sureBeatsAll('display', (v) => cssTrim(v).toLowerCase() === 'none') ||
    sureBeatsAll('visibility', (v) => /^(hidden|collapse)$/.test(cssTrim(v).toLowerCase()));
}
function isSureHidden(rules, sel) {
  const bySelProp = new Map();
  for (const rule of rules) {
    if (rule.ctx === 'screen' || rule.sel !== sel) continue;
    for (const decl of rule.decls) {
      const key = `${rule.sel}\0${decl.prop}`;
      if (!bySelProp.has(key)) bySelProp.set(key, []);
      bySelProp.get(key).push(candOf(rule, decl));
    }
  }
  return isSureHiddenFrom(bySelProp, sel);
}

function checkColorWinner(sel, family, win, rules, resolveVar) {
  const { decl } = win;
  const label = `${sel} ${decl.prop}:${decl.value}`;
  if (decl.invalidEscape) {
    return [`${label} (galat escape — browser declaration phenk dega, guard naap nahi sakta)`];
  }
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
    // Wave 38: exact pakka hona chahiye aur har economy
    // declaration ko harana chahiye — shart wala exact
    // (dark-only) fill ko pakka nahi chhapta.
    const adjustCands = [];
    for (const r of rules) {
      if (r.sel !== sel || r.ctx === 'screen') continue;
      for (const d of r.decls) {
        if (d.prop === 'print-color-adjust' || d.prop === '-webkit-print-color-adjust') {
          adjustCands.push(candOf(r, d));
        }
      }
    }
    const barFillOk = (sel.includes('.bar-fill') || sel.includes(':checked')) &&
      colors.some((c) => contrastRgb(c.r, c.g, c.b, c.a) >= 7) &&
      adjustCands.some((h) => h.sure && !h.decl.invalidEscape &&
        cssTrim(h.decl.value).toLowerCase() === 'exact' &&
        adjustCands.every((d) => d === h ||
          cssTrim(d.decl.value).toLowerCase() === 'exact' || beats(h, d)));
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
    // Safed border/fill sajawati ho sakta hai; safed text,
    // gradient-stop, flood/lighting aur emphasis nahi.
    if (!['text', 'text-fill', 'stop', 'flood', 'lighting', 'text-emphasis']
      .includes(family) && isWhiteRgb(c)) continue;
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
  parseStylesheet(css, BASE_CTX, state);
  return [
    ...state.unresolvedImports.map((p) =>
      p.includes('guard jaanch nahi sakta') ? p : `@import guard jaanch nahi sakta: ${p}`),
    ...findViolationsFromRules(state.rules, hidden),
  ];
}
// Purana roop: screen CSS alag, print block ka body alag
// (print body screen ke baad maana jaata hai).
function findViolations(screenCss, printCss, hidden = {}) {
  const state = newState(null);
  parseStylesheet(screenCss, BASE_CTX, state);
  if (printCss) parseStylesheet(printCss, PRINT_CTX, state);
  return [
    ...state.unresolvedImports.map((p) =>
      p.includes('guard jaanch nahi sakta') ? p : `@import guard jaanch nahi sakta: ${p}`),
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
      if (decl.prop === 'color-scheme') cands.push(candOf(rule, decl));
    }
  }
  // Pakki light pin chahiye jo har dark wali declaration ko
  // haraye; shart wali light pin pakki nahi hai (Wave 38).
  const isLightPin = (c) => {
    // Token jaanch (Wave 41): "light junk", "light\u00a0junk"
    // aur "\-light" asal pin nahi hain — browser unhe
    // phenk deta hai, purana \blight\b unhe pin maan leta tha.
    if (c.decl.invalidEscape) return false;
    const tokens = c.decl.value.toLowerCase()
      .split(/[ \t\n\f\r]+/).filter(Boolean);
    return tokens.includes('light') &&
      tokens.every((t) => t === 'light' || t === 'only');
  };
  const pinned = cands.some((h) => h.sure && isLightPin(h) &&
    cands.every((d) => d === h || isLightPin(d) || beats(h, d)));
  if (!pinned) {
    return ['color-scheme: light pakka pinned nahi hai (dark UA rang print mein leak ho sakte hain)'];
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
// HTML attribute ke entity (Wave 41): &#X3A; bada X bhi
// colon hai (purana guard use nahi padhta tha —
// style="color&#X3A;white" safed chhapta, guard PASS).
// Ulta, bina-semicolon wala reference attribute mein
// agle akshar ke alphanumeric/= hone par decode nahi
// hota: media="&#112rint" print nahi hai, purana guard
// use print shield maan leta tha. Ek hi pass mein decode
// hota hai taaki &#38;colon; do baar na khule.
const NAMED_ENTITIES = {
  excl: '!', quot: '"', QUOT: '"', num: '#', dollar: '$',
  percnt: '%', amp: '&', AMP: '&', apos: "'", lpar: '(',
  rpar: ')', ast: '*', plus: '+', comma: ',', hyphen: '-',
  period: '.', sol: '/', colon: ':', semi: ';', lt: '<',
  LT: '<', equals: '=', gt: '>', GT: '>', quest: '?',
  commat: '@', lsqb: '[', bsol: '\\', rsqb: ']', hat: '^',
  lowbar: '_', grave: '`', lcub: '{', vert: '|', rcub: '}',
  tilde: '~', Tab: '\t', NewLine: '\n', nbsp: '\u00a0',
  NonBreakingSpace: '\u00a0',
};
const LEGACY_ENTITIES = new Set([
  'amp', 'AMP', 'lt', 'LT', 'gt', 'GT', 'quot', 'QUOT', 'nbsp',
]);
function decodeEntities(s, textMode = false) {
  return s.replace(
    /&#([xX][0-9a-fA-F]+|\d+)(;?)|&([a-zA-Z][a-zA-Z0-9]+)(;?)/g,
    (whole, num, numSemi, name, nameSemi, offset, full) => {
      const next = full[offset + whole.length] || '';
      if (num !== undefined) {
        // Text mein bina-semicolon wala numeric
        // reference bhi decode hota hai; attribute
        // mein agla alphanumeric/= use rokta hai.
        if (!numSemi && !textMode && /[a-zA-Z0-9=]/.test(next)) {
          return whole;
        }
        const cp = /^[xX]/.test(num)
          ? parseInt(num.slice(1), 16) : parseInt(num, 10);
        return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)
          ? '\uFFFD' : String.fromCodePoint(cp);
      }
      if (!(name in NAMED_ENTITIES)) return whole;
      if (!nameSemi &&
          (!LEGACY_ENTITIES.has(name) ||
           (!textMode && /[a-zA-Z0-9=]/.test(next)))) {
        return whole;
      }
      return NAMED_ENTITIES[name];
    }
  );
}
// Encoding (Wave 41 + 42): BOM wala UTF-16 page/CSS
// browser padh kar lagata hai; @charset (CSS) aur meta
// charset (HTML) bhi asal encoding tay karte hain; bina
// unke CSS page ki encoding leti hai. Wave 42 mein ye
// kinare band hue, har ek synthetic case se saabit
// (purana guard PASS, kagaz par safed chhapta):
//   - Meta charset regex se padha jaata tha: comment ya
//     attribute value ke andar nakli <meta>, data-charset,
//     <meta-charset>, bina http-equiv wala content aur
//     <meta\0 ...> sab asal ghoshna maan liye jaate the.
//     Wave 44 mein ye asal browser meta scan hua
//     (tokenizer wala): script/title/attribute ke
//     andar ka nakli meta ghoshna nahi hai, baad wala
//     asal meta jeet-ta hai (neeche metaScanEncoding).
//   - Anjaan label wala pehla meta browser chhod kar
//     doosra meta padhta hai; purana guard utf-8 par ruk
//     jaata tha. Entity wala label (windows&#45;1252)
//     Wave 44 se parser ki tarah decode hota hai.
//   - http-equiv="Content-Type" wala content asal roop
//     mein padha jaata hai (charset ke aas-paas space,
//     quote, bina-quote) aur http-equiv galat ho to
//     content ki ghoshna nahi lagti.
//   - utf-16 ke alias label (unicode, ucs-2,
//     iso-10646-ucs-2, unicodefffe...) meta/@charset mein
//     browser utf-8 maanta hai; purana guard sirf
//     "utf-16" prefix dekh kar page ko utf-16 decode
//     kar deta tha aur safed rang adrishya ho jaata tha.
//   - Anjaan @charset label par browser page ki encoding
//     (fallback) leta hai, utf-8 nahi; escaped label
//     ("windows\2d1252") bhi anjaan hai.
//   - x-user-defined CSS @charset mein windows-1252
//     nahi hai (0x80-0xFF private-use akshar bante
//     hain), par meta ghoshna mein browser use
//     windows-1252 maanta hai (Wave 43 mein theek
//     hua; Wave 42 ne meta mein bhi private-use
//     decode kiya tha).
// UTF-32 browser encoding hai hi nahi: FF FE 00 00 BOM
// utf-16le hai (null akshar samet), @charset "utf-32"
// anjaan label hai — dono pin kiye gaye hain.
// Seema: bina BOM/meta wala page guard utf-8 maanta hai
// (asal mein HTTP charset header/locale tay karta hai);
// hamari har page mein meta charset hai.
function getEncoding(label) {
  // WHATWG "get an encoding": aas-paas ka ASCII whitespace
  // hatao, label ka canonical naam; anjaan/replacement
  // label par null (TextDecoder wahi niyam lagata hai).
  const clean = String(label ?? '')
    .replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '');
  if (!clean) return null;
  try {
    return new TextDecoder(clean).encoding;
  } catch {
    return null;
  }
}
function decodeWithEncoding(bytes, encoding) {
  const enc = getEncoding(encoding) || 'utf-8';
  // Null byte HTML/CSS dono mein U+FFFD banta hai.
  const text = new TextDecoder(enc).decode(bytes)
    .replace(/\u0000/g, '\uFFFD');
  return { text, encoding: enc };
}
function bomEncoding(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'utf-8';
  return null;
}
// Meta ke content se charset nikaalo (HTML spec ka
// "extract a character encoding from a meta element"):
// "charset" ke baad space, =, space, phir quote wala ya
// ;/space tak ka label. Na mile to aage dhundho.
// Wave 43: quote band na ho (unmatched) to spec kuch
// nahi deta — purana guard string ke ant tak ka label
// maan leta tha aur nakli shield PASS de deta tha.
function extractContentCharset(content) {
  const lower = content.toLowerCase();
  let i = 0;
  for (;;) {
    const at = lower.indexOf('charset', i);
    if (at === -1) return null;
    let j = at + 'charset'.length;
    while (j < content.length && /[\t\n\f\r ]/.test(content[j])) j++;
    if (content[j] !== '=') { i = at + 1; continue; }
    j++;
    while (j < content.length && /[\t\n\f\r ]/.test(content[j])) j++;
    if (j >= content.length) return null;
    const quote = content[j];
    if (quote === '"' || quote === "'") {
      const end = content.indexOf(quote, j + 1);
      if (end === -1) return null;
      return content.slice(j + 1, end);
    }
    let end = j;
    while (end < content.length && !/[\t\n\f\r ;]/.test(content[end])) end++;
    return content.slice(j, end);
  }
}
// Browser ka asal meta scan (Wave 44 Task 283).
//
// Wave 42/43 guard HTML spec ke purane prescan algorithm
// par tha. Asal browser (Blink/WebKit/Gecko) prescan
// nahi, tokenizer wala meta scan chalate hain, aur
// farak par purana guard PASS de deta tha jabki kagaz
// par safed chhapta tha — har chhed synthetic café jaal
// se saabit kiya gaya:
//   - Attribute value mein entity: charset=
//     "windows&#45;1252", http-equiv="content&#45;type"
//     aur content mein charset=windows&#45;1252 parser
//     entity decode karke windows-1252 maanta hai;
//     prescan label anjaan maan kar utf-8 par ruk
//     jaata tha.
//   - Head ke andar 1024 byte ke baad wala meta (tag
//     1024 ki seema paar karta ho tab bhi) browser
//     maanta hai; prescan use dekhta hi nahi tha.
//     (Wave 43 ka adhoora-meta pin isiliye ulta hai.)
//   - Script/title/style/textarea string ya attribute
//     value ke andar ka nakli meta browser nahi
//     maanta — baad wala asal meta jeet-ta hai.
//     Prescan nakli ko asal maan kar ruk jaata tha.
//     (Wave 43 ka slash-tag pin isiliye ulta hai.)
//   - <!-- ... --!> band comment hai; uske baad wala
//     asal meta browser maanta hai, prescan --> na
//     milne par abort ho jaata tha.
//   - <?xml ... encoding="windows-1252"?> wali XML
//     ghoshna browser maanta hai jab koi asal meta na
//     ho; purana guard use bogus comment maan kar
//     utf-8 par ruk jaata tha.
// Noscript/template/SVG/MathML ke andar ka meta
// browseron mein alag-alag hai (Blink/WebKit noscript
// aur foreign meta maante hain, Gecko nahi; template
// ke andar ka meta 1024 ke andar maana jaata hai).
// Wahan guard fail-closed hai: ghoshna asal encoding
// se alag ho to ullanghan, chupchaap pass nahi.
// Head ke baad/body mein 1024 ke baad wala meta
// browser nahi maanta (late meta sirf head mein).
function normalizeMetaEncoding(enc) {
  if (!enc) return null;
  if (enc.startsWith('utf-16')) return 'utf-8';
  if (enc === 'x-user-defined') return 'windows-1252';
  return enc;
}
// Meta tatva se ghoshna (parser ke niyam): charset
// attribute ho to wahi, galat label ho to content par
// nahi girte; warna http-equiv=content-type ke content
// se. Attribute value entity decode hui hui hai.
function metaDeclaration(attrs) {
  if (attrs.has('charset')) {
    return normalizeMetaEncoding(getEncoding(attrs.get('charset')));
  }
  if ((attrs.get('http-equiv') || '').toLowerCase() === 'content-type' &&
      attrs.has('content')) {
    return normalizeMetaEncoding(
      getEncoding(extractContentCharset(attrs.get('content')))
    );
  }
  return null;
}
// Tokenizer wala tag parse: naam, attribute (pehla
// duplicate jeet-ta hai, value entity decode), self-
// closing. Tag adhoora ho (EOF) to null.
function parseTagAt(s, start) {
  const ws = /[\t\n\f\r ]/;
  const lower = (c) => (c >= 'A' && c <= 'Z'
    ? String.fromCharCode(c.charCodeAt(0) + 32) : c);
  let i = start + 1;
  const isEnd = s[i] === '/';
  if (isEnd) i++;
  let name = '';
  while (i < s.length && !ws.test(s[i]) && s[i] !== '/' && s[i] !== '>') {
    name += s[i] === '\u0000' ? '\uFFFD' : lower(s[i]);
    i++;
  }
  const attrs = new Map();
  let selfClosing = false;
  for (;;) {
    while (i < s.length && ws.test(s[i])) i++;
    if (i >= s.length) return null;
    if (s[i] === '>') { i++; break; }
    if (s[i] === '/') {
      if (s[i + 1] === '>') { selfClosing = true; i += 2; break; }
      i++;
      continue;
    }
    let attrName = '';
    if (s[i] === '=') { attrName = '='; i++; }
    while (i < s.length && !ws.test(s[i]) &&
           s[i] !== '=' && s[i] !== '/' && s[i] !== '>') {
      attrName += s[i] === '\u0000' ? '\uFFFD' : lower(s[i]);
      i++;
    }
    while (i < s.length && ws.test(s[i])) i++;
    let value = '';
    if (s[i] === '=') {
      i++;
      while (i < s.length && ws.test(s[i])) i++;
      if (i >= s.length) return null;
      const quote = s[i];
      if (quote === '"' || quote === "'") {
        const end = s.indexOf(quote, i + 1);
        if (end === -1) return null;
        value = s.slice(i + 1, end);
        i = end + 1;
      } else if (quote === '>') {
        if (!attrs.has(attrName)) attrs.set(attrName, '');
        i++;
        return { name, isEnd, attrs, selfClosing, end: i };
      } else {
        const from = i;
        while (i < s.length && !ws.test(s[i]) && s[i] !== '>') i++;
        value = s.slice(from, i);
      }
    }
    if (attrName && !attrs.has(attrName)) {
      attrs.set(attrName, decodeEntities(value));
    }
  }
  return { name, isEnd, attrs, selfClosing, end: i };
}

// Comment ka ant tokenizer ke niyam se (Wave 45):
// <!--> aur <!---> abrupt band hain, --> aur --!>
// band hain, aur --! ke baad '-' aaye to comment-end
// state mein jaakar -...-> bhi band hai
// (<!-- x --!-> ke baad wala meta asal hai; purana
// regex --!?> dhundhta reh jaata tha aur meta
// ghoshna dikhti hi nahi thi). Band na ho to -1.
function commentEnd(s, i) {
  let j = i + 4;
  if (s[j] === '>') return j + 1;
  if (s[j] === '-' && s[j + 1] === '>') return j + 2;
  while (j < s.length) {
    const dash = s.indexOf('--', j);
    if (dash === -1) return -1;
    let k = dash + 2;
    if (s[k] === '>') return k + 1;
    if (s[k] === '!') {
      k++;
      if (s[k] === '>') return k + 1;
      if (s[k] === '-') {
        while (s[k] === '-') k++;
        if (s[k] === '>') return k + 1;
        j = k;
        continue;
      }
    }
    j = dash + 1;
  }
  return -1;
}
// Doctype ka ant tokenizer ke niyam se (Wave 45):
// PUBLIC/SYSTEM ke quoted identifier ke andar ka >
// doctype khatm nahi karta, par uske alawa [ ] subset
// ya quote bogus doctype hai — pehla > hi ant hai,
// uske baad wala meta/style asal hai. Purana guard
// bracket-depth aur har quote ko subset maan kar
// andar wala asal meta nigal jaata tha. Band na ho
// to -1.
function doctypeEnd(s, i) {
  const ws = /[\t\n\f\r ]/;
  let j = i + 9;
  while (j < s.length && ws.test(s[j])) j++;
  while (j < s.length && !ws.test(s[j]) && s[j] !== '>') j++;
  while (j < s.length && ws.test(s[j])) j++;
  const keyword = s.slice(j, j + 6).toLowerCase();
  const quoted = () => {
    while (j < s.length && ws.test(s[j])) j++;
    const quote = s[j];
    if (quote !== '"' && quote !== "'") return false;
    const end = s.indexOf(quote, j + 1);
    if (end === -1) { j = s.length; return false; }
    j = end + 1;
    return true;
  };
  if (keyword === 'public') {
    j += 6;
    if (quoted()) quoted();
  } else if (keyword === 'system') {
    j += 6;
    quoted();
  }
  const end = s.indexOf('>', j);
  return end === -1 ? -1 : end + 1;
}
// Script content ka ant (Wave 45): script-data
// escaped/double-escaped state machine. <!-- ke baad
// <script> aaye to double-escape hai — uske andar ka
// pehla </script> sirf double-escape khatm karta hai,
// script nahi; uske baad wala meta/style abhi bhi
// script text hai aur doosra </script> asal ant hai.
// Purana guard pehle </script> par ruk kar andar wale
// nakli meta/style ko asal maan leta tha. --> escaped
// aur double-escaped dono ko script-data mein laata
// hai. Ant na mile to -1; mile to </script ka index.
function scriptCloseIndex(s, start) {
  let state = 'data';
  let buf = '';
  const isAlpha = (c) => c !== undefined && /[a-zA-Z]/.test(c);
  const isDelim = (c) =>
    c !== undefined && /[\t\n\f\r />]/.test(c);
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    const lower = isAlpha(c) ? c.toLowerCase() : c;
    switch (state) {
      case 'data':
        if (c === '<') state = 'dataLess';
        break;
      case 'dataLess':
        if (c === '/') state = 'dataEndOpen';
        else if (c === '!') state = 'escapeStart';
        else if (c !== '<') state = 'data';
        break;
      case 'dataEndOpen':
        if (isAlpha(c)) { buf = lower; state = 'dataEndName'; }
        else state = c === '<' ? 'dataLess' : 'data';
        break;
      case 'dataEndName':
        if (isAlpha(c)) buf += lower;
        else if (isDelim(c)) {
          if (buf === 'script') return i - buf.length - 2;
          state = 'data';
        } else state = c === '<' ? 'dataLess' : 'data';
        break;
      case 'escapeStart':
        if (c === '-') state = 'escapeStartDash';
        else state = c === '<' ? 'dataLess' : 'data';
        break;
      case 'escapeStartDash':
        if (c === '-') state = 'escapedDashDash';
        else state = c === '<' ? 'dataLess' : 'data';
        break;
      case 'escaped':
        if (c === '-') state = 'escapedDash';
        else if (c === '<') state = 'escapedLess';
        break;
      case 'escapedDash':
        if (c === '-') state = 'escapedDashDash';
        else if (c === '<') state = 'escapedLess';
        else state = 'escaped';
        break;
      case 'escapedDashDash':
        if (c === '-') { /* wahi state */ }
        else if (c === '>') state = 'data';
        else if (c === '<') state = 'escapedLess';
        else state = 'escaped';
        break;
      case 'escapedLess':
        if (c === '/') { buf = ''; state = 'escapedEndOpen'; }
        else if (isAlpha(c)) {
          buf = lower; state = 'escapedStartName';
        } else if (c === '-') state = 'escapedDash';
        else if (c !== '<') state = 'escaped';
        break;
      case 'escapedStartName':
        if (isAlpha(c)) buf += lower;
        else if (isDelim(c)) {
          state = buf === 'script' ? 'double' : 'escaped';
        } else if (c === '<') state = 'escapedLess';
        else if (c === '-') state = 'escapedDash';
        else state = 'escaped';
        break;
      case 'escapedEndOpen':
        if (isAlpha(c)) { buf = lower; state = 'escapedEndName'; }
        else if (c === '<') state = 'escapedLess';
        else if (c === '-') state = 'escapedDash';
        else state = 'escaped';
        break;
      case 'escapedEndName':
        if (isAlpha(c)) buf += lower;
        else if (isDelim(c)) {
          if (buf === 'script') return i - buf.length - 2;
          state = 'escaped';
        } else if (c === '<') state = 'escapedLess';
        else if (c === '-') state = 'escapedDash';
        else state = 'escaped';
        break;
      case 'double':
        if (c === '-') state = 'doubleDash';
        else if (c === '<') state = 'doubleLess';
        break;
      case 'doubleDash':
        if (c === '-') state = 'doubleDashDash';
        else if (c === '<') state = 'doubleLess';
        else state = 'double';
        break;
      case 'doubleDashDash':
        if (c === '-') { /* wahi state */ }
        else if (c === '>') state = 'data';
        else if (c === '<') state = 'doubleLess';
        else state = 'double';
        break;
      case 'doubleLess':
        if (c === '/') { buf = ''; state = 'doubleEndOpen'; }
        else if (c === '-') state = 'doubleDash';
        else if (c !== '<') state = 'double';
        break;
      case 'doubleEndOpen':
        if (isAlpha(c)) { buf = lower; state = 'doubleEndName'; }
        else if (c === '<') state = 'doubleLess';
        else if (c === '-') state = 'doubleDash';
        else state = 'double';
        break;
      case 'doubleEndName':
        if (isAlpha(c)) buf += lower;
        else if (isDelim(c)) {
          state = buf === 'script' ? 'escaped' : 'double';
        } else if (c === '<') state = 'doubleLess';
        else if (c === '-') state = 'doubleDash';
        else state = 'double';
        break;
      default:
        state = 'data';
    }
  }
  return -1;
}
// XML ghoshna jaisi syntax page ke bilkul shuru mein:
// <?xml ... encoding="label" ...?>. Asal meta ho to
// meta jeet-ta hai, ye sirf meta na hone par lagti hai.
function xmlDeclarationEncoding(s) {
  const m = /^<\?xml[\t\n\f\r ]([\s\S]*?)\?>/.exec(s);
  if (!m) return null;
  const enc = /\bencoding[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)')/
    .exec(m[1]);
  if (!enc) return null;
  return normalizeMetaEncoding(getEncoding(enc[1] ?? enc[2]));
}
const RAW_TEXT_TAGS = new Set([
  'script', 'style', 'textarea', 'title', 'xmp',
  'iframe', 'noembed', 'noframes',
]);
const HEAD_TAGS = new Set([
  'html', 'head', 'base', 'basefont', 'bgsound', 'link',
  'meta', 'title', 'noscript', 'noframes', 'script',
  'style', 'template',
]);
// Namespace stack (Wave 47): CDATA asal hai ya bogus
// comment, ye adjusted current node ke namespace par
// hai — foreign (svg/math) mein asal, HTML/integration
// jagah mein bogus comment (pehle > par ant). Purana
// guard sirf svg/math/integration frame gin-ta tha:
// template ke andar ka svg frame banta hi nahi tha
// (CDATA bogus maan kar template ke andar ka shield
// asal maan liya), integration ke andar khule special
// tatva (desc>div) ke peeche </desc> ignore hona
// dikhta nahi tha (CDATA asal maan kar safed leak
// chhup gaya), aur SVG style ke andar ke
// foreignObject/desc/mtext/breakout se namespace
// badalna dikhta hi nahi tha. Ab poora element stack
// hai: foreign bachcha, integration point aur HTML
// tatva sab ginne jaate hain, end tag asal niyam se
// band hota hai (special tatva ke peeche any-other
// end tag ignore hai, scope wale end tag implied
// band karke pop karte hain, html/head/body end tag
// stack nahi giraata).
const BREAKOUT_TAGS = new Set([
  'b', 'big', 'blockquote', 'body', 'br', 'center',
  'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'hr',
  'i', 'img', 'li', 'listing', 'menu', 'meta', 'nobr',
  'ol', 'p', 'pre', 'ruby', 's', 'small', 'span',
  'strong', 'strike', 'sub', 'sup', 'table', 'tt',
  'u', 'ul', 'var',
]);
const SPECIAL_TAGS = new Set([
  'address', 'applet', 'area', 'article', 'aside',
  'base', 'basefont', 'bgsound', 'blockquote', 'body',
  'br', 'button', 'caption', 'center', 'col',
  'colgroup', 'dd', 'details', 'dialog', 'dir', 'div',
  'dl', 'dt', 'embed', 'fieldset', 'figcaption',
  'figure', 'footer', 'form', 'frame', 'frameset',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header',
  'hgroup', 'hr', 'html', 'iframe', 'img', 'input',
  'isindex', 'keygen', 'li', 'link', 'listing', 'main',
  'marquee', 'menu', 'meta', 'nav', 'noembed',
  'noframes', 'noscript', 'object', 'ol', 'p', 'param',
  'plaintext', 'pre', 'script', 'search', 'section',
  'select', 'source', 'style',
  'summary', 'table', 'tbody', 'td', 'template',
  'textarea', 'tfoot', 'th', 'thead', 'title', 'tr',
  'track', 'ul', 'wbr', 'xmp',
  'mi', 'mo', 'mn', 'ms', 'mtext', 'annotation-xml',
  'foreignobject', 'desc', 'title',
]);
// basefont/bgsound HTML jagah mein turant band
// hote hain (in-head niyam, Wave 51); foreign
// jagah mein woh aam svg/math tatva hain —
// pushStackEntry ka foreign raasta pehle aata hai,
// isliye ye soochi unhe wahan nahi rok-ti.
const VOID_TAGS = new Set([
  'area', 'base', 'basefont', 'bgsound', 'br', 'col',
  'embed', 'hr', 'img', 'input', 'keygen', 'link',
  'meta', 'param', 'source', 'track', 'wbr',
]);
// Scope wale end tag: implied band karke apne tatva
// tak pop karte hain (</div> span/p ke peeche bhi
// div band karta hai, </ul> li ke peeche bhi).
const SPECIFIC_END_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'button',
  'caption', 'center', 'colgroup', 'dd', 'details',
  'dialog', 'dir', 'div', 'dl', 'dt', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2',
  'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'li',
  'listing', 'main', 'menu', 'nav', 'ol', 'p', 'pre',
  'search', 'section', 'select', 'summary', 'table',
  'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
]);
const P_CLOSER_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'center',
  'details', 'dialog', 'dir', 'div', 'dl', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2',
  'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr',
  'listing', 'main', 'menu', 'nav', 'ol', 'p', 'pre',
  'search', 'section', 'summary', 'table', 'ul', 'xmp',
]);
const MATH_TEXT_TAGS = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
function isIntegrationPoint(ns, name, attrs) {
  return (ns === 'svg' &&
      ['foreignobject', 'desc', 'title'].includes(name)) ||
    (ns === 'math' &&
      (MATH_TEXT_TAGS.has(name) ||
       (name === 'annotation-xml' &&
        ['text/html', 'application/xhtml+xml'].includes(
          (attrs.get('encoding') || '').toLowerCase()
        ))));
}
function isBreakoutTag(tag) {
  return BREAKOUT_TAGS.has(tag.name) ||
    (tag.name === 'font' && (tag.attrs.has('color') ||
     tag.attrs.has('face') || tag.attrs.has('size')));
}
const stackTop = (stack) => stack[stack.length - 1];
const inForeignStack = (stack) => !!stackTop(stack)?.foreign;
const foreignAncestor = (stack) =>
  stack.some((e) => e.foreign || e.integration);
// Special category namespace se hai (Wave 48): HTML
// select/style/template special hai, par SVG ke
// andar ka select/style/template aam foreign tatva
// hai — uske peeche </style> asal ant hai, purana
// guard naam dekh kar ignore karke uske baad wale
// kaale text ko nakli shield asal maan leta tha.
// MathML mein sirf mi/mo/mn/ms/mtext/annotation-xml
// aur SVG mein sirf foreignObject/desc/title
// special hain; math ka desc/title aur svg ka
// mtext/mi special nahi hai.
function isSpecialEntry(entry) {
  if (!entry) return false;
  if (entry.elNs === 'math') {
    return MATH_TEXT_TAGS.has(entry.name) ||
      entry.name === 'annotation-xml';
  }
  if (entry.elNs === 'svg') {
    return ['foreignobject', 'desc', 'title']
      .includes(entry.name);
  }
  return SPECIAL_TAGS.has(entry.name);
}
// Breakout pop (Wave 50): foreign tatva girte hain
// par MathML annotation-xml par rukna hai — encoding
// na ho tab bhi breakout tatva usi ke andar HTML
// banta hai, aur uske band hone ke baad wapas
// foreign jagah hai (CDATA asal, link/style shield
// nakli). Purana guard annotation-xml samet sab
// foreign gira deta tha, isliye
// math>annotation-xml>div ke baad wala CDATA bogus
// comment maan kar uske peeche chhupa shield asal
// maan leta tha aur PASS deta tha, jabki kagaz par
// safed chhapta tha. SVG annotation-xml (svg>math ke
// andar) MathML nahi hai, woh girta hai.
function popForeignEntries(stack, floor = 0) {
  while (stack.length > floor && stackTop(stack).foreign &&
      !(stackTop(stack).elNs === 'math' &&
        stackTop(stack).name === 'annotation-xml')) {
    stack.pop();
  }
}
// End tag se stack band karo; band hua to true.
// floor template/noscript seema hai: uske andar ka
// end tag bahar ka tatva band nahi kar sakta (Wave
// 48; purana guard bahar ka desc/div pop karke
// snapshot restore par stack mein khaali jagah
// chhod deta tha aur crash karta tha).
//
// Current node foreign/integration ho to foreign
// end-tag niyam hai: neeche jaate hue pehle milaan
// wala tatva band hota hai, chahe beech mein
// integration/special foreign tatva ho (svg>g>desc
// mein </g>, svg>math>mtext mein </math> — Wave 48;
// purana guard special dekh kar ignore karta tha,
// CDATA bogus comment maan kar nakli shield PASS
// deta tha, jabki asal mein wapas foreign jagah
// mein CDATA asal hai aur shield chhupa hai).
// Beech mein HTML tatva aa jaaye to HTML niyam
// lagta hai (desc>div mein </svg> ignore hai).
// Current node HTML ho to bhi HTML niyam hai:
// any-other end tag special tatva ke peeche ignore
// hai (desc>div mein </desc>), scope wala end tag
// integration/HTML select/template/table seema ke
// paar nahi jaata — foreign select/template/td
// seema nahi hai (Wave 48; purana guard naam dekh
// kar rokta tha, meta CDATA ke andar chhup jaata
// tha). svg ke andar ka <html> foreign tatva hai,
// uska </html> band karta hai; HTML html/head/body
// end tag stack nahi giraata. </h2> khule h1 ko
// band karta hai, </form> sirf form tatva hataata
// hai, andar ka div khula rehta hai.
function popForEndTag(stack, name, floor = 0) {
  if (stack.length <= floor) return false;
  const top = stackTop(stack);
  if (top.elNs !== 'html') {
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const entry = stack[idx];
      if (entry.name === name) {
        stack.length = idx;
        return true;
      }
      if (entry.elNs === 'html') break;
      if (idx === floor) return false;
    }
  }
  if (['html', 'head', 'body'].includes(name)) return false;
  const isHeading = /^h[1-6]$/.test(name);
  for (let idx = stack.length - 1; idx >= floor; idx--) {
    const entry = stack[idx];
    const matches = isHeading
      ? entry.elNs === 'html' && /^h[1-6]$/.test(entry.name)
      : entry.name === name;
    if (!matches) {
      if (!SPECIFIC_END_TAGS.has(name) && !isHeading &&
          isSpecialEntry(entry)) return false;
      continue;
    }
    const above = stack.slice(idx + 1);
    if (SPECIFIC_END_TAGS.has(name) || isHeading) {
      // </table> (Wave 53): caption/select/object/
      // marquee/applet ke peeche bhi table band hota
      // hai — in caption/in select in table mode
      // woh tatva samet girte hain. Purana guard
      // caption/select/object/marquee/applet ko
      // seema maan kar </table> rok deta tha, isliye
      // table>caption>p ya table>object ke baad
      // </table></desc> par nakli shield asal maan
      // kar PASS deta tha, jabki kagaz par safed
      // chhapta tha. Integration seema ke paar wala
      // </table> ab bhi ignore hai, template seema
      // floor se hai.
      const blocked = name === 'table'
        ? above.some((e) => e.integration)
        : above.some((e) => e.integration ||
        (e.elNs === 'html' &&
          (['select', 'template', 'object', 'marquee',
            'applet', 'caption'].includes(e.name) ||
           e.name === 'table' ||
           (['td', 'th'].includes(e.name) &&
            !['table', 'tr', 'thead', 'tbody', 'tfoot',
              'td', 'th'].includes(name)) ||
           (name === 'p' && e.name === 'button') ||
           (name === 'li' && ['ol', 'ul'].includes(e.name)))));
      if (blocked) return false;
    } else if (above.some((e) => isSpecialEntry(e))) {
      return false;
    }
    if (name === 'form' && entry.elNs === 'html') {
      // </form> sirf form hataata hai; andar khula
      // div desc ke andar khula rehta hai.
      stack.splice(idx, 1);
    } else {
      stack.length = idx;
    }
    return true;
  }
  return false;
}
// Select in table (Wave 53): select ke neeche
// usi sandarbh mein table ho to caption/table/
// tbody/td/tfoot/th/thead/tr token select band
// karke dobara chalta hai — purana guard token
// ignore karke table>select ke baad </table> par
// nakli shield asal maan kar PASS deta tha, aur
// table>select>table ke andar ka asal shield
// jhootha fail deta tha. Integration/foreign
// seema ke paar wali table sandarbh nahi hai.
function selectInTableContext(stack, floor = 0) {
  let seenSelect = false;
  for (let idx = stack.length - 1; idx >= floor; idx--) {
    const e = stack[idx];
    if (e.integration || e.foreign) return false;
    if (e.elNs !== 'html') continue;
    if (e.name === 'select') seenSelect = true;
    else if (seenSelect && e.name === 'table') return true;
  }
  return false;
}
function stackHasHtml(stack, name, floor = 0) {
  for (let idx = stack.length - 1; idx >= floor; idx--) {
    const e = stack[idx];
    if (e.integration || e.foreign) return false;
    if (e.elNs === 'html' && e.name === name) return true;
  }
  return false;
}
const SELECT_TABLE_TOKENS = new Set([
  'caption', 'table', 'tbody', 'td', 'tfoot', 'th',
  'thead', 'tr',
]);
// HTML jagah mein start tag se implied band hone wale
// tatva (p ke andar div aaye to p band hai — warna
// purana p </desc> ko hamesha rokta rahega). Template
// seema (floor) ke paar implied band nahi hota:
// template ke andar ka div bahar ka p band nahi
// karta (Wave 48).
function applyImpliedCloses(stack, name, floor = 0) {
  const closeIfOpen = (names, scopeStops = []) => {
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.elNs === 'html' && names.includes(e.name)) {
        stack.length = idx;
        return;
      }
      if (e.integration || e.foreign ||
          (e.elNs === 'html' &&
           scopeStops.includes(e.name))) return;
    }
  };
  // P button scope mein hai: applet/caption/table/
  // td/th/marquee/object seema ke paar wala p band
  // nahi hota (Wave 52; purana guard marquee/applet
  // ke andar ke div/xmp se bahar wala p gira deta
  // tha). Integration/foreign seema closeIfOpen
  // mein pehle se hai.
  const pScopeStops = [
    'applet', 'button', 'caption', 'marquee', 'object',
    'select', 'table', 'td', 'th',
  ];
  // Caption band (Wave 53): caption button-scope
  // seema hai, uske andar ka p caption ke saath
  // girta hai. Caption/col/colgroup/tbody/td/
  // tfoot/th/thead/tr token in caption mode mein
  // caption (p samet) band karke table mein dobara
  // chalta hai — purana guard td/caption ko p ke
  // andar rakh kar </table>/</desc> rok deta tha
  // aur nakli shield asal maan kar PASS deta tha.
  // Beech mein inner table ho to caption bahar wali
  // table ka hai, token inner table ka hai;
  // integration/foreign seema ke paar wala caption
  // bhi nahi girta (Wave 52 wala td ignore niyam).
  if (['caption', 'col', 'colgroup', 'tbody', 'td',
       'tfoot', 'th', 'thead', 'tr'].includes(name)) {
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.integration || e.foreign) break;
      if (e.elNs !== 'html') continue;
      if (e.name === 'table') break;
      if (e.name === 'caption') {
        stack.length = idx;
        break;
      }
    }
  }
  // Table ke andar table (Wave 53): td/th/caption
  // ke bina doosra table token purani table (beech
  // ke p/div/button samet) band karke nayi table
  // banata hai — purana guard nested table rakh
  // kar ek </table> ke baad bhi desc rok deta tha
  // aur nakli shield asal maan kar PASS deta tha.
  // Td/caption ke andar nested table asal hai,
  // integration/foreign seema ke paar wali table
  // bhi nahi girti.
  if (name === 'table') {
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.integration || e.foreign) break;
      if (e.elNs !== 'html') continue;
      if (['td', 'th', 'caption'].includes(e.name)) break;
      if (e.name === 'table') {
        stack.length = idx;
        break;
      }
    }
  }
  if (P_CLOSER_TAGS.has(name)) {
    closeIfOpen(['p'], pScopeStops);
  }
  // Li/dd/dt bhi p band karte hain (Wave 52; purana
  // guard desc>p>li ke baad p khula rakh kar
  // </desc> rok deta tha aur nakli shield asal
  // maan kar PASS deta tha). Search P_CLOSER mein
  // hai, xmp ka p-band raw-text skip se pehle
  // bulane wala chalata hai (neeche teeno scanner).
  // Li/dd/dt band hona (Wave 53): upar se chalte
  // hue special tatva (address/div/p ke alawa)
  // aaye to purana li/dd/dt nahi girta — purana
  // guard li>article>li mein article samet gira
  // kar jhootha fail deta tha.
  const closeListItem = (names) => {
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.integration || e.foreign) return;
      if (e.elNs !== 'html') continue;
      if (names.includes(e.name)) {
        stack.length = idx;
        return;
      }
      if (SPECIAL_TAGS.has(e.name) &&
          !['address', 'div', 'p'].includes(e.name)) return;
    }
  };
  if (name === 'li') {
    closeListItem(['li']);
    closeIfOpen(['p'], pScopeStops);
  }
  if (name === 'dt' || name === 'dd') {
    closeListItem(['dt', 'dd']);
    closeIfOpen(['p'], pScopeStops);
  }
  // Rb/rtc/rp/rt (Wave 52): ruby scope mein ho to
  // implied end tag chalta hai — current node
  // dd/dt/li/optgroup/option/p/rb/rp/rt/rtc ho to
  // woh girta hai (rp/rt mein rtc nahi girta).
  // Purana guard ruby>p/li>rb ke peeche p/li khula
  // rakh kar </desc> rok deta tha aur nakli shield
  // asal maan kar PASS deta tha. Ruby na ho ya
  // foreign/integration seema ke paar ho to kuch
  // nahi girta.
  if (['rb', 'rtc', 'rp', 'rt'].includes(name)) {
    let rubyInScope = false;
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.elNs === 'html' && e.name === 'ruby') {
        rubyInScope = true;
        break;
      }
      if (e.integration || e.foreign ||
          (e.elNs === 'html' &&
           ['applet', 'caption', 'marquee', 'object',
            'table', 'td', 'th'].includes(e.name))) break;
    }
    if (rubyInScope) {
      const implied = [
        'dd', 'dt', 'li', 'optgroup', 'option', 'p',
        'rb', 'rp', 'rt', 'rtc',
      ];
      while (stack.length > floor) {
        const top = stackTop(stack);
        if (top.elNs !== 'html' ||
            !implied.includes(top.name) ||
            ((name === 'rp' || name === 'rt') &&
             top.name === 'rtc')) break;
        stack.pop();
      }
    }
  }
  // Option/optgroup (Wave 53): sirf current node
  // giraata hai — option>p>option mein p khula
  // rehta hai. Purana guard p samet gira kar
  // jhootha fail deta tha.
  if (name === 'option') {
    const top = stackTop(stack);
    if (stack.length > floor && top.elNs === 'html' &&
        top.name === 'option') stack.pop();
  }
  if (name === 'optgroup') {
    let top = stackTop(stack);
    if (stack.length > floor && top.elNs === 'html' &&
        top.name === 'option') stack.pop();
    top = stackTop(stack);
    if (stack.length > floor && top.elNs === 'html' &&
        top.name === 'optgroup') stack.pop();
  }
  if (name === 'td' || name === 'th') {
    closeIfOpen(['td', 'th'], ['tr', 'table']);
  }
  if (name === 'tr') {
    closeIfOpen(['td', 'th'], ['table']);
    closeIfOpen(['tr'], ['table', 'thead', 'tbody', 'tfoot']);
  }
  if (['thead', 'tbody', 'tfoot'].includes(name)) {
    closeIfOpen(['td', 'th'], ['table']);
    closeIfOpen(['tr'], ['table']);
    closeIfOpen(['thead', 'tbody', 'tfoot'], ['table']);
  }
  if (/^h[1-6]$/.test(name)) {
    closeIfOpen(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
  }
  // A/button scope seema (Wave 53): a marker
  // (applet/caption/marquee/object/td/th) ke paar
  // wala a nahi girta, button default scope
  // (applet/caption/marquee/object/table/td/th)
  // ke paar wala button nahi girta — purana guard
  // seema ke paar gira kar p samet hata deta tha
  // aur jhootha fail deta tha. Button p band nahi
  // karta; doosra button scope mein ho to pehla
  // button implied end tag se p samet girta hai.
  if (name === 'a') {
    closeIfOpen(['a'],
      ['applet', 'caption', 'marquee', 'object', 'td', 'th']);
  }
  if (name === 'button') {
    closeIfOpen(['button'],
      ['applet', 'caption', 'marquee', 'object',
       'table', 'td', 'th']);
  }
}
// Start tag ka namespace stack entry. Breakout,
// raw-text, template/noscript aur select-depth
// bulane wala pehle sambhaalta hai; ye sirf stack hai.
// Foreign self-closing khaali hai, HTML self-closing
// slash ignore hota hai (tatva khula rehta hai).
// Entry mein elNs tatva ka apna namespace hai
// (integration tatva foreign namespace ka hai,
// uske bachche HTML hain) aur mathText MathML text
// integration point ki pehchaan hai: uske andar
// mglyph/malignmark MathML tatva hain, baaki start
// tag HTML hain (Wave 48; purana guard mglyph ko
// HTML maan kar uske andar CDATA bogus comment aur
// link asal shield maan leta tha). Annotation-xml
// HTML integration point hai, wahan mglyph HTML hai.
// HTML jagah mein body/head/html token tatva nahi
// banata (attribute asal body/html par judte hain),
// caption/colgroup/tbody/td/tr aadi table ke bina
// ignore hote hain, frame frameset ke bina ignore
// hai, doosra form ignore hai aur <image> img
// (void) banta hai — purana guard inhe stack mein
// rakh kar </desc>/</mtext> ko hamesha rok deta tha
// aur CDATA bogus maan kar nakli shield PASS deta
// tha, jabki asal mein integration band hokar
// CDATA asal hai aur shield chhupa hai (Wave 48).
// Template ke andar caption/tr/td aadi tatva bante
// hain, isliye inTemplate par woh rok nahi hai.
// Wave 51: integration point ke andar basefont/
// bgsound turant band hote hain (VOID_TAGS), isindex
// tatva banta hi nahi (browser form/label/input
// banata hai, form band karke laut-ta hai) aur
// frameset token ignore hai (svg/math ancestor
// frameset-ok pehle hi band kar chuka hai) — purana
// guard inhe special tatva rakh kar </desc>/
// </mtext>/</foreignObject>/</title>/
// </annotation-xml> rok deta tha, isliye uske baad
// wala foreign link shield aur CDATA ke peeche
// chhupa shield asal maan kar PASS deta tha, aur
// SVG style ke andar desc ke peeche CDATA ka safed
// rule adrishya tha. Foreign jagah mein yehi naam
// aam svg/math tatva hain (upar wala raasta), aur
// saadi HTML jagah mein frameset pehle jaisa hai.
//
// Cross-nested svg/math (Wave 49): foreign tatva ke
// andar <math>/<svg> token apna namespace nahi
// laata — tatva parent ke namespace mein banta hai
// (svg>math SVG tatva hai, uske andar mtext/mi/
// annotation-xml integration nahi hain aur style
// SVG style hai; math>svg MathML tatva hai, uske
// andar desc/title/foreignObject integration nahi
// hain aur style MathML style hai). Sirf do jagah
// token apna namespace laata hai: HTML/integration
// jagah (desc>math MathML hai, mtext>svg SVG hai)
// aur MathML annotation-xml ke andar <svg> (woh
// SVG hai, encoding kuch bhi ho). Purana guard
// token naam se namespace maan kar svg>math>mtext
// aur math>svg>desc ke link/style/CDATA shield
// asal maan kar PASS deta tha, jabki kagaz par
// safed chhapta tha, aur svg>math>style ka safed
// SVG style use dikhta hi nahi tha.
function pushStackEntry(stack, tag, opts = {}) {
  const floor = opts.floor || 0;
  const top = stackTop(stack);
  if (tag.name === 'svg' || tag.name === 'math') {
    if (!tag.selfClosing) {
      const inherit = top?.foreign &&
        !(top.ns === 'math' &&
          top.name === 'annotation-xml' &&
          tag.name === 'svg');
      const ns = inherit ? top.ns : tag.name;
      stack.push({
        name: tag.name, foreign: true, ns,
        elNs: ns, integration: false, mathText: false,
      });
    }
    return;
  }
  if (top?.foreign &&
      !(top.elNs === 'math' &&
        top.name === 'annotation-xml' &&
        isBreakoutTag(tag))) {
    // MathML annotation-xml ke andar breakout tatva
    // HTML banta hai (Wave 50, popForeignEntries
    // wala niyam) — neeche HTML raaste se jaata hai,
    // warna div MathML tatva ban kar andar ka shield
    // nakli kar deta tha aur </annotation-xml> use
    // gira deta tha.
    if (tag.selfClosing) return;
    if (isIntegrationPoint(top.ns, tag.name, tag.attrs)) {
      stack.push({
        name: tag.name, foreign: false, ns: null,
        elNs: top.ns, integration: true,
        mathText: top.ns === 'math' &&
          MATH_TEXT_TAGS.has(tag.name),
      });
    } else {
      stack.push({
        name: tag.name, foreign: true, ns: top.ns,
        elNs: top.ns, integration: false, mathText: false,
      });
    }
    return;
  }
  if (top?.mathText &&
      (tag.name === 'mglyph' || tag.name === 'malignmark')) {
    if (!tag.selfClosing) {
      stack.push({
        name: tag.name, foreign: true, ns: 'math',
        elNs: 'math', integration: false, mathText: false,
      });
    }
    return;
  }
  // Doosra form (Wave 53): form pehle se khula ho
  // to form token poora ignore hai — p bhi nahi
  // girta. Purana guard pehle p gira kar phir
  // form ignore karta tha, isliye form>p>form ke
  // baad </form></desc> par jhootha fail deta tha.
  // Template ke andar form alag hai (floor).
  if (tag.name === 'form' && !opts.inTemplate &&
      stack.slice(floor).some((e) =>
        e.elNs === 'html' && e.name === 'form')) {
    return;
  }
  applyImpliedCloses(stack, tag.name, floor);
  if (['html', 'head', 'body', 'image', 'isindex']
      .includes(tag.name)) {
    return;
  }
  if (tag.name === 'frameset' &&
      stack.some((e) => e.foreign || e.integration)) {
    // Integration/foreign ke neeche frameset ignore
    // hai (Wave 51, upar wala niyam).
    return;
  }
  // Caption/colgroup/tbody/td/tfoot/th/thead/tr
  // (Wave 52): ye sirf usi HTML sandarbh ke table
  // mein bante hain. Table foreign/integration
  // seema ke bahar ho (table>svg>desc>td) to token
  // in-body mein ignore hai — purana guard table
  // ancestor dekh kar td/caption ko special tatva
  // rakh kar </desc> rok deta tha aur nakli shield
  // asal maan kar PASS deta tha. Template ke andar
  // ye tatva bante hain, wahan rok nahi hai.
  if (!opts.inTemplate &&
      ['caption', 'colgroup', 'tbody', 'td', 'tfoot',
       'th', 'thead', 'tr'].includes(tag.name)) {
    let tableInContext = false;
    for (let idx = stack.length - 1; idx >= floor; idx--) {
      const e = stack[idx];
      if (e.integration || e.foreign) break;
      if (e.elNs === 'html' && e.name === 'table') {
        tableInContext = true;
        break;
      }
    }
    if (!tableInContext) return;
  }
  // Frame (Wave 52): frameset ke andar void hai,
  // baaki jagah ignore hai — stack mein kabhi nahi
  // rehta. Purana guard frameset ancestor dekh kar
  // use special tatva rakh kar </desc>/</frameset>
  // rok deta tha.
  if (tag.name === 'frame') return;
  if (tag.name === 'form' && !opts.inTemplate &&
      stack.slice(floor).some((e) =>
        e.elNs === 'html' && e.name === 'form')) {
    return;
  }
  if (!VOID_TAGS.has(tag.name)) {
    stack.push({
      name: tag.name, foreign: false, ns: null,
      elNs: 'html', integration: false, mathText: false,
    });
  }
}
// Meta scan: pehli asal ghoshna jeet-ti hai. Return
// { encoding, ambiguous } — ambiguous woh ghoshna hai
// jo browseron mein alag-alag lagti hai (noscript/
// template/foreign) aur asal encoding se alag hai.
function metaScanEncoding(bytes) {
  const s = new TextDecoder('iso-8859-1').decode(bytes);
  const xmlEnc = xmlDeclarationEncoding(s);
  let i = 0;
  let inHeadPhase = true;
  // Template/noscript snapshot: band hone par unke
  // andar khule foreign frame bhi gir jaate hain.
  const templateStack = [];
  const noscriptStack = [];
  // Namespace stack (Wave 47): CDATA sirf asal foreign
  // jagah mein meta chhupata hai; integration point
  // (svg desc, math mtext) aur breakout (svg>p) ke
  // baad CDATA bogus comment hai — pehle > ke baad
  // wala meta asal/ambiguous ghoshna hai. Purana guard
  // foreignDepth gin kar use CDATA ke andar nigal
  // jaata tha aur café jaal PASS de deta tha.
  const stack = [];
  // Saari ambiguous ghoshnaayein (Wave 45): pehli se
  // milti asal ghoshna ke peeche doosri alag ambiguous
  // ghoshna chhup nahi sakti — jo browser pehli ko
  // nahi, doosri ko maanta hai, uske liye wahi pehli
  // hai. Purana guard sirf pehli yaad rakhta tha.
  const ambiguous = [];
  // Template/noscript seema (Wave 48): andar ka end
  // tag/breakout/implied band bahar ka tatva nahi
  // gira sakta; mglyph aur foreign end tag ka niyam
  // yahan bhi wahi hai jo element scan mein hai —
  // mglyph ke andar CDATA asal hai, </g> desc ke
  // peeche band karke CDATA asal kar deta hai.
  const floorOf = () => Math.max(
    templateStack[templateStack.length - 1] || 0,
    noscriptStack[noscriptStack.length - 1] || 0
  );
  const finish = (encoding) => ({
    encoding,
    ambiguous: ambiguous.find((a) => a !== encoding) || null,
  });
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt === -1) break;
    // Head mein sirf whitespace/null character token
    // rehne dete hain; entity wala space (&#32;, &Tab;)
    // bhi whitespace hai, &nbsp; nahi (Wave 45: purana
    // guard &#32; ko text maan kar head band kar deta
    // tha aur late meta ghoshna dikhti hi nahi thi).
    if (inHeadPhase && !templateStack.length &&
        !noscriptStack.length && !foreignAncestor(stack) &&
        /[^\t\n\f\r ]/.test(
          decodeEntities(s.slice(i, lt)).replace(/\u0000/g, '')
        )) {
      inHeadPhase = false;
    }
    i = lt;
    if (s.startsWith('<!--', i)) {
      const end = commentEnd(s, i);
      if (end === -1) break;
      i = end;
      continue;
    }
    if (inForeignStack(stack) && s.startsWith('<![CDATA[', i)) {
      const end = s.indexOf(']]>', i + 9);
      if (end === -1) break;
      i = end + 3;
      continue;
    }
    if (/^<!doctype/i.test(s.slice(i, i + 9))) {
      const end = doctypeEnd(s, i);
      if (end === -1) break;
      i = end;
      continue;
    }
    if (!/^<\/?[a-zA-Z]/.test(s.slice(i, i + 3))) {
      // Bogus comment (<?...>, <!...>, </ ...>) ya akela <.
      if (['!', '?', '/'].includes(s[i + 1])) {
        const end = s.indexOf('>', i);
        if (end === -1) break;
        i = end + 1;
      } else i++;
      continue;
    }
    const tag = parseTagAt(s, i);
    if (!tag) break;
    const tagStart = i;
    i = tag.end;
    const top = stackTop(stack);
    if (tag.isEnd) {
      // </br> bhi head band karta hai (browser use <br>
      // ki tarah leta hai); baaki anjaan end tag head
      // mein ignore hote hain. Template/noscript/foreign
      // ke andar ka end tag bahar ka head band nahi
      // karta (Wave 45).
      if (!templateStack.length && !noscriptStack.length &&
          !foreignAncestor(stack) &&
          ['head', 'body', 'html', 'br'].includes(tag.name)) {
        inHeadPhase = false;
      }
      if (tag.name === 'template' && templateStack.length) {
        stack.length = templateStack.pop();
      } else if (tag.name === 'noscript' && noscriptStack.length) {
        stack.length = noscriptStack.pop();
      } else {
        popForEndTag(stack, tag.name, floorOf());
      }
      continue;
    }
    if (tag.name === 'plaintext' && !top?.foreign) {
      // Select ke andar plaintext token ignore hai
      // (Wave 53): purana guard wahan scan rok kar
      // </select> ke baad wala meta ghoshna dekh hi
      // nahi paata tha aur café jaal PASS de deta
      // tha. Integration/foreign seema ke paar wala
      // select seema nahi hai, wahan plaintext asal
      // hai aur uske baad sab text hai. Plaintext p
      // band karta hai par uske baad sab text hai,
      // isliye stack par uska aur asar nahi hai.
      let inSelect = false;
      for (let idx = stack.length - 1;
           idx >= floorOf(); idx--) {
        const e = stack[idx];
        if (e.integration || e.foreign) break;
        if (e.elNs === 'html' && e.name === 'select') {
          inSelect = true;
          break;
        }
      }
      if (!inSelect) break;
      continue;
    }
    if (tag.name === 'meta') {
      const decl = metaDeclaration(tag.attrs);
      if (decl) {
        const early = tagStart < 1024;
        // Template band hone ke baad bhi head wahi hai —
        // uske baad wala late meta asal hai (Wave 45:
        // purana seenTemplate use hamesha ke liye rok
        // deta tha). Template ke andar wala meta sirf
        // 1024 ke andar ambiguous hai.
        const lateInHead = inHeadPhase;
        const ambiguousCtx = templateStack.length > 0 ||
          noscriptStack.length > 0 || foreignAncestor(stack);
        if (ambiguousCtx) {
          if (early || (lateInHead && !templateStack.length)) {
            ambiguous.push(decl);
          }
        } else if (early || lateInHead) {
          return finish(decl);
        }
        // Late meta (head ke baad, 1024 ke paar) browser
        // nahi maanta — aage ke meta bhi late hi hain.
      }
      continue;
    }
    if (tag.name === 'template' &&
        (templateStack.length || noscriptStack.length ||
         !top?.foreign)) {
      templateStack.push(stack.length);
      continue;
    }
    if (tag.name === 'noscript' &&
        (templateStack.length || noscriptStack.length ||
         !top?.foreign)) {
      noscriptStack.push(stack.length);
      continue;
    }
    // Script raw-text hai HTML/integration aur SVG
    // dono jagah: CDATA ke andar ka </script> ant hai
    // aur uske baad wala meta ghoshna hai (Wave 47;
    // purana guard foreign script ke CDATA mein meta
    // nigal jaata tha). SVG self-closing script khaali
    // hai, HTML wala raw-text hi rehta hai.
    if (tag.name === 'script' &&
        (!top?.foreign || top.ns === 'svg')) {
      if (top?.foreign && tag.selfClosing) continue;
      const closeIndex = scriptCloseIndex(s, i);
      if (closeIndex === -1) break;
      const closeTag = parseTagAt(s, closeIndex);
      if (!closeTag) break;
      i = closeTag.end;
      continue;
    }
    if (RAW_TEXT_TAGS.has(tag.name) && !top?.foreign) {
      // Xmp raw-text hai par p band karta hai (Wave
      // 52; warna desc>p>xmp ke baad CDATA bogus maan
      // kar andar ka meta ghoshna maan liya jaata tha,
      // jabki desc band hokar CDATA asal hai aur meta
      // text hai).
      if (tag.name === 'xmp') {
        applyImpliedCloses(stack, 'xmp', floorOf());
      }
      // Raw-text/RCDATA ke andar ka meta ghoshna nahi
      // hai (Wave 44/45).
      const close = new RegExp(
        `</${tag.name}(?=[\\t\\n\\f\\r />])`, 'i'
      ).exec(s.slice(i));
      const closeIndex = close ? i + close.index : -1;
      if (closeIndex === -1) break;
      const closeTag = parseTagAt(s, closeIndex);
      if (!closeTag) break;
      i = closeTag.end;
      continue;
    }
    // SVG style/MathML style-script aam foreign tatva
    // hain: andar ke token scan hote hain, CDATA asal
    // hai, integration ke andar CDATA bogus hai aur
    // wahan ka meta ambiguous hai.
    if ((tag.name === 'svg' || tag.name === 'math')) {
      // Template/noscript ke andar ka svg bahar ka head
      // band nahi karta (Wave 45).
      if (!templateStack.length && !noscriptStack.length) {
        inHeadPhase = false;
      }
    } else if (inHeadPhase && !templateStack.length &&
        !noscriptStack.length && !foreignAncestor(stack) &&
        !HEAD_TAGS.has(tag.name)) {
      // Template/noscript/foreign ke andar ka tag bahar
      // ka head band nahi karta (Wave 45: template ke
      // andar <div> ke baad late meta asal hai).
      inHeadPhase = false;
    }
    if (top?.foreign && isBreakoutTag(tag)) {
      popForeignEntries(stack, floorOf());
    }
    pushStackEntry(stack, tag, {
      floor: floorOf(),
      inTemplate: templateStack.length > 0,
    });
  }
  if (ambiguous.length) {
    return { encoding: ambiguous[0], ambiguous: ambiguous[0] };
  }
  if (xmlEnc) return { encoding: xmlEnc, ambiguous: null };
  return { encoding: null, ambiguous: null };
}
function decodeHtmlBytes(bytes) {
  const bom = bomEncoding(bytes);
  if (bom) return { ...decodeWithEncoding(bytes, bom), ambiguousMeta: null };
  const scan = metaScanEncoding(bytes);
  return {
    ...decodeWithEncoding(bytes, scan.encoding || 'utf-8'),
    ambiguousMeta: scan.ambiguous,
  };
}
function decodeCssBytes(bytes, fallbackLabel) {
  const bom = bomEncoding(bytes);
  if (bom) return decodeWithEncoding(bytes, bom);
  // @charset ghoshna pehle 1024 byte mein asal byte
  // kram hai: @charset "label"; jahan label ka har
  // byte 0x01-0x21 ya 0x23-0x7F hai (quote aur 0x80+
  // nahi). Purana guard sirf 128 byte padhta tha, isliye
  // lamba (space bhara) label use dikhta hi nahi tha
  // aur fallback se nakli shield PASS de deta tha
  // (Wave 43). Bada naam, ekal quote, do space ya
  // aage comment ho to ghoshna hai hi nahi, fallback
  // lagta hai.
  const head = new TextDecoder('iso-8859-1')
    .decode(bytes.subarray(0, 1024));
  const m = /^@charset "([\x01-\x21\x23-\x7f]*)";/.exec(head);
  if (m) {
    const enc = getEncoding(m[1]);
    if (enc) {
      // @charset ke byte ASCII-compatible hain, isliye
      // utf-16 ghoshna (alias samet) asal mein utf-8 hai.
      // x-user-defined yahan private-use hi rehta hai;
      // windows-1252 wala badlaav sirf meta ka hai.
      return decodeWithEncoding(
        bytes, enc.startsWith('utf-16') ? 'utf-8' : enc
      );
    }
    // Anjaan label: browser fallback (page ki encoding)
    // leta hai, utf-8 nahi (Wave 42).
  }
  return decodeWithEncoding(bytes, fallbackLabel || 'utf-8');
}
// Asal element tokenizer (Wave 45, Wave 46 mein aur
// sakht): style/link/inline jaanch ke liye wohi tatva
// jo browser banata hai. Purana regex scan attribute
// value ke andar ke nakli <style>/<link> ko asal
// shield maan leta tha, bina-band script/template/
// noscript aur iframe ke andar ka shield bhi asal
// maan leta tha, aur quote ke andar '>' aate hi asal
// style/link/inline rang dikhna band ho jaata tha —
// sab par guard PASS deta tha jabki kagaz par safed
// chhapta tha. Ab tag parseTagAt se banta hai
// (attribute quote/entity/duplicate-first/uppercase
// asal niyam se), comment/doctype/bogus-comment/
// CDATA(foreign) chhod diye jaate hain, script
// double-escape samet aur baaki raw-text/RCDATA
// (style content samet, iframe bhi) content ke saath
// skip hote hain, template ke andar ka tatva inert
// hai (bina-band ho to EOF tak), plaintext ke baad
// sab text hai. Foreign (svg/math) frame aur
// integration point aur breakout tag bhi ginne jaate
// hain taaki foreign <link> shield na bane aur
// breakout ke baad wala asal link dikhe.
//
// Wave 46 ke kinare (har ek synthetic case se saabit:
// purana guard PASS, kagaz par safed chhapta):
//   - CDATA sirf SVG style mein asal hai, aur wahan
//     mila-jula text/CDATA/comment sab jud kar CSS
//     banta hai; HTML style mein <![CDATA[...]]>
//     CSS text hai, browser rule phenk deta hai —
//     purana guard dono jagah lapeta khol kar HTML
//     wala nakli shield asal maan leta tha aur SVG
//     wala mila-jula leak dekh hi nahi paata tha.
//     SVG style ke andar CDATA/comment mein chhupa
//     </style> ant nahi hai. MathML style/script
//     aam foreign tatva hain (CSS nahi lagta, bachche
//     parse hote hain); SVG script/style self-closing
//     khaali hai, HTML wala raw-text hi rehta hai.
//   - Noscript scripting chalu ho to raw-text hai:
//     comment/script/textarea ke andar ka </noscript>
//     hi asal ant hai, uske baad wala style asal hai.
//     Purana depth model use inert maan kar leak
//     chhod deta tha. Scripting band ho to andar ka
//     style/link/inline lagta hai — isliye content
//     pageCss/inline mein leak-only jaancha jaata hai
//     (andar ka kaala bahar ke safed ka shield kabhi
//     nahi banta, dono mahaul mein fail-closed).
//   - Template/noscript SVG/MathML ke andar aam
//     foreign tatva hain — andar ka style/link lagta
//     hai. Integration point namespace se hai: svg
//     mein foreignObject/desc/title, math mein
//     annotation-xml (encoding text/html) aur MathML
//     text integration point (mi/mo/mn/ms/mtext);
//     math desc/title ya svg annotation-xml ke andar
//     ka link nakli shield tha, mtext ke andar ka
//     asal link/CDATA-bogus-comment leak adrishya tha.
//   - Select ke andar style/link/base/meta/title/
//     noscript token browser ignore karta hai (in
//     select insertion mode) — wahan ka shield nakli
//     hai aur title/noscript ke peeche chhupa
//     </select> asal ant hai. Script/template select
//     mein chalte hain; input/keygen/textarea select
//     band karke asal tatva bante hain.
//
// Wave 47 ke kinare (har ek synthetic case se saabit:
// purana guard PASS, kagaz par safed chhapta):
//   - Template ke andar svg/math ka CDATA asal hai:
//     uske andar ka </template> band nahi karta aur
//     peeche chhupa shield inert hai. Namespace ab
//     poore element stack se hai, template ke andar
//     bhi — purana guard wahan frame banata hi nahi
//     tha, CDATA ko bogus comment maan leta tha.
//   - SVG style ke andar integration point mein
//     CDATA bogus comment hai (kaala rule CSS text
//     nahi, shield nakli), breakout tag style band
//     kar deta hai, integration ke peeche </style>
//     ignore hai, style text mein entity decode hoti
//     hai (CDATA mein nahi), HTML template ka text
//     descendant nahi hai, integration ke andar ka
//     link/base/noscript alag se jaancha jaata hai.
//   - Integration ke andar khule special tatva
//     (desc>div/p, mtext>div) ke peeche </desc>/
//     </mtext> ignore hai: CDATA bogus comment hi
//     rehta hai, baad wala safed style asal leak hai.
// SVG style ka content (Wave 46/47): style tatva ka
// CSS uske saare descendant text ka jod hai — text,
// CDATA (sirf asal foreign jagah mein; integration
// point ke andar CDATA bogus comment hai, uska text
// CSS nahi hai), bachcha tatva ke andar ka text.
// Comment/bogus-comment/tag markup text nahi hai,
// aam text mein entity decode hoti hai (CDATA aur
// script/style raw text mein nahi), HTML template ke
// andar ka text descendant nahi hai, aur breakout
// tag (style>p) style ko wahi band kar deta hai —
// uske baad ka text CSS nahi hai. Integration ke
// andar ka </style> special tatva ke peeche ignore
// hai, style aage chalta hai. Integration ke andar
// ka asal <link>/<base>/<noscript> nested tatva ke
// roop mein laut-ta hai taaki bulane wala use jaanch
// sake (link sheet style ke text mein dikhti hi
// nahi thi — safed sheet chhup jaati thi). Nested
// style tatva bhi nested laut-ta hai (Wave 50):
// uska media outer se alag ho sakta hai.
// Return { content, closeIndex, breakoutIndex,
// nested } — closeIndex </style ka index ya -1,
// breakoutIndex breakout tag ka index ya -1.
function foreignStyleParse(html, start) {
  const stack = [{
    name: 'style', foreign: true, ns: 'svg', elNs: 'svg',
    integration: false, mathText: false,
  }];
  const templateStack = [];
  let selectDepth = 0;
  let content = '';
  let nested = [];
  let i = start;
  const addText = (text, decode = true) => {
    if (!templateStack.length) {
      content += decode ? decodeEntities(text, true) : text;
    }
  };
  const done = (closeIndex, breakoutIndex = -1) =>
    ({ content, closeIndex, breakoutIndex, nested });
  const floorOf = () =>
    templateStack[templateStack.length - 1] || 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      addText(html.slice(i));
      return done(-1);
    }
    addText(html.slice(i, lt));
    i = lt;
    if (html.startsWith('<!--', i)) {
      const end = commentEnd(html, i);
      if (end === -1) return done(-1);
      i = end;
      continue;
    }
    if (html.startsWith('<![CDATA[', i)) {
      if (stackTop(stack).foreign) {
        const end = html.indexOf(']]>', i + 9);
        if (end === -1) {
          addText(html.slice(i + 9), false);
          return done(-1);
        }
        addText(html.slice(i + 9, end), false);
        i = end + 3;
      } else {
        // Integration/HTML jagah mein CDATA bogus
        // comment hai: pehle > par ant, text CSS nahi.
        const end = html.indexOf('>', i);
        if (end === -1) return done(-1);
        i = end + 1;
      }
      continue;
    }
    if (/^<!doctype/i.test(html.slice(i, i + 9))) {
      const end = doctypeEnd(html, i);
      if (end === -1) return done(-1);
      i = end;
      continue;
    }
    if (!/^<\/?[a-zA-Z]/.test(html.slice(i, i + 3))) {
      if (['!', '?', '/'].includes(html[i + 1])) {
        const end = html.indexOf('>', i);
        if (end === -1) return done(-1);
        i = end + 1;
      } else {
        addText('<', false);
        i++;
      }
      continue;
    }
    const tag = parseTagAt(html, i);
    if (!tag) return done(-1);
    const tagStart = i;
    i = tag.end;
    const top = stackTop(stack);
    if (tag.isEnd) {
      if (tag.name === 'template' && templateStack.length) {
        stack.length = templateStack.pop();
        continue;
      }
      if (tag.name === 'select' && selectDepth > 0 &&
          !templateStack.length) {
        selectDepth--;
        popForEndTag(stack, 'select', floorOf());
        continue;
      }
      if (selectDepth > 0 && !templateStack.length) {
        // Select in table mein table wala end tag
        // select band karke dobara chalta hai
        // (Wave 53, upar wala niyam).
        if (SELECT_TABLE_TOKENS.has(tag.name) &&
            selectInTableContext(stack, floorOf()) &&
            stackHasHtml(stack, tag.name, floorOf())) {
          selectDepth--;
          popForEndTag(stack, 'select', floorOf());
          popForEndTag(stack, tag.name, floorOf());
        }
        // Select ke andar baaki end tag ignore hain
        // (</desc>/</style> bhi) — style/desc khula
        // rehta hai, CDATA bogus hi rehta hai.
        continue;
      }
      if (tag.name === 'style') {
        // </style> foreign end-tag niyam se hai (Wave
        // 48): current node desc/mtext/select/template
        // jaisa foreign/integration tatva ho to woh
        // style ko band kar deta hai — uske baad wala
        // kaala text CSS nahi hai, nakli shield hai
        // (purana guard special naam dekh kar ignore
        // karke kaale text ko shield maan leta tha).
        // Beech mein HTML tatva ho (desc>div/span) to
        // </style> ignore hai, style aage chalta hai
        // aur safed text asal leak hai. Bachcha style
        // (math style) band ho to outer style chalta
        // rehta hai; template seema ke paar band nahi.
        popForEndTag(stack, 'style', floorOf());
        if (!stack.length) return done(tagStart);
        continue;
      }
      popForEndTag(stack, tag.name, floorOf());
      continue;
    }
    if (top.foreign && isBreakoutTag(tag)) {
      if (templateStack.length) {
        // HTML template ke andar ka breakout sirf
        // template ke foreign frame giraata hai,
        // outer style nahi.
        popForeignEntries(stack, floorOf());
        pushStackEntry(stack, tag, {
          floor: floorOf(), inTemplate: true,
        });
        continue;
      }
      if (stack.slice(1).some((e) => e.integration)) {
        // Integration ke neeche nested foreign se
        // breakout (style>desc>svg>p, style>mtext>
        // mglyph>p) sirf nested foreign giraata hai;
        // p integration ke andar banta hai aur style
        // chalta rehta hai — baad wala kaala text
        // asal shield hai (Wave 48; purana guard
        // style wahi band maan leta tha). Embed jaisa
        // nested document alag se jaancha jaata hai.
        popForeignEntries(stack, floorOf());
        if (tag.name === 'embed' && tag.attrs.has('src')) {
          nested.push({ ...tag, foreign: false, ns: null });
        }
        pushStackEntry(stack, tag, { floor: floorOf() });
        continue;
      }
      return done(tagStart, tagStart);
    }
    if (selectDepth > 0 && !top.foreign &&
        !templateStack.length) {
      // Select ke andar ke token (Wave 48): svg/math/
      // style/link/title/noscript/div aadi ignore
      // hain — unka text style ka descendant hai par
      // tatva nahi banta, isliye select>svg ke andar
      // CDATA bogus comment hai aur kaala rule nakli
      // shield hai (purana guard svg frame bana kar
      // CDATA asal maan leta tha). Script/template
      // chalte hain, input/keygen/textarea select
      // band karke asal tatva bante hain (uske baad
      // wala link asal shield hai), select ke andar
      // select band karne wala token hai.
      if (tag.name === 'select') {
        selectDepth--;
        popForEndTag(stack, 'select', floorOf());
        continue;
      }
      if (['input', 'keygen', 'textarea'].includes(tag.name)) {
        selectDepth = 0;
        popForEndTag(stack, 'select', floorOf());
      } else if (SELECT_TABLE_TOKENS.has(tag.name) &&
                 selectInTableContext(stack, floorOf())) {
        // Select in table token (Wave 53): select
        // band karke token aam niyam se chalta hai.
        selectDepth--;
        popForEndTag(stack, 'select', floorOf());
      } else if (tag.name !== 'script' &&
                 tag.name !== 'template') {
        continue;
      }
    }
    if (tag.name === 'template' && !top.foreign) {
      // HTML template ka text descendant nahi hai.
      // Shadowrootmode template nested tatva ke roop
      // mein jaancha jaata hai (fail-closed).
      if (!templateStack.length &&
          ['open', 'closed'].includes(
            (tag.attrs.get('shadowrootmode') || '')
              .toLowerCase())) {
        nested.push({ ...tag, foreign: false, ns: null });
      }
      templateStack.push(stack.length);
      continue;
    }
    if (tag.name === 'plaintext' && !top.foreign) {
      addText(html.slice(i));
      return done(-1);
    }
    if (!top.foreign && !templateStack.length &&
        selectDepth === 0 &&
        (tag.name === 'link' || tag.name === 'base' ||
         (tag.name === 'iframe' &&
          (tag.attrs.has('srcdoc') || tag.attrs.has('src'))) ||
         (tag.name === 'object' && tag.attrs.has('data')) ||
         (tag.name === 'embed' && tag.attrs.has('src')))) {
      nested.push({ ...tag, foreign: false, ns: null });
    }
    if (tag.name === 'noscript' && !top.foreign &&
        selectDepth === 0) {
      const close = /<\/noscript(?=[\t\n\f\r />])/i
        .exec(html.slice(i));
      const closeIndex = close ? i + close.index : -1;
      const raw = html.slice(
        i, closeIndex === -1 ? html.length : closeIndex
      );
      // Noscript ka text outer style mein kaccha
      // markup samet hai (Wave 50): scripting chalu
      // ho to woh ek raw text node hai — andar ke
      // <style> tag samet kaala rule outer CSS mein
      // galat rule hai, shield nahi hai; scripting
      // band ho to andar ka style alag se leak-only
      // jaancha jaata hai, shield kabhi nahi banta.
      // Purana guard tag hata kar kaala rule outer
      // print style ka shield maan leta tha aur PASS
      // deta tha. Saada text rule dono mahaul mein
      // descendant text hai, woh shield rehta hai.
      addText(raw, false);
      if (!templateStack.length) {
        nested.push({
          ...tag, foreign: false, ns: null, content: raw,
        });
      }
      if (closeIndex === -1) return done(-1);
      const closeTag = parseTagAt(html, closeIndex);
      if (!closeTag) return done(-1);
      i = closeTag.end;
      continue;
    }
    const rawText = RAW_TEXT_TAGS.has(tag.name) &&
      (!top.foreign ||
        (top.ns === 'svg' &&
          (tag.name === 'style' || tag.name === 'script')));
    if (rawText) {
      if (top.foreign && tag.selfClosing) continue;
      // Xmp p band karta hai (Wave 52; warna
      // style>desc>p>xmp ke baad CDATA bogus maan kar
      // safed rule adrishya tha aur kaala rule nakli
      // shield tha, jabki desc band hokar CDATA asal
      // hai).
      if (tag.name === 'xmp' && !top.foreign) {
        applyImpliedCloses(stack, 'xmp', floorOf());
      }
      if (tag.name === 'style' && top.foreign) {
        const inner = foreignStyleParse(html, i);
        addText(inner.content, false);
        if (!templateStack.length) {
          // Nested SVG style khud bhi stylesheet hai
          // (Wave 50): uska media/type outer style se
          // alag ho sakta hai — outer screen style ke
          // andar print safed rule kagaz par lagta hai.
          // Purana guard sirf descendant text outer
          // media se gin-ta tha, isliye woh safed leak
          // adrishya tha aur PASS milta tha. Dono
          // ginne jaate hain: outer text bhi, nested
          // tatva bhi, document order mein.
          nested.push({
            ...tag, foreign: true, ns: 'svg',
            content: inner.content,
          }, ...inner.nested);
        }
        if (inner.breakoutIndex !== -1) {
          if (templateStack.length ||
              stack.slice(1).some((e) => e.integration)) {
            // Nested style ka breakout integration/
            // template seema par rukta hai; outer
            // style chalta rehta hai, breakout token
            // yahan dobara padha jaata hai (Wave 48).
            i = inner.breakoutIndex;
            continue;
          }
          return done(inner.breakoutIndex, inner.breakoutIndex);
        }
        if (inner.closeIndex === -1) return done(-1);
        const closeTag = parseTagAt(html, inner.closeIndex);
        if (!closeTag) return done(-1);
        i = closeTag.end;
        continue;
      }
      let closeIndex;
      if (tag.name === 'script') {
        closeIndex = scriptCloseIndex(html, i);
      } else {
        const close = new RegExp(
          `</${tag.name}(?=[\\t\\n\\f\\r />])`, 'i'
        ).exec(html.slice(i));
        closeIndex = close ? i + close.index : -1;
      }
      const raw = html.slice(
        i, closeIndex === -1 ? html.length : closeIndex
      );
      addText(raw, ['textarea', 'title'].includes(tag.name));
      if (tag.name === 'style' && !templateStack.length &&
          selectDepth === 0) {
        // Integration/HTML jagah ka nested style bhi
        // khud stylesheet hai (Wave 50, upar wala
        // niyam): desc/foreignObject/mtext ke andar
        // ka print safed rule outer screen style ke
        // peeche chhup nahi sakta.
        nested.push({
          ...tag, foreign: false, ns: null, content: raw,
        });
      }
      if (closeIndex === -1) return done(-1);
      const closeTag = parseTagAt(html, closeIndex);
      if (!closeTag) return done(-1);
      i = closeTag.end;
      continue;
    }
    if (tag.name === 'select' && !top.foreign &&
        !templateStack.length && selectDepth === 0) {
      selectDepth++;
    }
    pushStackEntry(stack, tag, {
      floor: floorOf(),
      inTemplate: templateStack.length > 0,
    });
  }
  return done(-1);
}
function scanHtmlElements(html) {
  const elements = [];
  let i = 0;
  // Template stack (snapshot samet): HTML template
  // inert hai, par uske andar ka namespace stack
  // phir bhi ginna jaata hai — template ke andar
  // svg ka CDATA asal hai, uske andar ka </template>
  // band nahi karta aur peeche chhupa shield inert
  // hi rehta hai (Wave 47; purana guard template ke
  // andar frame banata hi nahi tha, CDATA ko bogus
  // comment maan kar shield asal maan leta tha).
  // Foreign template aam tatva hai, par HTML template
  // ke andar ho to uska </template> bahar wale ko
  // band na kare isliye woh bhi stack mein hai.
  const templateStack = [];
  let selectDepth = 0;
  // Namespace stack: foreign bachcha, integration
  // point aur HTML tatva sab (Wave 47).
  const stack = [];
  const inForeign = () => inForeignStack(stack);
  const currentNs = () =>
    inForeign() ? stackTop(stack).ns : null;
  const floorOf = () =>
    templateStack[templateStack.length - 1] || 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) break;
    i = lt;
    if (html.startsWith('<!--', i)) {
      const end = commentEnd(html, i);
      if (end === -1) break;
      i = end;
      continue;
    }
    if (inForeign() && html.startsWith('<![CDATA[', i)) {
      const end = html.indexOf(']]>', i + 9);
      if (end === -1) break;
      i = end + 3;
      continue;
    }
    if (/^<!doctype/i.test(html.slice(i, i + 9))) {
      const end = doctypeEnd(html, i);
      if (end === -1) break;
      i = end;
      continue;
    }
    if (!/^<\/?[a-zA-Z]/.test(html.slice(i, i + 3))) {
      if (['!', '?', '/'].includes(html[i + 1])) {
        const end = html.indexOf('>', i);
        if (end === -1) break;
        i = end + 1;
      } else i++;
      continue;
    }
    const tag = parseTagAt(html, i);
    if (!tag) break;
    i = tag.end;
    const inert = templateStack.length > 0;
    const inSelect = selectDepth > 0 && !inert;
    if (tag.isEnd) {
      if (tag.name === 'template' && templateStack.length) {
        stack.length = templateStack.pop();
      } else if (inSelect && tag.name === 'select') {
        selectDepth = Math.max(0, selectDepth - 1);
        popForEndTag(stack, 'select', floorOf());
      } else if (inSelect &&
                 SELECT_TABLE_TOKENS.has(tag.name) &&
                 selectInTableContext(stack, floorOf()) &&
                 stackHasHtml(stack, tag.name, floorOf())) {
        // Select in table end tag (Wave 53): select
        // band karke end tag dobara chalta hai.
        selectDepth = Math.max(0, selectDepth - 1);
        popForEndTag(stack, 'select', floorOf());
        popForEndTag(stack, tag.name, floorOf());
      } else if (!inSelect) {
        // Integration ke andar khule HTML special
        // tatva ke peeche </desc>/</mtext> ignore hai
        // (Wave 47), par foreign end tag integration
        // ke peeche bhi band karta hai (Wave 48:
        // svg>g>desc mein </g>), aur template ke
        // andar ka end tag bahar ka tatva band nahi
        // karta (floor).
        popForEndTag(stack, tag.name, floorOf());
      }
      continue;
    }
    // Select ke andar ignore hone wale token (Wave 46):
    // style/link/base/meta tatva bante hi nahi, title/
    // noscript/xmp/iframe/plaintext raw-text bhi nahi
    // bante — unke peeche ka </select> asal ant hai.
    // Script/template chalte hain (neeche), input/
    // keygen/textarea select band karte hain.
    if (inSelect) {
      if (['style', 'link', 'base', 'meta'].includes(tag.name)) {
        continue;
      }
      if (tag.name === 'select') {
        // Select ke andar select = band karne wala token.
        selectDepth = Math.max(0, selectDepth - 1);
        popForEndTag(stack, 'select', floorOf());
        continue;
      }
      if (!inForeign() &&
          ['input', 'keygen', 'textarea'].includes(tag.name)) {
        selectDepth = 0;
        popForEndTag(stack, 'select', floorOf());
        // Aage aam niyam se asal tatva banta hai.
      } else if (!inForeign() &&
                 SELECT_TABLE_TOKENS.has(tag.name) &&
                 selectInTableContext(stack, floorOf())) {
        // Select in table token (Wave 53): select
        // band karke token aam niyam se chalta hai.
        selectDepth = Math.max(0, selectDepth - 1);
        popForEndTag(stack, 'select', floorOf());
      } else if (inForeign() ||
          (tag.name !== 'script' && tag.name !== 'template')) {
        if (!inert) {
          elements.push({ ...tag, foreign: false, ns: null });
        }
        continue;
      }
    }
    if (tag.name === 'plaintext' && !inForeign()) {
      if (!inert) elements.push({ ...tag, foreign: false, ns: null });
      break;
    }
    if (tag.name === 'template' && (inert || !inForeign())) {
      // Shadowrootmode wala template pageCss mein
      // fail-closed hai, isliye tatva rakho.
      if (!inert) {
        elements.push({ ...tag, foreign: false, ns: null });
      }
      templateStack.push(stack.length);
      continue;
    }
    if (tag.name === 'noscript' && !inForeign()) {
      // Raw-text (scripting chalu mahaul): pehla
      // </noscript> hi ant hai, chahe woh comment/
      // script/textarea/CDATA ke andar dikhe (Wave
      // 46/47). Content leak-only jaanch ke liye hai.
      const close = /<\/noscript(?=[\t\n\f\r />])/i
        .exec(html.slice(i));
      const closeIndex = close ? i + close.index : -1;
      const content = html.slice(
        i, closeIndex === -1 ? html.length : closeIndex
      );
      if (!inert) {
        elements.push({ ...tag, foreign: false, ns: null, content });
      }
      if (closeIndex === -1) break;
      const closeTag = parseTagAt(html, closeIndex);
      if (!closeTag) break;
      i = closeTag.end;
      continue;
    }
    const ns = currentNs();
    // Raw-text/RCDATA sirf HTML jagah mein, aur foreign
    // mein sirf SVG script/style (Wave 46: MathML
    // script/style aur foreign textarea/title/xmp/
    // iframe aam tatva hain, bachche parse hote hain).
    const rawText = RAW_TEXT_TAGS.has(tag.name) &&
      (!inForeign() ||
        (ns === 'svg' &&
          (tag.name === 'style' || tag.name === 'script')));
    if (rawText) {
      // Xmp raw-text hai par p band karta hai (Wave
      // 52; purana guard raw skip mein stack nahi
      // badalta tha, isliye desc>p>xmp ke baad p
      // </desc> rok deta tha aur foreign link/CDATA
      // shield asal maan kar PASS deta tha, jabki
      // kagaz par safed chhapta tha).
      if (tag.name === 'xmp' && !inForeign()) {
        applyImpliedCloses(stack, 'xmp', floorOf());
      }
      if (inForeign() && tag.selfClosing) {
        // SVG script/style self-closing khaali hai;
        // HTML wala self-closing raw-text hi rehta hai.
        if (!inert) {
          elements.push({
            ...tag, foreign: true, ns,
            content: tag.name === 'style' ? '' : undefined,
          });
        }
        continue;
      }
      let closeIndex;
      let content;
      let nested = [];
      let breakoutIndex = -1;
      if (tag.name === 'script') {
        closeIndex = scriptCloseIndex(html, i);
        content = html.slice(
          i, closeIndex === -1 ? html.length : closeIndex
        );
      } else if (tag.name === 'style' && inForeign()) {
        // SVG style ka descendant text, namespace
        // badlaav samet (Wave 47): integration ke
        // andar CDATA bogus hai, breakout style band
        // karta hai, entity decode hoti hai.
        const parsed = foreignStyleParse(html, i);
        content = parsed.content;
        closeIndex = parsed.closeIndex;
        breakoutIndex = parsed.breakoutIndex;
        nested = parsed.nested;
      } else {
        const close = new RegExp(
          `</${tag.name}(?=[\\t\\n\\f\\r />])`, 'i'
        ).exec(html.slice(i));
        closeIndex = close ? i + close.index : -1;
        content = html.slice(
          i, closeIndex === -1 ? html.length : closeIndex
        );
      }
      if (!inert) {
        elements.push({
          ...tag, foreign: inForeign(), ns,
          content: tag.name === 'style' ? content : undefined,
        });
        elements.push(...nested);
      }
      if (breakoutIndex !== -1) {
        // Breakout tag style/svg band karke HTML tatva
        // banta hai — use aam niyam se dobara padho
        // taaki uske baad ka CDATA bogus comment aur
        // link asal ho.
        popForeignEntries(stack, floorOf());
        i = breakoutIndex;
        continue;
      }
      if (closeIndex === -1) break;
      const closeTag = parseTagAt(html, closeIndex);
      if (!closeTag) break;
      i = closeTag.end;
      continue;
    }
    // Breakout tag foreign se bahar nikaalta hai;
    // <font color/face/size> bhi breakout hai.
    // Template ke andar bhi namespace stack banta hai
    // (tatva inert hai, par CDATA ka roop namespace
    // se tay hota hai).
    if (inForeign() && isBreakoutTag(tag)) {
      popForeignEntries(stack, floorOf());
    }
    if (!inert) {
      // svg/math tatva khud foreign hai aur mtext ke
      // andar mglyph/malignmark MathML hai (Wave 48):
      // unka apna color presentation attribute bhi
      // jaancha jaata hai — purana guard svg color=
      // "#fff" dekh hi nahi paata tha kyunki tatva
      // parent ke namespace se ginna jaata tha.
      const topEntry = stackTop(stack);
      const mglyph = !!topEntry?.mathText &&
        (tag.name === 'mglyph' || tag.name === 'malignmark');
      // Annotation-xml ke andar breakout tatva HTML
      // hai (Wave 50): embed nested document hai,
      // div ka color presentation attribute nahi hai.
      const breakoutHtml = !!topEntry?.foreign &&
        topEntry.elNs === 'math' &&
        topEntry.name === 'annotation-xml' &&
        isBreakoutTag(tag);
      const effectiveForeign = !breakoutHtml &&
        (inForeign() || mglyph ||
         tag.name === 'svg' || tag.name === 'math');
      // Cross-nested svg/math parent ka namespace
      // leta hai (Wave 49, pushStackEntry wala
      // niyam): svg>math SVG tatva hai, math>svg
      // MathML tatva hai; sirf MathML annotation-xml
      // ke andar svg apna SVG namespace laata hai.
      const inheritNs = topEntry?.foreign &&
        (tag.name === 'svg' || tag.name === 'math') &&
        !(topEntry.ns === 'math' &&
          topEntry.name === 'annotation-xml' &&
          tag.name === 'svg')
        ? topEntry.ns : null;
      const effectiveNs = breakoutHtml ? null : inheritNs ||
        ((tag.name === 'svg' || tag.name === 'math')
          ? tag.name
          : mglyph && !inForeign() ? 'math' : currentNs());
      // Frame sirf frameset ke andar nested document
      // hai (Wave 52); desc/plain jagah mein frame
      // token ignore hai, foreign frame aam tatva
      // hai. Seema ke paar wala frameset frame nahi
      // banata.
      let frameInFrameset = false;
      if (tag.name === 'frame' && !effectiveForeign) {
        for (let idx = stack.length - 1;
             idx >= floorOf(); idx--) {
          const e = stack[idx];
          if (e.integration || e.foreign) break;
          if (e.elNs === 'html' && e.name === 'frameset') {
            frameInFrameset = true;
            break;
          }
        }
      }
      elements.push({
        ...tag, foreign: effectiveForeign, ns: effectiveNs,
        frameInFrameset,
      });
    }
    if (tag.name === 'select' && !inForeign() && !inert) {
      // HTML select (self-closing bhi) select mode
      // kholta hai; foreign select aam tatva hai.
      selectDepth++;
    }
    pushStackEntry(stack, tag, {
      floor: floorOf(), inTemplate: inert,
    });
  }
  return elements;
}
function pageCss(page, base = root) {
  const { text: html, encoding: htmlEncoding, ambiguousMeta } =
    decodeHtmlBytes(readFileSync(new URL(page.file, base)));
  const externalStylesheets = [];
  const missingStylesheets = [];
  const state = newState(null);
  if (ambiguousMeta) {
    // Noscript/template/foreign meta kuch browser
    // maante hain, kuch nahi — encoding pakki nahi hai,
    // fail-closed (Wave 44).
    state.unresolvedImports.push(
      `meta charset guard jaanch nahi sakta: noscript/template/foreign ` +
      `meta se ${ambiguousMeta} ghoshna browseron mein alag-alag lagti hai`
    );
  }
  const pageUrl = new URL(page.file, base);
  // <base href> (Wave 46): pehla asal base uske baad
  // wale link/@import ka raasta badal deta hai —
  // purana guard hamesha page ke folder se padhta tha,
  // isliye sub/ wali safed sheet ke peeche root wali
  // kaali shield PASS de deti thi. Template/select/
  // foreign ke andar ka base tatva banta hi nahi
  // (tokenizer use deta hi nahi); doosra base ignore
  // hota hai; link se pehle wala base hi us link par
  // lagta hai.
  let seenBase = false;
  let effectiveBase = pageUrl;
  const resolveHref = (href, relativeBase) => {
    const hrefPath = href.split(/[?#]/)[0];
    if (!hrefPath) return null;
    let target;
    try {
      target = hrefPath.startsWith('/') &&
          relativeBase.protocol === 'file:'
        ? new URL(hrefPath.slice(1), base)
        : new URL(hrefPath, relativeBase);
    } catch {
      return null;
    }
    if (target.protocol === 'http:' ||
        target.protocol === 'https:') {
      return { external: target.href };
    }
    return { url: target };
  };

  // Ek CSS file/inline block parse karo; @import usi jagah
  // (order samet) resolve hota hai. targetState noscript
  // leak-only scan ke liye alag ho sakta hai (Wave 46).
  const loadCss = (css, ctxObj, cssUrl, stack, layer = null,
    cssEncoding = htmlEncoding, targetState = state) => {
    const prevOnImport = targetState.onImport;
    targetState.onImport = (prelude, importCtx, late, importLayer) => {
      const parsed = parseImport(prelude);
      if (!parsed) { targetState.unresolvedImports.push(prelude); return; }
      if (late) {
        targetState.unresolvedImports.push(`${prelude} (der se @import — browser ignore karega)`);
        return;
      }
      const { href, media, layer: importLayerSegments, supports } = parsed;
      // @import layer/supports (Wave 38/39): layered imported
      // override bina-layer base ko nahi harata; supports
      // shart pakki nahi hai. Layer kram import ki sharton
      // ke adheen hai — screen/dark import kagaz par kram
      // pakka nahi banata, print import banata hai. File
      // na mile/bahari ho tab bhi layer kram mein aata hai
      // (ullanghan alag se fail-closed hai).
      let ctx2 = combineCtx(importCtx, mediaCtx(media));
      if (supports) ctx2 = unsureCtx(ctx2);
      const layer2 = importLayerSegments !== undefined
        ? layerInfoFor(targetState, importLayer, importLayerSegments, ctx2)
        : importLayer;
      if (/^(https?:)?\/\//i.test(href) || /^data:/i.test(href)) {
        externalStylesheets.push(href);
        return;
      }
      const resolved = resolveHref(href, cssUrl);
      if (!resolved) { missingStylesheets.push(href); return; }
      if (resolved.external) {
        externalStylesheets.push(resolved.external);
        return;
      }
      const target = resolved.url;
      if (stack.includes(target.href)) {
        targetState.unresolvedImports.push(`${prelude} (@import cycle)`);
        return;
      }
      let imported;
      try {
        imported = decodeCssBytes(readFileSync(target), cssEncoding);
      } catch {
        missingStylesheets.push(href);
        return;
      }
      loadCss(imported.text, ctx2, target, [...stack, target.href],
        layer2, imported.encoding, targetState);
    };
    parseStylesheet(css, ctxObj, targetState, false, layer);
    targetState.onImport = prevOnImport;
  };

  // Ek style/link tatva diye gaye state mein load karo.
  const loadElementCss = (el, targetState) => {
    if (el.name === 'style') {
      // MathML style CSS nahi hai (Wave 46); SVG style
      // aur HTML/integration style asal hai.
      if (el.foreign && el.ns !== 'svg') return;
      const type = cssTrim(el.attrs.get('type') || '').toLowerCase();
      if (type && type !== 'text/css') return;
      // media attribute HTML hai, CSS nahi: escape
      // decode nahi hota (Wave 41); entity parseTagAt
      // mein decode ho chuki hai.
      loadCss(el.content || '',
        mediaCtx(el.attrs.get('media') || '', false),
        effectiveBase, [effectiveBase.href], null,
        htmlEncoding, targetState);
      return;
    }
    if (el.name !== 'link' || el.foreign) return;
    const relTokens = (el.attrs.get('rel') || '')
      .toLowerCase().split(/[\t\n\f\r ]+/).filter(Boolean);
    if (!relTokens.includes('stylesheet') ||
        relTokens.includes('alternate')) return;
    if (el.attrs.has('disabled')) return;
    const linkType = cssTrim(el.attrs.get('type') || '').toLowerCase();
    if (linkType && linkType !== 'text/css') return;
    const href = cssTrim(el.attrs.get('href') || '');
    if (!href) return;
    if (/^(https?:)?\/\//i.test(href) || /^data:/i.test(href)) {
      externalStylesheets.push(href);
      return;
    }
    const resolved = resolveHref(href, effectiveBase);
    if (!resolved) { missingStylesheets.push(href); return; }
    if (resolved.external) {
      externalStylesheets.push(resolved.external);
      return;
    }
    const cssUrl = resolved.url;
    let css;
    try {
      css = decodeCssBytes(readFileSync(cssUrl), htmlEncoding);
    } catch {
      missingStylesheets.push(href);
      return;
    }
    loadCss(css.text, mediaCtx(el.attrs.get('media') || '', false),
      cssUrl, [cssUrl.href], null, css.encoding, targetState);
  };

  // Noscript content leak-only scan (Wave 46):
  // scripting band ho to andar ka style/link lagta
  // hai, chalu ho to nahi — isliye andar ka bura rang
  // ullanghan hai par andar ka kaala bahar ke safed
  // ka shield kabhi nahi banta. Andar ka shield andar
  // ke leak ko dhak sakta hai (alag cascade state).
  const scanNoscript = (content) => {
    const nsState = newState(null);
    const walk = (fragment) => {
      for (const el of scanHtmlElements(fragment)) {
        if (el.name === 'style' || el.name === 'link') {
          loadElementCss(el, nsState);
        } else if (el.name === 'noscript' && !el.foreign &&
            el.content != null) {
          walk(el.content);
        } else if (el.name === 'base' && !el.foreign &&
            el.attrs.has('href')) {
          state.unresolvedImports.push(
            'noscript ke andar <base href> guard jaanch nahi sakta: scripting band ho to woh baad wale stylesheet ka raasta badal sakta hai'
          );
        } else if (el.name === 'template' && !el.foreign &&
            ['open', 'closed'].includes(
              (el.attrs.get('shadowrootmode') || '').toLowerCase())) {
          state.unresolvedImports.push(
            'noscript ke andar shadowrootmode template guard jaanch nahi sakta: shadow DOM ka rang kagaz par chhap sakta hai'
          );
        } else if (el.name === 'frame' && !el.foreign &&
            el.attrs.has('src') && el.frameInFrameset) {
          state.unresolvedImports.push(
            'noscript ke andar frameset frame nested document guard jaanch nahi sakta: scripting band ho to andar ka rang kagaz par chhap sakta hai'
          );
        }
      }
    };
    walk(content);
    for (const v of [
      ...nsState.unresolvedImports,
      ...findViolationsFromRules(nsState.rules, {}),
    ]) {
      state.unresolvedImports.push(
        `noscript (scripting band ho to): ${v}`
      );
    }
  };

  // <link> aur <style> document order mein, asal
  // element tokenizer se (Wave 45/46). Jo stylesheet
  // browser lagata hi nahi — comment/script string/
  // template/attribute/select ke andar wali, alternate
  // ya disabled link, text/css ke alawa type, foreign
  // <link>, MathML <style> — woh achha override bankar
  // buri declaration ko nahi dhak sakti.
  for (const el of scanHtmlElements(html)) {
    if (el.name === 'base' && !el.foreign && !seenBase &&
        el.attrs.has('href')) {
      seenBase = true;
      try {
        effectiveBase = new URL(el.attrs.get('href'), pageUrl);
      } catch {
        effectiveBase = pageUrl;
      }
      continue;
    }
    if (el.name === 'template' && !el.foreign &&
        ['open', 'closed'].includes(
          (el.attrs.get('shadowrootmode') || '').toLowerCase())) {
      // Declarative shadow DOM: andar ka style shadow
      // text par lag kar kagaz par chhapta hai, guard
      // shadow cascade naap nahi sakta — fail-closed.
      state.unresolvedImports.push(
        'shadowrootmode template guard jaanch nahi sakta: shadow DOM ka rang kagaz par chhap sakta hai'
      );
      continue;
    }
    if (el.name === 'noscript' && !el.foreign &&
        el.content != null) {
      scanNoscript(el.content);
      continue;
    }
    if ((el.name === 'iframe' &&
          (el.attrs.has('srcdoc') || el.attrs.has('src'))) ||
        (el.name === 'object' && el.attrs.has('data')) ||
        (el.name === 'embed' && el.attrs.has('src')) ||
        (el.name === 'frame' && el.attrs.has('src') &&
         el.frameInFrameset)) {
      // Nested document kagaz par chhapta hai, uske
      // rang guard dekh nahi sakta — fail-closed.
      if (!el.foreign) {
        state.unresolvedImports.push(
          `<${el.name}> nested document guard jaanch nahi sakta: andar ka rang kagaz par chhap sakta hai`
        );
      }
      continue;
    }
    loadElementCss(el, state);
  }

  const printText = [
    ...state.pageRules.map((b) => `@page { ${cssTrim(b.body)} }`),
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
  // Asal grammar (Wave 39): @import <url|string>
  //   [layer | layer(<layer-name>)] [supports(...)]
  //   <media-query-list>;
  // Kram yahi hai. Purana guard "layer b" ko naam wala
  // layer maanta tha — asal mein woh anonymous layer +
  // anjaan media type "b" hai, import kabhi lagta hi nahi,
  // aur uska kaala print override shield ban jaata tha.
  // layer() ke andar naam zaroori hai, layer aur ( ke
  // beech whitespace ho to function token banta hi nahi.
  const at = parseAtPrelude(prelude);
  if (!at || at.at !== 'import') return null;
  let rest = cssTrim(at.rest);
  let href = null;
  // url shabd escaped ho sakta hai (\75rl(...)); string ke
  // andar escaped quote string khatm nahi karta (Wave 40).
  const urlHead = parseIdentToken(rest, 0);
  if (urlHead && urlHead.value.toLowerCase() === 'url' &&
      rest[urlHead.end] === '(') {
    rest = `url${rest.slice(urlHead.end)}`;
  }
  const urlMatch = /^url\([ \t\n\f\r]*(?:"((?:\\.|[^"\\\n\r\f])*)"|'((?:\\.|[^'\\\n\r\f])*)'|([^)]*))\)/i.exec(rest);
  const strMatch = /^(?:"((?:\\.|[^"\\\n\r\f])*)"|'((?:\\.|[^'\\\n\r\f])*)')/.exec(rest);
  if (urlMatch) {
    // href ke escape asal file naam hain: url(w\.css),
    // url(\77.css) aur "w\2e css" sab w.css hain (Wave 40;
    // purana guard file na milne par missing deta tha,
    // asal imported safed rang jaancha hi nahi jaata tha).
    // Dhyaan: "w\2ecss" w.css nahi hai — \2ec ek hi
    // codepoint hai kyunki c hex ank hai.
    href = urlMatch[3] !== undefined
      ? decodeCssEscapes(cssTrim(urlMatch[3]))
      : decodeStringEscapes(urlMatch[1] ?? urlMatch[2] ?? '');
    rest = cssTrim(rest.slice(urlMatch[0].length));
  } else if (strMatch) {
    href = decodeStringEscapes(strMatch[1] ?? strMatch[2]);
    rest = cssTrim(rest.slice(strMatch[0].length));
  } else {
    return null;
  }
  // layer: undefined = layer nahi, null = anonymous,
  // segments = naam wala (a.b nested samet).
  let layer;
  let supports = false;
  const headIdent = parseIdentToken(rest, 0);
  if (headIdent && headIdent.value.toLowerCase() === 'layer') {
    if (rest[headIdent.end] === '(') {
      let i = skipWs(rest, headIdent.end + 1);
      const name = parseLayerNameAt(rest, i);
      if (!name) return null;
      i = skipWs(rest, name.end);
      if (rest[i] !== ')') return null;
      layer = name.segments;
      rest = cssTrim(rest.slice(i + 1));
    } else {
      layer = null;
      rest = cssTrim(rest.slice(headIdent.end));
    }
  }
  const supIdent = parseIdentToken(rest, 0);
  if (supIdent && supIdent.value.toLowerCase() === 'supports' &&
      rest[supIdent.end] === '(') {
    supports = true;
    let d = 0; let j = supIdent.end;
    for (; j < rest.length; j++) {
      if (rest[j] === '(') d++;
      else if (rest[j] === ')' && --d === 0) break;
    }
    if (j >= rest.length) return null;
    rest = cssTrim(rest.slice(j + 1));
  }
  // Media ki jagah layer()/supports() dobara aaye to woh
  // galat media query hai — mediaCtx use kabhi-na-lagne
  // wala maanta hai, shield nahi banta.
  return { href, media: rest, layer, supports };
}

// ---------- Inline style + presentation attribute ----------
// Inline rang print CSS se override nahi hote (!important
// wala print rule apvaad guard nahi maanta — fail-closed),
// isliye wahi mapdand. Quote ke teeno roop, entity, named/
// rgb/var rang, opacity — sab jaanche jaate hain.
function inlineStyleViolations(htmlRaw, rules = []) {
  // Script/style ke andar ka text HTML attribute nahi hai
  // (JS ka `text = await ...` presentation attribute nahi).
  // Null byte HTML mein U+FFFD banta hai (Wave 42:
  // display:none<null> chhupana nahi hai).
  // Asal element tokenizer se (Wave 45): attribute ke
  // andar ka style=, end-tag ka style, text ka style=
  // tatva nahi hai; quote ke andar '>' ke baad wala
  // asal style/fill bhi dikhta hai. Script/style/
  // template/noscript tatva ka apna style attribute
  // rang nahi chhaapta. Noscript ke andar ka inline/
  // presentation rang leak-only hai (Wave 46:
  // scripting band ho to woh chhapta hai; andar ka
  // kaala bahar ka shield kabhi nahi banta).
  const elements = [];
  const collect = (fragment) => {
    for (const el of scanHtmlElements(fragment)) {
      if (el.name === 'noscript' && !el.foreign &&
          el.content != null) {
        collect(el.content);
        continue;
      }
      if (['script', 'style', 'template', 'noscript']
          .includes(el.name)) continue;
      elements.push(el);
    }
  };
  collect(htmlRaw.replace(/\u0000/g, '\uFFFD'));
  const violations = [];
  const varDefs = [];
  for (const rule of rules) {
    if (rule.ctx === 'screen' || PRINT_INVISIBLE_SEL.test(rule.sel)) continue;
    for (const decl of rule.decls) {
      if (decl.prop.startsWith('--')) {
        varDefs.push({ name: decl.prop, ...candOf(rule, decl) });
      }
    }
  }
  // Inline element ki jagah anjaan hai: har sambhav var
  // value jaancho, pakki root/same-scope paribhasha na ho
  // to fallback bhi sambhav hai (Wave 38).
  const resolveVar = (name) => {
    const defs = varDefs.filter((d) => d.name === name);
    if (!defs.length) return null;
    const possible = defs.filter((d) =>
      !defs.some((g) => g !== d && g.sel === d.sel && g.sure && beats(g, d)));
    const guaranteed = defs.some((d) => d.sure &&
      [':root', 'html', 'body', '*', ':host'].includes(d.sel));
    return {
      // Galat-escape wali paribhasha (\#000) asal rang
      // nahi hai — anjaan shabd jod kar fail-closed rakho
      // taaki woh kaala shield na bane (Wave 41).
      values: [...new Set(possible.map((d) =>
        d.decl.invalidEscape ? `${d.decl.value} guard-invalid-escape` : d.decl.value))],
      maybeUndefined: !guaranteed,
    };
  };
  const styleAttrs = elements
    .filter((el) => el.attrs.has('style'))
    .map((el) => el.attrs.get('style'));
  for (const styleText of styleAttrs) {
    const state = { order: 0 };
    const decls = splitTopLevel(stripComments(styleText), ';')
      .map((chunk) => parseDeclaration(cssTrim(chunk), state))
      .filter(Boolean);
    const display = winnerOf(decls.filter((d) => d.prop === 'display').map((decl) => ({ decl })));
    if (display && !display.decl.invalidEscape &&
        cssTrim(display.decl.value).toLowerCase() === 'none') continue;
    const visibility = winnerOf(decls.filter((d) => d.prop === 'visibility').map((decl) => ({ decl })));
    if (visibility && !visibility.decl.invalidEscape &&
        /^(hidden|collapse)$/.test(cssTrim(visibility.decl.value).toLowerCase())) continue;
    // Family winner (ek hi style attribute ke andar cascade).
    const families = new Map();
    for (const decl of decls) {
      for (const family of familiesOf(decl.prop)) {
        if (!families.has(family)) families.set(family, []);
        families.get(family).push({ decl, ctx: 'leak', sure: true, layer: null, sel: 'inline' });
      }
    }
    for (const [family, cands] of families) {
      violations.push(
        ...checkColorWinner('inline', family, winnerOf(cands), rules, resolveVar)
      );
    }
    const opacityDecl = winnerOf(decls.filter((d) => d.prop === 'opacity').map((decl) => ({ decl })));
    if (opacityDecl) {
      const v = cssTrim(opacityDecl.decl.value);
      const opacity = v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v);
      if (opacityDecl.decl.invalidEscape || Number.isNaN(opacity)) {
        violations.push(`inline opacity:${v} (guard naap nahi sakta)`);
      } else if (opacity < 0.66) {
        violations.push(`inline opacity:${v} (print mein faded)`);
      }
    }
    const clip = decls.find((d) =>
      (d.prop === 'background-clip' || d.prop === '-webkit-background-clip') &&
      d.value.toLowerCase().split(/[^a-z-]+/).includes('text'));
    if (clip) violations.push('inline background-clip:text (gradient text print mein gayab ho sakta hai)');
    // filter invert/blend inline bhi kagaz par rang ulta
    // kar sakta hai (Wave 41).
    for (const d of decls) {
      const v = d.value.toLowerCase();
      if (d.prop === 'filter' || d.prop === 'backdrop-filter') {
        const badFn = [...v.matchAll(/([a-z-]+)\(([^()]*)\)/g)].some((m) => {
          const arg = parseFloat(m[2]);
          const ratio = cssTrim(m[2]).endsWith('%') ? arg / 100 : arg;
          return (m[1] === 'invert' && ratio !== 0) ||
            (m[1] === 'brightness' && ratio !== 1) ||
            (m[1] === 'contrast' && ratio !== 1) ||
            (m[1] === 'blur' && arg !== 0);
        });
        if (badFn || /\b(var|url)\s*\(/.test(v)) {
          violations.push(`inline ${d.prop}:${d.value} (print mein rang ulta/faded ho sakta hai)`);
        }
      }
      if ((d.prop === 'mix-blend-mode' || d.prop === 'background-blend-mode') &&
          v.split(/[, \t\n\f\r]+/).filter(Boolean).some((t) => t !== 'normal')) {
        violations.push(`inline ${d.prop}:${d.value} (print mein rang ulta/faded ho sakta hai)`);
      }
    }
  }
  // (dedupe neeche return par hai)
  // Presentation attribute: fill/stroke (SVG), bgcolor,
  // text — sirf asal tatva par, pehla duplicate jeet-ta
  // hai. SVG <text> ka fill text rang hai. Wave 46:
  // <font color>, <body link/vlink/alink> aur SVG
  // color/stop-color/flood-color/lighting-color bhi
  // kagaz par rang laate hain (fill="currentColor" ke
  // peeche color="#fff" chhupa tha).
  for (const el of elements) {
    for (const attrName of [
      'fill', 'stroke', 'bgcolor', 'text', 'color',
      'link', 'vlink', 'alink',
      'stop-color', 'flood-color', 'lighting-color',
    ]) {
      if (attrName === 'color' && el.name !== 'font' &&
          !el.foreign) continue;
      if (['link', 'vlink', 'alink'].includes(attrName) &&
          el.name !== 'body') continue;
      if (attrName.endsWith('-color') && !el.foreign) continue;
      if (!el.attrs.has(attrName)) continue;
      // Presentation attribute CSS value ki tarah padha
      // jaata hai — escaped rang (fill="wh\69te") bhi
      // safed hai (Wave 40). Entity parseTagAt mein
      // decode ho chuki hai.
      const rawValue = cssTrim(el.attrs.get(attrName));
      const value = decodeValueEscapes(rawValue);
      if (!value || value.includes('${')) continue;
      if (/^(none|currentcolor|inherit|transparent)$/i.test(value)) {
        continue;
      }
      const family = attrName === 'bgcolor' ? 'bg-color'
        : attrName === 'stop-color' ? 'stop'
        : attrName === 'flood-color' ? 'flood'
        : attrName === 'lighting-color' ? 'lighting'
        : ['text', 'color', 'link', 'vlink', 'alink']
            .includes(attrName) ||
            (attrName === 'fill' &&
             (el.name === 'text' || el.name === 'tspan'))
          ? 'text' : attrName;
      violations.push(...checkColorWinner(
        `${attrName}=`, family,
        { decl: {
            prop: attrName, value, important: false, order: 0,
            invalidEscape: hasInvalidEscape(rawValue),
          }, ctx: 'leak', sure: true, layer: null,
          sel: `${attrName}=` },
        rules, resolveVar
      ));
    }
  }
  return [...new Set(violations)];
}

export {
  BASE_CTX, PRINT_CTX, PAGES, OVERRIDE_BY_FILE, read,
  contrastVsWhite, discoverHtmlFiles, parseStylesheet,
  newState, findViolations, findViolationsInCss,
  findViolationsFromRules, inlineStyleViolations,
  colorSchemeViolations, pageCss, isSureHidden,
};
