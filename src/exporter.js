// Kheluma single-file HTML export — Wave 1 Task 22, Wave 2 Task 33
// (exported player language follows the lang param: hi/en/hinglish).
// buildExportHtml(game, runtimeSources) produces ONE .html file that
// plays the game offline: no server, no account, zero external requests.
// Send it on WhatsApp, put it on a pen drive, open it from file:// —
// it just plays. Hindi-first UI, touch + keyboard, low-end friendly.
//
// How it works (no bundler, no dependencies):
//   - The coordinator passes runtime sources as strings:
//       { css, jsModules: { signboard: '...', rules: '...', ... } }
//     (in the browser: fetch the src files once, or inline them at build
//     time; in Node/tests: read them from disk).
//   - Each module is wrapped in its own IIFE scope, so top-level helper
//     names (err, isPlainObject, normalizeLang, ...) can never collide
//     across modules. `import { a as b } from './x.js'` becomes a
//     destructure from the module registry; `export` declarations are
//     collected into the registry entry. Modules are emitted in
//     dependency (topological) order parsed from their imports.
//   - The game JSON is embedded escaped (\u003c etc.), so signboard text
//     like "</script><script>alert(1)</script>" is inert data, never a
//     script breakout. Inlined JS/CSS likewise escape "</script" /
//     "</style" / "<!--" sequences.
//   - A small standalone player bootstrap (below) wires sim + renderer +
//     input + touch + rules + signboard cards, mirroring app.js play
//     mode. Editor/storage/validator/app modules are NOT needed and
//     should not be passed (app.js expects the full editor DOM).
//   - Optional: pass the `sfx` module too and event sounds play, with a
//     mute toggle. Absent sfx = silent export, still fully playable.
//
// Supported module syntax (everything in src/ today): named imports
// (single- or multi-line, with `as` aliases), side-effect imports,
// `export const/let/var/function/async function/class NAME`, and
// `export { a, b as c }` (with or without `from`). NOT supported —
// rejected with EXPORT_UNSUPPORTED_SOURCE instead of silently breaking:
// default imports/exports, namespace imports, dynamic import(),
// top-level await. Sources containing network-loading constructs
// (fetch/XHR/WebSocket/@import/url(//...)/src="http...") are rejected
// with EXPORT_EXTERNAL_REF: an export must make zero external requests.
//
// Deterministic: same game + same sources -> byte-identical html
// (no timestamps, no randomness). Size cap EXPORT_MAX_BYTES (2 MiB):
// over-cap exports are still returned with overCap:true + hi/en warning.
//
// Vanilla JS, no dependencies, browser + Node compatible.
import { validateGame } from './schema.js';
import { sanitizeGame, gameFilename } from './transfer.js';
import { escapeHTML } from './signboard.js';

export const EXPORT_MAX_BYTES = 2 * 1024 * 1024;

/** Languages the exported player UI can speak. Hindi is the fallback. */
export const EXPORT_LANGS = ['hi', 'en', 'hinglish'];

/** Unknown/missing lang -> 'hi' (Hindi-first, never throws). */
export function normalizeExportLang(lang) {
  return EXPORT_LANGS.includes(lang) ? lang : 'hi';
}

