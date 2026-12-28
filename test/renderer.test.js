// Kheluma renderer tests — node:test, fake ctx, no dependencies.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TILE_COLORS,
  capDpr,
  cameraFor,
  visibleTileRange,
  parallaxOffset,
  drawGame,
} from "../src/renderer.js";

function fakeCtx() {
  const calls = { fillRect: 0, arc: 0, fill: 0, fillText: 0 };
  return {
    calls,
    fillStyle: "",
    font: "",
    fillRect() { calls.fillRect++; },
    beginPath() {},
    arc() { calls.arc++; },
    fill() { calls.fill++; },
    moveTo() {},
    lineTo() {},
    closePath() {},
    save() {},
    restore() {},
    translate() {},
    fillText() { calls.fillText++; },
  };
}

function makeGame(width, height, fillSolid = 0) {
  const size = width * height;
  return {
    version: 1,
    name: "टेस्ट गेम",
    tileSize: 32,
    width,
    height,
    layers: {
      background: new Array(size).fill(0),
      solid: new Array(size).fill(fillSolid),
      foreground: new Array(size).fill(0),
    },
    entities: [],
  };
}

const simAt = (x, y, extra = {}) => ({
  tick: 0,
  player: { x, y, vx: 0, vy: 0, w: 24, h: 28, facing: 1, onGround: true },
  collected: [],
  score: 0,
  dead: false,
  won: false,
  ...extra,
});

test("capDpr clamps to 1..2 by default", () => {
  assert.equal(capDpr(3), 2);
  assert.equal(capDpr(2), 2);
  assert.equal(capDpr(1.5), 1.5);
  assert.equal(capDpr(1), 1);
  assert.equal(capDpr(0.5), 1);
  assert.equal(capDpr(0), 1);
  assert.equal(capDpr(undefined), 1);
  assert.equal(capDpr(NaN), 1);
  assert.equal(capDpr(4, 3), 3);
});

test("TILE_COLORS covers ids 0..9 with distinct colours for 1..9", () => {
  for (let id = 0; id <= 9; id++) assert.equal(typeof TILE_COLORS[id], "string");
  const colors = new Set(Array.from({ length: 9 }, (_, i) => TILE_COLORS[i + 1]));
  assert.equal(colors.size, 9);
});

test("cameraFor centres on player and clamps at map corners", () => {
  const game = makeGame(64, 64);
  const viewport = { w: 320, h: 256 };
  // Middle of the map: camera centred on the player.
  const mid = cameraFor(simAt(1024, 1024).player, viewport, game);
  assert.equal(mid.x, 1024 + 12 - 160);
  assert.equal(mid.y, 1024 + 14 - 128);
  // Top-left corner: never negative.
  assert.deepEqual(cameraFor(simAt(0, 0).player, viewport, game), { x: 0, y: 0 });
  // Bottom-right corner: clamped to map minus viewport.
  const br = cameraFor(simAt(64 * 32 - 24, 64 * 32 - 28).player, viewport, game);
  assert.equal(br.x, 64 * 32 - 320);
  assert.equal(br.y, 64 * 32 - 256);
});

test("cameraFor pins to 0 when the map is smaller than the viewport", () => {
  const game = makeGame(8, 6); // 256x192 px map
  const cam = cameraFor(simAt(100, 80).player, { w: 800, h: 600 }, game);
  assert.deepEqual(cam, { x: 0, y: 0 });
});

test("visibleTileRange is clamped inclusive-exclusive", () => {
  const game = makeGame(64, 64);
  assert.deepEqual(
    visibleTileRange({ x: 0, y: 0 }, { w: 320, h: 256 }, 32, game),
    { x0: 0, y0: 0, x1: 10, y1: 8 },
  );
  // Partial tiles at both edges count.
  assert.deepEqual(
    visibleTileRange({ x: 16, y: 48 }, { w: 320, h: 256 }, 32, game),
    { x0: 0, y0: 1, x1: 11, y1: 10 },
  );
  // Beyond the far edge clamps to the map.
  const far = visibleTileRange({ x: 64 * 32 - 32, y: 64 * 32 - 32 }, { w: 320, h: 256 }, 32, game);
  assert.equal(far.x1, 64);
  assert.equal(far.y1, 64);
});

