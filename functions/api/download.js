// GET /api/download?pack=<slug>[&mode=json]
//
// 1. Checks the session and re-verifies ownership on the server (cache younger
//    than 60 s allowed). Any error means NO download.
// 2. Logs the download and applies the 10-per-hour limit.
// 3. Streams the file from private storage (KV binding FILES or R2 binding PACKS) as an
//    attachment. With mode=json it instead returns { url } pointing to a
//    one-minute signed ticket, so the page can show friendly errors first.
import { handler, json, clientIp } from "../../lib/http.mjs";
import { getPack } from "../../lib/config.mjs";
import { getSession } from "../../lib/session.mjs";
import { ensureOwnership, describeError } from "../../lib/ownership.mjs";
import { hit } from "../../lib/ratelimit.mjs";
import { store, STORES } from "../../lib/store.mjs";
import { sign, verify } from "../../lib/crypto.mjs";
import { freePackRequiresLogin, mockMode, ConfigError } from "../../lib/env.mjs";
import { getFile } from "../../lib/files.mjs";

const LIMIT = { limit: 10, windowMs: 60 * 60 * 1000 };

async function streamFile(pack) {
  const obj = await getFile(pack.file.key);
  if (obj === undefined) {
    if (mockMode()) {
      return new Response(`Mock download for ${pack.slug}\n`, {
        headers: { "Content-Type": "text/plain", "Content-Disposition": `attachment; filename="mock-${pack.slug}.txt"`, "Cache-Control": "no-store" },
      });
    }
    throw new ConfigError("No file storage bound (add a KV binding FILES or an R2 binding PACKS)");
  }
  if (!obj) {
    console.error(JSON.stringify({ level: "error", event: "file_missing", slug: pack.slug, key: pack.file.key }));
    return json({ error: "file_missing", message: "This pack's file is not available yet. Please open a ticket in our Discord." }, 404);
  }
  const name = String(pack.file.downloadName || pack.file.key).replace(/[^A-Za-z0-9._-]/g, "_");
  return new Response(obj.body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
      ...(obj.size ? { "Content-Length": String(obj.size) } : {}),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export const onRequestGet = handler(async (req) => {
  const url = new URL(req.url);
  const pack = getPack(url.searchParams.get("pack"));
  if (!pack || !pack.file || !pack.file.key) return json({ error: "unknown_pack", message: "That pack does not exist." }, 404);

  const record = await getSession(req);
  const who = record ? `user:${record.uid}` : `ip:${clientIp(req)}`;

  // Second step: a ticket issued by the JSON call a moment ago.
  const ticket = url.searchParams.get("ticket");
  if (ticket) {
    const t = await verify(ticket, "download");
    if (!t || t.slug !== pack.slug || t.who !== who) return json({ error: "ticket_invalid", message: "This download link expired. Please press Download again." }, 403);
    return streamFile(pack);
  }

  const isFree = pack.kind === "free";
  if (!record && !(isFree && !freePackRequiresLogin())) {
    return json({ error: "signed_out", message: "Please sign in with Roblox first." }, 401);
  }

  if (!isFree) {
    try {
      await ensureOwnership(record, { maxAgeMs: 60_000 });
    } catch (err) {
      const d = describeError(err);
      return json(d.body, d.status);
    }
    if (record.owned?.[pack.slug] !== true) {
      return json({ error: "not_owned", message: "You don't own this pack yet." }, 403);
    }
  }

  const rl = await hit(`download:${who}`, LIMIT);
  if (!rl.ok) {
    return json({ error: "download_limit", retryAfter: rl.retryAfter, message: "Download limit reached (10 per hour). Please try again later." }, 429, { "Retry-After": String(rl.retryAfter) });
  }

  const entry = { at: new Date().toISOString(), slug: pack.slug, userId: record?.uid || null, username: record?.user?.name || null };
  console.log(JSON.stringify({ level: "info", event: "download", ...entry }));
  try {
    await store(STORES.downloads).setJSON(`${entry.at}-${record?.uid || "anon"}-${pack.slug}`, entry);
  } catch {
    // Logging must never block a paid download.
  }

  if (url.searchParams.get("mode") === "json") {
    const t = await sign({ slug: pack.slug, who, exp: Date.now() + 60_000 }, "download");
    return json({ url: `/api/download?pack=${encodeURIComponent(pack.slug)}&ticket=${encodeURIComponent(t)}` });
  }
  return streamFile(pack);
});
