import { afterEach, describe, expect, it } from 'vitest'
import { OFFLINE_PREFIX, persisted, readStored, removeStored, writeStored } from '.'

describe('offline storage', () => {
  afterEach(() => localStorage.clear())

  it('saves, reads and forgets by prefix', () => {
    writeStored(`${OFFLINE_PREFIX}me`, { id: 1 })
    writeStored('other', 1)
    expect(readStored(`${OFFLINE_PREFIX}me`)).toEqual({ id: 1 })
    removeStored(OFFLINE_PREFIX)
    expect(readStored(`${OFFLINE_PREFIX}me`)).toBeUndefined()
    expect(readStored('other')).toBe(1)
  })

  it('keeps the last answer of a query and offers it as the first data', async () => {
    const options = persisted('shift', async () => ({ open: true }))
    expect(options.initialData()).toBeUndefined()
    await options.queryFn()
    expect(options.initialData()).toEqual({ open: true })
  })
})
