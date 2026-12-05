# rovoxel shop

Static site + Netlify Functions. Visitors sign in with Roblox, buy a pack's gamepass on Roblox, come back and download. Ownership is always checked on the server.

## Architecture

```
 browser (plain HTML/CSS + assets/app.js)
   │  GET /api/me, POST /api/refresh, GET /api/download ...
   ▼
 Netlify Functions (netlify/functions/*.mjs, Node 22, ES modules)
   ├── lib/roblox.mjs ──► apis.roblox.com  OAuth 2.0 (PKCE) + userinfo
   │                     └► /cloud/v2/users/{id}/inventory-items?filter=gamePassIds=...
   ├── lib/session.mjs ─► Netlify Blobs "rvx-sessions" (tokens AES-256-GCM encrypted)
   ├── lib/storage.mjs ─► Cloudflare R2 (private) ─► 60 s presigned download URL
   └── lib/notify.mjs ──► Resend email / Discord webhook on new purchases

 config/packs.json  ──(scripts/build-pages.mjs)──►  public/**/*.html
                                                 └► netlify/lib/packs.generated.mjs
```

## Buy flow

```
visitor ── "Sign in with Roblox" ── explainer ── /api/auth/login ── Roblox consent
   ◄── /api/auth/callback (state + PKCE checked, code exchanged, first ownership check)
pack page: not owned ── "BUY ON ROBLOX (x R$)" opens the gamepass in a new tab
   └─ page shows "Waiting for your purchase", POST /api/refresh every 5 s while visible
      and on tab focus, for up to 10 min (server refreshes the Roblox token itself)
owned ── green DOWNLOAD ── /api/download re-checks ownership (≤ 60 s cache)
      ── 302 / {url} to a 60 s presigned R2 link (attachment)
```

Rules: a paid pack is owned when the user owns its gamepass **or** the bundle gamepass. The Fish Pack is free (sign-in required unless `FREE_PACK_REQUIRES_LOGIN=false`).

## API

| Route | What it does |
|---|---|
| `GET /api/auth/login?return=/path` | Starts OAuth (PKCE S256, state, nonce). `&reauth=1` forces the consent screen. |
| `GET /api/auth/callback` | Validates state, exchanges code, checks the ID token (iss, aud, exp, nonce), loads userinfo, first ownership check, creates the session. |
| `POST /api/auth/logout` | Revokes the refresh token, deletes the session. Needs header `X-Rovoxel: 1`. |
| `GET /api/me` | `{signedIn, user, owned, checkedAt, status, settings, error}` |
| `POST /api/refresh` | Checks ownership now. 1 request / 3 s / user. Needs `X-Rovoxel: 1`. |
| `GET /api/download?pack=slug[&mode=json]` | Verifies ownership, logs, 10 downloads / hour / user, redirects to the presigned URL. |
| `GET /api/prices` | Live gamepass prices (needs `ROBLOX_API_KEY`), cached 10 min, falls back to config. |
| `/api/dev/*` | Mock sign-in and ownership toggles. Only with `DEV_MOCK_ROBLOX=true` on localhost. |

## Editing content

Everything about packs (names, prices, gamepass ids, text, bullets, videos, file keys) is in `config/packs.json`. After editing it run:

```bash
npm run build
```

Netlify also runs this on every deploy, so the pages and the server can never disagree. Do not edit the generated HTML in `public/` by hand: change `config/packs.json` or `scripts/build-pages.mjs` (layout, home, how-to-buy, terms and privacy copy). `public/assets/style.css` and `public/assets/app.js` are normal files you can edit directly.

## Local development

```bash
npm install
```

```bash
npm install -g netlify-cli
```

```bash
cp .env.example .env
```

Fill in `.env` (`SITE_URL=http://localhost:8888`, the localhost redirect URI, secrets), then:

```bash
netlify dev
```

**Mock mode** (no Roblox, no bucket needed): set `DEV_MOCK_ROBLOX=true` in `.env`. "Sign in with Roblox" then shows a fake login form, and `/library/` shows buttons to toggle gamepass ownership. Downloads return a small placeholder file if no bucket is configured. Mock mode refuses to run unless `SITE_URL` is localhost.

## Tests

```bash
npm test
```

Runs the real functions against a fake Roblox (state mismatch, PKCE, token rotation, 403 / 429 / outage handling, bundle rule, CSRF, rate limits, sign-out, mock-mode guard, notifications).

## Logs

- Functions log one JSON line per event (`login_ok`, `download`, `ownership_detected`, ...). Netlify: Logs > Functions.
- Downloads are also stored in the Blobs store `rvx-downloads`, purchases in `rvx-purchases`:

```bash
netlify blobs:list rvx-downloads
```
