// Task 20 tests: JSON export/import sanitised round-trip + hostile input.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, MAX_JSON_BYTES } from '../src/schema.js';
import { gameHash } from '../src/editor.js';
import { exportGameJSON, importGameJSON, gameFilename } from '../src/transfer.js';

function richGame() {
  const g = createEmptyGame({ name: 'मेरा ख़ज़ाना गेम' });
  g.entities.push(
    { id: 'coin-1', type: 'coin', x: 3, y: 9, props: { value: 10, sparkle: true } },
    {
      id: 'sign-1',
      type: 'signboard',
      x: 4,
      y: 9,
      props: { text: 'आगे ख़तरा है!', style: { color: 'red', size: 2 }, tags: ['hint', 'hindi'] },
    },
    { id: 'plat-1', type: 'movingPlatform', x: 6, y: 8, props: { dx: 3, dy: 0, period: 2.5 } }
  );
  g.settings = { gravity: 0.5, music: true, audio: { volume: 0.8 } };
  g.rules = [
    { id: 'rule-1', when: { event: 'coinCollected', count: 10 }, then: { action: 'openDoor', doorId: 'door-1' } },
    { id: 'rule-2', when: { event: 'keyCollected' }, then: { action: 'addScore', n: 50 } },
  ];
  return g;
}

test('round-trip: export -> import -> identical canonical hash (Hindi name, rules, props)', () => {
  const g = richGame();
  const exported = exportGameJSON(g);
  assert.equal(exported.ok, true);
  assert.deepEqual(exported.errors, []);
  assert.deepEqual(exported.warnings, []); // clean game: sanitiser strips nothing
  assert.ok(exported.text.includes('\n  ')); // pretty JSON

  const imported = importGameJSON(exported.text);
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.warnings, []);
  assert.equal(gameHash(imported.game), gameHash(g));
  assert.equal(imported.game.name, 'मेरा ख़ज़ाना गेम');
  assert.deepEqual(imported.game.rules, g.rules);
});

test('round-trip: plain createEmptyGame hash identical, absent optionals stay absent', () => {
  const g = createEmptyGame({ name: 'Simple' });
  delete g.settings;
  const imported = importGameJSON(exportGameJSON(g).text);
  assert.equal(imported.ok, true);
  assert.equal(gameHash(imported.game), gameHash(g));
  assert.equal('settings' in imported.game, false);
  assert.equal('rules' in imported.game, false);
  assert.equal('props' in imported.game.entities[0], false);
});

test('filename sanitisation: Hindi name falls back, ASCII name slugs', () => {
  assert.equal(gameFilename('मेरा गेम'), 'kheluma-game.json');
  assert.equal(gameFilename('My Cool Game!'), 'my-cool-game.json');
  assert.equal(gameFilename('  --Weird__Name--  '), 'weird-name.json');
  assert.equal(gameFilename(''), 'kheluma-game.json');
  assert.equal(gameFilename(undefined), 'kheluma-game.json');
  assert.equal(gameFilename('गेम 2'), '2.json');
  assert.equal(exportGameJSON(richGame()).filename, 'kheluma-game.json');
  assert.equal(exportGameJSON(createEmptyGame({ name: 'Jump Quest' })).filename, 'jump-quest.json');
});

test('export rejects invalid game with schema codes, text null', () => {
  const r = exportGameJSON({ version: 2, name: 'x' });
  assert.equal(r.ok, false);
  assert.equal(r.text, null);
  assert.ok(r.errors.some((e) => e.code === 'BAD_VERSION'));
});

test('hostile __proto__ everywhere: stripped + warned, no prototype pollution', () => {
  const g = richGame();
  const text = JSON.stringify(g);
  // Inject hostile keys at top level, entity, props, rules, settings, layers.
  const hostile = text
    .replace('"version":1', '"version":1,"__proto__":{"polluted":"top"}')
    .replace('"id":"coin-1"', '"id":"coin-1","__proto__":{"polluted":"entity"}')
    .replace('"value":10', '"value":10,"__proto__":{"polluted":"props"},"constructor":{"polluted":"props2"}')
    .replace('"id":"rule-1"', '"id":"rule-1","__proto__":{"polluted":"rule"}')
    .replace('"gravity":0.5', '"gravity":0.5,"__proto__":{"polluted":"settings"}')
    .replace('"background":', '"__proto__":{"polluted":"layers"},"background":');

  const r = importGameJSON(hostile);
  assert.equal(r.ok, true);
  assert.ok(r.warnings.filter((w) => w.code === 'HOSTILE_KEY').length >= 6);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(r.game.polluted, undefined);
  // Result is provably the clean game again.
  assert.equal(gameHash(r.game), gameHash(g));
});

