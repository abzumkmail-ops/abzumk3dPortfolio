// Small HTTP helpers shared by all functions.
import { ConfigError, siteUrl, cookieSecure, bindEnv } from "./env.mjs";

const NO_STORE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function json(data, status = 200, extraHeaders = {}) {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8", ...NO_STORE });
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else headers.set(k, v);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function redirect(location, cookies = []) {
  const headers = new Headers({ Location: location, ...NO_STORE });
  cookies.forEach((c) => headers.append("Set-Cookie", c));
  return new Response(null, { status: 302, headers });
}

export function parseCookies(req) {
  const out = {};
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k && !(k in out)) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function cookie(name, value, { maxAge, path = "/", sameSite = "Lax" } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, "HttpOnly", `SameSite=${sameSite}`];
  if (cookieSecure()) parts.push("Secure");
  if (typeof maxAge === "number") parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
  return parts.join("; ");
}

export function clearCookie(name, path = "/") {
  return cookie(name, "", { maxAge: 0, path });
}

/**
 * CSRF protection for state-changing requests: require our custom header (a
 * cross-site form or image cannot send it without a CORS preflight, which we
 * never allow) and, when the browser sends Origin, require it to be our site.
 */
export function checkCsrf(req) {
  if (req.headers.get("x-rovoxel") !== "1") return false;
  const origin = req.headers.get("origin");
  if (origin && origin !== siteUrl() && origin !== new URL(req.url).origin) return false;
  return true;
}

/**
 * Only allow same-site relative return paths like "/packs/car-pack/".
 * Blocks "//evil.com", "/\\evil.com", absolute URLs, control chars and the API itself.
 */
export function safeReturnPath(input) {
  const fallback = "/";
  if (typeof input !== "string" || input.length === 0 || input.length > 512) return fallback;
  if (!input.startsWith("/") || input.startsWith("//") || input.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(input)) return fallback;
  let u;
  try {
    u = new URL(input, "https://rovoxel.invalid");
  } catch {
    return fallback;
  }
  if (u.origin !== "https://rovoxel.invalid") return fallback;
  if (u.pathname.startsWith("/api/")) return fallback;
  return u.pathname + u.search + u.hash;
}

/** Append a query flag to a safe relative path (e.g. ?auth=denied). */
export function withFlag(path, key, value) {
  const u = new URL(path, "https://rovoxel.invalid");
  u.searchParams.set(key, value);
  return u.pathname + u.search + u.hash;
}

export function clientIp(req) {
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/**
 * Wrap a Cloudflare Pages Function: binds the environment, and turns config
 * errors and crashes into clean JSON errors without leaking details.
 * Usage: export const onRequestGet = handler(async (request, context) => ...)
 */
export function handler(fn) {
  return async (context) => {
    try {
      bindEnv(context.env);
      return await fn(context.request, context);
    } catch (err) {
      if (err instanceof ConfigError) {
        console.error(JSON.stringify({ level: "error", type: "config", message: err.message }));
        return json({ error: "server_misconfigured", message: "The shop is not configured correctly. Please try again later." }, 500);
      }
      console.error(JSON.stringify({ level: "error", type: "unhandled", message: String(err?.message || err) }));
      return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
    }
  };
}

/** For routes that only accept some methods. */
export function methodNotAllowed(allow) {
  return json({ error: "method_not_allowed" }, 405, { Allow: allow });
}
