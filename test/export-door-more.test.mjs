// Wave 33 Task 227: export band darwaza — gehri jaanch.
//
// Wave 32 (Task 222, test/export-win-lose-copy.test.mjs) ne band
// darwaze par Hindi sandesh lagaya tha. Ye file usse aage jaati hai,
// exported standalone HTML ko asal mein khel kar (fake DOM,
// byte-verbatim script; embedded sim probe se bhi):
//   - chaabi lene ke baad darwaza khulta hai, jeet ke raaste mein
//     khada darwaza (deewaar ke saath) bina chaabi jeet rokta hai,
//     chaabi se jeet milti hai — teeno bhasha;
//   - bina chaabi baar-baar takraane par sandesh spam nahi hota
//     (status aria-live hai: HUD text sirf badlaav par likha jaata
//     hai, har frame nahi; card bhi nahi khulta);
//   - chaabi + dusra darwaza: pehli chaabi dusra (alag keyId) darwaza
//     nahi kholti, dusri chaabi milne par khulta hai, ek hi keyId
//     wale do darwaze ek chaabi se khulte hain (chaabi kharch nahi
//     hoti — pin kiya gaya vartamaan niyam);
//   - galat chaabi, bina keyId wala darwaza, switch (button) se
//     khulne wala darwaza, rule se khulne wala darwaza;
//   - restart ke baad darwaza phir band, chaabi phir leni padti hai.
//
// Task 227 mein mile aur fix hue (src/exporter.js bootstrap):
//   - HUD status text har frame dobara likha jaata tha (600 frame =
//     601 writes) aria-live="polite" wale element par — screen
//     reader ke liye spam ka khatra. Ab sirf badlaav par likha
//     jaata hai (wahi run = 2 writes).
//   - Switch/button se khulne wale darwaze par bhi "पहले चाबी लो"
//     aata tha, chahe level mein chaabi ho hi na. Ab sandesh asal
//     khulne ke raaste se milta hai: milti chaabi hai to chaabi
//     wala, chaabi nahi par switch kholta hai to button wala,
//     warna sirf "दरवाज़ा बंद है" (rule wale darwaze par jhoothi
//     chaabi-salah nahi).
//
// Honest limits: fake DOM, pixels nahi, awaaz nahi suni. Real
// phone / real browser: UNTESTED. Users 0, revenue ₹0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEmptyGame } from "../src/schema.js";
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

// Asal copy — badlegi to ye test jaan-boojh kar fail hoga.
const COPY = {
  hi: {
    score: "सिक्के: 0 · ❤️ 3",
    won: "🎉 मंज़िल मिल गई! · 🔗 ये गेम दोस्तों को भेजो — ये फ़ाइल आगे भेज दो",
    doorLocked: "🔒 दरवाज़ा बंद है — पहले चाबी लो",
    doorSwitch: "🔒 दरवाज़ा बंद है — बटन दबाओ",
    doorClosed: "🔒 दरवाज़ा बंद है",
  },
  en: {
    score: "Coins: 0 · ❤️ 3",
    won: "🎉 You reached the goal! · 🔗 Send this game to your friends — forward this file",
    doorLocked: "🔒 The door is locked — get the key first",
    doorSwitch: "🔒 The door is locked — press the switch",
    doorClosed: "🔒 The door is locked",
  },
  hinglish: {
    score: "Sikke: 0 · ❤️ 3",
    won: "🎉 Manzil mil gayi! · 🔗 Ye game doston ko bhejo — ye file aage bhej do",
    doorLocked: "🔒 Darwaza band hai — pehle chaabi lo",
    doorSwitch: "🔒 Darwaza band hai — button dabao",
    doorClosed: "🔒 Darwaza band hai",
  },
};
const DEVANAGARI = /[\u0900-\u097F]/;

