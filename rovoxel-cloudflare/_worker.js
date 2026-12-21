var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../lib/env.mjs
var ENV = null;
function bindEnv(env) {
  ENV = env || {};
}
__name(bindEnv, "bindEnv");
function getEnv() {
  if (ENV) return ENV;
  return typeof process !== "undefined" ? process.env : {};
}
__name(getEnv, "getEnv");
var ConfigError = class extends Error {
  static {
    __name(this, "ConfigError");
  }
};
function read(name) {
  const v = getEnv()[name];
  return typeof v === "string" && v.trim() !== "" ? v.trim() : void 0;
}
__name(read, "read");
function binding(name) {
  return getEnv()[name];
}
__name(binding, "binding");
function required(name) {
  const v = read(name);
  if (!v) throw new ConfigError(`Missing environment variable ${name}`);
  return v;
}
__name(required, "required");
function optional(name, fallback = void 0) {
  return read(name) ?? fallback;
}
__name(optional, "optional");
function siteUrl() {
  const raw = required("SITE_URL");
  try {
    return new URL(raw).origin;
  } catch {
    throw new ConfigError("SITE_URL is not a valid URL");
  }
}
__name(siteUrl, "siteUrl");
function isLocalSite() {
  const host = new URL(siteUrl()).hostname;
  return host === "localhost" || host === "127.0.0.1";
}
__name(isLocalSite, "isLocalSite");
function mockMode() {
  if (read("DEV_MOCK_ROBLOX") !== "true") return false;
  if (!isLocalSite()) {
    throw new ConfigError("DEV_MOCK_ROBLOX=true is only allowed with a localhost SITE_URL. Refusing to run.");
  }
  return true;
}
__name(mockMode, "mockMode");
function freePackRequiresLogin() {
  return read("FREE_PACK_REQUIRES_LOGIN") !== "false";
}
__name(freePackRequiresLogin, "freePackRequiresLogin");
function cookieSecure() {
  return new URL(siteUrl()).protocol === "https:";
}
__name(cookieSecure, "cookieSecure");

