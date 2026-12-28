// Wave 35 Task 238: print contrast guard — SAB HTML pages.
//
// Wave 34 (Task 233) ne checklist/score-sheet ka B&W print fix
// kiya tha, par baaki pages (poster, pilot-invite, pilot-backup,
// pilot-pack, pilot-time-tracker, print-qr, sample-pack,
// scorecard-tally, index, verify) jaanche nahi gaye the. Asal
// dikkat mili: print mein screen ke rang tab tak chalte hain jab
// tak print block unhe override na kare — kai pages par halki
// lakeerein (1.5-3.4:1), hari heading (6.5:1), safed-on-rang
// text (background graphics band ho to safed-on-safed gayab:
// poster step number, sample-pack .free badge aur gehra pre,
// backup primary button) aur teen pages par print CSS hi nahi
// tha (pilot-backup, sample-pack, styles.css wala index/verify).
//
// Ye guard asal print-effective rang naapta hai: screen rule ka
// har rang ya to khud mapdand paar kare, ya print block mein
// usi selector ka compliant override ho, ya woh hissa print
// mein chhupa ho (no-print). Mapdand Wave 34 wala hi hai:
// text >= 7:1, border/lakeer >= 4.5:1, background sirf safed
// (ek apvaad: .bar-fill kaala + print-color-adjust exact,
// kyunki ginti/status shabd mein bhi likhi hai).
//
// Ye SIM hai, asal print nahi: toner, kagaz, printer-PC ki
// Hindi font aur ek-page fit kagaz par hi sach honge — asal
// print abhi UNTESTED hai, note
// docs/PRINT-CONTRAST-GUARD-WAVE35.md mein hai. Users 0,
// revenue ₹0. Guard PASS hone se print PASS nahi hota.
//
// Wave 36 Task 243: pehle PAGES list haath se likhi thi — naya
// root page list-mismatch se fail hota tha (haath se list
// badalni padti thi) aur subfolder wala page guard ko dikhta
// hi nahi tha. Ab pages auto-discover hote hain (recursive,
// node_modules/.git chhod kar): nayi .html kahin bhi jude, woh
// apne aap inhi tests mein aa jaati hai — bina print CSS ke
// woh print/@page/contrast test mein seedha fail hogi, list
// chhune ki zaroorat nahi. PAGE_OVERRIDES sirf per-page
// khaas jaankari hai (hidden allowlist, tick/checkbox
// selector); override na ho to default {} ke saath page phir
// bhi guard mein hai. Linked local stylesheet bhi apne aap
// padhi jaati hai (index/verify ka styles.css ab cssFile
// haath se nahi, <link> se milta hai); bahari (http) CSS ya
// @import guard jaanch nahi sakta, isliye fail-closed hai.
// Note docs/PRINT-GUARD-NEW-PAGE-WAVE36.md mein hai.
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
  { file: 'pilot-time-tracker.html', hidden: {} },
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
// Har discovered page guard mein hai; override ho to woh
// jaankari judti hai, na ho to default (hidden {}) — page
// phir bhi contrast/@page/overflow tests se guzregi.
const PAGES = discoverHtmlFiles().map((file) => ({
  hidden: {},
  ...OVERRIDE_BY_FILE.get(file),
  file,
}));

function contrastVsWhite(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (lum + 0.05);
}
const isWhite = (hex) => /^#fff(fff)?$/i.test(hex);

// @media print block brace-match se nikalo; screen CSS se saare
// @media/@page/@keyframes block hatao (max-width wale screen
// niyam A4 print chaudaai par nahi lagte — ye sim ki seema hai,
// doc mein likhi hai).
function splitCss(cssRaw) {
  const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [];
  let screen = '';
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf('@', i);
    if (at === -1) { screen += css.slice(i); break; }
    const brace = css.indexOf('{', at);
    const semi = css.indexOf(';', at);
    if (brace === -1 || (semi !== -1 && semi < brace)) {
      screen += css.slice(i, semi === -1 ? css.length : semi + 1);
      i = semi === -1 ? css.length : semi + 1;
      continue;
    }
    let depth = 0;
    let j = brace;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) break;
    }
    screen += css.slice(i, at);
    blocks.push({ head: css.slice(at, brace).trim(), body: css.slice(brace + 1, j) });
    i = j + 1;
  }
  const print = blocks
    .filter((b) => /^@media\s+print\b/.test(b.head))
    .map((b) => b.body)
    .join('\n');
  const pageRules = blocks.filter((b) => b.head.startsWith('@page'));
  return { screen, print, pageRules, blocks };
}

