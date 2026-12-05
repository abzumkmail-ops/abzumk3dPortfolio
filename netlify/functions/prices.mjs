// GET /api/prices -> { prices: { <slug>: { price, forSale } }, source }
// Optional live prices from Roblox (needs ROBLOX_API_KEY with game-pass:read).
// Cached for 10 minutes; falls back to config/packs.json on any failure.
import { handler, json } from "../lib/http.mjs";
import { PACKS, SITE } from "../lib/config.mjs";
import { getPassPrice } from "../lib/roblox.mjs";
import { store, STORES } from "../lib/store.mjs";
import { optional } from "../lib/env.mjs";

const TTL = 10 * 60 * 1000;
let mem = null;

function fromConfig() {
  const prices = {};
  for (const p of PACKS) prices[p.slug] = { price: p.price, forSale: true };
  return { prices, source: "config", at: Date.now() };
}

async function live() {
  const prices = {};
  await Promise.all(
    PACKS.map(async (p) => {
      if (!p.gamepassId) return (prices[p.slug] = { price: 0, forSale: true });
      try {
        const r = await getPassPrice(SITE.universeId, p.gamepassId);
        prices[p.slug] = r && Number.isFinite(r.price) ? r : { price: p.price, forSale: true };
      } catch {
        prices[p.slug] = { price: p.price, forSale: true };
      }
    })
  );
  return { prices, source: "live", at: Date.now() };
}

export default handler(async () => {
  const headers = { "Cache-Control": "public, max-age=300" };
  if (!optional("ROBLOX_API_KEY")) return json(fromConfig(), 200, headers);
  if (mem && Date.now() - mem.at < TTL) return json(mem, 200, headers);
  const cache = store(STORES.cache);
  try {
    const cached = await cache.get("prices", { type: "json" });
    if (cached && Date.now() - cached.at < TTL) return json((mem = cached), 200, headers);
  } catch {}
  try {
    mem = await live();
    await cache.setJSON("prices", mem).catch(() => {});
    return json(mem, 200, headers);
  } catch {
    return json(fromConfig(), 200, headers);
  }
});

export const config = { path: "/api/prices" };
