#!/usr/bin/env python3
"""Repository checks and release helpers for the plugins in this marketplace.

  check [--base REF]   names, versions, changelogs and the README table agree;
                       with --base, a plugin changed since REF has a higher version
  list                 one line per plugin: name, version
  pending              plugins whose release tag <name>/v<version> doesn't exist yet
  notes NAME           the CHANGELOG section of NAME's current version

Standard library only, so it runs on any CI runner without installing anything.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGINS = ROOT / "plugins"
SEMVER = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")
# Files a user doesn't get as a behaviour change: editing only these needs no new version.
NO_BUMP = ("tests/", "README.md", "CHANGELOG.md")


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout


def plugins():
    """Each plugin folder with its manifest."""
    out = {}

    for folder in sorted(p for p in PLUGINS.iterdir() if p.is_dir()):
        manifest = folder / ".claude-plugin" / "plugin.json"
        out[folder.name] = json.loads(manifest.read_text()) if manifest.exists() else None

    return out


def changelog_versions(name):
    path = PLUGINS / name / "CHANGELOG.md"

    if not path.exists():
        return []

    return re.findall(r"^## (\d+\.\d+\.\d+)\b", path.read_text(), re.M)


def notes(name):
    """The changelog section of the plugin's current version, without its heading."""
    version = plugins()[name]["version"]
    text = (PLUGINS / name / "CHANGELOG.md").read_text()
    match = re.search(rf"^## {re.escape(version)}\b.*?\n(.*?)(?=^## |\Z)", text, re.M | re.S)

    if match is None:
        raise SystemExit(f"{name}: no CHANGELOG section for {version}")

    return match.group(1).strip() + "\n"


def version_at(ref, name):
    try:
        return json.loads(git("show", f"{ref}:plugins/{name}/.claude-plugin/plugin.json"))["version"]
    except subprocess.CalledProcessError:
        return None  # the plugin is new since ref


def as_tuple(version):
    return tuple(int(n) for n in SEMVER.match(version).groups())


def check(base=None):
    errors = []
    found = plugins()
    market = json.loads((ROOT / ".claude-plugin" / "marketplace.json").read_text())
    entries = {e["name"]: e for e in market["plugins"]}
    readme = (ROOT / "README.md").read_text()

    if base is not None:
        try:
            git("rev-parse", "--verify", "--quiet", f"{base}^{{commit}}")
        except subprocess.CalledProcessError:
            raise SystemExit(f"error: --base {base} is not a commit here (fetch it, or use fetch-depth: 0)")

    for name, manifest in found.items():
        where = f"plugins/{name}"

        if manifest is None:
            errors.append(f"{where}: no .claude-plugin/plugin.json")
            continue

        version = manifest.get("version", "")

        if manifest.get("name") != name:
            errors.append(f"{where}: plugin.json name {manifest.get('name')!r} differs from the folder name")

        if not SEMVER.match(version):
            errors.append(f"{where}: version {version!r} is not MAJOR.MINOR.PATCH")
            continue

        entry = entries.get(name)

        if entry is None:
            errors.append(f"{where}: not listed in .claude-plugin/marketplace.json")
        elif entry.get("source") != f"./plugins/{name}":
            errors.append(f"{where}: marketplace source is {entry.get('source')!r}, expected './plugins/{name}'")

        versions = changelog_versions(name)

        if not versions:
            errors.append(f"{where}: CHANGELOG.md is missing or has no '## X.Y.Z' entries")
        elif versions[0] != version:
            errors.append(f"{where}: CHANGELOG.md starts at {versions[0]}, plugin.json says {version}")

        row = re.search(rf"^\|\s*\[{re.escape(name)}\]\(plugins/{re.escape(name)}\)\s*\|.*\|\s*([^|]+?)\s*\|\s*$", readme, re.M)

        if row is None:
            errors.append(f"{where}: no row in the root README table")
        elif row.group(1) != version:
            errors.append(f"{where}: README table says {row.group(1)}, plugin.json says {version}")

        if base is not None:
            before = version_at(base, name)
            changed = [
                f for f in git("diff", "--name-only", f"{base}...HEAD", "--", where).split()
                if not f[len(where) + 1:].startswith(NO_BUMP)
            ]

            if before is not None and changed and as_tuple(version) <= as_tuple(before):
                errors.append(
                    f"{where}: {len(changed)} file(s) changed since {base} but the version is still "
                    f"{version} (was {before}); bump it, see AGENTS.md#versions"
                )

    for name in entries:
        if name not in found:
            errors.append(f"marketplace.json lists {name!r}, but plugins/{name} doesn't exist")

    for line in errors:
        print(f"::error::{line}" if "GITHUB_ACTIONS" in os.environ else f"error: {line}")

    if errors:
        raise SystemExit(1)

    print(f"ok: {len(found)} plugin(s)" + (f", versions checked against {base}" if base else ""))


def main(argv):
    if not argv:
        raise SystemExit(__doc__)

    cmd, rest = argv[0], argv[1:]

    if cmd == "check":
        base = rest[1] if rest[:1] == ["--base"] and len(rest) > 1 else None
        check(base)
    elif cmd == "list":
        for name, manifest in plugins().items():
            print(name, manifest["version"])
    elif cmd == "pending":
        tags = set(git("tag", "--list").split())

        for name, manifest in plugins().items():
            if f"{name}/v{manifest['version']}" not in tags:
                print(name, manifest["version"])
    elif cmd == "notes" and len(rest) == 1:
        sys.stdout.write(notes(rest[0]))
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
