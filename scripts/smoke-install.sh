#!/usr/bin/env bash
# Installs every plugin from this checkout into a throwaway Claude Code profile,
# the way a user would from the marketplace, and checks name, version and status.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
profile="$(mktemp -d)"
trap 'rm -rf "$profile"' EXIT

run() { env -i PATH="$PATH" HOME="$profile" TERM=dumb CI=1 claude "$@"; }

market="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["name"])' "$root/.claude-plugin/marketplace.json")"

run plugin marketplace add "$root" </dev/null

# The plugin list comes in on fd 3, so a claude call that reads stdin can't eat it.
while read -r name version <&3; do
  id="$name@$market"
  run plugin install "$id" </dev/null
  listing="$(run plugin list </dev/null)"

  # This plugin's own block: from its exact "❯ <id>" line to the next "❯".
  block="$(awk -v id="$id" 'index($0, "❯") { inblock = ($NF == id) } inblock' <<<"$listing")"

  if [ -z "$block" ]; then
    echo "::error::$id: not in 'claude plugin list' after install"
    echo "$listing"
    exit 1
  fi

  if ! grep -Eq "^[[:space:]]*Version:[[:space:]]*${version//./\\.}[[:space:]]*$" <<<"$block"; then
    echo "::error::$id: installed, but 'claude plugin list' doesn't show version $version"
    echo "$block"
    exit 1
  fi

  if ! grep -Eq "^[[:space:]]*Status:.*enabled" <<<"$block"; then
    echo "::error::$id: installed, but not enabled"
    echo "$block"
    exit 1
  fi

  echo "ok: $id $version installs and is enabled"
done 3< <(python3 "$root/scripts/plugins.py" list)
