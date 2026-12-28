// Integration: demo game validates, plays, renderer draws, index wires app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { validateGame } from '../src/schema.js';
import { createSession, enterPlay, exitToEdit, stepSession } from '../src/session.js';
import { drawGame } from '../src/renderer.js';

test('demo game is schema-valid with start, coins, goal', () => {
  const g = createDemoGame();
  assert.equal(validateGame(g).ok, true, JSON.stringify(validateGame(g).errors));
  assert.equal(g.entities.filter((e) => e.type === 'start').length, 1);
  assert.ok(g.entities.filter((e) => e.type === 'coin').length >= 3);
  assert.ok(g.entities.some((e) => e.type === 'goal'));
});

test('demo plays: player moves right in play, edit game untouched after exit', () => {
  const g = createDemoGame();
  const before = JSON.stringify(g);
  const s = createSession(g);
  enterPlay(s);
  const x0 = s.sim.player.x;
  for (let i = 0; i < 60; i++) stepSession(s, { right: true }, 1 / 60);
  assert.ok(s.sim.player.x > x0, 'player moved right');
  exitToEdit(s);
  assert.equal(JSON.stringify(s.game), before);
});

test('renderer draws demo within tile budget', () => {
  const g = createDemoGame();
  const noop = () => {};
  const ctx = { fillRect: noop, beginPath: noop, arc: noop, fill: noop, moveTo: noop, lineTo: noop, closePath: noop, save: noop, restore: noop, translate: noop, fillText: noop, set fillStyle(v) {}, set font(v) {} };
  const stats = drawGame(ctx, g, null, { w: 1024, h: 448 }, { edit: true, camera: { x: 0, y: 0 } });
  assert.ok(stats.tilesDrawn > 0);
  assert.ok(stats.entitiesDrawn >= 8);
});

test('index.html wires canvas, touch, Hindi-first, descriptor, no external URLs', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /Kheluma: make 2D games in your browser/);
  assert.match(html, /खेलुमा/);
  assert.match(html, /src\/app\.js/);
  // Task 143: canonical/OG/JSON-LD metadata URLs browser fetch nahi
  // karta — sirf ye 4 allowed hain, baaki har external URL banned.
  const withoutMetaUrls = html.replace(
    /https:\/\/(?:kunal650\.github\.io\/kheluma\/(?:icon-512\.png)?|schema\.org|opensource\.org\/licenses\/MIT)/g,
    '',
  );
  assert.doesNotMatch(withoutMetaUrls, /https?:\/\//);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /min-height:\s*48px/);
  assert.match(css, /touch-action:\s*none/);
});
