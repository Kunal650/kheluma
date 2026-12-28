// Wave 25 Task 186: share QR scan simulation.
//
// Wave 24 (Task 182, frame v2) ke baad sab 6 starter templates ke
// share link ek QR mein fit hote hain. Ye test asal encode->decode
// round-trip verify karta hai har template ke share link par:
//   game -> encodeShareLink -> encodeQR (src/qr.js, encoder)
//        -> decodeQrModules (tools/verify-poster-qr.mjs, INDEPENDENT
//           decoder — woh src/qr.js import hi nahi karta, isliye
//           encoder khud ko verify nahi kar raha)
//        -> exact wahi URL -> decodeShareHash -> wahi game (hash).
//
// Scan sim: module grid ko grayscale raster banakar chhota size,
// box blur, seeded noise, low contrast, sub-pixel shift aur
// downscale (CSS-shrink) jaisi degradation lagayi jaati hai, phir
// module centers sample karke independent decoder ko diya jaata
// hai. Saath mein size/module budgets pin hain taaki koi template
// chupchaap aur ghana (dense) QR na ban jaaye.
//
// HONEST LIMITS (docs/SHARE-QR-SCAN-SIM.md mein detail):
//   - Asal phone camera scan UNTESTED hai. Ye software sim hai.
//   - Sim perfect alignment maanta hai: grid pehle se pata hai.
//     Asal scanner ko finder patterns dhoondhne, perspective/
//     rotation theek karna aur focus karna padta hai — woh yahan
//     model NAHI hota. Glare, print quality, screen brightness
//     bhi nahi.
//   - Independent decoder Reed-Solomon error CORRECTION nahi karta,
//     sirf syndrome se corruption DETECT karta hai. Isliye sim
//     scenarios mein ek bhi module galat sample ho to decode fail
//     hota hai, jabki asal scanner EC level M se kuch galtiyaan
//     sudhaar sakta hai. Occlusion test isiliye sirf theoretical
//     EC budget ginata hai, decode ka daawa nahi karta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/templates.js';
import {
  encodeShareLink,
  decodeShareHash,
  SHARE_QR_LIMIT_BYTES,
} from '../src/share.js';
import { encodeQR, qrToSVG } from '../src/qr.js';
import { gameHash } from '../src/editor.js';
import {
  decodeQrModules,
  parsePosterQrSvg,
  functionModuleMap,
  readCodewords,
  deinterleaveBlocks,
  QrVerifyError,
} from '../tools/verify-poster-qr.mjs';

const BASE = 'https://kunal650.github.io/kheluma/';
const QUIET = 4; // QR spec quiet zone, modules har taraf

// Measured (Task 186) per-template share-QR size. Encoding
// deterministic hai, isliye exact pin regression gate hai: template
// ya codec badle aur QR ghana ho jaaye to ye test fail hoga aur
// docs/SHARE-QR-SCAN-SIM.md update karna padega — chupchaap nahi.
const MEASURED = {
  'monsoon-gali': { urlBytes: 980, version: 25, size: 117 },
  'haveli-escape': { urlBytes: 1067, version: 27, size: 125 },
  'bazaar-coin-run': { urlBytes: 1193, version: 29, size: 133 },
  'school-ki-chhat': { urlBytes: 884, version: 24, size: 113 },
  'mela-ki-raat': { urlBytes: 1065, version: 27, size: 125 },
  'pahadi-rasta': { urlBytes: 1517, // Wave 28 signboard grammar fix: +2 bytes
    version: 32, size: 145 },
};

// Size budgets. Current sabse ghana pahadi-rasta hai (v32, 145
// modules). Budget wahi current max hai: isse aage badhna ho to
// pehle asal phone scan test + doc update, phir budget badlo.
// Device-px budget: app QR scale 4 par banata hai lekin CSS
// max-width:100% use container tak sikod deta hai; 320 CSS px chaudi
// screen aur DPR 2 par har module >= 4 device px rehna chahiye
// (pahadi-rasta: 640/153 = 4.18, sabse kam).
const MAX_QR_VERSION = 32;
const MAX_QR_SIZE = 145;
const MIN_DEVICE_PX_PER_MODULE_320CSS_DPR2 = 4.0;

// Ek baar encode karo, sab tests wahi istemaal karein (encode
// ~0.1-0.2s per template hai, baar-baar ghumana bekaar hai).
const CASES = TEMPLATES.map((tpl) => {
  const link = encodeShareLink(tpl.game, BASE);
  assert.equal(link.ok, true, tpl.id);
  const qr = encodeQR(link.url);
  assert.equal(qr.ok, true, `${tpl.id}: ${qr.error?.code}`);
  return { tpl, link, qr };
});
assert.equal(CASES.length, 6, 'chhah starter templates hone chahiye');

