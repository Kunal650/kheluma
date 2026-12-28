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
  normalizeRuleLang,
  ruleParamDefs,
  ruleTargetChoices,
  defaultRuleParams,
  coerceRuleParams,
  validateRuleParams,
  updateRuleDraftParams,
  setWhenParams,
  setThenParams,
  collectRuleParams,
  ruleParamFormHTML,
  draftSentence,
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

// --- Wave 2 Task 34: rule builder param form ---

const ENTITIES = [
  { id: 'start-1', type: 'start' },
  { id: 'door-1', type: 'door' },
  { id: 'door-2', type: 'door' },
  { id: 'sw-1', type: 'switch' },
  { id: 'cp-1', type: 'checkpoint' },
  { id: 'coin-1', type: 'coin' },
];

test('Task34: param definitions carry ranges, defaults, targets, hinglish', () => {
  const [count] = ruleParamDefs('when', 'coinCollected');
  assert.deepEqual(
    { name: count.name, type: count.type, required: count.required,
      min: count.min, max: count.max, step: count.step, default: count.default },
    { name: 'count', type: 'int', required: false, min: 1, max: 999, step: 1, default: 3 },
  );
  assert.ok(count.labelHi && count.labelEn && count.labelHinglish);

  const [lives] = ruleParamDefs('then', 'addLife');
  assert.equal(lives.min, 1);
  assert.equal(lives.max, 5);
  assert.equal(lives.default, 1);
  const [seconds] = ruleParamDefs('event', 'timerBelow');
  assert.deepEqual([seconds.min, seconds.max, seconds.default], [1, 3600, 10]);
  const [score] = ruleParamDefs('action', 'addScore');
  assert.deepEqual([score.min, score.max, score.default], [1, 1000, 10]);

  const [door] = ruleParamDefs('then', 'openDoor');
  assert.equal(door.targetType, 'door');
  assert.equal(door.allowAny, false);
  assert.equal(door.required, true);
  const [anyDoor] = ruleParamDefs('when', 'doorOpened');
  assert.equal(anyDoor.targetType, 'door');
  assert.equal(anyDoor.allowAny, true);
  const [sound] = ruleParamDefs('then', 'playSound');
  assert.deepEqual(sound.options, RULE_SOUNDS);
  assert.equal(sound.default, 'coin');
  const textDefs = ruleParamDefs('then', 'showText');
  assert.ok(textDefs.every((d) => d.maxLength === 280));

  assert.deepEqual(ruleParamDefs('when', 'gameStart'), []);
  assert.deepEqual(ruleParamDefs('when', 'nope'), []);
  assert.deepEqual(ruleParamDefs('sideways', 'coinCollected'), []);
  // Defs are copies: mutating one must not poison the catalogue.
  count.max = 1;
  assert.equal(ruleParamDefs('when', 'coinCollected')[0].max, 999);
  // Every catalogue entry/param gained hinglish text.
  for (const entry of [...RULE_EVENTS, ...RULE_ACTIONS]) {
    assert.ok(entry.labelHinglish && entry.phraseHinglish, entry.id);
    for (const param of entry.params) assert.ok(param.labelHinglish, `${entry.id}.${param.name}`);
  }
});

test('Task34: defaults match Wave 1 tap-to-add; required target picks first entity', () => {
  assert.deepEqual(defaultRuleParams('when', 'coinCollected'), { count: 3 });
  assert.deepEqual(defaultRuleParams('when', 'timerBelow'), { seconds: 10 });
  assert.deepEqual(defaultRuleParams('when', 'scoreAtLeast'), { n: 5 });
  assert.deepEqual(defaultRuleParams('then', 'addScore'), { n: 10 });
  assert.deepEqual(defaultRuleParams('then', 'addLife'), { n: 1 });
  assert.deepEqual(defaultRuleParams('then', 'showText'), { textHi: 'शाबाश!' });
  assert.deepEqual(defaultRuleParams('then', 'playSound'), { name: 'coin' });
  assert.deepEqual(defaultRuleParams('when', 'doorOpened', { entities: ENTITIES }), {});
  assert.deepEqual(
    defaultRuleParams('then', 'openDoor', { entities: ENTITIES }), { doorId: 'door-1' });
  assert.deepEqual(defaultRuleParams('then', 'openDoor'), {});
  assert.deepEqual(defaultRuleParams('then', 'winGame'), {});
});

