// Task 218: export khel asal play sim — the standalone export HTML is
// actually PLAYED, not just inspected. For every template:
//   1. buildExportHtml() makes the single-file export (external = 0),
//   2. the runtime/sim embedded INSIDE that HTML is extracted and a
//      scripted bot plays it to a win (coin/key/door events checked),
//   3. the bot's exact input script is replayed through the exported
//      file booted byte-verbatim in a fake DOM (keyboard events +
//      requestAnimationFrame frames, signboard/rule cards dismissed
//      like a player) until the HUD itself shows the win text.
// Plus: haar (lives drained by hazards, and timer expiry), a locked
// door with no key, touch-button input, restart, and runtime network
// traps (fetch/XHR/WebSocket/Image/Audio) that must stay at zero.
//
// Honest limits: fake DOM + canvas proxy, no pixels, no audio heard.
// Real phone / real browser: UNTESTED (see docs/EXPORT-PLAY-SIM.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEMPLATES } from "../src/templates.js";
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from "../src/exporter.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const jsModules = {};
for (const name of [...EXPORT_REQUIRED_MODULES, "sfx"]) {
  jsModules[name] = read(`../src/${name}.js`);
}
const SOURCES = { css: read("../styles.css"), jsModules };

const extractScript = (html) => {
  const match = html.match(/<script>\n([\s\S]*)\n<\/script>/);
  assert.ok(match, "export has one inline script block");
  return match[1];
};

// --- fake DOM boot of the exported file -------------------------------
// probe=false runs the script byte-verbatim. probe=true appends ONE
// expose line so the test can reach __kheluma_modules/__KHELUMA_GAME__
// (the runtime/game embedded in the export) — nothing else changes,
// and the win replay below always uses the verbatim script.
function bootExported(html, { probe = false } = {}) {
  let script = extractScript(html);
  if (probe) {
    script +=
      "\n;globalThis.__khelumaProbe={modules:__kheluma_modules,game:__KHELUMA_GAME__};";
  }
  const ctxCalls = { fillRect: 0 };
  const ctx = new Proxy(
    {},
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return () => {
          if (prop === "fillRect") ctxCalls.fillRect++;
        };
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      },
    },
  );
  const makeEl = (id) => ({
    id,
    hidden: false,
    textContent: "",
    innerHTML: "",
    width: 1024,
    height: 448,
    value: "",
    dataset: {},
    listeners: {},
    dismissBtn: null,
    touchBtns: null,
    getContext: () => ctx,
    addEventListener(type, fn) {
      (this.listeners[type] ??= []).push(fn);
    },
    removeEventListener() {},
    setAttribute(name, value) {
      this[name] = value;
    },
    getAttribute(name) {
      return name === "data-touch" ? this.dataset.touch ?? null : null;
    },
    querySelector() {
      if (!this.dismissBtn) this.dismissBtn = makeEl("dismiss");
      return this.dismissBtn;
    },
    querySelectorAll(selector) {
      // Touch buttons: materialise one fake button per data-touch in
      // the HTML the bootstrap just wrote, like a real DOM would.
      if (selector !== "[data-touch]") return [];
      if (!this.touchBtns) {
        this.touchBtns = [...this.innerHTML.matchAll(/data-touch="(\w+)"/g)].map(
          (m) => {
            const btn = makeEl(`touch-${m[1]}`);
            btn.dataset.touch = m[1];
            return btn;
          },
        );
      }
      return this.touchBtns;
    },
    dispatch(type, event = {}) {
      for (const fn of this.listeners[type] || []) {
        fn({ preventDefault() {}, pointerId: 1, ...event });
      }
    },
    click() {
      this.dispatch("click");
    },
  });
  const els = {};
  for (const id of ["game", "status", "card", "touch", "restart", "mute", "music-volume"]) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
  const docListeners = {};
  const fakeWindow = {
    devicePixelRatio: 1,
    addEventListener(type, fn) {
      (winListeners[type] ??= []).push(fn);
    },
    removeEventListener() {},
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl("created"),
    addEventListener(type, fn) {
      (docListeners[type] ??= []).push(fn);
    },
  };

  // Network traps: any external-load attempt is recorded (and throws,
  // like a blocked request would surface). Installed on globalThis too,
  // so globalThis.fetch cannot slip past the parameter shadows.
  const net = [];
  const trap = (name) =>
    function () {
      net.push(name);
      throw new Error(`external load attempted: ${name}`);
    };
  const saved = {};
  for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "Image", "Audio"]) {
    saved[name] = globalThis[name];
    globalThis[name] = trap(name);
  }
  const restoreNet = () => {
    for (const name of Object.keys(saved)) {
      if (saved[name] === undefined) delete globalThis[name];
      else globalThis[name] = saved[name];
    }
  };

  let rafCallback = null;
  delete globalThis.__khelumaProbe;
  try {
    const run = new Function(
      "document",
      "window",
      "performance",
      "requestAnimationFrame",
      "navigator",
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "Image",
      "Audio",
      script,
    );
    run(
      fakeDocument,
      fakeWindow,
      performance,
      (cb) => {
        rafCallback = cb;
      },
      {},
      trap("fetch"),
      trap("XMLHttpRequest"),
      trap("WebSocket"),
      trap("Image"),
      trap("Audio"),
    );
  } catch (err) {
    restoreNet();
    throw err;
  }
  const probeData = globalThis.__khelumaProbe ?? null;
  delete globalThis.__khelumaProbe;

  let now = performance.now();
  const frame = () => {
    now += 1000 / 60;
    const cb = rafCallback;
    rafCallback = null;
    assert.ok(cb, "export keeps requesting animation frames");
    cb(now);
  };
  const key = (type, code) => {
    for (const fn of winListeners[type] || []) fn({ code, preventDefault() {} });
  };
  return { els, ctxCalls, frame, key, net, restoreNet, probe: probeData };
}

