import { createSale, type SaleInput } from '@/entities/invoice'
import { ApiError } from '@/shared/api'
import type { OutboxEntry, SendResult } from '@/shared/lib/offline'

/** What a kept sale carries (written by the checkout when the connection was down). */
interface KeptSale {
  input: SaleInput
  userId: number
}

/**
 * Sends one kept sale. A dropped connection, a signed-out session or a server error waits for the next
 * try; a refusal (422 and the like) is marked for a person to look at; another user's sale waits for them.
 */
export function saleSender(userId: number) {
  return async (entry: OutboxEntry): Promise<SendResult> => {
    const sale = entry.payload as KeptSale
    if (sale.userId !== userId) return { ok: false, skip: true }
    try {
      await createSale(sale.input)
      return { ok: true }
    } catch (error) {
      if (!(error instanceof ApiError)) return { ok: false, retry: true, reason: 'unknown' }
      if (error.status === 0 || error.status >= 500 || error.isUnauthenticated) {
        return { ok: false, retry: true, reason: 'network' }
      }
      const first = Object.entries(error.fieldErrors)[0]
      return {
        ok: false,
        retry: false,
        reason: first ? `${first[0]}:${first[1][0]}` : String(error.status),
      }
    }
  }
}
