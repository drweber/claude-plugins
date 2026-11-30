## What and why

<!-- One plugin per pull request. -->

Plugin: 

## Checklist

- [ ] `python3 scripts/plugins.py check --base origin/main` passes
- [ ] `claude plugin validate .` and `claude plugin validate plugins/<name>` pass
- [ ] `claude plugin test plugins/<name>` and `scripts/smoke-install.sh` pass; a fix comes with a test
- [ ] Version bumped in `plugin.json`, `CHANGELOG.md` entry added, root README table updated (or: docs/tests only)
- [ ] The plugin's README says about any new model call, network call or data it reads
- [ ] No secrets, tokens, `.claude-plugin/types/` or private data
