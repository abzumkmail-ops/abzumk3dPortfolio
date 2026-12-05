// POST /api/auth/logout  (requires header X-Rovoxel: 1)
// Revokes the Roblox refresh token, deletes the server session and clears the cookie.
import { handler, json, checkCsrf } from "../lib/http.mjs";
import { getSession, destroySession, clearSessionCookie, readTokens } from "../lib/session.mjs";
import { revokeToken } from "../lib/roblox.mjs";

export default handler(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
  if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
  const record = await getSession(req);
  if (record) {
    if (!record.mock) await revokeToken(readTokens(record)?.refreshToken);
    await destroySession(record);
  }
  return json({ ok: true, signedIn: false }, 200, { "Set-Cookie": clearSessionCookie() });
});

export const config = { path: "/api/auth/logout" };
