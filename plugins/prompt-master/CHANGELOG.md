# Changelog

## 0.2.1 (2026-11-30)

- ↩ Restore draft keeps the saved draft and its button when the prompt box does not take the text, and says so, instead of losing the draft.
- A model reply in the asked-for JSON shape but with no questions and no prompt no longer
  replaces the draft with JSON: the draft stays and Prompt-master says it did not work.
- An English draft that quotes a Cyrillic label, error or name is no longer rewritten in Russian with a Russian band: a language is named only when most of the draft's words are Cyrillic.
- Bulgarian, Serbian, Macedonian, Kazakh and other Cyrillic drafts are no longer labelled Russian; the model keeps the draft's own language.

## 0.2.0 (2026-11-30)

- The band's own words follow the draft: Russian for a Russian draft, English for any other.
- English descriptions in the manifest and the README; install from `drweber/claude-plugins`.

## 0.1.0 (2026-11-30)

- First version: the ✨ Prompt-master button above the prompt box and `/prompt-master <draft>`.
- Up to three clarifying questions, one at a time, before a vague draft is rewritten.
- ✕ Cancel at every step; ↩ Restore draft after a rewrite.
- The draft's language is detected by its letters, so Russian isn't answered in Ukrainian.
