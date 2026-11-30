#!/usr/bin/env bash
# Installs every plugin from this checkout into a throwaway Claude Code profile,
# the way a user would from the marketplace, and checks name, version and status.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
profile="$(mktemp -d)"
trap 'rm -rf "$profile"' EXIT

run() { env -i PATH="$PATH" HOME="$profile" TERM=dumb CI=1 claude "$@"; }

market="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["name"])' "$root/.claude-plugin/marketplace.json")"

run plugin marketplace add "$root"

python3 "$root/scripts/plugins.py" list | while read -r name version; do
  run plugin install "$name@$market"
  listing="$(run plugin list)"

  if ! grep -A3 "$name@$market" <<<"$listing" | grep -q "Version: $version"; then
    echo "::error::$name@$market: installed, but 'claude plugin list' doesn't show version $version"
    echo "$listing"
    exit 1
  fi

  if ! grep -A5 "$name@$market" <<<"$listing" | grep -q "enabled"; then
    echo "::error::$name@$market: installed, but not enabled"
    echo "$listing"
    exit 1
  fi

  echo "ok: $name@$market $version installs and is enabled"
done
