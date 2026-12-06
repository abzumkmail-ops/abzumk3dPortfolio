// End-to-end tests of the API functions with a fake Roblox (no network).
//   npm test
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.SITE_URL = "https://rovoxel.pages.dev";
process.env.ROBLOX_CLIENT_ID = "1234567890";
process.env.ROBLOX_CLIENT_SECRET = "RBX-test-secret";
process.env.ROBLOX_REDIRECT_URI = "https://rovoxel.pages.dev/api/auth/callback";
process.env.SESSION_SECRET = "x".repeat(48);
process.env.TOKEN_ENC_KEY = "a".repeat(64);
process.env.RESEND_API_KEY = "re_test";
process.env.NOTIFY_EMAIL_TO = "owner@example.com";
delete process.env.DEV_MOCK_ROBLOX;

const login = (await import("../functions/api/auth/login.js")).onRequestGet;
const callback = (await import("../functions/api/auth/callback.js")).onRequestGet;
const logout = (await import("../functions/api/auth/logout.js")).onRequestPost;
const me = (await import("../functions/api/me.js")).onRequestGet;
const refresh = (await import("../functions/api/refresh.js")).onRequestPost;
const download = (await import("../functions/api/download.js")).onRequestGet;
const dev = (await import("../functions/api/dev/[[path]].js")).onRequest;
const adminFiles = await import("../functions/api/admin/files.js");
const { safeReturnPath } = await import("../lib/http.mjs");
const { ownershipFromPasses } = await import("../lib/config.mjs");

// Fake R2 bucket binding.
const FILES = { "car-pack.rbxm": "CAR", "fish-pack.rbxm": "FISH", "dino-pack.rbxm": "DINO", "stud-animals-pack.rbxm": "A", "e-scooter-pack.rbxm": "E", "scp-pack.rbxm": "S", "biome-models.rbxm": "B", "fish-plus.rbxm": "F" };
const PACKS = {
  async get(key) {
    if (!(key in FILES)) return null;
    const body = new TextEncoder().encode(FILES[key]);
    return { body, size: body.length };
  },
};

const SITE = "https://rovoxel.pages.dev";
const CAR = "2109565228";
const BUNDLE = "2109499359";

