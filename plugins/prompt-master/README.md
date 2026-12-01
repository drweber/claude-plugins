# Prompt-master

A Claude Code mod that turns a rough prompt into a strong one before you send it.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install prompt-master --marketplace drweber/claude-plugins
```

Answer `y` to add the marketplace, then pick a scope (user scope is the first one).
The mod starts working in that session at once.

From a shell:

```bash
claude plugin install prompt-master --marketplace drweber/claude-plugins
```

In the Claude desktop app (Code tab), where `/plugin` does not run: click **+** next
to the prompt box, then **Plugins**, **Add marketplace** with
`drweber/claude-plugins`, then **Add plugin**.

The one-line install needs Claude Code 2.1.275 or later.

## How it works

1. Type a draft in the prompt box and press **✨ Prompt-master** in the band above
   it (in a terminal, the hotkey is `p`).
2. If the draft is clear, the model (`sonnet`) rewrites it right away: an explicit
   goal, the context, constraints, the expected output and how to tell it's done.
3. If the draft could mean several things, Prompt-master first asks up to three
   clarifying questions, one at a time. Each comes with answer buttons and a field
   for your own answer. Where several answers can hold together, the question says
   "Pick all that apply": the buttons switch on and off, and what you type is added
   to them. **← Back** and **Next →** move between questions,
   **✨ Rewrite** writes the prompt with your answers. A question you skip becomes a
   `[placeholder in brackets]` instead of a guess.
4. The rewritten prompt replaces the draft in the box and is **not sent on its
   own**: read it and press Enter. **↩ Restore draft** puts the original back.

**✕ Cancel** stops everything at any step, the model call and the questions; the
draft stays as it was.

Questions and the rewritten prompt are in the draft's language. Russian is told
apart from Ukrainian by its letters, so a short Russian draft does not come back in
Ukrainian. A draft counts as Russian only when most of its words are Cyrillic and it
has no marks of another Cyrillic language, so an English draft that quotes a Russian
label stays English. The band's own buttons are in Russian for a Russian draft and in
English for any other.

Fallback: `/prompt-master <draft>` does the same for the text after the command.

## Cost

Each rewrite is one or two `sonnet` calls made through your Claude Code session, so
they count toward your usage like any other request. Only the draft (and your
answers) go to the model.

## Limits

- Claude Code only. It is built on Claude Code's mod API (the band above the prompt
  box, reading and filling the prompt, model calls through the session), so it does
  not run in Cursor, Codex CLI, Gemini CLI or the claude.ai chat.
- It rewrites what you typed; it does not read your project files to add context.

## Develop

```bash
claude plugin validate plugins/prompt-master
claude plugin test plugins/prompt-master
```

## License

MIT
