// Small key/value store on Cloudflare D1 (binding "DB"). D1 is strongly
// consistent and the free plan allows 100,000 writes a day, which suits
// sessions and rate limits better than KV (1,000 writes a day on free).
// The table is created automatically on first use.
// Without a DB binding and with NODE_ENV=test, an in-memory store is used.
import { binding, ConfigError } from "./env.mjs";

const memory = new Map();
let ready = null;

function memoryStore(name) {
  const k = (key) => `${name}/${key}`;
  return {
    async get(key, opts) {
      const v = memory.get(k(key));
      if (v === undefined) return null;
      return opts?.type === "json" ? JSON.parse(v) : v;
    },
    async setJSON(key, value, opts) {
      if (opts?.onlyIfNew && memory.has(k(key))) return { modified: false };
      memory.set(k(key), JSON.stringify(value));
      return { modified: true };
    },
    async delete(key) {
      memory.delete(k(key));
    },
  };
}

function ensureTable(db) {
  if (!ready) {
    ready = db
      .prepare("CREATE TABLE IF NOT EXISTS kv (store TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (store, key))")
      .run()
      .catch((err) => {
        ready = null;
        throw err;
      });
  }
  return ready;
}

function d1Store(db, name) {
  return {
    async get(key, opts) {
      await ensureTable(db);
      const row = await db.prepare("SELECT value FROM kv WHERE store = ? AND key = ?").bind(name, key).first();
      if (!row) return null;
      return opts?.type === "json" ? JSON.parse(row.value) : row.value;
    },
    async setJSON(key, value, opts) {
      await ensureTable(db);
      const sql = opts?.onlyIfNew
        ? "INSERT OR IGNORE INTO kv (store, key, value, updated_at) VALUES (?, ?, ?, ?)"
        : "INSERT INTO kv (store, key, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(store, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at";
      const res = await db.prepare(sql).bind(name, key, JSON.stringify(value), Date.now()).run();
      return { modified: (res?.meta?.changes ?? 1) > 0 };
    },
    async delete(key) {
      await ensureTable(db);
      await db.prepare("DELETE FROM kv WHERE store = ? AND key = ?").bind(name, key).run();
    },
  };
}

export function store(name) {
  const db = binding("DB");
  if (db) return d1Store(db, name);
  if (typeof process !== "undefined" && process.env?.NODE_ENV === "test") return memoryStore(name);
  throw new ConfigError("D1 database binding DB is missing");
}

export const STORES = {
  sessions: "sessions",
  ratelimit: "ratelimit",
  downloads: "downloads",
  owners: "owners",
  purchases: "purchases",
  cache: "cache",
};
