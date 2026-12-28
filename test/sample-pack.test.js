// Wave 4 Tasks 52-53: free Hindi sample pack + paid-pack spec draft.
// Assets exist and are original SVG/JSON text; template levels pass
// schema + level validator with zero errors/warnings; sounds match
// src/sfx.js names/params exactly; licence is CC BY 4.0 with the code
// MIT kept separate; the zero-dep zip builder produces a readable zip
// in a temp dir (never committed); the paid spec stays NOT FOR SALE.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { parseGame } from "../src/schema.js";
import { validateLevel } from "../src/validator.js";
import { SOUND_NAMES, SOUND_RECIPES } from "../src/sfx.js";
import { buildSamplePack, crc32, listPackFiles, PACK_DIR_NAME } from "../tools/build-sample-pack.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const PACK = join(ROOT, "assets", "sample-pack");
const DEVANAGARI = /[\u0900-\u097F]/;
const read = (rel) => readFileSync(join(PACK, rel), "utf8");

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

test("sample pack: structure, counts, manifest matches disk, no zip inside", () => {
  for (const rel of ["README.md", "LICENSE", "manifest.json", "sounds/sounds.json"]) {
    assert.ok(existsSync(join(PACK, rel)), `${rel} exists`);
  }
  const tiles = readdirSync(join(PACK, "tiles")).filter((f) => f.endsWith(".svg"));
  const sprites = readdirSync(join(PACK, "sprites")).filter((f) => f.endsWith(".svg"));
  const templates = readdirSync(join(PACK, "templates")).filter((f) => f.endsWith(".json"));
  assert.equal(tiles.length, 9, "9 tiles (ids 1-9)");
  assert.equal(sprites.length, 10, "10 sprites");
  assert.equal(templates.length, 2, "2 template levels");

  const all = walk(PACK);
  assert.ok(!all.some((f) => f.endsWith(".zip")), "zip is a build artifact, not in the pack");

  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.licence, "CC BY 4.0");
  assert.equal(manifest.original, true);
  assert.deepEqual(manifest.counts, { tiles: 9, sprites: 10, sounds: 11, templates: 2 });
  // Manifest lists every pack file except itself, and nothing missing.
  assert.deepEqual([...manifest.files].sort(), all.filter((f) => f !== "manifest.json").sort());
  for (const rel of manifest.files) assert.ok(existsSync(join(PACK, rel)), `manifest file ${rel}`);
});

