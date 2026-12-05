# Changelog

## 0.5.0 (2026-12-05)

- `/prompt-master <draft>` is now a skill, so it works in a new chat too, where the band above the prompt box isn't shown yet. Claude asks the same clarifying questions in the chat (up to three, with answers to pick), then replies with the rewritten prompt in a block to copy, without doing the task.
- The mod no longer registers its own `/prompt-master` command, which filled the prompt box; the ✨ Prompt-master button still does.

## 0.4.0 (2026-12-02)

- The rewrite knows where you work: the session's folder path, its top-level file names and the start of its `CLAUDE.md`, `AGENTS.md` and `README.md` go to the model with the draft.
- The rewrite knows what the chat was about: the latest messages and the files touched in it go along too, so "fix this" or "continue" in an ongoing chat becomes a prompt about that work, and the model does not ask what the chat already answers.

## 0.3.0 (2026-12-01)

- Multiple choice: on a question whose answers can hold together, the model marks it, the band says "Pick all that apply", the answer buttons switch on and off, and a typed answer is added to the picked ones instead of replacing them. Single-choice questions work as before.

## 0.2.3 (2026-12-01)

- When the prompt box refuses ↩ Restore draft, the toast is in the saved draft's language, as the button is, not in the language of the last run.

## 0.2.2 (2026-11-30)

- ↩ Restore draft keeps the saved draft and its button when the prompt box does not take the text, and says so, instead of losing the draft.
- An English draft that quotes a Cyrillic label, error or name is no longer rewritten in Russian with a Russian band: a language is named only when most of the draft's words are Cyrillic.

## 0.2.1 (2026-11-30)

- A model reply in JSON that has no usable questions or prompt is reported as a failure instead of landing in the prompt box.
- A rewrite the prompt box refuses is kept: ↪ Insert rewrite tries again, ✕ Discard rewrite drops it.
- Drafts in other Cyrillic languages (Bulgarian, Serbian, Macedonian, Kazakh and others) are no longer rewritten in Russian.
- Clearing a typed answer clears it; before, the old answer was still sent.
- Starting a new rewrite aborts a model call still running for the previous one.

## 0.2.0 (2026-11-30)

- The band's own words follow the draft: Russian for a Russian draft, English for any other.
- English descriptions in the manifest and the README; install from `drweber/claude-plugins`.

## 0.1.0 (2026-11-30)

- First version: the ✨ Prompt-master button above the prompt box and `/prompt-master <draft>`.
- Up to three clarifying questions, one at a time, before a vague draft is rewritten.
- ✕ Cancel at every step; ↩ Restore draft after a rewrite.
- The draft's language is detected by its letters, so Russian isn't answered in Ukrainian.
