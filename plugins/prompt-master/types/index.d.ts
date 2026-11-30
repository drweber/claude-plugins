export type Original = string | null

/** A rewrite the prompt box refused, with the draft it came from. */
export type Unplaced = { draft: string; text: string } | null

/** The language of the band's own words. */
export type Lang = 'ru' | 'en'

/** One clarifying question with the short answers the model suggests. */
export type Question = { q: string; options: string[] }

/** The draft being clarified, its questions, the answers so far and the question on screen. */
export type Clarify = { draft: string; questions: Question[]; answers: string[]; step: number } | null

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': {
      isBusy: boolean
      original: Original
      clarify: Clarify
      lang: Lang
      unplaced: Unplaced
    }
  }
}
