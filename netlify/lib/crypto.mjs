// Signing (HMAC-SHA256) and token encryption (AES-256-GCM) helpers.
import { createHmac, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { required, ConfigError } from "./env.mjs";

export function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

export function randomToken(bytes = 32) {
  return b64url(randomBytes(bytes));
}

export function sha256b64url(input) {
  return b64url(createHash("sha256").update(input).digest());
}

function sessionSecret() {
  const s = required("SESSION_SECRET");
  if (s.length < 32) throw new ConfigError("SESSION_SECRET must be at least 32 characters");
  return s;
}

function encKey() {
  const raw = required("TOKEN_ENC_KEY");
  let key;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) key = Buffer.from(raw, "hex");
  else key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new ConfigError("TOKEN_ENC_KEY must be 32 bytes (64 hex chars or base64)");
  return key;
}

export function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Sign a JSON payload: "<base64url(json)>.<base64url(hmac)>". `purpose` separates cookie types. */
export function sign(payload, purpose) {
  const body = b64url(JSON.stringify(payload));
  const mac = b64url(createHmac("sha256", sessionSecret()).update(`${purpose}.${body}`).digest());
  return `${body}.${mac}`;
}

/** Verify and decode a value produced by sign(). Returns null if invalid or expired. */
export function verify(value, purpose) {
  if (typeof value !== "string" || value.length > 4096) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const body = value.slice(0, dot);
  const mac = value.slice(dot + 1);
  const expected = b64url(createHmac("sha256", sessionSecret()).update(`${purpose}.${body}`).digest());
  if (!safeEqual(mac, expected)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object") return null;
  if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
  return payload;
}

/** AES-256-GCM encrypt a JSON value. Output: "v1.<iv>.<tag>.<ciphertext>" (base64url parts). */
export function encryptJSON(value, aad = "") {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encKey(), iv);
  if (aad) cipher.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return `v1.${b64url(iv)}.${b64url(cipher.getAuthTag())}.${b64url(ct)}`;
}

export function decryptJSON(blob, aad = "") {
  if (typeof blob !== "string") return null;
  const [v, iv, tag, ct] = blob.split(".");
  if (v !== "v1" || !iv || !tag || !ct) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", encKey(), Buffer.from(iv, "base64url"));
    if (aad) decipher.setAAD(Buffer.from(aad));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    const pt = Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]);
    return JSON.parse(pt.toString("utf8"));
  } catch {
    return null;
  }
}
