// Task 222: export haar/jeet Hindi copy jaanch.
//
// Exported standalone HTML ko asal mein boot karke (fake DOM,
// test/export-play-sim.test.mjs wala tareeka) har haalat ki HUD copy
// teeno bhasha mein pin ki jaati hai: jeet + share prompt, haar
// (jaan khatam / samay khatam — alag-alag), band darwaza, aur dobara
// khelo (restart button). Sirf HTML mein string hona kaafi nahi —
// script ke andar teeno bhasha ki copy rehti hai, isliye pin
// DISPLAYED HUD par hai.
//
// Task 222 mein mila aur fix hua (src/exporter.js bootstrap):
//   - Haar copy editor ki thi ("बनाओ दबाकर फिर खेलो" / "press Edit,
//     then Play") — export mein Banano/Edit button hai hi nahi.
//     Ab kaaran (jaan/samay) + asal restart button ka naam aata hai,
//     aur editor wali copy export file mein jaati hi nahi.
//   - Band darwaze par HUD chup tha (score dikhta rehta tha).
//     Ab "🔒 दरवाज़ा बंद है — पहले चाबी लो" (tri) aata hai.
//   - Jeet par share prompt export mein tha hi nahi. Ab jeet wali
//     line ke saath doston ko file bhejne ki line judti hai; koi
//     prize/cash/play-and-earn daava nahi (footer mein uska
//     spasht inkaar pehle se hai, woh bhi pin hai).
//
// Honest limits: fake DOM, pixels nahi. Real phone UNTESTED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEmptyGame } from "../src/schema.js";
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
  EXPORT_UI,
} from "../src/exporter.js";
import { WIN_SHARE_LABELS } from "../src/win-share-prompt.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const jsModules = {};
for (const name of [...EXPORT_REQUIRED_MODULES, "sfx"]) {
  jsModules[name] = read(`../src/${name}.js`);
}
const SOURCES = { css: read("../styles.css"), jsModules };

// Asal copy — badlegi to ye test jaan-boojh kar fail hoga.
const COPY = {
  hi: {
    score: "सिक्के",
    won: "🎉 मंज़िल मिल गई!",
    sharePrompt: "🔗 ये गेम दोस्तों को भेजो — ये फ़ाइल आगे भेज दो",
    deadLives: "💥 जान खत्म! 🔁 फिर से शुरू करो दबाकर दोबारा खेलो",
    deadTime: "⏱ समय खत्म! 🔁 फिर से शुरू करो दबाकर दोबारा खेलो",
    doorLocked: "🔒 दरवाज़ा बंद है — पहले चाबी लो",
    restart: "🔁 फिर से शुरू करो",
    footer:
      "खेलुमा से बनाया गया — गेम बनाना हमेशा मुफ़्त, MIT ओपन सोर्स। बनाने का औज़ार है — खेलकर कमाई वाला नहीं।",
    editorDead: "बनाओ दबाकर फिर खेलो",
    sharePhrase: "दोस्तों को भेजो",
  },
  en: {
    score: "Coins",
    won: "🎉 You reached the goal!",
    sharePrompt: "🔗 Send this game to your friends — forward this file",
    deadLives: "💥 Out of lives! Press 🔁 Restart to play again",
    deadTime: "⏱ Time up! Press 🔁 Restart to play again",
    doorLocked: "🔒 The door is locked — get the key first",
    restart: "🔁 Restart",
    footer:
      "Made with Kheluma — editor free forever, MIT open source. Maker tool — never play-and-earn.",
    editorDead: "press Edit, then Play",
    sharePhrase: "Send this game to your friends",
  },
  hinglish: {
    score: "Sikke",
    won: "🎉 Manzil mil gayi!",
    sharePrompt: "🔗 Ye game doston ko bhejo — ye file aage bhej do",
    deadLives: "💥 Jaan khatam! 🔁 Phir se shuru karo dabakar dobara khelo",
    deadTime: "⏱ Samay khatam! 🔁 Phir se shuru karo dabakar dobara khelo",
    doorLocked: "🔒 Darwaza band hai — pehle chaabi lo",
    restart: "🔁 Phir se shuru karo",
    footer:
      "Kheluma se banaya gaya — game banana hamesha muft, MIT open source. Banane ka auzaar hai — khelkar kamai wala nahi.",
    editorDead: "Banao dabakar phir khelo",
    sharePhrase: "doston ko bhejo",
  },
};
const DEVANAGARI = /[\u0900-\u097F]/;

