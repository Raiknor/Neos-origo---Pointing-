#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
export HOME="$temp" WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_API_KEY CF_API_TOKEN
test ! -f .dev.vars && test ! -f .env || exit 1
wrangler d1 execute DB --local --persist-to "$temp" --file schema.sql >"$temp/schema.log"
for pass in 1 2; do
  wrangler d1 migrations apply DB --local --persist-to "$temp" </dev/null >"$temp/pass-$pass.log"
done
grep 'No migrations to apply' "$temp/pass-2.log"
port=$(node --input-type=module -e "import {createServer} from 'node:net'; const s=createServer(); s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
wrangler dev --local --ip 127.0.0.1 --port "$port" --persist-to "$temp" >"$temp/dev.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..60}; do
  kill -0 "$pid"
  if curl -fs "http://127.0.0.1:$port/api/health" >/dev/null; then break; fi
  sleep 1
done
node scripts/session.mjs "$port"
