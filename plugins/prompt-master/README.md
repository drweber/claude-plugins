# Prompt-master

A Claude Code plugin that turns a rough prompt into a strong one before you send it.
It has two ways in: the **✨ Prompt-master** button above the prompt box, and the
`/prompt-master <draft>` command, which also works in a new chat where the button
isn't shown yet. Both follow the same rules: a clear draft is rewritten at once, a
vague one gets up to three clarifying questions first.

![How Prompt-master works: the button path and the /prompt-master path](docs/prompt-master-flow.svg)

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install prompt-master --marketplace drweber/claude-plugins
```

Answer `y` to add the marketplace, then pick a scope (user scope is the first one).
The plugin starts working in that session at once.

From a shell:

```bash
claude plugin install prompt-master --marketplace drweber/claude-plugins
```

In the Claude desktop app (Code tab), where `/plugin` does not run: click **+** next
to the prompt box, then **Plugins**, **Add marketplace** with
`drweber/claude-plugins`, then **Add plugin**.

The one-line install needs Claude Code 2.1.275 or later.

## The button

1. Type a draft in the prompt box and press **✨ Prompt-master** in the band above
   it. In a terminal, `ctrl+x tab` moves to the band and `p` presses the button.
   With an empty box it tells you to type a draft first.
2. The band shows "Prompt-master is thinking…" while the model (`sonnet`) reads the
   draft. **✕ Cancel** stops it and leaves the draft as it was.
3. A clear draft is rewritten right away. A vague one gets up to three clarifying
   questions in the band, one at a time ("question 1 of 3"):
   - each question has 2 to 4 answer buttons and a field for your own answer;
   - where the answers can hold together, the question says "Pick all that apply":
     the buttons switch on and off, and what you type is added to them;
   - **← Back** and **Next →** move between questions, **✨ Rewrite** writes the
     prompt with the answers so far, **✕ Cancel** drops the questions;
   - a question you leave unanswered becomes a `[placeholder in brackets]` in the
     prompt instead of a guess.
4. The rewritten prompt replaces the draft in the box and is **not sent on its
   own**: read it and press Enter. Until you send, **↩ Restore draft** puts the
   original back.

If the prompt box does not take the rewrite, the band keeps it: **↪ Insert rewrite**
tries again, **✕ Discard rewrite** drops it. A model reply that holds no usable
questions or prompt is reported as a failure and the draft stays as it was.

## The `/prompt-master` command

The band above the prompt box is not there in a new chat before the first message,
so the button can't be pressed. The command works anywhere, a new chat included:

```
/prompt-master <rough draft of a prompt>
```

It is a skill of this plugin. The typeahead lists it as `/prompt-master:prompt-master`;
typing `/prompt-master` runs it too.

1. A clear draft: Claude replies with the rewritten prompt right away.
2. A vague draft: Claude first asks up to three clarifying questions in the chat,
   each with 2 to 4 answers to pick (several where they can hold together) and room
   for your own. A question you skip becomes a `[placeholder in brackets]`.
3. The reply is the rewritten prompt alone, in a `text` block. Claude does not do
   the task, edit files or run commands for it. Copy the prompt into the box and
   send it.

The command does not fill the prompt box and has no ↩ Restore draft. Run with an
empty draft, it prints its usage line.

## What the rewrite does

- Keeps your intent, scope and every concrete detail (names, paths, numbers, code,
  links), and invents no facts.
- Makes the goal explicit and adds the context, the constraints, the expected output
  and how to tell the task is done; a simple ask stays a few sentences.
- Never asks what the context already answers. The button sends the model the
  session's folder (its path, top-level names, the start of `CLAUDE.md`, `AGENTS.md`
  and `README.md`) and the latest messages of the chat with the files touched in it.
  The command uses the chat it runs in and may read the same folder entries and
  files. So "fix this" in an ongoing chat becomes a prompt about that bug.
- Writes in the draft's language. Russian is told apart from Ukrainian by its
  letters, so a short Russian draft does not come back in Ukrainian. A draft counts
  as Russian only when most of its words are Cyrillic and it has no marks of another
  Cyrillic language, so an English draft that quotes a Russian label stays English.
  The band's own buttons are in Russian for a Russian draft and in English for any
  other.

## Cost

The button makes one `sonnet` call for a clear draft and two when it asks questions
(one for the questions, one for the prompt). The calls go through your Claude Code
session, so they count toward your usage like any other request. Each call sends the
draft, your answers, and the context: the folder's path and up to 60 top-level names
(dotfiles left out), the first 2.5 KB of each of `CLAUDE.md`, `AGENTS.md` and
`README.md`, and up to 8000 characters of the chat's latest 12 messages (their text,
no tool output) with the paths of up to 20 files touched in them. That is a few
thousand tokens more per call. Starting a new rewrite stops a call still running for
the previous one.

`/prompt-master` makes no calls of its own: it is one or two turns of the chat it
runs in (the questions, then the prompt), on that chat's model, and counts as such.

## Limits

- Claude Code only. The button is built on Claude Code's mod API (the band above the
  prompt box, reading and filling the prompt, model calls through the session), so it
  does not run in Cursor, Codex CLI, Gemini CLI or the claude.ai chat.
- The button needs the band: it is not shown in a new chat before the first message,
  nor while Claude Code shows a survey there. Use `/prompt-master` then.
- It reads only the files named above, not the rest of the project, and only the
  text of recent chat messages, not tool output.

## Develop

```bash
claude plugin validate plugins/prompt-master
claude plugin test plugins/prompt-master
```

The rules for questions and for the rewrite live in two places: the button's prompts
in `hooks/register.tsx` and the command's in `skills/prompt-master/SKILL.md`. Change
both together. The diagram, `docs/prompt-master-flow.svg`, is an SVG export of an
[archify](https://github.com/tt-a1i/archify) workflow diagram.

## License

MIT
