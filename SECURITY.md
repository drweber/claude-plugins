# Security

Plugins in this repository run inside your Claude Code session with the same
access as Claude Code itself. Each plugin's README says what it reads and what it
sends to a model.

## Reporting a vulnerability

Please don't open a public issue. Use GitHub's private reporting instead:
**Security → Report a vulnerability** on this repository.

Include the plugin and version, what an attacker can do, and the steps to
reproduce. I'll answer within a week, and I'll credit you in the changelog
unless you'd rather not be named.

## Supported versions

Only the latest version of each plugin gets fixes. Update with:

```bash
claude plugin update <plugin>@drweber
```
