// Roblox OAuth 2.0 / OpenID Connect and Open Cloud inventory calls.
// Endpoints checked against the Roblox creator-docs (cloud/auth/oauth2-reference,
// cloud/reference/patterns "List inventory items", openapi.json Cloud_ListInventoryItems).
import { required, optional } from "./env.mjs";
import { textFromB64url } from "./crypto.mjs";

export const OAUTH = {
  authorize: "https://apis.roblox.com/oauth/v1/authorize",
  token: "https://apis.roblox.com/oauth/v1/token",
  userinfo: "https://apis.roblox.com/oauth/v1/userinfo",
  revoke: "https://apis.roblox.com/oauth/v1/token/revoke",
  issuer: "https://apis.roblox.com/oauth/",
};
export const SCOPES = ["openid", "profile", "user.inventory-item:read"];
export const INVENTORY_SCOPE = "user.inventory-item:read";

const TIMEOUT_MS = 8000;

export class RobloxError extends Error {
  /** code: unauthorized | forbidden | rate_limited | unavailable | invalid_grant | bad_response */
  constructor(code, message, { status, retryAfter } = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function clientCreds() {
  return { client_id: required("ROBLOX_CLIENT_ID"), client_secret: required("ROBLOX_CLIENT_SECRET") };
}

export function redirectUri() {
  return required("ROBLOX_REDIRECT_URI");
}

async function rfetch(url, init = {}) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    throw new RobloxError("unavailable", `Network error calling Roblox: ${err?.name || "error"}`);
  }
}

function retryAfterSeconds(res) {
  const ra = Number(res.headers.get("retry-after"));
  if (Number.isFinite(ra) && ra > 0) return Math.min(ra, 120);
  const reset = Number(res.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(reset) && reset > 0) return Math.min(reset, 120);
  return 10;
}

function errorFromStatus(res, what) {
  if (res.status === 401) return new RobloxError("unauthorized", `${what}: 401`, { status: 401 });
  if (res.status === 403) return new RobloxError("forbidden", `${what}: 403`, { status: 403 });
  if (res.status === 429) return new RobloxError("rate_limited", `${what}: 429`, { status: 429, retryAfter: retryAfterSeconds(res) });
  return new RobloxError("unavailable", `${what}: HTTP ${res.status}`, { status: res.status });
}

export function buildAuthorizeUrl({ state, nonce, codeChallenge, prompt }) {
  const u = new URL(OAUTH.authorize);
  u.searchParams.set("client_id", required("ROBLOX_CLIENT_ID"));
  u.searchParams.set("redirect_uri", redirectUri());
  u.searchParams.set("scope", SCOPES.join(" "));
  u.searchParams.set("response_type", "code");
  u.searchParams.set("state", state);
  u.searchParams.set("nonce", nonce);
  u.searchParams.set("code_challenge", codeChallenge);
  u.searchParams.set("code_challenge_method", "S256");
  if (prompt) u.searchParams.set("prompt", prompt);
  return u.toString();
}

async function tokenRequest(params) {
  const res = await rfetch(OAUTH.token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ ...params, ...clientCreds() }),
  });
  if (res.status === 400 || res.status === 401) {
    let body = {};
    try {
      body = await res.json();
    } catch {}
    // invalid_grant = code or refresh token is expired, used or revoked.
    throw new RobloxError(body.error === "invalid_grant" || res.status === 400 ? "invalid_grant" : "unauthorized", `token endpoint: ${body.error || res.status}`, { status: res.status });
  }
  if (!res.ok) throw errorFromStatus(res, "token endpoint");
  const data = await res.json().catch(() => null);
  if (!data || typeof data.access_token !== "string") throw new RobloxError("bad_response", "token endpoint: no access_token");
  return normalizeTokens(data);
}

function normalizeTokens(data) {
  const expiresIn = Number(data.expires_in) > 0 ? Number(data.expires_in) : 899;
  return {
    accessToken: data.access_token,
    refreshToken: typeof data.refresh_token === "string" ? data.refresh_token : null,
    idToken: typeof data.id_token === "string" ? data.id_token : null,
    accessExp: Date.now() + expiresIn * 1000,
    scope: typeof data.scope === "string" ? data.scope : "",
  };
}

export function exchangeCode(code, codeVerifier) {
  return tokenRequest({ grant_type: "authorization_code", code, code_verifier: codeVerifier, redirect_uri: redirectUri() });
}

/** Refresh tokens rotate: Roblox refresh tokens are single use, so always store the new one. */
export function refreshTokens(refreshToken) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}

