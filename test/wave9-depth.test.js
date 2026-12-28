// Wave 9 pilot-serving depth (Tasks 101-103, 105, 108-110 PASS;
// 104 multi-level, 106 power-ups, 107 magnet/heart DEFERRED by co-boss
// gate — scope expansion before pilot proof, not counted).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame, validateGame, THEME_IDS, MUSIC_IDS } from '../src/schema.js';
import { createSim, stepSim, hudText, endTextFor } from '../src/sim.js';
import { drawGame, THEMES, themeFor } from '../src/renderer.js';
import { createSfx, MUSIC_LOOPS, MUSIC_LOOP_IDS, loopDurationSec, midiToFreq } from '../src/sfx.js';
import { createEditor, ENTITY_PALETTE, LEVEL_SIZES, resizeGame, setGameSetting, placeEntity, undo } from '../src/editor.js';
import { validateLevel } from '../src/validator.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES, templatePreview } from '../src/templates.js';
import { exportGameJSON, importGameJSON } from '../src/transfer.js';

function fakeCtx() {
  const calls = [];
  return {
    calls, fillStyle: '', strokeStyle: '', lineWidth: 1,
    fillRect: (...a) => calls.push(['rect', ...a]),
    beginPath() {}, arc: (...a) => calls.push(['arc', ...a]),
    fill() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {},
    save() {}, restore() {}, translate() {}, setTransform() {},
  };
}
function baseGame(settings = {}) {
  const g = createEmptyGame({ name: 'Wave9', width: 20, height: 12 });
  g.settings = { lives: 3, ...settings };
  return g;
}
function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8');
  }
  return { css: readFileSync(new URL('../styles.css', import.meta.url), 'utf8'), jsModules };
}

// Task 101 themes
test('101: 4 themes valid in schema, bad theme rejected', () => {
  assert.deepEqual(THEME_IDS, ['gali', 'haveli', 'mela', 'pahad']);
  for (const theme of THEME_IDS) assert.equal(validateGame(baseGame({ theme })).ok, true, theme);
  assert.equal(validateGame(baseGame({ theme: 'space' })).ok, false);
});
test('101: each theme renders differently, default gali', () => {
  const seen = new Set();
  for (const theme of THEME_IDS) {
    const ctx = fakeCtx();
    drawGame(ctx, baseGame({ theme }), null, { w: 640, h: 384 }, { edit: true });
    assert.ok(ctx.calls.length > 20, theme);
    seen.add(JSON.stringify(ctx.calls.slice(0, 30)));
  }
  assert.equal(seen.size, 4);
  assert.equal(themeFor({}).id, 'gali');
  assert.equal(themeFor({ settings: { theme: 'junk' } }).id, 'gali');
  for (const t of Object.values(THEMES)) assert.ok(t.labelHi && t.labelEn && t.sky);
});

