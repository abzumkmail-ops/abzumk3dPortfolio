// Minimal stand-in for `netlify dev`, used by the UI smoke test only.
// Serves public/ and routes /api/* to the functions with an in-memory store.
//   NODE_ENV=test DEV_MOCK_ROBLOX=true node tests/serve.mjs
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "../../public");
const PORT = Number(process.env.PORT || 8899);
process.env.SITE_URL ||= `http://localhost:${PORT}`;
process.env.SESSION_SECRET ||= "dev-secret-dev-secret-dev-secret-123456";
process.env.TOKEN_ENC_KEY ||= "b".repeat(64);
process.env.ROBLOX_CLIENT_ID ||= "dev";
process.env.ROBLOX_CLIENT_SECRET ||= "dev";
process.env.ROBLOX_REDIRECT_URI ||= `http://localhost:${PORT}/api/auth/callback`;

const fns = {};
for (const name of ["auth-login", "auth-callback", "auth-logout", "me", "refresh", "download", "prices", "dev"]) {
  const mod = await import(`../netlify/functions/${name}.mjs`);
  fns[mod.config.path] = mod.default;
}
const route = (p) => fns[p] || (p.startsWith("/api/dev/") ? fns["/api/dev/*"] : null);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4" };

createServer(async (req, res) => {
  const url = new URL(req.url, process.env.SITE_URL);
  const fn = route(url.pathname);
  if (fn) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), { ip: "127.0.0.1" });
    const headers = {};
    r.headers.forEach((v, k) => { if (k !== "set-cookie") headers[k] = v; });
    const cookies = r.headers.getSetCookie();
    if (cookies.length) headers["set-cookie"] = cookies;
    res.writeHead(r.status, headers);
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, p);
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
}).listen(PORT, () => console.log(`serving on ${process.env.SITE_URL}`));
