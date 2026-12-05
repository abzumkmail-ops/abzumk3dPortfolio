// Central access to environment variables with validation.
// Netlify Functions expose env vars on process.env (and Netlify.env); we read process.env.

const PROD_HOST = "rovoxel.netlify.app";

export class ConfigError extends Error {}

function read(name) {
  const v = process.env[name];
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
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
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new ConfigError("SITE_URL is not a valid URL");
  }
  return u.origin;
}

export function isLocalSite() {
  const host = new URL(siteUrl()).hostname;
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * Mock mode lets you test the whole UI without Roblox. It is only allowed when
 * SITE_URL points at localhost and the function is not running in Netlify's
 * production context. If someone sets DEV_MOCK_ROBLOX=true anywhere else, every
 * API call fails loudly instead of silently handing out fake ownership.
 */
export function mockMode() {
  if (read("DEV_MOCK_ROBLOX") !== "true") return false;
  const host = new URL(siteUrl()).hostname;
  const context = read("CONTEXT");
  if (host === PROD_HOST || host.endsWith(".netlify.app") || !isLocalSite() || context === "production") {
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
