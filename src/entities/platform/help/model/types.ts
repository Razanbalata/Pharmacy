/** One button or screen explained: what it does, three steps, and when to use it. */
export interface HelpEntry {
  /** Same id as its video, like "04.09". */
  id: string
  name: string
  /** The button's label as it shows on the screen. */
  button: string
  summary: string
  steps: string[]
  when: string
  /** The walkthrough video shipped with the app (under /help-videos), when there is one. */
  video?: string
}

export interface HelpSection {
  id: string
  title: string
  entries: HelpEntry[]
}

/** Video link per entry id; only the ones recorded so far. */
export type HelpVideos = Record<string, string>