// ../lib/http.mjs
var NO_STORE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function json(data, status = 200, extraHeaders = {}) {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8", ...NO_STORE });
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else headers.set(k, v);
  }
  return new Response(JSON.stringify(data), { status, headers });
}
__name(json, "json");
function redirect(location, cookies = []) {
  const headers = new Headers({ Location: location, ...NO_STORE });
  cookies.forEach((c) => headers.append("Set-Cookie", c));
  return new Response(null, { status: 302, headers });
}
__name(redirect, "redirect");
function parseCookies(req) {
  const out = {};
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k && !(k in out)) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}
__name(parseCookies, "parseCookies");
function cookie(name, value, { maxAge, path = "/", sameSite = "Lax" } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, "HttpOnly", `SameSite=${sameSite}`];
  if (cookieSecure()) parts.push("Secure");
  if (typeof maxAge === "number") parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
  return parts.join("; ");
}
__name(cookie, "cookie");
function clearCookie(name, path = "/") {
  return cookie(name, "", { maxAge: 0, path });
}
__name(clearCookie, "clearCookie");
function checkCsrf(req) {
  if (req.headers.get("x-rovoxel") !== "1") return false;
  const origin = req.headers.get("origin");
  if (origin && origin !== siteUrl() && origin !== new URL(req.url).origin) return false;
  return true;
}
__name(checkCsrf, "checkCsrf");
function safeReturnPath(input) {
  const fallback = "/";
  if (typeof input !== "string" || input.length === 0 || input.length > 512) return fallback;
  if (!input.startsWith("/") || input.startsWith("//") || input.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(input)) return fallback;
  let u;
  try {
    u = new URL(input, "https://rovoxel.invalid");
  } catch {
    return fallback;
  }
  if (u.origin !== "https://rovoxel.invalid") return fallback;
  if (u.pathname.startsWith("/api/")) return fallback;
  return u.pathname + u.search + u.hash;
}
__name(safeReturnPath, "safeReturnPath");
function withFlag(path, key, value) {
  const u = new URL(path, "https://rovoxel.invalid");
  u.searchParams.set(key, value);
  return u.pathname + u.search + u.hash;
}
__name(withFlag, "withFlag");
function clientIp(req) {
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
__name(clientIp, "clientIp");
function handler(fn) {
  return async (context) => {
    try {
      bindEnv(context.env);
      return await fn(context.request, context);
    } catch (err) {
      if (err instanceof ConfigError) {
        console.error(JSON.stringify({ level: "error", type: "config", message: err.message }));
        return json({ error: "server_misconfigured", message: "The shop is not configured correctly. Please try again later." }, 500);
      }
      console.error(JSON.stringify({ level: "error", type: "unhandled", message: String(err?.message || err) }));
      return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
    }
  };
}
__name(handler, "handler");

// ../lib/crypto.mjs
var enc = new TextEncoder();
var dec = new TextDecoder();
var subtle = globalThis.crypto.subtle;
function b64urlFromBytes(bytes) {
  let s = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64urlFromBytes, "b64urlFromBytes");
function bytesFromB64url(str) {
  let s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
__name(bytesFromB64url, "bytesFromB64url");
var textFromB64url = /* @__PURE__ */ __name((s) => dec.decode(bytesFromB64url(s)), "textFromB64url");
var b64urlFromText = /* @__PURE__ */ __name((s) => b64urlFromBytes(enc.encode(s)), "b64urlFromText");
function randomToken(bytes = 32) {
  return b64urlFromBytes(globalThis.crypto.getRandomValues(new Uint8Array(bytes)));
}
__name(randomToken, "randomToken");
async function sha256b64url(input) {
  return b64urlFromBytes(await subtle.digest("SHA-256", enc.encode(input)));
}
__name(sha256b64url, "sha256b64url");
function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
__name(safeEqual, "safeEqual");
var keyCache = /* @__PURE__ */ new Map();
async function hmacKey() {
  const secret = required("SESSION_SECRET");
  if (secret.length < 32) throw new ConfigError("SESSION_SECRET must be at least 32 characters");
  const id = `h:${secret}`;
  if (!keyCache.has(id)) keyCache.set(id, subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]));
  return keyCache.get(id);
}
__name(hmacKey, "hmacKey");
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
__name(aesKey, "aesKey");
async function mac(purpose, body) {
  return b64urlFromBytes(await subtle.sign("HMAC", await hmacKey(), enc.encode(`${purpose}.${body}`)));
}
__name(mac, "mac");
async function sign(payload, purpose) {
  const body = b64urlFromText(JSON.stringify(payload));
  return `${body}.${await mac(purpose, body)}`;
}
__name(sign, "sign");
async function verify(value, purpose) {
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
__name(verify, "verify");
async function encryptJSON(value, aad = "") {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, await aesKey(), enc.encode(JSON.stringify(value)));
  return `v1.${b64urlFromBytes(iv)}.${b64urlFromBytes(ct)}`;
}
__name(encryptJSON, "encryptJSON");
async function decryptJSON(blob, aad = "") {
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
__name(decryptJSON, "decryptJSON");

// ../lib/packs.generated.mjs
var packs_generated_default = {
  "site": {
    "priceNote": "+ tax",
    "priceNoteHelp": "Prices are shown before Roblox tax. Roblox adds its fee at checkout, so the gamepass shows a higher Robux price.",
    "brand": "rovoxel",
    "logo": "ROVOXEL",
    "url": "https://rovoxel.pages.dev",
    "discord": "https://discord.gg/9r2auN64yE",
    "x": "https://x.com/abzum3d",
    "universeId": "9963325769",
    "gamepassUrl": "https://www.roblox.com/game-pass/{id}"
  },
  "packs": [
    {
      "slug": "scp-pack",
      "kind": "pack",
      "name": "SCP Pack",
      "category": "Creatures",
      "isNew": true,
      "gamepassId": "2111456178",
      "price": 5999,
      "buyerPrice": 8570,
      "countLabel": "35+ SCPs",
      "color": "#ff5fb0",
      "video": "videos/scp.mp4",
      "poster": "img/scp.jpg",
      "cardText": "35+ SCPs ready to drop in. Made for horror, containment and roleplay games.",
      "description": "35+ SCPs in the same stud style as every other pack. Built for horror games, containment sites and roleplay servers.",
      "bullets": [
        "35+ SCP models",
        "Stud style, same look as the rest of the shop",
        "Made for horror, containment and roleplay games"
      ],
      "related": [
        "car-pack",
        "e-scooter-pack",
        "stud-animals-pack"
      ],
      "file": {
        "key": "scp-pack.rbxm",
        "downloadName": "rovoxel-scp-pack.rbxm"
      }
    },
    {
      "slug": "car-pack",
      "kind": "pack",
      "name": "Car Pack",
      "category": "Vehicles",
      "isNew": true,
      "gamepassId": "2109565228",
      "price": 8999,
      "buyerPrice": 12856,
      "countLabel": "30 cars",
      "color": "#5ee7ff",
      "video": "videos/car.mp4",
      "poster": "img/car.jpg",
      "cardText": "30 stud-style cars plus a free driving system. Drop them in and start racing.",
      "description": "30 stud-style cars with a driving system included at no extra cost. Add the cars to your game and drive.",
      "bullets": [
        "30 stud-style cars",
        "Driving system included",
        "Easy to recolor and edit"
      ],
      "related": [
        "scp-pack",
        "e-scooter-pack",
        "stud-animals-pack"
      ],
      "file": {
        "key": "car-pack.rbxm",
        "downloadName": "rovoxel-car-pack.rbxm"
      }
    },
    {
      "slug": "e-scooter-pack",
      "kind": "pack",
      "name": "E-Scooter Pack",
      "category": "Vehicles",
      "isNew": true,
      "gamepassId": "2109145427",
      "price": 7999,
      "buyerPrice": 11427,
      "countLabel": "20 e-scooters",
      "color": "#ffd23f",
      "video": "videos/escooter.mp4",
      "poster": "img/escooter.jpg",
      "cardText": "20 e-scooters for your Roblox game, ready to ride.",
      "description": "A pack of 20 e-scooters for your Roblox game, ready to ride.",
      "bullets": [
        "20 e-scooter models",
        "Stud style",
        "Ready to drop into your game"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "stud-animals-pack"
      ],
      "file": {
        "key": "e-scooter-pack.rbxm",
        "downloadName": "rovoxel-e-scooter-pack.rbxm"
      }
    },
    {
      "slug": "stud-animals-pack",
      "kind": "pack",
      "name": "Stud Animals Pack",
      "category": "Creatures",
      "isNew": false,
      "gamepassId": "2110266366",
      "price": 12999,
      "buyerPrice": 18570,
      "countLabel": "40 animals",
      "color": "#ff5fb0",
      "video": "videos/pets.mp4",
      "poster": "img/pets.jpg",
      "cardText": "40 stud-style animals across six habitats, from farm animals to arctic friends.",
      "description": "40 stud-style animals across six habitats: farm, forest, jungle, arctic, desert and house. Every animal is split into parts.",
      "bullets": [
        "40 animals",
        "Six habitats: farm, forest, jungle, arctic, desert, house",
        "Split into parts, ready to animate"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "e-scooter-pack"
      ],
      "file": {
        "key": "stud-animals-pack.rbxm",
        "downloadName": "rovoxel-stud-animals-pack.rbxm"
      }
    },
    {
      "slug": "dino-pack",
      "kind": "pack",
      "name": "Dino Pack",
      "category": "Creatures",
      "isNew": false,
      "gamepassId": "2109325334",
      "price": 4999,
      "buyerPrice": 7141,
      "countLabel": "27 dinos",
      "color": "#7dff8a",
      "video": "videos/dino.mp4",
      "poster": "img/dino.jpg",
      "cardText": "27 dinos with every one split into separate parts, ready to animate.",
      "description": "27 dinos: T-Rex, raptor, triceratops and more, with flying and swimming dinos, babies, eggs and a volcano. Every dino is split into separate parts.",
      "bullets": [
        "27 dinos",
        "Flying and swimming dinos, babies and eggs",
        "Every dino split into parts"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "e-scooter-pack"
      ],
      "file": {
        "key": "dino-pack.rbxm",
        "downloadName": "rovoxel-dino-pack.rbxm"
      }
    },
    {
      "slug": "biome-models",
      "kind": "pack",
      "name": "100 Stud Biome Models",
      "category": "World",
      "isNew": false,
      "gamepassId": "2109367315",
      "price": 4999,
      "buyerPrice": 7141,
      "countLabel": "100 models",
      "color": "#5ee7ff",
      "video": "videos/biomes.mp4",
      "poster": "img/biomes.jpg",
      "cardText": "100 environment models across three biomes to build your map fast.",
      "description": "100 environment models across three biomes: trees, rocks, plants and props to build your map fast.",
      "bullets": [
        "100 environment models",
        "Three biomes",
        "Trees, rocks, plants and props"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "e-scooter-pack"
      ],
      "file": {
        "key": "biome-models.rbxm",
        "downloadName": "rovoxel-biome-models.rbxm"
      }
    },
    {
      "slug": "fish-plus",
      "kind": "pack",
      "name": "Fish Plus",
      "category": "Creatures",
      "isNew": false,
      "gamepassId": "2107652266",
      "price": 2999,
      "buyerPrice": 4284,
      "countLabel": "45 fish",
      "color": "#ffd23f",
      "video": "videos/fishplus.mp4",
      "poster": "img/fishplus.jpg",
      "cardText": "45 fish, the full upgrade of the free Fish Pack. Every fish is split into parts.",
      "description": "45 fish from common to legendary. The full upgrade of the free Fish Pack, with every fish split into parts.",
      "bullets": [
        "45 fish, common to legendary",
        "Full upgrade of the free Fish Pack",
        "Every fish split into parts"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "e-scooter-pack"
      ],
      "file": {
        "key": "fish-plus.rbxm",
        "downloadName": "rovoxel-fish-plus.rbxm"
      }
    },
    {
      "slug": "fish-pack",
      "kind": "free",
      "name": "Fish Pack",
      "category": "Free",
      "isNew": false,
      "gamepassId": null,
      "price": 0,
      "buyerPrice": 0,
      "countLabel": "20 fish",
      "color": "#7dff8a",
      "video": "videos/fish.mp4",
      "poster": "img/fish.jpg",
      "cardText": "Free for everyone. Sign in with Roblox and download it right away.",
      "description": "20 fish: sharks, orca, axolotl, blobfish and more. Free for everyone. Sign in with Roblox and download it right away.",
      "bullets": [
        "20 fish",
        "Free, no purchase needed",
        "Try the style before you buy anything"
      ],
      "related": [
        "scp-pack",
        "car-pack",
        "e-scooter-pack"
      ],
      "file": {
        "key": "fish-pack.rbxm",
        "downloadName": "rovoxel-fish-pack.rbxm"
      }
    },
    {
      "slug": "bundle",
      "kind": "bundle",
      "name": "Bundle: All 7 Packs",
      "category": "Bundle",
      "isNew": false,
      "gamepassId": "2109499359",
      "price": 19999,
      "buyerPrice": 28570,
      "countLabel": "all 7 paid packs",
      "color": "#ffd23f",
      "video": null,
      "poster": "img/pets.jpg",
      "cardText": "Every paid pack in one gamepass: animals, cars, e-scooters, SCPs, dinos, biomes and Fish Plus.",
      "description": "Get every paid rovoxel pack with one gamepass. Owning the bundle unlocks the downloads for all 7 paid packs, and you can download them as often as you need.",
      "bullets": [
        "Stud Animals, Car, E-Scooter, SCP, Dino, Biome Models and Fish Plus",
        "One purchase unlocks all 7 downloads",
        "The best price in the shop"
      ],
      "related": [
        "stud-animals-pack",
        "car-pack",
        "scp-pack"
      ],
      "file": null
    }
  ]
};

// ../lib/config.mjs
var SITE = packs_generated_default.site;
var PACKS = packs_generated_default.packs;
var bySlug = new Map(PACKS.map((p) => [p.slug, p]));
function getPack(slug) {
  return typeof slug === "string" ? bySlug.get(slug) || null : null;
}
__name(getPack, "getPack");
var BUNDLE = PACKS.find((p) => p.kind === "bundle") || null;
var PAID_PACKS = PACKS.filter((p) => p.kind === "pack");
var ALL_PASS_IDS = [...new Set(PACKS.filter((p) => p.gamepassId).map((p) => String(p.gamepassId)))];
function ownershipFromPasses(ownedPassIds) {
  const owned = new Set([...ownedPassIds].map(String));
  const hasBundle = BUNDLE ? owned.has(String(BUNDLE.gamepassId)) : false;
  const result = {};
  for (const p of PACKS) {
    if (p.kind === "free") result[p.slug] = true;
    else if (p.kind === "bundle") result[p.slug] = hasBundle;
    else result[p.slug] = owned.has(String(p.gamepassId)) || hasBundle;
  }
  return result;
}
__name(ownershipFromPasses, "ownershipFromPasses");

// ../lib/files.mjs
var MAX_FILE_BYTES = 25 * 1024 * 1024;
function storageKind() {
  if (binding("FILES")) return "kv";
  if (binding("PACKS")) return "r2";
  return null;
}
__name(storageKind, "storageKind");
async function getFile(key) {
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
  return void 0;
}
__name(getFile, "getFile");
async function putFile(key, bytes) {
  const meta = { size: bytes.byteLength, uploadedAt: (/* @__PURE__ */ new Date()).toISOString() };
  const kv = binding("FILES");
  if (kv) return kv.put(key, bytes, { metadata: meta });
  const r2 = binding("PACKS");
  if (r2) return r2.put(key, bytes, { customMetadata: { uploadedAt: meta.uploadedAt } });
  throw new Error("no storage bound");
}
__name(putFile, "putFile");
async function listFiles() {
  const out = {};
  const kv = binding("FILES");
  if (kv) {
    let cursor;
    do {
      const page = await kv.list({ cursor });
      for (const k of page.keys) out[k.name] = { size: k.metadata?.size ?? null, uploadedAt: k.metadata?.uploadedAt ?? null };
      cursor = page.list_complete ? void 0 : page.cursor;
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
__name(listFiles, "listFiles");

// ../lib/store.mjs
var ready = null;
function ensureTable(db) {
  if (!ready) {
    ready = db.prepare("CREATE TABLE IF NOT EXISTS kv (store TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (store, key))").run().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}
__name(ensureTable, "ensureTable");
function d1Store(db, name) {
  return {
    async get(key, opts) {
      await ensureTable(db);
      const row = await db.prepare("SELECT value FROM kv WHERE store = ? AND key = ?").bind(name, key).first();
      if (!row) return null;
      return opts?.type === "json" ? JSON.parse(row.value) : row.value;
    },
    async setJSON(key, value, opts) {
      await ensureTable(db);
      const sql = opts?.onlyIfNew ? "INSERT OR IGNORE INTO kv (store, key, value, updated_at) VALUES (?, ?, ?, ?)" : "INSERT INTO kv (store, key, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(store, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at";
      const res = await db.prepare(sql).bind(name, key, JSON.stringify(value), Date.now()).run();
      return { modified: (res?.meta?.changes ?? 1) > 0 };
    },
    async delete(key) {
      await ensureTable(db);
      await db.prepare("DELETE FROM kv WHERE store = ? AND key = ?").bind(name, key).run();
    }
  };
}
__name(d1Store, "d1Store");
function store(name) {
  const db = binding("DB");
  if (db) return d1Store(db, name);
  if (typeof process !== "undefined" && false) return memoryStore(name);
  throw new ConfigError("D1 database binding DB is missing");
}
__name(store, "store");
var STORES = {
  sessions: "sessions",
  ratelimit: "ratelimit",
  downloads: "downloads",
  owners: "owners",
  purchases: "purchases",
  cache: "cache"
};

// ../lib/ratelimit.mjs
async function hit(key, { limit, windowMs }) {
  const s = store(STORES.ratelimit);
  const now = Date.now();
  const prev = await s.get(key, { type: "json" }) || { hits: [] };
  const hits = (Array.isArray(prev.hits) ? prev.hits : []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1e3)) };
  }
  hits.push(now);
  await s.setJSON(key, { hits });
  return { ok: true };
}
__name(hit, "hit");
async function blocked(key, { limit, windowMs }) {
  const s = store(STORES.ratelimit);
  const now = Date.now();
  const prev = await s.get(key, { type: "json" }) || { hits: [] };
  const hits = (Array.isArray(prev.hits) ? prev.hits : []).filter((t) => now - t < windowMs);
  return hits.length >= limit ? Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1e3)) : 0;
}
__name(blocked, "blocked");

