/** One copy of the whole database, made every night or by hand. */
export interface BackupInfo {
  name: string
  bytes: number
  tables: number
  rows: number
  /** When it was made (ISO). */
  at: string
}

export interface BackupOverview {
  latest: BackupInfo | null
  /** The copies still on the server, newest first (the server keeps three). */
  files: { name: string; bytes: number }[]
}

/** Fresh: a copy in the last two days. Late: the nightly copy stopped. None: never made yet. */
export type BackupHealth = 'fresh' | 'late' | 'none'
