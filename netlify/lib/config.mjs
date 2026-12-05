// Pack catalogue helpers. The data comes from config/packs.json, copied into
// packs.generated.mjs by `npm run build` (scripts/build-pages.mjs).
import data from "./packs.generated.mjs";

export const SITE = data.site;
export const PACKS = data.packs;

const bySlug = new Map(PACKS.map((p) => [p.slug, p]));

export function getPack(slug) {
  return typeof slug === "string" ? bySlug.get(slug) || null : null;
}

export const BUNDLE = PACKS.find((p) => p.kind === "bundle") || null;
export const PAID_PACKS = PACKS.filter((p) => p.kind === "pack");

/** Every gamepass id we ever need to check (paid packs + bundle). */
export const ALL_PASS_IDS = [...new Set(PACKS.filter((p) => p.gamepassId).map((p) => String(p.gamepassId)))];

/**
 * Turn a set of owned gamepass ids into a {slug: boolean} map.
 * Rule: a paid pack is owned when the user owns its own pass OR the bundle pass.
 * Free packs are reported as owned (unlocked) for any signed-in user.
 */
export function ownershipFromPasses(ownedPassIds) {
  const owned = new Set([...ownedPassIds].map(String));
  const hasBundle = BUNDLE ? owned.has(String(BUNDLE.gamepassId)) : false;
  const result = {};
  for (const p of PACKS) {
    if (p.kind === "free") result[p.slug] = true;
    else if (p.kind === "bundle") result[p.slug] = hasBundle;
    else result[p.slug] = owned.has(String(p.gamepassId)) || hasBundle;
  }
  return result;
}