test('Task34: target choices come from entities/game/targets, deduped', () => {
  assert.deepEqual(ruleTargetChoices('door', ENTITIES),
    [{ value: 'door-1', label: 'door-1' }, { value: 'door-2', label: 'door-2' }]);
  assert.deepEqual(ruleTargetChoices('switch', { entities: ENTITIES }),
    [{ value: 'sw-1', label: 'sw-1' }]);
  assert.deepEqual(ruleTargetChoices('checkpoint', { game: { entities: ENTITIES } }),
    [{ value: 'cp-1', label: 'cp-1' }]);
  assert.deepEqual(
    ruleTargetChoices('door', { targets: { door: ['door-9', 'door-9', '../bad', { value: 'door-7', label: 'Peeche wala' }] } }),
    [{ value: 'door-9', label: 'door-9' }, { value: 'door-7', label: 'Peeche wala' }]);
  assert.deepEqual(ruleTargetChoices('door'), []);
  assert.deepEqual(ruleTargetChoices('door', { entities: [] }), []);
});

test('Task34: coerce clamps numeric params and reports every adjustment', () => {
  const low = coerceRuleParams('when', 'coinCollected', { count: '0' });
  assert.equal(low.ok, true);
  assert.deepEqual(low.params, { count: 1 });
  assert.deepEqual(low.clamped, [{ name: 'count', from: 0, to: 1, reason: 'range' }]);

  assert.deepEqual(coerceRuleParams('when', 'coinCollected', { count: 5000 }).params, { count: 999 });
  assert.deepEqual(coerceRuleParams('then', 'addLife', { n: '99' }).params, { n: 5 });
  assert.deepEqual(coerceRuleParams('when', 'timerBelow', { seconds: '99999' }).params, { seconds: 3600 });
  assert.deepEqual(coerceRuleParams('when', 'scoreAtLeast', { n: -4 }).params, { n: 1 });

  const rounded = coerceRuleParams('then', 'addScore', { n: '2.6' });
  assert.deepEqual(rounded.params, { n: 3 });
  assert.deepEqual(rounded.clamped, [{ name: 'n', from: 2.6, to: 3, reason: 'round' }]);

  const clean = coerceRuleParams('when', 'timerBelow', { seconds: ' 15 ' });
  assert.deepEqual(clean, { ok: true, params: { seconds: 15 }, errors: [], clamped: [] });
});

test('Task34: coerce validates required/unknown/sound/text params', () => {
  // Empty optional count = omitted (fire every coin, no Agar clause).
  assert.deepEqual(coerceRuleParams('when', 'coinCollected', { count: '' }).params, {});
  assert.deepEqual(coerceRuleParams('when', 'doorOpened', { doorId: ' ' }).params, {});

  const missing = coerceRuleParams('when', 'timerBelow', { seconds: '' });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((e) => e.code === 'MISSING_PARAM'));
  const nan = coerceRuleParams('then', 'addLife', { n: 'do' });
  assert.equal(nan.ok, false);
  assert.ok(nan.errors.some((e) => e.code === 'BAD_PARAM'));
  const unknown = coerceRuleParams('when', 'coinCollected', { count: 2, speed: 9 });
  assert.equal(unknown.ok, false);
  assert.ok(unknown.errors.some((e) => e.code === 'UNKNOWN_PARAM'));
  assert.equal(coerceRuleParams('then', 'playSound', { name: 'explosion' }).ok, false);
  assert.deepEqual(coerceRuleParams('then', 'playSound', { name: 'win' }).params, { name: 'win' });
  assert.equal(coerceRuleParams('when', 'nope', {}).errors[0].code, 'UNKNOWN_EVENT');
  assert.equal(coerceRuleParams('then', 'nope', {}).errors[0].code, 'UNKNOWN_ACTION');

  const long = coerceRuleParams('then', 'showText', { textHi: 'अ'.repeat(300) });
  assert.equal(long.ok, true);
  assert.equal(long.params.textHi.length, 280);
  assert.deepEqual(long.clamped, [{ name: 'textHi', from: 300, to: 280, reason: 'length' }]);
  assert.equal(coerceRuleParams('then', 'showText', { textHi: '<script>x</script>' }).ok, false);
  const emptyText = coerceRuleParams('then', 'showText', { textHi: ' ', textEn: '' });
  assert.equal(emptyText.ok, false);
  assert.ok(emptyText.errors.some((e) => e.code === 'MISSING_PARAM'));
});