// api/admin/files.js
var FAIL_LIMIT = { limit: 10, windowMs: 60 * 60 * 1e3 };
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
__name(authorize, "authorize");
var onRequestGet = handler(async (req) => {
  const denied = await authorize(req);
  if (denied) return denied;
  const files = await listFiles();
  return json({
    storage: storageKind(),
    packs: PACKS.filter((p) => p.file?.key).map((p) => ({ slug: p.slug, name: p.name, key: p.file.key, file: files[p.file.key] || null }))
  });
});
var onRequestPut = handler(async (req) => {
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

// ../lib/roblox.mjs
var OAUTH = {
  authorize: "https://apis.roblox.com/oauth/v1/authorize",
  token: "https://apis.roblox.com/oauth/v1/token",
  userinfo: "https://apis.roblox.com/oauth/v1/userinfo",
  revoke: "https://apis.roblox.com/oauth/v1/token/revoke",
  issuer: "https://apis.roblox.com/oauth/"
};
var SCOPES = ["openid", "profile", "user.inventory-item:read"];
var INVENTORY_SCOPE = "user.inventory-item:read";
var TIMEOUT_MS = 8e3;
var RobloxError = class extends Error {
  static {
    __name(this, "RobloxError");
  }
  /** code: unauthorized | forbidden | rate_limited | unavailable | invalid_grant | bad_response */
  constructor(code, message, { status, retryAfter } = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
};
function clientCreds() {
  return { client_id: required("ROBLOX_CLIENT_ID"), client_secret: required("ROBLOX_CLIENT_SECRET") };
}
__name(clientCreds, "clientCreds");
function redirectUri() {
  return required("ROBLOX_REDIRECT_URI");
}
__name(redirectUri, "redirectUri");
async function rfetch(url, init = {}) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    throw new RobloxError("unavailable", `Network error calling Roblox: ${err?.name || "error"}`);
  }
}
__name(rfetch, "rfetch");
function retryAfterSeconds(res) {
  const ra = Number(res.headers.get("retry-after"));
  if (Number.isFinite(ra) && ra > 0) return Math.min(ra, 120);
  const reset = Number(res.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(reset) && reset > 0) return Math.min(reset, 120);
  return 10;
}
__name(retryAfterSeconds, "retryAfterSeconds");
function errorFromStatus(res, what) {
  if (res.status === 401) return new RobloxError("unauthorized", `${what}: 401`, { status: 401 });
  if (res.status === 403) return new RobloxError("forbidden", `${what}: 403`, { status: 403 });
  if (res.status === 429) return new RobloxError("rate_limited", `${what}: 429`, { status: 429, retryAfter: retryAfterSeconds(res) });
  return new RobloxError("unavailable", `${what}: HTTP ${res.status}`, { status: res.status });
}
__name(errorFromStatus, "errorFromStatus");
function buildAuthorizeUrl({ state, nonce, codeChallenge, prompt }) {
  const u = new URL(OAUTH.authorize);
  u.searchParams.set("client_id", required("ROBLOX_CLIENT_ID"));
  u.searchParams.set("redirect_uri", redirectUri());
  u.searchParams.set("scope", SCOPES.join(" "));
  u.searchParams.set("response_type", "code");
  u.searchParams.set("state", state);
  u.searchParams.set("nonce", nonce);
  u.searchParams.set("code_challenge", codeChallenge);
  u.searchParams.set("code_challenge_method", "S256");
  if (prompt) u.searchParams.set("prompt", prompt);
  return u.toString();
}
__name(buildAuthorizeUrl, "buildAuthorizeUrl");
async function tokenRequest(params) {
  const res = await rfetch(OAUTH.token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ ...params, ...clientCreds() })
  });
  if (res.status === 400 || res.status === 401) {
    let body = {};
    try {
      body = await res.json();
    } catch {
    }
    throw new RobloxError(body.error === "invalid_grant" || res.status === 400 ? "invalid_grant" : "unauthorized", `token endpoint: ${body.error || res.status}`, { status: res.status });
  }
  if (!res.ok) throw errorFromStatus(res, "token endpoint");
  const data = await res.json().catch(() => null);
  if (!data || typeof data.access_token !== "string") throw new RobloxError("bad_response", "token endpoint: no access_token");
  return normalizeTokens(data);
}
__name(tokenRequest, "tokenRequest");
function normalizeTokens(data) {
  const expiresIn = Number(data.expires_in) > 0 ? Number(data.expires_in) : 899;
  return {
    accessToken: data.access_token,
    refreshToken: typeof data.refresh_token === "string" ? data.refresh_token : null,
    idToken: typeof data.id_token === "string" ? data.id_token : null,
    accessExp: Date.now() + expiresIn * 1e3,
    scope: typeof data.scope === "string" ? data.scope : ""
  };
}
__name(normalizeTokens, "normalizeTokens");
function exchangeCode(code, codeVerifier) {
  return tokenRequest({ grant_type: "authorization_code", code, code_verifier: codeVerifier, redirect_uri: redirectUri() });
}
__name(exchangeCode, "exchangeCode");
function refreshTokens(refreshToken) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}
__name(refreshTokens, "refreshTokens");
async function revokeToken(refreshToken) {
  if (!refreshToken) return;
  try {
    await rfetch(OAUTH.revoke, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken, ...clientCreds() })
    });
  } catch {
  }
}
__name(revokeToken, "revokeToken");
function checkIdToken(idToken, expectedNonce) {
  if (!idToken) return { ok: false, reason: "missing" };
  const parts = idToken.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };
  let claims;
  try {
    claims = JSON.parse(textFromB64url(parts[1]));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  const clientId = required("ROBLOX_CLIENT_ID");
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== OAUTH.issuer) return { ok: false, reason: "iss" };
  if (!aud.map(String).includes(String(clientId))) return { ok: false, reason: "aud" };
  if (typeof claims.exp === "number" && claims.exp * 1e3 < Date.now() - 6e4) return { ok: false, reason: "exp" };
  if (claims.nonce !== expectedNonce) return { ok: false, reason: "nonce" };
  return { ok: true, sub: String(claims.sub) };
}
__name(checkIdToken, "checkIdToken");
function safeAvatar(url) {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && (u.hostname === "rbxcdn.com" || u.hostname.endsWith(".rbxcdn.com"))) return u.toString();
  } catch {
  }
  return null;
}
__name(safeAvatar, "safeAvatar");
function clean(s, max = 64) {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) : "";
}
__name(clean, "clean");
async function getUserInfo(accessToken) {
  const res = await rfetch(OAUTH.userinfo, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" } });
  if (!res.ok) throw errorFromStatus(res, "userinfo");
  const u = await res.json().catch(() => null);
  if (!u || !/^\d+$/.test(String(u.sub))) throw new RobloxError("bad_response", "userinfo: missing sub");
  const name = clean(u.preferred_username) || `user${u.sub}`;
  return {
    id: String(u.sub),
    name,
    displayName: clean(u.nickname || u.name) || name,
    avatarUrl: safeAvatar(u.picture)
  };
}
__name(getUserInfo, "getUserInfo");
async function getOwnedPassIds(userId, accessToken, passIds) {
  if (!/^\d+$/.test(String(userId))) throw new RobloxError("bad_response", "bad user id");
  const owned = /* @__PURE__ */ new Set();
  const wanted = new Set(passIds.map(String));
  let pageToken = "";
  for (let page = 0; page < 5; page++) {
    const u = new URL(`https://apis.roblox.com/cloud/v2/users/${userId}/inventory-items`);
    u.searchParams.set("maxPageSize", "100");
    u.searchParams.set("filter", `gamePassIds=${[...wanted].join(",")}`);
    if (pageToken) u.searchParams.set("pageToken", pageToken);
    const res = await rfetch(u, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" } });
    if (!res.ok) throw errorFromStatus(res, "inventory");
    const data = await res.json().catch(() => null);
    if (!data || data.inventoryItems !== void 0 && !Array.isArray(data.inventoryItems)) {
      throw new RobloxError("bad_response", "inventory: unexpected body");
    }
    const items = data.inventoryItems || [];
    for (const item of items) {
      const id = item?.gamePassDetails?.gamePassId;
      if (id !== void 0 && wanted.has(String(id))) owned.add(String(id));
    }
    pageToken = typeof data.nextPageToken === "string" ? data.nextPageToken : "";
    if (!pageToken || items.length === 0) break;
  }
  return owned;
}
__name(getOwnedPassIds, "getOwnedPassIds");
async function getPassPrice(universeId, passId) {
  const key = optional("ROBLOX_API_KEY");
  if (!key) return null;
  const res = await rfetch(`https://apis.roblox.com/game-passes/v1/universes/${universeId}/game-passes/${passId}/creator`, {
    headers: { "x-api-key": key, Accept: "application/json" }
  });
  if (!res.ok) throw errorFromStatus(res, "game pass");
  const d = await res.json();
  const price = d?.priceInformation?.defaultPriceInRobux;
  return { price: Number.isFinite(price) ? price : null, forSale: d?.isForSale !== false };
}
__name(getPassPrice, "getPassPrice");

// ../lib/session.mjs
var SESSION_COOKIE = "rvx_session";
var SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
var sessions = /* @__PURE__ */ __name(() => store(STORES.sessions), "sessions");
async function createSession({ user, tokens, scope, mock = false }) {
  const sid = randomToken(24);
  const now = Date.now();
  const record = {
    sid,
    uid: user.id,
    user,
    scope: scope || "",
    mock,
    createdAt: now,
    exp: now + SESSION_TTL_MS,
    tokens: tokens ? await encryptJSON(tokens, sid) : null,
    passes: [],
    owned: null,
    checkedAt: 0,
    lastAttemptAt: 0,
    status: "ok"
  };
  await sessions().setJSON(sid, record);
  const value = await sign({ sid, uid: user.id, exp: record.exp }, "session");
  return { record, setCookie: cookie(SESSION_COOKIE, value, { maxAge: SESSION_TTL_MS / 1e3 }) };
}
__name(createSession, "createSession");
async function getSession(req) {
  const raw = parseCookies(req)[SESSION_COOKIE];
  if (!raw) return null;
  const payload = await verify(raw, "session");
  if (!payload || typeof payload.sid !== "string") return null;
  const record = await sessions().get(payload.sid, { type: "json" });
  if (!record || record.uid !== payload.uid || record.exp < Date.now()) return null;
  return record;
}
__name(getSession, "getSession");
async function reloadSession(sid) {
  return sessions().get(sid, { type: "json" });
}
__name(reloadSession, "reloadSession");
async function saveSession(record) {
  await sessions().setJSON(record.sid, record);
}
__name(saveSession, "saveSession");
async function destroySession(record) {
  if (record?.sid) await sessions().delete(record.sid);
}
__name(destroySession, "destroySession");
function clearSessionCookie() {
  return clearCookie(SESSION_COOKIE);
}
__name(clearSessionCookie, "clearSessionCookie");
async function readTokens(record) {
  return record?.tokens ? decryptJSON(record.tokens, record.sid) : null;
}
__name(readTokens, "readTokens");
async function writeTokens(record, tokens) {
  record.tokens = await encryptJSON(tokens, record.sid);
}
__name(writeTokens, "writeTokens");
function publicView(record, extra = {}) {
  if (!record) return { signedIn: false };
  return {
    signedIn: true,
    user: {
      id: record.user.id,
      name: record.user.name,
      displayName: record.user.displayName,
      avatarUrl: record.user.avatarUrl
    },
    owned: record.owned || {},
    checkedAt: record.checkedAt || null,
    status: record.status,
    mock: !!record.mock,
    ...record.mock ? { mockPasses: record.passes || [] } : {},
    ...extra
  };
}
__name(publicView, "publicView");

// ../lib/notify.mjs
var passToPack = new Map(PACKS.filter((p) => p.gamepassId).map((p) => [String(p.gamepassId), p]));
async function detectNewOwnership(user, ownedPassIds) {
  const owners = store(STORES.owners);
  const prev = await owners.get(user.id, { type: "json" }) || { seen: {} };
  const seen = { ...prev.seen };
  const events = [];
  for (const id of ALL_PASS_IDS) {
    const nowOwned = ownedPassIds.has(id);
    if (nowOwned && seen[id] !== "owned") events.push({ passId: id, type: seen[id] === "not" ? "purchase" : "existing_owner" });
    seen[id] = nowOwned ? "owned" : seen[id] === "owned" ? "owned" : "not";
  }
  await owners.setJSON(user.id, { seen, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  const fresh = [];
  const purchases = store(STORES.purchases);
  for (const ev of events) {
    const pack = passToPack.get(ev.passId);
    const entry = {
      type: ev.type,
      at: (/* @__PURE__ */ new Date()).toISOString(),
      userId: user.id,
      username: user.name,
      displayName: user.displayName,
      slug: pack?.slug,
      gamepassId: ev.passId,
      price: pack?.price
    };
    const res = await purchases.setJSON(`${user.id}-${ev.passId}`, entry, { onlyIfNew: true });
    if (res?.modified === false) continue;
    console.log(JSON.stringify({ level: "info", event: "ownership_detected", ...entry }));
    fresh.push(entry);
  }
  if (fresh.length) await sendNotifications(fresh, passToPack);
  return fresh;
}
__name(detectNewOwnership, "detectNewOwnership");
function line(e, packs) {
  const pack = packs.get(e.gamepassId);
  const what = pack ? `${pack.name} (${Number(pack.price).toLocaleString("en-US")} R$ + tax, buyer paid ${Number(pack.buyerPrice || pack.price).toLocaleString("en-US")} R$)` : `gamepass ${e.gamepassId}`;
  const verb = e.type === "purchase" ? "NEW PURCHASE" : "Owner signed in (bought earlier)";
  return `${verb}: ${what} by ${e.displayName} (@${e.username}, id ${e.userId}) at ${e.at}. Profile: https://www.roblox.com/users/${e.userId}/profile`;
}
__name(line, "line");
async function sendNotifications(entries, packs) {
  const text = entries.map((e) => line(e, packs)).join("\n");
  const anyPurchase = entries.some((e) => e.type === "purchase");
  const jobs = [];
  const resendKey = optional("RESEND_API_KEY");
  const to = optional("NOTIFY_EMAIL_TO");
  if (resendKey && to) {
    const first = packs.get(entries[0].gamepassId);
    jobs.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: optional("NOTIFY_EMAIL_FROM", "rovoxel shop <onboarding@resend.dev>"),
          to: to.split(",").map((s) => s.trim()).filter(Boolean),
          subject: `${anyPurchase ? "rovoxel sale" : "rovoxel owner"}: ${first ? first.name : "gamepass"}${entries.length > 1 ? ` +${entries.length - 1}` : ""}`,
          text: `${text}

Sent automatically by your rovoxel shop.`
        }),
        signal: AbortSignal.timeout(5e3)
      })
    );
  }
  const hook = optional("DISCORD_WEBHOOK_URL");
  if (hook && /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//.test(hook)) {
    jobs.push(
      fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // allowed_mentions: none, so a display name can never ping anyone.
        body: JSON.stringify({ content: text.slice(0, 1900), allowed_mentions: { parse: [] } }),
        signal: AbortSignal.timeout(5e3)
      })
    );
  }
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => {
    if (r.status === "rejected" || r.value && !r.value.ok) {
      console.error(JSON.stringify({ level: "error", event: "notify_failed", status: r.value?.status, reason: String(r.reason || "") }));
    }
  });
}
__name(sendNotifications, "sendNotifications");

