// Private pack file storage. Two options, use whichever is bound:
//   FILES  = a Workers KV namespace (free, no payment card needed, max 25 MB per file)
//   PACKS  = an R2 bucket (needs R2 activated, which may ask for a payment method)
// Files are only ever read here, after /api/download checked ownership.
import { binding } from "./env.mjs";

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // KV value limit

export function storageKind() {
  if (binding("FILES")) return "kv";
  if (binding("PACKS")) return "r2";
  return null;
}

/** Returns { body: ReadableStream|Uint8Array, size } or null if the file is missing. */
export async function getFile(key) {
  const kv = binding("FILES");
  if (kv) {
    const { value, metadata } = await kv.getWithMetadata(key, { type: "stream" });
    if (!value) return null;
    return { body: value, size: metadata?.size ?? null };
  }
  const r2 = binding("PACKS");
  if (r2) {
    const obj = await r2.get(key);
    return obj ? { body: obj.body, size: obj.size } : null;
  }
  return undefined; // no storage bound at all
}

export async function putFile(key, bytes) {
  const meta = { size: bytes.byteLength, uploadedAt: new Date().toISOString() };
  const kv = binding("FILES");
  if (kv) return kv.put(key, bytes, { metadata: meta });
  const r2 = binding("PACKS");
  if (r2) return r2.put(key, bytes, { customMetadata: { uploadedAt: meta.uploadedAt } });
  throw new Error("no storage bound");
}

/** Map of key -> { size, uploadedAt } for files that exist. */
export async function listFiles() {
  const out = {};
  const kv = binding("FILES");
  if (kv) {
    let cursor;
    do {
      const page = await kv.list({ cursor });
      for (const k of page.keys) out[k.name] = { size: k.metadata?.size ?? null, uploadedAt: k.metadata?.uploadedAt ?? null };
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return out;
  }
  const r2 = binding("PACKS");
  if (r2) {
    const page = await r2.list({ include: ["customMetadata"] });
    for (const o of page.objects) out[o.key] = { size: o.size, uploadedAt: o.customMetadata?.uploadedAt ?? o.uploaded?.toISOString?.() ?? null };
  }
  return out;
}
