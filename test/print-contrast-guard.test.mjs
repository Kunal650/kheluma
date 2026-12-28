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
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

// hidden: print mein chhupe hisse ke selector -> chhupane wala
// container. Test jaanchta hai ki container sach mein print
// mein display:none hai (ya HTML mein no-print class hai),
// taaki allowlist jhoothi na ban jaye.
const PAGES = [
  { file: 'index.html', cssFile: 'styles.css', hidden: {} },
  { file: 'verify.html', cssFile: 'styles.css', hidden: {} },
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

function pageCss(page) {
  const html = read(page.file);
  const css = page.cssFile
    ? read(page.cssFile)
    : [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  return { html, ...splitCss(css) };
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

test('repo ki har HTML page guard ke andar hai (nayi page bina guard nahi)', () => {
  const onDisk = readdirSync(root).filter((f) => f.endsWith('.html')).sort();
  assert.deepEqual(PAGES.map((p) => p.file).sort(), onDisk);
});

for (const page of PAGES) {
  const { html, screen, print, pageRules } = pageCss(page);

  test(`${page.file}: print-effective contrast mapdand paar (text 7:1, lakeer 4.5:1, bg safed)`, () => {
    assert.ok(print.length > 0, '@media print block hai');
    assert.deepEqual(findViolations(screen, print, page.hidden), []);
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

  if (page.ticks) {
    test(`${page.file}: tick-box pen ke layak (16pt pinned)`, () => {
      const m = print.match(/\.tick\s*\{[^}]*font-size:\s*([\d.]+)pt/);
      assert.ok(m && Number(m[1]) >= 15, `tick font-size ${m?.[1]}pt >= 15pt`);
      assert.ok((html.match(/☐/g) || []).length >= 10, 'tick-box maujood hain');
    });
  }

  if (page.checkbox) {
    test(`${page.file}: checkbox print mein kaali border, pen ke layak size`, () => {
      const esc = page.checkbox.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
  const { print } = pageCss(PAGES[0]);
  assert.match(print, /\.skip-link, #touch, #loading-skeleton, #share-qr-overlay\s*\{[^}]*display:\s*none/);
  assert.doesNotMatch(print, /#share-qr\s*\{[^}]*display:\s*none/, 'QR print se chhupa nahi');
  assert.match(print, /header, main, footer\s*\{[^}]*max-width:\s*none/, 'column page chaudaai par');
});

test('sach board: guard doc UNTESTED + users 0 + revenue ₹0 kehta hai', () => {
  const doc = read('docs/PRINT-CONTRAST-GUARD-WAVE35.md');
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /users 0/);
  assert.match(doc, /revenue ₹0/);
  assert.doesNotMatch(doc, /users [1-9]/i);
});
