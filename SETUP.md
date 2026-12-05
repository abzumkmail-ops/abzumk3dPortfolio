# Setup: the steps only you can do

Work through these in order. They take about 30 minutes, plus Roblox's review time.

## 1. Create the Roblox OAuth 2.0 app

You can only create apps for an account or group you own.

1. Go to Creator Hub: https://create.roblox.com/dashboard/credentials?activeTab=OAuthTab (Creations > Open Cloud > **OAuth 2.0 Apps**).
2. Click **Create App**, name it `rovoxel`, accept the terms, click **Create**.
3. **Copy the Client ID and the Secret right away.** The secret is shown only once. If you lose it you can only generate a new one.
4. Click **Continue to Edit** and fill in:
   - **Description**: "Sign in to the rovoxel model shop. We check which rovoxel gamepasses you own so you can download the packs you bought."
   - **Thumbnail**: `public/img/icon.png` (at least 150 x 150).
   - **Entry Link**: `https://rovoxel.netlify.app`
   - **Privacy Terms URL**: `https://rovoxel.netlify.app/privacy/`
   - **Terms of Service URL**: `https://rovoxel.netlify.app/terms/`
   - **Redirect URLs** (up to 10): `https://rovoxel.netlify.app/api/auth/callback` and `http://localhost:8888/api/auth/callback`
   - **App Category**, then **Permission Scopes**: `openid`, `profile`, `user.inventory-item:read`. All scopes must belong to one category. Pick the category whose list includes `user.inventory-item:read`. Account Linking Tools is the most likely fit, but check this in the dashboard.
5. Save.

### Private mode and review (needed for a public launch)

A new app is in **private mode: only 10 unique users can authorize it.** That is enough to test. To open it to everyone:

1. Deploy the site first (steps 2 to 4) so the full flow works.
2. Record a **demo video, 1 minute or less**, on a public link (an unlisted YouTube video works). It must:
   - start signed out on the site,
   - show the click on **Sign in with Roblox**, the Roblox consent screen and the redirect back,
   - show what the user then sees (their name in the nav, Owned / Buy buttons, a download),
   - use the same app name, description and URLs you entered above.
3. On the OAuth 2.0 Apps page click **Edit and Publish** > **Review and Publish** > **Submit for Review**.
4. **Justification** you can paste:
   > rovoxel is a shop for Roblox model packs. Each pack is sold as a gamepass in our experience (universe 9963325769). Users sign in with Roblox so we can unlock the downloads they paid for. `openid` and `profile` identify the user and show their name and avatar on our site. `user.inventory-item:read` is used only to call List Inventory Items filtered to our own gamepass ids (`filter=gamePassIds=...`), so private inventories also work. We do not read anything else and do not write to the account.

During review you can't edit the app. You get an email when it's approved or rejected. Once public, it can't go back to private mode, and any later scope change needs another review. Tip: clone the public app and keep the clone private for testing.

## 2. Create the private bucket and upload the packs

Cloudflare R2 has no egress fees, is S3 compatible, and presigned URLs send files straight to the buyer. That avoids the response-size limit of Netlify Functions.

1. Cloudflare dashboard > **R2** > **Create bucket**, name `rovoxel-packs`. Leave public access **off**.
2. R2 > **Manage API tokens** > **Create API token**, permission **Object Read & Write**, limited to `rovoxel-packs`. Copy the **Access Key ID**, the **Secret Access Key** and the endpoint `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.
3. Put the files in a folder outside the repo, named by slug: `stud-animals-pack`, `car-pack`, `e-scooter-pack`, `scp-pack`, `dino-pack`, `biome-models`, `fish-plus`, `fish-pack`, each with its extension (for example `dino-pack.rbxm`).

Upload them all with the project's script (uses the `STORAGE_*` values from `.env`):

```bash
node --env-file=.env scripts/upload-packs.mjs ~/rovoxel-files
```

Or upload one file with Wrangler:

```bash
npx wrangler r2 object put rovoxel-packs/dino-pack --file=./dino-pack.rbxm --remote
```

Or with the AWS CLI:

```bash
aws s3 cp ./dino-pack.rbxm s3://rovoxel-packs/dino-pack --endpoint-url https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

The object key is the slug without an extension. The name buyers see when they download is `file.downloadName` in `config/packs.json`. If a pack is not saved as `.rbxm` (for example the Car Pack), change its `downloadName` there.

## 3. Set the environment variables in Netlify

Generate the two secrets:

```bash
openssl rand -base64 48
```

```bash
openssl rand -hex 32
```

