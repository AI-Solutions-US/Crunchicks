import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Read-only cache of build-time prerendered pages, served from Workers static
// assets. It needs no R2 bucket. Switch to the R2 cache before introducing
// revalidation (`revalidateTag`, `revalidatePath`, or timed ISR).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
