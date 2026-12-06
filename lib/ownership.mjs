// Server-side ownership check with token refresh, throttling and caching.
import { ALL_PASS_IDS, ownershipFromPasses } from "./config.mjs";
import { getOwnedPassIds, refreshTokens, RobloxError } from "./roblox.mjs";
import { readTokens, writeTokens, saveSession, reloadSession } from "./session.mjs";
import { detectNewOwnership } from "./notify.mjs";

// Roblox allows 20 inventory calls per minute per authorization. Never call more
// often than this per session; serve the cached result in between.
export const MIN_CHECK_INTERVAL_MS = 4000;

async function freshAccessToken(record, { force = false } = {}) {
  let tokens = await readTokens(record);
  if (!tokens?.refreshToken && !tokens?.accessToken) {
    record.status = "reauth";
    await saveSession(record);
    throw new RobloxError("invalid_grant", "no tokens stored");
  }
  if (!force && tokens.accessToken && tokens.accessExp - 60_000 > Date.now()) return tokens.accessToken;
  if (!tokens.refreshToken) {
    record.status = "reauth";
    await saveSession(record);
    throw new RobloxError("invalid_grant", "no refresh token");
  }
  try {
    const next = await refreshTokens(tokens.refreshToken);
    tokens = { accessToken: next.accessToken, accessExp: next.accessExp, refreshToken: next.refreshToken || tokens.refreshToken };
    await writeTokens(record, tokens);
    if (next.scope) record.scope = next.scope;
    await saveSession(record);
    return tokens.accessToken;
  } catch (err) {
    if (err.code !== "invalid_grant") throw err;
    // Refresh tokens are single use. Another request may have just rotated it:
    // reload the session and use the newer token if there is one.
    const latest = await reloadSession(record.sid);
    const latestTokens = latest ? await readTokens(latest) : null;
    if (latestTokens && latestTokens.refreshToken !== tokens.refreshToken && latestTokens.accessExp - 30_000 > Date.now()) {
      record.tokens = latest.tokens;
      return latestTokens.accessToken;
    }
    record.status = "reauth";
    await saveSession(record);
    throw err;
  }
}

/**
 * Make sure record.owned is at most `maxAgeMs` old. Throws RobloxError on failure
 * (callers must treat any error as "not verified", never as "owned").
 * Returns { record, fresh: boolean, newOwners: [] }.
 */
export async function ensureOwnership(record, { maxAgeMs = 60_000 } = {}) {
  const now = Date.now();
  if (record.owned && record.checkedAt && now - record.checkedAt <= maxAgeMs && record.status === "ok") {
    return { record, fresh: false, newOwners: [] };
  }

  // These states need a fresh Roblox sign-in (which creates a new session).
  if (record.status === "needs_inventory") throw new RobloxError("forbidden", "inventory permission missing");
  if (record.status === "reauth") throw new RobloxError("invalid_grant", "sign-in expired");

  if (record.mock) {
    const passes = new Set(record.passes || []);
    record.owned = ownershipFromPasses(passes);
    record.checkedAt = now;
    record.status = "ok";
    await saveSession(record);
    return { record, fresh: true, newOwners: [] };
  }

  if (record.lastAttemptAt && now - record.lastAttemptAt < MIN_CHECK_INTERVAL_MS) {
    if (record.owned && record.status === "ok" && now - record.checkedAt <= Math.max(maxAgeMs, MIN_CHECK_INTERVAL_MS)) {
      return { record, fresh: false, newOwners: [] };
    }
    throw new RobloxError("rate_limited", "checking too often", { retryAfter: Math.ceil((MIN_CHECK_INTERVAL_MS - (now - record.lastAttemptAt)) / 1000) });
  }
  record.lastAttemptAt = now;
  await saveSession(record);

  let access = await freshAccessToken(record);
  let passes;
  try {
    passes = await getOwnedPassIds(record.uid, access, ALL_PASS_IDS);
  } catch (err) {
    if (err.code !== "unauthorized") throw await markStatus(record, err);
    access = await freshAccessToken(record, { force: true });
    try {
      passes = await getOwnedPassIds(record.uid, access, ALL_PASS_IDS);
    } catch (err2) {
      throw await markStatus(record, err2);
    }
  }

  record.passes = [...passes];
  record.owned = ownershipFromPasses(passes);
  record.checkedAt = Date.now();
  record.status = "ok";
  await saveSession(record);

  let newOwners = [];
  try {
    newOwners = await detectNewOwnership(record.user, passes);
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "detect_failed", message: String(err?.message || err) }));
  }
  return { record, fresh: true, newOwners };
}

async function markStatus(record, err) {
  if (err.code === "forbidden") {
    // The user's inventory is private and the token has no inventory permission.
    record.status = "needs_inventory";
    record.owned = null;
    await saveSession(record);
  } else if (err.code === "unauthorized" || err.code === "invalid_grant") {
    record.status = "reauth";
    await saveSession(record);
  }
  return err;
}

/** Map a RobloxError to an HTTP status + message for the browser. */
export function describeError(err) {
  switch (err?.code) {
    case "forbidden":
      return { status: 403, body: { error: "needs_inventory", message: "We need inventory access to unlock your downloads. Please sign in again and allow it." } };
    case "invalid_grant":
    case "unauthorized":
      return { status: 401, body: { error: "reauth", message: "Your Roblox sign-in expired. Please sign in again." } };
    case "rate_limited":
      return { status: 429, body: { error: "rate_limited", retryAfter: err.retryAfter || 5, message: "Checking too fast. Trying again in a few seconds." } };
    default:
      return { status: 503, body: { error: "roblox_unavailable", message: "We could not reach Roblox to check your packs. Please try again in a minute." } };
  }
}