// --- fake DOM boot (export-play-sim / win-lose-copy pattern) --------
// status.textContent ke writes gine jaate hain (spam jaanch), HUD
// transitions record hote hain. probe=true par ek expose line judti
// hai taaki export ke andar ka sim asal mein khela ja sake; baaki
// sab byte-verbatim hai.
function bootExported(html, { probe = false } = {}) {
  let script = html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  if (probe) {
    script +=
      "\n;globalThis.__khelumaProbe={modules:__kheluma_modules,game:__KHELUMA_GAME__};";
  }
  const ctx = new Proxy(
    {},
    {
      get: (target, prop) => (prop in target ? target[prop] : () => {}),
      set: (target, prop, value) => {
        target[prop] = value;
        return true;
      },
    },
  );
  let statusSets = 0;
  let statusValue = "";
  const makeEl = (id) => {
    const el = {
      id,
      hidden: false,
      innerHTML: "",
      width: 1024,
      height: 448,
      value: "",
      listeners: {},
      dismissBtn: null,
      getContext: () => ctx,
      addEventListener(type, fn) {
        (this.listeners[type] ??= []).push(fn);
      },
      removeEventListener() {},
      setAttribute(name, value) {
        this[name] = value;
      },
      getAttribute: () => null,
      querySelector() {
        if (!this.dismissBtn) this.dismissBtn = makeEl("dismiss");
        return this.dismissBtn;
      },
      querySelectorAll: () => [],
      click() {
        for (const fn of this.listeners.click || []) fn({ preventDefault() {} });
      },
    };
    if (id === "status") {
      Object.defineProperty(el, "textContent", {
        get: () => statusValue,
        set: (v) => {
          statusSets++;
          statusValue = v;
        },
      });
    } else {
      el.textContent = "";
    }
    return el;
  };
  const els = {};
  for (const id of ["game", "status", "card", "touch", "restart", "mute", "music-volume"]) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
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
    addEventListener() {},
  };
  let rafCallback = null;
  delete globalThis.__khelumaProbe;
  new Function(
    "document",
    "window",
    "performance",
    "requestAnimationFrame",
    "navigator",
    script,
  )(fakeDocument, fakeWindow, performance, (cb) => {
    rafCallback = cb;
  }, {});
  const probeData = globalThis.__khelumaProbe ?? null;
  delete globalThis.__khelumaProbe;

  let now = performance.now();
  const transitions = [];
  let cardEverOpened = false;
  const frames = (n) => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60;
      const cb = rafCallback;
      rafCallback = null;
      assert.ok(cb, "export keeps requesting animation frames");
      cb(now);
      if (!els.card.hidden) {
        cardEverOpened = true;
        els.card.dismissBtn.click();
      }
      if (transitions[transitions.length - 1] !== els.status.textContent) {
        transitions.push(els.status.textContent);
      }
    }
  };
  const key = (type, code) => {
    for (const fn of winListeners[type] || []) fn({ code, preventDefault() {} });
  };
  const hold = (code, n) => {
    key("keydown", code);
    frames(n);
    key("keyup", code);
  };
  return {
    els,
    frames,
    hold,
    transitions,
    probe: probeData,
    statusSets: () => statusSets,
    cardEverOpened: () => cardEverOpened,
  };
}

