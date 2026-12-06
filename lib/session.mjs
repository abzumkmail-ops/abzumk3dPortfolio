// Server-side sessions. The browser only holds a signed, httpOnly cookie with a
// random session id. Everything else (user, cached ownership, encrypted Roblox
// tokens) lives in the D1 database keyed by that id.
import { sign, verify, randomToken, encryptJSON, decryptJSON } from "./crypto.mjs";
import { cookie, clearCookie, parseCookies } from "./http.mjs";
import { store, STORES } from "./store.mjs";

export const SESSION_COOKIE = "rvx_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const sessions = () => store(STORES.sessions);

export async function createSession({ user, tokens, scope, mock = false }) {
  const sid = randomToken(24);
  const now = Date.now();
  const record = {
    sid,
    uid: user.id,
    user,
    scope: scope || "",
    mock,
    createdAt: now,
    exp: now + SESSION_TTL_MS,
    tokens: tokens ? await encryptJSON(tokens, sid) : null,
    passes: [],
    owned: null,
    checkedAt: 0,
    lastAttemptAt: 0,
    status: "ok",
  };
  await sessions().setJSON(sid, record);
  const value = await sign({ sid, uid: user.id, exp: record.exp }, "session");
  return { record, setCookie: cookie(SESSION_COOKIE, value, { maxAge: SESSION_TTL_MS / 1000 }) };
}

/** Returns the session record or null. Validates cookie signature, expiry and that the record still exists. */
export async function getSession(req) {
  const raw = parseCookies(req)[SESSION_COOKIE];
  if (!raw) return null;
  const payload = await verify(raw, "session");
  if (!payload || typeof payload.sid !== "string") return null;
  const record = await sessions().get(payload.sid, { type: "json" });
  if (!record || record.uid !== payload.uid || record.exp < Date.now()) return null;
  return record;
}

export async function reloadSession(sid) {
  return sessions().get(sid, { type: "json" });
}

export async function saveSession(record) {
  await sessions().setJSON(record.sid, record);
}

export async function destroySession(record) {
  if (record?.sid) await sessions().delete(record.sid);
}

export function clearSessionCookie() {
  return clearCookie(SESSION_COOKIE);
}

export async function readTokens(record) {
  return record?.tokens ? decryptJSON(record.tokens, record.sid) : null;
}

export async function writeTokens(record, tokens) {
  record.tokens = await encryptJSON(tokens, record.sid);
}

/** What the browser is allowed to see. Never includes tokens. */
export function publicView(record, extra = {}) {
  if (!record) return { signedIn: false };
  return {
    signedIn: true,
    user: {
      id: record.user.id,
      name: record.user.name,
      displayName: record.user.displayName,
      avatarUrl: record.user.avatarUrl,
    },
    owned: record.owned || {},
    checkedAt: record.checkedAt || null,
    status: record.status,
    mock: !!record.mock,
    ...(record.mock ? { mockPasses: record.passes || [] } : {}),
    ...extra,
  };
}