// ---------------------------------------------------------- sim helpers
// Module grid + quiet zone ko grayscale raster (0=kaala, 1=safed)
// banao. dark/light badalkar low contrast (glare/faded) sim hota hai.
function rasterize(qr, modulePx, dark = 0, light = 1) {
  const dim = (qr.size + QUIET * 2) * modulePx;
  const img = new Float64Array(dim * dim).fill(light);
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (!qr.modules[y][x]) continue;
      for (let py = 0; py < modulePx; py++) {
        for (let px = 0; px < modulePx; px++) {
          img[((y + QUIET) * modulePx + py) * dim + (x + QUIET) * modulePx + px] = dark;
        }
      }
    }
  }
  return { img, dim };
}

// 3x3 box blur, `passes` baar. Camera out-of-focus / print bleed
// ka crude model hai — asal optics nahi.
function boxBlur(img, dim, passes = 1) {
  let cur = img;
  for (let p = 0; p < passes; p++) {
    const out = new Float64Array(cur.length);
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy;
            const xx = x + dx;
            if (yy < 0 || xx < 0 || yy >= dim || xx >= dim) continue;
            sum += cur[yy * dim + xx];
            count++;
          }
        }
        out[y * dim + x] = sum / count;
      }
    }
    cur = out;
  }
  return cur;
}

// Seeded (deterministic) uniform noise, amplitude grayscale units
// mein. Sensor noise ka crude model; seed fixed hai taaki test
// kabhi flake na kare.
function addNoise(img, amp, seed = 987654321) {
  let s = seed | 0;
  const out = Float64Array.from(img);
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1103515245) + 12345) | 0;
    out[i] += (((s >>> 0) % 10000) / 5000 - 1) * amp;
  }
  return out;
}

// Area-average downscale: badi raster ko chhoti width par sikodo,
// jaise CSS max-width ya camera resolution karta hai.
function downscale(img, dim, target) {
  const out = new Float64Array(target * target);
  const ratio = dim / target;
  for (let y = 0; y < target; y++) {
    for (let x = 0; x < target; x++) {
      const x0 = x * ratio;
      const x1 = (x + 1) * ratio;
      const y0 = y * ratio;
      const y1 = (y + 1) * ratio;
      let sum = 0;
      let weight = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const wx = Math.min(x1, xx + 1) - Math.max(x0, xx);
          const wy = Math.min(y1, yy + 1) - Math.max(y0, yy);
          sum += img[yy * dim + xx] * wx * wy;
          weight += wx * wy;
        }
      }
      out[y * target + x] = sum / weight;
    }
  }
  return out;
}

function bilinear(img, dim, fx, fy) {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const at = (x, y) =>
    img[Math.min(dim - 1, Math.max(0, y)) * dim + Math.min(dim - 1, Math.max(0, x))];
  return (
    at(x0, y0) * (1 - tx) * (1 - ty) +
    at(x0 + 1, y0) * tx * (1 - ty) +
    at(x0, y0 + 1) * (1 - tx) * ty +
    at(x0 + 1, y0 + 1) * tx * ty
  );
}

// Module centers sample karo (optional sub-pixel shift ke saath),
// threshold 0.5. Ye perfect-grid-alignment maanta hai — asal
// scanner ki finder/perspective khoj yahan model nahi hoti.
// Returns { modules, minMargin } jahan minMargin sabse kamzor
// module ka threshold se faasla hai (0 = bilkul kinare par).
function sampleModules(img, dim, qr, modulePx, shiftX = 0, shiftY = 0) {
  const modules = [];
  let minMargin = Infinity;
  for (let y = 0; y < qr.size; y++) {
    const row = [];
    for (let x = 0; x < qr.size; x++) {
      const v = bilinear(
        img,
        dim,
        (x + QUIET + 0.5) * modulePx - 0.5 + shiftX,
        (y + QUIET + 0.5) * modulePx - 0.5 + shiftY
      );
      minMargin = Math.min(minMargin, Math.abs(v - 0.5));
      row.push(v < 0.5);
    }
    modules.push(row);
  }
  return { modules, minMargin };
}

function moduleErrors(a, b) {
  let errors = 0;
  for (let y = 0; y < a.length; y++) {
    for (let x = 0; x < a.length; x++) if (a[y][x] !== b[y][x]) errors++;
  }
  return errors;
}