// --- levels ----------------------------------------------------------
// 24x12, floor y=11, start (1,10), goal (22,10). Darwaza 1 tile ka
// hai — jeet ke raaste mein sach-much rokne ke liye uske upar poori
// deewaar (templates jaisi), warna player kood kar paar kar jaayega.
function wall(game, x) {
  for (let y = 0; y < 10; y++) game.layers.solid[y * game.width + x] = 1;
}
function level(kind) {
  const g = createEmptyGame({ name: "Probe", width: 24, height: 12 });
  const add = (...ents) => g.entities.push(...ents);
  if (kind === "key-door-win") {
    wall(g, 8);
    add(
      { id: "key1", type: "key", x: 3, y: 10, props: { keyId: "k1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
    );
  } else if (kind === "no-key") {
    wall(g, 8);
    add(
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
      { id: "key1", type: "key", x: 20, y: 10, props: { keyId: "k1" } },
    );
  } else if (kind === "two-doors-one-key") {
    wall(g, 8);
    wall(g, 15);
    add(
      { id: "key1", type: "key", x: 3, y: 10, props: { keyId: "k1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
      { id: "door2", type: "door", x: 15, y: 10, props: { keyId: "k2" } },
      { id: "key2", type: "key", x: 20, y: 10, props: { keyId: "k2" } },
    );
  } else if (kind === "two-doors-both-keys") {
    wall(g, 8);
    wall(g, 15);
    add(
      { id: "key1", type: "key", x: 3, y: 10, props: { keyId: "k1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
      { id: "key2", type: "key", x: 11, y: 10, props: { keyId: "k2" } },
      { id: "door2", type: "door", x: 15, y: 10, props: { keyId: "k2" } },
    );
  } else if (kind === "same-key-two-doors") {
    wall(g, 8);
    wall(g, 15);
    add(
      { id: "key1", type: "key", x: 3, y: 10, props: { keyId: "k1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
      { id: "door2", type: "door", x: 15, y: 10, props: { keyId: "k1" } },
    );
  } else if (kind === "wrong-key-gold-elsewhere") {
    wall(g, 8);
    add(
      { id: "key-silver", type: "key", x: 3, y: 10, props: { keyId: "silver" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "gold" } },
      { id: "key-gold", type: "key", x: 20, y: 10, props: { keyId: "gold" } },
    );
  } else if (kind === "wrong-key-only") {
    wall(g, 8);
    add(
      { id: "key-silver", type: "key", x: 3, y: 10, props: { keyId: "silver" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "gold" } },
    );
  } else if (kind === "door-no-keyid-any-key") {
    wall(g, 8);
    add(
      { id: "key1", type: "key", x: 3, y: 10, props: { keyId: "jo-bhi" } },
      { id: "door1", type: "door", x: 8, y: 10 },
    );
  } else if (kind === "door-no-keyid-key-elsewhere") {
    wall(g, 8);
    add(
      { id: "door1", type: "door", x: 8, y: 10 },
      { id: "key1", type: "key", x: 20, y: 10, props: { keyId: "jo-bhi" } },
    );
  } else if (kind === "switch-door-message") {
    // Switch upar (y=9): neeche se guzarne par dabta nahi, isliye
    // player darwaze tak bina dabaye pahunchta hai. Level mein
    // chaabi hai hi nahi.
    wall(g, 8);
    add(
      { id: "sw1", type: "switch", x: 4, y: 9, props: { targetId: "door1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
    );
  } else if (kind === "switch-door-win") {
    wall(g, 8);
    add(
      { id: "sw1", type: "switch", x: 4, y: 10, props: { targetId: "door1" } },
      { id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } },
    );
  } else if (kind === "rule-door") {
    wall(g, 12);
    g.entities.find((e) => e.type === "start").x = 6;
    add(
      { id: "coin1", type: "coin", x: 2, y: 10 },
      { id: "door1", type: "door", x: 12, y: 10, props: { keyId: "k1" } },
    );
    g.rules = [
      {
        id: "coin-door",
        when: { event: "coinCollected", count: 1 },
        then: { action: "openDoor", doorId: "door1" },
      },
    ];
  } else if (kind === "no-way-door") {
    wall(g, 8);
    add({ id: "door1", type: "door", x: 8, y: 10, props: { keyId: "k1" } });
  } else if (kind === "restart-door") {
    wall(g, 12);
    g.entities.find((e) => e.type === "start").x = 6;
    add(
      { id: "key1", type: "key", x: 2, y: 10, props: { keyId: "k1" } },
      { id: "door1", type: "door", x: 12, y: 10, props: { keyId: "k1" } },
    );
  } else {
    throw new Error(`unknown level ${kind}`);
  }
  return g;
}

function play(kind, lang = "hi", opts) {
  const out = buildExportHtml(level(kind), SOURCES, { lang });
  assert.equal(out.ok, true, `${kind}/${lang}: ${JSON.stringify(out.errors)}`);
  return { out, ...bootExported(out.html, opts) };
}

// Export ke andar ka sim asal mein chalao: hamesha right, events lo.
function embeddedRun(kind, ticks = 900) {
  const { probe } = play(kind, "hi", { probe: true });
  const sim = probe.modules.sim;
  const s = sim.createSim(probe.game);
  const events = [];
  for (let i = 0; i < ticks && !s.won && !s.dead; i++) {
    sim.stepSim(s, { right: true });
    events.push(...s.events.map((e) => `${e.type}:${e.id ?? ""}`));
  }
  return { s, events };
}

for (const lang of ["hi", "en", "hinglish"]) {
  test(`chaabi ke baad darwaza khulta hai, jeet milti hai (${lang})`, () => {
    const c = COPY[lang];
    const b = play("key-door-win", lang);
    b.hold("ArrowRight", 700);
    assert.equal(b.els.status.textContent, c.won, lang);
    // Chaabi pehle mili, isliye band-darwaza sandesh kabhi nahi aaya.
    assert.deepEqual(b.transitions, [c.score, c.won], lang);
    assert.equal(b.cardEverOpened(), false, lang);
  });

  test(`switch/button darwaza: chaabi-salah nahi, button-salah (${lang})`, () => {
    const c = COPY[lang];
    const b = play("switch-door-message", lang);
    b.hold("ArrowRight", 300);
    assert.equal(b.els.status.textContent, c.doorSwitch, lang);
    assert.ok(!b.transitions.includes(c.doorLocked), lang);
    // Copy file ke andar bhi hai, aur koi prize/cash daava nahi.
    for (const s of [c.doorLocked, c.doorSwitch, c.doorClosed]) {
      assert.ok(b.out.html.includes(s), `${lang}: export mein ${s}`);
      assert.ok(!/prize|cash|earn|kamai|inaam|इनाम|कमाई|₹|\$\d/i.test(s), `daava nahi: ${s}`);
    }
    if (lang === "hi") {
      for (const s of [c.doorSwitch, c.doorClosed]) assert.ok(DEVANAGARI.test(s), s);
    } else {
      for (const s of [c.doorSwitch, c.doorClosed]) assert.ok(!DEVANAGARI.test(s), s);
    }
  });

  test(`bina chaabi/button/rule wala darwaza: sirf band (${lang})`, () => {
    const b = play("no-way-door", lang);
    b.hold("ArrowRight", 300);
    assert.equal(b.els.status.textContent, COPY[lang].doorClosed, lang);
  });
}

test("darwaza jeet ke raaste mein: bina chaabi jeet nahi, maut bhi nahi", () => {
  const b = play("no-key");
  b.hold("ArrowRight", 600);
  assert.equal(b.els.status.textContent, COPY.hi.doorLocked);
  assert.deepEqual(b.transitions, [COPY.hi.score, COPY.hi.doorLocked]);
  // 600 frame dabaye rakha, HUD sirf 2 baar likha gaya (spam nahi).
  assert.equal(b.statusSets(), 2);
  assert.equal(b.cardEverOpened(), false);

  // Embedded sim se bhi: player darwaze par ruka, khula nahi, jeeta nahi.
  const { s, events } = embeddedRun("no-key");
  assert.equal(s.won, false);
  assert.equal(s.dead, false);
  assert.deepEqual([...s.keys], []);
  assert.deepEqual([...s.openedDoors], []);
  assert.ok(!events.some((e) => e.startsWith("doorOpen")), events.join(","));
  assert.ok(s.player.x + s.player.w <= 8 * 32 + 0.001, `player x ${s.player.x}`);
  assert.ok(s.player.x + s.player.w > 7 * 32, "darwaze tak pahuncha");
});

test("embedded sim asal play: key -> doorOpen -> win, kram exact", () => {
  const { s, events } = embeddedRun("key-door-win");
  assert.equal(s.won, true);
  assert.deepEqual(events, ["key:key1", "doorOpen:door1", "win:goal-1"]);
  assert.deepEqual([...s.keys], ["k1"]);
  assert.deepEqual([...s.openedDoors], ["door1"]);
});

test("bina chaabi baar-baar takrana: sandesh aata-jaata hai, spam nahi", () => {
  const b = play("no-key");
  for (let i = 0; i < 6; i++) {
    b.hold("ArrowRight", 240); // darwaze se takrao, dabaye rakho
    b.hold("ArrowLeft", 40); // peeche hato — sandesh hatna chahiye
  }
  b.hold("ArrowRight", 240);
  const expected = [COPY.hi.score];
  for (let i = 0; i < 6; i++) expected.push(COPY.hi.doorLocked, COPY.hi.score);
  expected.push(COPY.hi.doorLocked);
  assert.deepEqual(b.transitions, expected);
  // Har transition par exactly ek HUD write; frame-hisaab se spam
  // hota to writes hazaaron mein hote.
  assert.equal(b.statusSets(), expected.length);
  assert.equal(b.cardEverOpened(), false);
  assert.equal(b.els.status.textContent, COPY.hi.doorLocked);
});

test("chaabi + dusra darwaza: pehli chaabi dusra nahi kholti", () => {
  const b = play("two-doors-one-key");
  b.hold("ArrowRight", 700);
  // Pehla darwaza chup-chaap khula (sandesh nahi), dusre par atka.
  assert.deepEqual(b.transitions, [COPY.hi.score, COPY.hi.doorLocked]);
  assert.notEqual(b.els.status.textContent, COPY.hi.won);

  const { s, events } = embeddedRun("two-doors-one-key");
  assert.equal(s.won, false);
  assert.deepEqual([...s.keys], ["k1"]);
  assert.deepEqual([...s.openedDoors], ["door1"]);
  assert.deepEqual(events, ["key:key1", "doorOpen:door1"]);
  assert.ok(s.player.x + s.player.w <= 15 * 32 + 0.001, `player x ${s.player.x}`);
  assert.ok(s.player.x + s.player.w > 14 * 32, "dusre darwaze tak pahuncha");
});

test("dono chaabi milne par dono darwaze, jeet", () => {
  const b = play("two-doors-both-keys");
  b.hold("ArrowRight", 900);
  assert.equal(b.els.status.textContent, COPY.hi.won);
  assert.deepEqual(b.transitions, [COPY.hi.score, COPY.hi.won]);
  const { s, events } = embeddedRun("two-doors-both-keys");
  assert.equal(s.won, true);
  assert.deepEqual(events, [
    "key:key1",
    "doorOpen:door1",
    "key:key2",
    "doorOpen:door2",
    "win:goal-1",
  ]);
});

test("ek hi keyId ke do darwaze: ek chaabi dono kholti hai (kharch nahi hoti)", () => {
  const b = play("same-key-two-doors");
  b.hold("ArrowRight", 900);
  assert.equal(b.els.status.textContent, COPY.hi.won);
  const { s, events } = embeddedRun("same-key-two-doors");
  assert.deepEqual([...s.openedDoors].sort(), ["door1", "door2"]);
  assert.deepEqual(
    events.filter((e) => e.startsWith("doorOpen")),
    ["doorOpen:door1", "doorOpen:door2"],
  );
});

test("galat chaabi: sahi chaabi level mein hai to chaabi-salah, nahi to sirf band", () => {
  const a = play("wrong-key-gold-elsewhere");
  a.hold("ArrowRight", 400);
  assert.equal(a.els.status.textContent, COPY.hi.doorLocked);
  const { s } = embeddedRun("wrong-key-gold-elsewhere");
  assert.deepEqual([...s.keys], ["silver"]);
  assert.deepEqual([...s.openedDoors], []);
  assert.equal(s.won, false);

  // Sahi chaabi level mein hai hi nahi — "पहले चाबी लो" jhoothi salah
  // hoti, isliye sirf band hone ki baat.
  const b = play("wrong-key-only");
  b.hold("ArrowRight", 400);
  assert.equal(b.els.status.textContent, COPY.hi.doorClosed);
});

test("bina keyId wala darwaza: koi bhi chaabi kholti hai, bina chaabi salah aati hai", () => {
  const a = play("door-no-keyid-any-key");
  a.hold("ArrowRight", 700);
  assert.equal(a.els.status.textContent, COPY.hi.won);
  assert.deepEqual(a.transitions, [COPY.hi.score, COPY.hi.won]);

  const b = play("door-no-keyid-key-elsewhere");
  b.hold("ArrowRight", 400);
  assert.equal(b.els.status.textContent, COPY.hi.doorLocked);
});

test("switch dabane se darwaza khulta hai, jeet milti hai", () => {
  const b = play("switch-door-win");
  b.hold("ArrowRight", 700);
  assert.equal(b.els.status.textContent, COPY.hi.won);
  assert.ok(!b.transitions.includes(COPY.hi.doorSwitch));
  assert.ok(!b.transitions.includes(COPY.hi.doorLocked));
});

test("rule se khulne wala darwaza: pehle sirf band, coin ke baad jeet", () => {
  const b = play("rule-door");
  b.hold("ArrowRight", 400); // coin peeche chhoda, darwaze par atka
  assert.equal(b.els.status.textContent, COPY.hi.doorClosed);
  b.els.restart.click();
  b.frames(5);
  assert.equal(b.els.status.textContent, COPY.hi.score);
  b.hold("ArrowLeft", 150); // coin lo — rule darwaza khol dega
  b.hold("ArrowRight", 900);
  assert.equal(b.els.status.textContent, COPY.hi.won);
});

test("restart ke baad darwaza phir band, chaabi phir leni padti hai", () => {
  const b = play("restart-door");
  b.hold("ArrowLeft", 120); // chaabi
  b.hold("ArrowRight", 900); // darwaza khula, jeet
  assert.equal(b.els.status.textContent, COPY.hi.won);
  b.els.restart.click();
  b.frames(5);
  assert.equal(b.els.status.textContent, COPY.hi.score);
  b.hold("ArrowRight", 400); // bina chaabi seedha darwaze par
  assert.equal(b.els.status.textContent, COPY.hi.doorLocked);
  // Aur chaabi lekar phir khul bhi jaata hai (restart aadha nahi).
  b.hold("ArrowLeft", 90); // chaabi tak, kinare se gire bina
  b.hold("ArrowRight", 900);
  assert.equal(b.els.status.textContent, COPY.hi.won);
});
