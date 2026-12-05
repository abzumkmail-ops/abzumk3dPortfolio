#!/usr/bin/env node
// Generates every HTML page in public/ from config/packs.json, plus
// netlify/lib/packs.generated.mjs (the same data for the server functions).
//
//   node scripts/build-pages.mjs
//
// Netlify runs this as the build command, so pages and functions can never
// disagree about ids or prices. Edit config/packs.json, not the generated pages.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public");
const config = JSON.parse(readFileSync(join(ROOT, "config/packs.json"), "utf8"));
const { site, packs } = config;

/* ---------- validation: fail the deploy instead of shipping a broken shop ---------- */
const slugs = new Set();
for (const p of packs) {
  if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad slug: ${p.slug}`);
  if (slugs.has(p.slug)) throw new Error(`Duplicate slug: ${p.slug}`);
  slugs.add(p.slug);
  if (!["pack", "free", "bundle"].includes(p.kind)) throw new Error(`Bad kind for ${p.slug}`);
  if (p.kind !== "free" && !/^\d+$/.test(String(p.gamepassId || ""))) throw new Error(`Missing gamepassId for ${p.slug}`);
  if (p.kind !== "bundle" && !p.file?.key) throw new Error(`Missing file.key for ${p.slug}`);
  for (const r of p.related || []) if (!packs.some((x) => x.slug === r)) throw new Error(`Unknown related pack ${r} in ${p.slug}`);
  const all = JSON.stringify(p).toLowerCase();
  if (/\bvoxel\b/.test(all.replace(/rovoxel/g, ""))) throw new Error(`Brand rule: the word "voxel" on its own in ${p.slug}`);
  if (/pet pack/.test(all)) throw new Error(`Brand rule: "Pet Pack" in ${p.slug}`);
}
const BUNDLE = packs.find((p) => p.kind === "bundle");
const PAID = packs.filter((p) => p.kind === "pack");
const sumPaid = PAID.reduce((a, p) => a + p.price, 0);
const savePct = BUNDLE ? Math.round(((sumPaid - BUNDLE.price) / sumPaid) * 100) : 0;
const bySlug = (s) => packs.find((p) => p.slug === s);

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" })[c]);
const fmt = (n) => `${Number(n).toLocaleString("en-US")} R$`;
const priceText = (p) => (p.kind === "free" ? "FREE" : fmt(p.price));
// Prices are shown before Roblox's cut ("+ tax"); the gamepass itself shows buyerPrice.
const tax = (p) => (p.kind === "free" ? "" : `<span class="tax" title="${esc(site.priceNoteHelp)}">${esc(site.priceNote)}</span>`);
const DISCORD = esc(site.discord);
const ext = (href, text, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;

const clientData = JSON.stringify({
  site: { gamepassUrl: site.gamepassUrl },
  priceNote: site.priceNote,
  packs: packs.map(({ slug, name, kind, gamepassId, price, buyerPrice }) => ({ slug, name, kind, gamepassId, price, buyerPrice })),
}).replace(/</g, "\\u003c");

function head(r, title, description) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="icon" href="${r}img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/style.css"><script src="${r}assets/app.js" defer></script></head><body>`;
}

function nav(r, on) {
  const l = (href, text, key) => `<a href="${r}${href}"${on === key ? " class=on" : ""}>${text}</a>`;
  return `<div class="wrap"><nav><a class="logo" href="${r || "./"}"><img src="${r}img/icon.png" alt="">${esc(site.logo)}</a>
<div class="links">${l("packs/", "Packs", "packs")}${l("library/", "My packs", "library")}${l("how-to-buy/", "How to buy", "how")}${ext(site.discord, "Reviews")}${l("terms/", "Terms", "terms")}${ext(site.discord, "JOIN DISCORD", "btn sm y")}<span class="auth-slot" data-auth><span class="btn sm skel" aria-hidden="true">LOADING</span></span></div></nav></div>`;
}

function footer(r) {
  return `<footer><div class="wrap in"><span>Made by abzumk. Not affiliated with Roblox.</span>
<div class="fl"><a href="${r}packs/">Packs</a><a href="${r}library/">My packs</a><a href="${r}how-to-buy/">How to buy</a>${ext(site.discord, "Reviews")}<a href="${r}terms/">Terms</a><a href="${r}privacy/">Privacy</a>${ext(site.x, "X")}${ext(site.discord, "Discord")}</div></div></footer>
<script type="application/json" id="rvx-data">${clientData}</script></body></html>
`;
}

