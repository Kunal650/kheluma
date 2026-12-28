// Wave 1 Tasks 11-20 coordinator integration: demo features, schema gates
// for switch/rules/settings, sim+rules wiring, storage/transfer round-trip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { validateGame, createEmptyGame } from '../src/schema.js';
import { validateLevel } from '../src/validator.js';
import { createSim, stepSim } from '../src/sim.js';
import { createRuleEngine } from '../src/rules.js';
import { createProjectStore } from '../src/storage.js';
import { exportGameJSON, importGameJSON } from '../src/transfer.js';
import { gameHash } from '../src/editor.js';

test('demo showcases tasks 11-16 entities and validator passes it', () => {
  const g = createDemoGame();
  assert.equal(validateGame(g).ok, true, JSON.stringify(validateGame(g).errors));
  for (const type of ['key', 'door', 'enemy', 'switch', 'movingPlatform', 'checkpoint', 'signboard']) {
    assert.ok(g.entities.some((e) => e.type === type), `demo has ${type}`);
  }
  assert.equal(g.settings.lives, 3);
  assert.ok(g.rules.length >= 1);
  const r = validateLevel(g);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.unreachable, []);
});

test('schema: switch entity valid; malicious rules and bad settings rejected', () => {
  const g = createEmptyGame({ width: 12, height: 8 });
  g.entities.push({ id: 'sw-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-1' } });
  assert.equal(validateGame(g).ok, true, JSON.stringify(validateGame(g).errors));

  const evil = createEmptyGame({});
  evil.rules = [{ id: 'r1', when: { event: 'coinCollected' }, then: { action: 'runCode', code: 'x' } }];
  assert.equal(validateGame(evil).ok, false);

  const badLives = createEmptyGame({});
  badLives.settings = { lives: 0 };
  assert.ok(validateGame(badLives).errors.some((e) => e.code === 'BAD_SETTINGS'));
  const badTimer = createEmptyGame({});
  badTimer.settings = { timeLimitSec: -5 };
  assert.ok(validateGame(badTimer).errors.some((e) => e.code === 'BAD_SETTINGS'));
});

test('sim + rules wiring: 3rd coin rule adds a life; key opens door to goal', () => {
  const g = createEmptyGame({ name: 'जाँच', width: 16, height: 8 });
  const floorY = g.height - 2;
  g.entities = [
    { id: 'start-1', type: 'start', x: 1, y: floorY },
    { id: 'coin-1', type: 'coin', x: 3, y: floorY },
    { id: 'coin-2', type: 'coin', x: 5, y: floorY },
    { id: 'coin-3', type: 'coin', x: 7, y: floorY },
    { id: 'key-1', type: 'key', x: 9, y: floorY, props: { keyId: 'a' } },
    { id: 'door-1', type: 'door', x: 11, y: floorY, props: { keyId: 'a' } },
    { id: 'goal-1', type: 'goal', x: 13, y: floorY },
  ];
  g.settings = { lives: 3, timeLimitSec: 60 };
  g.rules = [{ id: 'rule-1', when: { event: 'coinCollected', count: 3 }, then: { action: 'addLife', n: 1 } }];
  assert.equal(validateGame(g).ok, true, JSON.stringify(validateGame(g).errors));

  const sim = createSim(g);
  const engine = createRuleEngine(g.rules);
  assert.equal(engine.ok, true);
  for (let i = 0; i < 60 * 20 && !sim.won && !sim.dead; i++) {
    stepSim(sim, { right: true }, 1 / 60);
    for (const ev of sim.events) {
      if (ev.type === 'coin') engine.fire('coinCollected', { coins: sim.collected.size, score: sim.score }, sim);
    }
  }
  assert.equal(sim.won, true, 'reached goal through key door');
  assert.equal(sim.score, 3);
  assert.equal(sim.lives, 4, 'rule added a life at 3 coins');
  assert.ok(sim.openedDoors.has('door-1'));
});

test('demo survives storage save/load and export/import hash-identical', async () => {
  const g = createDemoGame();
  const backing = new Map();
  const storeA = createProjectStore({ backing });
  const meta = await storeA.saveProject(g);
  const storeB = createProjectStore({ backing }); // simulated reload
  const loaded = await storeB.loadProject(meta.id);
  assert.equal(gameHash(loaded), gameHash(g));

  const out = exportGameJSON(g);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  const back = importGameJSON(out.text);
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(gameHash(back.game), gameHash(g));
});

test('index wires validator/rules/projects/export controls; board shows 30', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['validate', 'export', 'import', 'import-file', 'projects', 'rule-when', 'rule-then', 'rule-add', 'rules-list', 'card']) {
    assert.match(html, new RegExp(`id="${id}"`), `index has #${id}`);
  }
  assert.match(html, /Ledger 147\/100,000/);
  // Task 143: sirf canonical/OG/JSON-LD metadata URLs allowed (fetch
  // nahi hote), baaki har external URL banned.
  const withoutMetaUrls = html.replace(
    /https:\/\/(?:kunal650\.github\.io\/kheluma\/(?:icon-512\.png)?|schema\.org|opensource\.org\/licenses\/MIT)/g,
    '',
  );
  assert.doesNotMatch(withoutMetaUrls, /https?:\/\//);
  const strings = readFileSync(new URL('../src/strings.js', import.meta.url), 'utf8');
  assert.match(strings, /Ledger 147\/100,000/);
});
