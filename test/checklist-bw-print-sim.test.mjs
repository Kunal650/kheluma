// Task 233: checklist B&W print sim — pilot-phone-checklist.html,
// pilot-day-checklist.html aur pilot-score-sheet.html ke print CSS
// ki jaanch bina printer ke: (1) B&W mein rang par nirbhar jaankari
// na khoye — print ke har rang ka safed par contrast naapa jata
// hai aur screen ke halke rangon ke print override pin hote hain,
// (2) tick-box size pen ke layak, (3) overflow/clip guard,
// (4) Hindi font fallback stack, (5) page break vyavhaar.
// Ye SIM hai, asal print nahi: toner, kagaz, printer-PC ki asal
// Hindi font aur ek-page fit kagaz par hi sach honge — asal print
// abhi UNTESTED hai, note docs/CHECKLIST-BW-PRINT-SIM-HINDI.md
// mein hai. Sim PASS hone se print PASS nahi hota.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const PAGES = [
  { file: 'pilot-phone-checklist.html', ticks: 10, marginMm: 8, table: true },
  { file: 'pilot-day-checklist.html', ticks: 29, marginMm: 9, table: false },
  { file: 'pilot-score-sheet.html', ticks: 45, marginMm: 9, table: true },
].map((p) => {
  const html = read(p.file);
  const printCss = html.slice(html.indexOf('@media print'), html.indexOf('</style>'));
  // CSS comments hata kar naapo, taaki comment ke shabd rang/size
  // ke roop mein na gin liye jayein.
  const printRules = printCss.replace(/\/\*[\s\S]*?\*\//g, '');
  return { ...p, html, printCss, printRules };
});

// WCAG relative luminance se safed kagaz par contrast — B&W
// printer rang ko grey banata hai, isliye halka rang = halka
// grey = kam contrast = gayab hone ka risk. Sim ka mapdand:
// text >= 7:1, border/lakeer >= 4.5:1, background sirf safed
// (background graphics band ho to bhi kuch na khoye).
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

test('sim ka mapdand sach mein halke rang pakadta hai (purane rang fail hote)', () => {
  // Fix se pehle day/score mein yahi rang print mein ja rahe the.
  assert.ok(contrastVsWhite('#cfd8cf') < 2, 'halki box/table border ~1.5:1');
  assert.ok(contrastVsWhite('#d8b25c') < 2.5, 'sunehri safe border ~2:1');
  assert.ok(contrastVsWhite('#8aa892') < 3, 'blank/line lakeer ~2.6:1');
  assert.ok(contrastVsWhite('#2e9e5b') < 4.5, 'hari sheet border ~3.4:1');
  // Fix ke rang mapdand paar karte hain.
  assert.ok(contrastVsWhite('#555') >= 4.5, 'grey border 4.5:1 se upar');
  assert.ok(contrastVsWhite('#222') >= 7, 'gehra grey text 7:1 se upar');
  assert.ok(contrastVsWhite('#000') >= 7, 'kala text 7:1 se upar');
});

for (const page of PAGES) {
  test(`${page.file}: print ke saare rang B&W-safe hain (contrast naap)`, () => {
    // Print rules mein jo bhi rang likha hai, woh ya to safed
    // background hai ya gehra kala/grey — halka rang ek bhi nahi.
    const hexes = [...page.printRules.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((m) =>
      m[0].toLowerCase()
    );
    assert.ok(hexes.length >= 5, `print rang mile (${hexes.length})`);
    for (const hex of hexes) {
      if (hex === '#fff' || hex === '#ffffff') continue;
      assert.ok(
        contrastVsWhite(hex) >= 4.5,
        `print rang ${hex} B&W mein halka padega (${contrastVsWhite(hex).toFixed(2)}:1)`
      );
    }
    // Background sirf safed: background graphics on/off se farq nahi.
    for (const m of page.printRules.matchAll(/background:\s*(#[0-9a-fA-F]+)/g)) {
      assert.match(m[1], /^#fff(fff)?$/i, `print background safed hi: ${m[1]}`);
    }
    // Screen ke halke/ran gin rang print block mein kahin nahi.
    for (const light of ['#cfd8cf', '#d8b25c', '#8aa892', '#2e9e5b', '#1c6b3c', '#f4f8f4', '#fdf8ec', '#eef3ee']) {
      assert.ok(!page.printRules.toLowerCase().includes(light), `halka rang ${light} print mein nahi`);
    }
  });

  test(`${page.file}: rang par nirbhar jaankari nahi — pehchan shabd/border-style se`, () => {
    // Safe (consent/niyam) box: moti border ya heading; honest
    // box: dashed border screen se print tak bacha hai (print
    // mein border-style solid se override nahi hua).
    assert.doesNotMatch(page.printRules, /\.honest\s*\{[^}]*border-style:\s*solid/);
    assert.match(page.html, /\.honest\s*\{\s*border:\s*2px dashed/, 'honest dashed screen par');
    // Emoji wali heading/kicker mein shabd bhi hain — emoji B&W
    // mein grey/tofu bane to bhi matlab shabd se bachta hai.
    const headings = [...page.html.matchAll(/<(?:h1|h2|p class="kicker")[^>]*>([\s\S]*?)<\/(?:h1|h2|p)>/g)];
    assert.ok(headings.length >= 2, `headings mili (${headings.length})`);
    for (const [, inner] of headings) {
      const text = inner.replace(/<[^>]+>/g, '').trim();
      assert.match(text, /[\u0900-\u097FA-Za-z]/, `heading sirf emoji nahi: ${text.slice(0, 30)}`);
    }
    // Sach board aur UNTESTED sach teeno par chhapa hai.
    assert.ok(page.html.includes('users 0'), 'sach board users 0');
    assert.ok(page.html.includes('pilot gate 0/10'), 'pilot gate 0/10');
    assert.ok(page.html.includes('UNTESTED'), 'UNTESTED sach chhapa hai');
    assert.doesNotMatch(page.html, /users [1-9]/i);
    assert.doesNotMatch(page.html, /₹[1-9]/);
  });

  test(`${page.file}: tick-box pen ke layak size, ginti sahi`, () => {
    const m = page.printRules.match(/\.tick\s*\{[^}]*font-size:\s*([\d.]+)pt/);
    assert.ok(m, 'print .tick font-size pt mein pinned');
    const pt = Number(m[1]);
    assert.ok(pt >= 15, `tick-box kam se kam 15pt (${pt}pt)`);
    // ☐ glyph lagbhag 0.7em chauda hota hai (font par nirbhar,
    // isliye ye andaza hai, kagaz par naap asal test mein hai):
    // 16pt par ~4mm, purane 12.5pt par ~3.1mm tha.
    const glyphMm = (pt * 25.4 / 72) * 0.7;
    assert.ok(glyphMm >= 3.8, `tick glyph andaza ~4mm (${glyphMm.toFixed(2)}mm)`);
    const ticks = (page.html.match(/☐/g) || []).length;
    assert.equal(ticks, page.ticks, `tick-box ginti ${page.ticks} (${ticks})`);
  });

  test(`${page.file}: overflow/clip guard — A4 margin, wrap, sheet clip nahi`, () => {
    assert.match(
      page.printRules,
      new RegExp(`@page\\s*\\{\\s*size:\\s*A4;\\s*margin:\\s*${page.marginMm}mm;\\s*\\}`),
      'A4 page aur margin pinned'
    );
    // Chhapne wali chaudaai: 210 - 2*margin; sheet padding ke
    // baad bhi 170mm se zyada — column hisaab iske andar rahe.
    const printableMm = 210 - 2 * page.marginMm;
    assert.ok(printableMm >= 190, `printable chaudaai ${printableMm}mm`);
    assert.match(page.printRules, /\.no-print\s*\{\s*display:\s*none/, 'toolbar kagaz par nahi');
    // Sheet par break-inside avoid NAHI (clip/khali page risk);
    // chhote hisse (head/pankti) nahi toot-te.
    const sheetRule = page.printRules.match(/\.sheet\s*\{[^}]*\}/)[0];
    assert.doesNotMatch(sheetRule, /break-inside:\s*avoid/, 'sheet clip-risk guard');
    assert.match(page.printRules, /\.head[^{]*\{\s*break-inside:\s*avoid/, 'head nahi toot-ta');
    assert.match(page.printRules, /overflow-wrap:\s*break-word/, 'lamba shabd bahar nahi behta');
    if (page.table) {
      assert.match(page.printRules, /table\s*\{[^}]*table-layout:\s*fixed/, 'table fixed layout');
      assert.match(page.printRules, /thead\s*\{\s*display:\s*table-header-group/, 'thead har page par');
      assert.match(page.printRules, /(?:^|[,}]\s*)tr\s*\{[^}]*break-inside:\s*avoid|,\s*tr\s*\{/, 'pankti nahi toot-ti');
      // Tay column chaudaaiyon ka jod printable se kam hai.
      const widths = [...page.printRules.matchAll(/width:\s*([\d.]+)mm/g)].map((x) => Number(x[1]));
      const sum = widths.reduce((a, b) => a + b, 0);
      assert.ok(sum < printableMm - 10, `tay column jod ${sum}mm < ${printableMm - 10}mm`);
    }
  });

  test(`${page.file}: Hindi font fallback — embed nahi, stack poora, lang/charset`, () => {
    assert.match(page.html, /<html lang="hi">/);
    assert.match(page.html, /<meta charset="utf-8">/);
    // Print stack: system-ui ke baad Devanagari fonts, aakhir
    // mein generic sans-serif — kisi ek font ke na hone par
    // browser agle par girta hai, tofu tabhi jab computer par
    // koi Hindi font hi na ho (woh asal print mein dikhega).
    const stack = page.printRules.match(/font-family:\s*([^;]+);/);
    assert.ok(stack, 'print font-family pinned');
    for (const font of ['"Noto Sans Devanagari"', '"Nirmala UI"', '"Segoe UI"', 'sans-serif']) {
      assert.ok(stack[1].includes(font), `print stack mein ${font}`);
    }
    assert.ok(
      stack[1].indexOf('sans-serif') > stack[1].indexOf('"Noto Sans Devanagari"'),
      'generic sans-serif aakhir mein'
    );
    // Koi bahari font/file nahi — bina internet print hota hai.
    assert.doesNotMatch(page.html, /@font-face|@import|url\s*\(/i);
    assert.doesNotMatch(page.html, /https?:\/\//i, 'koi external URL nahi');
    assert.doesNotMatch(page.html, /\b(?:src|href)\s*=/i, 'koi src/href nahi');
    // Nukta/matra wale shabd page par hain — asal print mein
    // inhi ko dekhna hai (doc mein list hai).
    assert.match(page.html, /फ़ोन/, 'nukta wala shabd maujood');
  });
}

test('day checklist: grid column sikud sakta hai, safe box moti border se alag', () => {
  const day = PAGES[1];
  assert.match(day.printRules, /grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\)/);
  assert.match(day.printRules, /\.box\s*\{[^}]*min-width:\s*0/);
  assert.match(day.printRules, /\.safe\s*\{\s*border-width:\s*2\.5pt;\s*\}/);
  assert.match(day.printRules, /\.kicker\s*\{\s*color:\s*#000;\s*\}/);
  assert.match(day.printRules, /h2\s*\{[^}]*color:\s*#000/);
  assert.match(day.printRules, /\.sheet\s*\{[^}]*border-color:\s*#222/);
});

test('score sheet: likhne wali lakeer B&W mein dikhe, blank khane se bahar na nikle', () => {
  const score = PAGES[2];
  // Blank/line hi sheet ka kaam hai — lakeer gehre grey mein.
  assert.match(score.printRules, /\.blank\s*\{[^}]*border-bottom-color:\s*#555/);
  assert.match(score.printRules, /\.line\s*\{[^}]*border-bottom-color:\s*#555/);
  assert.match(score.printRules, /\.blank\s*\{[^}]*max-width:\s*100%/);
  assert.match(score.printRules, /\.grid > span\s*\{\s*white-space:\s*normal;\s*\}/);
  assert.match(score.printRules, /\.safe\s*\{\s*border-width:\s*2\.5pt;\s*\}/);
  assert.match(score.printRules, /th\s*\{\s*background:\s*#fff;\s*color:\s*#000;\s*\}/);
  assert.match(score.printRules, /th, td\s*\{[^}]*border-color:\s*#555/);
});

test('phone checklist: table lakeer B&W-safe, PASS shabd kala aur bold', () => {
  const phone = PAGES[0];
  assert.match(phone.printRules, /th, td\s*\{[^}]*border-color:\s*#555/);
  assert.match(phone.printRules, /\.pass\s*\{\s*color:\s*#000;\s*\}/);
  assert.match(phone.html, /\.pass\s*\{[^}]*font-weight:\s*700/, 'PASS bold bhi hai, sirf rang nahi');
  assert.match(phone.printRules, /td\.result\s*\{[^}]*white-space:\s*normal/, 'natija column wrap');
  assert.match(phone.printRules, /td\.note\s*\{\s*min-width:\s*0;\s*\}/, 'note column sikud sakta hai');
});

test('sim note doc: asal print UNTESTED sach, sim ki seema saaf', () => {
  const docPath = 'docs/CHECKLIST-BW-PRINT-SIM-HINDI.md';
  assert.ok(existsSync(new URL(docPath, root)), 'sim note doc maujood');
  const doc = read(docPath);
  for (const s of [
    'Task 233',
    'pilot-phone-checklist.html',
    'pilot-day-checklist.html',
    'pilot-score-sheet.html',
    'असली print अभी **UNTESTED** है',
    'sim PASS hone se',
    'print PASS nahi hota',
    'users 0',
    'revenue ₹0',
    'pilot gate 0/10',
    'play-and-earn',
  ]) {
    assert.ok(doc.includes(s), `doc mein: ${s}`);
  }
  assert.doesNotMatch(doc, /users [1-9]/i);
  assert.doesNotMatch(doc, /₹[1-9]/);
});
