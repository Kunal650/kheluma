// Kheluma itch.io draft screenshots — Wave 16, Task 142.
// Asal game scenes ke PNG, Node se, bina browser aur bina koi dependency:
// src/renderer.js ka drawGame() hi chalta hai, bas uske neeche browser
// canvas ki jagah yahan ka chhota software rasterizer hai. Renderer sirf
// ek chhota Canvas2D subset use karta hai (fillRect, beginPath, arc,
// moveTo/lineTo/closePath, fill, stroke, fillStyle/strokeStyle/lineWidth),
// isliye wahi subset yahan sach-much rasterize hota hai — koi mock ya
// haath se banayi tasveer nahi hai.
//
// Jo ye NAHI kar sakta (saaf baat):
// - fillText: font rasterizer nahi hai, isliye fillText throw karta hai.
//   Isi wajah se thumbnail card (src/thumbnail.js, naam/credit text ke
//   saath) yahan render nahi hota.
// - DOM UI: editor ki palette/buttons, rule-card builder, validator
//   result, share/export screen aur template gallery HTML/CSS hain —
//   ve Node mein render nahi hote. Unke screenshots asal browser/phone
//   se hi lene honge (real-phone test abhi UNTESTED hai).
// Isliye neeche wale shots sirf canvas scene hain: editor-mode canvas
// (start marker ke saath, bina UI chrome) aur play-mode canvas (asal
// sim chalakar, camera player par).
//
// PNG encoding tools/make-icons.mjs ke encodePng se (zero dependency).
// Run:  node tools/make-screenshots.mjs
// Output: docs/assets/*.png  (deterministic — fixed sim ticks, no random)
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { drawGame } from '../src/renderer.js';
import { getTemplate } from '../src/templates.js';
import { createSim, stepSim } from '../src/sim.js';
import { encodePng } from './make-icons.mjs';

// Output game-pixel ka 2x hai (jaise DPR=2 canvas), aur har output pixel
// 2x2 supersample se banta hai taaki kinare anti-aliased rahein.
const SCALE = 2;
const SS = 2;
const F = SCALE * SS; // internal raster factor

// ---- colour parsing: sirf wahi format jo renderer/thumbnail use karte hain
function parseColor(value) {
  if (typeof value !== 'string') throw new Error(`rasterizer: bad colour ${value}`);
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const rgba = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/.exec(value.trim());
  if (rgba) return [+rgba[1], +rgba[2], +rgba[3], Math.min(1, Math.max(0, +rgba[4]))];
  throw new Error(`rasterizer: unsupported colour "${value}"`);
}

// ---- software Canvas2D subset ---------------------------------------------
// Coordinates game pixels mein aate hain; andar F se guna karke internal
// buffer par pixel-centre sampling hoti hai.
export class RasterCtx {
  constructor(width, height) {
    this.width = width; // game px
    this.height = height;
    this.iw = Math.round(width * F);
    this.ih = Math.round(height * F);
    this.rgba = Buffer.alloc(this.iw * this.ih * 4);
    this.rgba32 = new Uint32Array(
      this.rgba.buffer, this.rgba.byteOffset, this.iw * this.ih,
    );
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.font = '';
    this.textAlign = 'start';
    this.textBaseline = 'alphabetic';
    this._path = []; // subpaths: arrays of [x, y] internal coords
    this._tx = 0;
    this._ty = 0;
    this._stack = [];
  }

  save() { this._stack.push([this._tx, this._ty, this.fillStyle, this.strokeStyle, this.lineWidth]); }
  restore() {
    const s = this._stack.pop();
    if (s) [this._tx, this._ty, this.fillStyle, this.strokeStyle, this.lineWidth] = s;
  }
  translate(x, y) { this._tx += x; this._ty += y; }

  // Text sach-much render nahi ho sakta — chup-chaap khaali chhodne ke
  // bajaye zor se fail karo, taaki koi shot text ke bina "card" na bane.
  fillText() {
    throw new Error('RasterCtx: fillText unsupported (no font rasterizer in Node)');
  }

  _blendSpan(y, x0, x1, [r, g, b, a]) {
    // x0..x1 inclusive, internal pixels, pehle se clip kiye hue.
    if (x1 < x0 || y < 0 || y >= this.ih) return;
    const row = y * this.iw;
    if (a >= 1) {
      // Little-endian RGBA word (Node ke sab aam platform).
      this.rgba32.fill(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0, row + x0, row + x1 + 1);
      return;
    }
    if (a <= 0) return;
    const buf = this.rgba;
    for (let x = x0; x <= x1; x++) {
      const i = (row + x) * 4;
      buf[i] = Math.round(r * a + buf[i] * (1 - a));
      buf[i + 1] = Math.round(g * a + buf[i + 1] * (1 - a));
      buf[i + 2] = Math.round(b * a + buf[i + 2] * (1 - a));
      buf[i + 3] = Math.round(255 * a + buf[i + 3] * (1 - a));
    }
  }

