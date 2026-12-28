// Wave 17 Task 150: security re-audit regression tests.
// Naye modules (tab-conflict, thumbnail, scorecard-tally, share-notice)
// par hostile input: prototype-key lang/theme/tile, peer/hello flood,
// vishaal message/naam/URL/record, storage throw/corruption, getter
// wale object, aur XSS surface (textContent hi, markup kabhi nahi).
// Findings + severity: docs/SECURITY-AUDIT-WAVE17.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createTabConflict,
  parseTabMessage,
  tabConflictLabels,
  tabConflictWarning,
  applyTabConflictWarning,
  MAX_TAB_MESSAGE_CHARS,
  MAX_TAB_PEERS,
  TAB_CONFLICT_LABELS,
} from '../src/tab-conflict.js';
import {
  sanitizeThumbnailName,
  thumbnailFilename,
  drawThumbnail,
} from '../src/thumbnail.js';
import {
  GATE_CRITERIA,
  MAX_TALLY_COUNT,
  normalizeTally,
  evaluateGate,
  saveTally,
  loadTally,
  clearTally,
  emptyTally,
} from '../src/scorecard-tally.js';
import { renderShareNotice, shareNoticeText, SHARE_NOTICES } from '../src/share-notice.js';

// ------------------------------------------------------------- tab-conflict
test('tab: prototype-key lang Hindi fallback, throw nahi', () => {
  for (const lang of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 42, null, {}]) {
    assert.equal(tabConflictLabels(lang), TAB_CONFLICT_LABELS.hi, String(lang));
    assert.match(tabConflictWarning(lang, 'x'), /दूसरे टैब/);
  }
});