// Boot + run fn with network traps live; always restore globals.
function withExport(html, options, fn) {
  const boot = bootExported(html, options);
  try {
    return { result: fn(boot), net: boot.net };
  } finally {
    boot.restoreNet();
  }
}

// --- export + embedded runtime, cached per template -------------------
const cache = new Map();
function exported(template) {
  if (!cache.has(template.id)) {
    const out = buildExportHtml(template.game, SOURCES);
    assert.equal(out.ok, true, `${template.id}: ${JSON.stringify(out.errors)}`);
    const { result, net } = withExport(out.html, { probe: true }, (boot) => ({
      modules: boot.probe.modules,
      game: boot.probe.game,
      status: boot.els.status.textContent,
    }));
    cache.set(template.id, { out, net, ...result });
  }
  return cache.get(template.id);
}

// --- scripted bot (same policy as template-balance audit) -------------
// Run toward key(s) then goal; jump for hazard/enemy/step/waypoint-up.
// Records every tick's input so the run can be replayed verbatim, and
// every sim event so coin/key/door/win can be asserted exactly.
function botPlay(sim, game, hold) {
  const of = (type) => game.entities.filter((e) => e.type === type);
  const waypoints = [...of("key").sort((a, b) => a.x - b.x), of("goal")[0]].map(
    (e) => ({ x: e.x, y: e.y }),
  );
  const s = sim.createSim(game);
  const ts = game.tileSize;
  const hazards = of("hazard");
  let wi = 0;
  let jumpHold = 0;
  let stuck = 0;
  let lastX = s.player.x;
  const inputs = [];
  const events = [];
  for (let tick = 0; tick < 60 * 240 && !s.won && !s.dead; tick++) {
    const p = s.player;
    const pcx = (p.x + p.w / 2) / ts;
    const pcy = (p.y + p.h / 2) / ts;
    while (wi < waypoints.length - 1) {
      const w = waypoints[wi];
      if (Math.abs(pcx - (w.x + 0.5)) < 0.6 && Math.abs(pcy - (w.y + 0.5)) < 1.2) wi++;
      else break;
    }
    const w = waypoints[wi];
    const dx = w.x + 0.5 - pcx;
    const dir = dx > 0.15 ? 1 : dx < -0.15 ? -1 : 0;
    let wantJump = false;
    if (p.onGround) {
      for (const h of hazards) {
        const ahead = (h.x + 0.5 - pcx) * (dir || 1);
        if (ahead > 0 && ahead <= 1.4 && Math.abs(h.y + 0.5 - pcy) < 1.0) wantJump = true;
      }
      for (const e of s.enemies) {
        if (!e.alive) continue;
        const ahead = ((e.x + e.w / 2) / ts - pcx) * (dir || 1);
        if (ahead > 0 && ahead <= 1.4 && Math.abs((e.y + e.h / 2) / ts - pcy) < 1.0) {
          wantJump = true;
        }
      }
      const footTx = Math.floor(pcx + dir * 0.55);
      const footTy = Math.floor((p.y + p.h - 4) / ts);
      const tile = game.layers.solid[footTy * game.width + footTx];
      if (dir !== 0 && tile !== 0 && tile !== 2) wantJump = true;
      if (w.y + 0.5 < pcy - 0.8 && Math.abs(dx) < 2.5) wantJump = true;
      if (dir !== 0 && Math.abs(p.x - lastX) < 0.01) {
        if (++stuck > 8) wantJump = true;
      } else stuck = 0;
    }
    lastX = p.x;
    if (wantJump && jumpHold === 0) jumpHold = hold;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const input = { left: dir < 0, right: dir > 0, jump };
    inputs.push(input);
    sim.stepSim(s, input);
    events.push(...s.events);
  }
  return { state: s, inputs, events };
}

