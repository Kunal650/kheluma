// Tasks 15+16 tests: Jab/Agar/Toh builder, validation gate, interpreter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RULE_EVENTS,
  RULE_ACTIONS,
  RULE_SOUNDS,
  MAX_RULES,
  validateRules,
  createRuleDraft,
  setWhen,
  setThen,
  draftToRule,
  ruleSentence,
  ruleCardHTML,
  createRuleEngine,
} from '../src/rules.js';

const freshState = () => ({
  score: 0,
  lives: 3,
  openedDoors: new Set(),
  won: false,
  dead: false,
  pendingText: null,
  pendingSound: null,
});

const coinDoorRule = () => {
  const draft = setThen(
    setWhen(createRuleDraft(), 'coinCollected'),
    'openDoor',
    { doorId: 'door-1' },
  );
  const { ok, rule, errors } = draftToRule(draft, 'coin-door');
  assert.equal(ok, true, JSON.stringify(errors));
  return rule;
};

test('catalogues cover the whitelisted events, actions and sounds', () => {
  assert.deepEqual(
    RULE_EVENTS.map((e) => e.id),
    ['coinCollected', 'keyCollected', 'doorOpened', 'switchPressed',
     'checkpointReached', 'enemyStomped', 'timerBelow', 'scoreAtLeast', 'gameStart'],
  );
  assert.deepEqual(
    RULE_ACTIONS.map((a) => a.id),
    ['openDoor', 'closeDoor', 'addScore', 'addLife', 'showText',
     'winGame', 'loseGame', 'playSound'],
  );
  assert.deepEqual(RULE_SOUNDS, ['jump', 'coin', 'door', 'win', 'lose', 'tap']);
  for (const entry of [...RULE_EVENTS, ...RULE_ACTIONS]) {
    assert.ok(entry.labelHi && entry.labelEn, entry.id);
    assert.ok(Array.isArray(entry.params), entry.id);
  }
  // Agar condition phrasing exists where a threshold param exists.
  for (const id of ['coinCollected', 'enemyStomped', 'timerBelow', 'scoreAtLeast']) {
    const entry = RULE_EVENTS.find((e) => e.id === id);
    assert.match(entry.conditionHi, /^अगर /);
    assert.match(entry.conditionEn, /^if /);
  }
});

test('acceptance: builder API alone builds Jab coin mile Toh door khule', () => {
  const rule = coinDoorRule();
  assert.deepEqual(rule, {
    id: 'coin-door',
    when: { event: 'coinCollected' },
    then: { action: 'openDoor', doorId: 'door-1' },
  });
  assert.equal(validateRules([rule]).ok, true);

  const engine = createRuleEngine([rule]);
  assert.equal(engine.ok, true);
  const state = freshState();
  const applied = engine.fire('coinCollected', { coins: 1 }, state);
  assert.deepEqual(applied, [{ ruleId: 'coin-door', action: 'openDoor', doorId: 'door-1' }]);
  assert.ok(state.openedDoors.has('door-1'));
});

test('builder is pure and reports incomplete drafts', () => {
  const empty = createRuleDraft();
  const withWhen = setWhen(empty, 'gameStart');
  assert.equal(empty.when, null);
  assert.deepEqual(withWhen.when, { event: 'gameStart' });

  const incomplete = draftToRule(withWhen);
  assert.equal(incomplete.ok, false);
  assert.equal(incomplete.rule, null);
  assert.ok(incomplete.errors.some((e) => e.code === 'MISSING_THEN'));

  const bad = draftToRule(setThen(withWhen, 'addScore', { n: 5000 }));
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.code === 'BAD_PARAM'));

  const auto = draftToRule(setThen(withWhen, 'winGame'));
  assert.equal(auto.ok, true);
  assert.match(auto.rule.id, /^rule-\d+$/);
});

test('ruleSentence speaks Jab/Agar/Toh in Hindi and English', () => {
  const rule = coinDoorRule();
  assert.equal(ruleSentence(rule, 'hi'), 'जब सिक्का मिले तो दरवाज़ा खुले (door-1)');
  assert.equal(ruleSentence(rule, 'en'), 'When a coin is collected, open the door (door-1)');

  const threshold = {
    id: 'r2',
    when: { event: 'coinCollected', count: 5 },
    then: { action: 'addScore', n: 50 },
  };
  assert.equal(
    ruleSentence(threshold, 'hi'),
    'जब सिक्का मिले, अगर सिक्के 5 या ज़्यादा हों, तो 50 अंक मिलें',
  );
  assert.equal(
    ruleSentence(threshold, 'en'),
    'When a coin is collected, if coins reach 5 or more, add 50 points',
  );

  const timer = {
    id: 'r3',
    when: { event: 'timerBelow', seconds: 10 },
    then: { action: 'showText', textHi: 'जल्दी करो!', textEn: 'Hurry!' },
  };
  assert.equal(ruleSentence(timer, 'hi'), 'जब समय 10 सेकंड से कम बचे तो संदेश दिखे: "जल्दी करो!"');
  assert.equal(ruleSentence({ id: 'x', when: { event: 'nope' }, then: { action: 'winGame' } }), '');
});