// Task 102 music
test('102: 3 original loops, valid ids, sane durations/freqs', () => {
  assert.equal(MUSIC_LOOP_IDS.length, 3);
  for (const id of MUSIC_LOOP_IDS) {
    assert.ok(MUSIC_IDS.includes(id));
    const loop = MUSIC_LOOPS[id];
    assert.ok(loop.labelHi && loop.bpm >= 60 && loop.bpm <= 160);
    assert.ok(loopDurationSec(loop) > 3 && loopDurationSec(loop) < 30);
    for (const [midi, beats] of [...loop.notes, ...loop.bass]) {
      assert.ok(midi >= 36 && midi <= 96 && beats > 0);
      assert.ok(midiToFreq(midi) > 50 && midiToFreq(midi) < 2500);
    }
    assert.equal(validateGame(baseGame({ music: id, musicVolume: 0.5 })).ok, true);
  }
  assert.equal(validateGame(baseGame({ music: 'filmi' })).ok, false);
  assert.equal(validateGame(baseGame({ musicVolume: 2 })).ok, false);
});
test('102: music player schedules notes, volume+mute stop it (fake ctx)', () => {
  let oscCount = 0;
  const ctx = {
    currentTime: 0, state: 'running', destination: {},
    createOscillator: () => { oscCount++; return { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; },
    createGain: () => ({ gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }),
    resume: async () => {},
  };
  const sfx = createSfx({ contextFactory: () => ctx, storage: null });
  assert.equal(sfx.startMusic('mela-dhun', 0.8), true);
  assert.equal(sfx.musicPlaying(), 'mela-dhun');
  assert.ok(oscCount >= 10);
  assert.equal(sfx.setMusicVolume(0.2), 0.2);
  sfx.setMuted(true);
  assert.equal(sfx.musicPlaying(), null);
  assert.equal(sfx.startMusic('mela-dhun'), false); // muted
  sfx.setMuted(false);
  assert.equal(sfx.startMusic('unknown'), false);
  sfx.stopMusic();
});

// Task 103 sizes
test('103: chhota/beech/bada resize preserves tiles, clamps start/goal, undo works', () => {
  assert.deepEqual(LEVEL_SIZES.map((z) => z.id), ['chhota', 'beech', 'bada']);
  const ed = createEditor(baseGame());
  ed.game.layers.solid[5 * 20 + 5] = 3;
  placeEntity(ed, 'coin', 19, 10);
  const r = resizeGame(ed, 'bada');
  assert.equal(r.ok, true);
  assert.equal(ed.game.width, 48); assert.equal(ed.game.height, 16);
  assert.equal(ed.game.layers.solid[5 * 48 + 5], 3);
  assert.equal(validateGame(ed.game).ok, true);
  const r2 = resizeGame(ed, 'chhota');
  assert.equal(r2.ok, true);
  assert.equal(validateGame(ed.game).ok, true);
  assert.ok(ed.game.entities.some((e) => e.type === 'start'));
  assert.ok(ed.game.entities.some((e) => e.type === 'goal'));
  assert.equal(resizeGame(ed, 'huge').ok, false);
  assert.equal(undo(ed), true);
  assert.equal(ed.game.width, 48);
});

// Task 105 enemy variants
function variantGame(variant) {
  const g = baseGame();
  g.entities.push({ id: 'enemy-1', type: 'enemy', x: 10, y: 10, props: { variant, range: 3, speed: 60 } });
  return g;
}
test('105: flyer bobs, never falls, patrols; schema rejects bad variant', () => {
  assert.equal(validateGame(variantGame('flyer')).ok, true);
  assert.equal(validateGame(variantGame('dragon')).ok, false);
  const sim = createSim(variantGame('flyer'));
  const y0 = sim.enemies[0].y;
  let minY = 1e9, maxY = -1e9;
  for (let i = 0; i < 240; i++) { stepSim(sim, {}); minY = Math.min(minY, sim.enemies[0].y); maxY = Math.max(maxY, sim.enemies[0].y); }
  assert.ok(maxY - minY > 8, 'bobbing');
  assert.ok(Math.abs(sim.enemies[0].y - y0) < 24, 'no fall');
  assert.equal(sim.enemies[0].alive, true);
});
test('105: guardian is bigger, slower, needs 3 stomps', () => {
  const sim = createSim(variantGame('guardian'));
  const e = sim.enemies[0];
  assert.equal(e.w, 44); assert.equal(e.hp, 3); assert.ok(e.speed <= 40);
  // Stomp three times by dropping player onto it.
  for (let hit = 0; hit < 3; hit++) {
    sim.player.x = e.x + 10; sim.player.y = e.y - 30; sim.player.vy = 300; sim.player.invuln = 0;
    sim._prevBottom = e.y - 2;
    stepSim(sim, {});
    // bounce may need a couple ticks to register overlap
    for (let i = 0; i < 5 && e.hp === 3 - hit && e.alive; i++) stepSim(sim, {});
  }
  assert.equal(e.alive, false);
});
test('105: palette has flyer+guardian with Hindi labels; validator spawn-safety covers variants', () => {
  const labels = ENTITY_PALETTE.map((p) => p.labelHi);
  assert.ok(labels.includes('उड़ने वाला') && labels.includes('बड़ा रक्षक'));
  const g = baseGame();
  g.entities.push({ id: 'enemy-1', type: 'enemy', x: 2, y: 10, props: { variant: 'guardian' } });
  const r = validateLevel(g);
  assert.ok(r.errors.some((e) => e.code === 'SPAWN_UNSAFE'));
});

// Task 108 HUD
test('108: HUD labels/visibility customise, schema caps labels', () => {
  const g = baseGame({ hud: { scoreLabel: 'तारे', livesLabel: 'जान', showTimer: false }, timeLimitSec: 60 });
  assert.equal(validateGame(g).ok, true);
  const sim = createSim(g); sim.score = 7;
  const text = hudText(sim, { score: 'सिक्के' });
  assert.match(text, /तारे: 7/); assert.match(text, /जान 3/); assert.doesNotMatch(text, /⏱/);
  const g2 = baseGame({ hud: { showScore: false, showLives: false } });
  assert.equal(hudText(createSim(g2), {}), '');
  assert.equal(validateGame(baseGame({ hud: { scoreLabel: 'x'.repeat(25) } })).ok, false);
  assert.equal(validateGame(baseGame({ hud: { showScore: 'yes' } })).ok, false);
});

// Task 109 end text
test('109: custom win/lose text, defaults preserved, schema caps', () => {
  const g = baseGame({ endText: { win: 'शाबाश! तुम जीते', lose: 'कोई बात नहीं, फिर कोशिश' } });
  assert.equal(validateGame(g).ok, true);
  const sim = createSim(g);
  assert.equal(endTextFor(sim, {}), null);
  sim.won = true; assert.equal(endTextFor(sim, { won: 'default' }), 'शाबाश! तुम जीते');
  sim.won = false; sim.dead = true;
  assert.equal(endTextFor(sim, { dead: 'default' }), 'कोई बात नहीं, फिर कोशिश');
  const sim2 = createSim(baseGame()); sim2.won = true;
  assert.equal(endTextFor(sim2, { won: '🎉 मंज़िल मिल गई!' }), '🎉 मंज़िल मिल गई!');
  assert.equal(validateGame(baseGame({ endText: { win: 'x'.repeat(121) } })).ok, false);
});

// Task 110 gallery preview
test('110: every template has theme+music preview; settings setter guards ids', () => {
  for (const tpl of TEMPLATES) {
    const p = templatePreview(tpl);
    assert.ok(THEME_IDS.includes(p.theme), tpl.id);
    assert.ok(MUSIC_LOOP_IDS.includes(p.music), tpl.id);
    assert.equal(validateGame(tpl.game).ok, true, tpl.id);
  }
  const ed = createEditor(baseGame());
  assert.equal(setGameSetting(ed, 'theme', 'mela'), true);
  assert.equal(ed.game.settings.theme, 'mela');
  assert.equal(setGameSetting(ed, 'theme', 'space'), false);
  assert.equal(setGameSetting(ed, 'music', 'pahad-dhun'), true);
  assert.equal(setGameSetting(ed, 'hack', 1), false);
});

// Parity: share + JSON + export carry wave9 settings
test('parity: share link, JSON round-trip and HTML export keep theme/music/hud/endText/variant', () => {
  const g = baseGame({
    theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.4,
    hud: { scoreLabel: 'तारे' }, endText: { win: 'जीत गए!' },
  });
  g.entities.push({ id: 'enemy-1', type: 'enemy', x: 10, y: 10, props: { variant: 'flyer' } });
  const link = encodeShareLink(g, 'https://example.test/kheluma/');
  assert.equal(link.ok, true);
  const decoded = decodeShareHash(new URL(link.url).hash);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.game.settings.theme, 'haveli');
  assert.equal(decoded.game.settings.endText.win, 'जीत गए!');
  assert.equal(decoded.game.entities.at(-1).props.variant, 'flyer');

  const json = exportGameJSON(g);
  assert.equal(json.ok, true);
  const back = importGameJSON(json.text);
  assert.equal(back.ok, true);
  assert.equal(back.game.settings.music, 'pahad-dhun');
  assert.equal(back.game.settings.hud.scoreLabel, 'तारे');

  const out = buildExportHtml(g, runtimeSources(), { lang: 'hi' });
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.equal(out.externalRequests, 0);
  assert.match(out.html, /haveli/);
  assert.match(out.html, /pahad-dhun/);
  assert.match(out.html, /music-volume/);
  assert.ok(out.bytes < 2 * 1024 * 1024);
});