const skel = (sm = true) => `<span class="btn${sm ? " sm" : ""} skel" aria-hidden="true">LOADING</span>`;
const buySlot = (p, variant) => `<div class="buy" data-pack="${esc(p.slug)}" data-variant="${variant}">${skel(variant !== "page")}</div>`;

function media(r, p) {
  if (p.kind === "bundle") return collage(r);
  return `<video src="${r}${esc(p.video)}" poster="${r}${esc(p.poster)}" autoplay muted loop playsinline></video>`;
}

function collage(r) {
  return `<div class="bm" aria-hidden="true">${PAID.map((p) => `<img src="${r}${esc(p.poster)}" alt="" loading="lazy">`).join("")}<img src="${r}img/icon.png" alt="" loading="lazy" style="object-fit:contain;background:#14123a"></div>`;
}

function card(r, p, variant = "card") {
  const badge = p.kind === "free" ? `<div class="badge free">FREE</div>` : p.isNew ? `<div class="badge new">NEW</div>` : "";
  const state = variant === "library" ? `<span class="state" data-owned-state="${esc(p.slug)}"></span>` : "";
  const href = `${r}packs/${esc(p.slug)}/`;
  const mediaInner = media(r, p);
  return `<div class="card" style="box-shadow:8px 8px 0 ${esc(p.color)}" data-cat="${esc(p.category)}"><a class="media" href="${href}">${mediaInner}${badge}<div class="badge owned" data-owned-badge="${esc(p.slug)}" hidden>OWNED</div></a>
<div class="cbody" data-buybox><h3><a href="${href}">${esc(p.name)}</a></h3><p>${esc(p.cardText)}</p>${state}
<div class="cfoot"><div class="price"><span data-price="${esc(p.slug)}">${priceText(p)}</span>${tax(p)}<small>${esc(p.countLabel)}</small></div>${buySlot(p, "card")}</div><div data-panel hidden></div></div></div>`;
}

function bundleBlock(r) {
  if (!BUNDLE) return "";
  return `<div class="bundle">${collage(r)}<div class="bb" data-buybox><div class="save">SAVE ${savePct}%</div><h3><a href="${r}packs/bundle/">${esc(BUNDLE.name)}</a></h3>
<p>${esc(BUNDLE.cardText)}</p>
<div class="cfoot"><div class="price"><span data-price="bundle">${fmt(BUNDLE.price)}</span>${tax(BUNDLE)}<span class="was">${fmt(sumPaid)}</span><small>instead of ${fmt(sumPaid)} for all 7 bought one by one</small></div>${buySlot(BUNDLE, "card")}</div><div data-panel hidden></div>
<a class="note" href="${r}packs/bundle/" style="text-decoration:underline">See what's inside the bundle</a></div></div>`;
}