test('ruleCardHTML escapes rule text', () => {
  const rule = {
    id: 'r-xss',
    when: { event: 'gameStart' },
    then: { action: 'showText', textHi: '<img src=x onerror=alert(1)>' },
  };
  const html = ruleCardHTML(rule, 'hi');
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('&lt;img'));
  assert.match(html, /class="rule-jab"/);
  assert.match(html, /class="rule-toh"/);
  assert.match(html, /data-rule-id="r-xss"/);
  assert.equal(ruleCardHTML({ when: { event: 'nope' }, then: { action: 'winGame' } }), '');
});

test('interpreter adds score/lives, shows text, plays sound, wins and loses', () => {
  const rules = [
    { id: 'a', when: { event: 'keyCollected' }, then: { action: 'addScore', n: 100 } },
    { id: 'b', when: { event: 'checkpointReached' }, then: { action: 'addLife', n: 1 } },
    { id: 'c', when: { event: 'switchPressed', switchId: 'sw-1' }, then: { action: 'playSound', name: 'tap' } },
    { id: 'd', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'शुरू!', textEn: 'Start!' } },
    { id: 'e', when: { event: 'scoreAtLeast', n: 100 }, then: { action: 'winGame' } },
    { id: 'f', when: { event: 'timerBelow', seconds: 5 }, then: { action: 'loseGame' } },
  ];
  const engine = createRuleEngine(rules);
  assert.equal(engine.ok, true, JSON.stringify(engine.errors));
  const state = freshState();

  engine.fire('gameStart', {}, state);
  assert.deepEqual(state.pendingText, { textHi: 'शुरू!', textEn: 'Start!' });

  engine.fire('keyCollected', {}, state);
  assert.equal(state.score, 100);

  engine.fire('checkpointReached', { checkpointId: 'cp-9' }, state);
  assert.equal(state.lives, 4);

  // Switch filter: wrong switch does not fire, right switch does.
  assert.deepEqual(engine.fire('switchPressed', { switchId: 'sw-2' }, state), []);
  engine.fire('switchPressed', { switchId: 'sw-1' }, state);
  assert.equal(state.pendingSound, 'tap');

  engine.fire('scoreAtLeast', { score: state.score }, state);
  assert.equal(state.won, true);

  engine.fire('timerBelow', { timeLeft: 3 }, state);
  assert.equal(state.dead, true);
});

test('closeDoor removes from openedDoors; event rules fire per event', () => {
  const rules = [
    { id: 'open', when: { event: 'doorOpened' }, then: { action: 'addScore', n: 10 } },
    { id: 'shut', when: { event: 'switchPressed' }, then: { action: 'closeDoor', doorId: 'door-1' } },
  ];
  const engine = createRuleEngine(rules);
  const state = freshState();
  state.openedDoors.add('door-1');
  engine.fire('doorOpened', { doorId: 'door-1' }, state);
  engine.fire('doorOpened', { doorId: 'door-2' }, state);
  assert.equal(state.score, 20);
  engine.fire('switchPressed', {}, state);
  assert.equal(state.openedDoors.has('door-1'), false);
});

test('threshold rules fire once until reset; plain event rules repeat', () => {
  const rules = [
    { id: 'five-coins', when: { event: 'coinCollected', count: 5 }, then: { action: 'openDoor', doorId: 'door-1' } },
    { id: 'each-coin', when: { event: 'coinCollected' }, then: { action: 'addScore', n: 1 } },
    { id: 'rich', when: { event: 'scoreAtLeast', n: 3 }, then: { action: 'addLife', n: 1 } },
  ];
  const engine = createRuleEngine(rules);
  const state = freshState();

  engine.fire('coinCollected', { coins: 4 }, state);
  assert.equal(state.openedDoors.has('door-1'), false);
  engine.fire('coinCollected', { coins: 5 }, state);
  assert.equal(state.openedDoors.has('door-1'), true);
  state.openedDoors.delete('door-1');
  const again = engine.fire('coinCollected', { coins: 6 }, state);
  assert.equal(state.openedDoors.has('door-1'), false, 'threshold rule must not refire');
  assert.deepEqual(again.map((a) => a.ruleId), ['each-coin']);
  assert.equal(state.score, 3);

  engine.fire('scoreAtLeast', { score: 3 }, state);
  engine.fire('scoreAtLeast', { score: 9 }, state);
  assert.equal(state.lives, 4, 'score threshold fires once');

  engine.reset();
  engine.fire('coinCollected', { coins: 5 }, state);
  assert.equal(state.openedDoors.has('door-1'), true, 'reset re-arms threshold rules');
});

