// Kheluma template remix one-tap start: startRemix(templateId)
// deep-copied game deta hai jo turant edit/save/share ho sake;
// catalogue template kabhi mutate nahi hota. listRemixStarters()
// picker metadata (hi/en/hinglish, copies) deta hai.
// templates.js templateCopy() par banta hai (+ title suffix, author
// clear, validator gate). share.js remixCopy() shared game ke liye
// hai; transfer.js sanitizeGame() id/author share/export se hata
// deta hai, isliye local id/author bahar leak nahi hote.
// Title suffix hi ' (मेरा वर्शन)' / hinglish ' (mera version)' /
// en ' (Remix)', 80-char cap ke andar poora fit. Author '' —
// template author ka naam saath nahi jaana chahiye.

import { TEMPLATES, getTemplate, templateCopy } from "./templates.js";
import { validateLevel } from "./validator.js";
import { MAX_NAME_CHARS, cleanGameName } from "./schema.js";
import { tri, triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

export const REMIX_SUFFIX = tri(" (मेरा वर्शन)", " (Remix)", " (mera version)");

export const REMIX_LABELS = triTable({
  remixThis: ["रीमिक्स करो — अपनी कॉपी बनाओ", "Remix — make your own copy", "Remix karo — apni copy banao"],
  aria: [(name) => `${name} का रीमिक्स शुरू करो — अपनी कॉपी बनाओ`, (name) => `Start a remix of ${name} — make your own copy`, (name) => `${name} ka remix shuru karo — apni copy banao`],
});

/** Wave 42 Task 274: 1 nayi validator error par "error", 2+ par
 * purana "errors" roop byte-barkarar. Sankhya nahi jodi — code
 * list hi sach hai, count invent nahi hota. */
export function remixValidatorErrorMessage(templateId, newErrors) {
  const codes = (Array.isArray(newErrors) ? newErrors : [])
    .map((x) => x?.code).join(", ");
  const noun = Array.isArray(newErrors) && newErrors.length === 1
    ? "error" : "errors";
  return `startRemix: remix of ${templateId} introduced validator ${noun}: ${codes}`;
}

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

/** Har remix starter ki metadata (hi/en/hinglish), fresh objects
 * har baar; id aur templateId ek hi value. */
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
 * One-tap remix: deep-copied game, fresh local id (idGen/newId
 * injectable), title suffix lang ke hisaab se (80-char cap ke
 * andar), author '', template ke muqable koi naya validator error
 * nahi (validate:false sirf jab caller khud validate kare).
 * Catalogue kabhi mutate nahi hota.
 * Throws KhelumaRemixError: UNKNOWN_TEMPLATE / REMIX_VALIDATION_FAILED.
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
  // templateCopy: deep-copy + `<id>-remix-<n>` stamp.
  const game = templateCopy(templateId, chosenId);
  if (!game || typeof game.id !== "string" || !game.id || game.id === templateId) {
    // idGen handed back something unusable / the template's own id.
    game.id = `${templateId}-remix-${Date.now().toString(36)}`;
  }

  const suffix = REMIX_SUFFIX[lang] ?? REMIX_SUFFIX.hi;
  // Grapheme-safe budget (Task 194): suffix poora, akshar aadha nahi.
  const baseName =
    cleanGameName(template.game.name, MAX_NAME_CHARS - [...suffix].length) || "मेरा गेम";
  game.name = baseName + suffix;
  game.author = "";

  if (validate) {
    const before = new Set(validateLevel(template.game).errors.map((e) => e.code));
    const after = validateLevel(game);
    const newErrors = after.errors.filter((e) => !before.has(e.code));
    if (newErrors.length > 0) {
      const e = new Error(remixValidatorErrorMessage(templateId, newErrors));
      e.name = "KhelumaRemixError";
      e.code = "REMIX_VALIDATION_FAILED";
      e.errors = newErrors;
      throw e;
    }
  }
  return game;
}