// ../lib/ownership.mjs
var MIN_CHECK_INTERVAL_MS = 4e3;
async function freshAccessToken(record, { force = false } = {}) {
  let tokens = await readTokens(record);
  if (!tokens?.refreshToken && !tokens?.accessToken) {
    record.status = "reauth";
    await saveSession(record);
    throw new RobloxError("invalid_grant", "no tokens stored");
  }
  if (!force && tokens.accessToken && tokens.accessExp - 6e4 > Date.now()) return tokens.accessToken;
  if (!tokens.refreshToken) {
    record.status = "reauth";
    await saveSession(record);
    throw new RobloxError("invalid_grant", "no refresh token");
  }
  try {
    const next = await refreshTokens(tokens.refreshToken);
    tokens = { accessToken: next.accessToken, accessExp: next.accessExp, refreshToken: next.refreshToken || tokens.refreshToken };
    await writeTokens(record, tokens);
    if (next.scope) record.scope = next.scope;
    await saveSession(record);
    return tokens.accessToken;
  } catch (err) {
    if (err.code !== "invalid_grant") throw err;
    const latest = await reloadSession(record.sid);
    const latestTokens = latest ? await readTokens(latest) : null;
    if (latestTokens && latestTokens.refreshToken !== tokens.refreshToken && latestTokens.accessExp - 3e4 > Date.now()) {
      record.tokens = latest.tokens;
      return latestTokens.accessToken;
    }
    record.status = "reauth";
    await saveSession(record);
    throw err;
  }
}
__name(freshAccessToken, "freshAccessToken");
async function ensureOwnership(record, { maxAgeMs = 6e4 } = {}) {
  const now = Date.now();
  if (record.owned && record.checkedAt && now - record.checkedAt <= maxAgeMs && record.status === "ok") {
    return { record, fresh: false, newOwners: [] };
  }
  if (record.status === "needs_inventory") throw new RobloxError("forbidden", "inventory permission missing");
  if (record.status === "reauth") throw new RobloxError("invalid_grant", "sign-in expired");
  if (record.mock) {
    const passes2 = new Set(record.passes || []);
    record.owned = ownershipFromPasses(passes2);
    record.checkedAt = now;
    record.status = "ok";
    await saveSession(record);
    return { record, fresh: true, newOwners: [] };
  }
  if (record.lastAttemptAt && now - record.lastAttemptAt < MIN_CHECK_INTERVAL_MS) {
    if (record.owned && record.status === "ok" && now - record.checkedAt <= Math.max(maxAgeMs, MIN_CHECK_INTERVAL_MS)) {
      return { record, fresh: false, newOwners: [] };
    }
    throw new RobloxError("rate_limited", "checking too often", { retryAfter: Math.ceil((MIN_CHECK_INTERVAL_MS - (now - record.lastAttemptAt)) / 1e3) });
  }
  record.lastAttemptAt = now;
  await saveSession(record);
  let access = await freshAccessToken(record);
  let passes;
  try {
    passes = await getOwnedPassIds(record.uid, access, ALL_PASS_IDS);
  } catch (err) {
    if (err.code !== "unauthorized") throw await markStatus(record, err);
    access = await freshAccessToken(record, { force: true });
    try {
      passes = await getOwnedPassIds(record.uid, access, ALL_PASS_IDS);
    } catch (err2) {
      throw await markStatus(record, err2);
    }
  }
  record.passes = [...passes];
  record.owned = ownershipFromPasses(passes);
  record.checkedAt = Date.now();
  record.status = "ok";
  await saveSession(record);
  let newOwners = [];
  try {
    newOwners = await detectNewOwnership(record.user, passes);
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "detect_failed", message: String(err?.message || err) }));
  }
  return { record, fresh: true, newOwners };
}
__name(ensureOwnership, "ensureOwnership");
async function markStatus(record, err) {
  if (err.code === "forbidden") {
    record.status = "needs_inventory";
    record.owned = null;
    await saveSession(record);
  } else if (err.code === "unauthorized" || err.code === "invalid_grant") {
    record.status = "reauth";
    await saveSession(record);
  }
  return err;
}
__name(markStatus, "markStatus");
function describeError(err) {
  switch (err?.code) {
    case "forbidden":
      return { status: 403, body: { error: "needs_inventory", message: "We need inventory access to unlock your downloads. Please sign in again and allow it." } };
    case "invalid_grant":
    case "unauthorized":
      return { status: 401, body: { error: "reauth", message: "Your Roblox sign-in expired. Please sign in again." } };
    case "rate_limited":
      return { status: 429, body: { error: "rate_limited", retryAfter: err.retryAfter || 5, message: "Checking too fast. Trying again in a few seconds." } };
    default:
      return { status: 503, body: { error: "roblox_unavailable", message: "We could not reach Roblox to check your packs. Please try again in a minute." } };
  }
}
__name(describeError, "describeError");