test("sample pack SVGs: original text art, titled, no external refs/scripts/images", () => {
  const svgs = walk(PACK).filter((f) => f.endsWith(".svg"));
  assert.equal(svgs.length, 19);
  for (const rel of svgs) {
    const text = read(rel);
    assert.ok(text.startsWith("<svg "), `${rel} starts with <svg`);
    assert.ok(text.trimEnd().endsWith("</svg>"), `${rel} ends with </svg>`);
    assert.match(text, /<title>[^<]*[\u0900-\u097F][^<]*<\/title>/, `${rel} Hindi title`);
    assert.match(text, /Original art for the Kheluma Hindi sample pack/, `${rel} original note`);
    assert.ok(!/<script/i.test(text), `${rel} no script`);
    assert.ok(!/<image/i.test(text), `${rel} no embedded image`);
    assert.ok(!/href\s*=/i.test(text), `${rel} no href`);
    // The only URL allowed is the SVG XML namespace.
    const urls = text.match(/https?:\/\/[^\s"']+/g) ?? [];
    assert.deepEqual(urls, ["http://www.w3.org/2000/svg"], `${rel} no external URL`);
    const size = rel.startsWith("tiles/") ? 32 : 64;
    assert.ok(text.includes(`viewBox="0 0 ${size} ${size}"`), `${rel} viewBox ${size}`);
  }
});

test("sample pack sounds: names and params identical to src/sfx.js", () => {
  const doc = JSON.parse(read("sounds/sounds.json"));
  assert.deepEqual(Object.keys(doc.sounds).sort(), [...SOUND_NAMES].sort());
  for (const name of SOUND_NAMES) {
    const entry = doc.sounds[name];
    assert.match(entry.labelHi, DEVANAGARI, `${name} Hindi label`);
    assert.ok(entry.labelEn?.trim(), `${name} English label`);
    // Exact recipe equality: the pack must never drift from sfx.js.
    assert.deepEqual(entry.notes, SOUND_RECIPES[name].map((n) => ({ ...n })), `${name} notes`);
    for (const note of entry.notes) {
      assert.ok(note.freq > 0 && note.dur > 0 && note.at >= 0, `${name} sane timing/freq`);
      assert.ok(["sine", "square", "triangle", "sawtooth"].includes(note.type), `${name} wave`);
      assert.ok(note.gain > 0 && note.gain <= 1, `${name} gain`);
    }
  }
});

test("sample pack templates: schema + validator PASS, Hindi signboards", () => {
  const files = readdirSync(join(PACK, "templates")).filter((f) => f.endsWith(".json")).sort();
  assert.deepEqual(files, ["gaon-ki-subah.json", "kuaan-ki-chaabi.json"]);
  for (const file of files) {
    const text = read(join("templates", file));
    const parsed = parseGame(text);
    assert.equal(parsed.ok, true, `${file} schema: ${JSON.stringify(parsed.errors)}`);
    const game = parsed.game;
    assert.match(game.name, DEVANAGARI, `${file} Hindi name`);
    const v = validateLevel(game);
    assert.equal(v.ok, true, `${file} validator: ${JSON.stringify(v.errors)}`);
    assert.deepEqual(v.errors, [], `${file} no errors`);
    assert.deepEqual(v.warnings, [], `${file} no warnings`);
    assert.deepEqual(v.unreachable, [], `${file} nothing unreachable`);
    assert.ok(v.solutionLength > 10, `${file} solution length ${v.solutionLength}`);
    const signs = game.entities.filter((e) => e.type === "signboard");
    assert.ok(signs.length >= 2, `${file} signboards`);
    for (const s of signs) {
      assert.match(s.props.textHi, DEVANAGARI, `${file} sign Hindi`);
      assert.ok(s.props.textEn?.trim(), `${file} sign English`);
    }
    assert.ok(game.rules.length >= 1, `${file} has a Jab/Agar/Toh rule`);
  }
});

test("sample pack licence/README: CC BY 4.0 assets, MIT code separate, Hindi+English", () => {
  const licence = read("LICENSE");
  assert.match(licence, /Creative Commons Attribution 4\.0 International/);
  assert.match(licence, /CC BY 4\.0/);
  assert.match(licence, /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(licence, /Attribution/);
  assert.match(licence, DEVANAGARI, "licence explains in Hindi too");
  // Code licence stays separate and unchanged.
  assert.match(licence, /source code is NOT part of this pack/);
  assert.match(licence, /MIT License/);
  const rootLicence = readFileSync(join(ROOT, "LICENSE"), "utf8");
  assert.match(rootLicence, /^MIT License/);

  const readme = read("README.md");
  assert.match(readme, DEVANAGARI, "README Hindi");
  assert.match(readme, /What's inside/, "README English");
  assert.match(readme, /CC BY 4\.0/);
  assert.match(readme, /original/i);
  assert.match(readme, /build-sample-pack\.mjs/, "README says how to build the zip");
});

test("zip builder: readable zip in temp dir, entries + contents verified", () => {
  const tmp = mkdtempSync(join(tmpdir(), "kheluma-sample-pack-"));
  try {
    const outFile = join(tmp, "nested", "kheluma-sample-pack.zip");
    const { bytes, files } = buildSamplePack({ outFile });
    const zip = readFileSync(outFile);
    assert.equal(zip.length, bytes);
    assert.ok(bytes > 0, "zip non-empty");

    // Rebuild is byte-identical (fixed timestamps, sorted entries).
    const again = buildSamplePack({ outFile: join(tmp, "again.zip") });
    assert.deepEqual(readFileSync(again.outFile), zip, "reproducible zip");

    // Entries: every pack file under kheluma-sample-pack/, sorted.
    const expected = listPackFiles(PACK).map((rel) => `${PACK_DIR_NAME}/${rel}`);
    assert.deepEqual(files, expected);
    assert.deepEqual(files, [...files].sort(), "entries sorted");
    for (const must of ["README.md", "LICENSE", "manifest.json", "sounds/sounds.json",
      "templates/gaon-ki-subah.json", "templates/kuaan-ki-chaabi.json"]) {
      assert.ok(files.includes(`${PACK_DIR_NAME}/${must}`), `zip contains ${must}`);
    }

    // Parse the end-of-central-directory record.
    const eocd = zip.length - 22;
    assert.equal(zip.readUInt32LE(eocd), 0x06054b50, "EOCD signature");
    assert.equal(zip.readUInt16LE(eocd + 10), files.length, "entry count");
    const centralOffset = zip.readUInt32LE(eocd + 16);
    const centralSize = zip.readUInt32LE(eocd + 12);
    assert.equal(centralOffset + centralSize, eocd, "central directory bounds");

    // Walk the central directory; inflate each entry via its local
    // header and compare bytes + CRC against the source file.
    let p = centralOffset;
    const seen = [];
    for (let i = 0; i < files.length; i++) {
      assert.equal(zip.readUInt32LE(p), 0x02014b50, "central signature");
      const method = zip.readUInt16LE(p + 10);
      const crc = zip.readUInt32LE(p + 16);
      const compSize = zip.readUInt32LE(p + 20);
      const nameLen = zip.readUInt16LE(p + 28);
      const extraLen = zip.readUInt16LE(p + 30);
      const commentLen = zip.readUInt16LE(p + 32);
      const localOffset = zip.readUInt32LE(p + 42);
      const name = zip.subarray(p + 46, p + 46 + nameLen).toString("utf8");
      seen.push(name);
      assert.equal(method, 8, `${name} deflate method`);

      assert.equal(zip.readUInt32LE(localOffset), 0x04034b50, `${name} local signature`);
      const localNameLen = zip.readUInt16LE(localOffset + 26);
      const localExtraLen = zip.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const inflated = inflateRawSync(zip.subarray(dataStart, dataStart + compSize));
      const source = readFileSync(join(PACK, name.slice(PACK_DIR_NAME.length + 1)));
      assert.deepEqual(inflated, source, `${name} round-trips`);
      assert.equal(crc32(source), crc, `${name} CRC`);
      p += 46 + nameLen + extraLen + commentLen;
    }
    assert.deepEqual(seen, files, "central directory names");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("paid pack spec: draft only, NOT FOR SALE, ₹499 locked, pilot gate, no income promise", () => {
  const spec = readFileSync(join(ROOT, "docs", "PAID-PACK-SPEC.md"), "utf8");
  assert.match(spec, /NOT FOR SALE/);
  assert.match(spec, /DRAFT ONLY|draft only/i);
  assert.match(spec, /₹499/);
  assert.match(spec, /does \*\*not\*\* change pricing|दाम \*\*नहीं बदलती\*\*/);
  assert.match(spec, /[Pp]ilot gate/);
  assert.match(spec, /10 creators/);
  assert.match(spec, /No checkout/);
  assert.match(spec, /no income|No income|कमाई का वादा नहीं/);
  assert.match(spec, /no raw resale/i);
  assert.match(spec, /[Cc]ommercial use/);
  assert.match(spec, DEVANAGARI, "spec has Hindi");
  // Honest zeros, and contents framed as a plan, not inventory.
  assert.match(spec, /0 users/);
  assert.match(spec, /₹0 revenue/);
});
