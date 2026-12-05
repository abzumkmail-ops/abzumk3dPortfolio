# Handoff: publish the rovoxel store

You are receiving the complete rovoxel store: a static site plus Netlify Functions. Your job is to put it live at https://rovoxel.netlify.app. Read `README.md` (how it works) and `SETUP.md` (every step, with commands) first.

## What is in this zip

- `public/`: the site that gets published. The HTML is generated from `config/packs.json` by `node scripts/build-pages.mjs`.
- `netlify/functions/`, `netlify/lib/`: the API (sign in with Roblox, ownership checks, downloads, notifications).
- `config/packs.json`: all pack data and gamepass ids. This is the only place to change packs or prices.
- `netlify.toml`, `package.json`, `package-lock.json`: deploy config. Netlify must use Node 22.
- `tests/`: run `npm install && npm test` (19 tests, all must pass).
- `private-packs/`: the pack files the owner has so far, already named by slug. **PRIVATE. Never commit these to git and never put them in `public/`.** Upload them to the private R2 bucket only (SETUP.md step 2). `.gitignore` already excludes them.

## Steps

1. `npm install`, then `npm test` must pass.
2. The human owner must do these themselves, so ask them for the results:
   - Create the Roblox OAuth 2.0 app (SETUP.md step 1) and give you the Client ID and Secret.
   - Create the Cloudflare R2 bucket `rovoxel-packs` and an R2 API token (SETUP.md step 2), and give you the endpoint, access key id and secret.
   - Create a Resend account (resend.com) with the notification email below, and give you the API key.
3. Upload `private-packs/*` to the bucket:
   `node --env-file=.env scripts/upload-packs.mjs private-packs`
4. Set the Netlify environment variables (SETUP.md step 3). Production values:
   - `SITE_URL=https://rovoxel.netlify.app`
   - `ROBLOX_REDIRECT_URI=https://rovoxel.netlify.app/api/auth/callback`
   - `SESSION_SECRET`: from `openssl rand -base64 48`
   - `TOKEN_ENC_KEY`: from `openssl rand -hex 32`
   - `FREE_PACK_REQUIRES_LOGIN=true`
   - `NOTIFY_EMAIL_TO=bensandammeer1@gmail.com`
   - Plus the `ROBLOX_*`, `STORAGE_*` and `RESEND_API_KEY` values from step 2.
   - **Never set `DEV_MOCK_ROBLOX` on Netlify.**
5. Deploy to the existing Netlify site `rovoxel` (publish dir `public`, build command `node scripts/build-pages.mjs`). For example: `netlify deploy --build --prod`.
6. Go through the test checklist in SETUP.md step 4 with the owner.

## Rules

- Keep the secrets out of git and out of chat logs.
- Do not change the pack prices or gamepass ids in `config/packs.json` unless the owner asks.
- Prices on the site are shown before Roblox tax, with a small "+ tax" note. That is intentional.
- Brand rules are in the owner's brief: write "rovoxel" in lowercase in text; never write "voxel" on its own, "Pet Pack", file formats, or real scooter brands. Some existing images still break these rules, and the owner knows.
- The other packs (car, e-scooter, SCP, Fish Plus) get uploaded later, the same way.
