#!/usr/bin/env bash
# Deploys the whole application to Cloudflare, in dependency order:
#   1. D1 migrations, 2. demo data (only into an empty database),
#   3. the API Worker, 4. the frontend Worker.
# Run by `npm run cf:deploy` in frontend/, after `npm run cf:build`.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

# Cloudflare Builds forces every deploy to the Worker the build is connected to
# (the frontend). The API is a different Worker, so it must not inherit that.
for_api() {
  env -u WRANGLER_CI_OVERRIDE_NAME -u WRANGLER_CI_MATCH_TAG "$@"
}

cd "$root/backend"
npm ci --no-audit --no-fund

echo "==> Applying D1 migrations"
if ! for_api npx wrangler d1 migrations apply crunchicks_binding --remote; then
  echo "D1 migrations failed. If this is a permission error, add the" >&2
  echo "'Account > D1 > Edit' permission to the build's API token." >&2
  exit 1
fi

echo "==> Checking for an empty database"
releases="$(for_api npx wrangler d1 execute crunchicks_binding --remote --json \
  --command "SELECT (SELECT COUNT(*) FROM catalog_releases) + (SELECT COUNT(*) FROM restaurants) AS n" |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s.slice(s.indexOf("[")))[0].results[0].n))')"
if [ "$releases" = "0" ]; then
  echo "==> Loading demo data into the empty database"
  uv run --no-project --with "pydantic-settings>=2.6,<3" \
    python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql
  for_api npx wrangler d1 execute crunchicks_binding --remote --yes \
    --file build/phase1-seed.sql
fi

echo "==> Deploying the API Worker"
for_api uv run --no-project --with "workers-py==1.17.10" pywrangler deploy

echo "==> Deploying the frontend Worker"
cd "$root/frontend"
npx opennextjs-cloudflare deploy
