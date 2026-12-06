# Setup on Cloudflare (free)

Everything runs on Cloudflare's free plan: **Pages** (site + server code), **D1** (database for sign-ins) and **R2** (private pack files). No email setup is needed.

The site will live at `https://rovoxel.pages.dev`. If that name is taken, Cloudflare gives you a different one. Then use your own address everywhere below instead of `rovoxel.pages.dev`.

## 1. Cloudflare account
Sign up at https://dash.cloudflare.com/sign-up (free) and log in.

## 2. R2 bucket for the pack files
1. Left menu: **R2 Object Storage**. If asked, activate R2. The free plan includes 10 GB; Cloudflare may ask for a card, but you aren't charged inside the free limits.
2. **Create bucket**, name `rovoxel-packs`, location Automatic, **Create bucket**. Leave public access **off**.
3. Open the bucket, click **Upload**, and add the pack files **with exactly these names**:
   - `fish-pack.rbxm`
   - `stud-animals-pack.rbxm`
   - `biome-models.rbxm`
   - `dino-pack.rbxm`
   - later: `car-pack.rbxm`, `e-scooter-pack.rbxm`, `scp-pack.rbxm`, `fish-plus.rbxm`

## 3. D1 database for sign-ins
1. Left menu: **Storage & Databases** > **D1 SQL Database** > **Create**.
2. Name `rovoxel-db`, then **Create**. You don't need to add tables; the site creates them itself.

## 4. Create the Pages project from GitHub
1. Left menu: **Workers & Pages** > **Create**. Choose the **Pages** tab. If you only see Workers, look for "Looking to deploy Pages? Get started".
2. **Connect to Git** (Import an existing Git repository) > GitHub > allow access to `abzumkmail-ops/abzumk3dPortfolio` > select it.
3. Settings:
   - **Project name**: `rovoxel`
   - **Production branch**: `claude/trusting-pasteur-e7n4v5`
   - **Framework preset**: None
   - **Build command**: `node scripts/build-pages.mjs`
   - **Build output directory**: `public`
4. **Save and Deploy.** The first deploy works, but sign-in only works after steps 5 and 6.

## 5. Bindings (connect the database and the bucket)
Pages project > **Settings** > **Bindings** > **Add**:
- **D1 database**: Variable name `DB`, database `rovoxel-db`, **Save**.
- **R2 bucket**: Variable name `PACKS`, bucket `rovoxel-packs`, **Save**.

## 6. Variables and secrets
Pages project > **Settings** > **Variables and Secrets** > **Add**. Choose **Secret** for the three secret ones.

| Name | Type | Value |
|---|---|---|
| `ROBLOX_CLIENT_ID` | Text | your Roblox app's Client ID |
| `ROBLOX_CLIENT_SECRET` | **Secret** | your Roblox app's Secret (`RBX-...`) |
| `ROBLOX_REDIRECT_URI` | Text | `https://rovoxel.pages.dev/api/auth/callback` |
| `SITE_URL` | Text | `https://rovoxel.pages.dev` |
| `SESSION_SECRET` | **Secret** | 48+ random characters (`openssl rand -base64 48`) |
| `TOKEN_ENC_KEY` | **Secret** | 64 hex characters (`openssl rand -hex 32`) |
| `FREE_PACK_REQUIRES_LOGIN` | Text | `true` |

Never add `DEV_MOCK_ROBLOX`. Optional: `DISCORD_WEBHOOK_URL` (a Discord channel webhook) gets a message for every new sale.

## 7. Update the Roblox OAuth app
https://create.roblox.com/dashboard/credentials?activeTab=OAuthTab (your personal account) > **Edit** on `rovoxel`:
- **Redirect URL**: add `https://rovoxel.pages.dev/api/auth/callback`
- **Entry Link**: `https://rovoxel.pages.dev`
- **Privacy Terms URL**: `https://rovoxel.pages.dev/privacy/`
- **Terms of Service URL**: `https://rovoxel.pages.dev/terms/`
- **Save**

## 8. Redeploy
Bindings and variables only apply to new deployments. Pages project > **Deployments** > the latest one > **⋯** > **Retry deployment**. Wait until it shows **Success**.

## 9. Test
- [ ] https://rovoxel.pages.dev shows **SIGN IN WITH ROBLOX** at the top right and prices like "12,999 R$ + tax".
- [ ] Sign in works, and your name and avatar appear.
- [ ] The free Fish Pack downloads.
- [ ] A pack you don't own shows **BUY ON ROBLOX**. Opening `https://rovoxel.pages.dev/api/download?pack=car-pack` gives an error, not a file.
- [ ] After buying a gamepass and coming back, the button turns into **DOWNLOAD** within a few seconds.
- [ ] Sign out works.

## Later: prices and new packs
Edit `config/packs.json` (`price` = shown on the site before tax, `buyerPrice` = the gamepass price), upload a new pack file to the bucket as `<slug>.rbxm`, and push to GitHub. Cloudflare rebuilds and publishes automatically.