test('tab: hostile gameName bidi/control saaf, 80 cap, markup text hi', () => {
  const warn = tabConflictWarning('en', '<img src=x onerror=alert(1)>\u202Eevil\u0007');
  assert.doesNotMatch(warn, /[\u0000-\u001f\u202a-\u202e]/);
  const huge = tabConflictWarning('hi', 'क'.repeat(100000));
  assert.ok(huge.length < 300, `banner bounded: ${huge.length}`);
  // Banner textContent se lagta hai: markup string bankar rehta hai.
  const el = { hidden: true, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const out = applyTabConflictWarning(el, { conflict: true }, '__proto__', '<script>alert(1)</script>');
  assert.equal(el.hidden, false);
  assert.ok(el.textContent.includes('<script>alert(1)</script>')); // inert text
  assert.equal(out.conflict, true);
  // Hostile element/state par null, throw nahi.
  const badEl = {};
  Object.defineProperty(badEl, 'hidden', { set() { throw new Error('x'); } });
  assert.equal(applyTabConflictWarning(badEl, true, 'hi', 'x'), null);
  const badState = {};
  Object.defineProperty(badState, 'conflict', { get() { throw new Error('x'); } });
  assert.equal(applyTabConflictWarning({ hidden: false, textContent: '' }, badState), null);
});

test('tab: vishaal raw message parse se pehle reject, getter object null', () => {
  const huge = JSON.stringify({ v: 1, type: 'ping', tabId: 't1', pad: 'A'.repeat(MAX_TAB_MESSAGE_CHARS) });
  assert.equal(parseTabMessage(huge), null);
  const ok = JSON.stringify({ v: 1, type: 'ping', tabId: 't1', projectId: 'p1', at: 5 });
  assert.equal(parseTabMessage(ok).tabId, 't1');
  const hostile = { v: 1, type: 'ping' };
  Object.defineProperty(hostile, 'tabId', { get() { throw new Error('x'); } });
  assert.equal(parseTabMessage(hostile), null);
  // Control/bidi wala id peer nahi banta.
  assert.equal(parseTabMessage({ v: 1, type: 'ping', tabId: 'a\u202Eb', at: 1 }), null);
  assert.equal({}.polluted, undefined);
});

function fakeChan() {
  const c = { posts: [], handler: null,
    postMessage(m) { c.posts.push(m); },
    addEventListener(t, f) { if (t === 'message') c.handler = f; },
    removeEventListener() {} };
  return c;
}

test('tab: peer flood cap par rukta hai, asli peer phir bhi dikhta hai', () => {
  const chan = fakeChan();
  let t = 1_000_000;
  const tabs = createTabConflict({
    channel: chan, storage: null, storageEvents: null,
    projectId: 'p1', heartbeatMs: 0, now: () => t,
  });
  tabs.start();
  for (let i = 0; i < 5000; i++) {
    chan.handler({ data: { v: 1, type: 'ping', tabId: 'flood-' + i, projectId: 'p1', at: t } });
  }
  assert.ok(tabs.state().peerCount <= MAX_TAB_PEERS, `peers ${tabs.state().peerCount}`);
  assert.equal(tabs.state().conflict, true);
  // Stale hone par flood saaf, naya asli peer jagah paata hai.
  t += 60_000;
  chan.handler({ data: { v: 1, type: 'ping', tabId: 'asli-tab', projectId: 'p1', at: t } });
  assert.deepEqual(tabs.state().peers, ['asli-tab']);
  tabs.stop();
});

test('tab: hello flood par here/presence-write throttle', () => {
  const chan = fakeChan();
  let writes = 0;
  const store = { getItem: () => null, setItem: () => { writes++; }, removeItem() {} };
  let t = 1_000_000;
  const tabs = createTabConflict({
    channel: chan, storage: store, storageEvents: null,
    projectId: 'p1', heartbeatMs: 0, now: () => t,
  });
  tabs.start();
  chan.posts.length = 0; writes = 0;
  for (let i = 0; i < 500; i++) {
    chan.handler({ data: { v: 1, type: 'hello', tabId: 'h' + i, projectId: 'p1', at: t } });
  }
  assert.equal(chan.posts.filter((m) => m.type === 'here').length, 4);
  assert.equal(writes, 4);
  // Throttle window ke baad agla hello phir jawab paata hai.
  t += 1001;
  chan.handler({ data: { v: 1, type: 'hello', tabId: 'naya', projectId: 'p1', at: t } });
  assert.equal(chan.posts.filter((m) => m.type === 'here').length, 5);
  tabs.stop();
});

test('tab: corrupt/vishaal presence value aur hostile opts crash nahi', () => {
  const store = {
    getItem: () => 'A'.repeat(1_000_000),
    setItem() {}, removeItem() {},
  };
  const tabs = createTabConflict({
    channel: null, storage: store, storageEvents: null,
    projectId: 'p1', heartbeatMs: 0,
  });
  assert.equal(tabs.start().conflict, false);
  tabs.heartbeat();
  tabs.stop();
  assert.doesNotThrow(() => createTabConflict(null).start());
  assert.doesNotThrow(() => createTabConflict({ channel: null, storage: null, storageEvents: null, heartbeatMs: 1, staleMs: 1e308, now: () => { throw new Error('ghadi'); } }).start());
});

// ------------------------------------------------------------- thumbnail
function fakeCtx() {
  const calls = [];
  return {
    calls, fillStyle: '', font: '', textAlign: '', textBaseline: '',
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    beginPath() {}, arc() {}, fill() { calls.push(['fill', this.fillStyle]); },
    moveTo() {}, lineTo() {}, closePath() {},
    fillText(text) { calls.push(['fillText', text]); },
  };
}

test('thumbnail: hostile theme/tile id par rang hamesha string', () => {
  for (const theme of ['__proto__', 'constructor', 'toString', 42]) {
    const ctx = fakeCtx();
    drawThumbnail(ctx, {
      name: 'x', width: 4, height: 1, settings: { theme },
      layers: { solid: ['__proto__', 'constructor', 'toString', 1] },
      entities: [],
    });
    for (const c of ctx.calls) {
      const color = c[c.length - 1];
      if (c[0] === 'fillRect' || c[0] === 'fill') {
        assert.equal(typeof color, 'string', `theme ${String(theme)} color ${String(color)}`);
      }
    }
  }
  assert.equal({}.polluted, undefined);
});

test('thumbnail: vishaal naam/URL bounded, filename getter-safe', () => {
  assert.ok(sanitizeThumbnailName(' '.repeat(500000) + 'abc').length <= 48);
  assert.ok(sanitizeThumbnailName('क'.repeat(500000)).length <= 48);
  const ctx = fakeCtx();
  const out = drawThumbnail(ctx, { name: 'x', width: 2, height: 2, layers: {}, entities: [] },
    { shareUrl: 'https://example.test/#g=' + 'A'.repeat(500000) });
  assert.equal(out.qr.drawn, false);
  assert.equal(out.qr.reason, 'too-large');
  const hostile = {};
  Object.defineProperty(hostile, 'name', { get() { throw new Error('x'); } });
  assert.equal(thumbnailFilename(hostile), 'kheluma-game-share.png');
  assert.doesNotMatch(thumbnailFilename({ name: '..\\..\\evil\u202E' }), /[/\\]/);
});

// ------------------------------------------------------------- scorecard
test('scorecard: gate criteria frozen, goalpost runtime par nahi badalta', () => {
  assert.ok(Object.isFrozen(GATE_CRITERIA));
  for (const c of GATE_CRITERIA) assert.ok(Object.isFrozen(c));
  assert.throws(() => { GATE_CRITERIA[0].target = 0; }, TypeError);
  assert.equal(evaluateGate({}).criteria[0].met, false);
});

test('scorecard: vishaal count cap, getter count 0, proto pollution nahi', () => {
  const tally = normalizeTally({ tried: 1e308, published: 999999999, shared: -5, returned: 2.9, paid: 'x' });
  assert.equal(tally.tried, MAX_TALLY_COUNT);
  assert.equal(tally.published, MAX_TALLY_COUNT);
  assert.equal(tally.shared, 0);
  assert.equal(tally.returned, 2);
  const hostile = { published: 7 };
  Object.defineProperty(hostile, 'tried', { get() { throw new Error('x'); } });
  assert.equal(normalizeTally(hostile).tried, 0);
  assert.equal(normalizeTally(hostile).published, 7);
  const store = {
    getItem: () => '{"version":1,"tally":{"__proto__":{"polluted":1},"tried":5}}',
    setItem() {}, removeItem() {},
  };
  assert.equal(loadTally(store).tried, 5);
  assert.equal({}.polluted, undefined);
});

test('scorecard: storage throw/corrupt/vishaal par sach, crash nahi', () => {
  const quota = { getItem: () => null, setItem() { throw new Error('quota'); }, removeItem() { throw new Error('denied'); } };
  assert.deepEqual(saveTally({ tried: 1 }, quota), { saved: false, reason: 'storage-error' });
  assert.deepEqual(clearTally(quota), { cleared: false, reason: 'storage-error' });
  const huge = { getItem: () => 'A'.repeat(1_000_000), setItem() {}, removeItem() {} };
  assert.deepEqual(loadTally(huge), emptyTally());
  const getterStore = {};
  Object.defineProperty(getterStore, 'getItem', { get() { throw new Error('x'); } });
  assert.deepEqual(loadTally(getterStore), emptyTally());
  assert.equal(saveTally({ tried: 1 }, getterStore).saved, false);
});

// ------------------------------------------------------------- share-notice
test('share-notice: prototype lang/context allowlist fallback', () => {
  for (const lang of ['__proto__', 'constructor', 'toString']) {
    assert.equal(shareNoticeText(lang), SHARE_NOTICES.hi.creator);
    assert.equal(shareNoticeText('en', lang), SHARE_NOTICES.en.creator);
  }
});

test('share-notice: hostile element/document par false, loop cap', () => {
  const el = { appendChild() {} };
  Object.defineProperty(el, 'ownerDocument', { get() { throw new Error('x'); } });
  assert.equal(renderShareNotice(el, 'hi'), false);
  // removeChild jo kuch na hataye: infinite loop nahi, textContent fallback.
  const stuck = {
    children: [{}, {}],
    get firstChild() { return this.children[0] ?? null; },
    removeChild() { /* kuch nahi hatata */ },
    appendChild(c) { this.appended = c; },
    set textContent(v) { this.children = []; this._t = v; },
    get textContent() { return this._t ?? ''; },
  };
  const doc = { createElement: () => ({ dataset: {}, setAttribute() {}, textContent: '' }) };
  const p = renderShareNotice(stuck, 'hi', 'creator', doc);
  assert.ok(p);
  assert.equal(stuck.appended, p);
});