  // Internal-coord rect [x, x+w) x [y, y+h), pixel-centre coverage.
  _fillRectInternal(x, y, w, h, colour) {
    const x0 = Math.max(0, Math.ceil(x - 0.5));
    const x1 = Math.min(this.iw - 1, Math.ceil(x + w - 0.5) - 1);
    const y0 = Math.max(0, Math.ceil(y - 0.5));
    const y1 = Math.min(this.ih - 1, Math.ceil(y + h - 0.5) - 1);
    for (let py = y0; py <= y1; py++) this._blendSpan(py, x0, x1, colour);
  }

  fillRect(x, y, w, h) {
    this._fillRectInternal(
      (x + this._tx) * F, (y + this._ty) * F, w * F, h * F,
      parseColor(this.fillStyle),
    );
  }

  beginPath() { this._path = []; }

  _current() {
    if (!this._path.length) this._path.push([]);
    return this._path[this._path.length - 1];
  }

  moveTo(x, y) {
    this._path.push([[(x + this._tx) * F, (y + this._ty) * F]]);
  }

  lineTo(x, y) {
    this._current().push([(x + this._tx) * F, (y + this._ty) * F]);
  }

  closePath() {
    const sub = this._path[this._path.length - 1];
    if (sub && sub.length > 1) sub.push([...sub[0]]);
  }

  arc(cx, cy, r, start, end, anticlockwise = false) {
    let sweep = end - start;
    if (!anticlockwise) {
      while (sweep < 0) sweep += Math.PI * 2;
      if (sweep === 0 && end !== start) sweep = Math.PI * 2;
    } else {
      while (sweep > 0) sweep -= Math.PI * 2;
      if (sweep === 0 && end !== start) sweep = -Math.PI * 2;
    }
    // Full circle jab |sweep| >= 2PI (renderer hamesha 0..2PI deta hai).
    const steps = Math.max(8, Math.ceil(Math.abs(sweep) / (Math.PI / 32)));
    const sub = this._current();
    for (let i = 0; i <= steps; i++) {
      const a = start + (sweep * i) / steps;
      sub.push([
        (cx + this._tx + Math.cos(a) * r) * F,
        (cy + this._ty + Math.sin(a) * r) * F,
      ]);
    }
  }

  // Nonzero-winding scanline fill, pixel-centre sampling.
  fill() {
    const colour = parseColor(this.fillStyle);
    const edges = [];
    let minY = Infinity;
    let maxY = -Infinity;
    for (const sub of this._path) {
      // Canvas fill har subpath ko implicitly band karta hai (aakhiri
      // point se pehle point tak kinara) — cloud ke teen arc ek hi
      // subpath mein hain, ye kinara na ho to beech mein slit aati hai.
      for (let i = 0; i < sub.length; i++) {
        const [x1, y1] = sub[i];
        const [x2, y2] = sub[(i + 1) % sub.length];
        if (y1 === y2) continue;
        edges.push([x1, y1, x2, y2]);
        minY = Math.min(minY, y1, y2);
        maxY = Math.max(maxY, y1, y2);
      }
    }
    if (!edges.length) return;
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(this.ih - 1, Math.ceil(maxY));
    for (let py = y0; py <= y1; py++) {
      const yc = py + 0.5;
      const hits = [];
      for (const [x1, y1, x2, y2] of edges) {
        if ((yc >= y1 && yc < y2) || (yc >= y2 && yc < y1)) {
          hits.push([x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1), y2 > y1 ? 1 : -1]);
        }
      }
      if (hits.length < 2) continue;
      hits.sort((p, q) => p[0] - q[0]);
      let winding = 0;
      for (let i = 0; i + 1 < hits.length; i++) {
        winding += hits[i][1];
        if (winding !== 0) {
          const x0 = Math.max(0, Math.ceil(hits[i][0] - 0.5));
          const x1 = Math.min(this.iw - 1, Math.ceil(hits[i + 1][0] - 0.5) - 1);
          this._blendSpan(py, x0, x1, colour);
        }
      }
    }
  }

  // Polyline stroke: har segment ek capsule (distance <= lineWidth/2).
  // Renderer mein sirf mela theme ka ferris-wheel ghiraav stroke hota hai.
  stroke() {
    const colour = parseColor(this.strokeStyle);
    const half = (this.lineWidth * F) / 2;
    for (const sub of this._path) {
      for (let i = 0; i + 1 < sub.length; i++) {
        const [x1, y1] = sub[i];
        const [x2, y2] = sub[i + 1];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len2 = dx * dx + dy * dy || 1;
        const bx0 = Math.max(0, Math.floor(Math.min(x1, x2) - half - 1));
        const bx1 = Math.min(this.iw - 1, Math.ceil(Math.max(x1, x2) + half + 1));
        const by0 = Math.max(0, Math.floor(Math.min(y1, y2) - half - 1));
        const by1 = Math.min(this.ih - 1, Math.ceil(Math.max(y1, y2) + half + 1));
        for (let py = by0; py <= by1; py++) {
          let runStart = -1;
          for (let px = bx0; px <= bx1 + 1; px++) {
            let inside = false;
            if (px <= bx1) {
              const t = Math.max(0, Math.min(1,
                ((px + 0.5 - x1) * dx + (py + 0.5 - y1) * dy) / len2));
              const ex = x1 + t * dx - (px + 0.5);
              const ey = y1 + t * dy - (py + 0.5);
              inside = ex * ex + ey * ey <= half * half;
            }
            if (inside && runStart < 0) runStart = px;
            if (!inside && runStart >= 0) {
              this._blendSpan(py, runStart, px - 1, colour);
              runStart = -1;
            }
          }
        }
      }
    }
  }

  /** SSxSS box downsample karke output RGBA (width*SCALE x height*SCALE). */
  toRgba() {
    const ow = Math.round(this.width * SCALE);
    const oh = Math.round(this.height * SCALE);
    const out = Buffer.alloc(ow * oh * 4);
    const n = SS * SS;
    for (let oy = 0; oy < oh; oy++) {
      for (let ox = 0; ox < ow; ox++) {
        let r = 0; let g = 0; let b = 0; let a = 0;
        for (let sy = 0; sy < SS; sy++) {
          let i = ((oy * SS + sy) * this.iw + ox * SS) * 4;
          for (let sx = 0; sx < SS; sx++, i += 4) {
            r += this.rgba[i]; g += this.rgba[i + 1];
            b += this.rgba[i + 2]; a += this.rgba[i + 3];
          }
        }
        const o = (oy * ow + ox) * 4;
        out[o] = Math.round(r / n);
        out[o + 1] = Math.round(g / n);
        out[o + 2] = Math.round(b / n);
        out[o + 3] = Math.round(a / n);
      }
    }
    return { width: ow, height: oh, rgba: out };
  }
}

