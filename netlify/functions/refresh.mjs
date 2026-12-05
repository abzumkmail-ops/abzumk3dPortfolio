// POST /api/refresh  (requires header X-Rovoxel: 1)
// Re-checks ownership right now using the stored refresh token, so buyers never
// need to sign in again after purchasing. Rate limited to 1 request / 3 s / user.
import { handler, json, checkCsrf } from "../lib/http.mjs";
import { getSession, publicView } from "../lib/session.mjs";
import { ensureOwnership, describeError } from "../lib/ownership.mjs";
import { hit } from "../lib/ratelimit.mjs";
import { freePackRequiresLogin, mockMode } from "../lib/env.mjs";

export default handler(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
  if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
  const settings = { freePackRequiresLogin: freePackRequiresLogin(), mock: mockMode() };
  const record = await getSession(req);
  if (!record) return json({ signedIn: false, settings, error: { error: "signed_out", message: "Please sign in first." } }, 401);

  const rl = await hit(`refresh:${record.uid}`, { limit: 1, windowMs: 3000 });
  if (!rl.ok) return json({ ...publicView(record), settings, error: { error: "rate_limited", retryAfter: rl.retryAfter } }, 429, { "Retry-After": String(rl.retryAfter) });

  try {
    await ensureOwnership(record, { maxAgeMs: 0 });
    return json({ ...publicView(record), settings, error: null });
  } catch (err) {
    const d = describeError(err);
    const extra = d.body.retryAfter ? { "Retry-After": String(d.body.retryAfter) } : {};
    return json({ ...publicView(record), settings, error: d.body }, d.status, extra);
  }
});

export const config = { path: "/api/refresh" };
