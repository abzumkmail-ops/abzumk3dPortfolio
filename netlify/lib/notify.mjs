// Purchase notifications (email via Resend and/or a Discord webhook).
//
// Roblox does not send webhooks for gamepass sales, so a "purchase" is detected
// the moment our ownership check sees a pass that this Roblox user did not own
// at their previous check (type "purchase"), or the first time we ever see a
// user who already owns a pass (type "existing_owner", e.g. bought before
// signing in on the site). Each (user, pass) pair notifies at most once.
import { optional } from "./env.mjs";
import { PACKS, ALL_PASS_IDS } from "./config.mjs";
import { store, STORES } from "./store.mjs";

const passToPack = new Map(PACKS.filter((p) => p.gamepassId).map((p) => [String(p.gamepassId), p]));

export async function detectNewOwnership(user, ownedPassIds) {
  const owners = store(STORES.owners);
  const prev = (await owners.get(user.id, { type: "json" })) || { seen: {} };
  const seen = { ...prev.seen };
  const events = [];
  for (const id of ALL_PASS_IDS) {
    const nowOwned = ownedPassIds.has(id);
    if (nowOwned && seen[id] !== "owned") events.push({ passId: id, type: seen[id] === "not" ? "purchase" : "existing_owner" });
    seen[id] = nowOwned ? "owned" : seen[id] === "owned" ? "owned" : "not";
  }
  await owners.setJSON(user.id, { seen, updatedAt: new Date().toISOString() });

  const fresh = [];
  const purchases = store(STORES.purchases);
  for (const ev of events) {
    const pack = passToPack.get(ev.passId);
    const entry = {
      type: ev.type,
      at: new Date().toISOString(),
      userId: user.id,
      username: user.name,
      displayName: user.displayName,
      slug: pack?.slug,
      gamepassId: ev.passId,
      price: pack?.price,
    };
    // onlyIfNew makes this idempotent even when two checks race.
    const res = await purchases.setJSON(`${user.id}-${ev.passId}`, entry, { onlyIfNew: true });
    if (res?.modified === false) continue;
    console.log(JSON.stringify({ level: "info", event: "ownership_detected", ...entry }));
    fresh.push(entry);
  }
  if (fresh.length) await sendNotifications(fresh, passToPack);
  return fresh;
}

function line(e, packs) {
  const pack = packs.get(e.gamepassId);
  const what = pack
    ? `${pack.name} (${Number(pack.price).toLocaleString("en-US")} R$ + tax, buyer paid ${Number(pack.buyerPrice || pack.price).toLocaleString("en-US")} R$)`
    : `gamepass ${e.gamepassId}`;
  const verb = e.type === "purchase" ? "NEW PURCHASE" : "Owner signed in (bought earlier)";
  return `${verb}: ${what} by ${e.displayName} (@${e.username}, id ${e.userId}) at ${e.at}. Profile: https://www.roblox.com/users/${e.userId}/profile`;
}

async function sendNotifications(entries, packs) {
  const text = entries.map((e) => line(e, packs)).join("\n");
  const anyPurchase = entries.some((e) => e.type === "purchase");
  const jobs = [];

  const resendKey = optional("RESEND_API_KEY");
  const to = optional("NOTIFY_EMAIL_TO");
  if (resendKey && to) {
    const first = packs.get(entries[0].gamepassId);
    jobs.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: optional("NOTIFY_EMAIL_FROM", "rovoxel shop <onboarding@resend.dev>"),
          to: to.split(",").map((s) => s.trim()).filter(Boolean),
          subject: `${anyPurchase ? "rovoxel sale" : "rovoxel owner"}: ${first ? first.name : "gamepass"}${entries.length > 1 ? ` +${entries.length - 1}` : ""}`,
          text: `${text}\n\nSent automatically by your rovoxel shop.`,
        }),
        signal: AbortSignal.timeout(5000),
      })
    );
  }

  const hook = optional("DISCORD_WEBHOOK_URL");
  if (hook && /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//.test(hook)) {
    jobs.push(
      fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // allowed_mentions: none, so a display name can never ping anyone.
        body: JSON.stringify({ content: text.slice(0, 1900), allowed_mentions: { parse: [] } }),
        signal: AbortSignal.timeout(5000),
      })
    );
  }

  const results = await Promise.allSettled(jobs);
  results.forEach((r) => {
    if (r.status === "rejected" || (r.value && !r.value.ok)) {
      console.error(JSON.stringify({ level: "error", event: "notify_failed", status: r.value?.status, reason: String(r.reason || "") }));
    }
  });
}