test('Task34: target params validate against the game when context is given', () => {
  const ctx = { entities: ENTITIES };
  assert.deepEqual(coerceRuleParams('then', 'openDoor', { doorId: 'door-2' }, ctx).params,
    { doorId: 'door-2' });
  const bad = coerceRuleParams('then', 'openDoor', { doorId: 'door-9' }, ctx);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.code === 'UNKNOWN_TARGET'));
  // A switch id is not a door target.
  assert.equal(coerceRuleParams('then', 'openDoor', { doorId: 'sw-1' }, ctx).ok, false);
  // Without context, any id-shaped target is accepted (Wave 1 behaviour).
  assert.equal(coerceRuleParams('then', 'openDoor', { doorId: 'door-9' }).ok, true);
  // Strict validation: no clamping, same target rule.
  assert.equal(validateRuleParams('then', 'addLife', { n: 99 }).ok, false);
  assert.equal(validateRuleParams('then', 'addLife', { n: 3 }).ok, true);
  assert.equal(validateRuleParams('then', 'openDoor', { doorId: 'door-9' }, ctx).ok, false);
  assert.equal(validateRuleParams('when', 'coinCollected', { count: 5 }).ok, true);
});

test('Task34: draft param updates are immutable and sentence reflects params', () => {
  const draft = setThen(setWhen(createRuleDraft(), 'coinCollected'), 'addLife', { n: 1 });
  const res = setWhenParams(draft, { count: '5' }, { entities: ENTITIES });
  assert.equal(res.ok, true);
  assert.deepEqual(res.draft.when, { event: 'coinCollected', count: 5 });
  assert.equal(draft.when.count, undefined, 'original draft untouched');
  assert.equal(res.sentence, 'जब सिक्का मिले, अगर सिक्के 5 या ज़्यादा हों, तो 1 जान मिले');
  assert.equal(draftSentence(res.draft, 'hinglish'),
    'Jab sikka mile, agar sikke 5 ya zyada hon, toh 1 jaan mile');

  const lives = setThenParams(res.draft, { n: '99' }, { lang: 'en' });
  assert.equal(lives.ok, true);
  assert.deepEqual(lives.draft.then, { action: 'addLife', n: 5 });
  assert.deepEqual(lives.clamped, [{ name: 'n', from: 99, to: 5, reason: 'range' }]);
  assert.ok(lives.sentence.includes('add 5 lives'), lives.sentence);

  // Clearing the count removes the Agar clause.
  const cleared = updateRuleDraftParams(lives.draft, 'when', { count: '' });
  assert.equal(cleared.ok, true);
  assert.deepEqual(cleared.draft.when, { event: 'coinCollected' });
  assert.ok(!cleared.sentence.includes('अगर'), cleared.sentence);

  // Errors leave the draft unchanged; missing side is named.
  const bad = setThenParams(draft, { n: 'x' });
  assert.equal(bad.ok, false);
  assert.equal(bad.draft, draft);
  const noSide = updateRuleDraftParams(createRuleDraft(), 'when', { count: 2 });
  assert.equal(noSide.ok, false);
  assert.equal(noSide.errors[0].code, 'MISSING_WHEN');
  assert.equal(draftSentence(createRuleDraft()), '');

  // End to end: coerced draft stores and fires.
  const { ok, rule } = draftToRule(lives.draft, 'five-coins-life');
  assert.equal(ok, true);
  assert.deepEqual(rule.when, { event: 'coinCollected', count: 5 });
  assert.deepEqual(rule.then, { action: 'addLife', n: 5 });
});

