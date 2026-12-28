// Kheluma demo video thumbnail — Wave 20, Task 162.
// Output: docs/assets/demo-thumbnail.png (1280x720 PNG)
//
// Method (sach): ye demo video ka frame NAHI hai. Video ke har frame par
// title aur caption bar pehle se burned-in hai, aur video file repo mein
// hai bhi nahi — isliye thumbnail asal gameplay render se banta hai:
// tools/make-screenshots.mjs ka RasterCtx + src/renderer.js ka drawGame()
// + asal sim (bazaar-coin-run, fixed scripted input, tick 108 par player
// hawa mein). Wahi scene hai jo game mein sach-much dikhta hai, bas
// caption bar ke bina saaf hai, aur repo se dobara ban sakta hai.
//
// Upar title ffmpeg drawtext se lagta hai:
//   "Kheluma" (Latin bold) + "फोन पर अपना गेम बनाओ" (Devanagari bold)
// Devanagari font na mile to dusri line Hinglish ho jaati hai
// ("phone par apna game banao") aur script console par saaf bolta hai.
// ffmpeg hi na mile to bina-text wala base render likh kar warn karta hai
// — chup-chaap aadha thumbnail "ready" nahi bolta.
//
// Run:  node tools/make-demo-thumbnail.mjs
// Font override: KHELUMA_FONT_LATIN=/path.ttf KHELUMA_FONT_DEVANAGARI=/path.ttf
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RasterCtx } from './make-screenshots.mjs';
import { encodePng } from './make-icons.mjs';
import { drawGame } from '../src/renderer.js';
import { getTemplate } from '../src/templates.js';
import { createSim, stepSim } from '../src/sim.js';

const TEMPLATE_ID = 'bazaar-coin-run'; // mela/raat theme — gehra aasmaan, title saaf padhta hai
const TICKS = 108; // right dabaye hue, tick 100..111 jump — 108 par player hawa mein
const VIEWPORT = { w: 640, h: 360 }; // RasterCtx 2x deta hai => 1280x720

const TITLE_LATIN = 'Kheluma';
const TITLE_DEVANAGARI = 'फोन पर अपना गेम बनाओ';
const TITLE_HINGLISH = 'phone par apna game banao';

const LATIN_FONT_CANDIDATES = [
  process.env.KHELUMA_FONT_LATIN,
  '/usr/share/fonts/truetype/noto/NotoSans-ExtraBold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
].filter(Boolean);

const DEVANAGARI_FONT_CANDIDATES = [
  process.env.KHELUMA_FONT_DEVANAGARI,
  '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSansDevanagari-SemiBold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Bold.ttf',
].filter(Boolean);

function firstExisting(paths) {
  return paths.find((p) => existsSync(p)) || null;
}

// Asal gameplay frame: wahi fixed input jo make-screenshots use karta hai.
function renderBasePng() {
  const tpl = getTemplate(TEMPLATE_ID);
  if (!tpl) throw new Error(`unknown template ${TEMPLATE_ID}`);
  const sim = createSim(tpl.game);
  for (let tick = 0; tick < TICKS; tick++) {
    stepSim(sim, { right: true, jump: tick >= 100 && tick < 112 });
  }
  if (sim.dead) throw new Error(`${TEMPLATE_ID}: player dead at tick ${TICKS}`);
  const ctx = new RasterCtx(VIEWPORT.w, VIEWPORT.h);
  const stats = drawGame(ctx, tpl.game, sim, VIEWPORT);
  const { width, height, rgba } = ctx.toRgba();
  if (width !== 1280 || height !== 720) {
    throw new Error(`base render ${width}x${height}, chahiye 1280x720`);
  }
  return { png: encodePng(width, height, rgba), width, height, stats, sim };
}

// drawtext filter ke liye khaas akshar escape karo (hamare text mein
// sirf aam akshar hain, phir bhi suraksha ke liye).
function escapeDrawtext(text) {
  return text.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function drawTitle(basePngPath, outPath, latinFont, secondFont, secondText) {
  const filters = [
    `drawtext=fontfile='${latinFont}':text='${escapeDrawtext(TITLE_LATIN)}'`
      + ':fontsize=118:fontcolor=0xFFD93D:x=54:y=34'
      + ':borderw=3:bordercolor=black@0.55:shadowcolor=black@0.6:shadowx=3:shadowy=4',
    `drawtext=fontfile='${secondFont}':text='${escapeDrawtext(secondText)}'`
      + ':fontsize=56:fontcolor=white:x=58:y=176'
      + ':borderw=2:bordercolor=black@0.55:shadowcolor=black@0.6:shadowx=2:shadowy=3',
  ].join(',');
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-i', basePngPath,
    '-vf', filters,
    '-frames:v', '1',
    outPath,
  ], { stdio: 'pipe' });
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'assets');
const outPath = join(outDir, 'demo-thumbnail.png');
mkdirSync(outDir, { recursive: true });

const { png, width, height, stats, sim } = renderBasePng();
const latinFont = firstExisting(LATIN_FONT_CANDIDATES);
const devanagariFont = firstExisting(DEVANAGARI_FONT_CANDIDATES);

let textNote;
if (!latinFont) {
  writeFileSync(outPath, png);
  textNote = 'WARNING: koi Latin bold font nahi mila — thumbnail bina title text ke likha hai';
} else {
  const basePath = join(tmpdir(), `kheluma-thumb-base-${process.pid}.png`);
  writeFileSync(basePath, png);
  try {
    if (devanagariFont) {
      drawTitle(basePath, outPath, latinFont, devanagariFont, TITLE_DEVANAGARI);
      textNote = `title "${TITLE_LATIN}" + "${TITLE_DEVANAGARI}"`
        + ` (Latin: ${latinFont}, Devanagari: ${devanagariFont})`;
    } else {
      drawTitle(basePath, outPath, latinFont, latinFont, TITLE_HINGLISH);
      textNote = 'WARNING: Devanagari font nahi mila — dusri line Hinglish hai:'
        + ` "${TITLE_HINGLISH}" (Latin: ${latinFont})`;
    }
  } catch (err) {
    writeFileSync(outPath, png);
    textNote = `WARNING: ffmpeg drawtext fail (${err.message.split('\n')[0]})`
      + ' — thumbnail bina title text ke likha hai';
  } finally {
    rmSync(basePath, { force: true });
  }
}

const bytes = statSync(outPath).size;
console.log(
  `docs/assets/demo-thumbnail.png  ${width}x${height}  ${bytes} bytes`
  + `  (${TEMPLATE_ID} sim tick ${TICKS}, score ${sim.score},`
  + ` tiles=${stats.tilesDrawn} entities=${stats.entitiesDrawn})`,
);
console.log(textNote);
if (bytes >= 500 * 1024) {
  console.log('WARNING: file 500KB se badi hai');
  process.exitCode = 1;
}
