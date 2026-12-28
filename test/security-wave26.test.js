// Wave 26 Task 195: security re-audit regression tests.
// Har fix ke liye kam se kam ek hostile case; board/ledger nahi chhua.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createEmptyGame, validateGame, MAX_JSON_BYTES } from '../src/schema.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { createProjectStore, MAX_LISTED_PROJECTS } from '../src/storage.js';
import { parseDraft, parseSessionFlag } from '../src/draft-recovery.js';
import { createTutorialProgress } from '../src/tutorial-progress.js';
import { readBackupState } from '../src/backup-reminder.js';
import { loadFeedback, validateFeedback } from '../src/feedback.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('validateGame: vishaal naam par stringify amplification nahi', () => {
  const g = createEmptyGame({});
  g.name = 'x'.repeat(20_000_000);
  const t = Date.now();
  const r = validateGame(g);
  assert.ok(Date.now() - t < 1000, 'huge name validate slow');
  assert.deepEqual(r.errors.map((e) => e.code), ['BAD_NAME']);
});

test('validateGame: vishaal props string TOO_LARGE, bina bada stringify', () => {
  const g = createEmptyGame({});
  g.entities[0].props = { blob: 'x'.repeat(MAX_JSON_BYTES + 1) };
  const t = Date.now();
  const r = validateGame(g);
  assert.ok(Date.now() - t < 1000);
  assert.ok(r.errors.some((e) => e.code === 'TOO_LARGE'));
});

function exportWith(code = '', css = 'a{}', game = createEmptyGame({})) {
  const mods = {};
  for (const m of EXPORT_REQUIRED_MODULES) mods[m] = 'export const x = 1;';
  mods.sim = `export const x = 1; ${code}`;
  return buildExportHtml(game, { css, jsModules: mods });
}

test('export: external-load bypass constructs reject', () => {
  for (const code of [
    'new Audio("https://evil.example/a.mp3").play();',
    'const s = document.createElement("script"); s["sr" + "c"] = "https://evil.example/x.js";',
    'window.open("https://evil.example/");',
    'location.assign("https://evil.example/");',
    'document.body.innerHTML = "<form action=https://evil.example></form>";',
    'document.head.innerHTML = "<meta http-equiv=refresh content=0;url=https://evil.example>";',
  ]) {
    const out = exportWith(code);
    assert.equal(out.ok, false, code);
    assert.equal(out.errors[0].code, 'EXPORT_EXTERNAL_REF', code);
  }
  const cssOut = exportWith('', 'a{background:image-set("https://evil.example/i.png" 1x)}');
  assert.equal(cssOut.ok, false);
});

test('export: CSP meta hai, hostile naam title/JSON mein inert', () => {
  const g = createEmptyGame({});
  g.name = '</title><script>alert(1)</script>';
  g.entities.push({
    id: 'sign-1', type: 'signboard', x: 2, y: 2,
    props: { textHi: '</script><img src=x onerror=alert(1)>' },
  });
  const out = exportWith('', 'a{}', g);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.match(out.html, /Content-Security-Policy" content="default-src 'none';/);
  assert.match(out.html, /connect-src 'none'/);
  assert.ok(!out.html.includes('</title><script>alert(1)'));
  assert.ok(!out.html.includes('</script><img'));
  assert.equal(out.externalRequests, 0);
});

test('share: script/data/protocol-relative base reject, https/relative ok', () => {
  const g = createEmptyGame({});
  for (const base of [
    'javascript:alert(1)//', 'data:text/html,<script>1</script>',
    '//evil.example/kheluma/', 'vbscript:x', 'JaVaScRiPt:alert(1)',
  ]) {
    const r = encodeShareLink(g, base);
    assert.equal(r.ok, false, base);
    assert.equal(r.errors[0].code, 'SHARE_BAD_BASE', base);
  }
  for (const base of ['', 'index.html', '/kheluma/', 'https://example.test/kheluma/', 'file:///tmp/kheluma/index.html']) {
    assert.equal(encodeShareLink(g, base).ok, true, base);
  }
});

