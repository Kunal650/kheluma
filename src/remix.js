// Kheluma template remix one-tap start — Wave 3 Task 44 (pilot support).
// "Ek tap, apna version": startRemix(templateId) hands back a deep-copied
// game JSON the maker can immediately edit/save/share, without ever
// mutating the catalogue template. listRemixStarters() is the metadata
// a picker UI needs (hi/en), copied so callers cannot mutate templates.
//
// Relationship to existing APIs (read before writing this):
//   - templates.js templateCopy(id) already deep-copies + stamps a fresh
//     `<id>-remix-<n>` id; we build on it, then apply this task's title
//     suffix + author clearing + validator gate.
//   - share.js remixCopy() is for remixing a *shared* game (suffix
//     ' (रीमिक्स)' / ' (Remix)'); transfer.js sanitizeGame() strips
//     unknown top-level keys (id/author) on export/share, so the local
//     id/author set here never leak into shared/exported games.
//   - validator.js validateLevel() is the solvability gate: a remix
//     must introduce no new validator errors versus its template.
//
// Title suffix: Hindi ' (मेरा वर्शन)', Hinglish ' (mera version)',
// English ' (Remix)'. Schema name cap is 80 chars; the base name is
// trimmed so the suffix always fits whole.
// Author is cleared to '' — the remix is the new maker's to claim, the
// template author's name must not ride along. (Schema v1 templates carry
// no author field today; clearing is explicit so it stays true if one
// is added.)

import { TEMPLATES, getTemplate, templateCopy } from "./templates.js";
import { validateLevel } from "./validator.js";

export const REMIX_SUFFIX = Object.freeze({
  hi: " (मेरा वर्शन)",
  en: " (Remix)",
  hinglish: " (mera version)",
});

const MAX_NAME_CHARS = 80;

export const REMIX_LABELS = Object.freeze({
  hi: Object.freeze({
    remixThis: "रीमिक्स करो — अपनी कॉपी बनाओ",
    aria: (name) => `${name} का रीमिक्स शुरू करो — अपनी कॉपी बनाओ`,
  }),
  en: Object.freeze({
    remixThis: "Remix — make your own copy",
    aria: (name) => `Start a remix of ${name} — make your own copy`,
  }),
  hinglish: Object.freeze({
    remixThis: "Remix karo — apni copy banao",
    aria: (name) => `${name} ka remix shuru karo — apni copy banao`,
  }),
});

function unknownTemplateError(templateId) {
  const e = new Error(
    `startRemix: unknown template id ${JSON.stringify(templateId ?? null)} ` +
      `(known: ${TEMPLATES.map((t) => t.id).join(", ")})`,
  );
  e.name = "KhelumaRemixError";
  e.code = "UNKNOWN_TEMPLATE";
  e.templateId = templateId ?? null;
  return e;
}

/**
 * Metadata for every remix starter (one per template), hi/en/hinglish.
 * Returns fresh objects each call — mutating them cannot touch the
 * catalogue. `id` and `templateId` are the same value, for whichever
 * the caller (picker UI / startRemix) prefers.
 */
export function listRemixStarters() {
  return TEMPLATES.map((t) => ({
    id: t.id,
    templateId: t.id,
    name: { ...t.name },
    description: { ...t.description },
    difficulty: t.difficulty,
    tutorialEstimateMinutes: t.tutorialEstimateMinutes,
    remixLabel: {
      hi: REMIX_LABELS.hi.remixThis,
      en: REMIX_LABELS.en.remixThis,
      hinglish: REMIX_LABELS.hinglish.remixThis,
    },
    ariaLabel: {
      hi: REMIX_LABELS.hi.aria(t.name.hi),
      en: REMIX_LABELS.en.aria(t.name.en),
      hinglish: REMIX_LABELS.hinglish.aria(t.name.hinglish),
    },
  }));
}

/** True when `templateId` names a remixable template. */
export function isRemixStarter(templateId) {
  return getTemplate(templateId) !== null;
}

/**
 * One-tap remix start: deep-copied game JSON for `templateId` with
 *   - a fresh local project `id` (differs from the template id and from
 *     every other remix; inject `idGen`/`newId` to choose it),
 *   - title (`name`) suffixed ' (मेरा वर्शन)' (lang 'hi', default),
 *     ' (mera version)' ('hinglish') or ' (Remix)' ('en'), within the 80-char cap,
 *   - `author` cleared to '',
 *   - no new validator errors versus the template (validateLevel gate;
 *     pass validate:false only if the caller validates itself).
 * The catalogue template is never mutated. Editing the returned game
 * cannot affect the template or other remixes (deep copy).
 *
 * Throws KhelumaRemixError code UNKNOWN_TEMPLATE for an unknown id,
 * and code REMIX_VALIDATION_FAILED if the copy somehow fails the
 * validator gate (defensive; templates are validator-clean today).
 */
export function startRemix(templateId, { lang = "hi", idGen, newId, validate = true } = {}) {
  const template = getTemplate(templateId);
  if (!template) throw unknownTemplateError(templateId);

  const chosenId =
    typeof newId === "string" && newId
      ? newId
      : typeof idGen === "function"
        ? idGen()
        : undefined;
  // templateCopy deep-copies and stamps `<id>-remix-<n>` when no id given.
  const game = templateCopy(templateId, chosenId);
  if (!game || typeof game.id !== "string" || !game.id || game.id === templateId) {
    // idGen handed back something unusable / the template's own id.
    game.id = `${templateId}-remix-${Date.now().toString(36)}`;
  }

  const suffix = REMIX_SUFFIX[lang] ?? REMIX_SUFFIX.hi;
  const baseName =
    typeof template.game.name === "string" && template.game.name
      ? template.game.name
      : "मेरा गेम";
  game.name = baseName.slice(0, MAX_NAME_CHARS - suffix.length).trimEnd() + suffix;
  game.author = "";

  if (validate) {
    const before = new Set(validateLevel(template.game).errors.map((e) => e.code));
    const after = validateLevel(game);
    const newErrors = after.errors.filter((e) => !before.has(e.code));
    if (newErrors.length > 0) {
      const e = new Error(
        `startRemix: remix of ${templateId} introduced validator errors: ` +
          newErrors.map((x) => x.code).join(", "),
      );
      e.name = "KhelumaRemixError";
      e.code = "REMIX_VALIDATION_FAILED";
      e.errors = newErrors;
      throw e;
    }
  }
  return game;
}