// ---- scenes -----------------------------------------------------------------
// Gameplay: asal sim, fixed scripted input — right dabaye hue, tick
// 100..111 jump, tick 120 par frame (player hawa mein, kuch sikke liye
// hue, zinda). Har template par wahi input, taaki shot reproducible ho
// aur haath se sajaya hua na lage.
const GAMEPLAY_TICKS = 120;
const GAMEPLAY_VIEWPORT = { w: 960, h: 448 }; // 30 x 14 tiles

function gameplayShot(templateId) {
  const tpl = getTemplate(templateId);
  if (!tpl) throw new Error(`unknown template ${templateId}`);
  const sim = createSim(tpl.game);
  for (let tick = 0; tick < GAMEPLAY_TICKS; tick++) {
    stepSim(sim, { right: true, jump: tick >= 100 && tick < 112 });
  }
  if (sim.dead) throw new Error(`${templateId}: player dead at tick ${GAMEPLAY_TICKS}`);
  const ctx = new RasterCtx(GAMEPLAY_VIEWPORT.w, GAMEPLAY_VIEWPORT.h);
  const stats = drawGame(ctx, tpl.game, sim, GAMEPLAY_VIEWPORT);
  return { ctx, note: `sim tick ${GAMEPLAY_TICKS}, score ${sim.score}, player x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)}`, stats };
}

// Editor canvas: poora level ek frame mein, edit mode (start marker
// dikhta hai, player nahi). UI chrome (palette/buttons) DOM hai — is
// shot mein nahi hai, aur caption mein ye saaf likhna hoga.
function editorShot(templateId) {
  const tpl = getTemplate(templateId);
  if (!tpl) throw new Error(`unknown template ${templateId}`);
  const game = tpl.game;
  const viewport = { w: game.width * game.tileSize, h: game.height * game.tileSize };
  const ctx = new RasterCtx(viewport.w, viewport.h);
  const stats = drawGame(ctx, game, {}, viewport, { edit: true, camera: { x: 0, y: 0 } });
  return { ctx, note: `edit mode, whole level ${game.width}x${game.height} tiles, no DOM UI`, stats };
}

export const SHOTS = [
  { file: 'editor-monsoon-gali.png', make: () => editorShot('monsoon-gali') },
  { file: 'gameplay-monsoon-gali.png', make: () => gameplayShot('monsoon-gali') },
  { file: 'gameplay-haveli-escape.png', make: () => gameplayShot('haveli-escape') },
  { file: 'gameplay-bazaar-coin-run.png', make: () => gameplayShot('bazaar-coin-run') },
  { file: 'gameplay-pahadi-rasta.png', make: () => gameplayShot('pahadi-rasta') },
];

const isMain = process.argv[1]
  && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const outDir = join(root, 'docs', 'assets');
  mkdirSync(outDir, { recursive: true });
  for (const shot of SHOTS) {
    const { ctx, note, stats } = shot.make();
    const { width, height, rgba } = ctx.toRgba();
    const png = encodePng(width, height, rgba);
    writeFileSync(join(outDir, shot.file), png);
    console.log(
      `docs/assets/${shot.file}  ${width}x${height}  ${png.length} bytes`
      + `  tiles=${stats.tilesDrawn} entities=${stats.entitiesDrawn}  (${note})`,
    );
  }
}
