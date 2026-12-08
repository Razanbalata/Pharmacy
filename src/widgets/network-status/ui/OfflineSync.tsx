import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { invoiceQueries } from '@/entities/invoice'
import { getTillCatalog, productQueries, saveTill } from '@/entities/product'
import { canAccess, isPlatformOwner, useCurrentUser } from '@/entities/session'
import { shiftQueries } from '@/entities/shift'
import { outbox, useOnlineStatus } from '@/shared/lib/offline'
import { saleSender } from '../model/sync'

const SEND_EVERY = 30_000
const CATALOG_EVERY = 10 * 60_000

/**
 * Keeps the till ready for a dropped connection, for anyone who sells: a fresh copy of the catalog on the
 * device, and the sales kept while offline sent as soon as the connection is back. Draws nothing.
 */
export function OfflineSync() {
  const queryClient = useQueryClient()
  const online = useOnlineStatus()
  const { data: user } = useCurrentUser()
  const sells = !!user && !isPlatformOwner(user) && canAccess(user.role, 'sales')
  const userId = user?.id

  useEffect(() => {
    if (!sells || !online || userId === undefined) return
    let active = true
    const send = async () => {
      const { sent } = await outbox.flush(saleSender(userId))
      if (sent > 0 && active) {
        await queryClient.invalidateQueries({ queryKey: invoiceQueries.all })
        await queryClient.invalidateQueries({ queryKey: shiftQueries.all })
        await queryClient.invalidateQueries({ queryKey: productQueries.all })
      }
    }
    const refreshCatalog = () =>
      getTillCatalog()
        .then(saveTill)
        .catch(() => undefined)
    void send()
    void refreshCatalog()
    const sending = window.setInterval(() => void send(), SEND_EVERY)
    const refreshing = window.setInterval(refreshCatalog, CATALOG_EVERY)
    return () => {
      active = false
      window.clearInterval(sending)
      window.clearInterval(refreshing)
    }
  }, [sells, online, userId, queryClient])

  return null
}
