#!/usr/bin/env bash
set -euo pipefail
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT
curl --fail --silent --show-error --location --proto '=https' https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz -o "$temp/tool.tgz"
echo "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb  $temp/tool.tgz" | sha256sum -c -
tar -xzf "$temp/tool.tgz" -C "$temp" gitleaks
"$temp/gitleaks" git --redact --no-banner --log-opts="HEAD" .
