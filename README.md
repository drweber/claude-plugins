# claude-plugins

Claude Code plugins, skills and mods by Mikalai Karytka. Each one lives in its own
folder under `plugins/` and has its own version in its `plugin.json`, so you update
only the ones you use.

| Plugin | What it does | Version |
| --- | --- | --- |
| [prompt-master](plugins/prompt-master) | A button above the prompt box that asks clarifying questions, then rewrites your rough draft into a strong prompt before you send it | 0.2.0 |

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

Update later with `claude plugin update prompt-master@drweber`.

## License

MIT, see [LICENSE](LICENSE).