// --- fake DOM boot of the exported file (export-play-sim pattern) ---
function bootExported(html) {
  const match = html.match(/<script>\n([\s\S]*)\n<\/script>/);
  assert.ok(match, "export has one inline script block");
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
  const makeEl = (id) => ({
    id,
    hidden: false,
    textContent: "",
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
    getAttribute() {
      return null;
    },
    querySelector() {
      if (!this.dismissBtn) this.dismissBtn = makeEl("dismiss");
      return this.dismissBtn;
    },
    querySelectorAll: () => [],
    click() {
      for (const fn of this.listeners.click || []) fn({ preventDefault() {} });
    },
  });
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
  new Function(
    "document",
    "window",
    "performance",
    "requestAnimationFrame",
    "navigator",
    match[1],
  )(fakeDocument, fakeWindow, performance, (cb) => {
    rafCallback = cb;
  }, {});
  let now = performance.now();
  const frames = (n) => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60;
      const cb = rafCallback;
      rafCallback = null;
      assert.ok(cb, "export keeps requesting animation frames");
      cb(now);
      if (!els.card.hidden) els.card.dismissBtn.click();
    }
  };
  const key = (type, code) => {
    for (const fn of winListeners[type] || []) fn({ code, preventDefault() {} });
  };
  return { els, frames, key };
}

// Ek hi chhota level, haalat ke hisaab se badla hua: start (1,10),
// floor y=11, goal (18,10).
function gameFor(kind) {
  const game = createEmptyGame({ name: "Probe", width: 20, height: 12 });
  if (kind === "win") game.entities.find((e) => e.type === "goal").x = 1;
  if (kind === "lives") {
    game.settings = { lives: 1 };
    game.entities.push({ id: "hz1", type: "hazard", x: 1, y: 10 });
  }
  if (kind === "time") game.settings = { timeLimitSec: 1 };
  if (kind === "door" || kind === "door-key") {
    game.entities.push(
      { id: "door1", type: "door", x: 3, y: 10, props: { keyId: "k1" } },
      {
        id: "key1",
        type: "key",
        x: kind === "door-key" ? 2 : 18,
        y: kind === "door-key" ? 10 : 9,
        props: { keyId: "k1" },
      },
    );
  }
  if (kind === "custom-win" || kind === "custom-lose") {
    game.settings = { endText: { win: "शाबाश!", lose: "कोई बात नहीं" } };
    if (kind === "custom-win") game.entities.find((e) => e.type === "goal").x = 1;
    else {
      game.settings.lives = 1;
      game.entities.push({ id: "hz1", type: "hazard", x: 1, y: 10 });
    }
  }
  return game;
}

function playExport(kind, lang, frames = 30) {
  const out = buildExportHtml(gameFor(kind), SOURCES, { lang });
  assert.equal(out.ok, true, `${kind}/${lang}: ${JSON.stringify(out.errors)}`);
  const boot = bootExported(out.html);
  if (kind.startsWith("door")) {
    boot.key("keydown", "ArrowRight");
    boot.frames(frames);
    boot.key("keyup", "ArrowRight");
  } else {
    boot.frames(frames);
  }
  return { out, ...boot };
}

