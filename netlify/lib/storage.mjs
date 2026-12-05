// Private object storage (Cloudflare R2 or any S3-compatible bucket).
// Files are never public: we hand out a presigned GET URL that lives 60 seconds
// and forces a download (Content-Disposition: attachment).
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { required, optional } from "./env.mjs";

let client;
function s3() {
  if (!client) {
    client = new S3Client({
      region: optional("STORAGE_REGION", "auto"),
      endpoint: required("STORAGE_ENDPOINT"),
      forcePathStyle: true,
      credentials: {
        accessKeyId: required("STORAGE_ACCESS_KEY_ID"),
        secretAccessKey: required("STORAGE_SECRET_ACCESS_KEY"),
      },
    });
  }
  return client;
}

export function storageConfigured() {
  return !!(optional("STORAGE_ENDPOINT") && optional("STORAGE_BUCKET") && optional("STORAGE_ACCESS_KEY_ID") && optional("STORAGE_SECRET_ACCESS_KEY"));
}

export async function presignDownload(file, expiresIn = 60) {
  const safeName = String(file.downloadName || file.key).replace(/[^A-Za-z0-9._-]/g, "_");
  const cmd = new GetObjectCommand({
    Bucket: required("STORAGE_BUCKET"),
    Key: file.key,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
    ResponseContentType: "application/octet-stream",
    ResponseCacheControl: "no-store",
  });
  return getSignedUrl(s3(), cmd, { expiresIn });
}
