// Wave 19 Task 156: Hindi SRT captions for the demo video
// (docs/assets/kheluma-demo-hindi.srt + docs/DEMO-VIDEO-CAPTIONS-HINDI.md).
// Run: node --test test/demo-captions-hindi.test.js
//
// Caption text is the VO script verbatim (docs/DEMO-VIDEO-VO-HINDI.md,
// 7 scene lines, 2 cues per scene split at a comma). Timing was
// measured on the actual render (68.625s, outside the repo) with
// ffmpeg silencedetect, NOT taken from the script's ~80s estimate.
// These tests validate strict SRT format, monotonic non-overlapping
// timing inside the real video length, readability limits, exact
// text match against the VO script, and the honest framing of the
// companion note (users 0, revenue ₹0, not uploaded, timing limits).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const srtUrl = new URL('../docs/assets/kheluma-demo-hindi.srt', import.meta.url);
const noteUrl = new URL('../docs/DEMO-VIDEO-CAPTIONS-HINDI.md', import.meta.url);
const voUrl = new URL('../docs/DEMO-VIDEO-VO-HINDI.md', import.meta.url);

// Actual render length, ffprobe-measured (docs/DEMO-VIDEO.md: 68.6s).
const VIDEO_SECONDS = 68.625;
const DEVANAGARI = /[\u0900-\u097F]/;
const graphemes = (s) =>
  [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)].length;

function parseSrt(raw) {
  assert.ok(!raw.startsWith('\uFEFF'), 'no BOM');
  assert.ok(!raw.includes('\r'), 'LF line endings only');
  assert.ok(raw.endsWith('\n'), 'ends with a newline');
  const blocks = raw.trimEnd().split('\n\n');
  return blocks.map((block, i) => {
    const lines = block.split('\n');
    assert.ok(lines.length >= 3, `cue ${i + 1}: index, timing, text`);
    assert.equal(lines[0], String(i + 1), `cue ${i + 1}: sequential index`);
    const m = lines[1].match(
      /^(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})$/,
    );
    assert.ok(m, `cue ${i + 1}: strict SRT timestamp, got "${lines[1]}"`);
    const toSec = (h, min, s, ms) =>
      Number(h) * 3600 + Number(min) * 60 + Number(s) + Number(ms) / 1000;
    assert.ok(Number(m[2]) < 60 && Number(m[3]) < 60, `cue ${i + 1}: start clock sane`);
    assert.ok(Number(m[6]) < 60 && Number(m[7]) < 60, `cue ${i + 1}: end clock sane`);
    const textLines = lines.slice(2);
    assert.ok(textLines.every((l) => l.trim() === l && l.length > 0),
      `cue ${i + 1}: no blank or padded text lines`);
    return {
      start: toSec(m[1], m[2], m[3], m[4]),
      end: toSec(m[5], m[6], m[7], m[8]),
      textLines,
      text: textLines.join(' '),
    };
  });
}

test('captions SRT and companion note exist', () => {
  assert.ok(existsSync(srtUrl), 'docs/assets/kheluma-demo-hindi.srt missing');
  assert.ok(existsSync(noteUrl), 'docs/DEMO-VIDEO-CAPTIONS-HINDI.md missing');
});

const cues = parseSrt(readFileSync(srtUrl, 'utf8'));
const note = readFileSync(noteUrl, 'utf8');

test('format: 14 cues, 2 per scene, Devanagari, no markup', () => {
  assert.equal(cues.length, 14, '7 scenes x 2 cues');
  for (const [i, cue] of cues.entries()) {
    assert.match(cue.text, DEVANAGARI, `cue ${i + 1} is Hindi (Devanagari)`);
    assert.ok(!/[<>]/.test(cue.text), `cue ${i + 1}: no HTML/markup tags`);
    assert.ok(cue.textLines.length <= 2, `cue ${i + 1}: at most 2 lines`);
    for (const line of cue.textLines) {
      assert.ok(graphemes(line) <= 42,
        `cue ${i + 1}: line within 42 graphemes (${graphemes(line)}): ${line}`);
    }
  }
});