Use the first for `SESSION_SECRET` and the second for `TOKEN_ENC_KEY`.

**Sale notifications by email:** create a free account at https://resend.com using the email address that should receive the sale emails, then go to **API Keys** > **Create**. While the sender stays `onboarding@resend.dev`, Resend only delivers to that account's own email address.

Set the variables in Netlify under **Site configuration > Environment variables**, or with the CLI from the project folder:

```bash
netlify env:set ROBLOX_CLIENT_ID "<client id>"
```

```bash
netlify env:set ROBLOX_CLIENT_SECRET "<secret>"
```

```bash
netlify env:set ROBLOX_REDIRECT_URI "https://rovoxel.netlify.app/api/auth/callback"
```

```bash
netlify env:set SITE_URL "https://rovoxel.netlify.app"
```

```bash
netlify env:set SESSION_SECRET "<output of openssl rand -base64 48>"
```

```bash
netlify env:set TOKEN_ENC_KEY "<output of openssl rand -hex 32>"
```

```bash
netlify env:set STORAGE_ENDPOINT "https://<ACCOUNT_ID>.r2.cloudflarestorage.com"
```

```bash
netlify env:set STORAGE_BUCKET "rovoxel-packs"
```

```bash
netlify env:set STORAGE_ACCESS_KEY_ID "<access key id>"
```

```bash
netlify env:set STORAGE_SECRET_ACCESS_KEY "<secret access key>"
```

```bash
netlify env:set FREE_PACK_REQUIRES_LOGIN "true"
```

```bash
netlify env:set RESEND_API_KEY "<resend api key>"
```

```bash
netlify env:set NOTIFY_EMAIL_TO "<your email>"
```

Optional: `DISCORD_WEBHOOK_URL` (sale messages in a private Discord channel) and `ROBLOX_API_KEY` (live prices: an Open Cloud API key with **game-pass:read** for universe 9963325769). **Never** set `DEV_MOCK_ROBLOX` on Netlify. If you do, the API refuses to run.

## 4. Deploy and test

If the Netlify site is linked to this GitHub repo, set **Base directory** to empty, **Publish directory** to `public` and **Build command** to `node scripts/build-pages.mjs` (netlify.toml already sets these). Then push to the production branch. Or deploy from your computer:

```bash
netlify deploy --build --prod
```

Test checklist (as one of the 10 users while the app is private):

- [ ] Signed out: pack pages show **SIGN IN WITH ROBLOX TO BUY / DOWNLOAD**. The explainer opens, and Roblox asks for name/avatar plus inventory.
- [ ] After sign-in the nav shows your avatar and name. The dropdown has My packs and Sign out.
- [ ] A pack you don't own shows **BUY ON ROBLOX (price R$)**. `/library/` lists it as NOT OWNED.
- [ ] Free Fish Pack: **DOWNLOAD** works right after sign-in.
- [ ] Cheap real test: buy the Fish Plus gamepass (cheapest pack), or temporarily lower one gamepass price on Roblox and in `config/packs.json`. Click Buy, pay in the Roblox tab, switch back. Within about 5 seconds the button turns green with an OWNED badge, without signing in again.
- [ ] You get the sale email (and the Discord message if set up).
- [ ] **DOWNLOAD** starts the file. The link expires after 60 seconds.
- [ ] With the bundle pass, all 7 paid packs unlock (or test it with a friend who owns the bundle).
- [ ] Sign out: buttons go back to Sign in, and `/api/download?pack=car-pack` returns 401.
- [ ] Signed in without owning the Car Pack, open `https://rovoxel.netlify.app/api/download?pack=car-pack`. You get **403** `{"error":"not_owned"}`.
- [ ] On Roblox, go to Settings > Security > Authorized Apps and remove rovoxel. Then press refresh purchases on `/library/`. You are asked to sign in again, and no file is given.

## 5. Changing prices or adding packs later

- **Price change**: change the gamepass price on Roblox, then update `price` (shown on the site, before tax) and `buyerPrice` (the gamepass price) in `config/packs.json`, then push. With `ROBLOX_API_KEY` set the site shows the live Roblox price within 10 minutes anyway.
- **New pack**: create the gamepass on Roblox, add an entry to `config/packs.json` (copy an existing one: new `slug`, `gamepassId`, `price`, text, `video`/`poster` in `public/videos` and `public/img`, `file.key`), upload the file to the bucket under that key, then push. The page `/packs/<slug>/`, the cards and the server checks all follow automatically. If the bundle should include it, it already does: the bundle unlocks every entry with `"kind": "pack"`. Update the bundle text and the "7" where it appears.