// Sim scenario chalao: raster -> degradation -> sample -> exact
// module match + independent decode exact URL. Ek bhi module galat
// to fail (decoder EC correction nahi karta — header dekho).
function assertScanSim(c, { modulePx, dark = 0, light = 1, blur = 0, noise = 0, shift = 0, downTo = null }) {
  const { img, dim } = rasterize(c.qr, modulePx, dark, light);
  let cur = img;
  let curDim = dim;
  let pxPerModule = modulePx;
  if (downTo !== null) {
    cur = downscale(cur, curDim, downTo);
    curDim = downTo;
    pxPerModule = downTo / (c.qr.size + QUIET * 2);
  }
  if (blur > 0) cur = boxBlur(cur, curDim, blur);
  if (noise > 0) cur = addNoise(cur, noise);
  const { modules, minMargin } = sampleModules(cur, curDim, c.qr, pxPerModule, shift, shift);
  assert.equal(
    moduleErrors(modules, c.qr.modules),
    0,
    `${c.tpl.id}: sampled modules asal QR se alag hain (minMargin=${minMargin.toFixed(3)})`
  );
  const decoded = decodeQrModules(modules, c.qr.version);
  assert.equal(decoded.text, c.link.url, c.tpl.id);
  assert.equal(decoded.rsOk, true, c.tpl.id);
  return minMargin;
}

// ------------------------------------------------------------ tests
test('round-trip: har template link QR encode -> independent decode -> wahi game', () => {
  for (const c of CASES) {
    const decoded = decodeQrModules(c.qr.modules, c.qr.version);
    assert.equal(decoded.text, c.link.url, `${c.tpl.id}: decoded URL exact hona chahiye`);
    assert.equal(decoded.byteLength, c.link.bytes, c.tpl.id);
    assert.equal(decoded.ecLevel, 'M', c.tpl.id);
    assert.equal(decoded.mask, c.qr.mask, c.tpl.id);
    assert.equal(decoded.formatCopiesOk, 2, `${c.tpl.id}: format info dono copies BCH-ok`);
    assert.equal(decoded.rsOk, true, `${c.tpl.id}: Reed-Solomon syndrome sab zero`);
    assert.equal(decoded.paddingOk, true, c.tpl.id);
    assert.equal(decoded.remainderOk, true, c.tpl.id);
    // Poori chain: QR se mila URL khule to wahi game mile.
    const back = decodeShareHash(decoded.text);
    assert.equal(back.ok, true, c.tpl.id);
    assert.equal(gameHash(back.game), gameHash(c.tpl.game), `${c.tpl.id}: game hash match`);
  }
});

test('SVG artifact: app wala scale-4 SVG parse hokar bhi exact decode hota hai', () => {
  // app.js share handler qrToSVG(link.url, { scale: 4, decorative:
  // true }) ko #share-qr mein daalta hai. Independent parser
  // #qr-box dhoondhta hai (poster ke liye bana tha), isliye wahi
  // wrapper yahan diya hai — SVG khud app wala hi hai.
  for (const c of CASES) {
    const svg = qrToSVG(c.link.url, { scale: 4, decorative: true });
    assert.equal(svg.ok, true, c.tpl.id);
    const parsed = parsePosterQrSvg(`<div id="qr-box">${svg.svg}</div>`);
    assert.equal(parsed.border, QUIET, `${c.tpl.id}: quiet zone 4 modules`);
    assert.equal(parsed.pitch, 4, c.tpl.id);
    assert.equal(parsed.size, c.qr.size, c.tpl.id);
    assert.equal(parsed.version, c.qr.version, c.tpl.id);
    assert.equal(moduleErrors(parsed.modules, c.qr.modules), 0, c.tpl.id);
    const decoded = decodeQrModules(parsed.modules, parsed.version);
    assert.equal(decoded.text, c.link.url, c.tpl.id);
    assert.equal(decoded.rsOk, true, c.tpl.id);
  }
});

