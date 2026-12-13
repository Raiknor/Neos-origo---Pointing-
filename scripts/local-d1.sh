#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
cleanup() {
  if [[ -n ${pid:-} ]]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  fi
  rm -rf -- "$temp"
}
trap cleanup EXIT
export HOME="$temp" WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_API_KEY CF_API_TOKEN
test ! -f .dev.vars && test ! -f .env || exit 1
wrangler d1 execute DB --local --persist-to "$temp" --file schema.sql >"$temp/schema.log"
for pass in 1 2; do
  wrangler d1 migrations apply DB --local --persist-to "$temp" </dev/null >"$temp/pass-$pass.log"
done
grep 'No migrations to apply' "$temp/pass-2.log"
legacy() {
  wrangler d1 execute DB --local --persist-to "$temp/legacy" "$@"
}
legacy --file schema.sql >"$temp/previous"
legacy --file scripts/legacy.sql >>"$temp/previous"
wrangler d1 migrations apply DB --local --persist-to "$temp/legacy" </dev/null >"$temp/upgrade"
legacy --json --command "SELECT count(*) AS preserved FROM events e JOIN organization_requests r ON r.id=e.organization_id WHERE e.id='past' AND r.decision='pending' AND r.applicant='prior'" |
  node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8'));require('assert').equal(data[0].results[0].preserved,1)"
port=$(node --input-type=module -e "import {createServer} from 'node:net'; const s=createServer(); s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
wrangler dev --local --ip 127.0.0.1 --port "$port" --persist-to "$temp" >"$temp/dev.log" 2>&1 &
pid=$!

for i in {1..60}; do
  kill -0 "$pid"
  if curl -fs "http://127.0.0.1:$port/api/health" >/dev/null; then break; fi
  sleep 1
done
if [[ ${BROWSER_TEST:-0} == 1 ]]; then
  node scripts/browser.mjs "$port"
else
  node scripts/session.mjs "$port"
fi