// api/auth/callback.js
var OAUTH_COOKIE = "rvx_oauth";
function log(event, extra = {}) {
  console.log(JSON.stringify({ level: "info", event, ...extra }));
}
__name(log, "log");
var onRequestGet2 = handler(async (req) => {
  if (mockMode()) return redirect("/api/dev/login");
  const url = new URL(req.url);
  const clear = clearCookie(OAUTH_COOKIE, "/api/auth");
  const flow = await verify(parseCookies(req)[OAUTH_COOKIE], "oauth");
  const ret = flow?.ret || "/";
  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    log("login_cancelled", { error: oauthError.slice(0, 40) });
    return redirect(withFlag(ret, "auth", oauthError === "access_denied" ? "denied" : "error"), [clear]);
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!flow || !code || !state || !safeEqual(state, flow.state)) {
    log("login_state_mismatch");
    return redirect(withFlag(ret, "auth", "state"), [clear]);
  }
  let tokens;
  let user;
  try {
    tokens = await exchangeCode(code, flow.verifier);
    const id = checkIdToken(tokens.idToken, flow.nonce);
    if (!id.ok) {
      log("login_id_token_rejected", { reason: id.reason });
      return redirect(withFlag(ret, "auth", "error"), [clear]);
    }
    user = await getUserInfo(tokens.accessToken);
    if (user.id !== id.sub) {
      log("login_sub_mismatch");
      return redirect(withFlag(ret, "auth", "error"), [clear]);
    }
  } catch (err) {
    log("login_failed", { code: err?.code || "error" });
    return redirect(withFlag(ret, "auth", "error"), [clear]);
  }
  const old = await getSession(req);
  if (old) await destroySession(old);
  const { record, setCookie } = await createSession({
    user,
    scope: tokens.scope,
    tokens: { accessToken: tokens.accessToken, accessExp: tokens.accessExp, refreshToken: tokens.refreshToken }
  });
  log("login_ok", { userId: user.id, inventoryScope: tokens.scope.split(" ").includes(INVENTORY_SCOPE) });
  let flag = "ok";
  try {
    await ensureOwnership(record, { maxAgeMs: 0 });
  } catch (err) {
    flag = err?.code === "forbidden" ? "inventory" : "checkfailed";
  }
  return redirect(withFlag(ret, "auth", flag), [clear, setCookie]);
});

