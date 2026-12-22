import { describe, expect, it } from 'vitest'
import { backupHealth, formatBytes } from './health'

describe('backupHealth', () => {
  const now = new Date('2026-12-22T09:00:00Z').getTime()

  it('is fresh within two days, late after, and none before the first copy', () => {
    expect(backupHealth('2026-12-22T01:00:00Z', now)).toBe('fresh')
    expect(backupHealth('2026-12-20T10:00:00Z', now)).toBe('fresh')
    expect(backupHealth('2026-12-19T23:00:00Z', now)).toBe('late')
    expect(backupHealth(null, now)).toBe('none')
    expect(backupHealth(undefined, now)).toBe('none')
  })

  it('writes sizes short', () => {
    expect(formatBytes(300)).toBe('1 KB')
    expect(formatBytes(820 * 1024)).toBe('820 KB')
    expect(formatBytes(1_258_291)).toBe('1.2 MB')
  })
})