export async function revokeToken(refreshToken) {
  if (!refreshToken) return;
  try {
    await rfetch(OAUTH.revoke, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken, ...clientCreds() }),
    });
  } catch {
    // Best effort. The local session is destroyed either way.
  }
}

/**
 * Decode the ID token payload and check iss / aud / exp / nonce.
 * The token comes straight from Roblox's token endpoint over TLS using our client
 * secret, so per OIDC Core 3.1.3.7 the TLS server validation stands in for a
 * signature check. Identity is additionally taken from /userinfo.
 */
export function checkIdToken(idToken, expectedNonce) {
  if (!idToken) return { ok: false, reason: "missing" };
  const parts = idToken.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };
  let claims;
  try {
    claims = JSON.parse(textFromB64url(parts[1]));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  const clientId = required("ROBLOX_CLIENT_ID");
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== OAUTH.issuer) return { ok: false, reason: "iss" };
  if (!aud.map(String).includes(String(clientId))) return { ok: false, reason: "aud" };
  if (typeof claims.exp === "number" && claims.exp * 1000 < Date.now() - 60_000) return { ok: false, reason: "exp" };
  if (claims.nonce !== expectedNonce) return { ok: false, reason: "nonce" };
  return { ok: true, sub: String(claims.sub) };
}

function safeAvatar(url) {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && (u.hostname === "rbxcdn.com" || u.hostname.endsWith(".rbxcdn.com"))) return u.toString();
  } catch {}
  return null;
}

function clean(s, max = 64) {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) : "";
}

export async function getUserInfo(accessToken) {
  const res = await rfetch(OAUTH.userinfo, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" } });
  if (!res.ok) throw errorFromStatus(res, "userinfo");
  const u = await res.json().catch(() => null);
  if (!u || !/^\d+$/.test(String(u.sub))) throw new RobloxError("bad_response", "userinfo: missing sub");
  const name = clean(u.preferred_username) || `user${u.sub}`;
  return {
    id: String(u.sub),
    name,
    displayName: clean(u.nickname || u.name) || name,
    avatarUrl: safeAvatar(u.picture),
  };
}

/**
 * Which of `passIds` does the user own?
 * GET /cloud/v2/users/{id}/inventory-items?filter=gamePassIds=1,2,3&maxPageSize=100
 * 403 means the token lacks user.inventory-item:read for a private inventory.
 */
export async function getOwnedPassIds(userId, accessToken, passIds) {
  if (!/^\d+$/.test(String(userId))) throw new RobloxError("bad_response", "bad user id");
  const owned = new Set();
  const wanted = new Set(passIds.map(String));
  let pageToken = "";
  for (let page = 0; page < 5; page++) {
    const u = new URL(`https://apis.roblox.com/cloud/v2/users/${userId}/inventory-items`);
    u.searchParams.set("maxPageSize", "100");
    u.searchParams.set("filter", `gamePassIds=${[...wanted].join(",")}`);
    if (pageToken) u.searchParams.set("pageToken", pageToken);
    const res = await rfetch(u, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" } });
    if (!res.ok) throw errorFromStatus(res, "inventory");
    const data = await res.json().catch(() => null);
    if (!data || (data.inventoryItems !== undefined && !Array.isArray(data.inventoryItems))) {
      throw new RobloxError("bad_response", "inventory: unexpected body");
    }
    const items = data.inventoryItems || [];
    for (const item of items) {
      const id = item?.gamePassDetails?.gamePassId;
      if (id !== undefined && wanted.has(String(id))) owned.add(String(id));
    }
    pageToken = typeof data.nextPageToken === "string" ? data.nextPageToken : "";
    if (!pageToken || items.length === 0) break;
  }
  return owned;
}

/**
 * Optional live price lookup. Needs an Open Cloud API key (ROBLOX_API_KEY) with
 * the game-pass:read permission for the universe. Returns null when not configured.
 */
export async function getPassPrice(universeId, passId) {
  const key = optional("ROBLOX_API_KEY");
  if (!key) return null;
  const res = await rfetch(`https://apis.roblox.com/game-passes/v1/universes/${universeId}/game-passes/${passId}/creator`, {
    headers: { "x-api-key": key, Accept: "application/json" },
  });
  if (!res.ok) throw errorFromStatus(res, "game pass");
  const d = await res.json();
  const price = d?.priceInformation?.defaultPriceInRobux;
  return { price: Number.isFinite(price) ? price : null, forSale: d?.isForSale !== false };
}
