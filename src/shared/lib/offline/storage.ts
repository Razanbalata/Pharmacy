/**
 * Small JSON store on the device (localStorage). Every call is guarded: a private window or a full disk
 * answers "nothing saved" instead of breaking the page.
 */
export function readStored<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : (JSON.parse(raw) as T)
  } catch {
    return undefined
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Full or blocked: the app still works online.
  }
}

/** Forgets every saved copy whose key starts with the prefix (on sign-out). */
export function removeStored(prefix: string): void {
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(prefix)) localStorage.removeItem(key)
  } catch {
    // Nothing to remove.
  }
}

/** Copies of server answers kept for when the connection drops. Cleared on sign-out. */
export const OFFLINE_PREFIX = 'ps.offline.'