// api/auth/login.js
var onRequestGet3 = handler(async (req) => {
  const url = new URL(req.url);
  const ret = safeReturnPath(url.searchParams.get("return") || "/");
  if (mockMode()) return redirect(`/api/dev/login?return=${encodeURIComponent(ret)}`);
  const state = randomToken(24);
  const nonce = randomToken(24);
  const verifier = randomToken(48);
  const challenge = await sha256b64url(verifier);
  const flow = await sign({ state, nonce, verifier, ret, exp: Date.now() + 10 * 60 * 1e3 }, "oauth");
  const location = buildAuthorizeUrl({
    state,
    nonce,
    codeChallenge: challenge,
    // When re-asking for inventory access, make Roblox show the consent screen again.
    prompt: url.searchParams.get("reauth") === "1" ? "consent" : void 0
  });
  return redirect(location, [cookie("rvx_oauth", flow, { maxAge: 600, path: "/api/auth" })]);
});

// api/auth/logout.js
var onRequestPost = handler(async (req) => {
  if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
  const record = await getSession(req);
  if (record) {
    if (!record.mock) await revokeToken((await readTokens(record))?.refreshToken);
    await destroySession(record);
  }
  return json({ ok: true, signedIn: false }, 200, { "Set-Cookie": clearSessionCookie() });
});

