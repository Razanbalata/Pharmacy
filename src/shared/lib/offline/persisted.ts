import { OFFLINE_PREFIX, readStored, writeStored } from './storage'

/**
 * Keeps the last answer of a query on the device, so the page still opens when the connection drops.
 * Spread into queryOptions: the saved copy shows first and is refreshed at once when online.
 */
export function persisted<T>(name: string, queryFn: () => Promise<T>) {
  const key = OFFLINE_PREFIX + name
  return {
    queryFn: async () => {
      const value = await queryFn()
      writeStored(key, value)
      return value
    },
    initialData: () => readStored<T>(key),
    initialDataUpdatedAt: 0,
  }
}
