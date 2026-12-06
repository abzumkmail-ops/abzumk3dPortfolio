// Signing (HMAC-SHA256) and token encryption (AES-256-GCM) with Web Crypto,
// which works the same in Cloudflare Workers and in Node 22 (tests).
import { required, ConfigError } from "./env.mjs";

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = globalThis.crypto.subtle;

export function b64urlFromBytes(bytes) {
  let s = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function bytesFromB64url(str) {
  let s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const textFromB64url = (s) => dec.decode(bytesFromB64url(s));
const b64urlFromText = (s) => b64urlFromBytes(enc.encode(s));

export function randomToken(bytes = 32) {
  return b64urlFromBytes(globalThis.crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256b64url(input) {
  return b64urlFromBytes(await subtle.digest("SHA-256", enc.encode(input)));
}

/** Constant-time string comparison. */
export function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

const keyCache = new Map();

async function hmacKey() {
  const secret = required("SESSION_SECRET");
  if (secret.length < 32) throw new ConfigError("SESSION_SECRET must be at least 32 characters");
  const id = `h:${secret}`;
  if (!keyCache.has(id)) keyCache.set(id, subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]));
  return keyCache.get(id);
}

async function aesKey() {
  const raw = required("TOKEN_ENC_KEY");
  const id = `a:${raw}`;
  if (!keyCache.has(id)) {
    let bytes;
    if (/^[0-9a-fA-F]{64}$/.test(raw)) bytes = new Uint8Array(raw.match(/../g).map((h) => parseInt(h, 16)));
    else bytes = bytesFromB64url(raw);
    if (bytes.length !== 32) throw new ConfigError("TOKEN_ENC_KEY must be 32 bytes (64 hex chars or base64)");
    keyCache.set(id, subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]));
  }
  return keyCache.get(id);
}

async function mac(purpose, body) {
  return b64urlFromBytes(await subtle.sign("HMAC", await hmacKey(), enc.encode(`${purpose}.${body}`)));
}

/** Sign a JSON payload: "<base64url(json)>.<base64url(hmac)>". `purpose` separates cookie types. */
export async function sign(payload, purpose) {
  const body = b64urlFromText(JSON.stringify(payload));
  return `${body}.${await mac(purpose, body)}`;
}

/** Verify and decode a value produced by sign(). Returns null if invalid or expired. */
export async function verify(value, purpose) {
  if (typeof value !== "string" || value.length > 4096) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const body = value.slice(0, dot);
  if (!safeEqual(value.slice(dot + 1), await mac(purpose, body))) return null;
  let payload;
  try {
    payload = JSON.parse(textFromB64url(body));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object") return null;
  if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
  return payload;
}

/** AES-256-GCM encrypt a JSON value. Output: "v1.<iv>.<ciphertext+tag>" (base64url). */
export async function encryptJSON(value, aad = "") {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, await aesKey(), enc.encode(JSON.stringify(value)));
  return `v1.${b64urlFromBytes(iv)}.${b64urlFromBytes(ct)}`;
}

export async function decryptJSON(blob, aad = "") {
  if (typeof blob !== "string") return null;
  const [v, iv, ct] = blob.split(".");
  if (v !== "v1" || !iv || !ct) return null;
  try {
    const pt = await subtle.decrypt({ name: "AES-GCM", iv: bytesFromB64url(iv), additionalData: enc.encode(aad) }, await aesKey(), bytesFromB64url(ct));
    return JSON.parse(dec.decode(pt));
  } catch {
    return null;
  }
}
