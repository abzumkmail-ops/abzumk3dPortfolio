// GET /api/auth/callback?code=...&state=...
// Validates state + PKCE cookie, exchanges the code, loads the user, runs the
// first ownership check, creates the session and returns the user to their page.
import { handler, redirect, parseCookies, clearCookie, withFlag } from "../../../lib/http.mjs";
import { verify, safeEqual } from "../../../lib/crypto.mjs";
import { exchangeCode, getUserInfo, checkIdToken, INVENTORY_SCOPE } from "../../../lib/roblox.mjs";
import { createSession, getSession, destroySession } from "../../../lib/session.mjs";
import { ensureOwnership } from "../../../lib/ownership.mjs";
import { mockMode } from "../../../lib/env.mjs";

const OAUTH_COOKIE = "rvx_oauth";

function log(event, extra = {}) {
  console.log(JSON.stringify({ level: "info", event, ...extra }));
}

export const onRequestGet = handler(async (req) => {
  if (mockMode()) return redirect("/api/dev/login");
  const url = new URL(req.url);
  const clear = clearCookie(OAUTH_COOKIE, "/api/auth");
  const flow = await verify(parseCookies(req)[OAUTH_COOKIE], "oauth");
  const ret = flow?.ret || "/";

  // User pressed cancel on the Roblox consent screen, or Roblox returned an error.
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

  // Replace any previous session in this browser.
  const old = await getSession(req);
  if (old) await destroySession(old);

  const { record, setCookie } = await createSession({
    user,
    scope: tokens.scope,
    tokens: { accessToken: tokens.accessToken, accessExp: tokens.accessExp, refreshToken: tokens.refreshToken },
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

