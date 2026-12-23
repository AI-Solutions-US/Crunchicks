// Writes wrangler.no-media.jsonc: the same Worker without the photo bucket.
// Cloudflare refuses a deploy that names a bucket while R2 is off for the
// account. Used by ../scripts/deploy-cloudflare.sh.
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const config = readFileSync(new URL("wrangler.jsonc", root), "utf8");
const block = /^ {2}"r2_buckets": \[.*\],\n/m;
if (!block.test(config)) throw new Error("wrangler.jsonc has no one-line r2_buckets entry.");
writeFileSync(new URL("wrangler.no-media.jsonc", root), config.replace(block, ""));