test('share decode: mutated hostile links throw nahi karte', () => {
  const link = encodeShareLink(createEmptyGame({}), 'https://example.test/');
  let seed = 42;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) | 0, (seed >>> 0) / 2 ** 32);
  for (let i = 0; i < 500; i++) {
    const s = link.url.split('');
    const j = 25 + Math.floor(rnd() * (s.length - 25));
    s[j] = String.fromCharCode(33 + Math.floor(rnd() * 90));
    const r = decodeShareHash(s.join('')); // throw = test fail
    assert.equal(typeof r.ok, 'boolean');
  }
});

test('storage: planted records ki bheed list cap ke andar', async () => {
  const backing = new Map();
  for (let i = 0; i < MAX_LISTED_PROJECTS + 100; i++) {
    backing.set(`p-${i}`, { id: `p-${i}`, name: 'x', updatedAt: i, game: null });
  }
  const store = createProjectStore({ indexedDB: null, backing });
  const list = await store.listProjects();
  assert.equal(list.length, MAX_LISTED_PROJECTS);
  await assert.rejects(
    () => store.saveProject(createEmptyGame({})),
    (e) => e.code === 'PROJECT_LIMIT',
  );
});

test('localStorage: vishaal planted record parse se pehle reject', () => {
  const huge = 'x'.repeat(1_000_000);
  assert.equal(parseDraft(huge), null);
  assert.equal(parseSessionFlag(huge), null);
  const store = new Map([['k', huge]]);
  const tut = createTutorialProgress({
    storage: { get: (k) => store.get(k), set: () => {}, delete: () => {} },
    levelIds: ['a'], key: 'k',
  });
  assert.equal(tut.summary().done, 0);
  const ls = { getItem: () => huge };
  assert.deepEqual(readBackupState(ls), { dismissed: false, lastBackup: '' });
  assert.equal(loadFeedback({
    getItem: () => huge, setItem: () => {}, removeItem: () => {},
  }), null);
});

test('backup/feedback: lambi fingerprint/text amplification band', () => {
  const raw = JSON.stringify({ v: 1, dismissed: false, lastBackup: 'x'.repeat(5000) });
  assert.equal(readBackupState({ getItem: () => raw }).lastBackup, '');
  const r = validateFeedback({ rating: 5, easy: ' '.repeat(100_000), returnAgain: true });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.code === 'too-long'));
});

test('index CSP + app import size guard + sw bandish maujood', () => {
  const index = read('index.html');
  assert.match(index, /Content-Security-Policy" content="default-src 'self'; script-src 'self';/);
  assert.match(index, /object-src 'none'; base-uri 'none'; form-action 'none'/);
  const app = read('src/app.js');
  assert.match(app, /file\.size > MAX_JSON_BYTES/);
  const sw = read('sw.js');
  assert.match(sw, /SCOPE_PATH/);
  assert.match(sw, /content-length/);
  assert.match(sw, /src\.pathname\.startsWith\(SCOPE_PATH\)/);
});

test('repo mein secret/personal-key pattern nahi', () => {
  const patterns = [
    /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/,
    /sk-(?:ant-)?[A-Za-z0-9-]{24,}/, /AKIA[0-9A-Z]{16}/,
    /AIza[0-9A-Za-z_-]{30,}/, /xox[baprs]-[A-Za-z0-9-]{10,}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  ];
  const skip = new Set(['.git', 'node_modules']);
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const p = `${dir}/${name}`;
      if (statSync(p).isDirectory()) { walk(p); continue; }
      assert.ok(!/\.env($|\.)|\.(pem|key)$|^id_rsa/.test(name), `secret file: ${p}`);
      if (!/\.(js|mjs|html|md|json|css|svg|webmanifest|yml|yaml|txt|srt)$/.test(name)) continue;
      const text = readFileSync(p, 'utf8');
      for (const re of patterns) assert.ok(!re.test(text), `${re} in ${p}`);
    }
  };
  walk(new URL('.', root).pathname.replace(/\/$/, ''));
});
