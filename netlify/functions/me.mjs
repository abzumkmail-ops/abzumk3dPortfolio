// GET /api/me -> { signedIn, user, owned, checkedAt, status, settings }
import { handler, json } from "../lib/http.mjs";
import { getSession, publicView } from "../lib/session.mjs";
import { ensureOwnership, describeError } from "../lib/ownership.mjs";
import { freePackRequiresLogin, mockMode } from "../lib/env.mjs";

const STALE_MS = 10 * 60 * 1000;

export default handler(async (req) => {
  const settings = { freePackRequiresLogin: freePackRequiresLogin(), mock: mockMode() };
  const record = await getSession(req);
  if (!record) return json({ signedIn: false, settings });

  let error = null;
  if (record.status === "ok") {
    try {
      await ensureOwnership(record, { maxAgeMs: STALE_MS });
    } catch (err) {
      const d = describeError(err);
      if (d.body.error !== "rate_limited") error = d.body;
    }
  } else {
    error = describeError({ code: record.status === "needs_inventory" ? "forbidden" : "invalid_grant" }).body;
  }
  return json({ ...publicView(record), settings, error });
});

export const config = { path: "/api/me" };