function write(rel, html) {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

/* ---------- home ---------- */
const newPacks = packs.filter((p) => p.isNew);
const reviews = [
  ["The models look really polished and well made.", "m4 · Fish Pack"],
  ["I bought the Animals Pack. Fast delivery and a good person.", "Mo1 · Animals Pack"],
  ["Got it in a giveaway, but after inspecting it I feel it is truly worth the price. The quality is excellent, even worth paying for.", "Richard · Animals Pack"],
  ["Well made and unique models.", "m4 · Animal Pack"],
  ["Nice dino pack, very high quality models and good effort was put into it.", "Mo1 · Dino Pack"],
  ["Very high quality car and fish pack, 100% recommend.", "Drone_ · Car + Fish Pack"],
  ["Completely worth it. In fact it's worth buying with Robux too, I was just lucky.", "Togore · Stud Animals Pack"],
  ["Amazing service and very good products as well. Overall a good experience.", "ixacy · Pack shop"],
  ["Looks clean and very good.", "Damp · Car Pack"],
  ["Clean models, high quality, very good.", "Bazilboss · Pack shop"],
];
const steps3 = `<div class="steps"><div class="step"><b style="color:var(--pink)">01</b><h3>Sign in with Roblox</h3><p>One click with your Roblox account. We only check which rovoxel packs you own, we never see your password.</p></div>
<div class="step"><b style="color:var(--yellow)">02</b><h3>Buy on Roblox</h3><p>Every pack is a gamepass. Pay with Robux on the Roblox page, like any other gamepass.</p></div>
<div class="step"><b style="color:var(--green)">03</b><h3>Download</h3><p>Come back to the site. We spot your purchase in seconds and your download unlocks right away.</p></div></div>`;

write(
  "index.html",
  head("", "ROVOXEL | Stud-style model packs for Roblox", "Stud-style model packs for Roblox devs. Animals, dinos, cars, SCPs and more. Buy with Robux, download instantly.") +
    nav("", "home") +
    `<div class="wrap"><div class="hero"><div class="txt"><div class="tag">NEW: BUY WITH ROBUX, DOWNLOAD INSTANTLY</div>
<h1 class="px">MODELS THAT<br><b>SNAP INTO</b><br>YOUR GAME.</h1>
<p>Stud-style model packs for Roblox devs. Animals, dinos, cars, SCPs and more, made to drop straight into your project.</p>
<div class="row"><a class="btn" href="packs/">BROWSE PACKS</a><a class="btn g" href="packs/fish-pack/">GET THE FREE FISH PACK</a></div>
<div class="stats"><div><b>${packs.filter((p) => p.kind !== "bundle").length}</b><span>packs, more on the way</span></div><div><b>300+</b><span>models ready to use</span></div><div><b>FREE</b><span>Fish Pack, 20 fish</span></div></div></div>
<div class="shots"><img src="img/pets.jpg" alt="Stud Animals Pack" style="top:0;right:0;width:68%;box-shadow:8px 8px 0 var(--cyan);transform:rotate(3deg)">
<img src="img/dino.jpg" alt="Dino Pack" style="top:150px;left:0;width:64%;box-shadow:8px 8px 0 var(--pink);transform:rotate(-4deg)">
<img src="img/fishplus.jpg" alt="Fish Plus" style="bottom:0;right:6%;width:56%;box-shadow:8px 8px 0 var(--yellow);transform:rotate(1.5deg)"></div></div></div>
<div class="ticker"><span>STUD STYLE</span><span>SPLIT INTO PARTS</span><span>EASY TO RECOLOR</span><span>USE IN PAID GAMES</span></div>
<div class="wrap"><section class="blk"><div class="eyebrow">NEW DROPS</div><h2 class="sec">FRESH PACKS</h2><p class="lead">The latest packs in the shop.</p>
<div class="grid">${newPacks.map((p) => card("", p)).join("")}</div></section>
<section class="blk"><div class="eyebrow" style="color:var(--yellow)">BEST DEAL</div><h2 class="sec">EVERY PACK, ONE GAMEPASS</h2><p class="lead">The bundle unlocks all 7 paid packs at once and costs less than half of buying them one by one.</p>${bundleBlock("")}
<div class="row" style="margin-top:40px;justify-content:center"><a class="btn o" href="packs/">SEE ALL PACKS</a></div></section>
<section class="blk"><div class="eyebrow" style="color:var(--cyan)">HOW IT WORKS</div><h2 class="sec">FROM ROBLOX TO YOUR GAME</h2><p class="lead">Buy with Robux on Roblox, come back, download instantly. It takes about a minute.</p>
${steps3}</section>
<section class="blk"><div class="eyebrow">REVIEWS</div><h2 class="sec">WHAT BUYERS SAY</h2><p class="lead">Straight from the reviews channel on Discord. Tap a review to see them all.</p>
<div class="revs">${reviews.map(([t, w]) => `<a class="rev" href="${DISCORD}" target="_blank" rel="noopener"><div class="st">★★★★★</div><p>${esc(t)}</p><span>${esc(w)}</span></a>`).join("")}</div></section>
<section class="blk"><div class="box"><h2>START WITH THE FREE FISH PACK</h2><p>No ticket, no role. Sign in with Roblox and grab it.</p><a class="btn" href="packs/fish-pack/">GET THE FREE FISH PACK</a></div></section></div>` +
    footer("")
);

/* ---------- /packs/ ---------- */
const shopOrder = packs.filter((p) => p.kind !== "bundle");
write(
  "packs/index.html",
  head("../", "Packs | ROVOXEL", "All ROVOXEL model packs with prices in Robux.") +
    nav("../", "packs") +
    `<div class="wrap"><div class="page"><div class="eyebrow">THE SHOP</div><h1>ALL PACKS</h1><p class="lead">Pick a pack to see what is inside. Buy with Robux on Roblox, come back, download instantly. Prices are in Robux.</p>
${bundleBlock("../")}<br><br><br>
<div class="filters" id="f"><a href="#" data-c="All" class="on" aria-current="true">ALL</a><a href="#" data-c="Creatures">CREATURES</a><a href="#" data-c="Vehicles">VEHICLES</a><a href="#" data-c="World">WORLD</a><a href="#" data-c="Free">FREE</a></div>
<div class="grid" id="g">${shopOrder.map((p) => card("../", p)).join("")}</div></div></div>` +
    footer("../")
);

/* ---------- /packs/<slug>/ ---------- */
function flow(p) {
  if (p.kind === "free") return `<div class="flow" data-flow="${esc(p.slug)}" role="img" aria-label="Step 1 sign in, step 2 download"><span><b>1</b>SIGN IN</span><i aria-hidden="true">→</i><span><b>2</b>DOWNLOAD</span></div>`;
  return `<div class="flow" data-flow="${esc(p.slug)}" role="img" aria-label="Step 1 sign in, step 2 buy on Roblox, step 3 download"><span><b>1</b>SIGN IN</span><i aria-hidden="true">→</i><span><b>2</b>BUY ON ROBLOX</span><i aria-hidden="true">→</i><span><b>3</b>${p.kind === "bundle" ? "DOWNLOAD ALL" : "DOWNLOAD"}</span></div>`;
}

for (const p of packs) {
  const r = "../../";
  const isBundle = p.kind === "bundle";
  const m = isBundle
    ? `<div class="m" style="box-shadow:10px 10px 0 ${esc(p.color)}">${collage(r)}</div>`
    : `<div class="m" style="box-shadow:10px 10px 0 ${esc(p.color)}">${media(r, p)}</div>`;
  const big = isBundle
    ? `<div class="big"><span data-price="bundle">${fmt(p.price)}</span>${tax(p)}<span class="was">${fmt(sumPaid)}</span><span class="owned-tag" data-owned-badge="${esc(p.slug)}" hidden>OWNED</span></div><div class="save">SAVE ${savePct}% COMPARED TO BUYING ALL 7</div>`
    : `<div class="big"><span${p.kind === "free" ? "" : ` data-price="${esc(p.slug)}"`}>${priceText(p)}</span>${tax(p)}<span class="owned-tag" data-owned-badge="${esc(p.slug)}" hidden>OWNED</span></div>`;
  const note =
    p.kind === "free"
      ? `Free for everyone. Sign in with Roblox and download it right away.`
      : isBundle
        ? `Buy with Robux on Roblox, come back, download all 7 packs from <a href="${r}library/">My packs</a>.`
        : `Buy with Robux on Roblox, come back, download instantly. Questions? Ask in our ${ext(site.discord, "Discord")}.`;
  const related = isBundle ? PAID : (p.related || []).map(bySlug);
  write(
    `packs/${p.slug}/index.html`,
    head(r, `${p.name} | ROVOXEL`, p.cardText) +
      nav(r, "packs") +
      `<div class="wrap"><div class="crumb"><a href="${r}">Home</a> / <a href="../">Packs</a> / ${esc(p.name)}</div>
<div class="detail">${m}
<div class="t" data-buybox><h1>${esc(p.name)}</h1>${big}
<p style="margin:0;font-size:18px;line-height:1.55;color:var(--mut)">${esc(p.description)}</p>
<ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
${flow(p)}
<div class="row">${buySlot(p, "page")}<a class="btn o" href="../">ALL PACKS</a></div>
<div data-panel hidden></div>
<p class="note">${note}</p></div></div>
<section class="blk"><div class="eyebrow">${isBundle ? "WHAT'S INSIDE" : "MORE PACKS"}</div><h2 class="sec">${isBundle ? "ALL 7 PAID PACKS" : "YOU MIGHT ALSO LIKE"}</h2><br><div class="grid">${related.map((x) => card(r, x)).join("")}</div></section>
${!isBundle && p.kind !== "free" && BUNDLE ? `<section class="blk">${bundleBlock(r)}</section>` : ""}</div>` +
      footer(r)
  );
}

/* ---------- /library/ ---------- */
write(
  "library/index.html",
  head("../", "My packs | ROVOXEL", "Your rovoxel packs. Download everything you own.") +
    nav("../", "library") +
    `<div class="wrap"><div class="page"><div class="eyebrow" style="color:var(--green)">YOUR ACCOUNT</div><h1>MY PACKS</h1><p class="lead">Every pack you own, ready to download. Just bought something? Press refresh purchases.</p>
<div class="box" id="lib-signin" hidden style="margin-bottom:48px"><h2>SIGN IN TO SEE YOUR PACKS</h2><p>We only check which rovoxel packs you own. We never see your password and can't change anything on your account.</p><button type="button" class="btn" data-signin>SIGN IN WITH ROBLOX</button></div>
<div class="libbar" id="lib-bar" hidden><button type="button" class="btn y" id="lib-refresh">REFRESH PURCHASES</button><span class="who" id="lib-who"></span></div>
<div class="mock" id="mock-panel" hidden><b>DEV MOCK MODE.</b> Toggle fake gamepass ownership for this test account:<div class="row"></div></div>
<div class="grid" id="library">${[BUNDLE, ...shopOrder].filter(Boolean).map((p) => card("../", p, "library")).join("")}</div>
<p class="note" style="margin-top:32px">Something missing? Press refresh purchases. Still stuck? Open a ticket in our ${ext(site.discord, "Discord")}.</p></div></div>` +
    footer("../")
);

/* ---------- /how-to-buy/ ---------- */
write(
  "how-to-buy/index.html",
  head("../", "How to buy | ROVOXEL", "How buying works: sign in with Roblox, buy the gamepass, come back and download.") +
    nav("../", "how") +
    `<div class="wrap"><div class="page"><div class="eyebrow" style="color:var(--cyan)">HOW IT WORKS</div><h1>HOW BUYING WORKS</h1><p class="lead">Buy with Robux on Roblox, come back, download instantly. No ticket needed.</p>
<div class="steps"><div class="step"><b style="color:var(--pink)">01</b><h3>Sign in with Roblox</h3><p>Press Sign in with Roblox. Roblox asks you to share your name, avatar and inventory. We only check which rovoxel packs you own. We never see your password and can't change anything on your account.</p></div>
<div class="step"><b style="color:var(--yellow)">02</b><h3>Buy the gamepass</h3><p>Open a pack and press Buy on Roblox. The gamepass opens in a new tab. Pay with Robux there, like any other gamepass.</p></div>
<div class="step"><b style="color:var(--green)">03</b><h3>Come back and download</h3><p>Go back to the site tab. We spot your purchase within seconds and the green Download button appears. You can download again any time from My packs.</p></div></div>
<div class="pay"><div><b>ROBUX</b><p>Every pack is a gamepass on Roblox. Prices on the site are shown before tax. The gamepass on Roblox shows the final price with Roblox's tax added.</p></div><div><b>BUNDLE</b><p>The bundle gamepass unlocks all 7 paid packs at once and saves ${savePct}%.</p></div><div><b>FREE FISH PACK</b><p>Sign in with Roblox and download it. No purchase needed.</p></div></div>
<div class="pay"><div><b>NOT UNLOCKING?</b><p>Make sure you are signed in with the same Roblox account that bought the gamepass, then press refresh purchases on My packs.</p></div><div><b>NEED HELP?</b><p>Open a ticket in our Discord and we will sort it out. Reviews live there too.</p></div></div>
<div class="row" style="margin-top:40px"><a class="btn" href="../packs/">SEE PACKS</a><a class="btn o" href="../library/">MY PACKS</a>${ext(site.discord, "NEED HELP? OPEN A TICKET", "btn y")}</div></div></div>` +
    footer("../")
);

/* ---------- /terms/ ---------- */
write(
  "terms/index.html",
  head("../", "Terms | ROVOXEL", "The short version of the ROVOXEL terms.") +
    nav("../", "terms") +
    `<div class="wrap"><div class="page"><div class="eyebrow">TERMS</div><h1>THE SHORT VERSION</h1><p class="lead">By buying or downloading a pack, you agree to these. The full terms are in the terms channel on Discord.</p>
<div class="terms"><div class="c ok"><h3>WHAT YOU CAN DO</h3><ul><li>Use the models in your own Roblox games, including paid and monetized ones.</li><li>Edit, recolor and change the models however you like for your games.</li></ul></div>
<div class="c no"><h3>WHAT YOU CAN'T DO</h3><ul><li>Resell, share, leak or redistribute the files, edited or not.</li><li>Upload the models as your own (Creator Store, marketplaces, other servers).</li><li>Include them in other packs, kits or asset bundles.</li><li>Claim the models as your own work.</li><li>Share your downloads or download links with other people or accounts.</li></ul></div>
<div class="c"><h3>PAYMENTS AND REFUNDS</h3><ul><li>Purchases are Robux gamepass purchases. Roblox handles the payment.</li><li>All sales are final. We don't offer refunds or exchanges. Refunds follow Roblox's own policy.</li><li>Downloads unlock only after Roblox confirms you own the gamepass.</li><li>Chargebacks or payment disputes mean a permanent ban and loss of access to purchased packs.</li></ul></div>
<div class="c"><h3>DELIVERY</h3><ul><li>Packs are delivered as downloads on this site, as soon as Roblox confirms your gamepass.</li><li>Downloads are tied to the Roblox account that bought the gamepass.</li><li>The bundle gamepass unlocks all 7 paid packs.</li><li>Lost your files? Sign in with the same Roblox account and download them again from My packs.</li></ul></div>
<div class="c"><h3>FREE PACKS</h3><ul><li>Free packs follow the same rules: free to use in your games, not free to resell or redistribute.</li></ul></div>
<div class="c"><h3>YOUR DATA</h3><ul><li>Sign in with Roblox shares your Roblox user id, username, display name and avatar with us.</li><li>We read your inventory only to check for rovoxel gamepasses. We never see your password.</li><li>More in our <a href="../privacy/" style="text-decoration:underline">privacy notice</a>.</li></ul></div></div>
<p style="margin-top:28px;color:var(--mut2)">Breaking these rules means a ban, loss of access to downloads and removal of all Owner roles. These terms can be updated at any time, and changes are posted on Discord.</p></div></div>` +
    footer("../")
);

/* ---------- /privacy/ (needed for the Roblox OAuth app review) ---------- */
write(
  "privacy/index.html",
  head("../", "Privacy | ROVOXEL", "What rovoxel stores when you sign in with Roblox.") +
    nav("../", "privacy") +
    `<div class="wrap"><div class="page"><div class="eyebrow">PRIVACY</div><h1>PRIVACY NOTICE</h1><p class="lead">Short and simple: we only use your Roblox account to see which rovoxel packs you own.</p>
<div class="terms"><div class="c ok"><h3>WHAT WE GET</h3><ul><li>From Roblox: your user id, username, display name and avatar picture.</li><li>Permission to read your inventory, used only to look for rovoxel gamepasses.</li><li>We never see your password and can't change anything on your account.</li></ul></div>
<div class="c"><h3>WHAT WE STORE</h3><ul><li>A sign-in session for up to 7 days, with your Roblox sign-in token stored encrypted.</li><li>Which rovoxel gamepasses you own.</li><li>A log of downloads (account, pack and time) to stop abuse.</li></ul></div>
<div class="c"><h3>WHAT WE DON'T DO</h3><ul><li>No ads, no tracking cookies, no selling or sharing your data.</li><li>We only use one cookie, to keep you signed in.</li></ul></div>
<div class="c no"><h3>YOUR CHOICES</h3><ul><li>Sign out any time. That ends the session and cancels our access token.</li><li>You can also remove rovoxel under Roblox Settings, Security, Authorized Apps.</li><li>Want your data deleted? Open a ticket in our Discord.</li></ul></div></div></div></div>` +
    footer("../")
);

/* ---------- server-side copy of the config ---------- */
writeFileSync(
  join(ROOT, "netlify/lib/packs.generated.mjs"),
  `// GENERATED by scripts/build-pages.mjs from config/packs.json. Do not edit.\nexport default ${JSON.stringify(config, null, 2)};\n`
);

console.log(`Built ${packs.length} pack pages + home, packs, library, how-to-buy, terms, privacy. Bundle saves ${savePct}% (${fmt(sumPaid)} -> ${fmt(BUNDLE?.price || 0)}).`);
