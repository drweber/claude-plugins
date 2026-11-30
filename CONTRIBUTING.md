# Contributing

Thanks for looking. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

Open an issue with the bug template. The useful parts are:

- the plugin and its version (`claude plugin list`);
- your Claude Code version (`claude --version`) and where you ran it: terminal,
  desktop app or VS Code;
- what you did, what you expected, what happened, and a screenshot if it's UI.

For prompt-master, paste the draft that went wrong if you can share it. Drafts that
get bad questions or a bad rewrite are how the prompts get better.

Security problems go by email, not issues: see [SECURITY.md](SECURITY.md).

## Changing a plugin

1. Fork, then branch from `main`.
2. Run the plugin locally from your checkout:

   ```bash
   claude --plugin-dir plugins/<name>
   ```

   Hooks modules hot-reload when you edit them in a session started this way.
   Loading the plugin also writes its type definitions to
   `plugins/<name>/.claude-plugin/types/` (gitignored), which the plugin's
   `tsconfig.json` extends. In a fresh clone, start a session with the command
   above once, then type-check:

   ```bash
   npx -y -p typescript tsc -p plugins/<name>
   ```

   CI doesn't type-check (it can't generate the types), so run this yourself.
3. Make the change. Keep it to one plugin.
4. Add or update tests in `plugins/<name>/tests/`. A bug fix comes with a test that
   fails without it.
5. Bump the version in `plugin.json`, add a `CHANGELOG.md` entry and update the
   version in the root README. Which part of the version to bump is described in
   [AGENTS.md](AGENTS.md#versions).
6. Run the checks:

   ```bash
   python3 scripts/plugins.py check --base origin/main
   claude plugin validate .
   claude plugin validate plugins/<name>
   claude plugin test plugins/<name>
   scripts/smoke-install.sh
   ```

7. Open a pull request using the template. CI runs the same checks, against the
   pinned Claude Code version (required) and the latest one (a warning only).

Releases are automatic: once your pull request with a new version is merged and CI
passes on `main`, the release workflow tags `<plugin>/v<version>` and publishes a
GitHub release from the CHANGELOG. See [AGENTS.md](AGENTS.md#releases).

[AGENTS.md](AGENTS.md) has the detailed rules (versions, mod pitfalls, safety).
They apply to people as well as to agents.

## Adding a new plugin

Open an issue first with the "Plugin idea" template, so we can agree it fits here.
Then:

1. Create `plugins/<name>/` with the layout in [AGENTS.md](AGENTS.md).
2. Start at version `0.1.0`, license MIT.
3. Write a README with the install line:

   ```
   /plugin install <name> --marketplace drweber/claude-plugins
   ```

   plus what it does, what it costs (model calls) and what it can't do.
4. Add an entry to `.claude-plugin/marketplace.json` and a row to the root README.

## Using AI agents

Fine by me. Point the agent at [AGENTS.md](AGENTS.md) (Claude Code reads it through
`CLAUDE.md`), and review what it wrote before you open the pull request. You're the
author of the pull request either way.

## License

By contributing you agree that your contribution is licensed under the
[MIT License](LICENSE).

## Conduct

Be kind and specific. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