const normSel = (s) => s.trim().replace(/\s+/g, ' ');
function parseRules(css) {
  const rules = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = [];
    for (const d of m[2].split(';')) {
      const c = d.indexOf(':');
      if (c === -1) continue;
      decls.push({ prop: d.slice(0, c).trim(), value: d.slice(c + 1).trim() });
    }
    for (const sel of m[1].split(',')) {
      if (sel.trim()) rules.push({ sel: normSel(sel), decls });
    }
  }
  return rules;
}

// Print override kis property-family ko dhakta hai.
function overrideCovers(screenProp, printProp) {
  if (screenProp === printProp) return true;
  if (screenProp.startsWith('background') && printProp.startsWith('background')) return true;
  if (screenProp.startsWith('border')) {
    if (printProp === 'border' || printProp === 'border-color') return true;
    const side = screenProp.match(/^border-(top|right|bottom|left)/)?.[1];
    if (side && (printProp === `border-${side}` || printProp === `border-${side}-color`)) return true;
  }
  if (screenProp.startsWith('outline') && printProp.startsWith('outline')) return true;
  return false;
}

// Ek page ke print-effective rangon ki ullanghan-soochi.
function findViolations(screenCss, printCss, hidden = {}) {
  const vars = {};
  for (const m of screenCss.matchAll(/(--[a-z-]+)\s*:\s*(#[0-9a-fA-F]{3,6})/g)) {
    vars[m[1]] = m[2].toLowerCase();
  }
  const hexesOf = (value) => {
    const out = [...value.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((m) => m[0].toLowerCase());
    for (const m of value.matchAll(/var\((--[a-z-]+)\)/g)) {
      if (vars[m[1]]) out.push(vars[m[1]]);
    }
    return out;
  };
  const printRules = parseRules(printCss);
  const printBySel = new Map();
  for (const r of printRules) {
    if (!printBySel.has(r.sel)) printBySel.set(r.sel, []);
    printBySel.get(r.sel).push(...r.decls);
  }
  const printHidden = (sel) =>
    (printBySel.get(sel) || []).some(
      (d) => d.prop === 'display' && /^none\b/.test(d.value)
    );
  // Override compliant hai? (rang mapdand paar kare, ya
  // border/background hata diya gaya ho: none/0/transparent)
  const compliant = (prop, value) => {
    if (/^(none|0|transparent)\b/.test(value)) return true;
    const hexes = hexesOf(value);
    if (!hexes.length) return false;
    if (prop === 'color') return hexes.every((h) => contrastVsWhite(h) >= 7);
    if (prop.startsWith('background')) return hexes.every(isWhite);
    return hexes.every((h) => isWhite(h) || contrastVsWhite(h) >= 4.5);
  };
  const hasOverride = (sel, prop) =>
    (printBySel.get(sel) || []).some(
      (d) => overrideCovers(prop, d.prop) && compliant(d.prop, d.value)
    );
  // .bar-fill apvaad: kaala fill + print-color-adjust exact.
  const barFillOk = (sel) => {
    const decls = printBySel.get(sel) || [];
    return (
      decls.some((d) => d.prop.startsWith('background') && hexesOf(d.value).some((h) => contrastVsWhite(h) >= 7)) &&
      decls.some((d) => d.prop === 'print-color-adjust' && d.value === 'exact')
    );
  };

  const violations = [];
  for (const rule of parseRules(screenCss)) {
    // Focus/hover screen-interaction hai, kagaz par nahi hota.
    if (/:focus|:hover/.test(rule.sel)) continue;
    if (hidden[rule.sel] || printHidden(rule.sel)) continue;
    for (const { prop, value } of rule.decls) {
      if (prop.startsWith('--')) continue;
      const hexes = hexesOf(value);
      if (!hexes.length) continue;
      if (prop === 'color') {
        if (hexes.every((h) => contrastVsWhite(h) >= 7)) continue;
        if (!hasOverride(rule.sel, prop)) {
          violations.push(`${rule.sel} color:${value} (${hexes.map((h) => contrastVsWhite(h).toFixed(2)).join(',')}:1 < 7)`);
        }
      } else if (prop.startsWith('background')) {
        if (hexes.every(isWhite)) continue;
        if (rule.sel.includes('.bar-fill') && barFillOk(rule.sel)) continue;
        if (!hasOverride(rule.sel, prop)) {
          violations.push(`${rule.sel} ${prop}:${value} (background safed nahi, print override nahi)`);
        }
      } else if (/^(border|outline|accent-color|text-decoration)/.test(prop)) {
        if (hexes.every((h) => isWhite(h) || contrastVsWhite(h) >= 4.5)) continue;
        if (!hasOverride(rule.sel, prop)) {
          violations.push(`${rule.sel} ${prop}:${value} (${hexes.map((h) => contrastVsWhite(h).toFixed(2)).join(',')}:1 < 4.5)`);
        }
      }
    }
  }
  // Print block ke apne rang: halka rang ya safed text nahi.
  for (const rule of printRules) {
    for (const { prop, value } of rule.decls) {
      for (const hex of hexesOf(value)) {
        if (prop === 'color') {
          if (contrastVsWhite(hex) < 7) {
            violations.push(`print ${rule.sel} color:${value} (${contrastVsWhite(hex).toFixed(2)}:1 < 7)`);
          }
        } else if (!isWhite(hex) && contrastVsWhite(hex) < 4.5) {
          violations.push(`print ${rule.sel} ${prop}:${value} (${contrastVsWhite(hex).toFixed(2)}:1 < 4.5)`);
        }
      }
    }
  }
  return violations;
}

// Ek page ki saari CSS apne aap: inline <style> + linked
// local stylesheet (<link rel="stylesheet">), media="print"
// wali print-only aur media="screen" wali kagaz par nahi
// lagti. Bahari CSS (http/https//) aur @import guard jaanch
// nahi sakta — woh soochi mein wapas aate hain aur test
// fail-closed karta hai, chupchaap pass nahi.
function pageCss(page, base = root) {
  const html = read(page.file, base);
  const parts = [];
  const externalStylesheets = [];
  const missingStylesheets = [];
  const seenCss = new Set();
  const addCss = (css, media) => {
    const m = (media || '').toLowerCase();
    const printOnly = /\bprint\b/.test(m) && !/\b(screen|all)\b/.test(m);
    const screenOnly = /\bscreen\b/.test(m) && !/\b(print|all)\b/.test(m);
    if (screenOnly) return;
    parts.push(printOnly ? `@media print {\n${css}\n}` : css);
  };
  const attr = (tag, name) =>
    tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ??
    tag.match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i'))?.[1] ??
    '';
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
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
      : new URL(hrefPath, new URL(page.file, base));
    if (seenCss.has(cssUrl.href)) continue;
    seenCss.add(cssUrl.href);
    try {
      addCss(readFileSync(cssUrl, 'utf8'), attr(m[0], 'media'));
    } catch {
      missingStylesheets.push(href);
    }
  }
  for (const m of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)) {
    addCss(m[2], attr(m[1], 'media'));
  }
  const css = parts.join('\n');
  const unresolvedImports = [...css.matchAll(/@import\s+[^;]+;/gi)].map((m) => m[0].trim());
  return {
    html,
    externalStylesheets,
    missingStylesheets,
    unresolvedImports,
    ...splitCss(css),
  };
}

// Inline style="..." ke rang print CSS se override nahi hote
// (!important chhod kar), isliye nayi page wahan se bhi halka
// rang kagaz par nahi bhej sakti — wahi mapdand lagta hai.
function inlineStyleViolations(html) {
  const violations = [];
  for (const m of html.matchAll(/\bstyle\s*=\s*"([^"]*)"/gi)) {
    for (const decl of m[1].split(';')) {
      const c = decl.indexOf(':');
      if (c === -1) continue;
      const prop = decl.slice(0, c).trim().toLowerCase();
      const value = decl.slice(c + 1).trim();
      for (const hex of value.match(/#[0-9a-fA-F]{3,6}\b/g) || []) {
        if (prop === 'color' && contrastVsWhite(hex) < 7) {
          violations.push(`inline color:${value} (${contrastVsWhite(hex).toFixed(2)}:1 < 7)`);
        } else if (prop.startsWith('background') && !isWhite(hex)) {
          violations.push(`inline ${prop}:${value} (background safed nahi)`);
        } else if (
          /^(border|outline|accent-color|text-decoration)/.test(prop) &&
          !isWhite(hex) && contrastVsWhite(hex) < 4.5
        ) {
          violations.push(`inline ${prop}:${value} (${contrastVsWhite(hex).toFixed(2)}:1 < 4.5)`);
        }
      }
    }
  }
  return violations;
}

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
  assert.equal(bad.length, 3, bad.join(' | '));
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

test('auto-discovery: repo ki har HTML page (subfolder samet) guard ke andar hai', () => {
  const onDisk = discoverHtmlFiles();
  assert.deepEqual(PAGES.map((p) => p.file), onDisk);
  assert.ok(onDisk.length >= 13, `kam se kam 13 pages, mile ${onDisk.length}`);
  // Override kisi aisi page ka na ho jo disk par hai hi nahi
  // (purana override chupchaap pada na rahe).
  for (const file of OVERRIDE_BY_FILE.keys()) {
    assert.ok(onDisk.includes(file), `override wali page disk par hai: ${file}`);
  }
});

test('auto-discovery: nayi page bina print CSS ke apne aap fail hoti hai (synthetic)', () => {
  // Asthaayi nakli repo: root + subfolder mein nayi pages,
  // node_modules mein ek — discovery pehle dono ko pakde,
  // teesri ko chhode; bina print CSS wali page ke wahi
  // mapdand fail hon jo asal pages par lagte hain.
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
      const page = { hidden: {}, file }; // override nahi — default
      const { print, screen, pageRules } = pageCss(page, base);
      assert.equal(print.length, 0, `${file}: print block nahi hai`);
      assert.equal(pageRules.length, 0, `${file}: @page nahi hai`);
      assert.ok(
        findViolations(screen, print, page.hidden).length >= 2,
        `${file}: bina override rang ullanghan pakde gaye`
      );
    }
    // Wahi page sahi print CSS ke saath saaf nikalti hai —
    // auto-discovery achhi nayi page ko rokta nahi hai.
    writeFileSync(
      `${dir}/nayi-page.html`,
      '<!doctype html><html><head><style>' +
        'body { color: #8aa892; background: #2e9e5b; }' +
        '@page { size: A4; margin: 12mm; }' +
        '@media print { body { color: #000; background: #fff; } }' +
        '</style></head><body>nayi page, print CSS ke saath</body></html>'
    );
    const good = pageCss({ hidden: {}, file: 'nayi-page.html' }, base);
    assert.ok(good.print.length > 0, 'print block mila');
    assert.ok(good.pageRules.some((b) => /size:\s*A4/.test(b.body)), '@page A4 mila');
    assert.deepEqual(findViolations(good.screen, good.print, {}), []);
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
    assert.match(linked.print, /color:\s*#000/, 'linked print CSS padhi gayi');
    assert.deepEqual(linked.externalStylesheets, ['https://example.invalid/x.css']);
    assert.deepEqual(linked.missingStylesheets, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const page of PAGES) {
  const {
    html, screen, print, pageRules,
    externalStylesheets, missingStylesheets, unresolvedImports,
  } = pageCss(page);

  test(`${page.file}: print-effective contrast mapdand paar (text 7:1, lakeer 4.5:1, bg safed)`, () => {
    assert.ok(print.length > 0, '@media print block hai');
    assert.deepEqual(
      externalStylesheets, [],
      'bahari stylesheet guard jaanch nahi sakta — local CSS rakho'
    );
    assert.deepEqual(missingStylesheets, [], 'linked stylesheet disk par hai');
    assert.deepEqual(unresolvedImports, [], '@import guard jaanch nahi sakta');
    assert.deepEqual(findViolations(screen, print, page.hidden), []);
    assert.deepEqual(inlineStyleViolations(html), []);
  });

  test(`${page.file}: hidden allowlist sach hai (container print mein chhupa hai)`, () => {
    for (const [sel, container] of Object.entries(page.hidden)) {
      if (container === '.no-print') {
        assert.match(html, /class="[^"]*no-print/, `${sel} ka container no-print hai`);
        assert.match(print, /\.no-print\s*\{[^}]*display:\s*none/, '.no-print print mein chhupa');
      } else {
        const esc = container.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.match(
          print,
          new RegExp(`${esc}[^{]*\\{[^}]*display:\\s*none`),
          `${sel} ka container ${container} print mein chhupa`
        );
      }
    }
  });

  test(`${page.file}: @page hai, print chaudaai page se bahar nahi (overflow guard)`, () => {
    const inPrint = /@page\s*\{[^}]*size:\s*A4/.test(print);
    const outside = pageRules.some((b) => /size:\s*A4/.test(b.body));
    assert.ok(inPrint || outside, '@page A4 pinned');
    for (const m of print.matchAll(/(?:^|[;{]\s*)width:\s*([\d.]+)mm/g)) {
      assert.ok(Number(m[1]) <= 190, `print width ${m[1]}mm A4 ke andar`);
    }
    // Table wali page: khana lapet-ta hai ya fixed layout hai,
    // taaki lamba shabd/blank page se bahar na nikle.
    if (html.includes('<table')) {
      assert.match(
        print,
        /overflow-wrap:\s*break-word|table-layout:\s*fixed/,
        'table overflow guard print mein hai'
      );
    }
    if (html.includes('<pre')) {
      assert.match(print, /pre\s*\{[^}]*white-space:\s*pre-wrap/, 'pre print mein lapet-ta hai');
    }
  });

  // Tick/checkbox jaanch bhi auto: nayi page mein ☐ ke khane
  // ya checkbox hon to override ke bina bhi ye test lagta hai
  // (checkbox ka default selector aam input wala hai).
  const hasTicks = page.ticks ?? ((html.match(/☐/g) || []).length >= 10);
  if (hasTicks) {
    test(`${page.file}: tick-box pen ke layak (16pt pinned)`, () => {
      const m = print.match(/\.tick\s*\{[^}]*font-size:\s*([\d.]+)pt/);
      assert.ok(m && Number(m[1]) >= 15, `tick font-size ${m?.[1]}pt >= 15pt`);
      assert.ok((html.match(/☐/g) || []).length >= 10, 'tick-box maujood hain');
    });
  }

  const checkboxSel =
    page.checkbox ?? (html.includes('type="checkbox"') ? 'input[type="checkbox"]' : null);
  if (checkboxSel) {
    test(`${page.file}: checkbox print mein kaali border, pen ke layak size`, () => {
      const esc = checkboxSel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = print.match(new RegExp(`${esc}\\s*\\{([^}]*)\\}`));
      assert.ok(m, 'print checkbox rule hai');
      assert.match(m[1], /border:[^;]*#000/, 'checkbox border kaali');
      assert.match(m[1], /background:\s*#fff/, 'checkbox background safed');
      // Size: print rule mein mm, ya screen em x print body pt.
      const mm = m[1].match(/width:\s*([\d.]+)mm/);
      if (mm) {
        assert.ok(Number(mm[1]) >= 4, `checkbox ${mm[1]}mm >= 4mm`);
      } else {
        const em = screen.match(new RegExp(`${esc}\\s*\\{[^}]*width:\\s*([\\d.]+)em`));
        const bodyPt = print.match(/body\s*\{[^}]*font-size:\s*([\d.]+)pt/);
        assert.ok(em && bodyPt, 'checkbox em size + print body pt pinned');
        const sizeMm = Number(em[1]) * Number(bodyPt[1]) * (25.4 / 72);
        assert.ok(sizeMm >= 4, `checkbox andaza ${sizeMm.toFixed(2)}mm >= 4mm`);
      }
    });
  }
}

test('index/verify (styles.css): app print mein touch/skip/overlay chhupe, QR chhapta hai', () => {
  const { print } = pageCss(PAGES.find((p) => p.file === 'index.html'));
  assert.match(print, /\.skip-link, #touch, #loading-skeleton, #share-qr-overlay\s*\{[^}]*display:\s*none/);
  assert.doesNotMatch(print, /#share-qr\s*\{[^}]*display:\s*none/, 'QR print se chhupa nahi');
  assert.match(print, /header, main, footer\s*\{[^}]*max-width:\s*none/, 'column page chaudaai par');
});

test('sach board: guard doc UNTESTED + users 0 + revenue ₹0 kehta hai', () => {
  for (const path of [
    'docs/PRINT-CONTRAST-GUARD-WAVE35.md',
    'docs/PRINT-GUARD-NEW-PAGE-WAVE36.md',
  ]) {
    const doc = read(path);
    assert.match(doc, /UNTESTED/, path);
    assert.match(doc, /users 0/, path);
    assert.match(doc, /revenue ₹0/, path);
    assert.doesNotMatch(doc, /users [1-9]/i, path);
  }
});
