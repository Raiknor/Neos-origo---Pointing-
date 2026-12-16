#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
temp=$(mktemp -d)
cleanup() {
  if [[ -n ${pid:-} ]]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  fi
  cd "$root"
  rm -rf -- "$temp"
}
trap cleanup EXIT
export TMPDIR="$temp" NODE_COMPILE_CACHE="$temp/node-compile-cache"
export HOME="$temp" WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_API_KEY CF_API_TOKEN
# Keep Wrangler bundles and local overrides isolated from the checkout.
mkdir "$temp/app"
cp -R -- *.js package.json schema.sql migrations public "$temp/app/"
cp wrangler.test.toml "$temp/app/wrangler.toml"
cd "$temp/app"

wrangler d1 execute DB --local --persist-to "$temp" --file schema.sql >"$temp/schema.log"
for pass in 1 2; do
  wrangler d1 migrations apply DB --local --persist-to "$temp" </dev/null >"$temp/pass-$pass.log"
done
grep 'No migrations to apply' "$temp/pass-2.log"
legacy() {
  wrangler d1 execute DB --local --persist-to "$temp/legacy" "$@"
}
legacy --file schema.sql >"$temp/previous"
legacy --file "$root/scripts/legacy.sql" >>"$temp/previous"
wrangler d1 migrations apply DB --local --persist-to "$temp/legacy" </dev/null >"$temp/upgrade"
legacy --json --command "SELECT count(*) AS preserved FROM events e JOIN organization_requests r ON r.id=e.organization_id WHERE e.id='past' AND r.decision='pending' AND r.applicant='prior'" |
  node -e "const data=JSON.parse(require('fs').readFileSync(0,'utf8'));require('assert').equal(data[0].results[0].preserved,1)"
port=$(node --input-type=module -e "import {createServer} from 'node:net'; const s=createServer(); s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
extra=()
if [[ ${BROWSER_TEST:-0} == 1 ]]; then
  openssl req -x509 -newkey rsa:2048 -nodes -subj /CN=preview.invalid -days 1 -keyout "$temp/key.pem" -out "$temp/cert.pem" 2>/dev/null
  extra=(--var APP_ENV:development --var PREVIEW_ORIGIN:https://preview.invalid)
fi
wrangler dev "${extra[@]}" --local --ip 127.0.0.1 --port "$port" --persist-to "$temp" >"$temp/dev.log" 2>&1 &
pid=$!

for i in {1..60}; do
  kill -0 "$pid"
  if curl -fs "http://127.0.0.1:$port/api/health" >/dev/null; then break; fi
  sleep 1
done
cd "$root"
if [[ ${BROWSER_TEST:-0} == 1 ]]; then
  node scripts/https.mjs "$port" "$temp"
  node scripts/browser.mjs "$port"
else
  node scripts/session.mjs "$port"
fi