test('size/module budgets: pinned measured sizes, density budget ke andar', () => {
  for (const c of CASES) {
    const m = MEASURED[c.tpl.id];
    assert.ok(m, `${c.tpl.id} MEASURED table mein hona chahiye`);
    assert.equal(c.link.bytes, m.urlBytes, `${c.tpl.id} urlBytes`);
    assert.equal(c.qr.version, m.version, `${c.tpl.id} QR version`);
    assert.equal(c.qr.size, m.size, `${c.tpl.id} QR size (modules)`);
    assert.equal(c.qr.size, c.qr.version * 4 + 17, c.tpl.id);
    assert.equal(c.link.qrFits, true, c.tpl.id);
    assert.ok(c.link.bytes <= SHARE_QR_LIMIT_BYTES, c.tpl.id);
    assert.ok(c.qr.version <= MAX_QR_VERSION, `${c.tpl.id}: version budget`);
    assert.ok(c.qr.size <= MAX_QR_SIZE, `${c.tpl.id}: size budget`);
    // 320 CSS px screen, DPR 2: module device-px budget.
    const devicePx = 640 / (c.qr.size + QUIET * 2);
    assert.ok(
      devicePx >= MIN_DEVICE_PX_PER_MODULE_320CSS_DPR2,
      `${c.tpl.id}: ${devicePx.toFixed(2)} device px/module < budget`
    );
    // Kaale modules ka anupaat ~50% (mask penalty balance ka sanity).
    let dark = 0;
    for (const row of c.qr.modules) for (const cell of row) if (cell) dark++;
    const ratio = dark / (c.qr.size * c.qr.size);
    assert.ok(ratio > 0.45 && ratio < 0.55, `${c.tpl.id}: dark ratio ${ratio.toFixed(3)}`);
  }
});

test('scan sim: chhota QR size (2/3/4 px per module) saaf haal mein exact', () => {
  for (const c of CASES) {
    for (const modulePx of [2, 3, 4]) {
      assertScanSim(c, { modulePx });
    }
  }
});

test('scan sim: blur + noise ke saath bhi exact (3px blur2, 4px blur2)', () => {
  for (const c of CASES) {
    // 3px/module par do box-blur pass + ±0.05 noise: measured
    // minMargin ~0.055, isliye 0.02 se upar ka margin bhi assert
    // hai taaki kinare par latka pass chupchaap na ghuse.
    const margin = assertScanSim(c, { modulePx: 3, blur: 2, noise: 0.05 });
    assert.ok(margin > 0.02, `${c.tpl.id}: margin ${margin.toFixed(3)} bahut kam`);
    assertScanSim(c, { modulePx: 4, blur: 2, noise: 0.08 });
    assertScanSim(c, { modulePx: 3, blur: 1, noise: 0.15 });
  }
});

test('scan sim: sub-pixel misalignment (shift) ke saath exact', () => {
  for (const c of CASES) {
    // 3px/module par aadha pixel shift + blur; 4px par poora 1px
    // (quarter-module) shift + blur + noise. Isse zyada shift par
    // sim fail hota hai (doc mein measured boundary) — asal
    // scanner grid dobara align karta hai, ye sim nahi karta.
    assertScanSim(c, { modulePx: 3, blur: 1, shift: 0.5 });
    assertScanSim(c, { modulePx: 4, blur: 1, noise: 0.08, shift: 1 });
  }
});

test('scan sim: low contrast (glare/faded) + noise ke saath exact', () => {
  for (const c of CASES) {
    assertScanSim(c, { modulePx: 2, dark: 0.2, light: 0.8, noise: 0.05 });
    assertScanSim(c, { modulePx: 3, dark: 0.25, light: 0.75, blur: 1, noise: 0.05 });
  }
});

test('scan sim: CSS-shrink downscale device-px par exact (640/560px)', () => {
  // App scale 4 par QR banata hai (484-612px), CSS use container
  // tak sikodta hai. 320 CSS px x DPR 2 = 640 device px, 280 x 2
  // = 560. Uske baad blur+noise camera-ish degradation hai.
  // (CSS px ko hi camera px maan-na galat hoga: camera screen ke
  // physical pixels dekhta hai, CSS pixels nahi.)
  for (const c of CASES) {
    assertScanSim(c, { modulePx: 4, downTo: 640, blur: 1, noise: 0.05 });
    assertScanSim(c, { modulePx: 4, downTo: 560, blur: 1, noise: 0.05 });
  }
});

test('format redundancy: ek format copy kharab ho to doosri se decode, dono kharab to named error', () => {
  for (const c of CASES) {
    const size = c.qr.size;
    // Format bit 0: copy 0 par (x=8,y=0), copy 1 par (x=size-1,y=8).
    const oneBad = c.qr.modules.map((row) => [...row]);
    oneBad[0][8] = !oneBad[0][8];
    const decoded = decodeQrModules(oneBad, c.qr.version);
    assert.equal(decoded.formatCopiesOk, 1, c.tpl.id);
    assert.equal(decoded.text, c.link.url, `${c.tpl.id}: ek copy se bhi exact URL`);
    assert.equal(decoded.rsOk, true, c.tpl.id);

    const bothBad = c.qr.modules.map((row) => [...row]);
    bothBad[0][8] = !bothBad[0][8];
    bothBad[8][size - 1] = !bothBad[8][size - 1];
    assert.throws(
      () => decodeQrModules(bothBad, c.qr.version),
      (err) => err instanceof QrVerifyError && err.code === 'QR_FORMAT_BCH',
      `${c.tpl.id}: dono copies kharab = QR_FORMAT_BCH, chupchaap PASS kabhi nahi`
    );
  }
});

