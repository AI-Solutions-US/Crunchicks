// Copies the Worker entry point and the application into `.worker/`, the only
// directory Wrangler bundles. Run by `build.command` in wrangler.jsonc.
import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backend = dirname(dirname(fileURLToPath(import.meta.url)));
const target = join(backend, ".worker");

rmSync(target, { recursive: true, force: true });
cpSync(join(backend, "app"), join(target, "app"), {
  recursive: true,
  filter: (source) => !source.includes("__pycache__"),
});
cpSync(join(backend, "worker.py"), join(target, "worker.py"));