// Static player chrome per language. Dynamic HUD/touch/signboard strings
// come from the bundled strings/touch/signboard modules, localised in
// the bootstrap below. The English descriptor is brand text and stays
// verbatim in every language.
const EXPORT_UI = {
  hi: {
    htmlLang: 'hi',
    titleBrand: 'खेलुमा | Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. ऑफ़लाइन खेलो, बिना खाते के, एक ही फ़ाइल।',
    descriptorLine: 'Kheluma: make 2D games in your browser · ऑफ़लाइन खेलो, बिना खाते के।',
    canvasAria: 'गेम कैनवस',
    restart: '🔁 फिर से शुरू करो',
    sound: 'आवाज़',
    help: 'कीबोर्ड: ← → चलो, ↑ / Space कूदो। फ़ोन पर नीचे वाले बटन दबाओ।',
    footer: 'खेलुमा से बनाया गया — एडिटर हमेशा मुफ़्त, MIT ओपन सोर्स। बनाने का औज़ार है — खेलकर कमाई वाला नहीं।',
  },
  en: {
    htmlLang: 'en',
    titleBrand: 'Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. Playable offline, single file, no account.',
    descriptorLine: 'Kheluma: make 2D games in your browser · Play offline, no account needed.',
    canvasAria: 'Game canvas',
    restart: '🔁 Restart',
    sound: 'Sound',
    help: 'Keyboard: ← → move, ↑ / Space jump. On phone use the buttons below.',
    footer: 'Made with Kheluma — editor free forever, MIT open source. Maker tool — never play-and-earn.',
  },
  hinglish: {
    // BCP 47 for Hindi in Latin script; the lang param stays 'hinglish'.
    htmlLang: 'hi-Latn',
    titleBrand: 'Kheluma: make 2D games in your browser',
    meta: 'Kheluma: make 2D games in your browser. Offline khelo, bina khate ke, ek hi file.',
    descriptorLine: 'Kheluma: make 2D games in your browser · Offline khelo, bina khate ke.',
    canvasAria: 'Khel ka canvas',
    restart: '🔁 Phir se shuru karo',
    sound: 'Awaaz',
    help: 'Keyboard: ← → chalo, ↑ / Space koodo. Phone par neeche wale button dabao.',
    footer: 'Kheluma se banaya gaya — editor hamesha muft, MIT open source. Banane ka auzaar hai — khelkar kamai wala nahi.',
  },
};
/** Modules the standalone player needs. `sfx` is optional. */
export const EXPORT_REQUIRED_MODULES = [
  'signboard',
  'rules',
  'schema',
  'sim',
  'renderer',
  'input',
  'touch',
  'strings',
];
// Emission tie-break order for modules with no dependency relation.
const MODULE_ORDER = [...EXPORT_REQUIRED_MODULES, 'sfx'];

