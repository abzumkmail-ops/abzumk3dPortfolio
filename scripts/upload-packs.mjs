#!/usr/bin/env node
// Uploads pack files to the private bucket, using the same env vars as the site.
//
//   node --env-file=.env scripts/upload-packs.mjs <folder>
//
// Every file in <folder> whose name (without extension) is a slug from
// config/packs.json is uploaded under that pack's file.key, for example
//   private-packs/car-pack.rbxm  ->  object "car-pack"
// Files are uploaded private. Nothing is ever made public.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { packs } = JSON.parse(readFileSync(join(ROOT, "config/packs.json"), "utf8"));
const folder = process.argv[2];
if (!folder) {
  console.error("Usage: node --env-file=.env scripts/upload-packs.mjs <folder-with-pack-files>");
  process.exit(1);
}
for (const k of ["STORAGE_ENDPOINT", "STORAGE_BUCKET", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY"]) {
  if (!process.env[k]) {
    console.error(`Missing env var ${k}`);
    process.exit(1);
  }
}
const s3 = new S3Client({
  region: process.env.STORAGE_REGION || "auto",
  endpoint: process.env.STORAGE_ENDPOINT,
  forcePathStyle: true,
  credentials: { accessKeyId: process.env.STORAGE_ACCESS_KEY_ID, secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY },
  // R2 does not support the newer default checksum headers of the AWS SDK.
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});
const bySlug = new Map(packs.filter((p) => p.file?.key).map((p) => [p.slug, p]));
let uploaded = 0;
for (const name of readdirSync(folder)) {
  const full = join(folder, name);
  if (!statSync(full).isFile()) continue;
  const slug = basename(name, extname(name));
  const pack = bySlug.get(slug);
  if (!pack) {
    console.warn(`skip ${name}: "${slug}" is not a slug in config/packs.json`);
    continue;
  }
  const body = readFileSync(full);
  await s3.send(new PutObjectCommand({ Bucket: process.env.STORAGE_BUCKET, Key: pack.file.key, Body: body, ContentType: "application/octet-stream" }));
  const head = await s3.send(new HeadObjectCommand({ Bucket: process.env.STORAGE_BUCKET, Key: pack.file.key }));
  console.log(`uploaded ${name} -> ${pack.file.key} (${head.ContentLength} bytes)`);
  uploaded++;
}
const missing = [...bySlug.keys()].filter((s) => !readdirSync(folder).some((n) => basename(n, extname(n)) === s));
if (missing.length) console.log(`Not in this folder (upload later): ${missing.join(", ")}`);
console.log(`Done. ${uploaded} file(s) uploaded.`);
