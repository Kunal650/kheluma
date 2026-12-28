// Wave 13 Task 128: sample pack landing page (sample-pack.html).
// Page exists as a standalone Hindi-first static file (inline CSS,
// zero external refs), states the CC BY 4.0 licence honestly (free,
// credit, commercial use allowed, MIT code separate), gives the true
// zip story (zip is a build artifact, NOT committed — no fake direct
// download link), and every count on the page matches the real files
// in assets/sample-pack/ so the page cannot drift from the pack.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const PACK = join(ROOT, "assets", "sample-pack");
const DEVANAGARI = /[\u0900-\u097F]/;
const html = readFileSync(join(ROOT, "sample-pack.html"), "utf8");

function walk(dir, prefix = "") {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) out.push(...walk(full, rel));
    else out.push(rel);
  }
  return out;
}

function actualCounts() {
  const sounds = JSON.parse(readFileSync(join(PACK, "sounds", "sounds.json"), "utf8"));
  return {
    tiles: readdirSync(join(PACK, "tiles")).filter((f) => f.endsWith(".svg")).length,
    sprites: readdirSync(join(PACK, "sprites")).filter((f) => f.endsWith(".svg")).length,
    sounds: Object.keys(sounds.sounds).length,
    templates: readdirSync(join(PACK, "templates")).filter((f) => f.endsWith(".json")).length,
    files: walk(PACK).length,
  };
}

test("sample-pack.html exists, Hindi-first standalone page, mobile viewport", () => {
  assert.ok(existsSync(join(ROOT, "sample-pack.html")), "page exists at repo root");
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/, "Hindi-first page");
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<style>/, "inline CSS");
  assert.match(html, /@media \(max-width:/, "mobile-friendly rules");
  assert.match(html, DEVANAGARI, "Hindi text present");
  assert.ok(html.includes("खेलुमा हिन्दी सैंपल पैक"), "pack name in Hindi");
  assert.ok(
    html.includes("Kheluma: make 2D games in your browser"),
    "exact descriptor present"
  );
  // Honest zeros, no income promise, not play-and-earn.
  assert.ok(html.includes("users 0"), "honest users 0");
  assert.ok(html.includes("revenue ₹0"), "honest revenue ₹0");
  assert.ok(html.includes("play-and-earn"), "not play-and-earn stated");
  assert.match(html, /कमाई का कोई वादा नहीं/, "no income promise in Hindi");
});

test("zero external refs: no http anywhere, no link/img/script/fetch", () => {
  assert.ok(!/https?:\/\//i.test(html), "no http(s) URL anywhere on the page");
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']\/\//i, "no protocol-relative refs");
  assert.doesNotMatch(html, /<link\b/i, "no stylesheet/manifest links");
  assert.doesNotMatch(html, /<img\b/i, "no images to fetch");
  assert.doesNotMatch(html, /<script\b/i, "no scripts at all");
  assert.doesNotMatch(html, /@import\b|url\(/i, "no CSS imports/urls");
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
});

test("counts on the page match the real assets on disk", () => {
  const actual = actualCounts();
  // Every data-count marker on the page must equal the disk truth,
  // and each kind must appear at least once.
  const seen = {};
  for (const m of html.matchAll(/data-count="(tiles|sprites|sounds|templates|files)">(\d+)</g)) {
    const [, kind, shown] = m;
    assert.equal(Number(shown), actual[kind], `page ${kind} count ${shown} vs disk ${actual[kind]}`);
    seen[kind] = (seen[kind] ?? 0) + 1;
  }
  for (const kind of Object.keys(actual)) {
    assert.ok(seen[kind] >= 1, `page shows a ${kind} count`);
  }
  // Manifest agrees with both (page, manifest, disk — one truth).
  const manifest = JSON.parse(readFileSync(join(PACK, "manifest.json"), "utf8"));
  assert.deepEqual(manifest.counts, {
    tiles: actual.tiles,
    sprites: actual.sprites,
    sounds: actual.sounds,
    templates: actual.templates,
  });
});

test("every pack file is named on the page (tiles, sprites, templates, sounds)", () => {
  for (const rel of walk(PACK)) {
    if (rel === "manifest.json") continue; // linked by name below instead
    assert.ok(html.includes(rel.split("/").pop()), `page names ${rel}`);
  }
  const sounds = JSON.parse(readFileSync(join(PACK, "sounds", "sounds.json"), "utf8"));
  for (const name of Object.keys(sounds.sounds)) {
    assert.ok(html.includes(`<code>${name}</code>`), `page names sound ${name}`);
  }
  // Template Hindi names, read from the template files themselves.
  for (const file of readdirSync(join(PACK, "templates")).filter((f) => f.endsWith(".json"))) {
    const game = JSON.parse(readFileSync(join(PACK, "templates", file), "utf8"));
    assert.ok(html.includes(game.name), `page shows template name ${game.name}`);
  }
});

test("licence stated honestly: CC BY 4.0, free, credit, commercial use, MIT separate", () => {
  assert.ok(html.includes("CC BY 4.0"), "CC BY 4.0 mentioned");
  assert.ok(html.includes("Creative Commons Attribution 4.0 International"), "full licence name");
  assert.match(html, /मुफ़्त/, "free stated in Hindi");
  assert.match(html, /[Cc]ommercial use/, "commercial use allowed, as the licence says");
  assert.match(html, /बेचे जाने वाले गेम/, "commercial example in Hindi");
  assert.match(html, /Credit दो/, "attribution condition in Hindi");
  assert.match(html, /बदलाव किए हों/, "indicate-changes condition");
  assert.match(html, /extra रोक नहीं/, "no additional restrictions condition");
  // Exact attribution line from the pack manifest/LICENSE.
  const manifest = JSON.parse(readFileSync(join(PACK, "manifest.json"), "utf8"));
  assert.ok(html.includes(manifest.attribution), "exact credit line from manifest");
  // Code licence kept separate.
  assert.match(html, /code[\s\S]{0,80}MIT/, "MIT code licence kept separate");
});

test("zip story is true: not committed, no fake download link, build command given", () => {
  // Ground truth: no zip anywhere in the repo tree (build artifact).
  const repoZips = walk(ROOT).filter(
    (f) => f.endsWith(".zip") && !f.startsWith("node_modules/")
  );
  assert.deepEqual(repoZips, [], "no zip committed in the repo");
  // So the page must not link to one...
  assert.doesNotMatch(html, /href\s*=\s*["'][^"']*\.zip/i, "no fake direct zip link");
  // ...and must say so plainly, with the real build route.
  assert.match(html, /Zip फ़ाइल repo में commit नहीं है/, "page admits zip is not committed");
  assert.ok(html.includes("node tools/build-sample-pack.mjs"), "build command on page");
  assert.ok(existsSync(join(ROOT, "tools", "build-sample-pack.mjs")), "build script exists");
  assert.ok(html.includes("kheluma-sample-pack.zip"), "output zip name stated");
  assert.ok(html.includes("assets/sample-pack/"), "folder route stated");
});

test("relative links on the page all point at files that exist", () => {
  const hrefs = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 4, "page links to pack files and home");
  for (const href of hrefs) {
    assert.ok(!href.startsWith("/") && !href.includes(":"), `relative link only: ${href}`);
    assert.ok(existsSync(join(ROOT, href)), `link target exists: ${href}`);
  }
});
