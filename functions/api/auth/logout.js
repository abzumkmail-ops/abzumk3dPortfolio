// POST /api/auth/logout  (requires header X-Rovoxel: 1)
// Revokes the Roblox refresh token, deletes the server session and clears the cookie.
import { handler, json, checkCsrf } from "../../../lib/http.mjs";
import { getSession, destroySession, clearSessionCookie, readTokens } from "../../../lib/session.mjs";
import { revokeToken } from "../../../lib/roblox.mjs";

export const onRequestPost = handler(async (req) => {
  if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
  const record = await getSession(req);
  if (record) {
    if (!record.mock) await revokeToken((await readTokens(record))?.refreshToken);
    await destroySession(record);
  }
  return json({ ok: true, signedIn: false }, 200, { "Set-Cookie": clearSessionCookie() });
});

