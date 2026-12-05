// GET /api/download?pack=<slug>[&mode=json]
// Re-verifies ownership on the server (cache younger than 60 s allowed), then
// 302-redirects to a 60-second presigned URL. With mode=json it returns
// { url } instead, so the page can show friendly errors without leaving.
import { handler, json, redirect, clientIp } from "../lib/http.mjs";
import { getPack } from "../lib/config.mjs";
import { getSession } from "../lib/session.mjs";
import { ensureOwnership, describeError } from "../lib/ownership.mjs";
import { presignDownload, storageConfigured } from "../lib/storage.mjs";
import { hit } from "../lib/ratelimit.mjs";
import { store, STORES } from "../lib/store.mjs";
import { freePackRequiresLogin, mockMode } from "../lib/env.mjs";

const LIMIT = { limit: 10, windowMs: 60 * 60 * 1000 };

export default handler(async (req, context) => {
  const url = new URL(req.url);
  const asJson = url.searchParams.get("mode") === "json";
  const fail = (status, body, headers) => json(body, status, headers);

  const pack = getPack(url.searchParams.get("pack"));
  if (!pack || !pack.file || !pack.file.key) return fail(404, { error: "unknown_pack", message: "That pack does not exist." });

  const record = await getSession(req);
  const isFree = pack.kind === "free";

  if (!record && !(isFree && !freePackRequiresLogin())) {
    return fail(401, { error: "signed_out", message: "Please sign in with Roblox first." });
  }

  if (!isFree) {
    // Paid pack: verify ownership now. Any error means NO download.
    try {
      await ensureOwnership(record, { maxAgeMs: 60_000 });
    } catch (err) {
      const d = describeError(err);
      return fail(d.status, d.body);
    }
    if (record.owned?.[pack.slug] !== true) {
      return fail(403, { error: "not_owned", message: "You don't own this pack yet." });
    }
  }

  const who = record ? `user:${record.uid}` : `ip:${clientIp(req, context)}`;
  const rl = await hit(`download:${who}`, LIMIT);
  if (!rl.ok) {
    return fail(429, { error: "download_limit", retryAfter: rl.retryAfter, message: "Download limit reached (10 per hour). Please try again later." }, { "Retry-After": String(rl.retryAfter) });
  }

  const entry = { at: new Date().toISOString(), slug: pack.slug, userId: record?.uid || null, username: record?.user?.name || null };
  console.log(JSON.stringify({ level: "info", event: "download", ...entry }));
  try {
    await store(STORES.downloads).setJSON(`${entry.at.slice(0, 10)}/${entry.at}-${record?.uid || "anon"}-${pack.slug}`, entry);
  } catch {
    // Logging must never block a paid download.
  }

  let target;
  if (mockMode() && !storageConfigured()) target = `/api/dev/file?pack=${encodeURIComponent(pack.slug)}`;
  else target = await presignDownload(pack.file, 60);

  return asJson ? json({ url: target }) : redirect(target);
});

export const config = { path: "/api/download" };
