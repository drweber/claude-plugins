# AGENTS.md

Rules for coding agents (Claude Code, Codex, Cursor and others) working in this
repository. Humans: the same rules are in [CONTRIBUTING.md](CONTRIBUTING.md) in
longer form.

## What this repository is

A Claude Code plugin marketplace. `.claude-plugin/marketplace.json` lists the
plugins; each one lives in `plugins/<name>/` and is self-contained:

```
plugins/<name>/
  .claude-plugin/plugin.json   name, version, description, license, author
  hooks/hooks.json             mods only: { "modules": ["./register.tsx"] }
  hooks/register.tsx           mods only: the hooks module
  types/index.d.ts             mods with $.state: the state contract
  skills/<skill>/SKILL.md      skills only
  tests/*.test.tsx             tests, run by `claude plugin test`
  README.md                    install line, what it does, cost, limits
  CHANGELOG.md                 one entry per released version
```

## Scope of a change

- One plugin per change. Never edit a second plugin "while you are there".
- Do not touch `marketplace.json` except to add, rename or remove an entry, and
  keep `name` in the entry equal to `name` in that plugin's `plugin.json`.
- Do not add dependencies, build steps or generated files. Plugins load as
  source: no `node_modules`, no bundling, no compiled output in the repo.

## Versions

Each plugin is versioned on its own, with semver in its `plugin.json`:

- patch: a fix with no visible change in behaviour or UI;
- minor: a new feature, a UI change, a new option;
- major: a removed feature, a renamed command, state that old versions can't read.

Every change that a user would get on update bumps the version, adds a
`CHANGELOG.md` entry and updates the version in the root README's table. A change
to tests or docs alone doesn't bump it.

## Checks before you finish

Run, from the repository root, for the plugin you changed:

```bash
claude plugin validate .
claude plugin validate plugins/<name>
claude plugin test plugins/<name>
```

All three must pass. If a check can't run, say so; don't report the change as
done.

## Writing mods

These come from Claude Code's mod loader and are easy to get wrong:

- A function that receives `$` must be a top-level function declaration, not a
  closure or an arrow function assigned to a variable inside another function.
- State that a drawing reads lives in `$.state` and is declared in
  `types/index.d.ts`. Module variables reset on every reload.
- Never write state while rendering (`ui.render`). Write from a handler or
  another event.
- New code meets state saved by the old version. Handle missing or older shapes
  and add a test that seeds the old shape.
- Typing in the prompt box raises `prompt.edit`, not `prompt.change`.
- Keep UI strings in one table so they can be localized.
- Every model call goes through `$.model.complete` with a timeout and an abort
  signal, and the README says how many calls an action makes.

## Safety

Plugins run inside other people's Claude Code sessions. So:

- no network calls, telemetry or analytics except what the README documents;
- read and send only what the feature needs (for example, the draft, not the
  project);
- never commit secrets, tokens, `.env` files, or `.claude-plugin/types/` (the
  engine writes it locally);
- no employer, client or personal data in code, tests, fixtures or examples.

## Git

- Commit messages: `<plugin>: <what changed>`, for example
  `prompt-master: add a German UI`. Repository-wide changes use `repo: ...`.
- Don't push, tag, publish or open pull requests unless the maintainer asks.
- Release tags are `<plugin>/v<version>`, for example `prompt-master/v0.2.0`, and
  are made by the maintainer.

## Language

Code, comments, docs and commit messages are in English. A plugin's UI strings may
be localized.
