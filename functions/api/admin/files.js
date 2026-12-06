// Private file upload for the shop owner (used by /admin/).
//   GET  /api/admin/files              -> which packs have a file uploaded
//   PUT  /api/admin/files?pack=<slug>  -> body = the file, stored under that pack's file.key
// Auth: header "Authorization: Bearer <ADMIN_PASSWORD>". Without ADMIN_PASSWORD set,
// these routes do not exist. 10 wrong passwords per hour per IP lock the IP out.
import { handler, json, clientIp } from "../../../lib/http.mjs";
import { optional } from "../../../lib/env.mjs";
import { safeEqual } from "../../../lib/crypto.mjs";
import { PACKS, getPack } from "../../../lib/config.mjs";
import { listFiles, putFile, storageKind, MAX_FILE_BYTES } from "../../../lib/files.mjs";
import { hit, blocked } from "../../../lib/ratelimit.mjs";

const FAIL_LIMIT = { limit: 10, windowMs: 60 * 60 * 1000 };

async function authorize(req) {
  const password = optional("ADMIN_PASSWORD");
  if (!password || password.length < 12) return json({ error: "not_found" }, 404);
  const ip = clientIp(req);
  const wait = await blocked(`adminfail:${ip}`, FAIL_LIMIT);
  if (wait) return json({ error: "locked", message: `Too many wrong passwords. Try again in ${Math.ceil(wait / 60)} minutes.` }, 429, { "Retry-After": String(wait) });
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!given || !safeEqual(given, password)) {
    await hit(`adminfail:${ip}`, FAIL_LIMIT);
    console.log(JSON.stringify({ level: "warn", event: "admin_bad_password", ip }));
    return json({ error: "wrong_password", message: "Wrong password." }, 401);
  }
  if (!storageKind()) return json({ error: "no_storage", message: "File storage is not connected. Add the KV binding FILES in Cloudflare and redeploy." }, 500);
  return null;
}

export const onRequestGet = handler(async (req) => {
  const denied = await authorize(req);
  if (denied) return denied;
  const files = await listFiles();
  return json({
    storage: storageKind(),
    packs: PACKS.filter((p) => p.file?.key).map((p) => ({ slug: p.slug, name: p.name, key: p.file.key, file: files[p.file.key] || null })),
  });
});

export const onRequestPut = handler(async (req) => {
  const denied = await authorize(req);
  if (denied) return denied;
  const pack = getPack(new URL(req.url).searchParams.get("pack"));
  if (!pack?.file?.key) return json({ error: "unknown_pack", message: "Unknown pack." }, 400);
  const length = Number(req.headers.get("content-length") || 0);
  if (length > MAX_FILE_BYTES) return json({ error: "too_big", message: "File is bigger than 25 MB." }, 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.byteLength) return json({ error: "empty", message: "The file is empty." }, 400);
  if (bytes.byteLength > MAX_FILE_BYTES) return json({ error: "too_big", message: "File is bigger than 25 MB." }, 413);
  await putFile(pack.file.key, bytes);
  console.log(JSON.stringify({ level: "info", event: "admin_upload", slug: pack.slug, size: bytes.byteLength }));
  return json({ ok: true, slug: pack.slug, size: bytes.byteLength });
});
