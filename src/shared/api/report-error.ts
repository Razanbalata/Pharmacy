import { http } from './http'

const reported = new Set<string>()

/**
 * Tells the platform owner that a screen broke (the server sends it on Telegram).
 * Each error is sent once per visit, and a failure to send is ignored: reporting must never
 * break the page any further.
 */
export function reportClientError(error: unknown, screen: string): void {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  const key = `${screen}|${message}`
  if (reported.has(key)) return
  reported.add(key)
  http
    .post('/api/client-errors', { message: message.slice(0, 500), screen: screen.slice(0, 200) })
    .catch(() => undefined)
}
