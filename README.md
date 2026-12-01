# claude-plugins

[![ci](https://github.com/drweber/claude-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/drweber/claude-plugins/actions/workflows/ci.yml)

Claude Code plugins, skills and mods by Mikalai Karytka. Each one lives in its own
folder under `plugins/` and has its own version in its `plugin.json`, so you update
only the ones you use.

| Plugin | What it does | Version |
| --- | --- | --- |
| [prompt-master](plugins/prompt-master) | A button above the prompt box that asks clarifying questions, then rewrites your rough draft into a strong prompt before you send it | 0.3.0 |

## Install

Install one plugin straight away, at the prompt of a Claude Code terminal session:

```
/plugin install prompt-master --marketplace drweber/claude-plugins
```

Or add the marketplace once and pick plugins from it:

```
/plugin marketplace add drweber/claude-plugins
/plugin install prompt-master@drweber
```

In the Claude desktop app (Code tab), where `/plugin` does not run: click **+** next
to the prompt box, then **Plugins**, **Add marketplace** with
`drweber/claude-plugins`, then **Add plugin**.

Update later with `claude plugin update prompt-master@drweber`. Each plugin's
`CHANGELOG.md` says what changed, and every version has a
[release](https://github.com/drweber/claude-plugins/releases) tagged
`<plugin>/v<version>` with the plugin folder as a zip.

## Repository layout

```
.claude-plugin/marketplace.json   the list of plugins
plugins/<name>/                   one self-contained plugin, with its own version
scripts/plugins.py                repo checks and release helpers
scripts/smoke-install.sh          installs every plugin into a throwaway profile
AGENTS.md                         rules for coding agents (CLAUDE.md points to it)
CONTRIBUTING.md                   how to report bugs and send changes
```

## Contributing

Bug reports with the input that broke a plugin help the most. See
[CONTRIBUTING.md](CONTRIBUTING.md); security problems go through
[SECURITY.md](SECURITY.md). If you work with a coding agent, it should follow
[AGENTS.md](AGENTS.md).

## License

MIT, see [LICENSE](LICENSE).