test('validateRules rejects malformed and malicious rule sets', () => {
  const cases = [
    ['non-array', 'nope', 'NOT_ARRAY'],
    ['undefined', undefined, 'NOT_ARRAY'],
    ['too many', Array.from({ length: MAX_RULES + 1 }, (_, i) => ({
      id: `r${i}`, when: { event: 'gameStart' }, then: { action: 'winGame' },
    })), 'TOO_MANY_RULES'],
    ['unknown action runCode', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'runCode', code: 'x' } }], 'UNKNOWN_ACTION'],
    ['unknown event', [{ id: 'a', when: { event: 'onClick' }, then: { action: 'winGame' } }], 'UNKNOWN_EVENT'],
    ['script text', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'showText', textHi: '<script>alert(1)</script>' } }], 'DANGEROUS_STRING'],
    ['javascript url', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'showText', textEn: 'javascript:alert(1)' } }], 'DANGEROUS_STRING'],
    ['onerror text', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'showText', textEn: 'x onerror=alert(1)' } }], 'DANGEROUS_STRING'],
    ['oversize text', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'अ'.repeat(281) } }], 'TEXT_TOO_LONG'],
    ['addScore too big', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'addScore', n: 1001 } }], 'BAD_PARAM'],
    ['addLife zero', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'addLife', n: 0 } }], 'BAD_PARAM'],
    ['fractional count', [{ id: 'a', when: { event: 'coinCollected', count: 2.5 }, then: { action: 'winGame' } }], 'BAD_PARAM'],
    ['string count', [{ id: 'a', when: { event: 'coinCollected', count: '5' }, then: { action: 'winGame' } }], 'BAD_PARAM'],
    ['missing doorId', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'openDoor' } }], 'MISSING_PARAM'],
    ['bad doorId', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'openDoor', doorId: '../etc' } }], 'BAD_PARAM'],
    ['bad sound', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'playSound', name: 'explosion' } }], 'BAD_PARAM'],
    ['extra param', [{ id: 'a', when: { event: 'gameStart', speed: 9 }, then: { action: 'winGame' } }], 'UNKNOWN_PARAM'],
    ['extra rule key', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'winGame' }, run: 'x' }], 'UNKNOWN_KEY'],
    ['duplicate id', [
      { id: 'a', when: { event: 'gameStart' }, then: { action: 'winGame' } },
      { id: 'a', when: { event: 'gameStart' }, then: { action: 'loseGame' } },
    ], 'DUPLICATE_ID'],
    ['empty showText', [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'showText' } }], 'MISSING_PARAM'],
  ];
  for (const [name, rules, code] of cases) {
    const result = validateRules(rules);
    assert.equal(result.ok, false, name);
    assert.ok(result.errors.some((e) => e.code === code), `${name}: expected ${code}, got ${JSON.stringify(result.errors)}`);
  }
  assert.deepEqual(validateRules([]), { ok: true, errors: [] });
});

test('validateRules rejects __proto__ and constructor keys anywhere', () => {
  const protoRule = JSON.parse(
    '{"id":"a","when":{"event":"gameStart"},"then":{"action":"winGame"},"__proto__":{"polluted":true}}',
  );
  const result = validateRules([protoRule]);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'FORBIDDEN_KEY'));
  assert.equal({}.polluted, undefined);

  const nested = JSON.parse(
    '{"id":"a","when":{"event":"coinCollected","count":1},"then":{"action":"showText","textHi":"hi","constructor":{"x":1}}}',
  );
  assert.ok(validateRules([nested]).errors.some((e) => e.code === 'FORBIDDEN_KEY'));
});

test('engine refuses an invalid rule set: fire is a no-op', () => {
  const malicious = [
    { id: 'good', when: { event: 'coinCollected' }, then: { action: 'addScore', n: 10 } },
    { id: 'evil', when: { event: 'coinCollected' }, then: { action: 'runCode', code: 'steal()' } },
  ];
  const engine = createRuleEngine(malicious);
  assert.equal(engine.ok, false);
  assert.ok(engine.errors.length > 0);
  const state = freshState();
  assert.deepEqual(engine.fire('coinCollected', { coins: 1 }, state), []);
  assert.equal(state.score, 0, 'even the valid-looking rule must not run');
});

test('engine deep-copies rules so later mutation cannot inject actions', () => {
  const rules = [{ id: 'a', when: { event: 'gameStart' }, then: { action: 'addScore', n: 5 } }];
  const engine = createRuleEngine(rules);
  rules[0].then.action = 'winGame';
  rules.push({ id: 'b', when: { event: 'gameStart' }, then: { action: 'loseGame' } });
  const state = freshState();
  engine.fire('gameStart', {}, state);
  assert.equal(state.score, 5);
  assert.equal(state.won, false);
  assert.equal(state.dead, false);
});

test('rules.js and signboard.js contain no dynamic code execution calls', () => {
  for (const file of ['../src/rules.js', '../src/signboard.js']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.ok(!source.includes('eval('), file);
    assert.ok(!source.includes('Function('), file);
  }
});
