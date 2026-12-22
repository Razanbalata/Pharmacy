import type { BackupHealth } from './types'

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000

/** Whether the nightly copy is running, from the time of the last one. */
export function backupHealth(
  lastAt: string | null | undefined,
  now: number = Date.now(),
): BackupHealth {
  if (!lastAt) {
    return 'none'
  }
  return now - new Date(lastAt).getTime() <= TWO_DAYS ? 'fresh' : 'late'
}

/** Bytes as a short size: 820 ك.ب، 1.4 م.ب */
export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
