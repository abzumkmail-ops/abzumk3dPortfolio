// Environment access for Cloudflare Pages Functions.
// Cloudflare passes variables and bindings (DB, PACKS) per request in context.env;
// every function calls bindEnv(context.env) first (done by handler() in http.mjs).
// Tests (plain Node) fall back to process.env.

let ENV = null;

export function bindEnv(env) {
  ENV = env || {};
}

export function getEnv() {
  if (ENV) return ENV;
  return typeof process !== "undefined" ? process.env : {};
}

export class ConfigError extends Error {}

function read(name) {
  const v = getEnv()[name];
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
}

export function binding(name) {
  return getEnv()[name];
}

export function required(name) {
  const v = read(name);
  if (!v) throw new ConfigError(`Missing environment variable ${name}`);
  return v;
}

export function optional(name, fallback = undefined) {
  return read(name) ?? fallback;
}

export function siteUrl() {
  const raw = required("SITE_URL");
  try {
    return new URL(raw).origin;
  } catch {
    throw new ConfigError("SITE_URL is not a valid URL");
  }
}

export function isLocalSite() {
  const host = new URL(siteUrl()).hostname;
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * Mock mode lets you test the whole UI without Roblox. It only works when
 * SITE_URL is localhost. If DEV_MOCK_ROBLOX=true is set anywhere else, every
 * API call fails loudly instead of handing out fake ownership.
 */
export function mockMode() {
  if (read("DEV_MOCK_ROBLOX") !== "true") return false;
  if (!isLocalSite()) {
    throw new ConfigError("DEV_MOCK_ROBLOX=true is only allowed with a localhost SITE_URL. Refusing to run.");
  }
  return true;
}

export function freePackRequiresLogin() {
  return read("FREE_PACK_REQUIRES_LOGIN") !== "false";
}

export function cookieSecure() {
  return new URL(siteUrl()).protocol === "https:";
}