test('Task34: param form HTML renders inputs/selects per lang, escaped', () => {
  const coin = ruleParamFormHTML('when', 'coinCollected', { lang: 'hi' });
  assert.ok(coin.includes('type="number"'));
  assert.ok(coin.includes('min="1" max="999" step="1"'));
  assert.ok(coin.includes('value="3"'));
  assert.ok(coin.includes('data-rule-side="when" data-rule-param="count"'));
  assert.ok(coin.includes('कुल सिक्के कम से कम'));
  assert.ok(coin.includes('1–999 · खाली = हर बार'));

  const coinHinglish = ruleParamFormHTML('when', 'coinCollected',
    { lang: 'hinglish', values: { count: 7 } });
  assert.ok(coinHinglish.includes('Kul sikke kam se kam'));
  assert.ok(coinHinglish.includes('value="7"'));
  assert.ok(coinHinglish.includes('khaali = har baar'));

  const door = ruleParamFormHTML('then', 'openDoor',
    { lang: 'en', entities: ENTITIES, values: { doorId: 'door-2' } });
  assert.ok(door.includes('<select'));
  assert.ok(door.includes('<option value="door-1">door-1</option>'));
  assert.ok(door.includes('<option value="door-2" selected>door-2</option>'));
  assert.ok(!door.includes('value="sw-1"'), 'only doors are door targets');

  const anyDoor = ruleParamFormHTML('when', 'doorOpened', { lang: 'hi', entities: ENTITIES });
  assert.ok(anyDoor.includes('<option value="" selected>कोई भी</option>'));

  const sound = ruleParamFormHTML('then', 'playSound', { lang: 'hinglish' });
  assert.ok(sound.includes('<option value="coin" selected>Sikka</option>'));
  assert.ok(sound.includes('Kaun-si awaaz'));

  const text = ruleParamFormHTML('then', 'showText',
    { lang: 'hi', values: { textHi: '<b>"x"</b>' } });
  assert.ok(text.includes('maxlength="280"'));
  assert.ok(!text.includes('value="<b>'));
  assert.ok(text.includes('&lt;b&gt;&quot;x&quot;&lt;/b&gt;'));

  assert.equal(ruleParamFormHTML('when', 'gameStart'), '');
  assert.equal(ruleParamFormHTML('when', 'nope'), '');
  assert.ok(!coin.includes('onclick'), 'no inline handlers');
});

test('Task34: collectRuleParams reads form controls or plain objects', () => {
  const inputs = [
    { dataset: { ruleParam: 'count' }, value: '5' },
    { dataset: { ruleParam: 'doorId' }, value: 'door-1' },
    { name: 'ignored-no-dataset', value: 'x' },
    null,
  ];
  assert.deepEqual(collectRuleParams(inputs),
    { count: '5', doorId: 'door-1', 'ignored-no-dataset': 'x' });
  assert.deepEqual(collectRuleParams({ count: '2' }), { count: '2' });
  assert.deepEqual(collectRuleParams(null), {});
  // Collected values feed straight into coerce.
  const raw = collectRuleParams([{ dataset: { ruleParam: 'count' }, value: '0' }]);
  assert.deepEqual(coerceRuleParams('when', 'coinCollected', raw).params, { count: 1 });
});

test('Task34: hinglish sentences reflect params; unknown lang falls back to Hindi', () => {
  assert.equal(normalizeRuleLang('hinglish'), 'hinglish');
  assert.equal(normalizeRuleLang('fr'), 'hi');
  const rule = {
    id: 'r-hinglish',
    when: { event: 'timerBelow', seconds: 10 },
    then: { action: 'showText', textHi: 'जल्दी करो!', textEn: 'Hurry!' },
  };
  assert.equal(ruleSentence(rule, 'hinglish'),
    'Jab samay 10 second se kam bache toh sandesh dikhe: "जल्दी करो!"');
  assert.equal(ruleSentence(rule, 'fr'), ruleSentence(rule, 'hi'));
  const card = ruleCardHTML(
    { id: 'c1', when: { event: 'coinCollected', count: 3 }, then: { action: 'openDoor', doorId: 'door-1' } },
    'hinglish',
  );
  assert.ok(card.includes('Jab sikka mile'));
  assert.ok(card.includes('agar sikke 3 ya zyada hon'));
  assert.ok(card.includes('toh darwaza khule (door-1)'));
});
