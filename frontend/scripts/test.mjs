// Runs Vitest from the folder's real path. VS Code opens Windows terminals in
// "c:\…"; Vitest then loads itself twice, as "c:" and "C:", and finds no tests.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

const { status } = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], {
  cwd: realpathSync.native("."),
  stdio: "inherit",
});
process.exit(status ?? 1);