function err(code, message) {
  return { code, path: '', message };
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

/** 'src/sim.js' | './sim.js' | 'sim.js' | 'sim' -> 'sim' */
function normalizeModuleName(name) {
  return String(name).split('/').pop().replace(/\.m?js$/, '');
}

// ------------------------------------------------------- source transform
const IMPORT_FROM_RE = /^\s*import\s+(.+?)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/;
const IMPORT_SIDE_EFFECT_RE = /^\s*import\s+(['"])([^'"]+)\1\s*;?\s*$/;
const EXPORT_DECL_RE =
  /^(\s*)export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/;
const EXPORT_LIST_RE =
  /^\s*export\s*\{([^}]*)\}\s*(?:from\s+(['"])([^'"]+)\2)?\s*;?\s*$/;

/** Parse '{ a, b as c }' into [{ local, exported }] (import direction). */
function parseBindings(text) {
  const inner = text.trim().replace(/^\{/, '').replace(/\}$/, '');
  if (!inner.trim()) return [];
  return inner
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [first, second] = part.split(/\s+as\s+/).map((s) => s.trim());
      return { first, second: second || first };
    });
}

/**
 * Transform one ES module source into registry-IIFE body code.
 * Returns { code, deps, exports } or { error }.
 */
function transformModule(name, source) {
  const lines = source.split('\n');
  const out = [];
  const deps = [];
  const exportEntries = []; // "exported: local" strings for the return object
  const unsupported = (what) => ({
    error: err(
      'EXPORT_UNSUPPORTED_SOURCE',
      `module "${name}": ${what} is not supported in single-file export`
    ),
  });

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Multi-line named import: accumulate until the `from '...'` line.
    if (/^\s*import\s*\{/.test(line) && !IMPORT_FROM_RE.test(line)) {
      const start = i;
      while (i < lines.length && !IMPORT_FROM_RE.test(lines[i])) i++;
      if (i >= lines.length) return unsupported('unterminated import');
      line = lines.slice(start, i + 1).join(' ');
    }

    const importFrom = line.match(IMPORT_FROM_RE);
    if (importFrom) {
      const [, bindings, , specifier] = importFrom;
      const dep = normalizeModuleName(specifier);
      deps.push(dep);
      const trimmed = bindings.trim();
      if (trimmed.startsWith('*')) return unsupported('namespace import');
      if (!trimmed.startsWith('{')) return unsupported('default import');
      const pairs = parseBindings(trimmed).map(({ first, second }) =>
        first === second ? first : `${first}: ${second}`
      );
      if (pairs.length) {
        out.push(`const { ${pairs.join(', ')} } = __kheluma_modules[${JSON.stringify(dep)}];`);
      }
      continue;
    }
    const sideEffect = line.match(IMPORT_SIDE_EFFECT_RE);
    if (sideEffect) {
      deps.push(normalizeModuleName(sideEffect[2]));
      continue;
    }
    if (/^\s*import[\s({]/.test(line)) return unsupported('import form');

    if (/^\s*export\s+default\b/.test(line)) return unsupported('default export');
    const exportList = line.match(EXPORT_LIST_RE);
    if (exportList) {
      const [, list, , specifier] = exportList;
      if (specifier) {
        const dep = normalizeModuleName(specifier);
        deps.push(dep);
        for (const { first, second } of parseBindings(`{${list}}`)) {
          exportEntries.push(
            `${second}: __kheluma_modules[${JSON.stringify(dep)}].${first}`
          );
        }
      } else {
        for (const { first, second } of parseBindings(`{${list}}`)) {
          exportEntries.push(first === second ? first : `${second}: ${first}`);
        }
      }
      continue;
    }
    const exportDecl = line.match(EXPORT_DECL_RE);
    if (exportDecl) {
      exportEntries.push(exportDecl[3]);
      out.push(line.replace(/^(\s*)export\s+/, '$1'));
      continue;
    }
    if (/^\s*export[\s{]/.test(line)) return unsupported('export form');

    out.push(line);
  }

  const body = out.join('\n');
  if (/\bimport\s*\(/.test(body)) return unsupported('dynamic import()');
  // Top-level await would break inside a plain IIFE. Heuristic: an
  // `await` on a line that starts at brace depth 0 (await inside async
  // functions is indented within braces and stays legal).
  let depth = 0;
  for (const line of body.split('\n')) {
    if (depth === 0 && /(^|[=(:,]\s*)await\s/.test(line.trim())) {
      return unsupported('top-level await');
    }
    for (const ch of line) {
      if (ch === '{') depth++;
      else if (ch === '}') depth = Math.max(0, depth - 1);
    }
  }

  return { code: body, deps, exportEntries };
}

/** Topological order (deps first); deterministic tie-break. Null on cycle. */
function orderModules(transformed) {
  const rank = (name) => {
    const idx = MODULE_ORDER.indexOf(name);
    return idx >= 0 ? idx : MODULE_ORDER.length;
  };
  const names = [...transformed.keys()].sort(
    (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)
  );
  const ordered = [];
  const state = new Map(); // name -> 'visiting' | 'done'
  let cycle = false;
  const visit = (name) => {
    if (state.get(name) === 'done') return;
    if (state.get(name) === 'visiting') {
      cycle = true;
      return;
    }
    state.set(name, 'visiting');
    for (const dep of transformed.get(name).deps) {
      if (transformed.has(dep)) visit(dep);
    }
    state.set(name, 'done');
    ordered.push(name);
  };
  for (const name of names) visit(name);
  return cycle ? null : ordered;
}

// ---------------------------------------------------------- external refs
const EXTERNAL_PATTERNS = [
  { re: /@import\b/, what: '@import' },
  { re: /url\(\s*['"]?\s*(?:https?:)?\/\//i, what: 'url(//...)' },
  { re: /\b(?:src|href)\s*=\s*['"]\s*(?:https?:)?\/\//i, what: 'src/href to external URL' },
  { re: /\bfetch\s*\(/, what: 'fetch()' },
  { re: /\bXMLHttpRequest\b/, what: 'XMLHttpRequest' },
  { re: /\bWebSocket\s*\(/, what: 'WebSocket' },
  { re: /\bimportScripts\s*\(/, what: 'importScripts()' },
  { re: /\bsendBeacon\s*\(/, what: 'sendBeacon()' },
];

function scanExternal(text, where, findings) {
  for (const { re, what } of EXTERNAL_PATTERNS) {
    if (re.test(text)) findings.push(`${where}: ${what}`);
  }
}

// ---------------------------------------------------------------- escaping
/** Escape a JSON text for safe embedding inside an inline <script>. */
function escapeJsonForScript(json) {
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Neutralise script/style breakout sequences inside inlined sources.
 * '<\/script' inside a JS string/regex/comment means exactly '</script',
 * so behaviour is unchanged; in CSS strings '\/' is an escaped '/'.
 */
function escapeInlineJs(source) {
  return source.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
}
function escapeInlineCss(source) {
  return source.replace(/<\/style/gi, '<\\/style').replace(/<!--/g, '<\\!--');
}

// ------------------------------------------------------------- player boot
// Standalone player, embedded via Function#toString. It runs only inside
// the exported file, where __KHELUMA_GAME__ and __kheluma_modules exist.
// Keep it dependency-free beyond the registry; mirror app.js play mode.
function khelumaExportBootstrap(exportLang) {
  var M = __kheluma_modules;
  var game = __KHELUMA_GAME__;
  var lang = exportLang === 'en' || exportLang === 'hinglish' ? exportLang : 'hi';
  // Fallbacks keep the HUD in-language even if a bundled strings module
  // predates a language table; bundled strings win when present.
  var FALLBACK = {
    hi: { score: 'सिक्के', won: '🎉 मंज़िल मिल गई!', dead: '💥 ओह! फिर कोशिश करो', restart: '🔁 फिर से शुरू करो', sound: 'आवाज़' },
    en: { score: 'Coins', won: '🎉 You reached the goal!', dead: '💥 Ouch! Try again', restart: '🔁 Restart', sound: 'Sound' },
    hinglish: { score: 'Sikke', won: '🎉 Manzil mil gayi!', dead: '💥 Oh! Phir koshish karo', restart: '🔁 Phir se shuru karo', sound: 'Awaaz' },
  };
  var S = {};
  var bundled = (M.strings && M.strings.STRINGS && M.strings.STRINGS[lang]) || {};
  for (var fk in FALLBACK[lang]) S[fk] = FALLBACK[lang][fk];
  for (var bk in bundled) S[bk] = bundled[bk];
  // touch.js/signboard.js speak hi/en; translate their chrome for
  // hinglish (and drop the bilingual aria labels) so the exported
  // player speaks one language. Game content text is untouched.
  function localizeChrome(html) {
    var swaps = {
      hi: [
        ['खेल के बटन / Game controls', 'खेल के बटन'],
        ['aria-label="बायाँ / Left"', 'aria-label="बायाँ"'],
        ['aria-label="दायाँ / Right"', 'aria-label="दायाँ"'],
        ['aria-label="कूदो / Jump"', 'aria-label="कूदो"'],
      ],
      en: [
        ['Game controls / खेल के बटन', 'Game controls'],
        ['aria-label="बायाँ / Left"', 'aria-label="Left"'],
        ['aria-label="दायाँ / Right"', 'aria-label="Right"'],
        ['aria-label="कूदो / Jump"', 'aria-label="Jump"'],
      ],
      hinglish: [
        ['खेल के बटन / Game controls', 'Khel ke button'],
        ['aria-label="बायाँ / Left"', 'aria-label="Baayaan"'],
        ['aria-label="दायाँ / Right"', 'aria-label="Daayaan"'],
        ['aria-label="कूदो / Jump"', 'aria-label="Koodo"'],
        ['>बायाँ<', '>Baayaan<'],
        ['>दायाँ<', '>Daayaan<'],
        ['>कूदो<', '>Koodo<'],
        ['aria-label="बोर्ड का संदेश"', 'aria-label="Board ka sandesh"'],
        ['>ठीक है<', '>Theek hai<'],
      ],
    }[lang];
    var out = html;
    for (var i = 0; i < swaps.length; i++) out = out.split(swaps[i][0]).join(swaps[i][1]);
    return out;
  }
  var doc = document;
  var canvas = doc.getElementById('game');
  var ctx = canvas.getContext('2d');
  var status = doc.getElementById('status');
  var cardEl = doc.getElementById('card');
  var viewport = { w: canvas.width, h: canvas.height };
  var input = M.input.createInputState();
  var touchEl = doc.getElementById('touch');
  if (touchEl && M.touch) {
    touchEl.innerHTML = localizeChrome(M.touch.touchControlsHTML(lang));
    M.touch.bindTouchButtons(touchEl, input);
  }
  M.input.attachKeyboard(doc.defaultView || doc, input);

  var sfx = null;
  if (M.sfx && typeof M.sfx.createSfx === 'function') {
    try { sfx = M.sfx.createSfx(); } catch (e) { sfx = null; }
  }
  var muteBtn = doc.getElementById('mute');
  if (muteBtn) {
    if (!sfx) muteBtn.hidden = true;
    else {
      var syncMute = function () {
        muteBtn.textContent = sfx.isMuted() ? '🔇' : '🔊';
        muteBtn.setAttribute('aria-label', S.sound);
      };
      muteBtn.addEventListener('click', function () {
        sfx.setMuted(!sfx.isMuted());
        syncMute();
      });
      syncMute();
    }
  }

  var EVENT_TO_RULE = {
    coin: 'coinCollected', key: 'keyCollected', doorOpen: 'doorOpened',
    switch: 'switchPressed', checkpoint: 'checkpointReached', enemyStomp: 'enemyStomped',
  };
  var sim = null;
  var ruleEngine = null;
  var stomps = 0;
  var cardOpen = false;

  function hideCard() {
    if (cardEl) { cardEl.hidden = true; cardEl.innerHTML = ''; }
    cardOpen = false;
  }
  function showCard(html) {
    if (!cardEl) return;
    cardEl.innerHTML = localizeChrome(html);
    cardEl.hidden = false;
    cardOpen = true;
    var btn = cardEl.querySelector('[data-dismiss], [data-action="dismiss-signboard"]');
    if (btn) btn.addEventListener('click', hideCard);
  }
  function hud() {
    if (sim.won) return S.won;
    if (sim.dead) return S.dead;
    var time = sim.timeLeft === null || sim.timeLeft === undefined
      ? '' : ' · ⏱ ' + Math.ceil(sim.timeLeft);
    return S.score + ': ' + sim.score + ' · ❤️ ' + (sim.lives == null ? 3 : sim.lives) + time;
  }
  function draw() {
    M.renderer.drawGame(ctx, sim.game, sim, viewport, { freshStats: true });
    status.textContent = hud();
  }
  function handleEvents() {
    var events = sim.events || [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (sfx && M.sfx.soundForEvent) {
        var sound = M.sfx.soundForEvent(ev.type);
        if (sound) sfx.play(sound);
      }
      if (ev.type === 'signboard') {
        var entity = null;
        for (var j = 0; j < sim.game.entities.length; j++) {
          if (sim.game.entities[j].id === ev.id) entity = sim.game.entities[j];
        }
        var card = entity && M.signboard.createTextCard(entity, lang);
        if (card) showCard(M.signboard.signboardCardHTML(card, lang));
      }
      if (ev.type === 'enemyStomp') stomps += 1;
      var ruleEvent = EVENT_TO_RULE[ev.type];
      if (ruleEngine && ruleEvent) {
        ruleEngine.fire(ruleEvent, {
          coins: sim.collected.size, stomps: stomps, score: sim.score,
          doorId: ev.id, switchId: ev.id, checkpointId: ev.id,
        }, sim);
      }
    }
    if (ruleEngine) {
      ruleEngine.fire('scoreAtLeast', { score: sim.score }, sim);
      if (sim.timeLeft !== null && sim.timeLeft !== undefined) {
        ruleEngine.fire('timerBelow', { timeLeft: sim.timeLeft }, sim);
      }
    }
    if (sim.pendingText) {
      var text = lang === 'en'
        ? sim.pendingText.textEn || sim.pendingText.textHi
        : sim.pendingText.textHi || sim.pendingText.textEn;
      if (text) showCard(M.signboard.signboardCardHTML({ id: 'rule-text', text: text, lang: lang }, lang));
      sim.pendingText = null;
    }
    if (sim.pendingSound) {
      if (sfx) sfx.play(sim.pendingSound);
      sim.pendingSound = null;
    }
  }
  function restart() {
    // Fresh deep copy every run: play never mutates the embedded game.
    sim = M.sim.createSim(JSON.parse(JSON.stringify(game)));
    stomps = 0;
    hideCard();
    ruleEngine = M.rules.createRuleEngine(sim.game.rules || []);
    if (ruleEngine.ok) ruleEngine.fire('gameStart', {}, sim);
    draw();
  }
  var restartBtn = doc.getElementById('restart');
  if (restartBtn) {
    restartBtn.textContent = S.restart;
    restartBtn.addEventListener('click', restart);
  }
  restart();

  var last = performance.now();
  var acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!cardOpen && !sim.won && !sim.dead) {
      while (acc >= 1 / 60) {
        M.sim.stepSim(sim, input, 1 / 60);
        handleEvents();
        acc -= 1 / 60;
        if (cardOpen) break;
      }
      draw();
    } else {
      acc = 0;
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Fallback styling when the coordinator passes no css (styles.css is
// preferred: same look as the editor). Export-only additions always apply.
const FALLBACK_CSS = [
  '*{box-sizing:border-box}',
  'body{margin:0;font-family:system-ui,"Noto Sans Devanagari",sans-serif;background:#fff8ec;color:#2b2118}',
  'header,main,footer{max-width:1060px;margin:0 auto;padding:10px 12px}',
  'h1{margin:6px 0 2px;font-size:28px}',
  'button{min-height:48px;min-width:48px;padding:8px 12px;border:2px solid #c98f2e;border-radius:12px;background:#fff;font:inherit;font-size:15px;cursor:pointer;touch-action:manipulation}',
  'canvas#game{display:block;width:100%;height:auto;border:3px solid #2b2118;border-radius:12px;background:#bfe8ff;touch-action:none}',
  '#status{min-height:24px;font-weight:700;margin:8px 2px}',
  '.touch-controls{display:flex;justify-content:space-between;gap:10px;margin:8px 0}',
  '.touch-btn{flex:1;min-width:48px;min-height:64px;font-size:22px;font-weight:700;background:#ffe9b8;touch-action:none;user-select:none}',
  '.text-card,.signboard-card{border:3px solid #6b4423;border-radius:12px;background:#fff3d6;padding:12px 14px;font-size:17px;line-height:1.5}',
  '.help{font-size:14px;line-height:1.5}',
].join('\n');
const EXPORT_CSS = '.export-bar{display:flex;gap:6px;align-items:center;margin:6px 0}';

function formatKb(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(bytes < 100 * 1024 ? 1 : 0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Safe download filename for the exported game: '<slug>.html'. */
export function exportFilename(game) {
  const name =
    game && typeof game === 'object' && !Array.isArray(game) ? game.name : undefined;
  return gameFilename(name).replace(/\.json$/, '.html');
}

/**
 * Build a single-file playable HTML export.
 *   buildExportHtml(game, { css, jsModules: { name: source, ... } }, { lang })
 * `lang` ('hi' | 'en' | 'hinglish', default/fallback 'hi') sets the
 * exported player's UI language: static chrome, HUD, touch labels,
 * signboard/rule cards (game text picks textEn for 'en', else textHi).
 * It may also be passed as runtimeSources.lang, or as a bare string
 * third argument; the options argument wins. Coordinator wiring:
 * pass the editor's current lang, e.g. buildExportHtml(game, sources,
 * { lang }) — and show sizeReport[lang] (hinglish included).
 * Returns { ok, html, bytes, overCap, lang, sizeReport: {hi,en,hinglish},
 *           externalRequests, filename, errors, warnings }.
 * - `bytes` is the UTF-8 byte length of `html`; `sizeReport` is a
 *   ready-to-show hi/en/hinglish line (size vs 2 MiB cap, 0 external requests,
 *   offline). Over-cap exports return ok:true, overCap:true + warning.
 * - Invalid game / missing or unsupported runtime / external-loading
 *   constructs return ok:false, html:null, named error codes:
 *   schema codes, EXPORT_MISSING_RUNTIME, EXPORT_UNSUPPORTED_SOURCE,
 *   EXPORT_EXTERNAL_REF, EXPORT_CYCLE.
 * - The embedded game is the sanitised form (transfer.js).
 */
export function buildExportHtml(game, runtimeSources = {}, options = {}) {
  const filename = exportFilename(game);
  const opts = typeof options === 'string' ? { lang: options }
    : options && typeof options === 'object' ? options : {};
  const lang = normalizeExportLang(
    opts.lang ?? (runtimeSources && typeof runtimeSources === 'object'
      ? runtimeSources.lang : undefined)
  );
  const ui = EXPORT_UI[lang];
  const fail = (errors, warnings = [], externalRequests = 0) => ({
    ok: false,
    html: null,
    bytes: 0,
    overCap: false,
    lang,
    sizeReport: { hi: '', en: '', hinglish: '' },
    externalRequests,
    filename,
    errors,
    warnings,
  });

  const { ok, errors } = validateGame(game);
  if (!ok) return fail(errors);
  const { game: clean, warnings } = sanitizeGame(game);

  const sources =
    runtimeSources && typeof runtimeSources === 'object' ? runtimeSources : {};
  const jsModules =
    sources.jsModules && typeof sources.jsModules === 'object' ? sources.jsModules : {};
  const provided = new Map();
  for (const [key, source] of Object.entries(jsModules)) {
    if (typeof source === 'string') provided.set(normalizeModuleName(key), source);
  }
  const missing = EXPORT_REQUIRED_MODULES.filter((name) => !provided.has(name));
  if (missing.length) {
    return fail(
      [
        err(
          'EXPORT_MISSING_RUNTIME',
          `missing runtime module source(s): ${missing.join(', ')}`
        ),
      ],
      warnings
    );
  }

  const transformed = new Map();
  for (const [name, source] of provided) {
    const result = transformModule(name, source);
    if (result.error) return fail([result.error], warnings);
    transformed.set(name, result);
  }
  // Every import must resolve inside the bundle — no file/network loads.
  const unresolved = [];
  for (const [name, result] of transformed) {
    for (const dep of result.deps) {
      if (!transformed.has(dep)) unresolved.push(`${name} -> ${dep}`);
    }
  }
  if (unresolved.length) {
    return fail(
      [err('EXPORT_MISSING_RUNTIME', `unresolved import(s): ${unresolved.join(', ')}`)],
      warnings
    );
  }
  const ordered = orderModules(transformed);
  if (!ordered) {
    return fail([err('EXPORT_CYCLE', 'runtime modules have an import cycle')], warnings);
  }

  const css =
    typeof sources.css === 'string' && sources.css.trim() ? sources.css : FALLBACK_CSS;

  // Zero external requests is a hard requirement, checked on everything
  // except the game JSON (inert data) and the escaped title.
  const findings = [];
  scanExternal(css, 'css', findings);
  for (const name of ordered) scanExternal(provided.get(name), `module "${name}"`, findings);
  if (findings.length) {
    return fail(
      [
        err(
          'EXPORT_EXTERNAL_REF',
          `export would load external resources: ${findings.join('; ')}`
        ),
      ],
      warnings,
      findings.length
    );
  }
  // Bare URLs in comments/strings load nothing, but flag them so the
  // "no external URLs" claim stays literally true for shipped exports.
  for (const name of ordered) {
    if (/https?:\/\//.test(provided.get(name))) {
      warnings.push({
        code: 'EXTERNAL_URL_TEXT',
        path: name,
        message: `module "${name}" contains a URL in text/comments (loads nothing)`,
      });
    }
  }
  if (/https?:\/\//.test(css)) {
    warnings.push({
      code: 'EXTERNAL_URL_TEXT',
      path: 'css',
      message: 'css contains a URL in text/comments (loads nothing)',
    });
  }

  const moduleCode = ordered
    .map((name) => {
      const { code, exportEntries } = transformed.get(name);
      return [
        `__kheluma_modules[${JSON.stringify(name)}] = (() => {`,
        '"use strict";',
        escapeInlineJs(code),
        `return { ${exportEntries.join(', ')} };`,
        '})();',
      ].join('\n');
    })
    .join('\n');

  const gameJson = escapeJsonForScript(JSON.stringify(clean));
  const title = escapeHTML(clean.name);
  const script = [
    '"use strict";',
    `const __KHELUMA_GAME__ = ${gameJson};`,
    'const __kheluma_modules = {};',
    moduleCode,
    `(${escapeInlineJs(khelumaExportBootstrap.toString())})(${JSON.stringify(lang)});`,
  ].join('\n');

  const html = [
    '<!DOCTYPE html>',
    `<html lang="${ui.htmlLang}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title} — ${escapeHTML(ui.titleBrand)}</title>`,
    `<meta name="description" content="${escapeHTML(ui.meta)}">`,
    '<style>',
    escapeInlineCss(css),
    EXPORT_CSS,
    '</style>',
    '</head>',
    '<body>',
    '<header>',
    `<h1>${title}</h1>`,
    `<p class="descriptor">${escapeHTML(ui.descriptorLine)}</p>`,
    '</header>',
    '<main>',
    `<canvas id="game" width="1024" height="448" aria-label="${escapeHTML(ui.canvasAria)}"></canvas>`,
    '<div id="card" hidden></div>',
    '<p id="status" role="status"></p>',
    '<div class="export-bar">',
    `<button id="restart" type="button">${escapeHTML(ui.restart)}</button>`,
    `<button id="mute" type="button" aria-label="${escapeHTML(ui.sound)}">🔊</button>`,
    '</div>',
    '<div id="touch"></div>',
    `<p class="help">${escapeHTML(ui.help)}</p>`,
    '</main>',
    '<footer>',
    `<p>${escapeHTML(ui.footer)}</p>`,
    '</footer>',
    '<script>',
    script,
    '</script>',
    '</body>',
    '</html>',
    '',
  ].join('\n');

  const bytes = byteLength(html);
  const overCap = bytes > EXPORT_MAX_BYTES;
  if (overCap) {
    warnings.push({
      code: 'EXPORT_OVER_CAP',
      path: '',
      message: `export is ${formatKb(bytes)}, over the ${formatKb(EXPORT_MAX_BYTES)} cap`,
    });
  }
  return {
    ok: true,
    html,
    bytes,
    overCap,
    lang,
    sizeReport: {
      hi: `फ़ाइल का आकार: ${formatKb(bytes)} (सीमा ${formatKb(EXPORT_MAX_BYTES)}) · बाहरी रिक्वेस्ट: 0 · इंटरनेट के बिना चलेगी${overCap ? ' · ⚠️ सीमा से बड़ी है' : ''}`,
      en: `File size: ${formatKb(bytes)} (cap ${formatKb(EXPORT_MAX_BYTES)}) · External requests: 0 · Plays offline${overCap ? ' · ⚠️ over cap' : ''}`,
      hinglish: `File ka size: ${formatKb(bytes)} (seema ${formatKb(EXPORT_MAX_BYTES)}) · Bahari request: 0 · Internet ke bina chalegi${overCap ? ' · ⚠️ seema se badi hai' : ''}`,
    },
    externalRequests: 0,
    filename,
    errors: [],
    warnings,
  };
}
