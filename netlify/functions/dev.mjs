// Local test helpers, only active when DEV_MOCK_ROBLOX=true on a localhost SITE_URL
// (see lib/env.mjs mockMode()). Everywhere else these routes return 404.
//   GET/POST /api/dev/login   fake "Sign in with Roblox"
//   POST     /api/dev/toggle  { slug } flip ownership of that pack's gamepass
//   GET      /api/dev/file    placeholder download when no bucket is configured
import { handler, json, redirect, safeReturnPath, checkCsrf } from "../lib/http.mjs";
import { mockMode } from "../lib/env.mjs";
import { createSession, getSession, saveSession, publicView } from "../lib/session.mjs";
import { getPack } from "../lib/config.mjs";
import { ensureOwnership } from "../lib/ownership.mjs";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default handler(async (req) => {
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
    const id = String(1000000 + [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000000, 7));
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
    return new Response(`Mock download for ${pack ? pack.slug : "unknown"}\n`, {
      headers: { "Content-Type": "text/plain", "Content-Disposition": `attachment; filename="mock-${pack ? pack.slug : "file"}.txt"`, "Cache-Control": "no-store" },
    });
  }

  return json({ error: "not_found" }, 404);
});

export const config = { path: "/api/dev/*" };