// Replay a recorded input script through the verbatim exported file:
// one keyboard state per animation frame; a signboard/rule card pauses
// the sim in the real player, so dismiss it before the next tick —
// exactly what a player does. Returns what the HUD showed.
function replayInExport(html, inputs) {
  return withExport(html, {}, (boot) => {
    const held = { left: false, right: false, jump: false };
    const codes = { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp" };
    let maxScore = 0;
    let cards = 0;
    let frames = 0;
    const dismissCard = () => {
      if (!boot.els.card.hidden) {
        boot.els.card.dismissBtn.click();
        cards++;
        assert.equal(boot.els.card.hidden, true, "card dismisses");
      }
    };
    for (const input of inputs) {
      dismissCard();
      for (const action of ["left", "right", "jump"]) {
        if (held[action] !== input[action]) {
          boot.key(input[action] ? "keydown" : "keyup", codes[action]);
          held[action] = input[action];
        }
      }
      boot.frame();
      frames++;
      const m = boot.els.status.textContent.match(/सिक्के: (\d+)/);
      if (m) maxScore = Math.max(maxScore, Number(m[1]));
    }
    for (let i = 0; i < 5; i++) {
      dismissCard();
      boot.frame();
      frames++;
    }
    const endStatus = boot.els.status.textContent;
    boot.els.restart.click();
    return {
      endStatus,
      maxScore,
      cards,
      frames,
      fillRect: boot.ctxCalls.fillRect,
      restartStatus: boot.els.status.textContent,
      touchHtml: boot.els.touch.innerHTML,
    };
  });
}

const eventTypes = (events) => events.map((e) => e.type);

for (const template of TEMPLATES) {
  test(`${template.id}: exported file is played to a win (embedded sim + verbatim replay)`, () => {
    const { out, net, modules, game } = exported(template);

    // Standalone: zero external requests, statically and at runtime.
    assert.equal(out.externalRequests, 0);
    assert.deepEqual(net, [], "no network trap fired while booting the export");
    assert.ok(!/https?:\/\//.test(out.html), "no http/https URL anywhere");
    assert.ok(!/\bsrc\s*=/.test(out.html), "no external src");
    assert.ok(!/<link\b/.test(out.html), "no external stylesheet");
    assert.ok(out.html.includes("connect-src 'none'"), "CSP blocks connections");
    assert.equal((out.html.match(/<script>/g) || []).length, 1, "one inline script");

    // The game inside the export is this template's game.
    assert.equal(game.name, template.game.name);
    for (const type of ["start", "goal", "coin", "key", "door", "hazard", "enemy"]) {
      assert.equal(
        game.entities.filter((e) => e.type === type).length,
        template.game.entities.filter((e) => e.type === type).length,
        `${type} count survives export`,
      );
    }
    assert.equal(typeof modules.sim.createSim, "function");
    assert.equal(typeof modules.sim.stepSim, "function");

    // Bot plays the EMBEDDED sim to the goal.
    const hold = template.id === "haveli-escape" ? 20 : 12;
    const { state, inputs, events } = botPlay(modules.sim, game, hold);
    assert.equal(state.won, true, `bot wins embedded sim (dead=${state.dead})`);
    assert.equal(state.dead, false);
    assert.equal(state.respawnCount, 0, "clean run, no death");
    assert.ok(state.collected.size >= 1, "coins collected on route");
    assert.ok(state.score >= 1, "score from coins");
    assert.ok(eventTypes(events).includes("coin"), "coin event fired");
    assert.ok(eventTypes(events).includes("win"), "win event fired");
    const doors = game.entities.filter((e) => e.type === "door");
    if (doors.length) {
      assert.ok(eventTypes(events).includes("key"), "key event fired");
      assert.ok(eventTypes(events).includes("doorOpen"), "doorOpen event fired");
      for (const door of doors) {
        assert.ok(state.openedDoors.has(door.id), `door ${door.id} opened`);
      }
    }

    // Same inputs through the byte-verbatim exported player: the HUD
    // itself must reach the win text, coins must show in the HUD,
    // cards must pause+dismiss, canvas must draw, restart must reset.
    // (For key/door templates the win also proves the door opened in
    // the verbatim run — the wall above the door is full height.)
    const { result: replay, net: replayNet } = replayInExport(out.html, inputs);
    assert.deepEqual(replayNet, [], "no network trap fired during replay");
    assert.ok(
      replay.endStatus.includes("मंज़िल मिल गई"),
      `HUD shows win, got: ${replay.endStatus}`,
    );
    assert.ok(replay.maxScore >= 1, `HUD coin score rose (max ${replay.maxScore})`);
    assert.ok(replay.cards >= 1, "signboard/rule card opened and was dismissed");
    assert.ok(replay.fillRect > 0, "canvas actually drew");
    assert.ok(replay.touchHtml.includes('data-touch="jump"'), "touch controls rendered");
    assert.ok(
      replay.restartStatus.includes("सिक्के: 0"),
      `restart resets HUD, got: ${replay.restartStatus}`,
    );
  });
}

test("haar: walking into hazards drains every life — embedded sim and verbatim HUD agree", () => {
  const template = TEMPLATES.find((t) => t.id === "monsoon-gali");
  const { out, modules, game } = exported(template);
  const sim = modules.sim;
  const s = sim.createSim(game);
  const startLives = s.lives;
  // Careless player: always right, jumps only for solid steps — never
  // for hazards/enemies, so puddles keep costing lives.
  const inputs = [];
  const events = [];
  let jumpHold = 0;
  for (let tick = 0; tick < 60 * 120 && !s.dead && !s.won; tick++) {
    const p = s.player;
    let wantJump = false;
    if (p.onGround) {
      const feetY = Math.floor((p.y + p.h - 1) / game.tileSize);
      const edge = p.x + p.w;
      for (
        let tx = Math.floor(edge / game.tileSize);
        tx <= Math.floor((edge + game.tileSize) / game.tileSize);
        tx++
      ) {
        const tile = game.layers.solid[feetY * game.width + tx];
        if (tile !== 0 && tile !== 2 && tx * game.tileSize - edge > -10) wantJump = true;
      }
    }
    if (wantJump && jumpHold === 0) jumpHold = 16;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    const input = { left: false, right: true, jump };
    inputs.push(input);
    sim.stepSim(s, input);
    events.push(...s.events);
  }
  assert.equal(s.dead, true, "careless player loses");
  assert.equal(s.won, false);
  assert.equal(s.lives, 0);
  assert.equal(s.lostReason, "lives");
  assert.equal(s.respawnCount, startLives - 1, "respawned after each non-final hit");
  for (const type of ["hurt", "respawn", "lose"]) {
    assert.ok(eventTypes(events).includes(type), `${type} event fired`);
  }

  const { result: replay, net } = replayInExport(out.html, inputs);
  assert.deepEqual(net, []);
  assert.ok(
    replay.endStatus.includes("💥"),
    `HUD shows haar, got: ${replay.endStatus}`,
  );
  assert.ok(replay.restartStatus.includes("सिक्के: 0"), "restart after haar resets");
});

test("haar: timer expiry loses (bazaar idle in embedded sim)", () => {
  const template = TEMPLATES.find((t) => t.id === "bazaar-coin-run");
  const { modules, game } = exported(template);
  const s = modules.sim.createSim(game);
  assert.equal(s.timeLeft, game.settings.timeLimitSec);
  for (let tick = 0; tick < 60 * 120 && !s.dead; tick++) {
    modules.sim.stepSim(s, { left: false, right: false, jump: false });
  }
  assert.equal(s.dead, true);
  assert.equal(s.won, false);
  assert.equal(s.lostReason, "time");
  assert.ok(Math.abs(s.elapsed - game.settings.timeLimitSec) < 1, "died at the limit");
});

test("door stays locked without the key (haveli ground route, embedded sim)", () => {
  const template = TEMPLATES.find((t) => t.id === "haveli-escape");
  const { modules, game } = exported(template);
  const sim = modules.sim;
  const door = game.entities.find((e) => e.type === "door");
  const s = sim.createSim(game);
  // Run-right player who never climbs for the key: jumps hazards,
  // enemies and steps, then should be stopped by the locked door.
  let jumpHold = 0;
  for (let tick = 0; tick < 60 * 30 && !s.dead && !s.won; tick++) {
    const p = s.player;
    let wantJump = false;
    if (p.onGround) {
      const feetY = Math.floor((p.y + p.h - 1) / game.tileSize);
      const edge = p.x + p.w;
      const hazardAhead = game.entities.some(
        (e) => e.type === "hazard" && e.y === feetY &&
          e.x * game.tileSize - edge > -10 && e.x * game.tileSize - edge < 28,
      );
      const enemyAhead = s.enemies.some(
        (e) => e.alive && Math.abs(e.y - p.y) < game.tileSize &&
          e.x - edge > -10 && e.x - edge < game.tileSize,
      );
      let stepAhead = false;
      for (
        let tx = Math.floor(edge / game.tileSize);
        tx <= Math.floor((edge + game.tileSize) / game.tileSize);
        tx++
      ) {
        const tile = game.layers.solid[feetY * game.width + tx];
        if (tile !== 0 && tile !== 2 && tx * game.tileSize - edge > -10) stepAhead = true;
      }
      wantJump = hazardAhead || enemyAhead || stepAhead;
    }
    if (wantJump && jumpHold === 0) jumpHold = 16;
    const jump = jumpHold > 0;
    if (jumpHold > 0) jumpHold--;
    sim.stepSim(s, { left: false, right: true, jump });
  }
  assert.equal(s.won, false, "no key, no win");
  assert.equal(s.dead, false, "stopped by the door, not killed");
  assert.equal(s.keys.size, 0, "key never picked up");
  assert.equal(s.openedDoors.size, 0, "door never opened");
  assert.equal(
    s.player.x + s.player.w,
    door.x * game.tileSize,
    "player pressed against the locked door",
  );
});

test("touch buttons drive the verbatim export (press right, signboard opens)", () => {
  const template = TEMPLATES.find((t) => t.id === "monsoon-gali");
  const { out } = exported(template);
  const { result, net } = withExport(out.html, {}, (boot) => {
    const buttons = boot.els.touch.querySelectorAll("[data-touch]");
    assert.deepEqual(
      buttons.map((b) => b.dataset.touch).sort(),
      ["jump", "left", "right"],
      "three touch buttons bound",
    );
    const right = buttons.find((b) => b.dataset.touch === "right");
    right.dispatch("pointerdown");
    for (let i = 0; i < 90 && boot.els.card.hidden; i++) boot.frame();
    const cardOpened = !boot.els.card.hidden;
    const cardHtml = boot.els.card.innerHTML;
    right.dispatch("pointerup");
    return { cardOpened, cardHtml, status: boot.els.status.textContent };
  });
  assert.deepEqual(net, []);
  assert.equal(result.cardOpened, true, "touch-held right walked into the signboard");
  assert.ok(result.cardHtml.length > 0, "signboard card has text");
});
