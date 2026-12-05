// Thin wrapper around Netlify Blobs. Strong consistency so a value written by one
// function call is visible to the next one (sessions, rate limits).
// When NODE_ENV=test an in-memory store is used so the unit tests run without Netlify.
import { getStore } from "@netlify/blobs";

const memory = new Map();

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
    async set(key, value, opts) {
      if (opts?.onlyIfNew && memory.has(k(key))) return { modified: false };
      memory.set(k(key), String(value));
      return { modified: true };
    },
    async delete(key) {
      memory.delete(k(key));
    },
  };
}

export function store(name) {
  if (process.env.NODE_ENV === "test") return memoryStore(name);
  return getStore({ name, consistency: "strong" });
}

export const STORES = {
  sessions: "rvx-sessions",
  ratelimit: "rvx-ratelimit",
  downloads: "rvx-downloads",
  owners: "rvx-owners",
  purchases: "rvx-purchases",
  cache: "rvx-cache",
};