// api/dev/[[path]].js
var esc = /* @__PURE__ */ __name((s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
var onRequest = handler(async (req) => {
  if (!mockMode()) return json({ error: "not_found" }, 404);
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/dev\//, "");
  if (route === "login" && req.method === "GET") {
    const ret = safeReturnPath(url.searchParams.get("return") || "/");
    const html = `<!doctype html><meta charset="utf-8"><title>Mock Roblox sign-in</title>
<body style="font-family:sans-serif;background:#14123a;color:#fff;padding:40px">
<h1>MOCK ROBLOX SIGN-IN (dev only)</h1><p>This replaces the Roblox consent screen while DEV_MOCK_ROBLOX=true.</p>
<form method="post" action="/api/dev/login"><input type="hidden" name="return" value="${esc(ret)}">
<label>Username <input name="name" value="TestBuilder" maxlength="20"></label>
<button type="submit">Sign in</button></form></body>`;
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
  if (route === "login" && req.method === "POST") {
    const form = await req.formData();
    const name = String(form.get("name") || "TestBuilder").replace(/[^A-Za-z0-9_]/g, "").slice(0, 20) || "TestBuilder";
    const ret = safeReturnPath(String(form.get("return") || "/"));
    const id = String(1e6 + [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9e6, 7));
    const { record, setCookie } = await createSession({ user: { id, name, displayName: `${name} (mock)`, avatarUrl: null }, tokens: null, mock: true });
    await ensureOwnership(record, { maxAgeMs: 0 });
    const u = new URL(ret, "http://x");
    u.searchParams.set("auth", "ok");
    return redirect(u.pathname + u.search + u.hash, [setCookie]);
  }
  if (route === "toggle" && req.method === "POST") {
    if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
    const record = await getSession(req);
    if (!record?.mock) return json({ error: "signed_out" }, 401);
    const body = await req.json().catch(() => ({}));
    const pack = getPack(body.slug);
    if (!pack?.gamepassId) return json({ error: "unknown_pack" }, 400);
    const passes = new Set(record.passes || []);
    const id = String(pack.gamepassId);
    passes.has(id) ? passes.delete(id) : passes.add(id);
    record.passes = [...passes];
    record.checkedAt = 0;
    await saveSession(record);
    await ensureOwnership(record, { maxAgeMs: 0 });
    return json({ ...publicView(record), settings: { mock: true } });
  }
  if (route === "file") {
    const pack = getPack(url.searchParams.get("pack"));
    return new Response(`Mock download for ${pack ? pack.slug : "unknown"}
`, {
      headers: { "Content-Type": "text/plain", "Content-Disposition": `attachment; filename="mock-${pack ? pack.slug : "file"}.txt"`, "Cache-Control": "no-store" }
    });
  }
  return json({ error: "not_found" }, 404);
});

// api/download.js
var LIMIT = { limit: 10, windowMs: 60 * 60 * 1e3 };
async function streamFile(pack) {
  const obj = await getFile(pack.file.key);
  if (obj === void 0) {
    if (mockMode()) {
      return new Response(`Mock download for ${pack.slug}
`, {
        headers: { "Content-Type": "text/plain", "Content-Disposition": `attachment; filename="mock-${pack.slug}.txt"`, "Cache-Control": "no-store" }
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
      ...obj.size ? { "Content-Length": String(obj.size) } : {},
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
__name(streamFile, "streamFile");
var onRequestGet4 = handler(async (req) => {
  const url = new URL(req.url);
  const pack = getPack(url.searchParams.get("pack"));
  if (!pack || !pack.file || !pack.file.key) return json({ error: "unknown_pack", message: "That pack does not exist." }, 404);
  const record = await getSession(req);
  const who = record ? `user:${record.uid}` : `ip:${clientIp(req)}`;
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
      await ensureOwnership(record, { maxAgeMs: 6e4 });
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
  const entry = { at: (/* @__PURE__ */ new Date()).toISOString(), slug: pack.slug, userId: record?.uid || null, username: record?.user?.name || null };
  console.log(JSON.stringify({ level: "info", event: "download", ...entry }));
  try {
    await store(STORES.downloads).setJSON(`${entry.at}-${record?.uid || "anon"}-${pack.slug}`, entry);
  } catch {
  }
  if (url.searchParams.get("mode") === "json") {
    const t = await sign({ slug: pack.slug, who, exp: Date.now() + 6e4 }, "download");
    return json({ url: `/api/download?pack=${encodeURIComponent(pack.slug)}&ticket=${encodeURIComponent(t)}` });
  }
  return streamFile(pack);
});

// api/me.js
var STALE_MS = 10 * 60 * 1e3;
var onRequestGet5 = handler(async (req) => {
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

// api/prices.js
var TTL = 10 * 60 * 1e3;
var mem = null;
function fromConfig() {
  const prices = {};
  for (const p of PACKS) prices[p.slug] = { price: p.price, forSale: true };
  return { prices, source: "config", at: Date.now() };
}
__name(fromConfig, "fromConfig");
async function live() {
  const prices = {};
  await Promise.all(
    PACKS.map(async (p) => {
      if (!p.gamepassId) return prices[p.slug] = { price: 0, forSale: true };
      try {
        const r = await getPassPrice(SITE.universeId, p.gamepassId);
        prices[p.slug] = r && Number.isFinite(r.price) ? r : { price: p.price, forSale: true };
      } catch {
        prices[p.slug] = { price: p.price, forSale: true };
      }
    })
  );
  return { prices, source: "live", at: Date.now() };
}
__name(live, "live");
var onRequestGet6 = handler(async () => {
  const headers = { "Cache-Control": "public, max-age=300" };
  if (!optional("ROBLOX_API_KEY")) return json(fromConfig(), 200, headers);
  if (mem && Date.now() - mem.at < TTL) return json(mem, 200, headers);
  const cache = store(STORES.cache);
  try {
    const cached = await cache.get("prices", { type: "json" });
    if (cached && Date.now() - cached.at < TTL) return json(mem = cached, 200, headers);
  } catch {
  }
  try {
    mem = await live();
    await cache.setJSON("prices", mem).catch(() => {
    });
    return json(mem, 200, headers);
  } catch {
    return json(fromConfig(), 200, headers);
  }
});

// api/refresh.js
var onRequestPost2 = handler(async (req) => {
  if (!checkCsrf(req)) return json({ error: "csrf" }, 403);
  const settings = { freePackRequiresLogin: freePackRequiresLogin(), mock: mockMode() };
  const record = await getSession(req);
  if (!record) return json({ signedIn: false, settings, error: { error: "signed_out", message: "Please sign in first." } }, 401);
  const rl = await hit(`refresh:${record.uid}`, { limit: 1, windowMs: 3e3 });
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

// ../.wrangler/tmp/pages-imcZeu/functionsRoutes-0.40694824186883727.mjs
var routes = [
  {
    routePath: "/api/admin/files",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/admin/files",
    mountPath: "/api/admin",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut]
  },
  {
    routePath: "/api/auth/callback",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/auth/login",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/api/auth/logout",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/dev/:path*",
    mountPath: "/api/dev",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/api/download",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/api/me",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  },
  {
    routePath: "/api/prices",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet6]
  },
  {
    routePath: "/api/refresh",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  }
];

// ../../../../root/.npm/_npx/c943b712072b77c4/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../../root/.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler2 of route.middlewares.flat()) {
        yield {
          handler: handler2,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler2 of route.modules.flat()) {
        yield {
          handler: handler2,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler: handler2, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler2(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
