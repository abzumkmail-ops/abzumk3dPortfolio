// GET /api/auth/login?return=/packs/car-pack/[&reauth=1]
// Starts the Roblox OAuth 2.0 authorization code flow with PKCE (S256), state and nonce.
import { handler, redirect, cookie, safeReturnPath } from "../lib/http.mjs";
import { sign, randomToken, sha256b64url } from "../lib/crypto.mjs";
import { buildAuthorizeUrl } from "../lib/roblox.mjs";
import { mockMode } from "../lib/env.mjs";

const OAUTH_COOKIE = "rvx_oauth";

export default handler(async (req) => {
  const url = new URL(req.url);
  const ret = safeReturnPath(url.searchParams.get("return") || "/");

  if (mockMode()) return redirect(`/api/dev/login?return=${encodeURIComponent(ret)}`);

  const state = randomToken(24);
  const nonce = randomToken(24);
  const verifier = randomToken(48); // 64 chars, within PKCE's 43..128
  const challenge = sha256b64url(verifier);

  const flow = sign({ state, nonce, verifier, ret, exp: Date.now() + 10 * 60 * 1000 }, "oauth");
  const location = buildAuthorizeUrl({
    state,
    nonce,
    codeChallenge: challenge,
    // When re-asking for inventory access, make Roblox show the consent screen again.
    prompt: url.searchParams.get("reauth") === "1" ? "consent" : undefined,
  });
  return redirect(location, [cookie(OAUTH_COOKIE, flow, { maxAge: 600, path: "/api/auth" })]);
});

export const config = { path: "/api/auth/login" };