test("parallaxOffset scales the camera by the factor", () => {
  assert.deepEqual(parallaxOffset({ x: 200, y: 80 }, 0.5), { x: 100, y: 40 });
  assert.deepEqual(parallaxOffset({ x: 200, y: 80 }), { x: 100, y: 40 }); // default 0.5
  assert.deepEqual(parallaxOffset({ x: 200, y: 80 }, 0), { x: 0, y: 0 });
});

test("drawGame culls a 64x64 map to the visible window", () => {
  const game = makeGame(64, 64, 1); // every solid tile filled: 4096 tiles
  const viewport = { w: 320, h: 256 }; // 10x8 tiles
  const ctx = fakeCtx();
  const stats = drawGame(ctx, game, simAt(1024, 1024), viewport);

  const total = 64 * 64;
  // Drawn tiles are bounded by the visible range (at most one partial
  // tile extra on each axis) — far below the full map.
  const bound = (viewport.w / 32 + 1) * (viewport.h / 32 + 1);
  assert.ok(stats.tilesDrawn <= bound, `drew ${stats.tilesDrawn}, bound ${bound}`);
  assert.ok(stats.tilesDrawn << total);
  assert.ok(stats.tilesCulled > 0);
  assert.equal(stats.tilesDrawn + stats.tilesCulled, total);
  assert.ok(ctx.calls.fillRect > 0);
});

test("drawGame counts background parallax tiles and still culls", () => {
  const game = makeGame(64, 64, 0);
  game.layers.background.fill(3);
  const stats = drawGame(fakeCtx(), game, simAt(1024, 1024), { w: 320, h: 256 });
  assert.ok(stats.tilesDrawn > 0);
  assert.ok(stats.tilesDrawn <= (320 / 32 + 1) * (256 / 32 + 1));
  assert.equal(stats.tilesDrawn + stats.tilesCulled, 64 * 64);
});

test("collected coins are not drawn (array and Set forms)", () => {
  const game = makeGame(20, 12, 0);
  game.entities = [
    { id: "coin-1", type: "coin", x: 3, y: 5 },
    { id: "coin-2", type: "coin", x: 4, y: 5 },
    { id: "goal-1", type: "goal", x: 6, y: 5 },
  ];
  const viewport = { w: 640, h: 384 };
  const all = drawGame(fakeCtx(), game, simAt(64, 160), viewport);
  assert.equal(all.entitiesDrawn, 3);

  const viaArray = drawGame(fakeCtx(), game, simAt(64, 160, { collected: ["coin-1"] }), viewport);
  assert.equal(all.entitiesDrawn - viaArray.entitiesDrawn, 1);

  const viaSet = drawGame(
    fakeCtx(), game, simAt(64, 160, { collected: new Set(["coin-1", "coin-2"]) }), viewport,
  );
  assert.equal(all.entitiesDrawn - viaSet.entitiesDrawn, 2);
});

test("start marker draws only in edit mode; off-screen entities culled", () => {
  const game = makeGame(64, 64, 0);
  game.entities = [
    { id: "start-1", type: "start", x: 2, y: 2 },
    { id: "goal-1", type: "goal", x: 60, y: 60 }, // far off-screen
  ];
  const viewport = { w: 320, h: 256 };
  const play = drawGame(fakeCtx(), game, simAt(64, 64), viewport);
  assert.equal(play.entitiesDrawn, 0);
  const edit = drawGame(fakeCtx(), game, simAt(64, 64), viewport, { edit: true });
  assert.equal(edit.entitiesDrawn, 1);
});

test("every entity type draws without throwing on a fake ctx", () => {
  const game = makeGame(20, 12, 0);
  const types = ["start", "coin", "key", "door", "checkpoint", "goal", "hazard", "enemy", "movingPlatform", "signboard", "switch"];
  game.entities = types.map((type, i) => ({ id: `${type}-1`, type, x: i + 1, y: 5 }));
  const stats = drawGame(fakeCtx(), game, simAt(64, 160), { w: 640, h: 384 }, { edit: true });
  assert.equal(stats.entitiesDrawn, types.length);
});