test('timing: monotonic, no overlap, inside the real 68.625s video', () => {
  assert.ok(cues[0].start >= 0 && cues[0].start < 1,
    `first cue starts with the voice (${cues[0].start}s)`);
  for (const [i, cue] of cues.entries()) {
    assert.ok(cue.end > cue.start, `cue ${i + 1}: end after start`);
    assert.ok(cue.end - cue.start >= 1,
      `cue ${i + 1}: on screen at least 1s (${(cue.end - cue.start).toFixed(3)}s)`);
    assert.ok(cue.end <= VIDEO_SECONDS,
      `cue ${i + 1}: ends within the video (${cue.end}s <= ${VIDEO_SECONDS}s)`);
    if (i > 0) {
      assert.ok(cue.start > cues[i - 1].start,
        `cue ${i + 1}: starts after previous start (monotonic)`);
      assert.ok(cue.start >= cues[i - 1].end,
        `cue ${i + 1}: no overlap with previous cue`);
    }
  }
  const last = cues[cues.length - 1];
  assert.ok(last.end > VIDEO_SECONDS - 1,
    `last cue runs to the end of the voice (${last.end}s)`);
});

test('readability: under 17 graphemes per second in every cue', () => {
  for (const [i, cue] of cues.entries()) {
    const cps = graphemes(cue.text) / (cue.end - cue.start);
    assert.ok(cps < 17, `cue ${i + 1}: ${cps.toFixed(1)} graphemes/s < 17`);
  }
});

test('text is the VO script verbatim, scene by scene', () => {
  const vo = readFileSync(voUrl, 'utf8');
  const voLines = [...vo.matchAll(
    /\*\*Boli jaane wali line \(\d+ shabd\):\*\*\s*\n\s*\n> (.+)/g,
  )].map((m) => m[1].trim());
  assert.equal(voLines.length, 7, 'VO script has 7 scene lines');
  for (let scene = 0; scene < 7; scene++) {
    const joined = `${cues[scene * 2].text} ${cues[scene * 2 + 1].text}`;
    assert.equal(joined, voLines[scene],
      `scene ${scene + 1} captions join to the exact VO line`);
  }
});

test('scene 6 sach in captions: pilot, zero users, zero earning, no play-and-earn', () => {
  const scene6 = `${cues[10].text} ${cues[11].text}`;
  assert.ok(scene6.includes('शुरुआती पायलट'));
  assert.ok(scene6.includes('यूज़र शून्य हैं'));
  assert.ok(scene6.includes('कमाई शून्य है'));
  assert.ok(scene6.includes('प्ले-एंड-अर्न बिल्कुल नहीं है'));
  const all = cues.map((c) => c.text).join(' ');
  assert.ok(!/(पैसे|इनाम|प्राइज़|prize)/i.test(all),
    'no money/prize promise anywhere in captions');
});

test('note: honest board, not uploaded, measured-vs-estimate timing labelled', () => {
  assert.ok(note.includes('Kheluma: make 2D games in your browser'));
  assert.ok(note.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(note.includes('Users 0'));
  assert.ok(note.includes('Revenue ₹0'));
  assert.ok(note.includes('docs/assets/kheluma-demo-hindi.srt'));
  assert.ok(note.includes('kheluma-demo-hindi.mp4'));
  // Nothing published: video and captions both unuploaded.
  assert.ok(note.includes('upload **nahi** hua'));
  // Timing truth: measured on the real render, script estimate named
  // as an estimate, silence-edge limits and re-measure rule stated.
  assert.ok(note.includes('68.625'));
  assert.ok(note.includes('~80 second (estimate)'));
  assert.ok(note.includes('silencedetect'));
  assert.ok(note.includes('shabd-dar-shabd'));
  assert.ok(note.includes('dobara naapkar'));
  // Listening check still owed before publish.
  assert.ok(note.includes('kaan se sunke jaanchna'));
  assert.ok(note.includes('CC BY 4.0'));
});

test('note: scene timing table matches the SRT cue boundaries', () => {
  for (let scene = 0; scene < 7; scene++) {
    const start = cues[scene * 2].start.toFixed(3);
    const end = cues[scene * 2 + 1].end.toFixed(3);
    assert.ok(note.includes(`| ${start} | ${end} |`),
      `scene ${scene + 1} row ${start} -> ${end} in the note table`);
  }
});

test('note: no fake claims, no counts above zero', () => {
  assert.ok(!/guarantee/i.test(note));
  for (const match of note.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of note.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
});