test('oversize input rejected before parse with TOO_LARGE', () => {
  // Not even valid JSON — size must be judged first.
  const big = 'x'.repeat(MAX_JSON_BYTES + 1);
  const r = importGameJSON(big);
  assert.equal(r.ok, false);
  assert.equal(r.game, null);
  assert.equal(r.errors[0].code, 'TOO_LARGE');
});

test('malformed JSON and non-string input rejected with BAD_JSON', () => {
  for (const bad of ['{oops', '', 'not json', 42, null, undefined]) {
    const r = importGameJSON(bad);
    assert.equal(r.ok, false);
    assert.equal(r.errors[0].code, 'BAD_JSON');
    assert.equal(r.game, null);
  }
});

test('unknown keys stripped with warnings (top-level, entity, layer)', () => {
  const g = richGame();
  g.cheatMode = true;
  g.entities[2].teleport = 'yes';
  g.layers.secret = [1, 2, 3];
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal('cheatMode' in r.game, false);
  assert.equal('teleport' in r.game.entities[2], false);
  assert.equal('secret' in r.game.layers, false);
  assert.equal(r.warnings.filter((w) => w.code === 'STRIPPED_KEY').length, 3);
  assert.equal(gameHash(r.game), gameHash(richGame()));
});

test('schema-invalid import rejected with schema codes, game null', () => {
  const g = richGame();
  g.entities = g.entities.filter((e) => e.type !== 'start');
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, false);
  assert.equal(r.game, null);
  assert.ok(r.errors.some((e) => e.code === 'START_COUNT'));
});

test('props sanitisation: deep nesting dropped, primitives/arrays/1-level kept', () => {
  const g = richGame();
  g.entities[2].props = {
    value: 5,
    tags: ['a', 'b', { nested: 'in array object dropped at depth' }],
    style: { color: 'blue', font: { family: 'evil-deep' } },
    deep: { a: { b: { c: 1 } } },
  };
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  const props = r.game.entities[2].props;
  assert.equal(props.value, 5);
  assert.deepEqual(props.tags, ['a', 'b']); // object inside array dropped
  assert.deepEqual(props.style, { color: 'blue' }); // 2nd level dropped
  assert.deepEqual(props.deep, {}); // kept shell, inner dropped
  assert.ok(r.warnings.some((w) => w.code === 'DROPPED_VALUE'));
});

test('script strings in props stay inert plain strings, never executed', () => {
  const g = richGame();
  g.entities[3].props = { text: '<script>globalThis.pwned = true</script>' };
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal(typeof r.game.entities[3].props.text, 'string');
  assert.equal(globalThis.pwned, undefined);
});

test('function/undefined props dropped on export sanitisation', () => {
  const g = richGame();
  g.entities[2].props = { value: 5, onCollect: () => 'boom', missing: undefined };
  const exported = exportGameJSON(g);
  assert.equal(exported.ok, true);
  assert.ok(exported.warnings.some((w) => w.code === 'DROPPED_VALUE'));
  const r = importGameJSON(exported.text);
  assert.equal(r.ok, true);
  assert.deepEqual(r.game.entities[2].props, { value: 5 });
});

test('rules cap: >100 truncated, non-object rules dropped, non-array rules dropped', () => {
  const g = richGame();
  g.rules = Array.from({ length: 150 }, (_, i) => (
    { id: `r${i}`, when: { event: 'gameStart' }, then: { action: 'addScore', n: 1 } }
  ));
  let r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal(r.game.rules.length, 100);
  assert.ok(r.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'rules'));

  const okRule = { id: 'ok', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1 } };
  g.rules = [okRule, 'evil-string', 42, null, { id: 'bad', when: { event: 'nope' }, then: { action: 'winGame' } }];
  r = importGameJSON(JSON.stringify(g));
  assert.deepEqual(r.game.rules, [okRule]);
  assert.ok(r.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));

  g.rules = 'not-an-array';
  r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal('rules' in r.game, false);
});

test('name over 80 chars truncated with warning, import still ok', () => {
  const g = richGame();
  g.name = 'क'.repeat(120);
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal(r.game.name.length, 80);
  assert.ok(r.warnings.some((w) => w.code === 'TRUNCATED' && w.path === 'name'));
});

test('long prop strings truncated; import result re-exports identically', () => {
  const g = richGame();
  g.entities[3].props = { text: 'अ'.repeat(5000) };
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  // Task 291: signboard stored text display cap 280 par rukta
  // hai (pehle generic 1000); baaki prop string 1000 hi.
  assert.equal(r.game.entities[3].props.text.length, 280);
  const again = importGameJSON(exportGameJSON(r.game).text);
  assert.equal(gameHash(again.game), gameHash(r.game));
});