/* ---------------- fake Roblox ---------------- */
let fake;
function resetFake() {
  fake = {
    userId: String(100000 + Math.floor(Math.random() * 1e6)),
    owned: new Set(),
    inventoryStatus: 200,
    calls: [],
    emails: [],
    refreshCount: 0,
    validAccess: new Set(),
    validRefresh: new Set(),
    lastNonce: null,
  };
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function issue(nonce) {
  const access = `at-${Math.random()}`;
  const refreshT = `rt-${Math.random()}`;
  fake.validAccess.add(access);
  fake.validRefresh.add(refreshT);
  const id = `${b64({ alg: "ES256" })}.${b64({ iss: "https://apis.roblox.com/oauth/", aud: "1234567890", sub: fake.userId, nonce, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
  return { access_token: access, refresh_token: refreshT, id_token: id, token_type: "Bearer", expires_in: 899, scope: "openid profile user.inventory-item:read" };
}
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(String(input));
  fake.calls.push(`${init.method || "GET"} ${url.origin}${url.pathname}`);
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  if (url.href === "https://apis.roblox.com/oauth/v1/token") {
    const p = new URLSearchParams(init.body);
    assert.equal(p.get("client_secret"), "RBX-test-secret");
    if (p.get("grant_type") === "authorization_code") {
      assert.equal(p.get("code"), "good-code");
      assert.ok(p.get("code_verifier")?.length >= 43, "PKCE verifier sent");
      return reply(200, issue(fake.lastNonce));
    }
    if (p.get("grant_type") === "refresh_token") {
      const rt = p.get("refresh_token");
      if (!fake.validRefresh.has(rt)) return reply(400, { error: "invalid_grant" });
      fake.validRefresh.delete(rt); // rotation: single use
      fake.refreshCount++;
      return reply(200, issue(undefined));
    }
  }
  if (url.href === "https://apis.roblox.com/oauth/v1/userinfo") {
    return reply(200, { sub: fake.userId, name: "<b>Disp</b>", nickname: "<img src=x onerror=alert(1)>", preferred_username: "builder", picture: "https://tr.rbxcdn.com/abc/150/150/AvatarHeadshot/Png" });
  }
  if (url.href === "https://apis.roblox.com/oauth/v1/token/revoke") return reply(200);
  if (url.pathname === `/cloud/v2/users/${fake.userId}/inventory-items`) {
    const token = (init.headers?.Authorization || "").replace("Bearer ", "");
    if (!fake.validAccess.has(token)) return reply(401, { message: "unauthorized" });
    if (fake.inventoryStatus !== 200) return reply(fake.inventoryStatus, {});
    const filter = url.searchParams.get("filter");
    assert.match(filter, /^gamePassIds=\d+(,\d+)+$/);
    const ids = filter.split("=")[1].split(",");
    return reply(200, { inventoryItems: ids.filter((i) => fake.owned.has(i)).map((i) => ({ path: `users/${fake.userId}/inventory-items/x`, gamePassDetails: { gamePassId: i } })), nextPageToken: "" });
  }
  if (url.href === "https://api.resend.com/emails") {
    fake.emails.push(JSON.parse(init.body));
    return reply(200, { id: "e1" });
  }
  throw new Error(`unexpected fetch ${url}`);
};

/* ---------------- helpers ---------------- */
const jar = new Map();
function cookieHeader() {
  return [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ");
}
function store(res) {
  for (const c of res.headers.getSetCookie()) {
    const [kv, ...attrs] = c.split("; ");
    const i = kv.indexOf("=");
    const k = kv.slice(0, i);
    const v = decodeURIComponent(kv.slice(i + 1));
    if (attrs.includes("Max-Age=0")) jar.delete(k);
    else jar.set(k, v);
  }
}
let extraEnv = {};
async function call(fn, path, { method = "GET", headers = {}, body } = {}) {
  const req = new Request(SITE + path, { method, headers: { cookie: cookieHeader(), "cf-connecting-ip": "1.2.3.4", ...headers }, body });
  const res = await fn({ request: req, env: { ...process.env, PACKS, ...extraEnv } });
  store(res);
  return res;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function signIn() {
  const r1 = await call(login, "/api/auth/login?return=/packs/car-pack/");
  const auth = new URL(r1.headers.get("location"));
  fake.lastNonce = auth.searchParams.get("nonce");
  const state = auth.searchParams.get("state");
  return call(callback, `/api/auth/callback?code=good-code&state=${state}`);
}

beforeEach(() => {
  resetFake();
  jar.clear();
});

/* ---------------- tests ---------------- */
test("safeReturnPath blocks open redirects", () => {
  assert.equal(safeReturnPath("/packs/car-pack/"), "/packs/car-pack/");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "/api/download?pack=x", "/%0d%0aSet-Cookie:x", "evil", "/\u0000"]) {
    const out = safeReturnPath(bad);
    assert.ok(out === "/" || (out.startsWith("/") && !out.startsWith("//") && !out.startsWith("/api/")), `${bad} -> ${out}`);
  }
  assert.equal(safeReturnPath("//evil.com"), "/");
});

test("bundle unlocks all 7 paid packs, not the bundle-less ones", () => {
  const o = ownershipFromPasses(new Set([BUNDLE]));
  for (const s of ["stud-animals-pack", "car-pack", "e-scooter-pack", "scp-pack", "dino-pack", "biome-models", "fish-plus", "bundle", "fish-pack"]) assert.equal(o[s], true, s);
  const o2 = ownershipFromPasses(new Set([CAR]));
  assert.equal(o2["car-pack"], true);
  assert.equal(o2["dino-pack"], false);
  assert.equal(o2.bundle, false);
});

test("login builds a PKCE authorize URL and a short-lived state cookie", async () => {
  const r = await call(login, "/api/auth/login?return=//evil.com");
  assert.equal(r.status, 302);
  const u = new URL(r.headers.get("location"));
  assert.equal(u.origin + u.pathname, "https://apis.roblox.com/oauth/v1/authorize");
  assert.equal(u.searchParams.get("scope"), "openid profile user.inventory-item:read");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  assert.equal(u.searchParams.get("response_type"), "code");
  assert.ok(u.searchParams.get("state") && u.searchParams.get("nonce") && u.searchParams.get("code_challenge"));
  const set = r.headers.getSetCookie()[0];
  assert.match(set, /^rvx_oauth=.*HttpOnly.*SameSite=Lax.*Secure.*Max-Age=600/);
});

test("callback rejects a state mismatch", async () => {
  await call(login, "/api/auth/login?return=/library/");
  const r = await call(callback, "/api/auth/callback?code=good-code&state=WRONG");
  assert.equal(r.status, 302);
  assert.equal(r.headers.get("location"), "/library/?auth=state");
  assert.ok(!jar.has("rvx_session"));
});

test("callback without the login cookie is rejected", async () => {
  const r = await call(callback, "/api/auth/callback?code=good-code&state=abc");
  assert.equal(r.headers.get("location"), "/?auth=state");
});

test("cancelled consent returns with auth=denied", async () => {
  await call(login, "/api/auth/login?return=/packs/dino-pack/");
  const r = await call(callback, "/api/auth/callback?error=access_denied&state=x");
  assert.equal(r.headers.get("location"), "/packs/dino-pack/?auth=denied");
});

test("full flow: sign in, locked, buy, refresh unlocks, download, sign out", async () => {
  const r = await signIn();
  assert.equal(r.status, 302);
  assert.equal(r.headers.get("location"), "/packs/car-pack/?auth=ok");
  assert.ok(jar.has("rvx_session"));

  let m = await (await call(me, "/api/me")).json();
  assert.equal(m.signedIn, true);
  assert.equal(m.user.id, fake.userId);
  assert.equal(m.user.name, "builder");
  assert.equal(m.owned["car-pack"], false);
  assert.equal(m.owned["fish-pack"], true);
  const raw = JSON.stringify(m);
  assert.ok(!/at-|rt-|access|refresh_token|tokens/.test(raw), "no tokens in /api/me");

  let d = await call(download, "/api/download?pack=car-pack");
  assert.equal(d.status, 403);
  assert.equal((await d.json()).error, "not_owned");

  // Free pack works for a signed-in user.
  d = await call(download, "/api/download?pack=fish-pack");
  assert.equal(d.status, 200);
  assert.equal(await d.text(), "FISH");

  // Refresh needs the CSRF header.
  let rf = await call(refresh, "/api/refresh", { method: "POST" });
  assert.equal(rf.status, 403);
  rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1", origin: "https://evil.com" } });
  assert.equal(rf.status, 403);

  // The user buys the Car Pack on Roblox.
  fake.owned.add(CAR);
  await sleep(4100);
  rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1", origin: SITE } });
  assert.equal(rf.status, 200);
  m = await rf.json();
  assert.equal(m.owned["car-pack"], true);
  assert.equal(m.owned["dino-pack"], false);

  // Exactly one sale email for the purchase.
  assert.equal(fake.emails.length, 1);
  assert.match(fake.emails[0].text, /NEW PURCHASE: Car Pack \(8,999 R\$ \+ tax, buyer paid 12,856 R\$\)/);

  d = await call(download, "/api/download?pack=car-pack");
  assert.equal(d.status, 200);
  assert.equal(d.headers.get("content-disposition"), 'attachment; filename="rovoxel-car-pack.rbxm"');
  assert.equal(await d.text(), "CAR");

  d = await call(download, "/api/download?pack=car-pack&mode=json");
  assert.equal(d.status, 200);
  const ticketUrl = (await d.json()).url;
  assert.match(ticketUrl, /^\/api\/download\?pack=car-pack&ticket=/);
  d = await call(download, ticketUrl);
  assert.equal(d.status, 200);
  assert.equal(await d.text(), "CAR");
  // A ticket cannot be reused for another pack.
  d = await call(download, ticketUrl.replace("pack=car-pack", "pack=dino-pack"));
  assert.equal(d.status, 403);

  d = await call(download, "/api/download?pack=dino-pack");
  assert.equal(d.status, 403);

  // Sign out removes access.
  const lo = await call(logout, "/api/auth/logout", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(lo.status, 200);
  assert.ok(fake.calls.includes("POST https://apis.roblox.com/oauth/v1/token/revoke"));
  assert.ok(!jar.has("rvx_session"));
  d = await call(download, "/api/download?pack=car-pack");
  assert.equal(d.status, 401);
});

test("an old cookie is useless after sign out (server-side session deleted)", async () => {
  await signIn();
  const saved = jar.get("rvx_session");
  await call(logout, "/api/auth/logout", { method: "POST", headers: { "x-rovoxel": "1" } });
  jar.set("rvx_session", saved);
  const m = await (await call(me, "/api/me")).json();
  assert.equal(m.signedIn, false);
});

test("bundle owner can download every paid pack", async () => {
  fake.owned.add(BUNDLE);
  await signIn();
  for (const s of ["stud-animals-pack", "car-pack", "e-scooter-pack", "scp-pack", "dino-pack", "biome-models", "fish-plus"]) {
    const d = await call(download, `/api/download?pack=${s}`);
    assert.equal(d.status, 200, s);
  }
  // 8th download within the hour is still fine (fish-pack), 11th is blocked.
  let d = await call(download, "/api/download?pack=fish-pack");
  assert.equal(d.status, 200);
  d = await call(download, "/api/download?pack=fish-pack");
  d = await call(download, "/api/download?pack=fish-pack");
  assert.equal(d.status, 200);
  assert.equal(await d.text(), "FISH");
  d = await call(download, "/api/download?pack=fish-pack");
  assert.equal(d.status, 429);
  // Existing owner at first sign-in: one email, labelled as existing owner.
  assert.equal(fake.emails.length, 1);
  assert.match(fake.emails[0].text, /Owner signed in/);
});

test("forged or tampered session cookie is rejected", async () => {
  fake.owned.add(BUNDLE);
  await signIn();
  const v = jar.get("rvx_session");
  jar.set("rvx_session", v.slice(0, -3) + "AAA");
  const d = await call(download, "/api/download?pack=car-pack");
  assert.equal(d.status, 401);
});

test("expired access token is refreshed with the stored (rotating) refresh token", async () => {
  await signIn();
  fake.validAccess.clear(); // access tokens expired / revoked server side
  fake.owned.add(CAR);
  await sleep(4100);
  const rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(rf.status, 200);
  assert.equal((await rf.json()).owned["car-pack"], true);
  assert.equal(fake.refreshCount, 1);
  // Second forced refresh uses the NEW rotated refresh token.
  fake.validAccess.clear();
  await sleep(4100);
  const rf2 = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(rf2.status, 200);
  assert.equal(fake.refreshCount, 2);
});

test("revoked refresh token asks the user to sign in again, never grants", async () => {
  fake.owned.add(CAR);
  await signIn();
  fake.validAccess.clear();
  fake.validRefresh.clear();
  await sleep(4100);
  const rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(rf.status, 401);
  assert.equal((await rf.json()).error.error, "reauth");
});

test("private inventory without permission -> needs_inventory", async () => {
  fake.inventoryStatus = 403;
  const r = await signIn();
  assert.equal(r.headers.get("location"), "/packs/car-pack/?auth=inventory");
  const m = await (await call(me, "/api/me")).json();
  assert.equal(m.status, "needs_inventory");
  assert.equal(m.error.error, "needs_inventory");
  const d = await call(download, "/api/download?pack=car-pack");
  assert.equal(d.status, 403);
  // Free pack still works.
  assert.equal((await call(download, "/api/download?pack=fish-pack")).status, 200);
});

test("Roblox outage never grants a paid download", async () => {
  fake.owned.add(CAR);
  await signIn();
  fake.inventoryStatus = 500;
  await sleep(4100);
  // Make the 60 s cache stale by forcing a check.
  const rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(rf.status, 503);
});

test("Roblox 429 is reported as rate_limited with retryAfter", async () => {
  await signIn();
  fake.inventoryStatus = 429;
  await sleep(4100);
  const rf = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(rf.status, 429);
  assert.ok(rf.headers.get("retry-after"));
});

test("refresh is rate limited to 1 per 3 seconds", async () => {
  await signIn();
  await sleep(4100);
  const a = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  const b = await call(refresh, "/api/refresh", { method: "POST", headers: { "x-rovoxel": "1" } });
  assert.equal(a.status, 200);
  assert.equal(b.status, 429);
});

test("anonymous downloads: paid 401, free 401 by default, free ok when FREE_PACK_REQUIRES_LOGIN=false", async () => {
  assert.equal((await call(download, "/api/download?pack=car-pack")).status, 401);
  assert.equal((await call(download, "/api/download?pack=fish-pack")).status, 401);
  assert.equal((await call(download, "/api/download?pack=../../etc")).status, 404);
  process.env.FREE_PACK_REQUIRES_LOGIN = "false";
  try {
    assert.equal((await call(download, "/api/download?pack=fish-pack")).status, 200);
    assert.equal((await call(download, "/api/download?pack=car-pack")).status, 401);
  } finally {
    delete process.env.FREE_PACK_REQUIRES_LOGIN;
  }
});

test("mock mode cannot be enabled on the real domain", async () => {
  process.env.DEV_MOCK_ROBLOX = "true";
  try {
    const r = await call(me, "/api/me");
    assert.equal(r.status, 500);
    assert.equal((await r.json()).error, "server_misconfigured");
    const d = await call(dev, "/api/dev/login");
    assert.equal(d.status, 500);
  } finally {
    delete process.env.DEV_MOCK_ROBLOX;
  }
  // And without the flag the dev routes do not exist.
  assert.equal((await call(dev, "/api/dev/login")).status, 404);
});

test("display names are stored as plain text (escaped by the page)", async () => {
  await signIn();
  const m = await (await call(me, "/api/me")).json();
  assert.equal(m.user.displayName, "<img src=x onerror=alert(1)>");
  assert.equal(m.user.avatarUrl, "https://tr.rbxcdn.com/abc/150/150/AvatarHeadshot/Png");
});

/* ---------------- KV storage + owner upload page ---------------- */
function fakeKV() {
  const m = new Map();
  return {
    m,
    async put(key, bytes, opts) { m.set(key, { bytes: new Uint8Array(bytes), metadata: opts?.metadata }); },
    async getWithMetadata(key) {
      const v = m.get(key);
      return v ? { value: new Blob([v.bytes]).stream(), metadata: v.metadata } : { value: null, metadata: null };
    },
    async list() { return { keys: [...m].map(([name, v]) => ({ name, metadata: v.metadata })), list_complete: true }; },
  };
}

test("owner upload page: password required, brute force locked, upload goes to KV and is downloadable", async () => {
  const kv = fakeKV();
  extraEnv = { FILES: kv, ADMIN_PASSWORD: "correct-horse-battery" };
  try {
    // No password -> 401, wrong password -> 401
    let r = await call(adminFiles.onRequestGet, "/api/admin/files");
    assert.equal(r.status, 401);
    r = await call(adminFiles.onRequestGet, "/api/admin/files", { headers: { authorization: "Bearer nope" } });
    assert.equal(r.status, 401);
    // Upload with the right password
    const auth = { authorization: "Bearer correct-horse-battery" };
    r = await call(adminFiles.onRequestPut, "/api/admin/files?pack=dino-pack", { method: "PUT", headers: auth, body: new Uint8Array([1, 2, 3, 4]) });
    assert.equal(r.status, 200);
    assert.equal(kv.m.get("dino-pack.rbxm").bytes.length, 4);
    r = await call(adminFiles.onRequestPut, "/api/admin/files?pack=../../x", { method: "PUT", headers: auth, body: new Uint8Array([1]) });
    assert.equal(r.status, 400);
    r = await call(adminFiles.onRequestGet, "/api/admin/files", { headers: auth });
    const list = await r.json();
    assert.equal(list.storage, "kv");
    assert.equal(list.packs.find((p) => p.slug === "dino-pack").file.size, 4);
    assert.equal(list.packs.find((p) => p.slug === "car-pack").file, null);

    // A bundle owner downloads the uploaded file from KV
    fake.owned.add(BUNDLE);
    await signIn();
    const d = await call(download, "/api/download?pack=dino-pack");
    assert.equal(d.status, 200);
    assert.deepEqual([...new Uint8Array(await d.arrayBuffer())], [1, 2, 3, 4]);
    // Not uploaded yet -> friendly 404, never another file
    assert.equal((await call(download, "/api/download?pack=car-pack")).status, 404);

    // 10 wrong passwords lock the IP, even for the right password afterwards
    for (let i = 0; i < 10; i++) await call(adminFiles.onRequestGet, "/api/admin/files", { headers: { authorization: "Bearer wrong" + i, "cf-connecting-ip": "9.9.9.9" } });
    r = await call(adminFiles.onRequestGet, "/api/admin/files", { headers: { ...auth, "cf-connecting-ip": "9.9.9.9" } });
    assert.equal(r.status, 429);
  } finally {
    extraEnv = {};
  }
});

test("upload routes do not exist without ADMIN_PASSWORD", async () => {
  const r = await call(adminFiles.onRequestGet, "/api/admin/files", { headers: { authorization: "Bearer x" } });
  assert.equal(r.status, 404);
});
