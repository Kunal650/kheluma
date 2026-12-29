import { TEMPLATES, getTemplate, templateCopy } from "./templates.js";
import { validateLevel } from "./validator.js";
import { MAX_NAME_CHARS, cleanGameName } from "./schema.js";
import { tri, triTable } from './strings.js'; // Task 171: tri rows
export const REMIX_SUFFIX = tri(" (मेरा वर्शन)", " (Remix)", " (mera version)");
export const REMIX_LABELS = triTable({
  remixThis: ["रीमिक्स करो — अपनी कॉपी बनाओ", "Remix — make your own copy", "Remix karo — apni copy banao"],
  aria: [(name) => `${name} का रीमिक्स शुरू करो — अपनी कॉपी बनाओ`, (name) => `Start a remix of ${name} — make your own copy`, (name) => `${name} ka remix shuru karo — apni copy banao`],
});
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
export function isRemixStarter(templateId) {
  return getTemplate(templateId) !== null;
}
export function startRemix(templateId, { lang = "hi", idGen, newId, validate = true } = {}) {
  const template = getTemplate(templateId);
  if (!template) throw unknownTemplateError(templateId);
  const chosenId =
    typeof newId === "string" && newId
      ? newId
      : typeof idGen === "function"
        ? idGen()
        : undefined;
  const game = templateCopy(templateId, chosenId);
  if (!game || typeof game.id !== "string" || !game.id || game.id === templateId) {
    game.id = `${templateId}-remix-${Date.now().toString(36)}`;
  }
  const suffix = REMIX_SUFFIX[lang] ?? REMIX_SUFFIX.hi;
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