# rovoxel shop

Static site + Cloudflare Pages Functions. Visitors sign in with Roblox, buy a pack's gamepass on Roblox, come back and download. Ownership is always checked on the server.

## Architecture

```
 browser (plain HTML/CSS + public/assets/app.js)
   │  GET /api/me, POST /api/refresh, GET /api/download ...
   ▼
 Cloudflare Pages Functions (functions/api/**, shared code in lib/)
   ├── lib/roblox.mjs ──► apis.roblox.com  OAuth 2.0 (PKCE) + userinfo
   │                     └► /cloud/v2/users/{id}/inventory-items?filter=gamePassIds=...
   ├── lib/session.mjs ─► D1 database (binding DB), tokens AES-256-GCM encrypted
   ├── functions/api/download.js ─► KV namespace (binding FILES) or R2 (binding PACKS), streamed
   ├── functions/api/admin/files.js ◄─ owner upload page /admin/ (ADMIN_PASSWORD)
   └── lib/notify.mjs ──► optional Discord webhook / Resend email on new purchases

 config/packs.json ──(scripts/build-pages.mjs)──► public/**/*.html + lib/packs.generated.mjs
```

The D1 table is created automatically on first use. Files never leave the private bucket except through `/api/download` after the ownership check.

## Buy flow

```
visitor ── "Sign in with Roblox" ── explainer ── /api/auth/login ── Roblox consent
   ◄── /api/auth/callback (state + PKCE checked, code exchanged, first ownership check)
pack page: not owned ── "BUY ON ROBLOX (x R$ + tax)" opens the gamepass in a new tab
   └─ "Waiting for your purchase": POST /api/refresh every 5 s while the tab is visible
      and on focus, for up to 10 min (the server refreshes the Roblox token itself)
owned ── green DOWNLOAD ── /api/download?mode=json re-checks ownership (≤ 60 s cache)
      ── returns a 60 s signed link ── file streams from R2
```

A paid pack is owned when the user owns its gamepass **or** the bundle gamepass. The Fish Pack is free (sign-in required unless `FREE_PACK_REQUIRES_LOGIN=false`). Prices on the site are shown before Roblox tax (`price`); `buyerPrice` is the gamepass price.

## API

| Route | What it does |
|---|---|
| `GET /api/auth/login?return=/path` | Starts OAuth (PKCE S256, state, nonce). `&reauth=1` forces the consent screen. |
| `GET /api/auth/callback` | Validates state, exchanges the code, checks the ID token, loads userinfo, creates the session. |
| `POST /api/auth/logout` | Revokes the refresh token, deletes the session. Needs header `X-Rovoxel: 1`. |
| `GET /api/me` | `{signedIn, user, owned, checkedAt, status, settings, error}` |
| `POST /api/refresh` | Checks ownership now. 1 request / 3 s / user. Needs `X-Rovoxel: 1`. |
| `GET /api/download?pack=slug[&mode=json]` | Verifies ownership, logs, 10 downloads / hour / user, streams the file. |
| `GET /api/prices` | Live gamepass prices (needs `ROBLOX_API_KEY`), cached 10 min. |
| `GET/PUT /api/admin/files` | Owner upload page backend. Needs `Authorization: Bearer <ADMIN_PASSWORD>`; 10 wrong tries per hour lock the IP. |
| `/api/dev/*` | Mock sign-in and ownership toggles. Only with `DEV_MOCK_ROBLOX=true` on localhost. |

## Editing content

Everything about packs is in `config/packs.json`. Cloudflare runs `node scripts/build-pages.mjs` on every deploy, so pages and server always match. To preview locally:

```bash
npm run build
```

## Local development

```bash
cp .dev.vars.example .dev.vars
```

```bash
npm run build && npm run dev
```

Open http://localhost:8788. With `DEV_MOCK_ROBLOX=true`, "Sign in with Roblox" shows a fake login and `/library/` has buttons to toggle ownership. To test real downloads locally, put a file in the local bucket:

```bash
npx wrangler@4 r2 object put rovoxel-packs/fish-pack.rbxm --local --file=./fish-pack.rbxm
```

and start with `npx wrangler@4 pages dev public --d1 DB --r2 PACKS=rovoxel-packs --port 8788`. For KV instead: `npx wrangler@4 pages dev public --d1 DB --kv FILES --port 8788`, then upload on http://localhost:8788/admin/ (set `ADMIN_PASSWORD` in `.dev.vars`).

## Tests

```bash
npm test
```

Runs the real functions against a fake Roblox: state mismatch, PKCE, token rotation, 403 / 429 / outage handling, bundle rule, CSRF, rate limits, download tickets, sign-out, mock-mode guard.

## Logs

- Live logs: Cloudflare dashboard > your Pages project > the deployment > **Functions** > **Real-time logs**.
- Downloads and purchases are also saved in the D1 database (table `kv`, stores `downloads` and `purchases`). See them in Cloudflare > D1 > `rovoxel-db` > **Console**:

```sql
SELECT key, value FROM kv WHERE store = 'downloads' ORDER BY updated_at DESC LIMIT 50;
```