test('corruption detection: data module flip aur occlusion chupchaap pass nahi hote', () => {
  for (const c of CASES) {
    const size = c.qr.size;
    const isFunction = functionModuleMap(c.qr.version, size);
    const dataCells = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) if (!isFunction[y][x]) dataCells.push([x, y]);
    }
    const [fx, fy] = dataCells[Math.floor(dataCells.length / 2)];
    const flipped = c.qr.modules.map((row) => [...row]);
    flipped[fy][fx] = !flipped[fy][fx];
    const decoded = decodeQrModules(flipped, c.qr.version);
    assert.equal(decoded.rsOk, false, `${c.tpl.id}: ek data flip syndrome mein pakda jaaye`);

    // Beech mein 16x16 safed patch (sticker/scratch jaisa): decoder
    // ya to named error de, ya rsOk=false — saaf PASS kabhi nahi.
    const occluded = c.qr.modules.map((row) => [...row]);
    const start = Math.floor((size - 16) / 2);
    for (let y = start; y < start + 16; y++) {
      for (let x = start; x < start + 16; x++) occluded[y][x] = false;
    }
    let cleanPass = false;
    try {
      const d = decodeQrModules(occluded, c.qr.version);
      cleanPass = d.rsOk && d.text === c.link.url;
    } catch (err) {
      assert.ok(err instanceof QrVerifyError, `${c.tpl.id}: named error hona chahiye`);
    }
    assert.equal(cleanPass, false, `${c.tpl.id}: occlusion saaf pass nahi hona chahiye`);
  }
});

test('occlusion EC budget: 16x16 patch theoretical correction capacity ke andar', () => {
  // Asal scanner EC level M se per-block floor(ec/2) codeword
  // galtiyaan sudhaar sakta hai (unknown errors). Interleaving
  // ki wajah se beech ka patch sab blocks mein phailta hai.
  // Ye sirf budget ginati hai — hamara decoder correction nahi
  // karta, isliye ye "scan ho jayega" ka saboot NAHI hai. Patch
  // alignment pattern ko bhi chhoo sakta hai; asal scanner ki
  // grid-detection usse alag risk hai (doc mein note hai).
  for (const c of CASES) {
    const size = c.qr.size;
    const isFunction = functionModuleMap(c.qr.version, size);
    // Zigzag order mein har data module ka codeword index (QR spec
    // order, decoder ke readCodewords jaisa hi kram).
    const codewordOf = Array.from({ length: size }, () => new Array(size).fill(-1));
    let bit = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // vertical timing column skip
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!isFunction[y][x]) codewordOf[y][x] = Math.floor(bit++ / 8);
        }
      }
    }
    const { codewords } = readCodewords(c.qr.modules, c.qr.version, c.qr.mask);
    const blocks = deinterleaveBlocks(codewords, c.qr.version);
    // Interleaved codeword index -> block id (de-interleave ka ulta).
    const owner = new Array(codewords.length);
    let k = 0;
    const maxData = Math.max(...blocks.map((b) => b.data.length));
    for (let i = 0; i < maxData; i++) {
      blocks.forEach((b, bi) => {
        if (i < b.data.length) owner[k++] = bi;
      });
    }
    for (let i = 0; i < blocks[0].ec.length; i++) {
      blocks.forEach((b, bi) => {
        owner[k++] = bi;
      });
    }
    assert.equal(k, codewords.length, c.tpl.id);

    const touched = blocks.map(() => new Set());
    const start = Math.floor((size - 16) / 2);
    for (let y = start; y < start + 16; y++) {
      for (let x = start; x < start + 16; x++) {
        const cw = codewordOf[y][x];
        if (cw >= 0) touched[owner[cw]].add(cw);
      }
    }
    const capacity = Math.floor(blocks[0].ec.length / 2);
    const worst = Math.max(...touched.map((s) => s.size));
    assert.ok(
      worst <= capacity,
      `${c.tpl.id}: patch per-block ${worst} codewords chhoota hai, capacity ${capacity}`
    );
  }
});