for (const lang of ["hi", "en", "hinglish"]) {
  test(`export jeet/haar/darwaza/share copy exact (${lang})`, () => {
    const c = COPY[lang];

    // Jeet + share prompt: HUD exact, restart button exact.
    const win = playExport("win", lang);
    assert.equal(win.els.status.textContent, `${c.won} · ${c.sharePrompt}`);
    assert.equal(win.els.restart.textContent, c.restart);
    // Asal strings file ke andar bhi hain.
    for (const s of [c.won, c.sharePrompt, c.deadLives, c.deadTime, c.doorLocked, c.restart]) {
      assert.ok(win.out.html.includes(s), `${lang}: export HTML mein ${s}`);
    }
    // Editor wali haar copy export file mein kahin nahi (teeno bhasha).
    for (const other of Object.values(COPY)) {
      assert.ok(!win.out.html.includes(other.editorDead), `editor copy leak: ${other.editorDead}`);
    }

    // Haar — jaan khatam: kaaran + asal restart button ka naam.
    const lives = playExport("lives", lang);
    assert.equal(lives.els.status.textContent, c.deadLives);
    assert.ok(c.deadLives.includes(c.restart), "haar copy restart button ka naam leti hai");
    // Dobara khelo: restart dabate hi HUD score par wapas.
    lives.els.restart.click();
    assert.ok(
      lives.els.status.textContent.startsWith(`${c.score}: 0`),
      `restart ke baad HUD: ${lives.els.status.textContent}`,
    );

    // Haar — samay khatam: jaan wali copy se alag, kaaran saaf.
    const time = playExport("time", lang, 90);
    assert.equal(time.els.status.textContent, c.deadTime);
    assert.notEqual(c.deadTime, c.deadLives);

    // Band darwaza (chaabi door hai): wajah wala sandesh, score nahi.
    const door = playExport("door", lang, 180);
    assert.equal(door.els.status.textContent, c.doorLocked);

    // Aadha anuvaad nahi: hi Devanagari, en/hinglish mein Devanagari
    // nahi, hinglish English ki copy nahi.
    const shown = [c.won, c.sharePrompt, c.deadLives, c.deadTime, c.doorLocked, c.restart];
    if (lang === "hi") {
      for (const s of shown) assert.ok(DEVANAGARI.test(s), `hi mein Devanagari: ${s}`);
    } else {
      for (const s of shown) assert.ok(!DEVANAGARI.test(s), `${lang} mein Devanagari nahi: ${s}`);
    }
    if (lang === "hinglish") {
      for (const key of ["won", "sharePrompt", "deadLives", "deadTime", "doorLocked", "restart"]) {
        assert.notEqual(COPY.hinglish[key], COPY.en[key], `hinglish != en: ${key}`);
      }
    }

    // Koi prize/cash/play-and-earn daava nahi; footer mein inkaar exact.
    const claim = /prize|cash|earn|kamai|inaam|इनाम|कमाई|₹|\$\d/i;
    for (const s of shown) assert.ok(!claim.test(s), `daava nahi: ${s}`);
    assert.equal(EXPORT_UI[lang].footer, c.footer);
    assert.ok(win.out.html.includes(c.footer), `${lang}: footer export mein`);
    assert.ok(!/prize|cash|inaam|इनाम/i.test(win.out.html), "poori file mein prize/cash nahi");

    // Share phrase app ke win-share prompt jaisi hi hai (button naam
    // docs se match — docs wala check neeche alag test mein).
    assert.ok(c.sharePrompt.includes(c.sharePhrase), `${lang}: share phrase`);
    assert.ok(
      WIN_SHARE_LABELS[lang].title.includes(c.sharePhrase),
      `${lang}: app prompt title mein wahi phrase`,
    );
  });
}

test("chaabi mil jaaye to band-darwaza sandesh nahi aata (teeno bhasha)", () => {
  for (const lang of ["hi", "en", "hinglish"]) {
    const { els } = playExport("door-key", lang, 60);
    assert.notEqual(els.status.textContent, COPY[lang].doorLocked, lang);
  }
});

test("creator ka apna jeet/haar sandesh (endText) jeet-ta hai, share line phir bhi judti hai", () => {
  const win = playExport("custom-win", "hi");
  assert.equal(win.els.status.textContent, `शाबाश! · ${COPY.hi.sharePrompt}`);
  const lose = playExport("custom-lose", "hi");
  assert.equal(lose.els.status.textContent, "कोई बात नहीं");
});

test("button/phrase naam docs se match karte hain", () => {
  const winShareDoc = read("../docs/WIN-SHARE-PROMPT.md");
  // Doc mein line wrap hai, isliye do hisso mein jaancho.
  assert.ok(winShareDoc.includes("🎉 तुम जीत गए! ये गेम"));
  assert.ok(winShareDoc.includes("दोस्तों को भेजो?"));
  assert.ok(winShareDoc.includes("[🔗 दोस्तों को भेजो] [बाद में]"));
  assert.ok(COPY.hi.sharePrompt.includes("दोस्तों को भेजो"));
  const playSimDoc = read("../docs/EXPORT-PLAY-SIM.md");
  assert.ok(playSimDoc.includes(COPY.hi.won), "jeet copy EXPORT-PLAY-SIM doc jaisi");
  assert.ok(playSimDoc.includes("सिक्के: 0"), "restart HUD doc jaisa");
});
